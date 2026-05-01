import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import {
  type PostFxSettings,
  type QualityPreset,
  type ShaderProfileSettings,
  type ShaderStyle,
  type ShaderTab,
  type ToneMappingMode
} from "../game/view/shaderSettings";
import { useGameStore } from "./useGameStore";

const shaderStyles: Array<{ value: ShaderStyle; label: string }> = [
  { value: "classic", label: "Classic" },
  { value: "neon-rim", label: "Neon Rim" },
  { value: "scanline", label: "Scanline" },
  { value: "heat", label: "Heat" }
];

const tabOptions: Array<{ value: ShaderTab; label: string }> = [
  { value: "scene", label: "Scene" },
  { value: "player", label: "Player" },
  { value: "obstacles", label: "Obstacles" }
];

const toneMappingOptions: Array<{ value: ToneMappingMode; label: string }> = [
  { value: "none", label: "None" },
  { value: "linear", label: "Linear" },
  { value: "reinhard", label: "Reinhard" },
  { value: "cineon", label: "Cineon" },
  { value: "aces", label: "ACES" },
  { value: "agx", label: "AgX" },
  { value: "neutral", label: "Neutral" }
];

const qualityOptions: Array<{ value: QualityPreset; label: string }> = [
  { value: "performance", label: "Performance" },
  { value: "balanced", label: "Balanced" },
  { value: "quality", label: "Quality" }
];

export function ShaderPanel() {
  const [open, setOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<ShaderTab>("scene");
  const shaderSettings = useGameStore((store) => store.shaderSettings);
  const updateShaderProfile = useGameStore((store) => store.updateShaderProfile);
  const updateShaderPost = useGameStore((store) => store.updateShaderPost);
  const updateShaderLighting = useGameStore((store) => store.updateShaderLighting);
  const setQualityPreset = useGameStore((store) => store.setQualityPreset);
  const rafIdRef = useRef<number | null>(null);
  const pendingRef = useRef<(() => void) | null>(null);

  const activeProfile = shaderSettings[activeTab];
  const showScanlineDensity = useMemo(() => activeProfile.style === "scanline", [activeProfile.style]);
  const showHeatFalloff = useMemo(() => activeProfile.style === "heat", [activeProfile.style]);

  const commitNextFrame = (write: () => void) => {
    pendingRef.current = write;
    if (rafIdRef.current !== null) {
      return;
    }
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      const next = pendingRef.current;
      pendingRef.current = null;
      next?.();
    });
  };

  const setActiveProfile = (recipe: (draft: ShaderProfileSettings) => void) => {
    updateShaderProfile(activeTab, recipe);
  };

  return (
    <aside
      className={`config-panel shader-panel ${open ? "open" : "closed"}`}
      aria-label="Shader editor"
    >
      <button
        className="panel-toggle"
        type="button"
        title={open ? "Close shader editor" : "Open shader editor"}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>

      <div className="panel-inner shader-panel-inner">
        <header className="panel-header">
          <div className="panel-title">
            <Sparkles size={18} />
            <span>Shader</span>
          </div>
        </header>

        <div className="shader-tabs" role="tablist" aria-label="Shader target tabs">
          {tabOptions.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.value}
              className={`shader-tab ${activeTab === tab.value ? "active" : ""}`}
              onClick={() => setActiveTab(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="panel-scroll">
          <SelectControl
            label="Quality"
            value={shaderSettings.qualityPreset}
            options={qualityOptions}
            onChange={(value) => setQualityPreset(value as QualityPreset)}
          />

          <SelectControl
            label="Style"
            value={activeProfile.style}
            options={shaderStyles}
            onChange={(value) =>
              updateShaderProfile(activeTab, (draft) => {
                draft.style = value as ShaderStyle;
              })
            }
          />

          <ColorControl
            label="Base"
            value={activeProfile.baseColor}
            onChange={(value) =>
              updateShaderProfile(activeTab, (draft) => {
                draft.baseColor = value;
              })
            }
          />

          <RangeProfileControl
            label="Glow"
            field="glowIntensity"
            min={0}
            max={8}
            step={0.01}
            profile={activeProfile}
            setActiveProfile={(recipe) => commitNextFrame(() => setActiveProfile(recipe))}
          />
          <RangeProfileControl
            label="Pulse"
            field="pulseSpeed"
            min={0}
            max={6}
            step={0.05}
            profile={activeProfile}
            setActiveProfile={(recipe) => commitNextFrame(() => setActiveProfile(recipe))}
          />
          <RangeProfileControl
            label="Rim"
            field="rimPower"
            min={0.4}
            max={6}
            step={0.05}
            profile={activeProfile}
            setActiveProfile={(recipe) => commitNextFrame(() => setActiveProfile(recipe))}
          />
          <RangeProfileControl
            label="Mix"
            field="glowMix"
            min={0}
            max={1}
            step={0.01}
            profile={activeProfile}
            setActiveProfile={(recipe) => commitNextFrame(() => setActiveProfile(recipe))}
          />

          {showScanlineDensity ? (
            <RangeProfileControl
              label="Lines"
              field="scanlineDensity"
              min={2}
              max={28}
              step={0.5}
              profile={activeProfile}
              setActiveProfile={(recipe) => commitNextFrame(() => setActiveProfile(recipe))}
            />
          ) : null}

          {showHeatFalloff ? (
            <RangeProfileControl
              label="Falloff"
              field="heatFalloff"
              min={0.4}
              max={3}
              step={0.05}
              profile={activeProfile}
              setActiveProfile={(recipe) => commitNextFrame(() => setActiveProfile(recipe))}
            />
          ) : null}

          <div className="panel-divider">Post FX</div>
          <RangeControl
            label="Bloom"
            value={shaderSettings.post.bloomStrength}
            min={0}
            max={5}
            step={0.01}
            onChange={(value) =>
              commitNextFrame(() =>
                updateShaderPost((draft) => {
                  draft.bloomStrength = value;
                })
              )
            }
          />
          <RangeControl
            label="AO"
            value={shaderSettings.post.ambientOcclusion}
            min={0}
            max={2}
            step={0.01}
            onChange={(value) =>
              commitNextFrame(() =>
                updateShaderPost((draft) => {
                  draft.ambientOcclusion = value;
                })
              )
            }
          />
          <SelectControl
            label="Tone"
            value={shaderSettings.post.toneMapping}
            options={toneMappingOptions}
            onChange={(value) =>
              updateShaderPost((draft) => {
                draft.toneMapping = value as ToneMappingMode;
              })
            }
          />
          <RangeControl
            label="Exposure"
            value={shaderSettings.post.toneMappingExposure}
            min={0.2}
            max={2.8}
            step={0.01}
            onChange={(value) =>
              commitNextFrame(() =>
                updateShaderPost((draft) => {
                  draft.toneMappingExposure = value;
                })
              )
            }
          />
          <RangeControl
            label="Chromatic"
            value={shaderSettings.post.chromaticAberration}
            min={0}
            max={2}
            step={0.01}
            onChange={(value) =>
              commitNextFrame(() =>
                updateShaderPost((draft) => {
                  draft.chromaticAberration = value;
                })
              )
            }
          />
          <RangeControl
            label="Vignette"
            value={shaderSettings.post.vignette}
            min={0}
            max={2}
            step={0.01}
            onChange={(value) =>
              commitNextFrame(() =>
                updateShaderPost((draft) => {
                  draft.vignette = value;
                })
              )
            }
          />

          <div className="panel-divider">World Light</div>
          <RangeControl
            label="Hemi"
            value={shaderSettings.lighting.hemisphereIntensity}
            min={0}
            max={3}
            step={0.01}
            onChange={(value) =>
              commitNextFrame(() =>
                updateShaderLighting((draft) => {
                  draft.hemisphereIntensity = value;
                })
              )
            }
          />
          <RangeControl
            label="Key Int"
            value={shaderSettings.lighting.keyIntensity}
            min={0}
            max={3}
            step={0.01}
            onChange={(value) =>
              commitNextFrame(() =>
                updateShaderLighting((draft) => {
                  draft.keyIntensity = value;
                })
              )
            }
          />
          <RangeControl
            label="Key X"
            value={shaderSettings.lighting.keyX}
            min={-12}
            max={12}
            step={0.1}
            onChange={(value) =>
              commitNextFrame(() =>
                updateShaderLighting((draft) => {
                  draft.keyX = value;
                })
              )
            }
          />
          <RangeControl
            label="Key Y"
            value={shaderSettings.lighting.keyY}
            min={0}
            max={16}
            step={0.1}
            onChange={(value) =>
              commitNextFrame(() =>
                updateShaderLighting((draft) => {
                  draft.keyY = value;
                })
              )
            }
          />
          <RangeControl
            label="Key Z"
            value={shaderSettings.lighting.keyZ}
            min={-12}
            max={12}
            step={0.1}
            onChange={(value) =>
              commitNextFrame(() =>
                updateShaderLighting((draft) => {
                  draft.keyZ = value;
                })
              )
            }
          />
        </div>

        <footer className="panel-footer">Independent tabs + quality presets + throttled updates</footer>
      </div>
    </aside>
  );
}

interface SelectControlProps {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}

function SelectControl({ label, value, options, onChange }: SelectControlProps) {
  return (
    <label className="control-row select-row">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

interface ColorControlProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function ColorControl({ label, value, onChange }: ColorControlProps) {
  return (
    <label className="control-row color-row">
      <span>{label}</span>
      <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
      <output>{value}</output>
    </label>
  );
}

interface RangeControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

function RangeControl({ label, value, min, max, step, onChange }: RangeControlProps) {
  return (
    <label className="control-row">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <output>{value.toFixed(step < 0.1 ? 2 : 1)}</output>
    </label>
  );
}

interface RangeProfileControlProps {
  label: string;
  field: keyof Pick<
    ShaderProfileSettings,
    "glowIntensity" | "pulseSpeed" | "rimPower" | "glowMix" | "scanlineDensity" | "heatFalloff"
  >;
  min: number;
  max: number;
  step: number;
  profile: ShaderProfileSettings;
  setActiveProfile: (recipe: (draft: ShaderProfileSettings) => void) => void;
}

function RangeProfileControl({
  label,
  field,
  min,
  max,
  step,
  profile,
  setActiveProfile
}: RangeProfileControlProps) {
  return (
    <RangeControl
      label={label}
      min={min}
      max={max}
      step={step}
      value={profile[field]}
      onChange={(value) =>
        setActiveProfile((draft) => {
          draft[field] = value;
        })
      }
    />
  );
}
