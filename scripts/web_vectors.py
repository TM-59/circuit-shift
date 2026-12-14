# Copyright 2026 TM-59
"""Write web/vectors.json: the starter board and the Python connectivity of every wire rotation.

The static browser version (web/rules.mjs) re-implements the board in JavaScript.
`node --test web/rules.test.mjs` checks it against this file, and tests/test_web_vectors.py checks
that the file still matches the Python domain, so the two rule sets cannot drift apart.
"""

import itertools
import json
import sys
from pathlib import Path

from circuit_shift.domain import Board, Orientation, Role, Tile, starter_board

OUT = Path(__file__).resolve().parent.parent / "web" / "vectors.json"
LETTERS = {"north": "n", "east": "e", "south": "s", "west": "w"}


def describe(board: Board) -> dict[str, object]:
    """Return the board as rows, columns, budget and tiles (cell, base ports, role)."""
    tiles = [
        {
            "row": cell.row,
            "col": cell.col,
            "ports": "".join(sorted(LETTERS[p.value] for p in tile.base_ports)),
            "role": tile.role.value,
        }
        for cell, tile in sorted(board.tiles.items(), key=lambda item: (item[0].row, item[0].col))
    ]
    return {"rows": board.rows, "cols": board.cols, "budget": board.move_budget, "tiles": tiles}


def powered_masks(board: Board) -> list[int]:
    """For each combination of wire turns (row-major, base 4), the powered cells as a bitmask."""
    wires = sorted(
        (c for c, t in board.tiles.items() if t.role is Role.WIRE), key=lambda c: (c.row, c.col)
    )
    masks = []
    for turns in itertools.product(range(4), repeat=len(wires)):
        tiles = dict(board.tiles)
        for cell, n in zip(wires, turns, strict=True):
            tiles[cell] = Tile(tiles[cell].base_ports, Role.WIRE, Orientation(n))
        trial = Board("trial", board.rows, board.cols, tiles, board.move_budget)
        masks.append(sum(1 << (c.row * board.cols + c.col) for c in trial.powered))
    return masks


def render() -> str:
    """Return the file content: the starter board and its powered bitmasks."""
    board = starter_board()
    data = {"board": describe(board), "powered": powered_masks(board)}
    return json.dumps(data, separators=(",", ":"), sort_keys=True) + "\n"


if __name__ == "__main__":
    OUT.write_text(render(), encoding="utf-8")
    sys.stdout.write(f"wrote {OUT.name}: {len(powered_masks(starter_board()))} combinations\n")
