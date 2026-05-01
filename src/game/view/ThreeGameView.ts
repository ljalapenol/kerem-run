import {
  ACESFilmicToneMapping,
  AgXToneMapping,
  Box3,
  BoxGeometry,
  CameraHelper,
  CineonToneMapping,
  Color,
  DirectionalLight,
  EdgesGeometry,
  Group,
  HemisphereLight,
  LinearToneMapping,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  NoToneMapping,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  ReinhardToneMapping,
  Scene,
  SRGBColorSpace,
  type ToneMapping,
  Vector3,
  type Material,
  type Object3D
} from "three";
import { MeshStandardNodeMaterial, WebGPURenderer } from "three/webgpu";
import {
  abs,
  color,
  float,
  max,
  mix,
  normalLocal,
  positionLocal,
  pow,
  sin,
  smoothstep,
  time,
  uniform,
  viewportUV
} from "three/tsl";
import type { GameConfig, ObstacleConfig } from "../config/schema";
import type { GameRuntimeState, ObstacleState } from "../model/types";
import { AssetRegistry } from "./AssetRegistry";
import { applyRenderPreset } from "./renderPresets";
import {
  defaultShaderSettings,
  type QualityPreset,
  type ShaderProfileSettings,
  type ShaderSettings,
  type ShaderStyle,
  type ToneMappingMode
} from "./shaderSettings";

type SceneRole = "player" | "obstacle" | "ground" | "lane";
interface QualityTuning {
  pixelRatioCap: number;
  shadowMapSize: number;
  aoScale: number;
  vignetteScale: number;
  chromaticScale: number;
  bloomScale: number;
}

const QUALITY_TUNING: Record<QualityPreset, QualityTuning> = {
  performance: {
    pixelRatioCap: 1,
    shadowMapSize: 512,
    aoScale: 0.6,
    vignetteScale: 0.7,
    chromaticScale: 0.4,
    bloomScale: 0.65
  },
  balanced: {
    pixelRatioCap: 1.4,
    shadowMapSize: 1024,
    aoScale: 1,
    vignetteScale: 1,
    chromaticScale: 1,
    bloomScale: 1
  },
  quality: {
    pixelRatioCap: 2,
    shadowMapSize: 1536,
    aoScale: 1.2,
    vignetteScale: 1.15,
    chromaticScale: 1.25,
    bloomScale: 1.25
  }
};

const roleShaderProfile: Record<SceneRole, { baseBlend: number; glowScale: number; chromaScale: number }> = {
  player: { baseBlend: 0.82, glowScale: 1, chromaScale: 1 },
  obstacle: { baseBlend: 0.62, glowScale: 0.82, chromaScale: 0.85 },
  ground: { baseBlend: 0.28, glowScale: 0.36, chromaScale: 0.45 },
  lane: { baseBlend: 0.42, glowScale: 0.3, chromaScale: 0.3 }
};

export class ThreeGameView {
  private config: GameConfig;
  private shaderSettings: ShaderSettings;
  private readonly scene = new Scene();
  private readonly camera: PerspectiveCamera;
  private readonly renderer: WebGPURenderer;
  private readonly resizeObserver: ResizeObserver;
  private readonly assetRegistry = new AssetRegistry();
  private readonly playerRoot = new Group();
  private readonly playerMesh = new Mesh(new BoxGeometry(1, 1, 1));
  private readonly obstacleMeshes = new Map<number, Mesh>();
  private readonly obstacleDebug = new Map<number, LineSegments>();
  private readonly playerDebug = new LineSegments(
    new EdgesGeometry(new BoxGeometry(1, 1, 1)),
    new LineBasicMaterial({ color: "#ffef8a" })
  );
  private readonly ground: Mesh;
  private readonly laneMarks = new Group();
  private readonly keyLight = new DirectionalLight("#fff4da", 2.4);
  private readonly hemiLight = new HemisphereLight("#d8fff5", "#56504a", 1);
  private readonly scratchBox = new Box3();
  private readonly scratchCenter = new Vector3();
  private readonly scratchSize = new Vector3();
  private readonly statusElement = document.createElement("div");
  private readonly sceneUniforms = {
    styleIndex: uniform(this.styleToIndex(defaultShaderSettings.scene.style)),
    baseColor: uniform(new Color(defaultShaderSettings.scene.baseColor)),
    glowIntensity: uniform(defaultShaderSettings.scene.glowIntensity),
    pulseSpeed: uniform(defaultShaderSettings.scene.pulseSpeed),
    rimPower: uniform(defaultShaderSettings.scene.rimPower),
    glowMix: uniform(defaultShaderSettings.scene.glowMix),
    scanlineDensity: uniform(defaultShaderSettings.scene.scanlineDensity),
    heatFalloff: uniform(defaultShaderSettings.scene.heatFalloff)
  };
  private readonly playerUniforms = {
    styleIndex: uniform(this.styleToIndex(defaultShaderSettings.player.style)),
    baseColor: uniform(new Color(defaultShaderSettings.player.baseColor)),
    glowIntensity: uniform(defaultShaderSettings.player.glowIntensity),
    pulseSpeed: uniform(defaultShaderSettings.player.pulseSpeed),
    rimPower: uniform(defaultShaderSettings.player.rimPower),
    glowMix: uniform(defaultShaderSettings.player.glowMix),
    scanlineDensity: uniform(defaultShaderSettings.player.scanlineDensity),
    heatFalloff: uniform(defaultShaderSettings.player.heatFalloff)
  };
  private readonly obstacleUniforms = {
    styleIndex: uniform(this.styleToIndex(defaultShaderSettings.obstacles.style)),
    baseColor: uniform(new Color(defaultShaderSettings.obstacles.baseColor)),
    glowIntensity: uniform(defaultShaderSettings.obstacles.glowIntensity),
    pulseSpeed: uniform(defaultShaderSettings.obstacles.pulseSpeed),
    rimPower: uniform(defaultShaderSettings.obstacles.rimPower),
    glowMix: uniform(defaultShaderSettings.obstacles.glowMix),
    scanlineDensity: uniform(defaultShaderSettings.obstacles.scanlineDensity),
    heatFalloff: uniform(defaultShaderSettings.obstacles.heatFalloff)
  };
  private readonly postUniforms = {
    bloomStrength: uniform(defaultShaderSettings.post.bloomStrength),
    chromaticAberration: uniform(defaultShaderSettings.post.chromaticAberration),
    ambientOcclusion: uniform(defaultShaderSettings.post.ambientOcclusion),
    vignette: uniform(defaultShaderSettings.post.vignette)
  };
  private qualityPreset: QualityPreset = defaultShaderSettings.qualityPreset;
  private ready = false;
  private disposed = false;

  constructor(container: HTMLElement, config: GameConfig, shaderSettings: ShaderSettings) {
    this.config = config;
    this.shaderSettings = shaderSettings;
    this.camera = new PerspectiveCamera(config.camera.fov, 1, 0.1, 100);
    this.renderer = new WebGPURenderer({
      antialias: true,
      alpha: false
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.ground = new Mesh(new PlaneGeometry(config.world.groundLength, 7));

    this.renderer.domElement.className = "game-canvas";
    this.renderer.domElement.setAttribute("aria-label", "3D dino runner game canvas");
    container.appendChild(this.renderer.domElement);

    this.statusElement.className = "renderer-status";
    this.statusElement.textContent = "Initializing shader renderer...";
    container.appendChild(this.statusElement);

    this.scene.add(
      this.hemiLight,
      this.keyLight,
      this.keyLight.target,
      this.playerRoot,
      this.ground,
      this.laneMarks
    );
    this.playerRoot.add(this.playerMesh, this.playerDebug);
    this.playerDebug.visible = false;

    this.ground.rotation.x = -Math.PI * 0.5;
    this.ground.receiveShadow = true;
    this.playerMesh.castShadow = true;
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(QUALITY_TUNING[this.qualityPreset].shadowMapSize, QUALITY_TUNING[this.qualityPreset].shadowMapSize);
    this.keyLight.shadow.bias = -0.00018;
    this.configureShadowCamera();

    this.buildLaneMarks();
    this.updateShaderUniforms(shaderSettings);
    this.applyConfig();
    this.resize(container);

    this.resizeObserver = new ResizeObserver(() => this.resize(container));
    this.resizeObserver.observe(container);

    this.renderer
      .init()
      .then(() => {
        if (this.disposed) {
          return;
        }

        this.ready = true;
        this.statusElement.hidden = true;
      })
      .catch((error) => {
        if (this.disposed) {
          return;
        }

        this.statusElement.hidden = false;
        this.statusElement.textContent =
          error instanceof Error ? error.message : "Failed to initialize renderer.";
      });

    if (import.meta.env.DEV) {
      const helper = new CameraHelper(this.keyLight.shadow.camera);
      helper.visible = false;
      this.scene.add(helper);
    }
  }

  get domElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  setConfig(config: GameConfig): void {
    this.config = config;
    this.applyConfig();
  }

  setShaderSettings(shaderSettings: ShaderSettings): void {
    this.shaderSettings = shaderSettings;
    this.updateShaderUniforms(shaderSettings);
  }

  render(state: GameRuntimeState): void {
    this.updatePlayer(state);
    this.updateObstacles(state.obstacles);

    if (!this.ready) {
      return;
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.disposed = true;
    this.resizeObserver.disconnect();
    this.renderer.domElement.remove();
    this.statusElement.remove();
    this.disposeObject(this.scene);
    this.renderer.dispose();
  }

  private applyConfig(): void {
    applyRenderPreset(this.scene, this.renderer, this.config);
    this.applyQualityPreset();
    this.renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio,
        this.config.rendering.pixelRatio,
        QUALITY_TUNING[this.qualityPreset].pixelRatioCap
      )
    );

    this.camera.fov = this.config.camera.fov;
    this.camera.position.fromArray(this.config.camera.position);
    this.camera.lookAt(new Vector3(...this.config.camera.target));
    this.camera.updateProjectionMatrix();

    this.hemiLight.intensity = this.config.lighting.hemisphereIntensity;
    this.keyLight.intensity = this.config.lighting.keyIntensity;
    this.keyLight.position.fromArray(this.config.lighting.keyPosition);
    this.keyLight.target.position.set(6, 0, 0);
    this.configureShadowCamera();

    this.applyRoleMaterialToObject(this.playerMesh, "player", this.config.player.color);
    this.playerDebug.visible = this.config.rendering.showColliders;
    this.ground.scale.set(this.config.world.groundLength / 56, 1, 1);
    this.applyRoleMaterialToObject(this.ground, "ground", "#2d302b", 0.88, 0);

    for (const mark of this.laneMarks.children) {
      this.applyRoleMaterialToObject(mark, "lane", "#c7d9c5", 0.7, 0);
    }

    for (const mesh of this.obstacleMeshes.values()) {
      const obstacleConfig = this.getObstacleConfigFromMesh(mesh);
      if (obstacleConfig) {
        this.applyRoleMaterialToObject(mesh, "obstacle", obstacleConfig.color, 0.74, 0.02);
      }
    }
  }

  private updatePlayer(state: GameRuntimeState): void {
    const height = state.player.colliderHeight;
    this.playerRoot.position.set(state.player.x, state.player.y + height * 0.5, 0);
    this.playerMesh.scale.set(this.config.player.width, height, this.config.player.depth);
    this.playerDebug.scale.copy(this.playerMesh.scale);
  }

  private updateObstacles(obstacles: ObstacleState[]): void {
    const activeIds = new Set(obstacles.map((obstacle) => obstacle.instanceId));

    for (const obstacle of obstacles) {
      const obstacleConfig = this.config.obstacles.find((candidate) => candidate.id === obstacle.typeId);
      if (!obstacleConfig) {
        continue;
      }

      const mesh = this.getOrCreateObstacleMesh(obstacle, obstacleConfig);
      mesh.position.set(obstacle.x, obstacleConfig.y + obstacleConfig.height * 0.5, 0);

      const debug = this.getOrCreateObstacleDebug(obstacle.instanceId);
      debug.visible = this.config.rendering.showColliders;
      debug.position.copy(mesh.position);
      debug.scale.copy(mesh.scale);
    }

    for (const [id, mesh] of this.obstacleMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this.disposeObject(mesh);
        this.obstacleMeshes.delete(id);
      }
    }

    for (const [id, debug] of this.obstacleDebug.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(debug);
        this.disposeObject(debug);
        this.obstacleDebug.delete(id);
      }
    }
  }

  private getOrCreateObstacleMesh(
    obstacle: ObstacleState,
    obstacleConfig: ObstacleConfig
  ): Mesh {
    const existing = this.obstacleMeshes.get(obstacle.instanceId);
    if (existing) {
      return existing;
    }

    const mesh = new Mesh(new BoxGeometry(1, 1, 1));
    mesh.name = obstacleConfig.id;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.scale.set(obstacleConfig.width, obstacleConfig.height, obstacleConfig.depth);
    this.applyRoleMaterialToObject(mesh, "obstacle", obstacleConfig.color, 0.74, 0.02);
    this.scene.add(mesh);
    this.obstacleMeshes.set(obstacle.instanceId, mesh);

    if (obstacleConfig.assetId && this.assetRegistry.has(obstacleConfig.assetId)) {
      this.assetRegistry
        .load(obstacleConfig.assetId)
        .then((asset) =>
          this.attachAssetIfAlive(mesh, asset, "obstacle", obstacleConfig.color, 0.74, 0.02)
        )
        .catch(() => undefined);
    }

    return mesh;
  }

  private getOrCreateObstacleDebug(instanceId: number): LineSegments {
    const existing = this.obstacleDebug.get(instanceId);
    if (existing) {
      return existing;
    }

    const debug = new LineSegments(
      new EdgesGeometry(new BoxGeometry(1, 1, 1)),
      new LineBasicMaterial({ color: "#ffef8a" })
    );
    this.scene.add(debug);
    this.obstacleDebug.set(instanceId, debug);
    return debug;
  }

  private attachAssetIfAlive(
    anchor: Mesh,
    asset: Group,
    role: SceneRole,
    baseColor: string,
    roughness: number,
    metalness: number
  ): void {
    if (this.disposed || !anchor.parent) {
      return;
    }

    this.scratchBox.setFromObject(asset);
    this.scratchBox.getCenter(this.scratchCenter);
    this.scratchBox.getSize(this.scratchSize);
    asset.position.sub(this.scratchCenter);

    const largestAxis = Math.max(this.scratchSize.x, this.scratchSize.y, this.scratchSize.z);
    if (largestAxis > 0) {
      asset.scale.multiplyScalar(1 / largestAxis);
    }

    if (Array.isArray(anchor.material)) {
      for (const material of anchor.material) {
        material.visible = false;
      }
    } else {
      anchor.material.visible = false;
    }

    this.applyRoleMaterialToObject(asset, role, baseColor, roughness, metalness);
    anchor.add(asset);
  }

  private applyRoleMaterialToObject(
    object: Object3D,
    role: SceneRole,
    baseColor: string,
    roughness = 0.58,
    metalness = 0.02
  ): void {
    object.traverse((child) => {
      if (!(child instanceof Mesh)) {
        return;
      }

      const previous = child.material;
      child.material = this.createShaderMaterial(role, baseColor, roughness, metalness);
      child.castShadow = role !== "ground" && role !== "lane";
      child.receiveShadow = true;
      this.disposeMaterial(previous);
    });
  }

  private createShaderMaterial(
    role: SceneRole,
    baseColorHex: string,
    roughness: number,
    metalness: number
  ): Material {
    const shaderUniforms =
      role === "player"
        ? this.playerUniforms
        : role === "obstacle"
          ? this.obstacleUniforms
          : this.sceneUniforms;
    const roleProfile = roleShaderProfile[role];
    const roleColor = color(new Color(baseColorHex));
    const baseColor = mix(roleColor, shaderUniforms.baseColor, roleProfile.baseBlend);
    const pulse = sin(
      time
        .mul(shaderUniforms.pulseSpeed)
        .add(positionLocal.y.mul(3.2))
        .add(positionLocal.x.mul(1.7))
    )
      .mul(0.5)
      .add(0.5);
    const fresnel = pow(
      smoothstep(0.0, 1.0, normalLocal.z.abs().oneMinus()),
      shaderUniforms.rimPower
    );
    const classicColor = mix(roleColor, shaderUniforms.baseColor, 0.16 * roleProfile.baseBlend);
    const classicEmissive = baseColor.mul(0);

    const neonColor = mix(baseColor.mul(0.45), baseColor.mul(1.65), fresnel.mul(shaderUniforms.glowMix));
    const glowBase = fresnel.mul(shaderUniforms.glowIntensity).mul(roleProfile.glowScale);
    const neonEmissive = baseColor.mul(glowBase).mul(pulse.mul(0.16).add(0.84)).mul(2.2);

    const scanBand = sin(
      positionLocal.y.mul(shaderUniforms.scanlineDensity).add(
        time.mul(shaderUniforms.pulseSpeed).mul(4)
      )
    )
      .mul(0.5)
      .add(0.5);
    const scanMask = smoothstep(0.42, 0.92, scanBand);
    const scanColor = mix(
      baseColor.mul(0.22),
      baseColor.mul(1.35),
      scanMask.mul(0.75).add(fresnel.mul(0.25))
    );
    const scanEmissive = baseColor.mul(glowBase).mul(scanMask.mul(0.12).add(0.88)).mul(1.75);

    const heatTint = color(1, 0.47, 0.15);
    const heatMask = smoothstep(
      -0.8,
      1.0,
      positionLocal.y.mul(shaderUniforms.heatFalloff).add(pulse.sub(0.5))
    );
    const heatedColor = mix(baseColor, heatTint, heatMask.mul(0.9));
    const heatColor = mix(
      baseColor.mul(0.28),
      heatedColor.mul(1.18),
      heatMask.add(fresnel.mul(0.34))
    );
    const heatEmissive = heatedColor.mul(glowBase).mul(heatMask.mul(0.22).add(0.78)).mul(1.9);

    const classicWeight = this.styleWeight(0, shaderUniforms.styleIndex);
    const neonWeight = this.styleWeight(1, shaderUniforms.styleIndex);
    const scanWeight = this.styleWeight(2, shaderUniforms.styleIndex);
    const heatWeight = this.styleWeight(3, shaderUniforms.styleIndex);

    const finalFromStyle = classicColor
      .mul(classicWeight)
      .add(neonColor.mul(neonWeight))
      .add(scanColor.mul(scanWeight))
      .add(heatColor.mul(heatWeight));

    const quality = QUALITY_TUNING[this.qualityPreset];
    const finalEmissive = classicEmissive
      .mul(classicWeight)
      .add(neonEmissive.mul(neonWeight))
      .add(scanEmissive.mul(scanWeight))
      .add(heatEmissive.mul(heatWeight))
      .mul(this.postUniforms.bloomStrength.mul(1.7).add(0.3))
      .mul(quality.bloomScale);

    const chromaStrength = this.postUniforms.chromaticAberration
      .mul(roleProfile.chromaScale)
      .mul(quality.chromaticScale);
    const chromaRamp = viewportUV.sub(0.5).abs().x.add(viewportUV.sub(0.5).abs().y).smoothstep(0.25, 0.95);
    const chromaDelta = chromaStrength.mul(chromaRamp).mul(0.42);
    const chromaTint = color(float(1).add(chromaDelta), float(1), float(1).sub(chromaDelta));

    const bottomOcclusion = smoothstep(-0.72, 0.98, positionLocal.y).oneMinus().mul(0.88);
    const sideOcclusion = normalLocal.y.abs().oneMinus().mul(0.52);
    const aoMask = bottomOcclusion
      .add(sideOcclusion)
      .mul(this.postUniforms.ambientOcclusion.mul(1.15).mul(quality.aoScale));
    const ao = float(1).sub(aoMask);
    const vignetteUV = viewportUV.sub(0.5).abs();
    const vignetteRadius = vignetteUV.x.add(vignetteUV.y);
    const vignetteMask = smoothstep(0.2, 0.98, vignetteRadius);
    const vignette = float(1).sub(vignetteMask.mul(this.postUniforms.vignette).mul(quality.vignetteScale));

    const material = new MeshStandardNodeMaterial({
      color: baseColorHex,
      roughness,
      metalness
    });
    material.colorNode = finalFromStyle
      .mul(ao)
      .mul(chromaTint)
      .mul(vignette)
      .add(finalEmissive.mul(this.postUniforms.bloomStrength.mul(0.2).mul(quality.bloomScale)));
    material.emissiveNode = finalEmissive.mul(this.postUniforms.bloomStrength.mul(2.2).mul(quality.bloomScale));
    material.lights = true;

    return material;
  }

  private styleWeight(index: number, styleIndexNode: { sub: (value: number) => any }) {
    return max(float(0), float(1).sub(abs(styleIndexNode.sub(index))));
  }

  private buildLaneMarks(): void {
    const markGeometry = new BoxGeometry(1, 0.025, 0.045);

    for (let index = 0; index < 18; index += 1) {
      const mark = new Mesh(markGeometry);
      mark.position.set(index * 3 - 18, 0.016, -1.32);
      mark.scale.set(1.2, 1, 1);
      this.applyRoleMaterialToObject(mark, "lane", "#c7d9c5", 0.7, 0);
      this.laneMarks.add(mark);
    }
  }

  private resize(container: HTMLElement): void {
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const quality = QUALITY_TUNING[this.qualityPreset];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.config.rendering.pixelRatio, quality.pixelRatioCap));
    this.renderer.setSize(width, height, false);
  }

  private updateShaderUniforms(shaderSettings: ShaderSettings): void {
    this.applyProfileToUniforms(this.sceneUniforms, shaderSettings.scene);
    this.applyProfileToUniforms(this.playerUniforms, shaderSettings.player);
    this.applyProfileToUniforms(this.obstacleUniforms, shaderSettings.obstacles);

    this.postUniforms.bloomStrength.value = shaderSettings.post.bloomStrength;
    this.postUniforms.chromaticAberration.value = shaderSettings.post.chromaticAberration;
    this.postUniforms.ambientOcclusion.value = shaderSettings.post.ambientOcclusion;
    this.postUniforms.vignette.value = shaderSettings.post.vignette;
    this.qualityPreset = shaderSettings.qualityPreset;
    this.applyQualityPreset();
    this.renderer.toneMapping = this.toToneMappingConstant(shaderSettings.post.toneMapping);
    this.renderer.toneMappingExposure = shaderSettings.post.toneMappingExposure;

    this.hemiLight.intensity = this.config.lighting.hemisphereIntensity * shaderSettings.lighting.hemisphereIntensity;
    this.keyLight.intensity = this.config.lighting.keyIntensity * shaderSettings.lighting.keyIntensity;
    this.keyLight.position.set(
      shaderSettings.lighting.keyX,
      shaderSettings.lighting.keyY,
      shaderSettings.lighting.keyZ
    );
    this.keyLight.target.position.set(6, 0, 0);
    this.configureShadowCamera();
  }

  private applyQualityPreset(): void {
    const quality = QUALITY_TUNING[this.qualityPreset];
    this.keyLight.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    this.keyLight.shadow.needsUpdate = true;
  }

  private applyProfileToUniforms(
    uniforms: Record<string, { value: number | Color }>,
    profile: ShaderProfileSettings
  ): void {
    uniforms.styleIndex.value = this.styleToIndex(profile.style);
    (uniforms.baseColor.value as Color).set(profile.baseColor);
    uniforms.glowIntensity.value = profile.glowIntensity;
    uniforms.pulseSpeed.value = profile.pulseSpeed;
    uniforms.rimPower.value = profile.rimPower;
    uniforms.glowMix.value = profile.glowMix;
    uniforms.scanlineDensity.value = profile.scanlineDensity;
    uniforms.heatFalloff.value = profile.heatFalloff;
  }

  private toToneMappingConstant(mode: ToneMappingMode): ToneMapping {
    switch (mode) {
      case "none":
        return NoToneMapping;
      case "linear":
        return LinearToneMapping;
      case "reinhard":
        return ReinhardToneMapping;
      case "cineon":
        return CineonToneMapping;
      case "aces":
        return ACESFilmicToneMapping;
      case "agx":
        return AgXToneMapping;
      case "neutral":
        return NeutralToneMapping;
      default:
        return ACESFilmicToneMapping;
    }
  }

  private configureShadowCamera(): void {
    const camera = this.keyLight.shadow.camera;
    camera.near = 0.5;
    camera.far = 96;
    camera.left = -30;
    camera.right = 30;
    camera.top = 24;
    camera.bottom = -24;
    camera.updateProjectionMatrix();
  }

  private styleToIndex(style: ShaderStyle): number {
    switch (style) {
      case "classic":
        return 0;
      case "neon-rim":
        return 1;
      case "scanline":
        return 2;
      case "heat":
        return 3;
      default:
        return 1;
    }
  }

  private getObstacleConfigFromMesh(mesh: Mesh): ObstacleConfig | undefined {
    return this.config.obstacles.find((candidate) => candidate.id === mesh.name);
  }

  private disposeObject(object: Object3D): void {
    object.traverse((child) => {
      if (child instanceof Mesh || child instanceof LineSegments) {
        child.geometry.dispose();
        this.disposeMaterial(child.material);
      }
    });
  }

  private disposeMaterial(material: Material | Material[]): void {
    if (Array.isArray(material)) {
      for (const entry of material) {
        entry.dispose();
      }
      return;
    }

    material.dispose();
  }
}
