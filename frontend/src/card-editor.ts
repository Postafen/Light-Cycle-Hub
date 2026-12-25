import { LitElement, html } from "lit";
import type { CardConfig, Hass } from "./types";

export class LightCyclesCardEditor extends LitElement {
  static properties = { hass: { attribute: false }, _config: { state: true } };

  hass?: Hass;
  private _config?: CardConfig;

  setConfig(config: CardConfig) {
    this._config = config;
  }

  protected render() {
    if (!this.hass || !this._config) return html``;
    return html`<ha-form
      .hass=${this.hass}
      .data=${this._config}
      .schema=${[{ name: "title", selector: { text: {} } }]}
      .computeLabel=${() => "Title (optional)"}
      @value-changed=${(e: CustomEvent) => {
        const config = { ...this._config, ...e.detail.value };
        if (!config.title) delete config.title;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
      }}
    ></ha-form>`;
  }
}
