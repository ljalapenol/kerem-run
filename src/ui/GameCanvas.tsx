import { useEffect, useRef } from "react";
import { GameController } from "../game/controller/GameController";
import { useGameStore } from "./useGameStore";
import type { QualityPreset } from "../game/view/shaderSettings";

export function GameCanvas() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<GameController | null>(null);
  const config = useGameStore((store) => store.config);
  const shaderSettings = useGameStore((store) => store.shaderSettings);
  const setRuntime = useGameStore((store) => store.setRuntime);
  const setPerformance = useGameStore((store) => store.setPerformance);
  const setQualityPreset = useGameStore((store) => store.setQualityPreset);

  useEffect(() => {
    if (!hostRef.current) {
      return;
    }

    const controller = new GameController({
      container: hostRef.current,
      config,
      shaderSettings,
      onSnapshot: setRuntime
    });

    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setConfig(config);
  }, [config]);

  useEffect(() => {
    controllerRef.current?.setShaderSettings(shaderSettings);
  }, [shaderSettings]);

  useEffect(() => {
    const onPerf = (event: Event) => {
      const detail = (event as CustomEvent<{ fps: number; frameMs: number }>).detail;
      if (!detail) {
        return;
      }
      setPerformance({
        fps: detail.fps,
        frameMs: detail.frameMs
      });
    };

    const onAutoQuality = (event: Event) => {
      const detail = (event as CustomEvent<{ preset: QualityPreset }>).detail;
      if (!detail) {
        return;
      }
      setQualityPreset(detail.preset);
    };

    window.addEventListener("runner:perf", onPerf);
    window.addEventListener("runner:auto-quality", onAutoQuality);

    return () => {
      window.removeEventListener("runner:perf", onPerf);
      window.removeEventListener("runner:auto-quality", onAutoQuality);
    };
  }, [setPerformance, setQualityPreset]);

  return <section ref={hostRef} className="game-host" aria-label="Game viewport" />;
}
