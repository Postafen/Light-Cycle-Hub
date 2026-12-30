import { LitElement, html, nothing, svg, type PropertyValues, type TemplateResult } from "lit";
import {
  DAY, K_MAX, K_MIN, WD, clamp, dayLabel, duration, fixedBounds, hhmm, kelvinSky, kelvinY, path, pointTime,
  resolve, samples, sky, valueAt,
} from "./curve";
import { loadHaForm } from "./ha-form";
import { styles } from "./styles";
import type { Anchor, Bulb, CardConfig, Cycle, CycleView, Group, Hass, Pause, Point, Snapshot } from "./types";

const COLORS = {
  dark: ["#ffb74d", "#81d4fa", "#e1a7ec", "#a5d6a7", "#ff8a80", "#80cbc4", "#fff176", "#b0bec5"],
  light: ["#b45309", "#01579b", "#7b1fa2", "#2e7d32", "#c62828", "#00695c", "#827717", "#455a64"],
};
const HOLDS = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 360, 480, 720];
const HOURS = [0, 6, 12, 18, 24];
const LOCK_KEY = "light-cycle-hub-lock-times"; // remembered in this browser
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Something is picked; leaving lights out (exclude) picks nothing by itself. */
const hasTarget = (target: Cycle["target"]) => Object.entries(target).some(([k, v]) => k !== "exclude" && v?.length > 0);

const ON_MANUAL: [Cycle["on_manual"], string, string][] = [
  ["next_point", "Leave it until the next point", "The cycle takes over at the next point on the graph, at least 15 minutes later"],
  ["tomorrow", "Leave it until tomorrow", "The cycle takes over again at 04:00"],
  ["after", "Put it back after a set time", "Counted from the last change. Changing the light again starts the time over."],
];

export class LightCyclesCard extends LitElement {
  static styles = styles;
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
    _data: { state: true },
    _error: { state: true },
    _active: { state: true },
    _draft: { state: true },
    _open: { state: true },
    _group: { state: true },
    _sel: { state: true },
    _bulbs: { state: true },
    _save: { state: true },
    _saveErr: { state: true },
    _confirm: { state: true },
    _saved: { state: true },
    _formReady: { state: true },
    _lock: { state: true },
  };

  hass?: Hass;
  private _config?: CardConfig;
  private _data?: Snapshot;
  private _error?: string;
  private _active = ""; // the cycle shown in the graphs
  private _draft?: Cycle; // the cycle being edited
  private _open = false;
  private _group = 0;
  private _sel = 0;
  private _bulbs?: Bulb[];
  private _save: "" | "saving" | "saved" | "error" = "";
  private _saved?: Cycle; // as the hub has it, to compare with and go back to
  private _fresh = ""; // a new cycle before anything was filled in
  private _savedTop = 100; // the top of its brightness axis
  private _saveErr = "";
  private _confirm: "" | "delete" | "discard" = "";
  private _formReady = false;
  private _lock = readLock(); // dragging leaves the times alone
  private _unsub?: Promise<() => void>;
  private _drag?: { i: number; key: "v" | "k"; plot: HTMLElement };

  static getConfigElement() {
    return document.createElement("light-cycles-card-editor");
  }
  static getStubConfig() {
    return {};
  }
  setConfig(config: CardConfig) {
    this._config = config;
  }
  getCardSize() {
    return 10;
  }
  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  connectedCallback() {
    super.connectedCallback();
    if (this.hass && !this._unsub) this._subscribe();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._unsub?.then((u) => u()).catch(() => undefined);
    this._unsub = undefined;
  }

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("hass") && this.hass && !this._unsub && this.isConnected) this._subscribe();
  }

  protected updated() {
    const dlg = this.renderRoot.querySelector<HTMLDialogElement>("dialog");
    if (dlg && this._open && !dlg.open) dlg.showModal();
  }

  private _subscribe() {
    this._unsub = this.hass!.connection.subscribeMessage<Snapshot>(
      (msg) => {
        this._data = msg;
        this._error = undefined;
      },
      { type: "light_cycle_hub/subscribe" },
    );
    this._unsub.catch((err) => {
      this._error = err?.message ?? String(err);
      // the hub may still be starting: try again
      window.setTimeout(() => {
        this._unsub = undefined;
        if (this.isConnected) this._subscribe();
      }, 5000);
    });
  }

  private async _ws<T>(type: string, msg: Record<string, unknown> = {}): Promise<T | undefined> {
    try {
      return await this.hass!.callWS<T>({ ...msg, type: `light_cycle_hub/${type}` });
    } catch (err) {
      const message = (err as Error).message ?? String(err);
      this.dispatchEvent(new CustomEvent("hass-notification", { detail: { message }, bubbles: true, composed: true }));
      return undefined;
    }
  }

  // ------------------------------------------------------------ small helpers

  private get _dark() {
    return this.hass?.themes?.darkMode ?? false;
  }

  private _color(id: string): string {
    const all = COLORS[this._dark ? "dark" : "light"];
    const i = this._data?.cycles.findIndex((c) => c.id === id) ?? 0;
    // a new cycle gets the colour it will have
    return all[(i < 0 ? (this._data?.cycles.length ?? 0) : i) % all.length];
  }

  private _show(v: number, unit: Cycle["unit"]): string {
    if (v < 0.05) return "Off";
    if (unit === "lumen") return `${v < 20 ? Math.round(v) : Math.round(v / 10) * 10} lm`;
    return `${v < 1 ? v.toFixed(1) : Math.round(v)}%`;
  }

  /** A moment as a clock time, with the day if it isn't today. */
  private _clock(at: number): string {
    const zone = { timeZone: this.hass!.config.time_zone };
    const d = new Date(at * 1000);
    const time = new Intl.DateTimeFormat("en-GB", { ...zone, hour: "2-digit", minute: "2-digit" }).format(d);
    const day = new Intl.DateTimeFormat("en-CA", zone);
    const today = day.format(new Date());
    if (day.format(d) === today) return time;
    if (day.format(d) === day.format(new Date(Date.now() + 86400000))) return `${time} tomorrow`;
    return `${new Intl.DateTimeFormat("en-GB", { ...zone, weekday: "short" }).format(d)} ${time}`;
  }

  // ------------------------------------------------------------ the card

  protected render() {
    if (!this._config || !this.hass) return nothing;
    if (this._error)
      return html`<ha-card><div class="msg">Couldn't load the light cycles: ${this._error}<br />Is Light Cycle Hub added under Settings → Devices & services?</div></ha-card>`;
    const d = this._data;
    if (!d) return html`<ha-card><div class="msg">Loading…</div></ha-card>`;
    const on = d.cycles.filter((c) => c.enabled).length;
    const active = d.cycles.find((c) => c.id === this._active) ?? d.cycles[0];
    return html`
      <ha-card style="--lch-warn-text:${this._dark ? "#ffb74d" : "#9a5200"}">
        <div class="header">
          <div class="icon"><ha-icon icon="mdi:lightbulb-auto-outline"></ha-icon></div>
          <div class="grow">
            <div class="name">${this._config.title || "Light cycles"}</div>
            <div class="sub">
              ${d.cycles.length ? `${on} of ${d.cycles.length} cycle${d.cycles.length === 1 ? "" : "s"} on` : "No cycles yet"}
            </div>
          </div>
          <button class="square" aria-label="New light cycle" title="New light cycle" @click=${() => this._edit()}>
            <ha-icon icon="mdi:plus"></ha-icon>
          </button>
        </div>
        <div class="auto ${d.auto ? "" : "off"}">
          <div class="grow">
            <span class="row-title">Auto lighting</span>
            <span class="row-sub">· ${d.auto ? "On" : "Off, lights stay as they are"}</span>
          </div>
          <ha-switch
            aria-label="Auto lighting"
            .checked=${d.auto}
            @change=${(e: Event) => this._ws("auto", { on: (e.target as HTMLInputElement).checked })}
          ></ha-switch>
        </div>
        ${active
          ? html`${this._renderView(d, active)}
              <div class="cycles">${d.cycles.map((c) => this._renderRow(d, c))}</div>`
          : html`<button class="empty" @click=${() => this._edit()}>
              <ha-icon icon="mdi:lightbulb-plus-outline"></ha-icon><span>Add your first light cycle</span>
            </button>`}
      </ha-card>
      ${this._open ? this._renderDialog(d) : nothing}
    `;
  }

  private _renderView(d: Snapshot, c: CycleView) {
    const color = this._color(c.id);
    const x = `${(d.minute / DAY) * 100}%`;
    const y = (v: number) => 100 - (v / c.top) * 100;
    const others = d.cycles.filter((o) => o.id !== c.id);
    const warmth = d.cycles.some((o) => o.use_color);
    return html`<div class="view ${d.auto ? "" : "dim"}">
      ${d.cycles.length > 1
        ? html`<div class="chips">
            ${d.cycles.map(
              (o) => html`<button class="chip ${o === c ? "on" : ""}" aria-pressed=${o === c} @click=${() => (this._active = o.id)}>
                <span class="dot" style="background:${this._color(o.id)}"></span>${o.name}
              </button>`,
            )}
          </div>`
        : nothing}
      <div class="now">
        <div>
          <div class="label">Now, ${hhmm(d.minute)} · ${dayLabel(c.days)}</div>
          <div class="big">${c.now ? this._show(c.now.v, c.unit) : "–"}</div>
        </div>
        ${c.use_color && c.now && c.now.v >= 0.05 ? html`<div class="big">${Math.round(c.now.k / 50) * 50} K</div>` : nothing}
        ${c.next
          ? html`<div class="next">
              ${c.now && Math.abs(c.next.v - c.now.v) < 0.5 ? "Until" : "Next,"} ${this._clock(c.next.at)}<br /><b
                >${this._show(c.next.v, c.unit)}${c.use_color && c.next.v >= 0.05 ? `, ${Math.round(c.next.k)} K` : ""}</b
              >
            </div>`
          : nothing}
      </div>
      <div>
        <div class="graph-head">
          <div class="grow">Brightness</div>
          ${d.sun.rise != null && d.sun.set != null ? html`<span>Sun up ${hhmm(d.sun.rise)}, down ${hhmm(d.sun.set)}</span>` : nothing}
        </div>
        <div class="plot v with-now" role="img" aria-label="Brightness of ${c.name} through the day">
          <div class="bg" style="background:${sky(d.sun, this._dark)}"></div>
          ${this._ticksV(c.top, c.unit)}
          ${others.map((o) => this._line(path(o.curve, "v", (v) => 100 - (v / o.top) * 100, o.fade), this._color(o.id), 1.5, o.enabled ? 0.5 : 0.15))}
          ${this._line(path(c.curve, "v", y, c.fade), color, 3)}
          <div class="now-line" style="left:${x}"><span>Now ${hhmm(d.minute)}</span></div>
          ${c.now ? html`<div class="now-dot" style="left:${x};top:${y(c.now.v)}%;background:${color}"></div>` : nothing}
        </div>
        ${warmth ? nothing : this._hours()}
      </div>
      ${warmth
        ? html`<div>
            <div class="graph-head">Colour temperature</div>
            <div class="plot k with-now" role="img" aria-label="Colour temperature of ${c.name} through the day">
              <div class="bg" style="background:${kelvinSky(this._dark)}"></div>
              ${this._ticksK()}
              ${others
                .filter((o) => o.use_color)
                .map((o) => this._line(path(o.curve, "k", kelvinY, o.fade), this._color(o.id), 1.5, o.enabled ? 0.5 : 0.15))}
              ${c.use_color ? this._line(path(c.curve, "k", kelvinY, c.fade), color, 3) : nothing}
              <div class="now-line" style="left:${x}"></div>
              ${c.use_color && c.now ? html`<div class="now-dot" style="left:${x};top:${kelvinY(c.now.k)}%;background:${color}"></div>` : nothing}
            </div>
            ${this._hours()}
          </div>`
        : nothing}
    </div>`;
  }

  private _line(d: string, color: string, width: number, opacity = 1) {
    return html`<svg aria-hidden="true" viewBox="0 0 1440 100" preserveAspectRatio="none" style="opacity:${opacity}">
      ${svg`<path d=${d} stroke=${color} stroke-width=${width}></path>`}
    </svg>`;
  }

  private _ticksV(top: number, unit: Cycle["unit"]) {
    return [0, 25, 50, 75, 100].map(
      (p) => html`<div class="tick" style="top:${100 - p}%">
        <span>${unit === "lumen" ? `${Math.round((top * p) / 1000) * 10} lm` : `${p}%`}</span>
      </div>`,
    );
  }

  private _ticksK() {
    return [K_MIN, (K_MIN + K_MAX) / 2, K_MAX].map(
      (k) => html`<div class="tick" style="top:${kelvinY(k)}%"><span>${k} K</span></div>`,
    );
  }

  private _hours() {
    return html`<div class="hours">
      ${HOURS.map((h) => html`<span style="left:${(h / 24) * 100}%">${String(h).padStart(2, "0")}:00</span>`)}
    </div>`;
  }

  private _status(d: Snapshot, c: CycleView): { text: string; warn?: boolean; title?: string } {
    if (!c.enabled) return { text: "Off" };
    if (!d.auto) return { text: "Auto lighting is off" };
    if (!c.lights) return { text: "No lights found", warn: true };
    if (c.paused.length) {
      const until = Math.min(...c.paused.map((p) => p.until));
      const some =
        c.paused.length === c.lights ? "Paused" : c.paused.length === 1 ? `${c.paused[0].name} paused` : `${c.paused.length} of ${c.lights} paused`;
      return { text: `${some} until ${this._clock(until)}`, warn: true, title: `Changed by hand: ${c.paused.map((p) => p.name).join(", ")}` };
    }
    if (c.shared_with.length) return { text: `Some lights already follow ${c.shared_with.join(" and ")}`, warn: true };
    if (!c.now) return { text: "Nothing planned today" };
    const now = this._show(c.now.v, c.unit);
    if (!c.next) return { text: `Now ${now.toLowerCase()}` };
    const next = this._show(c.next.v, c.unit);
    const at = this._clock(c.next.at);
    return { text: next === now ? `Now ${now.toLowerCase()} until ${at}` : `Now ${now.toLowerCase()}, then ${next.toLowerCase()} at ${at}` };
  }

  private _renderRow(d: Snapshot, c: CycleView) {
    const status = this._status(d, c);
    return html`<div class="cycle ${c.enabled && d.auto ? "" : "dim"}">
      <span class="dot big" style="background:${this._color(c.id)}"></span>
      <button class="cycle-main" aria-label="Edit ${c.name}" @click=${() => this._edit(c)}>
        <div class="cycle-name">${c.name}</div>
        <div class="muted">${c.target_names.join(", ") || "No lights picked"}</div>
        <div class="status ${status.warn ? "warn" : ""}" title=${status.title ?? nothing}>${status.text}</div>
      </button>
      ${c.enabled && d.auto && c.paused.length
        ? html`<button class="small" @click=${() => this._ws("resume", { cycle_id: c.id })}>Resume</button>`
        : nothing}
      <ha-switch
        aria-label="${c.name} on"
        .checked=${c.enabled}
        @change=${(e: Event) => this._ws("enable", { cycle_id: c.id, enabled: (e.target as HTMLInputElement).checked })}
      ></ha-switch>
    </div>`;
  }

  // ------------------------------------------------------------ editing

  private _edit(c?: CycleView) {
    const source = c ?? this._data!.new_cycle;
    // only what the hub stores, not where the cycle is now
    const keys = Object.keys(this._data!.new_cycle) as (keyof Cycle)[];
    const cycle = Object.fromEntries(keys.map((k) => [k, source[k]])) as unknown as Cycle;
    this._saved = c ? clone(cycle) : undefined;
    this._savedTop = c?.top ?? 100;
    this._draft = editable(cycle);
    this._fresh = c ? "" : same(cycle);
    this._group = c ? Math.max(0, this._draft.groups.findIndex((g) => g.days.join() === c.days.join())) : 0;
    this._sel = 0;
    this._save = "";
    this._saveErr = "";
    this._confirm = "";
    this._open = true;
    this._bulbs = undefined;
    if (c) this._active = c.id;
    void this._loadBulbs();
    void loadHaForm().then(() => (this._formReady = true));
  }

  private async _loadBulbs() {
    const target = this._draft?.target ?? {};
    const list = hasTarget(target)
      ? await this._ws<Bulb[]>("bulbs", { target, bulbs: this._draft!.bulbs })
      : [];
    if (list) this._bulbs = list;
  }

  /** Change the draft. The hub gets it when Save is pressed. */
  private _set(change: (draft: Cycle) => void) {
    const next = clone(this._draft!);
    change(next);
    this._draft = next;
    this._save = "";
    this._confirm = "";
  }

  private get _dirty(): boolean {
    if (!this._draft) return false;
    return same(this._draft) !== (this._saved ? same(this._saved) : this._fresh);
  }

  private _problem(): string {
    const c = this._draft!;
    if (!c.name.trim()) return "Give the cycle a name";
    if (!hasTarget(c.target)) return "Pick at least one light or room";
    return "";
  }

  private async _store() {
    const problem = this._problem();
    if (problem) {
      this._save = "error";
      this._saveErr = problem;
      return;
    }
    this._save = "saving";
    this._confirm = "";
    const top = this._top;
    const cycle = plain(this._draft!);
    // the switch on the card may have been used since this was opened
    cycle.enabled = this._data!.cycles.find((c) => c.id === cycle.id)?.enabled ?? cycle.enabled;
    try {
      const saved = await this.hass!.callWS<Cycle>({ type: "light_cycle_hub/save", cycle });
      const days = this._g.days.join();
      this._saved = clone(saved);
      this._savedTop = top;
      this._draft = editable(saved);
      this._group = Math.max(0, saved.groups.findIndex((g) => g.days.join() === days));
      this._active = saved.id;
      this._save = "saved";
      this._saveErr = "";
    } catch (err) {
      this._save = "error";
      this._saveErr = (err as Error).message ?? String(err);
    }
  }

  /** Close, but ask once when there are changes that aren't saved. */
  private _close() {
    if (this._dirty && this._confirm !== "discard") {
      this._confirm = "discard";
      return;
    }
    this._shut();
  }

  private _shut() {
    this.renderRoot.querySelector<HTMLDialogElement>("dialog")?.close();
    this._open = false;
  }

  private async _delete() {
    if (this._confirm !== "delete") {
      this._confirm = "delete";
      return;
    }
    await this._ws("delete", { cycle_id: this._draft!.id });
    this._shut();
  }

  // ---- back to what was saved

  /** The saved group that this one comes from. */
  private get _savedGroup(): Group | undefined {
    const from = this._g.from;
    return from === undefined ? undefined : this._saved?.groups[from];
  }

  /** A saved brightness in the unit that is chosen now. */
  private _fromSaved(v: number): number {
    if (this._saved!.unit === this._draft!.unit) return v;
    return this._round((v / this._savedTop) * this._top);
  }

  /** A point as it was saved, or undefined if it is new or hasn't changed. */
  private _original(p: Point): Point | undefined {
    const old = p.from === undefined ? undefined : this._savedGroup?.points[p.from];
    if (!old) return undefined;
    const place = old.at === p.at && old.minutes === p.minutes && old.k === p.k;
    const switched = p.alt?.unit === this._saved!.unit && p.alt.now === p.v && p.alt.v === old.v;
    if (place && (this._fromSaved(old.v) === p.v || switched)) return undefined;
    return { ...old, v: this._fromSaved(old.v), from: p.from };
  }

  private _undoPoint(i: number) {
    const old = this._original(this._g.points[i]);
    if (!old) return;
    const sun = this._data!.sun;
    const rest = this._g.points.filter((_, j) => j !== i);
    // its neighbours may have moved past its old time, so find its place again
    const [t] = resolve([old], sun);
    const at = resolve(rest, sun).filter((x) => x < t).length;
    const list = [...rest.slice(0, at), old, ...rest.slice(at)];
    if (old.at === "time") {
      const [lo, hi] = fixedBounds(list, at);
      if (lo > hi) return;
      list[at] = { ...old, minutes: clamp(old.minutes, lo, hi) };
    }
    this._points(() => list);
    this._sel = at;
  }

  // ---- points

  private get _g(): Group {
    return this._draft!.groups[Math.min(this._group, this._draft!.groups.length - 1)];
  }

  private _points(change: (points: Point[]) => Point[] | void) {
    const at = this._draft!.groups.indexOf(this._g);
    this._set((c) => {
      const g = c.groups[at];
      g.points = change(g.points) ?? g.points;
    });
  }

  private get _top(): number {
    const c = this._draft!;
    if (c.unit !== "lumen") return 100;
    const highest = Math.max(0, ...(this._bulbs ?? []).map((b) => b.max_lm));
    const points = c.groups.flatMap((g) => g.points.map((p) => p.v));
    return Math.max(100, Math.floor((highest || 800) / 100) * 100, ...points);
  }

  /** Move a point to a time today, between its neighbours. */
  private _moveTo(i: number, t: number, extra: Partial<Point> = {}) {
    const sun = this._data!.sun;
    const pts = this._g.points;
    const times = resolve(pts, sun);
    const p = pts[i];
    let minutes = p.minutes;
    if (p.at === "time") {
      const [lo, hi] = fixedBounds(pts, i);
      const low = Math.max(lo, i ? Math.ceil(times[i - 1]) : 0);
      const high = Math.min(hi, i < pts.length - 1 ? Math.floor(times[i + 1]) : DAY - 1);
      minutes = clamp(Math.round(t / 5) * 5, low, Math.max(low, high));
    } else {
      const event = (p.at === "sunrise" ? sun.rise : sun.set) ?? (p.at === "sunrise" ? 360 : 1080);
      const low = i ? times[i - 1] : 0;
      const high = i < pts.length - 1 ? times[i + 1] : DAY - 1;
      minutes = clamp(Math.round((clamp(t, low, high) - event) / 5) * 5, -720, 720);
    }
    this._points((list) => {
      list[i] = { ...list[i], ...extra, minutes };
    });
  }

  private _setAnchor(i: number, at: Anchor) {
    const sun = this._data!.sun;
    const pts = this._g.points;
    if (pts[i].at === at) return;
    const now = resolve(pts, sun)[i];
    let minutes: number;
    if (at === "time") {
      const [lo, hi] = fixedBounds(pts, i);
      if (lo > hi) return;
      minutes = clamp(Math.round(now), lo, hi);
    } else {
      const event = (at === "sunrise" ? sun.rise : sun.set) ?? (at === "sunrise" ? 360 : 1080);
      const away = Math.round((now - event) / 5) * 5;
      // near the sun event it stays where it is; from far away it goes to the event itself
      minutes = Math.abs(away) <= 180 ? away : 0;
    }
    this._points((list) => {
      list[i] = { ...list[i], at, minutes };
    });
  }

  private _round(v: number): number {
    if (this._draft!.unit === "percent") return clamp(Math.round(v), 0, 100);
    return clamp(v < 20 ? Math.round(v) : Math.round(v / 10) * 10, 0, 20000);
  }

  private _stepV(i: number, dir: 1 | -1) {
    const v = this._g.points[i].v;
    const lumen = this._draft!.unit === "lumen";
    const small = lumen ? 20 : 10;
    const fine = dir > 0 ? v < small : v <= small;
    const step = lumen ? (fine ? 2 : v < 200 || (v === 200 && dir < 0) ? 10 : 50) : fine ? 1 : 5;
    this._points((list) => {
      list[i].v = clamp(this._round(v + dir * step), 0, lumen ? this._top : 100);
    });
  }

  private _stepK(i: number, dir: 1 | -1) {
    this._points((list) => {
      list[i].k = clamp(Math.round(list[i].k / 100) * 100 + dir * 100, K_MIN, K_MAX);
    });
  }

  private _setLock(on: boolean) {
    this._lock = on;
    try {
      localStorage.setItem(LOCK_KEY, on ? "1" : "");
    } catch {
      // not remembered, but it works
    }
  }

  private _down(e: PointerEvent, i: number, key: "v" | "k") {
    const target = e.currentTarget as HTMLElement;
    const plot = target.closest<HTMLElement>(".plot")!;
    // points close together overlap: take the one nearest to the finger, not the one on top
    let nearest = Infinity;
    plot.querySelectorAll(".point").forEach((el, j) => {
      const r = el.getBoundingClientRect();
      const away = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
      if (away < nearest - 0.5) [nearest, i] = [away, j];
    });
    this._drag = { i, key, plot };
    target.setPointerCapture(e.pointerId);
    this._sel = i;
  }

  private _move(e: PointerEvent) {
    const d = this._drag;
    if (!d) return;
    const r = d.plot.getBoundingClientRect();
    const share = clamp(1 - (e.clientY - r.top) / r.height, 0, 1);
    const extra = d.key === "v" ? { v: this._round(share * this._top) } : { k: Math.round((K_MIN + share * (K_MAX - K_MIN)) / 50) * 50 };
    if (this._lock) this._points((list) => void Object.assign(list[d.i], extra));
    else this._moveTo(d.i, ((e.clientX - r.left) / r.width) * DAY, extra);
  }

  private _key(e: KeyboardEvent, i: number, key: "v" | "k") {
    const dt = { ArrowLeft: -5, ArrowRight: 5 }[e.key];
    const dy = ({ ArrowUp: 1, ArrowDown: -1 } as const)[e.key as "ArrowUp"];
    if (e.key === "Delete") this._remove(i);
    else if (dt && this._lock) return;
    else if (dt) this._moveTo(i, resolve(this._g.points, this._data!.sun)[i] + dt);
    else if (dy) key === "v" ? this._stepV(i, dy) : this._stepK(i, dy);
    else return;
    e.preventDefault();
    if (e.key !== "Delete") this._sel = i;
  }

  /** Put a new point at a time, on the curve or at a given brightness. */
  private _insert(t: number, v?: number) {
    const pts = this._g.points;
    if (pts.length >= 48) return;
    const s = samples(pts, this._data!.sun);
    const times = resolve(pts, this._data!.sun);
    const i = times.filter((x) => x <= t).length;
    const list = [...pts.slice(0, i), pts[0], ...pts.slice(i)];
    const [lo, hi] = fixedBounds(list, i);
    if (lo > hi) return;
    const point: Point = {
      at: "time",
      minutes: clamp(Math.round(t / 5) * 5, lo, hi),
      v: this._round(v ?? valueAt(s, t, "v", true)),
      k: Math.round(valueAt(s, t, "k", true) / 50) * 50,
    };
    this._points((l) => [...l.slice(0, i), point, ...l.slice(i)]);
    this._sel = i;
  }

  private _addPoint() {
    const times = [...resolve(this._g.points, this._data!.sun), DAY];
    const gap = (i: number) => times[i + 1] - times[i];
    let i = Math.min(this._sel, times.length - 2);
    if (gap(i) < 20) for (let j = 0; j < times.length - 1; j++) if (gap(j) > gap(i)) i = j;
    this._insert(times[i] + gap(i) / 2);
  }

  private _remove(i: number) {
    if (this._g.points.length < 2) return;
    this._points((l) => l.filter((_, j) => j !== i));
    this._sel = Math.max(0, i - 1);
  }

  /** A ready-made curve, in the cycle's own unit. */
  private _ready(points: Point[]): Point[] {
    const share = this._draft!.unit === "lumen" ? this._top / 100 : 1;
    return clone(points).map((p) => ({ ...p, v: this._round(p.v * share) }));
  }

  private _setUnit(unit: Cycle["unit"]) {
    if (unit === this._draft!.unit) return;
    const from = this._top;
    this._draft = { ...this._draft!, unit };
    // the axis of the new unit, without the old numbers counting as points on it
    const highest = Math.max(0, ...(this._bulbs ?? []).map((b) => b.max_lm)) || 800;
    const to = unit === "lumen" ? Math.max(100, Math.floor(highest / 100) * 100) : 100;
    const before = unit === "lumen" ? "percent" : "lumen";
    this._set((c) =>
      c.groups.forEach((g) =>
        g.points.forEach((p) => {
          const old = p.v;
          // there and back again gives the number it had, not one rounded twice
          p.v = p.alt?.unit === unit && p.alt.now === p.v ? p.alt.v : this._round((p.v / from) * to);
          p.alt = { unit: before, v: old, now: p.v };
        }),
      ),
    );
  }

  /** Why a sun point isn't at the sun event today: a neighbour is in the way. */
  private _held(i: number, times: number[]) {
    const p = this._g.points[i];
    const sun = this._data!.sun;
    const event = p.at === "sunrise" ? sun.rise : p.at === "sunset" ? sun.set : null;
    if (event == null || Math.abs(event + p.minutes - times[i]) < 1) return nothing;
    const early = event + p.minutes < times[i];
    return html`<p class="hint warn">
      ${early ? `Today that would be ${hhmm(event + p.minutes)}, before point ${i}, so it waits for that point.` : `Today that would be ${hhmm(event + p.minutes)}, after the next point with a clock time, so it happens at ${hhmm(times[i])}.`}
    </p>`;
  }

  // ---- day groups

  private _addGroup() {
    const at = this._draft!.groups.indexOf(this._g);
    this._set((c) => {
      const from = c.groups[at];
      const weekend = [5, 6].every((d) => from.days.includes(d)) && from.days.length > 2;
      const days = weekend ? [5, 6] : from.days.length > 1 ? from.days.slice(-1) : [];
      from.days = from.days.filter((d) => !days.includes(d));
      c.groups.push({ days, points: clone(from.points), from: from.from });
    });
    this._group = this._draft!.groups.length - 1;
  }

  private _removeGroup() {
    const at = this._draft!.groups.indexOf(this._g);
    this._set((c) => {
      const [gone] = c.groups.splice(at, 1);
      c.groups[0].days = [...c.groups[0].days, ...gone.days].sort((a, b) => a - b);
    });
    this._group = 0;
    this._sel = 0;
  }

  private _takeDay(day: number) {
    const at = this._draft!.groups.indexOf(this._g);
    this._set((c) =>
      c.groups.forEach((g, i) => {
        const others = g.days.filter((d) => d !== day);
        g.days = i === at ? [...others, day].sort((a, b) => a - b) : others;
      }),
    );
  }

  // ------------------------------------------------------------ the dialog

  private _seg<T extends string>(options: [T, string][], value: T, pick: (v: T) => void) {
    return html`<div class="seg">
      ${options.map(([v, l]) => html`<button class=${v === value ? "on" : ""} aria-pressed=${v === value} @click=${() => pick(v)}>${l}</button>`)}
    </div>`;
  }

  private _stepper(label: string, value: string, less: () => void, more: () => void, names: [string, string]) {
    return html`<div class="stepper"><span>${label}</span>
      <div><button aria-label=${names[0]} @click=${less}>−</button><output>${value}</output><button aria-label=${names[1]} @click=${more}>+</button></div>
    </div>`;
  }

  private _switchRow(label: string, sub: string, checked: boolean, set: (v: boolean) => void) {
    return html`<label class="switch-row"><span class="grow">${label}<small>${sub}</small></span>
      <ha-switch .checked=${checked} @change=${(e: Event) => set((e.target as HTMLInputElement).checked)}></ha-switch></label>`;
  }

  private _saveText(): string {
    if (this._save === "saving") return "Saving…";
    if (this._dirty) return this._saved ? "Changed, not saved yet" : "Not saved yet";
    return this._save === "saved" ? "Saved" : this._saved ? "No changes" : "Fill in a name and pick lights";
  }

  private _renderActions() {
    const c = this._draft!;
    const dirty = this._dirty;
    const saving = this._save === "saving";
    return html`<div class="actions">
      ${this._save === "error" ? html`<div class="err" role="alert">Not saved: ${this._saveErr}</div>` : nothing}
      <div class="line">
        ${c.id
          ? html`<button class="danger" ?disabled=${saving} @click=${() => this._delete()}>${this._confirm === "delete" ? "Tap again to delete" : "Delete"}</button>`
          : nothing}
        <span class="grow"></span>
        <button class="outline ${this._confirm === "discard" ? "discard" : ""}" ?disabled=${saving} @click=${() => this._close()}>
          ${this._confirm === "discard" ? "Discard changes?" : "Close"}
        </button>
        ${dirty || saving
          ? html`<button class="primary" ?disabled=${saving} @click=${() => this._store()}>${saving ? "Saving…" : "Save"}</button>`
          : nothing}
      </div>
    </div>`;
  }

  private _renderDialog(d: Snapshot): TemplateResult {
    const c = this._draft!;
    const picked = hasTarget(c.target);
    return html`<dialog
      style="--c:${this._color(c.id)};--lch-warn-text:${this._dark ? "#ffb74d" : "#9a5200"}"
      aria-label=${c.id ? "Edit light cycle" : "New light cycle"}
      @cancel=${(e: Event) => {
        if (e.target !== e.currentTarget) return; // from a picker inside
        e.preventDefault();
        this._close();
      }}
    >
      <div class="body" ?inert=${this._save === "saving"}>
        <div class="dlg-header">
          <button class="close" aria-label="Close" @click=${() => this._close()}><ha-icon icon="mdi:close"></ha-icon></button>
          <div class="grow">
            <div class="dlg-title">${c.id ? "Edit light cycle" : "New light cycle"}</div>
            <div class="dlg-sub" role="status">${this._saveText()}</div>
          </div>
        </div>

        ${this._renderPaused(d, c)}

        <label class="field">Name
          <input .value=${c.name} maxlength="100" placeholder="For example: Evening lights"
            @input=${(e: Event) => this._set((x) => (x.name = (e.target as HTMLInputElement).value))} />
        </label>

        <section>
          <h2>Lights and rooms</h2>
          ${this._formReady
            ? html`<ha-form
                .hass=${this.hass}
                .data=${{ target: c.target }}
                .schema=${TARGET_SCHEMA}
                .computeLabel=${() => ""}
                @value-changed=${(e: CustomEvent) => {
                  e.stopPropagation();
                  this._set((x) => (x.target = e.detail.value.target ?? {}));
                  void this._loadBulbs();
                }}
              ></ha-form>`
            : html`<p class="hint">Loading…</p>`}
          ${picked && this._bulbs
            ? html`<p class="hint">${this._bulbs.length === 1 ? "1 light follows" : `${this._bulbs.length} lights follow`} this cycle.</p>`
            : nothing}
        </section>

        ${picked ? this._renderSettings(d, c) : nothing}

      </div>
      ${this._renderActions()}
    </dialog>`;
  }

  /** The lights of this cycle that are left alone right now, each with the reason. */
  private _renderPaused(d: Snapshot, c: Cycle) {
    const view = d.cycles.find((x) => x.id === c.id);
    if (!view?.paused.length || !view.enabled || !d.auto) return nothing;
    return html`<section>
      <h2>Paused now</h2>
      <div class="bulbs">
        ${view.paused.map(
          (p) => html`<div class="bulb paused">
            <div class="grow">${p.name}<small class="warn">Until ${this._clock(p.until)}</small><small>${this._why(p)}</small></div>
            <button class="small" aria-label="Resume ${p.name}" @click=${() => this._ws("resume", { cycle_id: c.id, entity_id: p.entity_id })}>Resume</button>
          </div>`,
        )}
      </div>
      ${view.paused.some((p) => p.why === "settle" || p.why === "report")
        ? html`<p class="hint">Does this keep happening when nobody touches the light? Then it doesn't do quite what it's asked, and the numbers above show how.</p>`
        : nothing}
    </section>`;
  }

  private _why(p: Pause): string {
    const at = this._clock(p.since);
    const say = (x: Pause["sent"]) => {
      if (!x) return "something else";
      if (!x.on) return "off";
      const parts = [];
      if (x.brightness != null) parts.push(`${Math.round((x.brightness / 255) * 1000) / 10}%`);
      if (x.kelvin != null) parts.push(`${x.kelvin} K`);
      if (x.color) parts.push("a colour");
      return parts.join(", ") || "on";
    };
    switch (p.why) {
      case "person":
        return `Changed in Home Assistant at ${at}.`;
      case "automation":
        return `Changed by an automation or script at ${at}.`;
      case "other":
        return `Changed by Apple Home or another integration at ${at}.`;
      case "settle":
        return `At ${at} the cycle asked for ${say(p.sent)}, but the light ended up at ${say(p.got)}.`;
      case "report":
        return `At ${at} the light reported ${say(p.got)}. The cycle had set it to ${say(p.sent)}.`;
      case "away":
        return `Changed while Home Assistant was off: from ${say(p.sent)} to ${say(p.got)}.`;
      default:
        return `Changed at ${at}.`;
    }
  }

  private _renderSettings(d: Snapshot, c: Cycle) {
    const g = this._g;
    const many = c.groups.length > 1;
    const hold = HOLDS.reduce((best, h, i) => (Math.abs(h - c.manual_minutes) < Math.abs(HOLDS[best] - c.manual_minutes) ? i : best), 0);
    const setHold = (i: number) => this._set((x) => (x.manual_minutes = HOLDS[clamp(i, 0, HOLDS.length - 1)]));
    return html`
      <section>
        <h2>Control brightness by</h2>
        ${this._seg([["percent", "Percentage"], ["lumen", "Lumen"]], c.unit, (v) => this._setUnit(v))}
        <p class="hint">
          ${c.unit === "lumen"
            ? "Each bulb is dimmed to give the lumen on the graph, so different bulbs look about equally bright. A bulb that can't go that high or low stays at its limit."
            : "Every bulb gets the percentage on the graph, whatever its size."}
        </p>
        ${c.unit === "lumen" && this._bulbs?.length ? this._renderBulbs() : nothing}
      </section>

      <section>
        <h2>Days</h2>
        <div class="chips">
          ${c.groups.map((x, i) => {
            const on = x === g;
            return html`<button class="tab ${on ? "on" : ""}" aria-pressed=${on} @click=${() => { this._group = i; this._sel = 0; }}>${dayLabel(x.days)}</button>`;
          })}
          ${c.groups.length < 7
            ? html`<button class="tab add" @click=${() => this._addGroup()}><ha-icon icon="mdi:plus"></ha-icon>Add day group</button>`
            : nothing}
        </div>
        <div class="days">
          ${WD.map((w, i) => {
            const on = g.days.includes(i);
            return html`<button class=${on ? "on" : ""} aria-pressed=${on} ?disabled=${!many} @click=${() => !on && this._takeDay(i)}>${w}</button>`;
          })}
        </div>
        <div class="line">
          <p class="hint grow">
            ${many ? "Each group has its own curves. Tap a day to move it to this group." : "Add a group to give some days their own curves, like the weekend."}
          </p>
          ${many ? html`<button class="link" @click=${() => this._removeGroup()}>Remove group</button>` : nothing}
        </div>
      </section>

      ${this._renderGraphs(d, c, g)}

      <section>
        <h2>Turning on and off</h2>
        ${this._switchRow(
          "Turn lights on and off",
          c.turn_on ? "They go on when the curve leaves 0, and off at 0." : "Only lights that are already on are adjusted. They still go off at 0.",
          c.turn_on,
          (v) => this._set((x) => (x.turn_on = v)),
        )}
      </section>

      <section>
        <h2>If someone changes a light by hand</h2>
        ${ON_MANUAL.map(([v, title, sub]) => {
          const on = c.on_manual === v;
          return html`<button class="radio ${on ? "on" : ""}" aria-pressed=${on} @click=${() => this._set((x) => (x.on_manual = v))}>
            <span class="ring"></span><span class="grow"><b>${title}</b><small>${sub}</small></span>
          </button>`;
        })}
        ${c.on_manual === "after"
          ? html`<div class="steppers">${this._stepper("Put it back after", duration(c.manual_minutes), () => setHold(hold - 1), () => setHold(hold + 1), ["Shorter", "Longer"])}</div>`
          : nothing}
      </section>
    `;
  }

  private _renderBulbs() {
    const own = this._draft!.bulbs;
    const set = (b: Bulb, key: "min_lm" | "max_lm", value: string) => {
      const n = Number(value);
      if (!(n >= (key === "max_lm" ? 1 : 0))) return;
      const next = { ...(own[b.entity_id] ?? { min_lm: b.min_lm, max_lm: b.max_lm }), [key]: n };
      // only the highest is on the box: 2 percent is usual for the lowest
      if (key === "max_lm" && !own[b.entity_id]) next.min_lm = Math.max(0.1, Math.round(n * 0.2) / 10);
      this._set((c) => (c.bulbs[b.entity_id] = next));
      void this._loadBulbs();
    };
    return html`<div class="bulbs">
      ${this._bulbs!.map((b) => {
        const known = b.source === "list" || b.source === "name";
        const mine = b.source === "you";
        const title = this.hass!.states[b.entity_id]?.attributes.friendly_name ?? b.entity_id;
        return html`<div class="bulb">
          <div class="grow">${title}
            <small class=${b.source === "unknown" ? "warn" : ""}>${known ? b.model : mine ? "Filled in by you" : "Not in the bulb list. Look on the bulb or its box."}</small>
          </div>
          ${known
            ? html`<span>${b.min_lm < 10 ? b.min_lm : Math.round(b.min_lm)} to ${b.max_lm} lm</span>`
            : html`<input type="number" inputmode="decimal" min="0" aria-label="Lowest lumen of ${title}" placeholder="Lowest" .value=${mine ? String(b.min_lm) : ""} @change=${(e: Event) => set(b, "min_lm", (e.target as HTMLInputElement).value)} />
                <input type="number" inputmode="decimal" min="1" aria-label="Highest lumen of ${title}" placeholder="Highest" .value=${mine ? String(b.max_lm) : ""} @change=${(e: Event) => set(b, "max_lm", (e.target as HTMLInputElement).value)} />
                <span class="muted">lm</span>`}
        </div>`;
      })}
    </div>`;
  }

  private _renderGraphs(d: Snapshot, c: Cycle, g: Group) {
    const top = this._top;
    const s = samples(g.points, d.sun);
    const times = resolve(g.points, d.sun);
    const color = this._color(c.id);
    const y = (v: number) => 100 - (v / top) * 100;
    const sel = Math.min(this._sel, g.points.length - 1);
    const p = g.points[sel];
    const old = this._savedGroup;
    const was = this._saved;
    const before = old && samples(old.points, d.sun);
    // the saved line, dotted, for as long as it differs
    const ghost = (key: "v" | "k") => {
      if (!was || !before) return nothing;
      const top0 = was.unit === c.unit ? top : this._savedTop;
      const line0 = key === "v" ? path(before, "v", (v) => 100 - (v / top0) * 100, was.fade) : path(before, "k", kelvinY, was.fade);
      const line = key === "v" ? path(s, "v", y, c.fade) : path(s, "k", kelvinY, c.fade);
      return line0 === line || (key === "k" && !was.use_color) ? nothing : html`<div class="ghost">${this._line(line0, "currentColor", 2)}</div>`;
    };
    const original = this._original(p);
    const handles = (key: "v" | "k") =>
      g.points.map((q, i) => {
        const value = key === "v" ? this._show(q.v, c.unit) : `${q.k} K`;
        return html`<button
          class="point ${i === sel ? "on" : ""} ${q.at === "time" ? "" : "sun"}"
          style="left:${(times[i] / DAY) * 100}%;top:${key === "v" ? y(q.v) : kelvinY(q.k)}%"
          aria-label="Point ${i + 1}, ${pointTime(q)}, ${value}"
          @pointerdown=${(e: PointerEvent) => this._down(e, i, key)}
          @pointermove=${(e: PointerEvent) => this._move(e)}
          @pointerup=${() => (this._drag = undefined)}
          @pointercancel=${() => (this._drag = undefined)}
          @focus=${() => { if (!this._drag) this._sel = i; }}
          @keydown=${(e: KeyboardEvent) => this._key(e, i, key)}
        ><span></span></button>`;
      });
    return html`<section>
      ${this._switchRow(
        "Lock times",
        this._lock ? "Dragging a point only moves it up and down." : "Turn on to drag points up and down without moving them in time.",
        this._lock,
        (v) => this._setLock(v),
      )}
      <div class="line"><h2 class="grow">Brightness</h2>
        ${d.sun.rise != null && d.sun.set != null ? html`<span class="row-sub">Sun up ${hhmm(d.sun.rise)}, down ${hhmm(d.sun.set)}</span>` : nothing}
      </div>
      <div class="plot v ${this._lock ? "locked" : ""}">
        <div class="bg" style="background:${sky(d.sun, this._dark)}"></div>
        ${this._ticksV(top, c.unit)} ${ghost("v")} ${this._line(path(s, "v", y, c.fade), color, 3)}
        ${this._lock ? nothing : html`<button class="add-here" tabindex="-1" aria-hidden="true"
          @click=${(e: MouseEvent) => {
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
            this._insert(((e.clientX - r.left) / r.width) * DAY, (1 - (e.clientY - r.top) / r.height) * top);
          }}></button>`}
        ${handles("v")}
      </div>
      ${c.use_color ? nothing : this._hours()}
      <label class="line"><h2 class="grow">Colour temperature</h2>
        <ha-switch aria-label="Follow colour temperature" .checked=${c.use_color}
          @change=${(e: Event) => { const v = (e.target as HTMLInputElement).checked; this._set((x) => (x.use_color = v)); }}></ha-switch>
      </label>
      ${c.use_color
        ? html`<div class="plot k ${this._lock ? "locked" : ""}">
              <div class="bg" style="background:${kelvinSky(this._dark)}"></div>
              ${this._ticksK()} ${ghost("k")} ${this._line(path(s, "k", kelvinY, c.fade), color, 3)} ${handles("k")}
            </div>
            ${this._hours()}`
        : nothing}

      <div class="panel">
        <div class="line"><span class="grow">Point ${sel + 1} of ${g.points.length}</span>
          ${original
            ? html`<button class="link undo" title="Back to ${pointTime(original)}, ${this._show(original.v, c.unit)}${c.use_color ? `, ${original.k} K` : ""}" @click=${() => this._undoPoint(sel)}>
                <ha-icon icon="mdi:undo"></ha-icon>Undo changes
              </button>`
            : nothing}
          <button class="link" ?disabled=${g.points.length < 2} @click=${() => this._remove(sel)}>Remove point</button>
        </div>
        ${this._seg([["time", "Clock time"], ["sunrise", "Sunrise"], ["sunset", "Sunset"]], p.at, (v) => this._setAnchor(sel, v))}
        <div class="steppers">
          ${this._stepper(p.at === "time" ? "Time" : `Time, today ${hhmm(times[sel])}`, pointTime(p), () => this._moveTo(sel, times[sel] - 5), () => this._moveTo(sel, times[sel] + 5), ["Earlier", "Later"])}
          ${this._stepper("Brightness", this._show(p.v, c.unit), () => this._stepV(sel, -1), () => this._stepV(sel, 1), ["Dimmer", "Brighter"])}
          ${c.use_color ? this._stepper("Colour temperature", `${p.k} K`, () => this._stepK(sel, -1), () => this._stepK(sel, 1), ["Warmer", "Cooler"]) : nothing}
        </div>
        ${this._held(sel, times)}
      </div>
      <div class="wrap">
        <button class="soft" @click=${() => this._addPoint()}><ha-icon icon="mdi:plus"></ha-icon>Add point</button>
        <button class="outline" @click=${() => { this._points(() => this._ready(d.recommended)); this._sel = 0; }}>Use recommended curve</button>
        <button class="outline" @click=${() => { this._points(() => this._ready(d.outdoor)); this._sel = 0; }}>Use outdoor curve</button>
      </div>
      <p class="hint">
        ${this._lock ? "Drag a point up or down. To change its time, use − and + under the graphs." : "You can also tap the brightness graph to add a point. Drag a point to move it."}
        Points that follow the sun are diamonds. The dotted line is the curve as it was last saved.
      </p>
      <div class="row-title">Between points</div>
      ${this._seg([["fade", "Fade gradually"], ["hold", "Hold until next point"]], c.fade ? "fade" : "hold", (v) => this._set((x) => (x.fade = v === "fade")))}
    </section>`;
  }
}

/** A cycle without what is only there for editing. */
function plain(c: Cycle): Cycle {
  return {
    ...clone(c),
    groups: c.groups.map((g) => ({
      days: [...g.days],
      points: g.points.map(({ at, minutes, v, k }) => ({ at, minutes, v, k })),
    })),
  };
}

/** A cycle to edit, whose groups and points know where they come from. */
function editable(c: Cycle): Cycle {
  const out = plain(c);
  out.groups.forEach((g, i) => {
    g.from = i;
    g.points.forEach((p, j) => (p.from = j));
  });
  return out;
}

/** A text that is the same for two cycles with the same settings, whatever the order of their keys. */
function same(c: Cycle): string {
  const sorted = (x: unknown): unknown =>
    Array.isArray(x)
      ? x.map(sorted)
      : x && typeof x === "object"
        ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, sorted(v)]))
        : x;
  // whether it is on isn't set here
  return JSON.stringify(sorted({ ...plain(c), enabled: true }));
}

function readLock(): boolean {
  try {
    return localStorage.getItem(LOCK_KEY) === "1";
  } catch {
    return false;
  }
}

const TARGET_SCHEMA = [{ name: "target", selector: { target: { entity: [{ domain: "light" }] } } }];
