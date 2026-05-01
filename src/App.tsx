import { ConfigPanel } from "./ui/ConfigPanel";
import { GameCanvas } from "./ui/GameCanvas";
import { Hud } from "./ui/Hud";
import { MobileControls } from "./ui/MobileControls";
import { ShaderPanel } from "./ui/ShaderPanel";

export default function App() {
  return (
    <main className="app-shell">
      <GameCanvas />
      <Hud />
      <ShaderPanel />
      <ConfigPanel />
      <MobileControls />
    </main>
  );
}
