import { css } from "lit";

export const styles = css`
  :host {
    --lch-fill: color-mix(in srgb, var(--primary-text-color) 6%, transparent);
    --lch-fill-2: color-mix(in srgb, var(--primary-text-color) 10%, transparent);
    --lch-outline: color-mix(in srgb, var(--primary-text-color) 24%, transparent);
    --lch-grid: color-mix(in srgb, var(--primary-text-color) 13%, transparent);
    --lch-on-primary: var(--text-primary-color, #fff);
    --lch-soft: color-mix(in srgb, var(--primary-color) 16%, transparent);
    --lch-warn: var(--warning-color, #ffa600);
    --lch-card: var(--ha-card-background, var(--card-background-color, #fff));
  }
  ha-card { padding: 16px; display: flex; flex-direction: column; gap: 14px; }
  .msg { padding: 24px 8px; text-align: center; color: var(--secondary-text-color); }
  button { font: inherit; color: inherit; cursor: pointer; }
  button:disabled { opacity: 0.45; cursor: default; }
  button:focus-visible, input:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .grow { flex: 1; min-width: 0; }
  .header { display: flex; align-items: center; gap: 10px; }
  .icon { width: 44px; height: 44px; border-radius: 50%; background: var(--lch-soft); color: var(--primary-color); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .name { font-size: 17px; font-weight: 500; }
  .sub { font-size: 13px; color: var(--secondary-text-color); margin-top: 2px; }
  .square { width: 44px; height: 44px; border-radius: 10px; border: 0; background: var(--lch-fill); display: flex; align-items: center; justify-content: center; flex-shrink: 0; --mdc-icon-size: 20px; }
  .square:hover { background: var(--lch-fill-2); }
  .auto { display: flex; align-items: center; gap: 12px; background: var(--lch-fill); border: 1px solid transparent; border-radius: 10px; padding: 4px 12px; min-height: 44px; box-sizing: border-box; }
  .auto.off { background: color-mix(in srgb, var(--lch-warn) 12%, transparent); border-color: color-mix(in srgb, var(--lch-warn) 60%, transparent); }
  .row-title { font-size: 14px; font-weight: 500; }
  .row-sub { font-size: 12px; color: var(--secondary-text-color); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .chip { min-height: 40px; padding: 0 13px; border-radius: 999px; border: 1px solid var(--lch-outline); background: transparent; font-size: 13px; display: inline-flex; align-items: center; gap: 7px; box-sizing: border-box; }
  .chip.on { background: var(--lch-soft); border-color: var(--primary-color); }
  .dot { width: 9px; height: 9px; border-radius: 50%; flex: none; }
  .dot.big { width: 12px; height: 12px; }
  .view { display: flex; flex-direction: column; gap: 14px; transition: opacity 0.2s; }
  .dim { opacity: 0.55; }
  .now { background: var(--lch-fill); border-radius: 10px; padding: 12px; display: flex; align-items: flex-end; gap: 20px; }
  .now .label { font-size: 12px; color: var(--secondary-text-color); }
  .now .big { font-size: 24px; font-weight: 500; line-height: 30px; white-space: nowrap; }
  .now .next { flex: 1; min-width: 0; text-align: right; font-size: 12px; line-height: 17px; color: var(--secondary-text-color); }
  .now .next b { font-weight: 400; color: var(--primary-text-color); }

  .graph-head { display: flex; align-items: center; min-height: 20px; font-size: 13px; font-weight: 500; }
  .graph-head span { font-size: 12px; font-weight: 400; color: var(--secondary-text-color); }
  .plot { position: relative; margin: 10px 10px 0 52px; }
  .plot.v { height: 200px; }
  .plot.k { height: 124px; }
  .plot.with-now { margin-top: 32px; }
  .plot.k.with-now { margin-top: 10px; }
  .bg { position: absolute; inset: 0; border-radius: 6px; }
  .tick { position: absolute; left: 0; right: 0; border-top: 1px solid var(--lch-grid); }
  .tick span { position: absolute; right: 100%; top: -8px; margin-right: 10px; font-size: 11px; line-height: 16px; color: var(--secondary-text-color); white-space: nowrap; }
  .plot svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
  .plot path { fill: none; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  .now-line { position: absolute; top: 0; bottom: 0; border-left: 2px solid var(--primary-text-color); margin-left: -1px; }
  .plot.v .now-line { top: -13px; }
  .now-line span { position: absolute; bottom: 100%; transform: translateX(-50%); font-size: 11px; line-height: 16px; font-weight: 500; white-space: nowrap; }
  .now-dot { position: absolute; width: 16px; height: 16px; margin: -8px 0 0 -8px; box-sizing: border-box; border-radius: 50%; border: 3px solid var(--lch-card); box-shadow: 0 0 0 2px var(--primary-text-color); }
  .hours { position: relative; height: 16px; margin: 8px 10px 0 52px; }
  .hours span { position: absolute; transform: translateX(-50%); font-size: 11px; line-height: 16px; color: var(--secondary-text-color); }
  .add-here { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; padding: 0; background: transparent; cursor: copy; }
  .point { position: absolute; width: 36px; height: 36px; margin: -18px 0 0 -18px; border: 0; padding: 0; background: transparent; display: flex; align-items: center; justify-content: center; cursor: grab; touch-action: none; z-index: 2; }
  .point:active { cursor: grabbing; }
  .locked .point, .locked .point:active { cursor: ns-resize; }
  .point span { width: 14px; height: 14px; box-sizing: border-box; border-radius: 50%; border: 3px solid var(--c); background: var(--lch-card); }
  .point.sun span { border-radius: 4px; transform: rotate(45deg); }
  .point.on { z-index: 3; }
  .point.on span { width: 20px; height: 20px; background: var(--c); box-shadow: 0 0 0 4px color-mix(in srgb, var(--c) 35%, transparent); }

  .cycles { display: flex; flex-direction: column; gap: 8px; }
  .cycle { background: var(--lch-fill); border-radius: 12px; padding: 8px 10px 8px 12px; display: flex; align-items: center; gap: 12px; }
  .cycle-main { flex: 1; min-width: 0; border: 0; background: none; text-align: left; padding: 2px 0; }
  .cycle-main div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 12px; margin-top: 3px; }
  .cycle-main .cycle-name { font-size: 14px; font-weight: 500; margin: 0; }
  .cycle-main .status { white-space: normal; line-height: 1.35; }
  .muted { color: var(--secondary-text-color); }
  .warn { color: var(--lch-warn-text, var(--lch-warn)); }
  .small { min-height: 40px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--lch-outline); background: transparent; font-size: 12px; white-space: nowrap; }
  .empty { border: 1px dashed var(--lch-outline); border-radius: 12px; background: transparent; min-height: 64px; display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--secondary-text-color); }

  dialog { border: 0; padding: 0; overflow: hidden; width: min(600px, calc(100vw - 32px)); max-height: calc(100vh - 64px); border-radius: var(--ha-dialog-border-radius, 24px); background: var(--ha-dialog-surface-background, var(--card-background-color, #fff)); color: var(--primary-text-color); box-shadow: 0 8px 32px rgba(0, 0, 0, 0.35); --lch-card: var(--ha-dialog-surface-background, var(--card-background-color, #fff)); }
  dialog[open] { display: flex; flex-direction: column; animation: dialog-in 0.25s cubic-bezier(0.2, 0, 0, 1); }
  dialog::backdrop { background: rgba(0, 0, 0, 0.45); }
  @keyframes dialog-in { from { opacity: 0; transform: translateY(24px) scale(0.96); } }
  .body { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 12px 20px 24px; display: flex; flex-direction: column; gap: 22px; }
  .dlg-header { display: flex; align-items: center; gap: 8px; margin-left: -8px; }
  .dlg-title { font-size: 20px; font-weight: 500; }
  .dlg-sub { font-size: 12px; color: var(--secondary-text-color); margin-top: 2px; }
  .err { color: var(--error-color, #db4437); }
  .err { font-size: 13px; }
  .close { width: 44px; height: 44px; border: 0; border-radius: 50%; background: transparent; display: flex; align-items: center; justify-content: center; }
  .close:hover { background: var(--lch-fill); }
  section { display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; font-size: 13px; font-weight: 500; color: var(--primary-color); }
  .hint { margin: 0; font-size: 12px; color: var(--secondary-text-color); line-height: 1.45; }
  .field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--secondary-text-color); }
  input { font: inherit; font-size: 14px; min-height: 44px; box-sizing: border-box; border-radius: 8px; border: 1px solid var(--lch-outline); background: var(--lch-fill); color: var(--primary-text-color); padding: 0 12px; min-width: 0; }
  .seg { display: flex; gap: 3px; padding: 3px; border-radius: 10px; background: var(--lch-fill); }
  .seg button { flex: 1; min-height: 40px; border: 0; border-radius: 8px; background: transparent; font-size: 13px; font-weight: 500; color: var(--secondary-text-color); padding: 0 8px; }
  .seg button.on, .days button.on { background: var(--primary-color); color: var(--lch-on-primary); }
  .days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
  .days button { min-height: 44px; border-radius: 10px; border: 0; background: var(--lch-fill); font-size: 13px; font-weight: 500; color: var(--secondary-text-color); padding: 0; }
  .days button:disabled { opacity: 1; }
  .tab { min-height: 44px; padding: 0 16px; border-radius: 10px; border: 1px solid var(--lch-outline); background: transparent; font-size: 14px; font-weight: 500; display: inline-flex; align-items: center; gap: 6px; --mdc-icon-size: 16px; }
  .tab.on { border-color: var(--primary-color); background: var(--lch-soft); }
  .tab.add { border-style: dashed; font-size: 13px; font-weight: 400; padding: 0 14px 0 10px; }
  .line { display: flex; align-items: center; gap: 12px; }
  label.line { cursor: pointer; margin-top: 12px; }
  .link { border: 0; background: none; min-height: 40px; padding: 0 4px; font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; }
  .panel { background: var(--lch-fill); border-radius: 10px; padding: 4px 12px 12px; display: flex; flex-direction: column; gap: 10px; }
  .panel .line { min-height: 40px; font-size: 13px; font-weight: 500; }
  .panel .seg button { min-height: 36px; }
  .steppers { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; }
  .stepper { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--secondary-text-color); }
  .stepper > div { display: flex; align-items: center; border: 1px solid var(--lch-outline); border-radius: 10px; color: var(--primary-text-color); }
  .stepper button { width: 42px; height: 44px; border: 0; background: none; font-size: 18px; flex: none; }
  .stepper output { flex: 1; text-align: center; font-size: 13px; font-weight: 500; }
  .soft { min-height: 44px; padding: 0 18px 0 12px; border: 0; border-radius: 10px; background: var(--lch-soft); font-size: 13px; font-weight: 500; display: inline-flex; align-items: center; gap: 8px; --mdc-icon-size: 18px; }
  .outline { min-height: 44px; padding: 0 16px; border-radius: 10px; border: 1px solid var(--lch-outline); background: transparent; font-size: 13px; }
  .wrap { display: flex; flex-wrap: wrap; gap: 8px; }
  .bulbs { border: 1px solid var(--lch-outline); border-radius: 12px; padding: 2px 14px; }
  .bulb { display: flex; align-items: center; gap: 8px; min-height: 58px; font-size: 13px; }
  .bulb + .bulb { border-top: 1px solid var(--lch-grid); }
  .bulb small { display: block; font-size: 12px; color: var(--secondary-text-color); margin-top: 2px; }
  .bulb small.warn { color: var(--lch-warn-text, var(--lch-warn)); }
  .bulb.paused { padding: 10px 0; min-height: 0; }
  .bulb.paused small { line-height: 1.4; }
  .bulb input { width: 86px; padding: 0 8px; font-size: 13px; }
  .switch-row { display: flex; align-items: center; gap: 12px; min-height: 44px; font-size: 14px; cursor: pointer; }
  .switch-row small { display: block; font-size: 12px; color: var(--secondary-text-color); margin-top: 2px; line-height: 1.4; }
  .radio { display: flex; gap: 10px; align-items: flex-start; text-align: left; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--lch-outline); background: transparent; }
  .radio.on { border-color: var(--primary-color); background: var(--lch-soft); }
  .radio b { display: block; font-size: 13px; font-weight: 500; }
  .radio small { display: block; font-size: 12px; color: var(--secondary-text-color); line-height: 1.4; margin-top: 2px; }
  .ring { width: 16px; height: 16px; border-radius: 50%; border: 2px solid var(--secondary-text-color); box-sizing: border-box; flex: none; margin-top: 1px; }
  .radio.on .ring { border: 5px solid var(--primary-color); }
  .body > * { flex-shrink: 0; }
  .actions { flex: none; padding: 10px 20px; border-top: 1px solid var(--lch-grid); display: flex; flex-direction: column; gap: 8px; }
  .actions .line { gap: 8px; min-height: 44px; }
  .actions .outline, .actions .primary { white-space: nowrap; }
  .discard { color: var(--error-color, #db4437); border-color: currentColor; }
  .undo { display: inline-flex; align-items: center; gap: 6px; color: var(--primary-text-color); --mdc-icon-size: 16px; }
  .ghost { color: var(--primary-text-color); opacity: 0.65; }
  .plot .ghost path { stroke-dasharray: 1 6; stroke-linecap: round; }
  .danger { border: 0; background: transparent; color: var(--error-color, #db4437); min-height: 44px; padding: 0 8px; font-size: 14px; }
  .primary { border: 0; border-radius: 10px; min-height: 44px; background: var(--primary-color); color: var(--lch-on-primary); font-weight: 700; padding: 0 24px; font-size: 14px; }
  @media (max-width: 600px) {
    dialog { width: 100vw; max-width: 100vw; height: 100%; max-height: 100%; margin: 0; border-radius: 0; }
    .body { padding: max(12px, env(safe-area-inset-top)) 16px 24px; }
    .actions { padding: 10px 16px max(10px, env(safe-area-inset-bottom)); }
    .now { gap: 14px; }
    .now .big { font-size: 20px; }
  }
  @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } }
`;
