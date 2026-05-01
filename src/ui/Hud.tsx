import { Pause, Play, RotateCcw } from "lucide-react";
import { useGameStore } from "./useGameStore";

function dispatchRunnerEvent(name: string): void {
  window.dispatchEvent(new CustomEvent(name));
}

export function Hud() {
  const runtime = useGameStore((store) => store.runtime);
  const highScore = useGameStore((store) => store.highScore);
  const performance = useGameStore((store) => store.performance);
  const qualityPreset = useGameStore((store) => store.shaderSettings.qualityPreset);
  const isPaused = runtime.status === "paused";

  return (
    <aside className="hud-panel" aria-label="Run status">
      <div className="hud-stat">
        <span>Score</span>
        <strong>{runtime.score.toString().padStart(5, "0")}</strong>
      </div>
      <div className="hud-stat">
        <span>Best</span>
        <strong>{highScore.toString().padStart(5, "0")}</strong>
      </div>
      <div className="hud-stat compact">
        <span>Speed</span>
        <strong>{runtime.speed.toFixed(1)}</strong>
      </div>
      <div className="hud-stat compact">
        <span>FPS</span>
        <strong>{performance.fps > 0 ? performance.fps.toFixed(0) : "--"}</strong>
      </div>
      <div className="hud-stat compact">
        <span>Quality</span>
        <strong>{qualityPreset}</strong>
      </div>
      <div className={`status-pill ${runtime.status}`}>{runtime.status}</div>
      <div className="hud-actions">
        <button
          className="icon-button"
          type="button"
          title={isPaused ? "Resume" : "Pause"}
          onClick={() => dispatchRunnerEvent("runner:toggle-pause")}
        >
          {isPaused ? <Play size={18} /> : <Pause size={18} />}
        </button>
        <button
          className="icon-button"
          type="button"
          title="Reset"
          onClick={() => dispatchRunnerEvent("runner:reset")}
        >
          <RotateCcw size={18} />
        </button>
      </div>
    </aside>
  );
}
