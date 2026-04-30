import type { GameConfig } from "../config/schema";
import { GameModel } from "../model/GameModel";
import type { RuntimeSnapshot } from "../model/types";
import { hasCollision } from "../systems/collisionSystem";
import { updatePlayerPhysics } from "../systems/playerSystem";
import { updateObstacleMovement, updateObstacleSpawning } from "../systems/spawnSystem";
import { updateScoreAndSpeed } from "../systems/scoringSystem";
import { ThreeGameView } from "../view/ThreeGameView";
import { InputController } from "./InputController";

interface GameControllerOptions {
  container: HTMLElement;
  config: GameConfig;
  onSnapshot: (snapshot: RuntimeSnapshot) => void;
  random?: () => number;
}

export class GameController {
  private readonly model: GameModel;
  private readonly view: ThreeGameView;
  private readonly input: InputController;
  private readonly onSnapshot: (snapshot: RuntimeSnapshot) => void;
  private readonly random: () => number;
  private animationFrame = 0;
  private lastFrameTime = performance.now();

  constructor(options: GameControllerOptions) {
    this.model = new GameModel(options.config);
    this.view = new ThreeGameView(options.container, options.config);
    this.onSnapshot = options.onSnapshot;
    this.random = options.random ?? Math.random;
    this.input = new InputController({
      target: this.view.domElement,
      onJump: () => this.handleJump(),
      onDuckStart: () => this.model.setDucking(true),
      onDuckEnd: () => this.model.setDucking(false),
      onTogglePause: () => this.model.togglePause(),
      onReset: () => this.reset()
    });

    this.emitSnapshot();
    this.animationFrame = requestAnimationFrame(this.tick);
  }

  setConfig(config: GameConfig): void {
    this.model.setConfig(config);
    this.view.setConfig(config);
    this.emitSnapshot();
  }

  reset(): void {
    this.model.reset();
    this.view.render(this.model.state);
    this.emitSnapshot();
  }

  dispose(): void {
    cancelAnimationFrame(this.animationFrame);
    this.input.dispose();
    this.view.dispose();
  }

  private readonly tick = (time: number): void => {
    const deltaSeconds = Math.min((time - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = time;

    if (this.model.state.status === "running") {
      this.update(deltaSeconds);
    }

    this.view.render(this.model.state);
    this.emitSnapshot();
    this.animationFrame = requestAnimationFrame(this.tick);
  };

  private update(deltaSeconds: number): void {
    updateScoreAndSpeed(this.model, deltaSeconds);
    updatePlayerPhysics(this.model.state.player, this.model.config.player, deltaSeconds);
    updateObstacleSpawning(this.model, this.random);
    updateObstacleMovement(this.model, deltaSeconds);

    if (hasCollision(this.model.state.player, this.model.state.obstacles, this.model.config)) {
      this.model.gameOver();
    }
  }

  private handleJump(): void {
    this.model.jump();
  }

  private emitSnapshot(): void {
    this.onSnapshot(this.model.toSnapshot());
  }
}

