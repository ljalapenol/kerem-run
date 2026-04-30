import { useEffect, useRef } from "react";
import { GameController } from "../game/controller/GameController";
import { useGameStore } from "./useGameStore";

export function GameCanvas() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<GameController | null>(null);
  const config = useGameStore((store) => store.config);
  const setRuntime = useGameStore((store) => store.setRuntime);

  useEffect(() => {
    if (!hostRef.current) {
      return;
    }

    const controller = new GameController({
      container: hostRef.current,
      config,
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

  return <section ref={hostRef} className="game-host" aria-label="Game viewport" />;
}

