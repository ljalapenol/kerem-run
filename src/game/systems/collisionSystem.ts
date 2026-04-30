import type { GameConfig, ObstacleConfig } from "../config/schema";
import type { Bounds, ObstacleState, PlayerState } from "../model/types";

export function getPlayerBounds(player: PlayerState, config: GameConfig): Bounds {
  const height = player.colliderHeight;

  return {
    minX: player.x - config.player.width * 0.5,
    maxX: player.x + config.player.width * 0.5,
    minY: player.y,
    maxY: player.y + height,
    minZ: -config.player.depth * 0.5,
    maxZ: config.player.depth * 0.5
  };
}

export function getObstacleBounds(obstacle: ObstacleState, obstacleConfig: ObstacleConfig): Bounds {
  return {
    minX: obstacle.x - obstacleConfig.width * 0.5,
    maxX: obstacle.x + obstacleConfig.width * 0.5,
    minY: obstacleConfig.y,
    maxY: obstacleConfig.y + obstacleConfig.height,
    minZ: -obstacleConfig.depth * 0.5,
    maxZ: obstacleConfig.depth * 0.5
  };
}

export function intersects(a: Bounds, b: Bounds): boolean {
  return (
    a.minX <= b.maxX &&
    a.maxX >= b.minX &&
    a.minY <= b.maxY &&
    a.maxY >= b.minY &&
    a.minZ <= b.maxZ &&
    a.maxZ >= b.minZ
  );
}

export function hasCollision(
  player: PlayerState,
  obstacles: ObstacleState[],
  config: GameConfig
): boolean {
  const playerBounds = getPlayerBounds(player, config);

  return obstacles.some((obstacle) => {
    const obstacleConfig = config.obstacles.find((candidate) => candidate.id === obstacle.typeId);
    if (!obstacleConfig) {
      return false;
    }

    return intersects(playerBounds, getObstacleBounds(obstacle, obstacleConfig));
  });
}

