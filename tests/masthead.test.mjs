import assert from "node:assert/strict";
import { test } from "node:test";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import fontData from "three/examples/fonts/helvetiker_bold.typeface.json" with { type: "json" };
import { mastheadShapes } from "../masthead.mjs";
import { advanceMotion } from "../masthead-motion.mjs";

test("Every letter pair has positive optical spacing without stretching the outlines", () => {
  const font = new FontLoader().parse(fontData);
  const shapes = mastheadShapes(font);
  let index = 0;
  const bounds = paths => {
    const points = paths.flatMap(path => path.getPoints(32));
    return { left: Math.min(...points.map(point => point.x)), right: Math.max(...points.map(point => point.x)) };
  };
  const glyphs = [..."130public"].map(character => {
    const original = font.generateShapes(character, 2.5);
    const expected = bounds(original);
    const actual = bounds(shapes.slice(index, index + original.length));
    index += original.length;
    assert.ok(Math.abs((actual.right - actual.left) - (expected.right - expected.left)) < 1e-9);
    return actual;
  });
  const gaps = glyphs.slice(1).map((glyph, offset) => glyph.left - glyphs[offset].right);
  assert.ok(gaps.every(gap => gap >= .18 && gap <= .32));
});

test("Planar pointer motion approaches its target without overshoot and stops at zero elapsed time", () => {
  let current = { x: 0, z: 0 };
  const target = { x: .35, z: -.275 };
  for (let frame = 0; frame < 120; frame++) {
    const next = advanceMotion(current, target, .0125);
    assert.ok(next.x > current.x && next.x < target.x);
    assert.ok(next.z < current.z && next.z > target.z);
    current = next;
  }
  assert.deepEqual(Object.keys(current), ["x", "z"]);
  assert.deepEqual(advanceMotion(current, target, 0), current);
});
