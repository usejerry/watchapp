// All positions are in the GT 5's 466-pixel design space. A duck position is its centre.
export const PET_SEQUENCE = [0, 1, 2, 3, 4, 5, 5, 4, 3, 2, 3, 4, 3, 2, 1, 0];

function square(value) {
  return value * value;
}

export function hitAt(x, y) {
  if (!(square(x - 233) + square(y - 233) <= square(233))) return '';
  if (square((x - 214) / 58) + square((y - 140) / 49) <= 1) return 'orange';
  if (square((x - 219) / 115) + square((y - 250) / 91) <= 1 ||
      (x >= 90 && x <= 301 && y >= 291 && y <= 342)) return 'pet';
  if (y >= 174 || (y >= 160 && x >= 315)) return 'water';
  return '';
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(value, high));
}

function poolPoint(x, y) {
  const spread = Math.sqrt(square(195) - square(y - 233));
  return {x: clamp(x, 233 - spread, 233 + spread), y: y};
}

function distance(a, b) {
  return Math.sqrt(square(a.x - b.x) + square(a.y - b.y));
}

function destination(x, y) {
  // Leave room for the duck's body at the bezel and along the capybara's silhouette.
  const front = poolPoint(x, clamp(y, 374, 412));
  const side = x < 215
    ? poolPoint(Math.min(66, x), clamp(y, 184, 326))
    : poolPoint(Math.max(358, x), clamp(y, 184, 343));
  const touch = {x: x, y: y};
  return distance(front, touch) < distance(side, touch) ? front : side;
}

function lane(p) {
  if (p.y >= 373) return 'front';
  return p.x < 215 ? 'left' : 'right';
}

function turns(side) {
  return side === 'left'
    ? [{x: 66, y: 323}, {x: 103, y: 374}]
    : [{x: 368, y: 333}, {x: 343, y: 374}];
}

export function swimTo(previous, x, y) {
  const end = destination(x, y);
  const start = previous || {x: end.x > 233 ? 63 : 405, y: 305};
  const points = [start];
  const startLane = lane(start);
  const endLane = lane(end);
  if (startLane !== endLane) {
    if (startLane !== 'front') {
      const corners = turns(startLane);
      if (start.y < corners[0].y) points.push(corners[0]);
      points.push(corners[1]);
    }
    if (endLane !== 'front') {
      const corners = turns(endLane);
      points.push(corners[1]);
      if (end.y < corners[0].y) points.push(corners[0]);
    }
  }
  points.push(end);
  let length = 0;
  const stops = [0];
  for (let i = 1; i < points.length; i++) {
    length += distance(points[i - 1], points[i]);
    stops.push(length);
  }
  return {points: points, stops: stops, length: length,
    duration: Math.max(180, Math.round(length * 5.4)), wasLeft: !!start.left};
}

export function duckAt(trip, elapsedMs) {
  const t = clamp(elapsedMs / trip.duration, 0, 1);
  const along = trip.length * t * t * (3 - 2 * t);
  const stops = trip.stops;
  let index = 1;
  while (index < stops.length - 1 && stops[index] < along) index++;
  const a = trip.points[index - 1];
  const b = trip.points[index];
  const segment = stops[index] - stops[index - 1];
  const part = segment ? (along - stops[index - 1]) / segment : 0;
  const bob = 1.9 * Math.sin(elapsedMs / 74) * Math.sin(Math.PI * t);
  return {x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part + bob,
    left: Math.abs(b.x - a.x) < 1 ? trip.wasLeft : b.x < a.x, done: t >= 1};
}
