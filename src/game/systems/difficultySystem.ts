import type { GameConfig, LevelPreset } from "../config/schema";

export function getActiveLevel(config: GameConfig): LevelPreset {
  return (
    config.levels.presets.find((level) => level.id === config.levels.activeLevelId) ??
    config.levels.presets[0]
  );
}

export function computeRunSpeed(config: GameConfig, distance: number): number {
  const level = getActiveLevel(config);
  const scaledStart = config.world.startSpeed * level.speedScale;
  const scaledMax = config.world.maxSpeed * level.speedScale;

  return Math.min(scaledMax, scaledStart + distance * config.world.acceleration);
}

