import assert from 'node:assert/strict';
import { duckAt, hitAt, swimTo } from '../entry/src/main/js/MainAbility/common/pond.js';

assert.equal(hitAt(214, 140), 'orange');
assert.equal(hitAt(220, 230), 'pet');
assert.equal(hitAt(20, 20), '');
assert.equal(hitAt(233, 70), '');

// Test redirection while the duck is already crossing in front of the capybara.
let pose = null;
for (const [x, y] of [[405, 220], [60, 218], [249, 401], [300, 403], [60, 310]]) {
  assert.equal(hitAt(x, y), 'water');
  const trip = swimTo(pose, x, y);
  const start = duckAt(trip, 0);
  if (pose) assert.equal(Math.hypot(start.x - pose.x, start.y - pose.y), 0);
  for (let ms = 0; ms < trip.duration; ms += 16) {
    const point = duckAt(trip, ms);
    assert.ok(Math.hypot(point.x - 233, point.y - 233) < 198);
    assert.ok(point.x < 108 || point.x > 332 || point.y > 363, 'Duck crossed the animal');
    assert.equal(point.done, false);
  }
  const end = duckAt(trip, trip.duration);
  assert.equal(end.done, true);
  assert.ok(Math.hypot(end.x - x, end.y - y) < 16);
  pose = duckAt(trip, trip.duration * 0.42);
}
