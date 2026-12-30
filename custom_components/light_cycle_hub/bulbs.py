"""How bright each bulb is, and the brightness that gives a number of lumen."""

from __future__ import annotations

from dataclasses import dataclass
import json
from pathlib import Path
import re
from typing import Any

HUE_ID = re.compile(r"\bL[A-Z]{2}\d{3}\b")
LUMEN_IN_NAME = re.compile(r"(?<!\d)(\d{3,4}) ?lm\b", re.IGNORECASE)
IKEA = re.compile(r"ikea|tr[aå]dfri|kajplats", re.IGNORECASE)
IKEA_LOWEST = 0.02  # of the highest: the median of 14 measured TRÅDFRI bulbs


@dataclass(frozen=True, slots=True)
class Bulb:
    name: str
    min_lm: float
    max_lm: float
    source: str  # "list", "name" (from the model's name) or "you"


# used until somebody fills in a bulb that isn't in the list: an ordinary 60 W replacement
UNKNOWN = Bulb("", 8.0, 806.0, "unknown")


def load(path: Path | None = None) -> dict[str, Bulb]:
    """The bulb list by model ID. Reads a file: not in the event loop."""
    data = json.loads((path or Path(__file__).parent / "bulbs.json").read_text(encoding="utf-8"))
    out: dict[str, Bulb] = {}
    for b in data["bulbs"]:
        name = f"{b['brand']} {b['name']} {b['max_lm']} lm" if b["brand"] == "IKEA" else (
            b["name"].replace("Hue", "Philips Hue", 1)
        )
        bulb = Bulb(name, float(b["min_lm"]), float(b["max_lm"]), "list")
        for key in (b["model_id"], *b.get("aliases", [])):
            out.setdefault(_key(key), bulb)
    return out


def _key(text: str) -> str:
    return re.sub(r"[^a-z0-9]", "", text.lower())


def is_ikea(manufacturer: str | None, *texts: str | None) -> bool:
    return bool(IKEA.search(" ".join(t for t in (manufacturer, *texts) if t)))


def find(bulbs: dict[str, Bulb], manufacturer: str | None, *texts: str | None) -> Bulb | None:
    """The bulb for a device, from its model ID, model and name."""
    given = [t for t in texts if t]
    for text in given:
        if bulb := bulbs.get(_key(text)):
            return bulb
    for text in given:
        for hue_id in HUE_ID.findall(text):
            if bulb := bulbs.get(_key(hue_id)):
                return bulb
    if is_ikea(manufacturer, *given):
        for text in given:
            if m := LUMEN_IN_NAME.search(text):
                lumen = float(m[1])
                return Bulb(f"IKEA {m[1]} lm", round(lumen * IKEA_LOWEST, 1), lumen, "name")
    return None


def brightness_for_lumen(bulb: Bulb, lumen: float) -> int:
    """1 to 255. A bulb that can't go that high or low stays at its limit."""
    low, high = bulb.min_lm, max(bulb.max_lm, bulb.min_lm + 1)
    share = (lumen - low) / (high - low)
    return round(1 + 254 * min(max(share, 0.0), 1.0))


def brightness_for_percent(percent: float) -> int:
    return min(255, max(1, round(percent * 255 / 100)))


def as_dict(bulb: Bulb) -> dict[str, Any]:
    return {"model": bulb.name, "min_lm": bulb.min_lm, "max_lm": bulb.max_lm, "source": bulb.source}
