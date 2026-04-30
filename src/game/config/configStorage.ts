import { defaultGameConfig } from "./defaultConfig";
import { type GameConfig, parseGameConfig } from "./schema";

const STORAGE_KEY = "kerem-run.config.v1";

type JsonObject = Record<string, unknown>;

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function cloneConfig(config: GameConfig = defaultGameConfig): GameConfig {
  return parseGameConfig(JSON.parse(JSON.stringify(config)));
}

export function mergeConfig(base: GameConfig, patch: unknown): GameConfig {
  return parseGameConfig(deepMerge(base, patch));
}

function deepMerge(base: unknown, patch: unknown): unknown {
  if (Array.isArray(base)) {
    return Array.isArray(patch) ? patch : base;
  }

  if (isPlainObject(base) && isPlainObject(patch)) {
    const output: JsonObject = { ...base };

    for (const [key, value] of Object.entries(patch)) {
      output[key] = key in base ? deepMerge(base[key], value) : value;
    }

    return output;
  }

  return patch === undefined ? base : patch;
}

export function loadStoredConfig(): GameConfig {
  if (typeof window === "undefined") {
    return cloneConfig();
  }

  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return cloneConfig();
  }

  try {
    return importConfigString(stored);
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return cloneConfig();
  }
}

export function saveConfig(config: GameConfig): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parseGameConfig(config)));
}

export function clearStoredConfig(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(STORAGE_KEY);
}

export function exportConfigString(config: GameConfig): string {
  return JSON.stringify(parseGameConfig(config), null, 2);
}

export function importConfigString(json: string): GameConfig {
  const parsed = JSON.parse(json);
  return mergeConfig(defaultGameConfig, parsed);
}

