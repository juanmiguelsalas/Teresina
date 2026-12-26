import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ZONES, CLAM_BANKS_INIT, WEATHER_DECK } from '../data/gameData.js';
import { createOceanSystem, getOceanHeightJS } from './OceanShader.js';
import { createSkyDome } from './SkyShader.js';
import { createPBRTextures, createSailTextureController } from './Textures.js';
import { buildDetailedBragozzo, flutterSails } from './BragozzoBuilder.js';
import { WeatherFx } from './WeatherFx.js';
import { DayCycle } from './DayCycle.js';
import { EraGrade } from './EraGrade.js';
import { createHarborLights, createGlowSprite } from './HarborLights.js';
import { SeaLife } from './SeaLife.js';
import { WakeTrail } from './WakeTrail.js';
import { buildEraKit, applyEra, updateEraLights, ExhaustSmoke } from './EraKit.js';
import { createDeckProps } from './DeckProps.js';
import { FlotillaManager } from './FlotillaManager.js';
import { modelToGlbUrl, revokeGlbUrl } from '../sc3d/scultaService.js';

export class World3D {
  constructor(canvas, getState) {
    this.canvas = canvas;
    this.getState = getState;
    this.callbacks = { onArrived: () => {}, onLog: () => {}, onSeaTick: () => {} };
    this.keys = {};
    this.camMode = 0;
    this.camYaw = 0.65;
    this.camPitch = 0.32;
    this.camDist = 24;
    this.boatPhys = { x: 0, z: 6, heading: 0, speed: 0, autopilot: false, targetX: 0, targetZ: 0 };
    this.flotillaManager = null;
    this.animating = true;
    this.scultaModels = [];

    // Vectores reutilizables de cámara para evitar asignaciones por frame.
    this._camTarget = new THREE.Vector3();
    this._camDesired = new THREE.Vector3();
    this._helmPos = new THREE.Vector3();
    this._bowLook = new THREE.Vector3();
  }

  init(callbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.5, 1600);

    this.hemiLight = new THREE.HemisphereLight(0xd9ecff, 0x203a4a, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe7c2, 2.2);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.left = -75; this.sunLight.shadow.camera.right = 75;
    this.sunLight.shadow.camera.top = 75; this.sunLight.shadow.camera.bottom = -75;
    this.scene.add(this.sunLight);

    this.sky = createSkyDome();
    this.scene.add(this.sky.mesh);

    this.ocean = createOceanSystem(this.sky.uniforms);
    this.scene.add(this.ocean.mesh);

    this.textures = createPBRTextures();
    this.sailCtrl = createSailTextureController();

    this.teresina3D = buildDetailedBragozzo({ textures: this.textures, sailTex: this.sailCtrl.texture, isCompanion: false });
    this.teresina3D.group.rotation.order = 'YXZ';
    this.scene.add(this.teresina3D.group);
    this.eraKit = buildEraKit(this.teresina3D);
    this.deckProps = createDeckProps(this.teresina3D.group, this.textures);
    this.teresinaGlow = createGlowSprite(this.teresina3D.group, this.teresina3D.lanternLight.position, 4);

    this.assunta3D = buildDetailedBragozzo({ textures: this.textures, sailTex: null, isCompanion: true });
    this.assunta3D.group.visible = false;
    this.scene.add(this.assunta3D.group);

    this.buildHarbor();
    this.harborLights = createHarborLights(this.scene);
    this.beaconGlow = createGlowSprite(this.scene, new THREE.Vector3(27, 17.4, 19), 9, 0xffe19c);

    this.weatherFx = new WeatherFx(this.scene, this.ocean, this.sky);
    this.dayCycle = new DayCycle(this.sky, this.sunLight, this.hemiLight);
    this.eraGrade = new EraGrade(this.canvas);
    this.seaLife = new SeaLife(this.scene);
    this.wake = new WakeTrail(this.scene);
    this.smoke = new ExhaustSmoke(this.scene);
    this.bindInput();

    this.flotillaManager = new FlotillaManager(this.scene, this.textures);

    this.clock = new THREE.Clock();
    this.animate();
  }

  buildHarbor() {
    const env = new THREE.Group();
    const pier = new THREE.Mesh(new THREE.BoxGeometry(64, 4.2, 26), new THREE.MeshStandardMaterial({ map: this.textures.stoneTex, roughness: 0.88 }));
    pier.position.set(0, 0.6, 28); pier.receiveShadow = true;
    env.add(pier);

    const squeroWall = new THREE.Mesh(new THREE.BoxGeometry(15, 5.2, 12), new THREE.MeshStandardMaterial({ map: this.textures.brickTex, roughness: 0.85 }));
    squeroWall.position.set(-16, 5.1, 30); squeroWall.castShadow = true;
    env.add(squeroWall);

    const roofGeo = new THREE.ConeGeometry(10.8, 3.8, 4); roofGeo.rotateY(Math.PI / 4);
    const roofMat = new THREE.MeshStandardMaterial({ map: this.textures.roofTex, roughness: 0.82 });
    const squeroRoof = new THREE.Mesh(roofGeo, roofMat);
    squeroRoof.position.set(-16, 9.5, 30); squeroRoof.scale.set(1.15, 1, 0.95);
    env.add(squeroRoof);

    const lonja = new THREE.Mesh(new THREE.BoxGeometry(18, 5.5, 11), new THREE.MeshStandardMaterial({ color: 0xdfd0b4, roughness: 0.8 }));
    lonja.position.set(14, 5.2, 30); lonja.castShadow = true;
    env.add(lonja);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.9, 14, 10), new THREE.MeshStandardMaterial({ map: this.textures.brickTex }));
    tower.position.set(27, 9.5, 19);
    env.add(tower);

    this.lighthouseBeacon = new THREE.SpotLight(0xffe19c, 0, 140, Math.PI / 6, 0.5);
    this.lighthouseBeacon.position.set(27, 17.2, 19);
    this.lighthouseBeacon.target.position.set(0, 0, -40);
    env.add(this.lighthouseBeacon, this.lighthouseBeacon.target);

    const pileMat = new THREE.MeshStandardMaterial({ map: this.textures.oakTex.map, roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const bz = -14 - i * 20;
      [-15, 15].forEach(bx => {
        const cluster = new THREE.Group();
        [[0,0],[0.38,0.22],[-0.35,0.26]].forEach(([ox, oz], idx) => {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 4.6, 7), pileMat);
          p.position.set(ox, 1.5, oz); p.rotation.z = (idx - 1) * 0.05;
          cluster.add(p);
        });
        cluster.position.set(bx, 0, bz);
        env.add(cluster);
      });
    }

    const addBuoy = (x, z, color) => {
      const g = new THREE.Group();
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.0, 10), new THREE.MeshStandardMaterial({ color }));
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.5, 6), new THREE.MeshStandardMaterial({ color: 0x33363a }));
      mast.position.y = 1.5;
      g.add(fl, mast); g.position.set(x, 0, z);
      env.add(g);
    };
    Object.values(ZONES).forEach((z, i) => addBuoy(z.x, z.z, [0x4caf50, 0xff9800, 0xe53935][i]));
    CLAM_BANKS_INIT.forEach(c => addBuoy(c.x, c.z, 0x00bcd4));
    this.scene.add(env);
  }

  bindInput() {
    this._onKeyDown = (e) => { this.keys[e.key.toLowerCase()] = true; };
    this._onKeyUp = (e) => { this.keys[e.key.toLowerCase()] = false; };
    this._onBlur = () => { this.keys = {}; };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);

    let dragging = false, lastX = 0, lastY = 0;
    this._onMouseDown = (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; };
    this._onMouseUp = () => { dragging = false; };
    this._onMouseMove = (e) => {
      if (!dragging) { return; }
      this.camYaw -= (e.clientX - lastX) * 0.006;
      this.camPitch = Math.max(0.08, Math.min(1.15, this.camPitch + (e.clientY - lastY) * 0.005));
      lastX = e.clientX; lastY = e.clientY;
    };
    this._onWheel = (e) => {
      this.camDist = Math.max(11, Math.min(65, this.camDist + e.deltaY * 0.02));
    };
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: true });
    this._onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', this._onResize);
  }

  setKey(k, down) { this.keys[k] = down; }

  triggerCastAnimation() { this.deckProps.triggerCastAnimation(); }

  toggleCameraMode() {
    this.camMode = (this.camMode + 1) % 3;
    return ['Órbita', 'Timón', 'Panorámica'][this.camMode];
  }

  resetBoatToPort() {
    this.boatPhys = { x: 0, z: 4, heading: 0, speed: 0, autopilot: false, targetX: 0, targetZ: 0 };
  }

  setAutopilot(target) {
    this.boatPhys.targetX = target.x;
    this.boatPhys.targetZ = target.z;
    this.boatPhys.autopilot = true;
  }

  spawnFlotilla() {
    const G = this.getState();
    if (this.flotillaManager) { this.flotillaManager.spawnForDay(G); }
  }

  setStormEscort(active) {
    if (!this.flotillaManager) { return null; }
    if (active) {
      return this.flotillaManager.activateStormEscort(this.boatPhys);
    }
    this.flotillaManager.clearEscort();
    return null;
  }

  syncVisuals() {
    const G = this.getState();
    this.sailCtrl.redraw(G.ship);
    applyEra(this.eraKit, G.eraIdx, G.ship);
    this.eraGrade.setEra(G.eraIdx);
    this.deckProps.syncDeckCargo(G.dayState.hold);

    while (this.teresina3D.hullScarsGroup.children.length) {
      const child = this.teresina3D.hullScarsGroup.children[0];
      this.teresina3D.hullScarsGroup.remove(child);
      if (child.geometry) { child.geometry.dispose(); }
      if (child.material) { child.material.dispose(); }
    }

    G.ship.scars.filter((s) => s.part === 'casco' || s.part === 'pintura').forEach((_, idx) => {
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.24, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x24170e, roughness: 0.95 })
      );
      plate.position.set(idx % 2 === 0 ? -1.45 : 1.45, 0.65 + (idx % 3) * 0.14, -2.0 + (idx * 1.1) % 4.5);
      this.teresina3D.hullScarsGroup.add(plate);
    });
  }

  async loadScultaModel(code, position = { x: 0, y: 0, z: 0 }, opts = {}) {
    const url = await modelToGlbUrl(code, opts);
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url);
    revokeGlbUrl(url);
    gltf.scene.position.set(position.x, position.y, position.z);
    gltf.scene.name = opts.name || 'sculta-model';
    this.scene.add(gltf.scene);
    this.scultaModels.push({ gltf, url });
    return gltf;
  }

  async loadScultaModelAtBoat(code, opts = {}) {
    return this.loadScultaModel(code, { x: this.boatPhys.x, y: 0, z: this.boatPhys.z }, opts);
  }

  animate() {
    if (!this.animating) { return; }
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    const G = this.getState();

    const weather = G.dayState.activeWeather || WEATHER_DECK[0];

    this.dayCycle.update(dt, G);
    this.weatherFx.update(dt, weather, this.boatPhys, { sunLight: this.sunLight, hemiLight: this.hemiLight });
    const waveAmp = this.weatherFx.waveAmp;
    const lamps = this.dayCycle.lamps;
    this.ocean.uniforms.uTime.value = t;
    this.sky.uniforms.uTime.value = t;
    this.eraGrade.update(dt, performance.now());

    this.ocean.uniforms.uFogDensity.value += (0.0011 + (weather.fog || 0) - this.ocean.uniforms.uFogDensity.value) * 0.05;

    this.teresina3D.lanternLight.intensity = lamps * 3.2;
    this.teresinaGlow.material.opacity = lamps * 0.85;
    this.lighthouseBeacon.intensity = lamps * 4.5;
    const sweep = t * 0.6;
    this.lighthouseBeacon.target.position.set(27 + Math.sin(sweep) * 70, 0, 19 + Math.cos(sweep) * 70);
    this.beaconGlow.material.opacity = lamps * (0.45 + 0.55 * Math.max(0, Math.sin(sweep * 2)));
    this.harborLights.update(lamps, t);
    updateEraLights(this.eraKit, lamps);

    this.teresina3D.exhaustGroup.visible = G.ship.hasMotor;
    this.teresina3D.dredgeGroup.visible = G.ship.hasDredge;

    let steerNow = 0;
    if (G.phase === 'mar') {
      let steer = (this.keys['a'] || this.keys['arrowleft'] ? 1 : 0) - (this.keys['d'] || this.keys['arrowright'] ? 1 : 0);
      let thrust = (this.keys['w'] || this.keys['arrowup'] ? 1 : 0) - (this.keys['s'] || this.keys['arrowdown'] ? 0.35 : 0);

      if (this.boatPhys.autopilot) {
        const dx = this.boatPhys.targetX - this.boatPhys.x;
        const dz = this.boatPhys.targetZ - this.boatPhys.z;
        if (Math.hypot(dx, dz) < 16) {
          this.boatPhys.autopilot = false;
          this.boatPhys.speed = 0;
          this.callbacks.onArrived();
        } else {
          let diff = Math.atan2(-dx, -dz) - this.boatPhys.heading;
          while (diff > Math.PI) { diff -= Math.PI * 2; }
          while (diff < -Math.PI) { diff += Math.PI * 2; }
          steer = Math.max(-1, Math.min(1, diff * 2.2));
          thrust = 1;
        }
      }

      const motorBonus = (G.ship.hasMotor && G.dayState.fuelBought > 0) ? 1.0 : 0;
      const windPush = weather.force === 0 ? (motorBonus ? 0.9 : 0.28) : (0.55 + weather.force * 0.2 + motorBonus * 0.5);
      this.boatPhys.heading += steer * 1.35 * dt;
      this.boatPhys.speed += (thrust * 14 * windPush - this.boatPhys.speed) * 2.8 * dt;
      this.boatPhys.x = Math.max(-165, Math.min(165, this.boatPhys.x - Math.sin(this.boatPhys.heading) * this.boatPhys.speed * dt));
      this.boatPhys.z = Math.min(10, Math.max(-340, this.boatPhys.z - Math.cos(this.boatPhys.heading) * this.boatPhys.speed * dt));
      steerNow = steer;
      this.teresina3D.rudderGroup.rotation.y = steer * 0.48;
      this.callbacks.onSeaTick(this.boatPhys);
    } else {
      this.boatPhys.x += (0 - this.boatPhys.x) * 0.08;
      this.boatPhys.z += (6 - this.boatPhys.z) * 0.08;
      this.boatPhys.heading += (0 - this.boatPhys.heading) * 0.08;
      this.boatPhys.speed *= 0.9;
    }

    const puff = 0.28 + weather.force * 0.25;
    if (this.flotillaManager) {
      this.flotillaManager.update(dt, t, waveAmp, G, this.boatPhys, this.callbacks.onPatrolIntercept, lamps, puff);
    }

    this.ocean.uniforms.uBoatPos.value.set(this.boatPhys.x, 0, this.boatPhys.z);
    this.ocean.uniforms.uBoatHeading.value = this.boatPhys.heading;
    this.ocean.uniforms.uBoatSpeed.value = Math.abs(this.boatPhys.speed);

    const yC = getOceanHeightJS(this.boatPhys.x, this.boatPhys.z, t, waveAmp);
    const yBow = getOceanHeightJS(this.boatPhys.x - Math.sin(this.boatPhys.heading) * 4.2, this.boatPhys.z - Math.cos(this.boatPhys.heading) * 4.2, t, waveAmp);
    const yPort = getOceanHeightJS(this.boatPhys.x - Math.cos(this.boatPhys.heading) * 1.4, this.boatPhys.z + Math.sin(this.boatPhys.heading) * 1.4, t, waveAmp);

    this.teresina3D.group.position.set(this.boatPhys.x, yC - 0.16, this.boatPhys.z);
    this.teresina3D.group.rotation.set((yBow - yC) * 0.12, this.boatPhys.heading, (yC - yPort) * 0.18 + Math.sin(t * 1.4) * 0.025 * waveAmp);

    flutterSails(this.teresina3D, puff);

    const atSea = G.phase === 'mar';
    this.wake.update(dt, t, waveAmp, this.boatPhys, atSea);
    this.smoke.update(dt, this.teresina3D, this.boatPhys.speed, atSea && G.ship.hasMotor, { x: this.weatherFx.cur.dx, z: this.weatherFx.cur.dz });
    this.seaLife.update(dt, t, G, this.boatPhys, weather, waveAmp);
    this.deckProps.update(dt, t, steerNow);

    this.assunta3D.group.visible = (atSea && G.dayState.paranza);
    if (this.assunta3D.group.visible) {
      const ax = this.boatPhys.x + 12, az = this.boatPhys.z + 3;
      this.assunta3D.group.position.set(ax, getOceanHeightJS(ax, az, t, waveAmp) - 0.16, az);
      this.assunta3D.group.rotation.copy(this.teresina3D.group.rotation);
      flutterSails(this.assunta3D, puff);
    }

    if (this.camMode === 1) {
      this._helmPos.set(0.45, 2.75, 4.1).applyMatrix4(this.teresina3D.group.matrixWorld);
      this._bowLook.set(0, 1.9, -12).applyMatrix4(this.teresina3D.group.matrixWorld);
      this.camera.position.lerp(this._helmPos, 0.18);
      this.camera.lookAt(this._bowLook);
    } else {
      const dist = this.camMode === 2 ? 44 : this.camDist;
      const pitch = this.camMode === 2 ? 0.52 : this.camPitch;
      this._camTarget.set(this.boatPhys.x, 1.9, this.boatPhys.z);
      this._camDesired.set(
        this._camTarget.x + Math.sin(this.camYaw) * Math.cos(pitch) * dist,
        Math.max(1.5, this._camTarget.y + Math.sin(pitch) * dist),
        this._camTarget.z + Math.cos(this.camYaw) * Math.cos(pitch) * dist
      );
      this.camera.position.lerp(this._camDesired, 0.12);
      this.camera.lookAt(this._camTarget);
    }

    this.sky.mesh.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.animating = false;
    this.scultaModels.forEach(({ gltf }) => {
      this.scene.remove(gltf.scene);
      gltf.scene.traverse((node) => {
        if (node.isMesh) {
          node.geometry.dispose();
          if (node.material) {
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            mats.forEach((m) => m.dispose());
          }
        }
      });
    });
    this.scultaModels = [];

    this.weatherFx?.dispose();
    this.eraGrade?.dispose();
    this.seaLife?.dispose();
    this.wake?.dispose();
    this.smoke?.dispose();
    this.deckProps?.dispose();
    this.flotillaManager?.dispose();
    this.harborLights?.dispose();
    this.sailCtrl?.texture?.dispose();
    if (this.textures) {
      this.textures.oakTex.map.dispose();
      this.textures.oakTex.bumpMap.dispose();
      this.textures.larchTex.map.dispose();
      this.textures.larchTex.bumpMap.dispose();
      this.textures.stoneTex.dispose();
      this.textures.brickTex.dispose();
      this.textures.roofTex.dispose();
      this.textures.canvasBump.dispose();
    }

    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('wheel', this._onWheel);

    if (this.renderer) {
      this.renderer.dispose();
    }
    if (this.scene) {
      this.scene.traverse((node) => {
        if (node.isMesh || node.isSprite || node.isPoints) {
          if (node.geometry) { node.geometry.dispose(); }
          if (node.material) {
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            mats.forEach((m) => m.dispose());
          }
        }
      });
    }
  }
}