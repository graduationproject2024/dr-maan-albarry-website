// Lens Lab V3 (2026-12-07) — the ambient scene motion's pose functions (scene/motion.js is pure: no GPU, CPU layer).
// The same functions pose the 3D street, the people and the phone screen; the picture checks are in lens-lab-motion.spec.js.
import { test, expect } from '@playwright/test';
import { MOVING_CARS, PEOPLE, JUNCTION, carAt, personAt, swayAt, chatState, CHAT, MAX_STEP_S } from '../src/vision-sim/scene/motion.js';

test.describe('scene motion: pure pose functions', () => {
  const TIMES = Array.from({ length: 3001 }, (_, i) => i * 0.1); // 0 … 300 s

  test('the same time gives the same pose, every time', () => {
    for (const t of [0, 1.7, 33.3, 299.95]) {
      for (let i = 0; i < MOVING_CARS.length; i++) expect(carAt(i, t)).toEqual(carAt(i, t));
      for (let i = 0; i < PEOPLE.length; i++) expect(personAt(i, t)).toEqual(personAt(i, t));
      expect(swayAt(3, 5, t)).toBe(swayAt(3, 5, t));
      expect(chatState(t)).toBe(chatState(t));
    }
    // and the scene really moves
    expect(carAt(0, 0)).not.toEqual(carAt(0, 1));
    expect(personAt(PEOPLE.findIndex((p) => p.speed > 0), 0)).not.toEqual(personAt(PEOPLE.findIndex((p) => p.speed > 0), 1));
  });

  // (every 0.1 s for five minutes; the findings are collected and checked once, so a failure names its first moments)
  test('traffic never comes near the viewer and keeps its distance', () => {
    const bad = [];
    for (const t of TIMES) {
      const cars = MOVING_CARS.map((_, i) => carAt(i, t));
      cars.forEach((c, i) => {
        if (!(c.z < JUNCTION.near)) bad.push(`t=${t}: car ${i} on the viewer's side of the side street (z ${c.z.toFixed(1)})`);
        if (!(Math.hypot(c.x, c.z) > 30)) bad.push(`t=${t}: car ${i} within 30 m of the viewer`);
      });
      // cars in one lane keep well apart; cars in the two lanes pass side by side, a lane apart (3.04 m centre to centre)
      for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) {
        const d = Math.hypot(cars[a].x - cars[b].x, cars[a].z - cars[b].z);
        if (!(d > (MOVING_CARS[a].lane === MOVING_CARS[b].lane ? 40 : 3.0))) bad.push(`t=${t}: cars ${a} and ${b} ${d.toFixed(2)} m apart`);
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });

  test('people stay on the pavements and outside the near field', () => {
    const bad = [];
    for (const t of TIMES) for (let i = 0; i < PEOPLE.length; i++) {
      const q = personAt(i, t);
      if (!(q.x < -4.6 || q.x > 5.8)) bad.push(`t=${t}: person ${i} on the road (x ${q.x.toFixed(2)})`);
      if (!(q.z < -7.9)) bad.push(`t=${t}: person ${i} on the near side of the terrace (z ${q.z.toFixed(2)})`);
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });

  test('the phone conversation changes in steps on a fixed cycle; the clock step is capped', () => {
    const seen = new Set(TIMES.map(chatState));
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4]);
    for (const t of [0, 5.1, 9, 23]) expect(chatState(t + CHAT.cycle)).toBe(chatState(t));
    expect(MAX_STEP_S).toBeLessThanOrEqual(0.1);
  });
});

