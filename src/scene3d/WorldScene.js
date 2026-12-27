import * as THREE from 'three';
import { WEATHER_DECK, HARBOR_DOCKS, PORTS } from '../data/gameData.js';
import { clampHarborPos } from '../engine/harborNav.js';
import { computeSailState, TRIM_MODE } from '../engine/sailPhysics.js';
import { createOceanSystem, getOceanHeightJS } from './OceanShader.js';
import { createSkyDome } from './SkyShader.js';
import { createPBRTextures, createSailTextureController } from './Textures.js';
import { buildDetailedBragozzo, flutterSails, hullSurfaceX, hullSlopeY } from './BragozzoBuilder.js';
import { buildHarborEnvironment, animateHarborSails, LIGHTHOUSE_POS } from './HarborBuilder.js';
import { WeatherFx } from './WeatherFx.js';
import { DayCycle } from './DayCycle.js';
import { PostProcess } from './PostProcess.js';
import { createHarborLights, createGlowSprite } from './HarborLights.js';
import { SeaLife } from './SeaLife.js';
import { WakeTrail } from './WakeTrail.js';
import { buildEraKit, applyEra, updateEraLights, ExhaustSmoke } from './EraKit.js';
import { createDeckProps } from './DeckProps.js';
import { HarborLife } from './HarborLife.js';
import { FlotillaManager } from './FlotillaManager.js';
import { WorldPicker, PICK_KIND } from './WorldPicker.js';
import { WaypointFx } from './WaypointFx.js';
import { AssetLoader, MODEL_KEY } from './AssetLoader.js';
import { SoundEngine } from '../audio/SoundEngine.js';

export const NAV_MODE = Object.freeze({
  LOCKED: 'locked',
  HARBOR: 'harbor'
});

export const SEA_LOCK = Object.freeze({
  OPEN: 'open',
  LOCKED: 'locked'
});

export const DRAWER_OFFSET = Object.freeze({
  CLOSED: 0,
  OPEN: 1
});

const SEA_ARRIVE_DIST = 16;
const WATER_ARRIVE_DIST = 4.5;
const DOCK_ARRIVE_DIST = 4.5;
const HARBOR_MIN_Z = -90;
const PORT_SPAWN_Z = 26;
const HARBOR_BASE_SPEED = 9.5;
const DRAWER_VIEW_SHIFT = 0.16;

export class World3D {
  constructor(canvas, getState) {
    this.canvas = canvas;
    this.getState = getState;
    this.callbacks = { onArrived: () => {}, onLog: () => {}, onSeaTick: () => {}, onPatrolIntercept: () => {} };
    this.keys = {};
    this.camMode = 0;
    this.camYaw = 0.65;
    this.camPitch = 0.32;
    this.camDist = 24;
    this.boatPhys = {
      x: 0,
      z: PORT_SPAWN_Z,
      heading: 0,
      speed: 0,
      autopilot: false,
      targetX: 0,
      targetZ: 0,
      sailPoint: 'calm',
      sailEfficiency: 1,
      luffing: false,
      windDx: 0,
      windDz: 0
    };
    this.trimMode = TRIM_MODE.AUTO;
    this.manualTrim = 0;
    this.sailYawCur = 0;
    this.heelCur = 0;
    this.harborNavMode = NAV_MODE.LOCKED;
    this.seaLockMode = SEA_LOCK.OPEN;
    this.autopilotStopDist = SEA_ARRIVE_DIST;
    this.autopilotDockId = null;
    this.autopilotPortId = null;
    this.autopilotQueue = [];
    this.harborAnimatedSails = [];
    this.harborDisposables = [];
    this.pickables = [];
    this.buoys = [];
    this.drawerOffsetTarget = 0;
    this.drawerOffsetCur = 0;
    this._lastDrawerOffset = 0;
    this._drawerOffsetDirty = false;
    this.flotillaManager = null;
    this.animating = true;
    this._rafId = 0;

    // Vectores y objetos scratch reutilizables para evitar asignaciones por frame.
    this._camTarget = new THREE.Vector3();
    this._camDesired = new THREE.Vector3();
    this._helmPos = new THREE.Vector3();
    this._bowLook = new THREE.Vector3();
    this._dayLightArg = { sunLight: null, hemiLight: null };
    this._smokeWindArg = { x: 0, z: 0 };
    this._soundStateArg = { waveAmp: 0, windForce: 0, speed: 0, motorOn: false, fog: 0, flash: 0, nearShore: true };
    this._sailInputArg = { heading: 0, windX: 0, windZ: 0, windForce: 0, sailCond: 100, motorActive: false, trimMode: TRIM_MODE.AUTO, manualTrim: 0 };
    this._scarGeo = null;
    this._scarMat = null;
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
    this.scene.fog = new THREE.FogExp2(0xc5dce8, 0.00095);
    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.5, 2600);

    // IBL procedimental ligero para reflejos realistas en bronce, hierro, cobre y madera.
    this.envRT = this.buildEnvMap();
    this.scene.environment = this.envRT.texture;

    this.hemiLight = new THREE.HemisphereLight(0xd9ecff, 0x203a4a, 0.82);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe7c2, 2.25);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.035;
    this.sunLight.shadow.camera.left = -125; this.sunLight.shadow.camera.right = 125;
    this.sunLight.shadow.camera.top = 125; this.sunLight.shadow.camera.bottom = -115;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.sky = createSkyDome();
    this.scene.add(this.sky.mesh);

    this.ocean = createOceanSystem(this.sky.uniforms);
    this.scene.add(this.ocean.mesh);

    this.textures = createPBRTextures();
    this.sailCtrl = createSailTextureController();

    this.teresina3D = buildDetailedBragozzo({ textures: this.textures, sailTex: this.sailCtrl.texture, isCompanion: false });
    this.teresina3D.group.rotation.order = 'YXZ';
    this.teresina3D.group.userData.pick = { kind: PICK_KIND.BOAT, id: 'teresina', label: 'Bragozzo "Teresina"' };
    this.scene.add(this.teresina3D.group);
    this.eraKit = buildEraKit(this.teresina3D);
    this.deckProps = createDeckProps(this.teresina3D.group, this.textures);
    this.teresinaGlow = createGlowSprite(this.teresina3D.group, this.teresina3D.lanternLight.position, 4);

    this.assunta3D = buildDetailedBragozzo({ textures: this.textures, sailTex: null, isCompanion: true });
    this.assunta3D.group.visible = false;
    this.scene.add(this.assunta3D.group);

    this.buildHarbor();
    this.harborLights = createHarborLights(this.scene);
    this.beaconGlow = createGlowSprite(this.scene, new THREE.Vector3(LIGHTHOUSE_POS.x, 17.4, LIGHTHOUSE_POS.z), 9, 0xffe19c);

    this.weatherFx = new WeatherFx(this.scene, this.ocean, this.sky);
    this.dayCycle = new DayCycle(this.sky, this.sunLight, this.hemiLight);
    this.postProcess = new PostProcess(this.renderer, this.scene, this.camera);
    this.harborLife = new HarborLife(this.scene);
    this.sound = new SoundEngine();
    this.seaLife = new SeaLife(this.scene);
    this.wake = new WakeTrail(this.scene);
    this.smoke = new ExhaustSmoke(this.scene);
    this.waypointFx = new WaypointFx(this.scene);
    this.bindInput();

    this.picker = new WorldPicker(
      this.canvas,
      this.camera,
      () => [this.teresina3D.group, ...this.pickables],
      {
        onPick: (hit) => this.callbacks.onPick?.(hit),
        onHover: (hit) => this.callbacks.onHover?.(hit)
      }
    );

    this.flotillaManager = new FlotillaManager(this.scene, this.textures);
    this.assetLoader = new AssetLoader();
    this.hydrateOptionalModels();

    this.clock = new THREE.Clock();
    this.animate();
  }

  hydrateOptionalModels() {
    const dockMap = {};
    this.pickables.forEach((p) => {
      const pick = p?.userData?.pick;
      if (pick?.kind !== PICK_KIND.DOCK) {
        return;
      }
      if (pick.id === 'muelle') {
        dockMap[MODEL_KEY.PESCHERIA] = p;
      } else if (pick.id === 'squero') {
        dockMap[MODEL_KEY.SQUERO] = p;
      } else if (pick.id === 'veleria') {
        dockMap[MODEL_KEY.VELERIA] = p;
      }
    });

    this.assetLoader.hydrateScene({
      teresinaRig: this.teresina3D,
      sailTex: this.sailCtrl?.texture || null,
      dockMap
    }).then((loaded) => {
      if (loaded?.length && this.animating) {
        this.syncVisuals();
      }
    });
  }

  buildHarbor() {
    const { lighthouseBeacon, animatedSails, disposables, pickables, buoys, town, riviera } = buildHarborEnvironment(this.scene, this.textures);
    this.lighthouseBeacon = lighthouseBeacon;
    this.harborAnimatedSails = animatedSails || [];
    this.harborDisposables = disposables || [];
    this.pickables = pickables || [];
    this.buoys = buoys || [];
    this.town = town || null;
    this.riviera = riviera || null;
  }

  bindInput() {
    this._onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) { return; }
      if (typeof document !== 'undefined' && document.activeElement?.closest?.('.logbook-drawer')) { return; }
      this.sound?.unlock();
      this.keys[e.key.toLowerCase()] = true;
    };
    this._onKeyUp = (e) => { this.keys[e.key.toLowerCase()] = false; };
    this._onBlur = () => { this.keys = {}; };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);

    let dragging = false, lastX = 0, lastY = 0;
    this._onPointerDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) { return; }
      this.sound?.unlock();
      dragging = true; lastX = e.clientX; lastY = e.clientY;
    };
    this._onPointerUp = () => { dragging = false; };
    this._onPointerMove = (e) => {
      if (!dragging) { return; }
      this.camYaw -= (e.clientX - lastX) * 0.006;
      this.camPitch = Math.max(0.08, Math.min(1.15, this.camPitch + (e.clientY - lastY) * 0.005));
      lastX = e.clientX; lastY = e.clientY;
    };
    this._onWheel = (e) => {
      this.camDist = Math.max(11, Math.min(65, this.camDist + e.deltaY * 0.02));
    };
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    window.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: true });
    this._onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.postProcess?.setSize(window.innerWidth, window.innerHeight);
      this._drawerOffsetDirty = true;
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
    this.boatPhys = {
      x: 0,
      z: PORT_SPAWN_Z,
      heading: 0,
      speed: 0,
      autopilot: false,
      targetX: 0,
      targetZ: 0,
      sailPoint: 'calm',
      sailEfficiency: 1,
      luffing: false,
      windDx: 0,
      windDz: 0
    };
    this.autopilotDockId = null;
    this.autopilotPortId = null;
    this.autopilotQueue = [];
    this.autopilotStopDist = SEA_ARRIVE_DIST;
    this.waypointFx?.clear();
    this.wake?.reset?.();
  }

  setAutopilot(target) {
    this.boatPhys.targetX = target.x;
    this.boatPhys.targetZ = target.z;
    this.boatPhys.autopilot = true;
    this.autopilotStopDist = SEA_ARRIVE_DIST;
    this.autopilotDockId = null;
    this.autopilotPortId = null;
    this.autopilotQueue = [];
    this.waypointFx?.setTarget(target.x, target.z);
  }

  sailToPoint(x, z) {
    const G = this.getState();
    if (G.phase === 'mar' && this.seaLockMode === SEA_LOCK.LOCKED) {
      return;
    }
    const isHarbor = G.phase === 'tierra';
    if (isHarbor) {
      this.harborNavMode = NAV_MODE.HARBOR;
    }
    const clamped = clampHarborPos(x, isHarbor ? Math.max(HARBOR_MIN_Z, z) : z);
    this.boatPhys.targetX = clamped.x;
    this.boatPhys.targetZ = clamped.z;
    this.boatPhys.autopilot = true;
    this.autopilotStopDist = WATER_ARRIVE_DIST;
    this.autopilotDockId = null;
    this.autopilotPortId = null;
    this.autopilotQueue = [];
    this.waypointFx?.setTarget(clamped.x, clamped.z);
  }

  setDrawerOffset(mode) {
    this.drawerOffsetTarget = mode === DRAWER_OFFSET.OPEN ? DRAWER_VIEW_SHIFT : 0;
  }

  setHarborNav(mode) {
    this.harborNavMode = mode;
    if (mode === NAV_MODE.LOCKED) {
      this.boatPhys.autopilot = false;
      this.boatPhys.speed = 0;
      this.autopilotQueue = [];
      this.waypointFx?.clear();
    }
  }

  // Congela el barco y la patrulla mientras hay un modal de mar bloqueado (temporal/criba/patrulla).
  setSeaLocked(mode) {
    this.seaLockMode = mode;
    if (mode === SEA_LOCK.LOCKED) {
      this.boatPhys.autopilot = false;
      this.boatPhys.speed = 0;
      this.autopilotQueue = [];
      this.waypointFx?.clear();
    }
  }

  toggleMute() {
    return this.sound ? this.sound.toggleMute() : false;
  }

  playClick() {
    this.sound?.unlock();
    this.sound?.playClick();
  }

  playBell() {
    this.sound?.playBell();
  }

  sailToPort(portId) {
    const G = this.getState();
    if (G.phase === 'mar' && this.seaLockMode === SEA_LOCK.LOCKED) {
      return;
    }
    const port = PORTS[portId];
    if (!port) {
      return;
    }

    // Ruta en etapas: primero salir a mar libre (z <= -82) si cruza escolleras, luego bocana (entryX/entryZ) y dársena.
    const route = [];
    const needsSeaClearance = this.boatPhys.z > -72 && Math.abs(this.boatPhys.x - port.x) > 25;
    if (needsSeaClearance) {
      route.push({ x: this.boatPhys.x, z: -82, stopDist: 14 });
    }
    const outsideCanal = Math.abs(this.boatPhys.x - port.x) > 14 || this.boatPhys.z < port.entryZ;
    if (outsideCanal && port.entryX !== undefined && port.entryZ !== undefined) {
      route.push({ x: port.entryX, z: port.entryZ, stopDist: 14 });
    }
    route.push({ x: port.x, z: port.z, stopDist: Math.max(12, port.radius * 0.72) });

    const first = route.shift();
    this.autopilotQueue = route;
    this.boatPhys.targetX = first.x;
    this.boatPhys.targetZ = first.z;
    this.boatPhys.autopilot = true;
    this.autopilotStopDist = first.stopDist;
    this.autopilotDockId = null;
    this.autopilotPortId = port.isHome ? null : port.id;
    this.waypointFx?.setTarget(port.x, port.z);
  }

  sailToDock(dockId) {
    const dock = HARBOR_DOCKS[dockId];
    if (!dock) {
      return;
    }
    this.harborNavMode = NAV_MODE.HARBOR;
    this.boatPhys.targetX = dock.x;
    this.boatPhys.targetZ = dock.z;
    this.boatPhys.autopilot = true;
    this.autopilotStopDist = DOCK_ARRIVE_DIST;
    this.autopilotDockId = dockId;
    this.autopilotPortId = null;
    this.autopilotQueue = [];
    this.waypointFx?.setTarget(dock.x, dock.z);
  }

  previewHeraldry(heraldry) {
    const G = this.getState();
    this.sailCtrl.redraw({ ...G.ship, heraldry });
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
    this.postProcess?.setEra(G.eraIdx);
    this.town?.setEra(G.eraIdx);
    this.town?.setSeason(G.seasonIdx);
    this.riviera?.setEra(G.eraIdx);
    this.deckProps.syncDeckCargo(G.dayState.hold);
    this.deckProps.syncCrew?.(G);

    const activeBuoyGroup = G.eraIdx === 3 ? 'clam' : 'fish';
    this.buoys.forEach((b) => {
      b.visible = b.userData.pick?.eraGroup === activeBuoyGroup;
    });

    while (this.teresina3D.hullScarsGroup.children.length) {
      this.teresina3D.hullScarsGroup.remove(this.teresina3D.hullScarsGroup.children[0]);
    }

    const hullScars = G.ship.scars.filter((s) => s.part === 'casco' || s.part === 'pintura');
    if (hullScars.length > 0 && !this._scarGeo) {
      this._scarGeo = new THREE.BoxGeometry(0.05, 0.24, 0.72);
      this._scarMat = new THREE.MeshStandardMaterial({ color: 0x24170e, roughness: 0.95 });
    }
    hullScars.forEach((_, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      const sz = -2.0 + (idx * 1.1) % 4.4;
      const sy = 0.65 + (idx % 3) * 0.14;
      const sx = hullSurfaceX(sz, sy) + 0.02;
      const plate = new THREE.Mesh(this._scarGeo, this._scarMat);
      plate.position.set(side * sx, sy, sz);
      plate.rotation.y = side * hullSlopeY(sz);
      this.teresina3D.hullScarsGroup.add(plate);
    });
  }

  animate() {
    if (!this.animating) { return; }
    this._rafId = requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    const G = this.getState();

    const weather = G.dayState.activeWeather || WEATHER_DECK[0];

    this.dayCycle.update(dt, G, this.boatPhys);
    this._dayLightArg.sunLight = this.sunLight;
    this._dayLightArg.hemiLight = this.hemiLight;
    this.weatherFx.update(dt, weather, this.boatPhys, this._dayLightArg);
    const waveAmp = this.weatherFx.waveAmp;
    const lamps = this.dayCycle.lamps;
    this.ocean.uniforms.uTime.value = t;
    this.sky.uniforms.uTime.value = t;

    const fogAlpha = 1 - Math.exp(-3.0 * dt);
    this.ocean.uniforms.uFogDensity.value += (0.00075 + (weather.fog || 0) - this.ocean.uniforms.uFogDensity.value) * fogAlpha;

    this.teresina3D.lanternLight.intensity = lamps * 3.2;
    this.teresinaGlow.material.opacity = lamps * 0.85;
    this.lighthouseBeacon.intensity = lamps * 4.5;
    const sweep = t * 0.6;
    this.lighthouseBeacon.target.position.set(
      LIGHTHOUSE_POS.x + Math.sin(sweep) * 75,
      0,
      LIGHTHOUSE_POS.z + Math.cos(sweep) * 75
    );
    this.beaconGlow.material.opacity = lamps * (0.45 + 0.55 * Math.max(0, Math.sin(sweep * 2)));
    this.harborLights.update(lamps, t);
    this.town?.update(lamps, t);
    this.riviera?.update(lamps, t);
    this.harborLife?.update(t, this.sky.uniforms?.uNightFactor?.value || 0);
    updateEraLights(this.eraKit, lamps);

    this.teresina3D.exhaustGroup.visible = G.ship.hasMotor;
    this.teresina3D.dredgeGroup.visible = G.ship.hasDredge;

    let steerNow = 0;
    const isHarborNav = G.phase === 'tierra' && this.harborNavMode === NAV_MODE.HARBOR;
    const seaLocked = G.phase === 'mar' && this.seaLockMode === SEA_LOCK.LOCKED;
    const canSail = (G.phase === 'mar' && !seaLocked) || isHarborNav;

    const motorOk = G.ship.hasMotor && G.ship.motor > 10 && G.dayState.fuelBought > 0;
    const sailIn = this._sailInputArg;
    sailIn.heading = this.boatPhys.heading;
    sailIn.windX = this.weatherFx.cur?.dx || 0;
    sailIn.windZ = this.weatherFx.cur?.dz || 0;
    sailIn.windForce = weather.force;
    sailIn.sailCond = G.ship.velas;
    sailIn.motorActive = motorOk;
    sailIn.trimMode = this.trimMode;
    sailIn.manualTrim = this.manualTrim;
    const sailState = computeSailState(sailIn);

    this.boatPhys.sailPoint = sailState.point;
    this.boatPhys.sailEfficiency = sailState.efficiency;
    this.boatPhys.luffing = sailState.luffing;
    this.boatPhys.windDx = this.weatherFx.cur?.dx || 0;
    this.boatPhys.windDz = this.weatherFx.cur?.dz || 0;

    if (canSail) {
      let steer = (this.keys['a'] || this.keys['arrowleft'] ? 1 : 0) - (this.keys['d'] || this.keys['arrowright'] ? 1 : 0);
      let thrust = (this.keys['w'] || this.keys['arrowup'] ? 1 : 0) - (this.keys['s'] || this.keys['arrowdown'] ? 0.35 : 0);

      if (this.boatPhys.autopilot && (steer !== 0 || thrust !== 0)) {
        this.boatPhys.autopilot = false;
        this.autopilotDockId = null;
        this.autopilotPortId = null;
        this.autopilotQueue = [];
        this.waypointFx?.clear();
      }

      if (this.boatPhys.autopilot) {
        const dx = this.boatPhys.targetX - this.boatPhys.x;
        const dz = this.boatPhys.targetZ - this.boatPhys.z;
        if (Math.hypot(dx, dz) < this.autopilotStopDist) {
          if (this.autopilotQueue.length > 0) {
            const nextWp = this.autopilotQueue.shift();
            this.boatPhys.targetX = nextWp.x;
            this.boatPhys.targetZ = nextWp.z;
            this.autopilotStopDist = nextWp.stopDist;
          } else {
            const arrivedDock = this.autopilotDockId;
            const arrivedPort = this.autopilotPortId;
            const wasSeaTarget = this.autopilotStopDist === SEA_ARRIVE_DIST;
            this.boatPhys.autopilot = false;
            this.boatPhys.speed = 0;
            this.autopilotDockId = null;
            this.autopilotPortId = null;
            this.autopilotStopDist = SEA_ARRIVE_DIST;
            this.waypointFx?.clear();
            if (arrivedDock || arrivedPort || wasSeaTarget) {
              this.callbacks.onArrived(arrivedDock, arrivedPort);
            }
          }
        } else {
          let diff = Math.atan2(-dx, -dz) - this.boatPhys.heading;
          while (diff > Math.PI) { diff -= Math.PI * 2; }
          while (diff < -Math.PI) { diff += Math.PI * 2; }
          steer = Math.max(-1, Math.min(1, diff * 2.2));
          thrust = 1;
        }
      }

      const targetSpeed = isHarborNav ? thrust * HARBOR_BASE_SPEED : thrust * sailState.maxSpeed;
      this.boatPhys.heading += steer * 1.35 * dt;
      this.boatPhys.speed += (targetSpeed - this.boatPhys.speed) * 2.8 * dt;

      const rawX = this.boatPhys.x - Math.sin(this.boatPhys.heading) * this.boatPhys.speed * dt;
      const rawZ = this.boatPhys.z - Math.cos(this.boatPhys.heading) * this.boatPhys.speed * dt;
      const clamped = clampHarborPos(rawX, isHarborNav ? Math.max(HARBOR_MIN_Z, rawZ) : rawZ);
      this.boatPhys.x = clamped.x;
      this.boatPhys.z = clamped.z;
      steerNow = steer;
      this.teresina3D.rudderGroup.rotation.y = steer * 0.48;
      this.callbacks.onSeaTick(this.boatPhys);
    } else if (G.phase === 'tierra' || seaLocked) {
      // Mantiene la posición en puerto y al abrir modales bloqueantes en mar (criba, temporal, patrulla).
      this.boatPhys.speed *= Math.pow(0.85, dt * 60);
    } else {
      const retAlpha = 1 - Math.exp(-5.0 * dt);
      this.boatPhys.x += (0 - this.boatPhys.x) * retAlpha;
      this.boatPhys.z += (PORT_SPAWN_Z - this.boatPhys.z) * retAlpha;
      this.boatPhys.heading += (0 - this.boatPhys.heading) * retAlpha;
      this.boatPhys.speed *= Math.pow(0.9, dt * 60);
    }

    const puff = sailState.luffing
      ? 0.14 + Math.sin(t * 16) * 0.1
      : 0.28 + weather.force * 0.25;
    this.sailYawCur += (sailState.sailYaw - this.sailYawCur) * Math.min(1, dt * 4.5);
    this.heelCur += ((G.phase === 'mar' ? sailState.heelAngle : 0) - this.heelCur) * Math.min(1, dt * 3.5);

    this.teresina3D.sails?.forEach((s) => {
      if (s.pivot) {
        s.pivot.rotation.y = this.sailYawCur;
      }
    });
    this.teresina3D.glbSails?.forEach((s) => {
      s.rotation.y = this.sailYawCur;
    });
    if (this.teresina3D.peneloPivot) {
      this.teresina3D.peneloPivot.rotation.y = sailState.peneloYaw;
    }

    animateHarborSails(this.harborAnimatedSails, t, puff);
    if (this.flotillaManager) {
      this.flotillaManager.update(dt, t, waveAmp, G, this.boatPhys, this.callbacks.onPatrolIntercept, lamps, puff, seaLocked);
    }

    this.ocean.uniforms.uBoatPos.value.set(this.boatPhys.x, 0, this.boatPhys.z);
    this.ocean.uniforms.uBoatHeading.value = this.boatPhys.heading;
    this.ocean.uniforms.uBoatSpeed.value = Math.abs(this.boatPhys.speed);

    const yC = getOceanHeightJS(this.boatPhys.x, this.boatPhys.z, t, waveAmp);
    const yBow = getOceanHeightJS(this.boatPhys.x - Math.sin(this.boatPhys.heading) * 4.2, this.boatPhys.z - Math.cos(this.boatPhys.heading) * 4.2, t, waveAmp);
    const yPort = getOceanHeightJS(this.boatPhys.x - Math.cos(this.boatPhys.heading) * 1.4, this.boatPhys.z + Math.sin(this.boatPhys.heading) * 1.4, t, waveAmp);

    this.teresina3D.group.position.set(this.boatPhys.x, yC - 0.16, this.boatPhys.z);
    this.teresina3D.group.rotation.set(
      (yBow - yC) * 0.12,
      this.boatPhys.heading,
      (yC - yPort) * 0.18 + this.heelCur + Math.sin(t * 1.4) * 0.025 * waveAmp
    );

    if (this.teresina3D.proceduralRoot?.visible !== false) {
      flutterSails(this.teresina3D, puff);
    }

    const atSea = G.phase === 'mar';
    this.wake.update(dt, t, waveAmp, this.boatPhys, canSail);
    this._smokeWindArg.x = this.weatherFx.cur.dx;
    this._smokeWindArg.z = this.weatherFx.cur.dz;
    this.smoke.update(dt, this.teresina3D, this.boatPhys.speed, (atSea || isHarborNav) && G.ship.hasMotor, this._smokeWindArg);
    if (this.waypointFx?.active) {
      const wy = getOceanHeightJS(this.waypointFx.group.position.x, this.waypointFx.group.position.z, t, waveAmp);
      this.waypointFx.update(t, wy);
    }
    this.seaLife.update(dt, t, G, this.boatPhys, weather, waveAmp);
    this.deckProps.update(dt, t, steerNow, weather.force);
    this.assetLoader?.update(dt);
    const snd = this._soundStateArg;
    snd.waveAmp = waveAmp;
    snd.windForce = weather.force;
    snd.speed = this.boatPhys.speed;
    snd.motorOn = (atSea || isHarborNav) && motorOk;
    snd.fog = weather.fog || 0;
    snd.flash = this.weatherFx.flash || 0;
    snd.nearShore = this.boatPhys.z > -120;
    this.sound?.update(dt, snd);

    this.assunta3D.group.visible = (atSea && G.dayState.paranza);
    if (this.assunta3D.group.visible) {
      const ac = clampHarborPos(this.boatPhys.x + 12, this.boatPhys.z + 3);
      this.assunta3D.group.position.set(ac.x, getOceanHeightJS(ac.x, ac.z, t, waveAmp) - 0.16, ac.z);
      this.assunta3D.group.rotation.copy(this.teresina3D.group.rotation);
      flutterSails(this.assunta3D, puff);
    }

    if (this.camMode === 1) {
      this.teresina3D.group.updateMatrixWorld();
      this._helmPos.set(0.45, 2.75, 4.1).applyMatrix4(this.teresina3D.group.matrixWorld);
      this._bowLook.set(0, 1.9, -12).applyMatrix4(this.teresina3D.group.matrixWorld);
      this.camera.position.lerp(this._helmPos, 1 - Math.exp(-12.0 * dt));
      this.camera.lookAt(this._bowLook);
    } else {
      const dist = this.camMode === 2 ? 44 : this.camDist;
      const pitch = this.camMode === 2 ? 0.52 : this.camPitch;
      this._camTarget.set(this.boatPhys.x, 1.9, this.boatPhys.z);
      const cx = this._camTarget.x + Math.sin(this.camYaw) * Math.cos(pitch) * dist;
      const cz = this._camTarget.z + Math.cos(this.camYaw) * Math.cos(pitch) * dist;
      const waveFloor = getOceanHeightJS(cx, cz, t, waveAmp) + 1.4;
      const landFloor = (Math.abs(cx) > 14 && cz > -6) ? 3.9 : 1.5;
      const cy = Math.max(landFloor, waveFloor, this._camTarget.y + Math.sin(pitch) * dist);
      this._camDesired.set(cx, cy, cz);
      this.camera.position.lerp(this._camDesired, 1 - Math.exp(-7.5 * dt));
      this.camera.lookAt(this._camTarget);
    }

    // Desplaza suavemente el frustum hacia la derecha solo cuando el offset cambia o al redimensionar.
    this.drawerOffsetCur += (this.drawerOffsetTarget - this.drawerOffsetCur) * Math.min(1, dt * 7);
    if (Math.abs(this.drawerOffsetCur - this._lastDrawerOffset) > 0.0005 || this._drawerOffsetDirty) {
      this._drawerOffsetDirty = false;
      this._lastDrawerOffset = this.drawerOffsetCur;
      if (Math.abs(this.drawerOffsetCur) > 0.001) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.camera.setViewOffset(w, h, -w * this.drawerOffsetCur, 0, w, h);
      } else if (this.camera.view && this.camera.view.enabled) {
        this.camera.clearViewOffset();
      }
    }

    this.sky.mesh.position.copy(this.camera.position);
    if (this.scene.fog) {
      this.scene.fog.color.copy(this.sky.uniforms.uSkyHorizon.value);
      this.scene.fog.density = this.ocean.uniforms.uFogDensity.value;
    }
    if (this.postProcess) {
      this.postProcess.render(dt, t, lamps);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  // Genera un mapa de entorno (PMREM) desde una cúpula cielo/mar para iluminación PBR.
  buildEnvMap() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    const domeGeo = new THREE.SphereGeometry(20, 24, 16);
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          float y = vDir.y;
          vec3 sky = mix(vec3(0.84, 0.88, 0.92), vec3(0.18, 0.42, 0.72), pow(max(y, 0.0), 0.55));
          vec3 sea = mix(vec3(0.28, 0.36, 0.40), vec3(0.05, 0.14, 0.20), pow(max(-y, 0.0), 0.6));
          vec3 col = y >= 0.0 ? sky : sea;
          float sun = pow(max(dot(normalize(vDir), normalize(vec3(0.55, 0.48, -0.4))), 0.0), 24.0);
          col += vec3(1.4, 1.25, 0.95) * sun;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));
    const rt = pmrem.fromScene(envScene, 0.04);
    domeGeo.dispose();
    domeMat.dispose();
    pmrem.dispose();
    return rt;
  }

  dispose() {
    this.animating = false;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }

    this.weatherFx?.dispose();
    this.postProcess?.dispose();
    this.harborLife?.dispose();
    this.sound?.dispose();
    this.seaLife?.dispose();
    this.wake?.dispose();
    this.smoke?.dispose();
    this.waypointFx?.dispose();
    this.picker?.dispose();
    this.deckProps?.dispose();
    this.assetLoader?.dispose();
    this.flotillaManager?.dispose();
    this.harborLights?.dispose();
    this.town?.dispose();
    this.riviera?.dispose();
    this.harborDisposables.forEach((d) => d?.dispose?.());
    this.harborDisposables = [];
    this._scarGeo?.dispose();
    this._scarMat?.dispose();
    this.sailCtrl?.texture?.dispose();
    this.envRT?.dispose();
    if (this.textures) {
      this.textures.dispose();
    }

    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    window.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('wheel', this._onWheel);

    if (this.scene) {
      this.scene.traverse((node) => {
        if (node.isMesh || node.isSprite || node.isPoints || node.isLine || node.isLineSegments) {
          if (node.geometry) { node.geometry.dispose(); }
          if (node.material) {
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            mats.forEach((m) => {
              m.map?.dispose?.();
              m.normalMap?.dispose?.();
              m.roughnessMap?.dispose?.();
              m.metalnessMap?.dispose?.();
              m.emissiveMap?.dispose?.();
              m.aoMap?.dispose?.();
              m.bumpMap?.dispose?.();
              m.dispose();
            });
          }
        }
      });
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
  }
}