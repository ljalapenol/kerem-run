import type { GameConfig } from "./schema";

export const defaultGameConfig: GameConfig = {
  version: 1,
  player: {
    width: 0.74,
    height: 1.42,
    duckHeight: 0.78,
    depth: 0.58,
    groundY: 0,
    jumpVelocity: 7.6,
    gravity: 22,
    color: "#7be0c3",
    assetId: "player.placeholder"
  },
  world: {
    startSpeed: 6.4,
    maxSpeed: 17,
    acceleration: 0.028,
    scoreMultiplier: 9,
    groundLength: 56,
    backgroundColor: "#171918",
    fogEnabled: true
  },
  spawn: {
    spawnX: 18,
    despawnX: -7,
    initialGap: 9,
    minGap: 5.4,
    maxGap: 10.5
  },
  camera: {
    position: [-7, 4.4, 7.2],
    target: [2.4, 1.05, 0],
    fov: 44
  },
  lighting: {
    hemisphereIntensity: 1.1,
    keyIntensity: 2.5,
    keyPosition: [-4, 7, 5]
  },
  rendering: {
    presetId: "pbr-clean",
    shadows: true,
    pixelRatio: 1.4,
    showColliders: false
  },
  levels: {
    activeLevelId: "desert-day",
    presets: [
      {
        id: "desert-day",
        label: "Desert Day",
        speedScale: 1,
        spawnGapScale: 1,
        backgroundColor: "#171918"
      },
      {
        id: "neon-night",
        label: "Neon Night",
        speedScale: 1.08,
        spawnGapScale: 0.92,
        backgroundColor: "#101516"
      },
      {
        id: "studio-graybox",
        label: "Studio Graybox",
        speedScale: 0.9,
        spawnGapScale: 1.18,
        backgroundColor: "#20211f"
      }
    ]
  },
  obstacles: [
    {
      id: "small-cactus",
      label: "Small Cactus",
      kind: "ground",
      width: 0.72,
      height: 1.1,
      depth: 0.62,
      y: 0,
      color: "#f2b66d",
      spawnWeight: 3,
      assetId: "obstacle.cactus.small"
    },
    {
      id: "tall-cactus",
      label: "Tall Cactus",
      kind: "ground",
      width: 0.86,
      height: 1.65,
      depth: 0.68,
      y: 0,
      color: "#e86f5d",
      spawnWeight: 1.7,
      assetId: "obstacle.cactus.tall"
    },
    {
      id: "low-rock",
      label: "Low Rock",
      kind: "ground",
      width: 1.22,
      height: 0.58,
      depth: 0.92,
      y: 0,
      color: "#a7b7a5",
      spawnWeight: 2.2,
      assetId: "obstacle.rock.low"
    },
    {
      id: "glider",
      label: "Glider",
      kind: "air",
      width: 1.2,
      height: 0.54,
      depth: 0.72,
      y: 1.18,
      color: "#81b9ff",
      spawnWeight: 1.2,
      assetId: "obstacle.glider"
    }
  ]
};

