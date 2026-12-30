export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
}

export interface Hass {
  states: Record<string, HassEntity>;
  themes?: { darkMode?: boolean };
  config: { time_zone: string };
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
  connection: {
    subscribeMessage<T>(cb: (msg: T) => void, msg: Record<string, unknown>): Promise<() => void>;
  };
}

export type Anchor = "time" | "sunrise" | "sunset";

/** minutes: after midnight for a time; before (negative) or after the event for the sun. */
export interface Point {
  at: Anchor;
  minutes: number;
  v: number;
  k: number;
  // only while editing, never saved
  from?: number; // its place in the saved group
  alt?: { unit: string; v: number; now: number }; // its value before the unit was switched
}

export interface Group {
  days: number[]; // 0 = Monday
  points: Point[];
  from?: number; // only while editing: the saved group it comes from
}

export interface Cycle {
  id: string;
  name: string;
  enabled: boolean;
  target: Record<string, string | string[]>;
  unit: "percent" | "lumen";
  use_color: boolean;
  fade: boolean;
  turn_on: boolean;
  on_manual: "next_point" | "tomorrow" | "after";
  manual_minutes: number;
  bulbs: Record<string, { min_lm: number; max_lm: number }>;
  groups: Group[];
}

interface LightState {
  on: boolean;
  brightness: number | null; // of 255
  kelvin: number | null;
  color?: boolean;
}

/** A light that is left alone, and why. */
export interface Pause {
  entity_id: string;
  name: string;
  until: number;
  since: number;
  why?: "person" | "automation" | "other" | "report" | "settle" | "away" | "early";
  sent?: LightState;
  got?: LightState;
  odd?: boolean; // it may be the light itself; the hub learns that when it happens again
}

/** A cycle as the hub shows it, with where it is now. */
export interface CycleView extends Cycle {
  lights: number;
  target_names: string[];
  days: number[];
  curve: { t: number; v: number; k: number }[];
  now: { v: number; k: number } | null;
  next: { at: number; v: number; k: number } | null;
  paused: Pause[];
  shared_with: string[];
  top: number;
}

export interface Bulb {
  entity_id: string;
  name: string;
  model?: string;
  min_lm: number;
  max_lm: number;
  source: "list" | "name" | "you" | "unknown";
  white: boolean;
}

export interface Sun {
  rise: number | null;
  set: number | null;
  height: number[]; // degrees above the horizon, every 15 minutes
}

export interface Snapshot {
  auto: boolean;
  now: number;
  minute: number;
  sun: Sun;
  cycles: CycleView[];
  new_cycle: Cycle;
  recommended: Point[];
  outdoor: Point[];
}

export interface CardConfig {
  type: string;
  title?: string;
}
