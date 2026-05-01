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
import {
  defaultShaderSettings,
  type PostFxSettings,
  type QualityPreset,
  type ShaderProfileSettings,
  type ShaderSettings
} from "../game/view/shaderSettings";

interface ImportResult {
  ok: boolean;
  message: string;
}

interface PerformanceStats {
  fps: number;
  frameMs: number;
}

interface GameStore {
  config: GameConfig;
  runtime: RuntimeSnapshot;
  highScore: number;
  lastConfigMessage: string;
  shaderSettings: ShaderSettings;
  performance: PerformanceStats;
  setRuntime: (snapshot: RuntimeSnapshot) => void;
  setPerformance: (stats: PerformanceStats) => void;
  setConfig: (config: GameConfig) => void;
  updateConfig: (recipe: (draft: GameConfig) => void) => void;
  setShaderSettings: (settings: ShaderSettings) => void;
  updateShaderSettings: (recipe: (draft: ShaderSettings) => void) => void;
  updateShaderProfile: (
    tab: "scene" | "player" | "obstacles",
    recipe: (draft: ShaderProfileSettings) => void
  ) => void;
  updateShaderPost: (recipe: (draft: PostFxSettings) => void) => void;
  updateShaderLighting: (
    recipe: (draft: ShaderSettings["lighting"]) => void
  ) => void;
  setQualityPreset: (preset: QualityPreset) => void;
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
  shaderSettings: structuredClone(defaultShaderSettings),
  performance: {
    fps: 0,
    frameMs: 0
  },
  setRuntime: (snapshot) => {
    const nextHighScore = Math.max(get().highScore, snapshot.score);
    window.localStorage.setItem("kerem-run.high-score", String(nextHighScore));
    set({
      runtime: snapshot,
      highScore: nextHighScore
    });
  },
  setPerformance: (stats) => {
    set({ performance: stats });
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
  setShaderSettings: (settings) => {
    set({
      shaderSettings: structuredClone(settings)
    });
  },
  updateShaderSettings: (recipe) => {
    const draft = structuredClone(get().shaderSettings);
    recipe(draft);
    get().setShaderSettings(draft);
  },
  updateShaderProfile: (tab, recipe) => {
    set((state) => {
      const profile = { ...state.shaderSettings[tab] };
      recipe(profile);
      return {
        shaderSettings: {
          ...state.shaderSettings,
          [tab]: profile
        }
      };
    });
  },
  updateShaderPost: (recipe) => {
    set((state) => {
      const post = { ...state.shaderSettings.post };
      recipe(post);
      return {
        shaderSettings: {
          ...state.shaderSettings,
          post
        }
      };
    });
  },
  updateShaderLighting: (recipe) => {
    set((state) => {
      const lighting = { ...state.shaderSettings.lighting };
      recipe(lighting);
      return {
        shaderSettings: {
          ...state.shaderSettings,
          lighting
        }
      };
    });
  },
  setQualityPreset: (preset) => {
    set((state) => ({
      shaderSettings: {
        ...state.shaderSettings,
        qualityPreset: preset
      }
    }));
  },
  resetConfig: () => {
    clearStoredConfig();
    set({
      config: cloneConfig(defaultGameConfig),
      shaderSettings: structuredClone(defaultShaderSettings),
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
