import type { GameConfig } from "../config/schema";
import { computeRunSpeed } from "../systems/difficultySystem";
import { createPlayerState, setPlayerDucking, tryJumpPlayer } from "../systems/playerSystem";
import type { GameRuntimeState, ObstacleState, RuntimeSnapshot } from "./types";

export class GameModel {
  private obstacleCounter = 0;

  public config: GameConfig;
  public state: GameRuntimeState;

  constructor(config: GameConfig) {
    this.config = config;
    this.state = this.createInitialState();
  }

  setConfig(config: GameConfig): void {
    this.config = config;
    this.state.player.colliderHeight = this.state.player.isDucking
      ? config.player.duckHeight
      : config.player.height;
    this.state.obstacles = this.state.obstacles.filter((obstacle) =>
      config.obstacles.some((candidate) => candidate.id === obstacle.typeId)
    );
    this.state.speed = computeRunSpeed(config, this.state.distance);
  }

  reset(): void {
    this.obstacleCounter = 0;
    this.state = this.createInitialState();
  }

  start(): void {
    if (this.state.status === "gameOver") {
      this.reset();
    }

    if (this.state.status === "ready" || this.state.status === "paused") {
      this.state.status = "running";
    }
  }

  togglePause(): void {
    if (this.state.status === "running") {
      this.state.status = "paused";
      return;
    }

    if (this.state.status === "paused") {
      this.state.status = "running";
    }
  }

  jump(): boolean {
    this.start();
    return tryJumpPlayer(this.state.player, this.config.player);
  }

  setDucking(isDucking: boolean): void {
    setPlayerDucking(this.state.player, isDucking, this.config.player);
  }

  addObstacle(typeId: string): ObstacleState {
    const obstacle: ObstacleState = {
      instanceId: ++this.obstacleCounter,
      typeId,
      x: this.config.spawn.spawnX
    };

    this.state.obstacles.push(obstacle);
    return obstacle;
  }

  gameOver(): void {
    this.state.status = "gameOver";
    this.state.lastCollisionAt = this.state.distance;
  }

  toSnapshot(): RuntimeSnapshot {
    return {
      status: this.state.status,
      score: this.state.score,
      distance: this.state.distance,
      speed: this.state.speed,
      obstacleCount: this.state.obstacles.length
    };
  }

  private createInitialState(): GameRuntimeState {
    return {
      status: "ready",
      score: 0,
      distance: 0,
      speed: computeRunSpeed(this.config, 0),
      player: createPlayerState(this.config.player),
      obstacles: [],
      nextSpawnAt: this.config.spawn.initialGap,
      lastCollisionAt: null
    };
  }
}

