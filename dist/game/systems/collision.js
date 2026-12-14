import {dormBlocked} from '../data/dorm-layout.js';
import {classroomBlocked} from '../data/classroom-layout.js';
import {artroomBlocked} from '../data/artroom-layout.js';
import {stadiumBlocked} from '../data/stadium-layout.js';
import {laundryBlocked} from '../data/laundry-layout.js';
import {danxinBlocked} from '../data/danxin-layout.js';

export function moveAlong(position, dx, dy, distance, isBlocked) {
  const steps = Math.max(1, Math.ceil(distance / .75));
  const step = distance / steps;
  for (let i = 0; i < steps; i++) {
    if (!isBlocked(position.x + dx * step, position.y)) position.x += dx * step;
    if (!isBlocked(position.x, position.y + dy * step)) position.y += dy * step;
  }
}

export function indoorBlocked(room, x, y) {
  if (room === 'dorm') return dormBlocked(x, y);
  if (room === 'artroom') return artroomBlocked(x, y);
  if (room === 'class') return classroomBlocked(x, y);
  if (room === 'football') return stadiumBlocked(x, y);
  if (room === 'wash') return laundryBlocked(x, y);
  if (room === 'danxin') return danxinBlocked(x, y);
  if (x < 12 || x > 88 || y < 38 || y > 93) return true;
  if (room === 'pond') return y < 61 && (x < 37 || x > 61);
  if (room === 'court') return false;
  if (room === 'library') return ((x < 33 || x > 75) && y > 54 && y < 83) || (x > 64 && y < 48);
  if (room === 'canteen') return (x < 29 || x > 72) && y > 45 && y < 84;
  return [29, 43, 57, 72].some(cx => Math.abs(x - cx) < 5) && [53, 65, 81].some(cy => Math.abs(y - cy) < 5);
}

