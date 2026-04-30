import type { GameConfig, ObstacleConfig } from "../config/schema";

export type RunStatus = "ready" | "running" | "paused" | "gameOver";

export interface PlayerState {
  x: number;
  y: number;
  velocityY: number;
  isGrounded: boolean;
  isDucking: boolean;
  colliderHeight: number;
}

export interface ObstacleState {
  instanceId: number;
  typeId: string;
  x: number;
}

export interface GameRuntimeState {
  status: RunStatus;
  score: number;
  distance: number;
  speed: number;
  player: PlayerState;
  obstacles: ObstacleState[];
  nextSpawnAt: number;
  lastCollisionAt: number | null;
}

export interface RuntimeSnapshot {
  status: RunStatus;
  score: number;
  distance: number;
  speed: number;
  obstacleCount: number;
}

export interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface WeightedObstacle {
  config: ObstacleConfig;
  cumulativeWeight: number;
}

export interface ConfigAware {
  config: GameConfig;
}

