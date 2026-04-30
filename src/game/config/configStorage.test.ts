import { describe, expect, it } from "vitest";
import { defaultGameConfig } from "./defaultConfig";
import { cloneConfig, exportConfigString, importConfigString, mergeConfig } from "./configStorage";

describe("config storage helpers", () => {
  it("deep-merges imported partial config with defaults", () => {
    const imported = importConfigString(
      JSON.stringify({
        version: 1,
        player: {
          jumpVelocity: 10
        },
        rendering: {
          presetId: "wire-debug"
        }
      })
    );

    expect(imported.player.jumpVelocity).toBe(10);
    expect(imported.player.height).toBe(defaultGameConfig.player.height);
    expect(imported.rendering.presetId).toBe("wire-debug");
    expect(imported.obstacles).toHaveLength(defaultGameConfig.obstacles.length);
  });

  it("rejects invalid merged config", () => {
    expect(() =>
      mergeConfig(defaultGameConfig, {
        world: {
          startSpeed: 20,
          maxSpeed: 5
        }
      })
    ).toThrow();
  });

  it("exports parseable JSON", () => {
    const exported = exportConfigString(defaultGameConfig);
    expect(importConfigString(exported)).toEqual(defaultGameConfig);
  });

  it("clones without sharing references", () => {
    const clone = cloneConfig(defaultGameConfig);
    clone.player.color = "#ffffff";
    expect(defaultGameConfig.player.color).not.toBe("#ffffff");
  });
});

