import * as THREE from 'three';

export interface NaturaJarParts {
  root: THREE.Group;
  jarGroup: THREE.Group;
  balmMesh: THREE.Mesh;
  balmMat: THREE.MeshPhysicalMaterial;
  lidGroup: THREE.Group;
  labelMesh: THREE.Mesh;
  sealRing: THREE.Mesh;
}

export function createNaturaJarGroup(
  labelTexture: THREE.CanvasTexture,
  isSoftwareGl: boolean,
): NaturaJarParts {
  const root = new THREE.Group();
  root.name = 'NaturaJarRoot';

  const jarGroup = new THREE.Group();
  root.add(jarGroup);

  // 1. Frosted translucent polypropylene jar body (LatheGeometry, bottom at y=0)
  const jarProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.95, 0.09),
    new THREE.Vector2(1.06, 0.34),
    new THREE.Vector2(1.1, 0.72),
    new THREE.Vector2(1.13, 0.96),
    new THREE.Vector2(1.17, 1.02),
    new THREE.Vector2(1.03, 1.02),
    new THREE.Vector2(0.98, 0.7),
    new THREE.Vector2(0.92, 0.3),
    new THREE.Vector2(0.72, 0.09),
    new THREE.Vector2(0.0, 0.09),
  ];
  const jarGeo = new THREE.LatheGeometry(jarProfile, 64);
  const jarMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f2eb,
    roughness: 0.42,
    metalness: 0.02,
    transmission: isSoftwareGl ? 0 : 0.62,
    thickness: 0.35,
    ior: 1.48,
    transparent: true,
    opacity: isSoftwareGl ? 0.52 : 0.92,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const jarBody = new THREE.Mesh(jarGeo, jarMat);
  jarBody.castShadow = true;
  jarBody.receiveShadow = true;
  jarBody.renderOrder = 3;
  jarGroup.add(jarBody);

  // 2. Olive-gold Natura balm core inside the jar
  const balmProfile = [
    new THREE.Vector2(0.0, 0.1),
    new THREE.Vector2(0.71, 0.1),
    new THREE.Vector2(0.91, 0.31),
    new THREE.Vector2(0.97, 0.68),
    new THREE.Vector2(0.99, 0.88),
    new THREE.Vector2(0.96, 0.9),
    new THREE.Vector2(0.45, 0.875),
    new THREE.Vector2(0.0, 0.87),
  ];
  const balmGeo = new THREE.LatheGeometry(balmProfile, 56);
  const balmMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f8c2b,
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xc2bd56),
    emissive: new THREE.Color(0x3a370c),
    emissiveIntensity: 0.08,
  });
  const balmMesh = new THREE.Mesh(balmGeo, balmMat);
  balmMesh.castShadow = true;
  balmMesh.receiveShadow = true;
  balmMesh.renderOrder = 1;
  jarGroup.add(balmMesh);

  // 3. Precision inner seal ring
  const sealGeo = new THREE.TorusGeometry(1.06, 0.028, 14, 64);
  sealGeo.rotateX(Math.PI / 2);
  const sealMat = new THREE.MeshStandardMaterial({
    color: 0xe6e2d8,
    roughness: 0.35,
    metalness: 0.05,
  });
  const sealRing = new THREE.Mesh(sealGeo, sealMat);
  sealRing.position.y = 1.025;
  jarGroup.add(sealRing);

  // 4. Translucent ribbed cap assembly
  const lidGroup = new THREE.Group();
  lidGroup.position.y = 1.03;
  root.add(lidGroup);

  const lidProfile = [
    new THREE.Vector2(1.19, -0.18),
    new THREE.Vector2(1.22, -0.18),
    new THREE.Vector2(1.23, 0.12),
    new THREE.Vector2(1.18, 0.19),
    new THREE.Vector2(0.0, 0.19),
    new THREE.Vector2(0.0, 0.11),
    new THREE.Vector2(1.11, 0.11),
    new THREE.Vector2(1.14, -0.18),
  ];
  const lidGeo = new THREE.LatheGeometry(lidProfile, 64);
  const lidMat = new THREE.MeshPhysicalMaterial({
    color: 0xefede6,
    roughness: 0.34,
    metalness: 0.02,
    transparent: true,
    opacity: 0.78,
    clearcoat: 0.3,
    clearcoatRoughness: 0.3,
    depthWrite: false,
  });
  const lidMesh = new THREE.Mesh(lidGeo, lidMat);
  lidMesh.castShadow = true;
  lidMesh.renderOrder = 4;
  lidGroup.add(lidMesh);

  // Instanced radial grip ribs around lid perimeter (48 ribs)
  const ribCount = 48;
  const ribGeo = new THREE.BoxGeometry(0.026, 0.27, 0.036);
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0xdedad0,
    roughness: 0.45,
    metalness: 0.04,
    transparent: true,
    opacity: 0.72,
  });
  const ribs = new THREE.InstancedMesh(ribGeo, ribMat, ribCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const angle = (i / ribCount) * Math.PI * 2;
    dummy.position.set(Math.cos(angle) * 1.225, -0.025, Math.sin(angle) * 1.225);
    dummy.rotation.set(0, -angle, 0);
    dummy.updateMatrix();
    ribs.setMatrixAt(i, dummy.matrix);
  }
  ribs.instanceMatrix.needsUpdate = true;
  ribs.computeBoundingSphere();
  lidGroup.add(ribs);

  // 5. Circular Natura botanical label on top of lid (offset cleanly to avoid Z-fighting)
  const labelGeo = new THREE.CircleGeometry(1.12, 64);
  labelGeo.rotateX(-Math.PI / 2);
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTexture,
    roughness: 0.58,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.y = 0.195;
  labelMesh.receiveShadow = true;
  labelMesh.renderOrder = 5;
  lidGroup.add(labelMesh);

  return {
    root,
    jarGroup,
    balmMesh,
    balmMat,
    lidGroup,
    labelMesh,
    sealRing,
  };
}

export interface LabApparatusParts {
  root: THREE.Group;
  beakerGroup: THREE.Group;
  liquidMesh: THREE.Mesh;
  liquidMat: THREE.MeshPhysicalMaterial;
  stirRod: THREE.Mesh;
  sheaGroup: THREE.Group;
  beeswaxGroup: THREE.Group;
  cocoGroup: THREE.Group;
  cocoStream: THREE.Mesh;
  vitamineEGroup: THREE.Group;
  pipetteGroup: THREE.Group;
  vitESpheres: THREE.InstancedMesh;
  moldingPourStream: THREE.Mesh;
}

export function createLabApparatus(isSoftwareGl: boolean): LabApparatusParts {
  const root = new THREE.Group();
  root.name = 'LabApparatus';

  // Beaker assembly positioned neatly beside the jar on the travertine stage
  const beakerGroup = new THREE.Group();
  beakerGroup.position.set(-2.35, 0, -0.35);
  root.add(beakerGroup);

  const beakerProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.95, 0.0),
    new THREE.Vector2(1.02, 0.08),
    new THREE.Vector2(1.02, 1.85),
    new THREE.Vector2(1.12, 1.96),
    new THREE.Vector2(1.06, 1.98),
    new THREE.Vector2(0.95, 1.84),
    new THREE.Vector2(0.95, 0.08),
    new THREE.Vector2(0.0, 0.08),
  ];
  const beakerGeo = new THREE.LatheGeometry(beakerProfile, 48);
  const beakerMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.88,
    thickness: 0.25,
    ior: 1.5,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.96,
    depthWrite: false,
    clearcoat: 1.0,
  });
  const beakerMesh = new THREE.Mesh(beakerGeo, beakerMat);
  beakerMesh.castShadow = true;
  beakerMesh.renderOrder = 6;
  beakerGroup.add(beakerMesh);

  // Liquid base inside beaker
  const liquidGeo = new THREE.CylinderGeometry(0.92, 0.92, 1.0, 48);
  liquidGeo.translate(0, 0.5, 0);
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbb75b,
    roughness: 0.16,
    metalness: 0.0,
    clearcoat: 0.8,
    clearcoatRoughness: 0.15,
    emissive: new THREE.Color(0x5a4c12),
    emissiveIntensity: 0.12,
  });
  const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
  liquidMesh.position.y = 0.09;
  liquidMesh.scale.set(1, 0.55, 1);
  liquidMesh.renderOrder = 2;
  beakerGroup.add(liquidMesh);

  // Borosilicate glass stirring rod
  const rodGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.55, 16);
  const rodMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fa,
    roughness: 0.1,
    transparent: true,
    opacity: 0.65,
    clearcoat: 1.0,
  });
  const stirRod = new THREE.Mesh(rodGeo, rodMat);
  stirRod.position.set(0.28, 1.35, 0);
  stirRod.rotation.z = -0.22;
  beakerGroup.add(stirRod);

  // 1. Shea butter ivory cubes
  const sheaGroup = new THREE.Group();
  beakerGroup.add(sheaGroup);
  const sheaMat = new THREE.MeshStandardMaterial({
    color: 0xf4e8c6,
    roughness: 0.62,
    metalness: 0.0,
  });
  const cubeGeo = new THREE.BoxGeometry(0.32, 0.26, 0.3);
  for (let i = 0; i < 5; i++) {
    const cube = new THREE.Mesh(cubeGeo, sheaMat);
    cube.castShadow = true;
    cube.userData.phase = i * 0.2;
    cube.userData.angle = (i / 5) * Math.PI * 2;
    sheaGroup.add(cube);
  }

  // 2. Beeswax golden pastilles
  const beeswaxGroup = new THREE.Group();
  beakerGroup.add(beeswaxGroup);
  const waxGeo = new THREE.CylinderGeometry(0.14, 0.15, 0.08, 20);
  const waxMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3b23c,
    roughness: 0.32,
    clearcoat: 0.4,
    emissive: new THREE.Color(0x6b4a08),
    emissiveIntensity: 0.12,
  });
  for (let i = 0; i < 10; i++) {
    const pastille = new THREE.Mesh(waxGeo, waxMat);
    pastille.castShadow = true;
    pastille.userData.phase = i * 0.1;
    pastille.userData.angle = i * 0.9;
    beeswaxGroup.add(pastille);
  }

  // 3. Coconut oil pouring stream & tilted glass carafe
  const cocoGroup = new THREE.Group();
  beakerGroup.add(cocoGroup);

  const carafeProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.5, 0.55),
    new THREE.Vector2(0.22, 0.95),
    new THREE.Vector2(0.26, 1.2),
  ];
  const carafeGeo = new THREE.LatheGeometry(carafeProfile, 32);
  const carafeMesh = new THREE.Mesh(carafeGeo, beakerMat);
  carafeMesh.position.set(1.25, 2.65, 0.1);
  carafeMesh.rotation.z = 1.05;
  cocoGroup.add(carafeMesh);

  const streamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, 2.38, 0.08),
    new THREE.Vector3(0.2, 1.9, 0.04),
    new THREE.Vector3(0.06, 1.15, 0.0),
    new THREE.Vector3(0.0, 0.55, 0.0),
  ]);
  const streamGeo = new THREE.TubeGeometry(streamCurve, 24, 0.045, 12, false);
  const streamMat = new THREE.MeshPhysicalMaterial({
    color: 0xfcf5d8,
    roughness: 0.08,
    transparent: true,
    opacity: 0.85,
    clearcoat: 1.0,
  });
  const cocoStream = new THREE.Mesh(streamGeo, streamMat);
  cocoGroup.add(cocoStream);

  // 4. Vitamin E pipette + glowing amber antioxidant spheres
  const vitamineEGroup = new THREE.Group();
  beakerGroup.add(vitamineEGroup);

  const pipetteGroup = new THREE.Group();
  pipetteGroup.position.set(0, 2.6, 0);
  vitamineEGroup.add(pipetteGroup);

  const pipetteGlassGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.02, 0.0),
      new THREE.Vector2(0.06, 0.45),
      new THREE.Vector2(0.09, 1.05),
      new THREE.Vector2(0.11, 1.25),
    ],
    24,
  );
  const pipetteGlass = new THREE.Mesh(pipetteGlassGeo, rodMat);
  pipetteGroup.add(pipetteGlass);

  const pipetteBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0x35322d, roughness: 0.72 }),
  );
  pipetteBulb.scale.set(1, 1.45, 1);
  pipetteBulb.position.y = 1.42;
  pipetteGroup.add(pipetteBulb);

  const vitEDrop = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 16, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0xe6951d,
      roughness: 0.1,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.55,
      clearcoat: 1.0,
    }),
  );
  vitEDrop.position.y = -0.15;
  pipetteGroup.add(vitEDrop);

  const sphereGeo = new THREE.SphereGeometry(0.055, 14, 14);
  const sphereMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2a72b,
    roughness: 0.15,
    emissive: new THREE.Color(0xc7770d),
    emissiveIntensity: 0.45,
    clearcoat: 1.0,
  });
  const vitESpheres = new THREE.InstancedMesh(sphereGeo, sphereMat, 36);
  vitESpheres.frustumCulled = false;
  vitamineEGroup.add(vitESpheres);

  // 5. Pouring stream into the Natura 3g jar during molding step
  const moldingCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, 2.25, -0.25),
    new THREE.Vector3(-0.62, 1.98, -0.12),
    new THREE.Vector3(-0.14, 1.45, -0.02),
    new THREE.Vector3(0.0, 0.72, 0.0),
  ]);
  const moldingStreamGeo = new THREE.TubeGeometry(moldingCurve, 28, 0.06, 14, false);
  const moldingStreamMat = new THREE.MeshPhysicalMaterial({
    color: 0x9b962e,
    roughness: 0.18,
    clearcoat: 0.9,
    emissive: new THREE.Color(0x4b480e),
    emissiveIntensity: 0.12,
  });
  const moldingPourStream = new THREE.Mesh(moldingStreamGeo, moldingStreamMat);
  moldingPourStream.visible = false;
  root.add(moldingPourStream);

  return {
    root,
    beakerGroup,
    liquidMesh,
    liquidMat,
    stirRod,
    sheaGroup,
    beeswaxGroup,
    cocoGroup,
    cocoStream,
    vitamineEGroup,
    pipetteGroup,
    vitESpheres,
    moldingPourStream,
  };
}

export function createBotanicalProps(
  travertine: { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture },
  woodTex: THREE.CanvasTexture,
): THREE.Group {
  const props = new THREE.Group();
  props.name = 'BotanicalStudioProps';

  // 1. Thick travertine stone workbench slab (grounded top at y = 0)
  const slabGeo = new THREE.BoxGeometry(11.5, 0.45, 7.2);
  const slabMat = new THREE.MeshStandardMaterial({
    map: travertine.map,
    roughnessMap: travertine.roughnessMap,
    roughness: 0.82,
    metalness: 0.02,
  });
  const slab = new THREE.Mesh(slabGeo, slabMat);
  slab.position.set(-0.4, -0.225, 0);
  slab.receiveShadow = true;
  props.add(slab);

  // 2. Olive-wood board + 3 coconut wedges on the right (referencing the product photo)
  const boardGroup = new THREE.Group();
  boardGroup.position.set(2.95, 0, -1.35);
  boardGroup.rotation.y = -0.35;
  props.add(boardGroup);

  const boardGeo = new THREE.CylinderGeometry(1.15, 1.18, 0.14, 32);
  const boardMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.68,
    metalness: 0.02,
  });
  const board = new THREE.Mesh(boardGeo, boardMat);
  board.position.y = 0.07;
  board.castShadow = true;
  board.receiveShadow = true;
  boardGroup.add(board);

  const cocoFleshMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.55 });
  const cocoShellMat = new THREE.MeshStandardMaterial({ color: 0x5c3e28, roughness: 0.85 });

  for (let i = 0; i < 3; i++) {
    const wedge = new THREE.Group();
    const flesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.42, 0.18, 14, 1, false, 0, Math.PI * 0.72),
      cocoFleshMat,
    );
    flesh.castShadow = true;
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.49, 0.46, 0.16, 14, 1, false, 0, Math.PI * 0.72),
      cocoShellMat,
    );
    shell.position.y = -0.02;
    wedge.add(shell, flesh);
    wedge.position.set((i - 1) * 0.34, 0.22 + (i === 1 ? 0.12 : 0), (i % 2) * 0.18);
    wedge.rotation.set(0.15 * i, i * 1.1, 0.1);
    boardGroup.add(wedge);
  }

  // 3. Handmade ceramic bowl with dried chamomile blossoms on left rear
  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(-2.9, 0, 1.55);
  props.add(bowlGroup);

  const bowlGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.7, 0.24),
      new THREE.Vector2(0.75, 0.44),
      new THREE.Vector2(0.68, 0.44),
      new THREE.Vector2(0.62, 0.24),
      new THREE.Vector2(0.36, 0.08),
      new THREE.Vector2(0.0, 0.08),
    ],
    36,
  );
  const bowlMat = new THREE.MeshStandardMaterial({
    color: 0xe6ded0,
    roughness: 0.65,
    metalness: 0.03,
  });
  const bowl = new THREE.Mesh(bowlGeo, bowlMat);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  bowlGroup.add(bowl);

  const blossomGeo = new THREE.SphereGeometry(0.085, 10, 10);
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xe7c667, roughness: 0.7 });
  const blossoms = new THREE.InstancedMesh(blossomGeo, blossomMat, 18);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 18; i++) {
    const r = Math.sqrt((i + 1) / 18) * 0.44;
    const a = i * 2.39996;
    dummy.position.set(Math.cos(a) * r, 0.2 + Math.random() * 0.12, Math.sin(a) * r);
    dummy.scale.setScalar(0.8 + Math.random() * 0.45);
    dummy.updateMatrix();
    blossoms.setMatrixAt(i, dummy.matrix);
  }
  blossoms.instanceMatrix.needsUpdate = true;
  blossoms.computeBoundingSphere();
  bowlGroup.add(blossoms);

  // 4. Eucalyptus botanical branch behind the product
  const branchGroup = new THREE.Group();
  branchGroup.position.set(-0.6, 0.06, -2.15);
  props.add(branchGroup);

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.4, 0.02, 0.35),
    new THREE.Vector3(-0.8, 0.14, 0.05),
    new THREE.Vector3(0.9, 0.22, -0.15),
    new THREE.Vector3(2.3, 0.1, -0.35),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 24, 0.028, 8, false);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x627051, roughness: 0.76 });
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.castShadow = true;
  branchGroup.add(stem);

  const leafGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.018, 18);
  leafGeo.scale(1.15, 1, 0.82);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x6f8262,
    roughness: 0.64,
    metalness: 0.02,
  });
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, 14);
  for (let i = 0; i < 14; i++) {
    const t = 0.08 + (i / 14) * 0.84;
    const pt = stemCurve.getPoint(t);
    const side = i % 2 === 0 ? 1 : -1;
    dummy.position.set(pt.x, pt.y + 0.03, pt.z + side * 0.26);
    dummy.rotation.set(0.18 * side, (i % 3) * 0.4, 0.12);
    dummy.scale.setScalar(0.85 + (i % 3) * 0.15);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
  }
  leaves.instanceMatrix.needsUpdate = true;
  leaves.computeBoundingSphere();
  leaves.castShadow = true;
  branchGroup.add(leaves);

  return props;
}
