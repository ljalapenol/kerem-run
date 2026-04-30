import { ConfigPanel } from "./ui/ConfigPanel";
import { GameCanvas } from "./ui/GameCanvas";
import { Hud } from "./ui/Hud";
import { MobileControls } from "./ui/MobileControls";

export default function App() {
  return (
    <main className="app-shell">
      <GameCanvas />
      <Hud />
      <ConfigPanel />
      <MobileControls />
    </main>
  );
}

