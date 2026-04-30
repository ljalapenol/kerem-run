import {
  Box3,
  BoxGeometry,
  CameraHelper,
  DirectionalLight,
  EdgesGeometry,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D
} from "three";
import type { GameConfig, ObstacleConfig } from "../config/schema";
import type { GameRuntimeState, ObstacleState } from "../model/types";
import { AssetRegistry } from "./AssetRegistry";
import { applyRenderPreset, createMaterialForPreset } from "./renderPresets";

export class ThreeGameView {
  private config: GameConfig;
  private readonly scene = new Scene();
  private readonly camera: PerspectiveCamera;
  private readonly renderer: WebGLRenderer;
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
  private disposed = false;

  constructor(container: HTMLElement, config: GameConfig) {
    this.config = config;
    this.camera = new PerspectiveCamera(config.camera.fov, 1, 0.1, 100);
    this.renderer = new WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance"
    });
    this.ground = new Mesh(new PlaneGeometry(config.world.groundLength, 7));

    this.renderer.domElement.className = "game-canvas";
    this.renderer.domElement.setAttribute("aria-label", "3D dino runner game canvas");
    container.appendChild(this.renderer.domElement);

    this.scene.add(this.hemiLight, this.keyLight, this.playerRoot, this.ground, this.laneMarks);
    this.playerRoot.add(this.playerMesh, this.playerDebug);
    this.playerDebug.visible = false;

    this.ground.rotation.x = -Math.PI * 0.5;
    this.ground.receiveShadow = true;
    this.playerMesh.castShadow = true;
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);

    this.buildLaneMarks();
    this.applyConfig();
    this.resize(container);

    this.resizeObserver = new ResizeObserver(() => this.resize(container));
    this.resizeObserver.observe(container);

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

  render(state: GameRuntimeState): void {
    this.updatePlayer(state);
    this.updateObstacles(state.obstacles);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.disposed = true;
    this.resizeObserver.disconnect();
    this.renderer.domElement.remove();
    this.disposeObject(this.scene);
    this.renderer.dispose();
  }

  private applyConfig(): void {
    applyRenderPreset(this.scene, this.renderer, this.config);

    this.camera.fov = this.config.camera.fov;
    this.camera.position.fromArray(this.config.camera.position);
    this.camera.lookAt(new Vector3(...this.config.camera.target));
    this.camera.updateProjectionMatrix();

    this.hemiLight.intensity = this.config.lighting.hemisphereIntensity;
    this.keyLight.intensity = this.config.lighting.keyIntensity;
    this.keyLight.position.fromArray(this.config.lighting.keyPosition);

    this.replaceMaterial(this.playerMesh, this.config.player.color);
    this.playerDebug.visible = this.config.rendering.showColliders;
    this.ground.scale.set(this.config.world.groundLength / 56, 1, 1);
    this.replaceMaterial(this.ground, "#2d302b", 0.84, 0);

    for (const mesh of this.obstacleMeshes.values()) {
      const obstacleConfig = this.getObstacleConfigFromMesh(mesh);
      if (obstacleConfig) {
        this.replaceMaterial(mesh, obstacleConfig.color, 0.74, 0.02);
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
    this.replaceMaterial(mesh, obstacleConfig.color, 0.74, 0.02);
    this.scene.add(mesh);
    this.obstacleMeshes.set(obstacle.instanceId, mesh);

    if (obstacleConfig.assetId && this.assetRegistry.has(obstacleConfig.assetId)) {
      this.assetRegistry
        .load(obstacleConfig.assetId)
        .then((asset) => this.attachAssetIfAlive(mesh, asset))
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

  private attachAssetIfAlive(anchor: Mesh, asset: Group): void {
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

    anchor.add(asset);
  }

  private replaceMaterial(mesh: Mesh, color: string, roughness = 0.58, metalness = 0.02): void {
    const previous = mesh.material;
    mesh.material = createMaterialForPreset(this.config.rendering.presetId, {
      color,
      roughness,
      metalness
    });

    this.disposeMaterial(previous);
  }

  private buildLaneMarks(): void {
    const markGeometry = new BoxGeometry(1, 0.025, 0.045);

    for (let index = 0; index < 18; index += 1) {
      const mark = new Mesh(markGeometry);
      mark.position.set(index * 3 - 18, 0.016, -1.32);
      mark.scale.set(1.2, 1, 1);
      this.replaceMaterial(mark, "#c7d9c5", 0.7, 0);
      this.laneMarks.add(mark);
    }
  }

  private resize(container: HTMLElement): void {
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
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
