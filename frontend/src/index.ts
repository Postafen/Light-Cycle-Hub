import { LightCyclesCard } from "./card";
import { LightCyclesCardEditor } from "./card-editor";

if (!customElements.get("light-cycles-card")) customElements.define("light-cycles-card", LightCyclesCard);
if (!customElements.get("light-cycles-card-editor"))
  customElements.define("light-cycles-card-editor", LightCyclesCardEditor);

const w = window as unknown as { customCards?: Array<Record<string, unknown>> };
w.customCards = w.customCards || [];
if (!w.customCards.some((c) => c.type === "light-cycles-card")) {
  w.customCards.push({
    type: "light-cycles-card",
    name: "Light cycles",
    description: "Lights that follow a brightness and colour curve through the day.",
    preview: false,
    documentationURL: "https://github.com/Postafen/Light-Cycle-Hub",
  });
}
