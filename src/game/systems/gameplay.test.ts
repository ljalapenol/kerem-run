import { describe, expect, it } from "vitest";
import { defaultGameConfig } from "../config/defaultConfig";
import { cloneConfig } from "../config/configStorage";
import { GameModel } from "../model/GameModel";
import { hasCollision } from "./collisionSystem";
import { computeRunSpeed } from "./difficultySystem";
import { setPlayerDucking, tryJumpPlayer, updatePlayerPhysics } from "./playerSystem";
import { updateScoreAndSpeed } from "./scoringSystem";
import { updateObstacleMovement, updateObstacleSpawning } from "./spawnSystem";

describe("gameplay systems", () => {
  it("jumps from grounded state and lands again", () => {
    const config = cloneConfig(defaultGameConfig);
    const model = new GameModel(config);

    expect(tryJumpPlayer(model.state.player, config.player)).toBe(true);
    expect(model.state.player.isGrounded).toBe(false);
    expect(model.state.player.velocityY).toBe(config.player.jumpVelocity);

    for (let index = 0; index < 90; index += 1) {
      updatePlayerPhysics(model.state.player, config.player, 1 / 60);
    }

    expect(model.state.player.y).toBe(config.player.groundY);
    expect(model.state.player.isGrounded).toBe(true);
  });

  it("shrinks and restores the player collider while ducking", () => {
    const config = cloneConfig(defaultGameConfig);
    const model = new GameModel(config);

    setPlayerDucking(model.state.player, true, config.player);
    expect(model.state.player.isDucking).toBe(true);
    expect(model.state.player.colliderHeight).toBe(config.player.duckHeight);

    setPlayerDucking(model.state.player, false, config.player);
    expect(model.state.player.isDucking).toBe(false);
    expect(model.state.player.colliderHeight).toBe(config.player.height);
  });

  it("spawns and moves obstacles from config", () => {
    const config = cloneConfig(defaultGameConfig);
    const model = new GameModel(config);
    model.state.distance = config.spawn.initialGap;

    updateObstacleSpawning(model, () => 0);
    expect(model.state.obstacles).toHaveLength(1);
    expect(model.state.obstacles[0].typeId).toBe(config.obstacles[0].id);

    updateObstacleMovement(model, 1);
    expect(model.state.obstacles[0].x).toBeLessThan(config.spawn.spawnX);
  });

  it("detects collision against configured bounds", () => {
    const config = cloneConfig(defaultGameConfig);
    const model = new GameModel(config);
    model.addObstacle(config.obstacles[0].id);
    model.state.obstacles[0].x = 0;

    expect(hasCollision(model.state.player, model.state.obstacles, config)).toBe(true);
  });

  it("scales score and speed with distance", () => {
    const config = cloneConfig(defaultGameConfig);
    const model = new GameModel(config);
    model.state.distance = 100;

    const speed = computeRunSpeed(config, model.state.distance);
    updateScoreAndSpeed(model, 1);

    expect(speed).toBeGreaterThan(config.world.startSpeed);
    expect(model.state.score).toBe(Math.floor(model.state.distance * config.world.scoreMultiplier));
  });
});

