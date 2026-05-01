import type { GameConfig } from "../config/schema";
import { GameModel } from "../model/GameModel";
import type { RuntimeSnapshot } from "../model/types";
import { hasCollision } from "../systems/collisionSystem";
import { updatePlayerPhysics } from "../systems/playerSystem";
import { updateObstacleMovement, updateObstacleSpawning } from "../systems/spawnSystem";
import { updateScoreAndSpeed } from "../systems/scoringSystem";
import type { QualityPreset, ShaderSettings } from "../view/shaderSettings";
import { ThreeGameView } from "../view/ThreeGameView";
import { InputController } from "./InputController";

interface GameControllerOptions {
  container: HTMLElement;
  config: GameConfig;
  shaderSettings: ShaderSettings;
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
  private renderErrorLogged = false;
  private shaderSettings: ShaderSettings;
  private smoothedFrameMs = 16.67;
  private lastPerfEventAt = 0;
  private lastAutoQualityAt = 0;
  private highFrameSince: number | null = null;

  constructor(options: GameControllerOptions) {
    this.model = new GameModel(options.config);
    this.view = new ThreeGameView(options.container, options.config, options.shaderSettings);
    this.shaderSettings = options.shaderSettings;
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

  setShaderSettings(shaderSettings: ShaderSettings): void {
    this.shaderSettings = shaderSettings;
    this.view.setShaderSettings(shaderSettings);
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
    const rawFrameMs = Math.max(time - this.lastFrameTime, 0.0001);
    this.lastFrameTime = time;
    this.smoothedFrameMs = this.smoothedFrameMs * 0.9 + rawFrameMs * 0.1;

    if (this.model.state.status === "running") {
      this.update(deltaSeconds);
    }

    try {
      this.view.render(this.model.state);
      this.renderErrorLogged = false;
    } catch (error) {
      if (!this.renderErrorLogged) {
        this.renderErrorLogged = true;
        console.error("Render failed, simulation continues:", error);
      }
    }

    this.emitPerformance(time);
    this.checkAutoQuality(time);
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

  private emitPerformance(time: number): void {
    if (time - this.lastPerfEventAt < 260) {
      return;
    }

    this.lastPerfEventAt = time;
    const fps = 1000 / Math.max(this.smoothedFrameMs, 1);
    window.dispatchEvent(
      new CustomEvent("runner:perf", {
        detail: {
          fps,
          frameMs: this.smoothedFrameMs
        }
      })
    );
  }

  private checkAutoQuality(time: number): void {
    if (time - this.lastAutoQualityAt < 2800) {
      return;
    }

    const frameBudgetMs = 27;
    if (this.smoothedFrameMs > frameBudgetMs) {
      if (this.highFrameSince === null) {
        this.highFrameSince = time;
      }
    } else {
      this.highFrameSince = null;
      return;
    }

    if (this.highFrameSince === null || time - this.highFrameSince < 1700) {
      return;
    }

    const downgraded = this.nextLowerPreset(this.shaderSettings.qualityPreset);
    if (!downgraded) {
      return;
    }

    this.lastAutoQualityAt = time;
    this.highFrameSince = null;
    window.dispatchEvent(
      new CustomEvent("runner:auto-quality", {
        detail: {
          preset: downgraded
        }
      })
    );
  }

  private nextLowerPreset(current: QualityPreset): QualityPreset | null {
    if (current === "quality") {
      return "balanced";
    }
    if (current === "balanced") {
      return "performance";
    }
    return null;
  }
}
