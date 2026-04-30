import type { GameConfig } from "../config/schema";
import type { PlayerState } from "../model/types";

type PlayerConfig = GameConfig["player"];

export function createPlayerState(config: PlayerConfig): PlayerState {
  return {
    x: 0,
    y: config.groundY,
    velocityY: 0,
    isGrounded: true,
    isDucking: false,
    colliderHeight: config.height
  };
}

export function tryJumpPlayer(player: PlayerState, config: PlayerConfig): boolean {
  if (!player.isGrounded) {
    return false;
  }

  player.isDucking = false;
  player.colliderHeight = config.height;
  player.velocityY = config.jumpVelocity;
  player.isGrounded = false;
  return true;
}

export function setPlayerDucking(
  player: PlayerState,
  isDucking: boolean,
  config: PlayerConfig
): void {
  player.isDucking = isDucking && player.isGrounded;
  player.colliderHeight = player.isDucking ? config.duckHeight : config.height;
}

export function updatePlayerPhysics(
  player: PlayerState,
  config: PlayerConfig,
  deltaSeconds: number
): void {
  if (player.isGrounded) {
    player.y = config.groundY;
    player.velocityY = 0;
    return;
  }

  player.velocityY -= config.gravity * deltaSeconds;
  player.y += player.velocityY * deltaSeconds;

  if (player.y <= config.groundY) {
    player.y = config.groundY;
    player.velocityY = 0;
    player.isGrounded = true;
  }
}

