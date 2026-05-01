import {
  Color,
  Fog,
  type Scene
} from "three";
import type { GameConfig } from "../config/schema";

interface RendererLike {
  setPixelRatio: (value: number) => void;
  shadowMap: {
    enabled: boolean;
  };
}

export function applyRenderPreset(
  scene: Scene,
  renderer: RendererLike,
  config: GameConfig
): void {
  const level = config.levels.presets.find((candidate) => candidate.id === config.levels.activeLevelId);
  const background = level?.backgroundColor ?? config.world.backgroundColor;
  scene.background = new Color(background);
  scene.fog = config.world.fogEnabled ? new Fog(background, 12, 38) : null;
  renderer.shadowMap.enabled = config.rendering.shadows;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, config.rendering.pixelRatio));
}
