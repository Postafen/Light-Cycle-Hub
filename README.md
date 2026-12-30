# Light Cycle Hub

A Home Assistant integration and dashboard card for lights that follow a curve through the day: how bright, and how warm or cool.

![The card, and the settings of a cycle](docs/card.png)

- **Two graphs**: brightness and colour temperature over 24 hours, with where the cycle is right now. The background follows the height of the sun where you live.
- **As many cycles as you like**, each with its own lights, rooms, devices or labels, picked with Home Assistant's own picker. Light groups work too.
- **Leaves a light alone when you change it**, whichever way you do that: the app, a wall switch, an automation, Apple Home, or the maker's own app. See [Changes made by hand](#changes-made-by-hand).
- **Points that follow the sun**: "30 min after sunset", for outdoor lights.
- **Day groups**: give the weekend its own curves.
- **Percentage or lumen**: in lumen, a small and a big bulb are dimmed to look about equally bright.
- **Good curves to start from**: one for indoors, one for outdoors.
- **Turns lights on and off**, or only adjusts lights that are already on.
- **Auto lighting switch** to stop everything at once. It is also a Home Assistant switch, `switch.auto_lighting`, for dashboards, automations and voice.
- **Follows your Home Assistant theme**, light or dark.

## Requirements

Home Assistant 2026.2 or newer.

## Install

1. In HACS, open the menu › **Custom repositories**, add `https://github.com/Postafen/Light-Cycle-Hub` with type **Integration**.
2. Install **Light Cycle Hub** and restart Home Assistant.
3. Go to **Settings › Devices & services › Add integration** and choose **Light Cycle Hub**.
4. Add the **Light cycles** card to a dashboard, and tap **+** on it to make your first cycle.

The card is loaded automatically. You don't need to add a dashboard resource.

```yaml
type: custom:light-cycles-card
title: Lights   # optional
```

Cycles are stored by the integration, so they run when no dashboard is open, and every card shows the same ones.

## The curves

Tap a cycle to edit it. Tap the brightness graph or **Add point** to add a point, and drag points to move them. With **Lock times** on, dragging only moves points up and down, so their times can't slip. Nothing changes for your lights until you press **Save**; until then, a dotted line shows the curve as it was, and **Undo changes** puts a point back. A point is at a clock time, or before or after sunrise or sunset.

Points keep their order. If the sun would carry a point past a neighbour with a clock time, it stops there. With "on at sunset, off at 22:00", a sunset at 22:10 leaves the light off that evening.

**Use recommended curve** is made for a bedtime of 23:00: bright and cool by day, dim and warm from three hours before bed. That pattern follows the expert recommendations in [Brown et al. 2022](https://doi.org/10.1371/journal.pbio.3001571), which are about light at the eye, in healthy adults. What reaches your eye depends on your lamps and rooms, so take the percentages as a place to start.

**Use outdoor curve** turns lights on after sunset, dims them at 23:00, and turns them off at sunrise.

If a light is in two cycles, the one higher up in the card has it. The card tells you.

## Changes made by hand

When somebody changes a light, its cycle leaves that light alone. The other lights go on as usual. For each cycle you choose for how long:

| Choice | The cycle takes over again |
| --- | --- |
| Until the next point | At the next point on the graph, at least 15 minutes later |
| Until tomorrow | At 04:00 |
| After a set time | 5 minutes to 12 hours after the last change; changing the light again starts the time over |

**Resume** in the card, or the action `light_cycle_hub.resume`, gives lights back at once.

The card names a light that is paused. Open the cycle to see every paused light, what paused it, and to resume just that one.

How it knows that a change was yours:

- A call for a light from anything in Home Assistant, HomeKit Bridge included, pauses its cycle before the light has even changed.
- Changes made outside Home Assistant are found by comparing every report from a light with what the hub sent. Rounding, fades and late reports are allowed for.
- Right before each adjustment the light is checked once more.
- When it isn't clear, the light is left alone.
- Pauses survive a restart. A light that changed while Home Assistant was off counts as changed by hand.

IKEA bulbs do only one of the two when brightness and colour fade together, so the hub sets them without a fade. The steps are small enough not to notice.

Some other lights don't do exactly what they're asked: they round in their own way, or have a narrower range than they say. That looks like a change by hand. Press **Resume**; if the light does the same again, the hub learns that this is how it works, and stops pausing it for that.

What it can't do:

- A change made with the maker's own app or remote is known only when the light reports it. Lights that are polled may take a while.
- A very small change made that way, about 2 percent, looks the same as rounding.
- A light that loses power and comes back without Home Assistant noticing looks like a change.

With **Turn lights on and off** switched off, a light joins its cycle when it's switched on, unless it was given a brightness or colour. Switching it off and on again puts it back in the cycle.

## Lumen

`bulbs.json` lists the highest and lowest output of 245 Philips Hue and IKEA models (TRÅDFRI and KAJPLATS), matched on the model Home Assistant shows. Bulbs that aren't in it can be filled in by hand.

The highest is mostly the maker's rating. The lowest is measured for 28 models; for most others it is an estimate, and each entry says which (`min_source`). In between, light is taken to follow brightness in a straight line, which not every bulb does, so expect lumen to be close and not exact. Corrections are welcome.

Sources: [Optimize Your Biology's bulb measurements](https://optimizeyourbiology.com/smart-light-database), [zigbee-herdsman-converters](https://github.com/Koenkk/zigbee-herdsman-converters) (model names), [diyHue](https://github.com/diyhue/diyHue), [Philips Hue](https://www.philips-hue.com/en-gb/products/smart-light-bulbs/how-bright-are-hue-bulbs) and [IKEA](https://www.ikea.com/de/en/cat/smart-light-bulbs-36813/).

## Actions

| Action | What it does |
| --- | --- |
| `light_cycle_hub.resume` | Gives lights that were changed by hand back to their cycle now. Optional `entity_id`; without it, all of them. |

## Development

```sh
pytest                                     # the hub
cd frontend && npm ci && npm run build     # the card
```

To see why a light was left alone, turn on debug logging for `custom_components.light_cycle_hub`.
