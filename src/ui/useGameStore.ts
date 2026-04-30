import { create } from "zustand";
import { defaultGameConfig } from "../game/config/defaultConfig";
import {
  clearStoredConfig,
  cloneConfig,
  exportConfigString,
  importConfigString,
  loadStoredConfig,
  saveConfig
} from "../game/config/configStorage";
import { type GameConfig, parseGameConfig } from "../game/config/schema";
import type { RuntimeSnapshot } from "../game/model/types";

interface ImportResult {
  ok: boolean;
  message: string;
}

interface GameStore {
  config: GameConfig;
  runtime: RuntimeSnapshot;
  highScore: number;
  lastConfigMessage: string;
  setRuntime: (snapshot: RuntimeSnapshot) => void;
  setConfig: (config: GameConfig) => void;
  updateConfig: (recipe: (draft: GameConfig) => void) => void;
  resetConfig: () => void;
  exportConfig: () => string;
  importConfig: (json: string) => ImportResult;
}

const initialRuntime: RuntimeSnapshot = {
  status: "ready",
  score: 0,
  distance: 0,
  speed: defaultGameConfig.world.startSpeed,
  obstacleCount: 0
};

export const useGameStore = create<GameStore>((set, get) => ({
  config: loadStoredConfig(),
  runtime: initialRuntime,
  highScore: Number(window.localStorage.getItem("kerem-run.high-score") ?? 0),
  lastConfigMessage: "",
  setRuntime: (snapshot) => {
    const nextHighScore = Math.max(get().highScore, snapshot.score);
    window.localStorage.setItem("kerem-run.high-score", String(nextHighScore));
    set({
      runtime: snapshot,
      highScore: nextHighScore
    });
  },
  setConfig: (config) => {
    const parsed = parseGameConfig(config);
    saveConfig(parsed);
    set({
      config: parsed,
      lastConfigMessage: "Saved"
    });
  },
  updateConfig: (recipe) => {
    const draft = cloneConfig(get().config);
    recipe(draft);
    get().setConfig(draft);
  },
  resetConfig: () => {
    clearStoredConfig();
    set({
      config: cloneConfig(defaultGameConfig),
      lastConfigMessage: "Reset"
    });
  },
  exportConfig: () => exportConfigString(get().config),
  importConfig: (json) => {
    try {
      const config = importConfigString(json);
      get().setConfig(config);
      const result = { ok: true, message: "Imported" };
      set({ lastConfigMessage: result.message });
      return result;
    } catch (error) {
      const result = {
        ok: false,
        message: error instanceof Error ? error.message : "Invalid config"
      };
      set({ lastConfigMessage: result.message });
      return result;
    }
  }
}));

