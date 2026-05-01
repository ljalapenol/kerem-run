export type ShaderStyle = "classic" | "neon-rim" | "scanline" | "heat";
export type ShaderTab = "scene" | "player" | "obstacles";
export type QualityPreset = "performance" | "balanced" | "quality";
export type ToneMappingMode =
  | "none"
  | "linear"
  | "reinhard"
  | "cineon"
  | "aces"
  | "agx"
  | "neutral";

export interface ShaderProfileSettings {
  style: ShaderStyle;
  baseColor: string;
  glowIntensity: number;
  pulseSpeed: number;
  rimPower: number;
  glowMix: number;
  scanlineDensity: number;
  heatFalloff: number;
}

export interface PostFxSettings {
  bloomStrength: number;
  toneMapping: ToneMappingMode;
  toneMappingExposure: number;
  chromaticAberration: number;
  ambientOcclusion: number;
  vignette: number;
}

export interface WorldLightingSettings {
  hemisphereIntensity: number;
  keyIntensity: number;
  keyX: number;
  keyY: number;
  keyZ: number;
}

export interface ShaderSettings {
  qualityPreset: QualityPreset;
  scene: ShaderProfileSettings;
  player: ShaderProfileSettings;
  obstacles: ShaderProfileSettings;
  post: PostFxSettings;
  lighting: WorldLightingSettings;
}

const defaultSceneProfile: ShaderProfileSettings = {
  style: "classic",
  baseColor: "#7be0c3",
  glowIntensity: 0.55,
  pulseSpeed: 1.4,
  rimPower: 2.2,
  glowMix: 0.32,
  scanlineDensity: 10,
  heatFalloff: 1
};

const defaultPlayerProfile: ShaderProfileSettings = {
  style: "neon-rim",
  baseColor: "#7be0c3",
  glowIntensity: 2.2,
  pulseSpeed: 2.4,
  rimPower: 2.3,
  glowMix: 1,
  scanlineDensity: 14,
  heatFalloff: 1.3
};

const defaultObstacleProfile: ShaderProfileSettings = {
  style: "scanline",
  baseColor: "#9ed7ff",
  glowIntensity: 1.5,
  pulseSpeed: 2.1,
  rimPower: 2.1,
  glowMix: 0.75,
  scanlineDensity: 16,
  heatFalloff: 1.15
};

export const defaultShaderSettings: ShaderSettings = {
  qualityPreset: "balanced",
  scene: defaultSceneProfile,
  player: defaultPlayerProfile,
  obstacles: defaultObstacleProfile,
  post: {
    bloomStrength: 1.35,
    toneMapping: "aces",
    toneMappingExposure: 1.25,
    chromaticAberration: 0.12,
    ambientOcclusion: 0.42,
    vignette: 0.24
  },
  lighting: {
    hemisphereIntensity: 1,
    keyIntensity: 1,
    keyX: -4,
    keyY: 7,
    keyZ: 5
  }
};
