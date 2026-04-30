import { ArrowDownToLine, ArrowUp } from "lucide-react";

function dispatchRunnerEvent(name: string): void {
  window.dispatchEvent(new CustomEvent(name));
}

export function MobileControls() {
  return (
    <nav className="mobile-controls" aria-label="Touch controls">
      <button
        className="touch-button"
        type="button"
        title="Jump"
        onPointerDown={() => dispatchRunnerEvent("runner:jump")}
      >
        <ArrowUp size={22} />
      </button>
      <button
        className="touch-button"
        type="button"
        title="Duck"
        onPointerDown={() => dispatchRunnerEvent("runner:duck-start")}
        onPointerUp={() => dispatchRunnerEvent("runner:duck-end")}
        onPointerCancel={() => dispatchRunnerEvent("runner:duck-end")}
      >
        <ArrowDownToLine size={22} />
      </button>
    </nav>
  );
}

