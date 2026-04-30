import type { Group } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type AssetRole = "player" | "obstacle" | "environment";

export interface AssetDefinition {
  id: string;
  role: AssetRole;
  url: string;
  scale?: number;
}

export const defaultAssets: AssetDefinition[] = [];

export class AssetRegistry {
  private readonly loader = new GLTFLoader();
  private readonly definitions = new Map<string, AssetDefinition>();
  private readonly cache = new Map<string, Promise<Group>>();

  constructor(assets: AssetDefinition[] = defaultAssets) {
    for (const asset of assets) {
      this.register(asset);
    }
  }

  register(asset: AssetDefinition): void {
    this.definitions.set(asset.id, asset);
  }

  has(id: string | undefined): boolean {
    return Boolean(id && this.definitions.has(id));
  }

  load(id: string): Promise<Group> {
    const definition = this.definitions.get(id);
    if (!definition) {
      return Promise.reject(new Error(`Unknown asset id: ${id}`));
    }

    const cached = this.cache.get(id);
    if (cached) {
      return cached.then((asset) => asset.clone(true));
    }

    const promise = this.loader.loadAsync(definition.url).then((gltf) => {
      gltf.scene.scale.setScalar(definition.scale ?? 1);
      gltf.scene.name = id;
      return gltf.scene;
    });

    this.cache.set(id, promise);
    return promise.then((asset) => asset.clone(true));
  }
}
