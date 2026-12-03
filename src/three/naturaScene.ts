import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import type { CameraPreset, VideoChapterId, VideoShot } from '../types/natura';
import {
  createBotanicalProps,
  createLabApparatus,
  createNaturaJarGroup,
} from './naturaModels';
import {
  createContactShadowTexture,
  createNaturaLabelTexture,
  createOliveWoodTexture,
  createTravertineTexture,
} from './proceduralTextures';

const _vec3Cam = new THREE.Vector3();
const _vec3Target = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

interface CameraTargets {
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: Record<CameraPreset, CameraTargets> = {
  orbit_hero: { pos: [3.2, 2.55, 4.1], target: [0.0, 0.72, 0.0] },
  beaker_macro: { pos: [-1.1, 2.35, 3.1], target: [-2.3, 1.05, -0.3] },
  pour_close: { pos: [-0.45, 2.65, 2.95], target: [-1.8, 1.35, -0.25] },
  pipette_macro: { pos: [-0.85, 2.55, 2.55], target: [-2.3, 1.45, -0.3] },
  jar_molding: { pos: [1.55, 2.25, 3.25], target: [-0.35, 0.9, -0.1] },
  exploded_stack: { pos: [2.85, 2.3, 3.55], target: [0.0, 1.25, 0.0] },
  top_label: { pos: [0.25, 3.8, 1.4], target: [0.0, 1.15, 0.0] },
};

export interface StageSyncState {
  shots: VideoShot[];
  totalDurationSec: number;
  activeShotIdx: number;
  chapterId: VideoChapterId;
  cameraPreset: CameraPreset;
  isPlaying: boolean;
  playbackSpeed: number;
}

export class Natura3DStage {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  private state: StageSyncState = {
    shots: [
      {
        chapterId: 'atelier_360',
        cameraPreset: 'orbit_hero',
        durationSec: 12,
        subtitle: '',
        telemetryTag: 'Atelier Maroc · Pot 3g',
      },
    ],
    totalDurationSec: 12,
    activeShotIdx: 0,
    chapterId: 'atelier_360',
    cameraPreset: 'orbit_hero',
    isPlaying: true,
    playbackSpeed: 1,
  };

  private timeline = 0; // 0..1 across all shots
  private shotLocalTimeline = 0; // 0..1 within current shot
  private lastUiEmit = 0;
  private cameraTransitionActive = true;
  private onTimelineTick: (progress: number, shotIdx: number) => void;
  private onContextLostChange?: (lost: boolean) => void;

  private jarParts: ReturnType<typeof createNaturaJarGroup>;
  private labParts: ReturnType<typeof createLabApparatus>;
  private lidLift = 0;
  private labelLift = 0;
  private balmLift = 0;
  private balmFill = 1;
  private beakerScale = 0.001;

  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    onTimelineTick: (progress: number, shotIdx: number) => void,
    onContextLostChange?: (lost: boolean) => void,
  ) {
    this.container = container;
    this.onTimelineTick = onTimelineTick;
    this.onContextLostChange = onContextLostChange;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xebe5db);
    this.scene.fog = new THREE.FogExp2(0xebe5db, 0.032);

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    this.camera.position.set(3.2, 2.55, 4.1);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 8.5;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.target.set(0, 0.72, 0);
    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
    });

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xf6f8ff, 0x9b8b72, 0.85);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.05);
    keyLight.position.set(4.5, 6.5, 4.2);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -5.5;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe2ebff, 0.75);
    rimLight.position.set(-4.0, 3.8, -4.5);
    this.scene.add(rimLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xfffaf0, 2.2, 4.5, 2.4);
      softbox.position.set(0, 4.5, 3.5);
      softbox.lookAt(0, 0.6, 0);
      this.scene.add(softbox);
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const labelTex = createNaturaLabelTexture(maxAniso);
    const travertineTex = createTravertineTexture(maxAniso);
    const woodTex = createOliveWoodTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    const props = createBotanicalProps(travertineTex, woodTex);
    this.scene.add(props);

    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    });
    const jarShadow = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), shadowMat);
    jarShadow.rotation.x = -Math.PI / 2;
    jarShadow.position.set(0, 0.008, 0);
    this.scene.add(jarShadow);

    const beakerShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), shadowMat);
    beakerShadow.rotation.x = -Math.PI / 2;
    beakerShadow.position.set(-2.35, 0.008, -0.35);
    this.scene.add(beakerShadow);

    this.jarParts = createNaturaJarGroup(labelTex, this.isSoftwareGl);
    this.scene.add(this.jarParts.root);

    this.labParts = createLabApparatus(this.isSoftwareGl);
    this.scene.add(this.labParts.root);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.tick();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.onContextLostChange?.(true);
  };

  private handleContextRestored = () => {
    this.onContextLostChange?.(false);
  };

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  public setStoryboard(shots: VideoShot[], playbackSpeed = 1, resetTimeline = true) {
    if (!shots.length) return;
    const total = shots.reduce((sum, s) => sum + Math.max(1, s.durationSec), 0);
    this.state.shots = shots;
    this.state.totalDurationSec = total;
    this.state.playbackSpeed = playbackSpeed;
    this.state.isPlaying = true;
    this.state.activeShotIdx = 0;
    this.state.chapterId = shots[0].chapterId;
    this.state.cameraPreset = shots[0].cameraPreset;
    this.cameraTransitionActive = true;
    if (resetTimeline) {
      this.timeline = 0;
      this.shotLocalTimeline = 0;
      this.onTimelineTick(0, 0);
    }
  }

  public setPlaying(isPlaying: boolean) {
    this.state.isPlaying = isPlaying;
  }

  public scrubTo(progress: number) {
    this.timeline = THREE.MathUtils.clamp(progress, 0, 1);
    this.syncActiveShotFromTimeline();
    this.onTimelineTick(this.timeline, this.state.activeShotIdx);
  }

  public focusCamera(preset: CameraPreset) {
    this.state.cameraPreset = preset;
    this.cameraTransitionActive = true;
  }

  public getCanvasElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  private syncActiveShotFromTimeline() {
    const elapsedTotal = this.timeline * this.state.totalDurationSec;
    let acc = 0;
    let chosenIdx = 0;
    let localProg = 0;
    for (let i = 0; i < this.state.shots.length; i++) {
      const dur = Math.max(1, this.state.shots[i].durationSec);
      if (elapsedTotal <= acc + dur || i === this.state.shots.length - 1) {
        chosenIdx = i;
        localProg = THREE.MathUtils.clamp((elapsedTotal - acc) / dur, 0, 1);
        break;
      }
      acc += dur;
    }

    this.shotLocalTimeline = localProg;
    if (chosenIdx !== this.state.activeShotIdx) {
      this.state.activeShotIdx = chosenIdx;
      const shot = this.state.shots[chosenIdx];
      this.state.chapterId = shot.chapterId;
      this.state.cameraPreset = shot.cameraPreset;
      this.cameraTransitionActive = true;
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.elapsedTime;

    if (this.state.isPlaying) {
      this.timeline =
        (this.timeline + (dt * this.state.playbackSpeed) / this.state.totalDurationSec) % 1;
      this.syncActiveShotFromTimeline();
      if (elapsed - this.lastUiEmit > 0.05) {
        this.lastUiEmit = elapsed;
        this.onTimelineTick(this.timeline, this.state.activeShotIdx);
      }
    }

    if (this.cameraTransitionActive) {
      const camTarget = CAMERA_PRESETS[this.state.cameraPreset];
      _vec3Cam.set(camTarget.pos[0], camTarget.pos[1], camTarget.pos[2]);
      _vec3Target.set(camTarget.target[0], camTarget.target[1], camTarget.target[2]);

      const lambda = 4.6;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _vec3Cam.x, lambda, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _vec3Cam.y, lambda, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _vec3Cam.z, lambda, dt);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _vec3Target.x, lambda, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _vec3Target.y, lambda, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _vec3Target.z, lambda, dt);

      if (this.camera.position.distanceTo(_vec3Cam) < 0.03) {
        this.cameraTransitionActive = false;
      }
    }

    if (this.state.chapterId === 'atelier_360' && this.state.isPlaying) {
      this.jarParts.root.rotation.y += dt * 0.34;
    } else {
      this.jarParts.root.rotation.y = THREE.MathUtils.damp(
        this.jarParts.root.rotation.y,
        0.35,
        4.5,
        dt,
      );
    }

    this.updateChoreography(dt, elapsed);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateChoreography(dt: number, elapsed: number) {
    const ch = this.state.chapterId;
    const t = this.shotLocalTimeline;

    const showBeaker =
      ch === 'beurre_karite' ||
      ch === 'cire_abeille' ||
      ch === 'huile_coco' ||
      ch === 'vitamine_e' ||
      ch === 'coulage_maroc';

    const targetBeakerScale = showBeaker ? 1.0 : 0.001;
    this.beakerScale = THREE.MathUtils.damp(this.beakerScale, targetBeakerScale, 7.0, dt);
    this.labParts.beakerGroup.scale.setScalar(this.beakerScale);
    this.labParts.beakerGroup.visible = this.beakerScale > 0.02;

    this.labParts.sheaGroup.visible = ch === 'beurre_karite';
    this.labParts.beeswaxGroup.visible = ch === 'cire_abeille';
    this.labParts.cocoGroup.visible = ch === 'huile_coco';
    this.labParts.vitamineEGroup.visible = ch === 'vitamine_e';
    this.labParts.moldingPourStream.visible = ch === 'coulage_maroc' && t > 0.08 && t < 0.56;

    this.labParts.stirRod.rotation.y = elapsed * 2.4;
    this.labParts.stirRod.position.x = Math.cos(elapsed * 2.4) * 0.25;
    this.labParts.stirRod.position.z = Math.sin(elapsed * 2.4) * 0.25;
    this.labParts.stirRod.visible =
      ch === 'beurre_karite' || ch === 'cire_abeille' || ch === 'huile_coco' || ch === 'vitamine_e';

    let targetLidLift = 0;
    let targetLabelLift = 0;
    let targetBalmLift = 0;
    let targetBalmFill = 1;

    if (ch === 'beurre_karite') {
      _colorA.setHex(0xf1e5c2);
      this.labParts.liquidMat.color.lerp(_colorA, 0.14);
      this.labParts.liquidMesh.scale.y = 0.36 + Math.sin(t * Math.PI) * 0.18;

      this.labParts.sheaGroup.children.forEach((child, idx) => {
        const localT = (t + idx * 0.18) % 1;
        const y = THREE.MathUtils.lerp(2.75, 0.35, localT);
        const meltScale = localT < 0.65 ? 1.0 : Math.max(0.05, 1 - (localT - 0.65) / 0.35);
        const angle = (child.userData.angle as number) + elapsed * 0.8;
        const radius = 0.38 * (1 - localT * 0.45);
        child.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        child.rotation.set(elapsed + idx, elapsed * 0.6, idx);
        child.scale.setScalar(meltScale);
      });
    } else if (ch === 'cire_abeille') {
      _colorA.setHex(0xddb543);
      this.labParts.liquidMat.color.lerp(_colorA, 0.14);
      this.labParts.liquidMesh.scale.y = 0.62 + Math.sin(t * Math.PI) * 0.12;

      this.labParts.beeswaxGroup.children.forEach((child, idx) => {
        const localT = (t + idx * 0.1) % 1;
        const angle = (child.userData.angle as number) + localT * 5.0;
        const radius = 0.55 * (1 - localT * 0.6);
        const y = THREE.MathUtils.lerp(2.85, 0.48, localT);
        const scale = localT < 0.72 ? 1.0 : Math.max(0.05, 1 - (localT - 0.72) / 0.28);
        child.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        child.rotation.set(localT * 3, angle, localT * 2);
        child.scale.setScalar(scale);
      });
    } else if (ch === 'huile_coco') {
      _colorA.setHex(0xc4b84b);
      this.labParts.liquidMat.color.lerp(_colorA, 0.14);
      this.labParts.liquidMesh.scale.y = 0.68 + Math.sin(t * Math.PI * 2) * 0.04;
      const pulse = 0.85 + Math.sin(elapsed * 8) * 0.15;
      this.labParts.cocoStream.scale.set(pulse, 1, pulse);
    } else if (ch === 'vitamine_e') {
      _colorA.setHex(0xa39832);
      this.labParts.liquidMat.color.lerp(_colorA, 0.14);
      this.labParts.liquidMesh.scale.y = 0.82;
      this.labParts.pipetteGroup.position.y = 2.48 + Math.sin(elapsed * 2.5) * 0.08;

      for (let i = 0; i < 36; i++) {
        const phase = (t + i / 36) % 1;
        const angle = i * 1.15 + elapsed * 1.8;
        const spread = THREE.MathUtils.smoothstep(phase, 0.18, 0.85);
        const r = spread * 0.72 * (0.4 + (i % 5) * 0.15);
        const y = phase < 0.2 ? THREE.MathUtils.lerp(2.25, 0.85, phase / 0.2) : 0.35 + ((i * 0.13) % 0.55);
        _dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
        const s = phase < 0.15 ? 0.5 : 0.75 + Math.sin(elapsed * 4 + i) * 0.22;
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        this.labParts.vitESpheres.setMatrixAt(i, _dummy.matrix);
      }
      this.labParts.vitESpheres.instanceMatrix.needsUpdate = true;
    } else if (ch === 'coulage_maroc') {
      _colorA.setHex(0x98942d);
      this.labParts.liquidMat.color.lerp(_colorA, 0.14);
      if (t < 0.58) {
        targetLidLift = 1.65;
        targetBalmFill = THREE.MathUtils.clamp((t - 0.06) / 0.48, 0.05, 1.0);
        this.labParts.liquidMesh.scale.y = THREE.MathUtils.lerp(0.85, 0.22, targetBalmFill);
      } else if (t < 0.84) {
        const closeT = (t - 0.58) / 0.26;
        targetLidLift = THREE.MathUtils.lerp(1.65, 0.0, THREE.MathUtils.smoothstep(closeT, 0, 1));
        targetBalmFill = 1.0;
        this.labParts.liquidMesh.scale.y = 0.22;
      } else {
        targetLidLift = 0;
        targetBalmFill = 1.0;
        this.labParts.liquidMesh.scale.y = 0.22;
      }

      _colorB.setHex(0x8f8c2b);
      this.jarParts.balmMat.color.copy(_colorB);
    } else if (ch === 'vue_eclatee') {
      const wave = 0.78 + Math.sin(t * Math.PI * 2) * 0.22;
      targetLidLift = 1.15 * wave;
      targetLabelLift = 0.52 * wave;
      targetBalmLift = 0.55 * wave;
    }

    this.lidLift = THREE.MathUtils.damp(this.lidLift, targetLidLift, 6.5, dt);
    this.labelLift = THREE.MathUtils.damp(this.labelLift, targetLabelLift, 6.5, dt);
    this.balmLift = THREE.MathUtils.damp(this.balmLift, targetBalmLift, 6.5, dt);
    this.balmFill = THREE.MathUtils.damp(this.balmFill, targetBalmFill, 8.0, dt);

    this.jarParts.lidGroup.position.y = 1.03 + this.lidLift;
    this.jarParts.labelMesh.position.y = 0.195 + this.labelLift;
    this.jarParts.balmMesh.position.y = this.balmLift;
    this.jarParts.balmMesh.scale.set(1, Math.max(0.05, this.balmFill), 1);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.controls.dispose();

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m) m.dispose();
        });
      }
    });

    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
