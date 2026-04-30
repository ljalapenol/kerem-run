import {
  Color,
  Fog,
  MeshBasicMaterial,
  MeshStandardMaterial,
  MeshToonMaterial,
  type Material,
  type Scene,
  type WebGLRenderer
} from "three";
import type { GameConfig, RenderPresetId } from "../config/schema";

interface MaterialOptions {
  color: string;
  roughness?: number;
  metalness?: number;
}

export function createMaterialForPreset(
  presetId: RenderPresetId,
  options: MaterialOptions
): Material {
  if (presetId === "wire-debug") {
    return new MeshBasicMaterial({
      color: options.color,
      wireframe: true
    });
  }

  if (presetId === "toon-pop") {
    return new MeshToonMaterial({
      color: options.color
    });
  }

  return new MeshStandardMaterial({
    color: options.color,
    roughness: options.roughness ?? 0.58,
    metalness: options.metalness ?? 0.02
  });
}

export function applyRenderPreset(
  scene: Scene,
  renderer: WebGLRenderer,
  config: GameConfig
): void {
  const level = config.levels.presets.find((candidate) => candidate.id === config.levels.activeLevelId);
  const background = level?.backgroundColor ?? config.world.backgroundColor;
  scene.background = new Color(background);
  scene.fog = config.world.fogEnabled ? new Fog(background, 12, 38) : null;
  renderer.shadowMap.enabled = config.rendering.shadows;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, config.rendering.pixelRatio));
}

