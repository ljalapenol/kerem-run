import type { GameModel } from "../model/GameModel";
import { computeRunSpeed } from "./difficultySystem";

export function updateScoreAndSpeed(model: GameModel, deltaSeconds: number): void {
  model.state.speed = computeRunSpeed(model.config, model.state.distance);
  model.state.distance += model.state.speed * deltaSeconds;
  model.state.score = Math.floor(model.state.distance * model.config.world.scoreMultiplier);
}

