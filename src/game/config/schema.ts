import { z } from "zod";

const hexColorSchema = z
  .string()
  .regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, "Expected a hex color like #78dcca");

const positiveNumber = z.number().finite().positive();
const nonNegativeNumber = z.number().finite().min(0);
const vec3Schema = z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]);

export const renderPresetIdSchema = z.enum(["pbr-clean", "toon-pop", "wire-debug"]);
export type RenderPresetId = z.infer<typeof renderPresetIdSchema>;

export const obstacleSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  kind: z.enum(["ground", "air"]),
  width: positiveNumber,
  height: positiveNumber,
  depth: positiveNumber,
  y: nonNegativeNumber,
  color: hexColorSchema,
  spawnWeight: positiveNumber,
  assetId: z.string().min(1).optional()
});

export const levelPresetSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  speedScale: positiveNumber,
  spawnGapScale: positiveNumber,
  backgroundColor: hexColorSchema.optional()
});

export const gameConfigSchema = z
  .object({
    version: z.literal(1),
    player: z.object({
      width: positiveNumber,
      height: positiveNumber,
      duckHeight: positiveNumber,
      depth: positiveNumber,
      groundY: nonNegativeNumber,
      jumpVelocity: positiveNumber,
      gravity: positiveNumber,
      color: hexColorSchema,
      assetId: z.string().min(1).optional()
    }),
    world: z.object({
      startSpeed: positiveNumber,
      maxSpeed: positiveNumber,
      acceleration: nonNegativeNumber,
      scoreMultiplier: positiveNumber,
      groundLength: positiveNumber,
      backgroundColor: hexColorSchema,
      fogEnabled: z.boolean()
    }),
    spawn: z.object({
      spawnX: z.number().finite().positive(),
      despawnX: z.number().finite().negative(),
      initialGap: positiveNumber,
      minGap: positiveNumber,
      maxGap: positiveNumber
    }),
    camera: z.object({
      position: vec3Schema,
      target: vec3Schema,
      fov: z.number().finite().min(20).max(90)
    }),
    lighting: z.object({
      hemisphereIntensity: nonNegativeNumber,
      keyIntensity: nonNegativeNumber,
      keyPosition: vec3Schema
    }),
    rendering: z.object({
      presetId: renderPresetIdSchema,
      shadows: z.boolean(),
      pixelRatio: z.number().finite().min(0.5).max(2),
      showColliders: z.boolean()
    }),
    levels: z.object({
      activeLevelId: z.string().min(1),
      presets: z.array(levelPresetSchema).min(1)
    }),
    obstacles: z.array(obstacleSchema).min(1)
  })
  .superRefine((config, ctx) => {
    if (config.world.startSpeed > config.world.maxSpeed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "startSpeed must be lower than or equal to maxSpeed",
        path: ["world", "startSpeed"]
      });
    }

    if (config.spawn.minGap > config.spawn.maxGap) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "minGap must be lower than or equal to maxGap",
        path: ["spawn", "minGap"]
      });
    }

    if (!config.levels.presets.some((level) => level.id === config.levels.activeLevelId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "activeLevelId must match one of the configured level presets",
        path: ["levels", "activeLevelId"]
      });
    }
  });

export type GameConfig = z.infer<typeof gameConfigSchema>;
export type ObstacleConfig = z.infer<typeof obstacleSchema>;
export type LevelPreset = z.infer<typeof levelPresetSchema>;

export function parseGameConfig(input: unknown): GameConfig {
  return gameConfigSchema.parse(input);
}

