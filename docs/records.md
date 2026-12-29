# Records Page (`web/records.mjs`)

## Shelves and Catalog (9 items)

| Shelf | Count | Entries |
|---|---:|---|
| Circuit Milestones (`lamps`) | 3 | Upper Lamp (row 2 col 3), Lower Lamp (row 3 col 1), Full Illumination (solve board) |
| Efficiency (`moves`) | 3 | Minimal Turns (<= 4 moves), Final Turn (6th move), Lean Circuit (>= 2 unturned wires) |
| Grid Mastery (`mastery`) | 3 | Bright Network (7+ powered tiles at once), Power Drain (exhausted moves), Grid Engineer (3 solves) |

## Storage and Completion Rules

- Storage key: `localStorage['circuit-shift.collection.v1']` (independent from `circuit-shift-lang`).
- Percentage: `0%` when empty, `100%` when all 9 items are unlocked, and `Math.min(99, Math.floor(got * 100 / total))` while any item remains locked.
- Resilience: Unknown IDs and cumulative solve count are preserved across saves; malformed JSON falls back cleanly to an empty record.

## Locked Redaction and Rendering

- `buildRecordsView` places only `"???"` and a non-spoiler hint on locked cards; real titles and descriptions are omitted from locked view models.
- All icons and lock symbols are drawn with geometric inline SVG (no emoji).
- The overlay opens from the header Records button and closes with the Close button or `Escape`.

## Verification

```bash
make web
node --test web/rules.test.mjs web/i18n.test.mjs web/records.test.mjs
```
