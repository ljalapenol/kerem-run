import type { GameConfig, ObstacleConfig } from "../config/schema";
import type { GameModel } from "../model/GameModel";
import type { WeightedObstacle } from "../model/types";
import { getActiveLevel } from "./difficultySystem";

export type RandomSource = () => number;

export function buildObstacleWeights(obstacles: ObstacleConfig[]): WeightedObstacle[] {
  let cumulativeWeight = 0;

  return obstacles.map((config) => {
    cumulativeWeight += config.spawnWeight;
    return {
      config,
      cumulativeWeight
    };
  });
}

export function chooseObstacle(config: GameConfig, random: RandomSource): ObstacleConfig {
  const weighted = buildObstacleWeights(config.obstacles);
  const total = weighted[weighted.length - 1]?.cumulativeWeight ?? 0;
  const roll = random() * total;

  return weighted.find((entry) => roll <= entry.cumulativeWeight)?.config ?? config.obstacles[0];
}

export function getNextSpawnGap(config: GameConfig, random: RandomSource): number {
  const level = getActiveLevel(config);
  const range = config.spawn.maxGap - config.spawn.minGap;
  return (config.spawn.minGap + random() * range) * level.spawnGapScale;
}

export function updateObstacleSpawning(model: GameModel, random: RandomSource): void {
  if (model.state.distance < model.state.nextSpawnAt) {
    return;
  }

  const obstacle = chooseObstacle(model.config, random);
  model.addObstacle(obstacle.id);
  model.state.nextSpawnAt = model.state.distance + getNextSpawnGap(model.config, random);
}

export function updateObstacleMovement(model: GameModel, deltaSeconds: number): void {
  const travel = model.state.speed * deltaSeconds;

  for (const obstacle of model.state.obstacles) {
    obstacle.x -= travel;
  }

  model.state.obstacles = model.state.obstacles.filter(
    (obstacle) => obstacle.x > model.config.spawn.despawnX
  );
}

