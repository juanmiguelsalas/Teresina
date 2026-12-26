import * as THREE from 'three';

export function createDeckProps(boatGroup, textures) {
  const propsGroup = new THREE.Group();
  boatGroup.add(propsGroup);

  // --- 1. Tripulación estilizada (Patrón en popa + Marinero en cubierta) ---
  function makeSailor(shirtColor, hatColor) {
    const g = new THREE.Group();
    const legMat = new THREE.MeshStandardMaterial({ color: 0x26323d, roughness: 0.9 });
    const torsoMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a882, roughness: 0.7 });
    const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.8 });

    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.68, 8), legMat);
    legs.position.y = 0.34;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.62, 8), torsoMat);
    torso.position.y = 0.98;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skinMat);
    head.position.y = 1.42;
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.1, 8), hatMat);
    hat.position.y = 1.52;

    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.48, 6), torsoMat);
    armL.position.set(-0.21, 0.98, -0.08); armL.rotation.x = 0.5;
    const armR = armL.clone(); armR.position.x = 0.21;

    g.add(legs, torso, head, hat, armL, armR);
    g.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return { group: g, armL, armR, torso };
  }

  const patron = makeSailor(0x2e4c66, 0x1b1917);
  patron.group.position.set(0.28, 0.92, 3.65);
  propsGroup.add(patron.group);

  const deckhand = makeSailor(0xc7bca6, 0x8f4e2a);
  deckhand.group.position.set(-0.42, 0.92, -1.35);
  propsGroup.add(deckhand.group);

  // --- 2. Red de pesca y pescante lateral animados ---
  const netRig = new THREE.Group();
  netRig.position.set(1.28, 1.25, -0.4);
  const davit = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.7, 6), new THREE.MeshStandardMaterial({ color: 0x6b4524 }));
  davit.rotation.z = -0.65;
  davit.position.set(0.55, 0.55, 0);
  netRig.add(davit);

  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 1.0, 4),
    new THREE.MeshStandardMaterial({ color: 0x5c4a32 })
  );
  rope.position.set(1.15, 0.5, 0);
  netRig.add(rope);

  const netBag = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.15, 8, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x4d3b26, wireframe: true })
  );
  netBag.position.set(1.15, -0.25, 0);
  netRig.add(netBag);
  propsGroup.add(netRig);

  // --- 3. Cajas de pescado / Sacos de chirlas dinámicos en cubierta ---
  const holdPropsGroup = new THREE.Group();
  propsGroup.add(holdPropsGroup);
  const crateGeo = new THREE.BoxGeometry(0.62, 0.28, 0.44);
  const sackGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.45, 8);
  const crateMat = new THREE.MeshStandardMaterial({ map: textures.larchTex.map, roughness: 0.88 });
  const sackMat = new THREE.MeshStandardMaterial({ color: 0xc2b08d, roughness: 0.95 });

  function syncDeckCargo(hold) {
    while (holdPropsGroup.children.length) { holdPropsGroup.remove(holdPropsGroup.children[0]); }
    const count = Math.min(8, hold.length);
    for (let i = 0; i < count; i++) {
      const item = hold[i];
      const mesh = new THREE.Mesh(item.isClam ? sackGeo : crateGeo, item.isClam ? sackMat : crateMat);
      const col = i % 2;
      const row = Math.floor(i / 2) % 2;
      const layer = Math.floor(i / 4);
      mesh.position.set(0.68 + col * 0.14, 1.05 + layer * 0.3, -0.7 + row * 0.56);
      mesh.rotation.y = (i % 3) * 0.15;
      mesh.castShadow = true;
      holdPropsGroup.add(mesh);
    }
  }

  // --- 4. Partículas de salpicadura al calar la red ---
  const splashCount = 30;
  const splashPos = new Float32Array(splashCount * 3);
  const splashGeo = new THREE.BufferGeometry();
  splashGeo.setAttribute('position', new THREE.BufferAttribute(splashPos, 3));
  const splashPoints = new THREE.Points(
    splashGeo,
    new THREE.PointsMaterial({ color: 0xe6f2f5, size: 0.45, transparent: true, opacity: 0.8 })
  );
  splashPoints.visible = false;
  propsGroup.add(splashPoints);

  let castTimer = 0;
  function triggerCastAnimation() {
    castTimer = 2.4;
  }

  function update(dt, t, steerInput) {
    // El patrón acompaña el timón
    patron.group.rotation.z = steerInput * 0.12;
    patron.armR.rotation.x = 0.6 + Math.sin(t * 2) * 0.08;

    if (castTimer > 0) {
      castTimer = Math.max(0, castTimer - dt);
      const depth = Math.sin((castTimer / 2.4) * Math.PI); // 0 -> 1 -> 0
      rope.scale.y = 1 + depth * 2.6;
      rope.position.y = 0.5 - depth * 1.15;
      netBag.position.y = -0.25 - depth * 2.1;
      netBag.rotation.z = Math.sin(t * 5) * 0.18;

      // El marinero hala la driza
      deckhand.armL.rotation.x = 0.9 + Math.sin(t * 8) * 0.45;
      deckhand.armR.rotation.x = 0.9 - Math.sin(t * 8) * 0.45;
      deckhand.torso.rotation.x = Math.sin(t * 4) * 0.14;

      // Salpicaduras en el agua
      splashPoints.visible = depth > 0.35;
      if (splashPoints.visible) {
        const sp = splashGeo.attributes.position;
        for (let i = 0; i < splashCount; i++) {
          sp.setXYZ(i, 2.4 + (Math.random() - 0.5) * 1.6, -0.5 + Math.random() * 0.9, -0.4 + (Math.random() - 0.5) * 1.6);
        }
        sp.needsUpdate = true;
      }
    } else {
      rope.scale.y = 1;
      rope.position.y = 0.5;
      netBag.position.y = -0.25;
      deckhand.armL.rotation.x = 0.4;
      deckhand.armR.rotation.x = 0.4;
      deckhand.torso.rotation.x = 0;
      splashPoints.visible = false;
    }
  }

  function dispose() {
    crateGeo.dispose();
    sackGeo.dispose();
    crateMat.dispose();
    sackMat.dispose();
    splashGeo.dispose();
    splashPoints.material.dispose();
  }

  return { syncDeckCargo, triggerCastAnimation, update, dispose };
}