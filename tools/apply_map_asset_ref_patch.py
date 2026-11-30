#!/usr/bin/env python3
"""Apply the narrowly-scoped 0.4.0 tilemap asset-ID repair candidate.

This does not add or synthesize map geometry. It only aligns tilemap assetId
values with existing asset catalog IDs, after strict count/name checks.
"""
from __future__ import annotations
import json
import re
import sys
from pathlib import Path

MAPPINGS = {
    "asset_asphalt_detail": ("port_texture_2", "asphalt_detail.png", 16542),
    "asset_sidewalk_detail": ("port_texture_3", "sidewalk_detail.png", 24717),
}


def fail(message: str) -> None:
    raise SystemExit(f"ERROR: {message}")


def main() -> int:
    if len(sys.argv) != 3:
        print("Usage: python apply_map_asset_ref_patch.py INPUT.shproject OUTPUT.shproject")
        return 2
    source, target = map(Path, sys.argv[1:])
    if not source.is_file():
        fail(f"input not found: {source}")
    if target.exists():
        fail(f"refusing to overwrite existing output: {target}")

    raw = source.read_text(encoding="utf-8")
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        fail(f"invalid JSON: {exc}")

    scenes = data.get("scenes")
    if not isinstance(scenes, list) or not scenes:
        fail("missing scenes array")
    assets = data.get("assets")
    if not isinstance(assets, list):
        fail("missing assets array")
    asset_by_id = {a.get("id"): a for a in assets if isinstance(a, dict)}

    tilemap = scenes[0].get("tilemap")
    if not isinstance(tilemap, list):
        fail("missing scenes[0].tilemap array")

    for old, (new, expected_name, expected_count) in MAPPINGS.items():
        asset = asset_by_id.get(new)
        if not asset or asset.get("name") != expected_name:
            fail(f"target asset catalog entry mismatch: {new} / {expected_name}")
        count = sum(1 for tile in tilemap if tile.get("assetId") == old)
        if count != expected_count:
            fail(f"unexpected count for {old}: expected {expected_count}, found {count}")
        preexisting_target_count = sum(1 for tile in tilemap if tile.get("assetId") == new)
        if preexisting_target_count:
            fail(f"target ID already appears in source tilemap: {new} ({preexisting_target_count})")

    out = raw
    for old, (new, _name, _count) in MAPPINGS.items():
        pattern = re.compile(r'("assetId"\s*:\s*)"' + re.escape(old) + r'"')
        out, replacements = pattern.subn(lambda m: m.group(1) + '"' + new + '"', out)
        expected = MAPPINGS[old][2]
        if replacements != expected:
            fail(f"text replacement count mismatch for {old}: {replacements} != {expected}")

    try:
        after = json.loads(out)
    except json.JSONDecodeError as exc:
        fail(f"candidate JSON invalid after replacement: {exc}")

    after_tilemap = after["scenes"][0]["tilemap"]
    catalog_ids = set(asset_by_id)
    unresolved = sorted({t.get("assetId") for t in after_tilemap if t.get("assetId") not in catalog_ids})
    if unresolved:
        fail(f"unresolved tilemap asset IDs remain: {unresolved}")

    # Revert only the two ID substitutions in memory and ensure the entire
    # parsed document is otherwise byte-semantically identical.
    reverted = json.loads(out)
    for tile in reverted["scenes"][0]["tilemap"]:
        for old, (new, _name, _count) in MAPPINGS.items():
            if tile.get("assetId") == new:
                # Only reverse the IDs when they appear in the exact mapped counts.
                # This map's candidate source has no pre-existing references to
                # these target IDs in the tilemap.
                tile["assetId"] = old
    if reverted != data:
        fail("candidate changes fields other than the two intended assetId mappings")

    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(out, encoding="utf-8")
    print("PASS: JSON valid")
    print("PASS: exact replacement counts (16542 asphalt, 24717 sidewalk)")
    print("PASS: every tilemap assetId resolves to an existing asset catalog ID")
    print("PASS: no parsed fields changed except the two mapped assetId values")
    print(f"OUTPUT: {target}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
