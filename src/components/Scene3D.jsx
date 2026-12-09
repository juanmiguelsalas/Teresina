import { useRef, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { useGame } from '../context/GameContext.jsx';
import { WAVES, getOceanHeightJS, gerstnerCallsGLSL } from '../utils/ocean.js';

export function Scene3D() {
  const { state } = useGame();
  const canvasRef = useRef(null);
  const animationIdRef = useRef(null);
  const prefersReducedMotion = useMemo(() => 
    window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  // Three.js objects
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const composerRef = useRef(null);
  const skyDomeRef = useRef(null);
  const oceanMeshRef = useRef(null);
  const oceanUniformsRef = useRef(null);
  const skyUniformsRef = useRef(null);
  const boatGroupRef = useRef(null);
  const boatPhysRef = useRef({ x: 0, z: 6, heading: 0, speed: 0, targetHeading: 0, targetSpeed: 0 });
  const buoyMeshesRef = useRef([]);
  const clamBankMeshesRef = useRef([]);
  const particleSystemsRef = useRef([]);
  const rainParticlesRef = useRef(null);
  const clockRef = useRef(new THREE.Clock());
  const lastTimeRef = useRef(0);

  // Initialize Three.js scene
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    rendererRef.current = renderer;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(0, 40, 80);
    cameraRef.current = camera;

    // Post-processing
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.45, 0.6, 0.15);
    bloomPass.threshold = 0.9;
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
    composerRef.current = composer;

    // --- Sky Dome ---
    const skyUniforms = {
      uSunDir: { value: new THREE.Vector3(0.3, 0.8, -0.5).normalize() },
      uSkyZenith: { value: new THREE.Color(0x3a6b8c) },
      uSkyHorizon: { value: new THREE.Color(0xc5dce8) },
      uSunColor: { value: new THREE.Color(0xfff1cc) },
      uNightFactor: { value: 0.0 },
      uTime: { value: 0.0 }
    };
    skyUniformsRef.current = skyUniforms;

    const skyDomeGeo = new THREE.SphereGeometry(850, 32, 20);
    const skyDomeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir, uSkyZenith, uSkyHorizon, uSunColor;
        uniform float uNightFactor, uTime;
        varying vec3 vWorldDir;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
        }
        void main() {
          vec3 dir = normalize(vWorldDir);
          vec3 col = mix(uSkyHorizon, uSkyZenith, pow(clamp(dir.y, 0.0, 1.0), 0.52));
          if (dir.y > 0.02) {
            vec2 uv = dir.xz / (dir.y + 0.18) * 1.4 + vec2(uTime * 0.012, uTime * 0.005);
            float n = noise(uv) * 0.5 + noise(uv * 2.0) * 0.25;
            col += uSunColor * 0.03 * pow(n, 2.0) * (1.0 - uNightFactor);
            float sun = pow(max(dot(dir, uSunDir), 0.0), 120.0);
            col += uSunColor * sun * (1.0 - uNightFactor);
          }
          col = mix(col, vec3(0.02, 0.03, 0.06), uNightFactor);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    scene.add(skyDome);
    skyDomeRef.current = skyDome;

    // --- Ocean ---
    const oceanUniforms = {
      uTime: { value: 0 }, uAmp: { value: 0.55 },
      uSunDir: skyUniforms.uSunDir, uSunColor: skyUniforms.uSunColor,
      uSkyZenith: skyUniforms.uSkyZenith, uSkyHorizon: skyUniforms.uSkyHorizon,
      uFogDensity: { value: 0.0014 },
      uBoatPos: { value: new THREE.Vector3(0, 0, 6) },
      uBoatHeading: { value: 0 }, uBoatSpeed: { value: 0 }
    };
    oceanUniformsRef.current = oceanUniforms;

    const oceanGeo = new THREE.PlaneGeometry(1300, 1300, 170, 170);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMesh = new THREE.Mesh(oceanGeo, new THREE.ShaderMaterial({
      uniforms: oceanUniforms,
      vertexShader: `
        uniform float uTime, uAmp;
        varying vec3 vWorldPos, vNormal; varying float vCrest;
        vec3 gerstner(vec2 dir, float steep, float len, vec3 p, inout vec3 tang, inout vec3 bino) {
          float k = 6.2831853 / len, c = sqrt(9.8 / k); vec2 d = normalize(dir);
          float f = k * (dot(d, p.xz) - c * uTime), a = (steep * uAmp) / k;
          float s = sin(f), cs = cos(f), wa = k * a;
          tang += vec3(-d.x*d.x*wa*s, d.x*wa*cs, -d.x*d.y*wa*s);
          bino += vec3(-d.x*d.y*wa*s, d.y*wa*cs, -d.y*d.y*wa*s);
          return vec3(d.x*a*cs, a*s, d.y*a*cs);
        }
        void main() {
          vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
          vec3 tang = vec3(1,0,0), bino = vec3(0,0,1), disp = vec3(0);
          ${gerstnerCallsGLSL}
          p += disp; vWorldPos = p; vNormal = normalize(cross(bino, tang)); vCrest = disp.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime, uFogDensity, uAmp, uBoatHeading, uBoatSpeed;
        uniform vec3 uSunDir, uSunColor, uSkyZenith, uSkyHorizon, uBoatPos;
        varying vec3 vWorldPos, vNormal; varying float vCrest;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
        }
        void main() {
          vec2 uv1 = vWorldPos.xz * 0.44 + vec2(uTime * 0.36, -uTime * 0.24);
          vec2 uv2 = vWorldPos.xz * 1.05 + vec2(-uTime * 0.29, uTime * 0.43);
          float rx = (noise(uv1)-0.5)*0.15 + (noise(uv2)-0.5)*0.08;
          float rz = (noise(uv1+13.7)-0.5)*0.15 + (noise(uv2+7.3)-0.5)*0.08;
          vec3 N = normalize(vNormal + vec3(rx, 0.0, rz));
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);
          vec3 waterBase = mix(vec3(0.05,0.24,0.245), vec3(0.014,0.09,0.17), smoothstep(20.0,-140.0,vWorldPos.z));
          float sss = pow(max(dot(V, -L + N*0.55), 0.0), 3.0) * clamp(vCrest*0.9 + 0.12, 0.0, 1.0);
          waterBase += vec3(0.04, 0.28, 0.26) * sss * 0.82;
          float fresnel = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 4.2);
          vec3 R = reflect(-V, N);
          vec3 reflCol = mix(uSkyHorizon, uSkyZenith, pow(clamp(R.y, 0.0, 1.0), 0.65));
          vec3 col = mix(waterBase, reflCol, clamp(fresnel * 0.9, 0.0, 0.94));
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 45.0) * (1.0 - uNightFactor);
          col += uSunColor * spec * 0.6;
          float dist = length(vWorldPos - uBoatPos);
          float wake = exp(-dist * 0.02) * uBoatSpeed * 0.5;
          col += vec3(1.0, 0.95, 0.85) * wake * 0.15;
          float fog = 1.0 - exp(-uFogDensity * dist * dist);
          col = mix(col, uSkyHorizon, fog);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    }));
    oceanMesh.rotation.y = 0;
    scene.add(oceanMesh);
    oceanMeshRef.current = oceanMesh;

    // --- Lighting ---
    const sunLight = new THREE.DirectionalLight(0xfff1cc, 2.2);
    sunLight.position.set(200, 400, -150);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 800;
    sunLight.shadow.camera.left = -300;
    sunLight.shadow.camera.right = 300;
    sunLight.shadow.camera.top = 300;
    sunLight.shadow.camera.bottom = -300;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(0xc5dce8, 0x1d4e68, 0.6);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0x3a6b8c, 0.3);
    scene.add(ambientLight);

    // --- Boat ---
    const boatGroup = new THREE.Group();
    boatGroup.position.set(0, 0, 6);
    scene.add(boatGroup);
    boatGroupRef.current = boatGroup;

    // Hull
    const hullGeo = new THREE.BoxGeometry(5, 1.8, 14);
    hullGeo.translate(0, 0.9, 0);
    const hullMat = new THREE.MeshStandardMaterial({ 
      color: 0x3d2b1f, roughness: 0.85, metalness: 0.05,
      flatShading: true
    });
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    boatGroup.add(hull);

    // Deck
    const deckGeo = new THREE.BoxGeometry(4.6, 0.15, 13);
    deckGeo.translate(0, 1.8, 0);
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x5d4a37, roughness: 0.9 });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.receiveShadow = true;
    boatGroup.add(deck);

    // Mast
    const mastGeo = new THREE.CylinderGeometry(0.12, 0.18, 14, 8);
    mastGeo.translate(0, 7, 0);
    const mastMat = new THREE.MeshStandardMaterial({ color: 0x3d2b1f, roughness: 0.9 });
    const mast = new THREE.Mesh(mastGeo, mastMat);
    mast.castShadow = true;
    boatGroup.add(mast);

    // Boom
    const boomGeo = new THREE.CylinderGeometry(0.08, 0.08, 9, 6);
    boomGeo.translate(0, 0, 0);
    boomGeo.rotateZ(Math.PI / 2);
    const boom = new THREE.Mesh(boomGeo, mastMat);
    boom.position.set(0, 2.5, 0);
    boom.castShadow = true;
    boatGroup.add(boom);

    // Sail
    const sailGeo = new THREE.PlaneGeometry(8.5, 10, 8, 8);
    sailGeo.translate(0, 7, 4.5);
    sailGeo.rotateY(Math.PI / 2);
    const sailMat = new THREE.MeshStandardMaterial({ 
      color: 0xe8e0cf, side: THREE.DoubleSide, roughness: 0.95,
      transparent: true, opacity: 0.98
    });
    const sail = new THREE.Mesh(sailGeo, sailMat);
    sail.castShadow = true;
    boatGroup.add(sail);

    // Rudder
    const rudderGeo = new THREE.BoxGeometry(0.3, 1.5, 1.2);
    rudderGeo.translate(0, 0.75, 0);
    const rudderMat = new THREE.MeshStandardMaterial({ color: 0x3d2b1f });
    const rudder = new THREE.Mesh(rudderGeo, rudderMat);
    rudder.position.set(0, 0.75, -7.2);
    boatGroup.add(rudder);

    // Motor (Era II+)
    const motorGeo = new THREE.BoxGeometry(1.2, 0.8, 1.5);
    motorGeo.translate(0, 0.4, 0);
    const motorMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.6, roughness: 0.4 });
    const motor = new THREE.Mesh(motorGeo, motorMat);
    motor.position.set(0, 1.2, -6.5);
    motor.visible = false;
    boatGroup.add(motor);

    // Crow's nest
    const crowGeo = new THREE.SphereGeometry(0.4, 8, 6);
    crowGeo.translate(0, 13.5, 0);
    const crow = new THREE.Mesh(crowGeo, mastMat);
    boatGroup.add(crow);

    // Name plate
    const namePlate = makeTextSprite('T E R E S I N A', { fontsize: 24, textColor: {r:220,g:200,b:160}, backgroundColor: {r:0,g:0,b:0,a:0} });
    namePlate.position.set(0, 15, 0);
    namePlate.scale.set(8, 2, 1);
    boatGroup.add(namePlate);

    // --- Buoys ---
    const buoyGeo = new THREE.CylinderGeometry(0.6, 0.8, 2.5, 10);
    buoyGeo.translate(0, 1.25, 0);
    const buoyMat = new THREE.MeshStandardMaterial({ color: 0xff4444, roughness: 0.3, emissive: 0xff2222, emissiveIntensity: 0.3 });
    const buoyPositions = [
      { x: -40, z: -40 }, { x: 40, z: -40 },
      { x: -80, z: -150 }, { x: 80, z: -150 },
      { x: -120, z: -250 }, { x: 120, z: -250 }
    ];
    buoyPositions.forEach(pos => {
      const buoy = new THREE.Mesh(buoyGeo, buoyMat.clone());
      buoy.position.set(pos.x, getOceanHeightJS(pos.x, pos.z, 0, 0.55) + 1.25, pos.z);
      buoy.castShadow = true;
      scene.add(buoy);
      buoyMeshesRef.current.push(buoy);
    });

    // --- Clam Banks (Era IV) ---
    const bankMat = new THREE.MeshStandardMaterial({ 
      color: 0x8b7355, transparent: true, opacity: 0.4, roughness: 0.9,
      side: THREE.DoubleSide
    });
    state.clamBanks.forEach(bank => {
      const bankGeo = new THREE.CircleGeometry(25, 16);
      bankGeo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(bankGeo, bankMat.clone());
      mesh.position.set(bank.x, 0.1, bank.z);
      mesh.visible = state.eraIdx === 3 && !bank.closed;
      scene.add(mesh);
      clamBankMeshesRef.current.push({ mesh, bankId: bank.id });
    });

    // --- Lagoon Floor ---
    const floorGeo = new THREE.PlaneGeometry(2000, 2000, 40, 40);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x1a3a4a, roughness: 1.0, metalness: 0.0 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -5;
    floor.receiveShadow = true;
    scene.add(floor);

    // --- Distant Islands ---
    const islandMat = new THREE.MeshStandardMaterial({ color: 0x2d5a3e, roughness: 0.95 });
    const islandPositions = [
      { x: -600, z: -400, scale: 80 }, { x: 700, z: -350, scale: 60 },
      { x: -800, z: 200, scale: 50 }, { x: 900, z: 400, scale: 70 }
    ];
    islandPositions.forEach(pos => {
      const geo = new THREE.ConeGeometry(pos.scale, pos.scale * 0.3, 8);
      geo.translate(0, pos.scale * 0.15, 0);
      const island = new THREE.Mesh(geo, islandMat);
      island.position.set(pos.x, -5 + pos.scale * 0.15, pos.z);
      island.receiveShadow = true;
      scene.add(island);
    });

    // --- Particle Systems (Rain) ---
    if (!prefersReducedMotion) {
      const rainGeo = new THREE.BufferGeometry();
      const rainCount = 500;
      const rainPositions = new Float32Array(rainCount * 3);
      const rainVelocities = new Float32Array(rainCount * 3);
      for (let i = 0; i < rainCount; i++) {
        rainPositions[i * 3] = (Math.random() - 0.5) * 200;
        rainPositions[i * 3 + 1] = 100 + Math.random() * 50;
        rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 200;
        rainVelocities[i * 3] = 0;
        rainVelocities[i * 3 + 1] = -15 - Math.random() * 10;
        rainVelocities[i * 3 + 2] = 0;
      }
      rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
      rainGeo.setAttribute('velocity', new THREE.BufferAttribute(rainVelocities, 3));
      const rainMat = new THREE.PointsMaterial({ 
        color: 0xaaaaee, size: 0.15, transparent: true, opacity: 0.4, 
        sizeAttenuation: true, depthWrite: false 
      });
      const rain = new THREE.Points(rainGeo, rainMat);
      rain.visible = false;
      scene.add(rain);
      rainParticlesRef.current = { geometry: rainGeo, material: rainMat, mesh: rain, velocities: rainVelocities };
    }

    // --- Resize handler ---
    const handleResize = () => {
      const w = window.innerWidth, h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // --- Animation loop ---
    const animate = (time) => {
      animationIdRef.current = requestAnimationFrame(animate);
      const dt = Math.min((time - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = time;
      if (prefersReducedMotion) return; // Skip heavy animation if reduced motion

      const t = time * 0.001;

      // Update uniforms
      oceanUniforms.uTime.value = t;
      oceanUniforms.uAmp.value = state.currentWeather ? (0.55 + state.currentWeather.force * 0.18) : 0.55;
      oceanUniforms.uBoatPos.value.set(boatPhysRef.current.x, 0, boatPhysRef.current.z);
      oceanUniforms.uBoatHeading.value = boatPhysRef.current.heading;
      oceanUniforms.uBoatSpeed.value = boatPhysRef.current.speed;

      skyUniforms.uTime.value = t;
      const hour = 4 + (state.dayState?.timeBlock || 0) * 1.5;
      const sunAngle = (hour - 12) * Math.PI / 12;
      skyUniforms.uSunDir.value.set(Math.cos(sunAngle) * 0.6, Math.sin(sunAngle) * 0.8, -0.5).normalize();
      const nightFactor = hour < 6 || hour > 20 ? 1.0 : (hour < 7 || hour > 19 ? 0.5 : 0.0);
      skyUniforms.uNightFactor.value = nightFactor;

      // Fog based on weather
      if (state.currentWeather) {
        oceanUniforms.uFogDensity.value = 0.0014 + (state.currentWeather.fog || 0);
      }

      // Boat physics
      const bp = boatPhysRef.current;
      bp.heading += (bp.targetHeading - bp.heading) * 0.08;
      bp.speed += (bp.targetSpeed - bp.speed) * 0.05;
      bp.x += Math.sin(bp.heading) * bp.speed * dt * 12;
      bp.z += Math.cos(bp.heading) * bp.speed * dt * 12;

      // Clamp to lagoon bounds
      bp.x = THREE.MathUtils.clamp(bp.x, -600, 600);
      bp.z = THREE.MathUtils.clamp(bp.z, -500, 50);

      // Boat position
      const oceanY = getOceanHeightJS(bp.x, bp.z, t, oceanUniforms.uAmp.value);
      boatGroup.position.set(bp.x, oceanY + 0.5, bp.z);
      boatGroup.rotation.y = bp.heading;
      boatGroup.rotation.x = Math.sin(t * 2.5) * 0.02 * bp.speed;
      boatGroup.rotation.z = Math.cos(t * 1.8) * 0.015 * bp.speed;

      // Sail animation
      if (sail && !prefersReducedMotion) {
        const sailPos = sail.geometry.attributes.position;
        const sailTime = t * 1.5;
        for (let i = 0; i < sailPos.count; i++) {
          const x = sailPos.getX(i), y = sailPos.getY(i), z = sailPos.getZ(i);
          const wave = Math.sin(z * 0.6 + sailTime) * 0.15 + Math.sin(x * 0.4 + sailTime * 0.7) * 0.08;
          sailPos.setZ(i, z + wave);
        }
        sailPos.needsUpdate = true;
        sail.geometry.computeVertexNormals();
      }

      // Boom follows sail
      boom.rotation.z = Math.sin(t * 1.2) * 0.15;

      // Buoys bob
      buoyMeshesRef.current.forEach((buoy, i) => {
        const by = getOceanHeightJS(buoy.position.x, buoy.position.z, t, 0.55);
        buoy.position.y = by + 1.25 + Math.sin(t * 1.5 + i) * 0.15;
      });

      // Clam banks
      clamBankMeshesRef.current.forEach(({ mesh, bankId }) => {
        const bank = state.clamBanks.find(b => b.id === bankId);
        if (bank) {
          mesh.visible = state.eraIdx === 3 && !bank.closed;
          mesh.material.opacity = bank.closed ? 0.1 : 0.4 * (bank.biomass / bank.cap);
        }
      });

      // Rain particles
      if (rainParticlesRef.current && state.currentWeather?.force >= 2) {
        const { geometry, mesh, velocities } = rainParticlesRef.current;
        const positions = geometry.attributes.position.array;
        mesh.visible = true;
        mesh.position.set(bp.x, 0, bp.z);
        for (let i = 0; i < positions.length / 3; i++) {
          positions[i * 3 + 1] += velocities[i * 3 + 1] * dt;
          if (positions[i * 3 + 1] < -10) {
            positions[i * 3] = (Math.random() - 0.5) * 200;
            positions[i * 3 + 1] = 100 + Math.random() * 50;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 200;
          }
        }
        geometry.attributes.position.needsUpdate = true;
      } else if (rainParticlesRef.current) {
        rainParticlesRef.current.mesh.visible = false;
      }

      // Camera
      if (state.cameraMode === 'chase') {
        const target = new THREE.Vector3(bp.x - Math.sin(bp.heading) * 30, bp.y + 20, bp.z - Math.cos(bp.heading) * 30);
        camera.position.lerp(target, 0.05);
        camera.lookAt(bp.x, bp.y + 2, bp.z);
      } else if (state.cameraMode === 'first') {
        camera.position.set(bp.x + Math.sin(bp.heading) * 2, bp.y + 3.5, bp.z + Math.cos(bp.heading) * 2);
        camera.lookAt(bp.x + Math.sin(bp.heading) * 50, bp.y + 2, bp.z + Math.cos(bp.heading) * 50);
      }

      composer.render();
    };

    animationIdRef.current = requestAnimationFrame(animate);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationIdRef.current);
      
      // Dispose Three.js resources
      scene.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach(m => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      composer.dispose();
    };
  }, [state.eraIdx, state.cameraMode, state.currentWeather, state.dayState?.timeBlock, state.clamBanks, prefersReducedMotion]);

  // Update boat physics from game state
  useEffect(() => {
    if (!boatGroupRef.current) return;
    
    const bp = boatPhysRef.current;
    
    if (state.fishingState === 'traveling' && state.currentZone) {
      const targetAngle = Math.atan2(state.currentZone.x - bp.x, state.currentZone.z - bp.z);
      bp.targetHeading = targetAngle;
      bp.targetSpeed = state.ship.hasMotor ? 1.0 : 0.7;
    } else if (state.fishingState === 'returning') {
      bp.targetHeading = Math.atan2(-bp.x, -bp.z);
      bp.targetSpeed = state.ship.hasMotor ? 1.0 : 0.7;
    } else if (state.fishingState === 'fishing') {
      bp.targetSpeed = 0;
    } else {
      bp.targetSpeed = 0;
    }
  }, [state.fishingState, state.currentZone, state.ship.hasMotor]);

  // Handle keyboard input
  useEffect(() => {
    const keys = { w: false, a: false, s: false, d: false };
    
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      if (key in keys) keys[key] = true;
    };
    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();
      if (key in keys) keys[key] = false;
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    const updateInput = () => {
      const bp = boatPhysRef.current;
      if (state.fishingState !== 'idle') return; // Autopilot handles movement
      
      if (keys.w) bp.targetSpeed = Math.min(1, bp.targetSpeed + 0.02);
      if (keys.s) bp.targetSpeed = Math.max(-0.5, bp.targetSpeed - 0.02);
      if (keys.a) bp.targetHeading -= 0.03;
      if (keys.d) bp.targetHeading += 0.03;
      
      // Decay
      if (!keys.w && !keys.s) bp.targetSpeed *= 0.98;
    };
    
    const interval = setInterval(updateInput, 16);
    return () => { window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); clearInterval(interval); };
  }, [state.fishingState]);

  return <canvas ref={canvasRef} id="canvas3d" role="application" aria-label="Simulador 3D de pesca Teresina — controla el bragozzo con WASD o botones en pantalla" />;
}

// Helper for text sprites
function makeTextSprite(text, params = {}) {
  const { fontsize = 24, textColor = {r:255,g:255,b:255}, backgroundColor = {r:0,g:0,b:0,a:0.7} } = params;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 512; canvas.height = 128;
  ctx.font = `Bold ${fontsize}px Georgia`;
  ctx.fillStyle = `rgba(${backgroundColor.r},${backgroundColor.g},${backgroundColor.b},${backgroundColor.a})`;
  const tw = ctx.measureText(text).width;
  ctx.fillRect(0, 0, tw + 20, fontsize + 20);
  ctx.fillStyle = `rgb(${textColor.r},${textColor.g},${textColor.b})`;
  ctx.fillText(text, 10, fontsize + 10);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  return new THREE.Sprite(mat);
}