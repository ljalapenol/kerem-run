import {
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  Upload,
  Wrench
} from "lucide-react";
import { ChangeEvent, useRef, useState } from "react";
import type { GameConfig, RenderPresetId } from "../game/config/schema";
import { useGameStore } from "./useGameStore";

type NumberPath =
  | ["player", "jumpVelocity"]
  | ["player", "gravity"]
  | ["world", "startSpeed"]
  | ["world", "maxSpeed"]
  | ["world", "acceleration"]
  | ["spawn", "minGap"]
  | ["spawn", "maxGap"]
  | ["camera", "fov"]
  | ["rendering", "pixelRatio"];

type ColorPath = ["player", "color"] | ["world", "backgroundColor"];

const renderOptions: Array<{ id: RenderPresetId; label: string }> = [
  { id: "pbr-clean", label: "PBR Clean" },
  { id: "toon-pop", label: "Toon Pop" },
  { id: "wire-debug", label: "Wire Debug" }
];

function setNumberAtPath(config: GameConfig, path: NumberPath, value: number): void {
  const [section, key] = path;
  (config[section] as Record<string, number>)[key] = value;
}

function getNumberAtPath(config: GameConfig, path: NumberPath): number {
  const [section, key] = path;
  return (config[section] as Record<string, number>)[key];
}

function setColorAtPath(config: GameConfig, path: ColorPath, value: string): void {
  const [section, key] = path;
  (config[section] as unknown as Record<string, string>)[key] = value;
}

function getColorAtPath(config: GameConfig, path: ColorPath): string {
  const [section, key] = path;
  return (config[section] as unknown as Record<string, string>)[key];
}

function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function ConfigPanel() {
  const [open, setOpen] = useState(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const config = useGameStore((store) => store.config);
  const updateConfig = useGameStore((store) => store.updateConfig);
  const resetConfig = useGameStore((store) => store.resetConfig);
  const exportConfig = useGameStore((store) => store.exportConfig);
  const importConfig = useGameStore((store) => store.importConfig);
  const lastConfigMessage = useGameStore((store) => store.lastConfigMessage);

  const handleImport = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    importConfig(await file.text());
    event.target.value = "";
  };

  return (
    <aside className={`config-panel ${open ? "open" : "closed"}`} aria-label="Configuration">
      <button
        className="panel-toggle"
        type="button"
        title={open ? "Close settings" : "Open settings"}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>

      <div className="panel-inner">
        <header className="panel-header">
          <div className="panel-title">
            <Wrench size={18} />
            <span>Config</span>
          </div>
          <div className="panel-actions">
            <button
              className="icon-button"
              type="button"
              title="Import"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} />
            </button>
            <button
              className="icon-button"
              type="button"
              title="Export"
              onClick={() => downloadText("kerem-run-config.json", exportConfig())}
            >
              <Download size={16} />
            </button>
            <button className="icon-button" type="button" title="Reset" onClick={resetConfig}>
              <RotateCcw size={16} />
            </button>
            <input
              ref={fileInputRef}
              className="file-input"
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
            />
          </div>
        </header>

        <div className="panel-scroll">
          <SelectControl
            label="Level"
            value={config.levels.activeLevelId}
            options={config.levels.presets.map((level) => ({
              value: level.id,
              label: level.label
            }))}
            onChange={(value) =>
              updateConfig((draft) => {
                draft.levels.activeLevelId = value;
              })
            }
          />

          <SelectControl
            label="Render"
            value={config.rendering.presetId}
            options={renderOptions.map((option) => ({
              value: option.id,
              label: option.label
            }))}
            onChange={(value) =>
              updateConfig((draft) => {
                draft.rendering.presetId = value as RenderPresetId;
              })
            }
          />

          <RangeControl
            label="Jump"
            path={["player", "jumpVelocity"]}
            min={4}
            max={12}
            step={0.1}
            config={config}
            updateConfig={updateConfig}
          />
          <RangeControl
            label="Gravity"
            path={["player", "gravity"]}
            min={10}
            max={40}
            step={0.5}
            config={config}
            updateConfig={updateConfig}
          />
          <RangeControl
            label="Start Speed"
            path={["world", "startSpeed"]}
            min={2}
            max={14}
            step={0.1}
            config={config}
            updateConfig={updateConfig}
          />
          <RangeControl
            label="Max Speed"
            path={["world", "maxSpeed"]}
            min={8}
            max={28}
            step={0.1}
            config={config}
            updateConfig={updateConfig}
          />
          <RangeControl
            label="Acceleration"
            path={["world", "acceleration"]}
            min={0}
            max={0.12}
            step={0.002}
            config={config}
            updateConfig={updateConfig}
          />
          <RangeControl
            label="Min Gap"
            path={["spawn", "minGap"]}
            min={2}
            max={14}
            step={0.1}
            config={config}
            updateConfig={updateConfig}
          />
          <RangeControl
            label="Max Gap"
            path={["spawn", "maxGap"]}
            min={3}
            max={18}
            step={0.1}
            config={config}
            updateConfig={updateConfig}
          />
          <RangeControl
            label="Camera FOV"
            path={["camera", "fov"]}
            min={25}
            max={70}
            step={1}
            config={config}
            updateConfig={updateConfig}
          />
          <RangeControl
            label="Pixel Ratio"
            path={["rendering", "pixelRatio"]}
            min={0.5}
            max={2}
            step={0.1}
            config={config}
            updateConfig={updateConfig}
          />

          <ColorControl
            label="Dino"
            path={["player", "color"]}
            config={config}
            updateConfig={updateConfig}
          />
          <ColorControl
            label="World"
            path={["world", "backgroundColor"]}
            config={config}
            updateConfig={updateConfig}
          />

          <ToggleControl
            label="Fog"
            checked={config.world.fogEnabled}
            onChange={(checked) =>
              updateConfig((draft) => {
                draft.world.fogEnabled = checked;
              })
            }
          />
          <ToggleControl
            label="Shadows"
            checked={config.rendering.shadows}
            onChange={(checked) =>
              updateConfig((draft) => {
                draft.rendering.shadows = checked;
              })
            }
          />
          <ToggleControl
            label="Colliders"
            checked={config.rendering.showColliders}
            onChange={(checked) =>
              updateConfig((draft) => {
                draft.rendering.showColliders = checked;
              })
            }
          />
        </div>

        <footer className="panel-footer">{lastConfigMessage || "Live"}</footer>
      </div>
    </aside>
  );
}

interface RangeControlProps {
  label: string;
  path: NumberPath;
  min: number;
  max: number;
  step: number;
  config: GameConfig;
  updateConfig: (recipe: (draft: GameConfig) => void) => void;
}

function RangeControl({
  label,
  path,
  min,
  max,
  step,
  config,
  updateConfig
}: RangeControlProps) {
  const value = getNumberAtPath(config, path);

  return (
    <label className="control-row">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) =>
          updateConfig((draft) => setNumberAtPath(draft, path, Number(event.target.value)))
        }
      />
      <output>{value.toFixed(step < 0.01 ? 3 : step < 1 ? 1 : 0)}</output>
    </label>
  );
}

interface ColorControlProps {
  label: string;
  path: ColorPath;
  config: GameConfig;
  updateConfig: (recipe: (draft: GameConfig) => void) => void;
}

function ColorControl({ label, path, config, updateConfig }: ColorControlProps) {
  const value = getColorAtPath(config, path);

  return (
    <label className="control-row color-row">
      <span>{label}</span>
      <input
        type="color"
        value={value}
        onChange={(event) => updateConfig((draft) => setColorAtPath(draft, path, event.target.value))}
      />
      <output>{value}</output>
    </label>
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

interface ToggleControlProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleControl({ label, checked, onChange }: ToggleControlProps) {
  return (
    <label className="toggle-row">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}
