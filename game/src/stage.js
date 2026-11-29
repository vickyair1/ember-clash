// The Sunset Rooftop Dojo: a painted backdrop behind the fighters. Everything
// is drawn from fixed coordinates, so the stage looks identical every frame and
// never distracts from the fighters standing on it.

import { FIELD, PALETTE } from './config.js';

/** Rooftop silhouettes in the distance, darkest first, nearest last. */
const FAR_BUILDINGS = [
  { x: -20, w: 150, h: 210, lit: [18, 52, 96] },
  { x: 130, w: 110, h: 260, lit: [30, 74] },
  { x: 250, w: 170, h: 180, lit: [44, 120] },
  { x: 430, w: 120, h: 300, lit: [22, 88] },
  { x: 560, w: 190, h: 230, lit: [60, 130] },
  { x: 760, w: 120, h: 280, lit: [36, 96] },
  { x: 890, w: 170, h: 200, lit: [52, 110] },
  { x: 1070, w: 130, h: 260, lit: [28, 84] },
  { x: 1210, w: 130, h: 190, lit: [40, 100] },
];

/** Paper lanterns hanging from the dojo eaves, swaying gently. */
const LANTERNS = [
  { x: 120, y: 132, r: 17 },
  { x: 330, y: 118, r: 14 },
  { x: 950, y: 118, r: 14 },
  { x: 1160, y: 132, r: 17 },
];

/** Draw the whole stage: sky, sun, skyline, dojo roof and wooden floor. */
export function drawStage(context, time) {
  const { width, height, groundY } = FIELD;

  // Sunset sky.
  const sky = context.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, groundY);

  // Low sun with a soft halo, riding above the skyline.
  const sunX = width / 2;
  const sunY = 252;
  const halo = context.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255, 214, 106, 0.85)');
  halo.addColorStop(0.5, 'rgba(255, 154, 61, 0.35)');
  halo.addColorStop(1, 'rgba(255, 154, 61, 0)');
  context.fillStyle = halo;
  context.fillRect(sunX - 200, sunY - 200, 400, 400);
  context.fillStyle = PALETTE.sunCore;
  context.beginPath();
  context.arc(sunX, sunY, 62, 0, Math.PI * 2);
  context.fill();

  // Thin drifting clouds, catching the sunset.
  context.fillStyle = 'rgba(255, 190, 140, 0.28)';
  for (let index = 0; index < 3; index += 1) {
    const cx = ((index * 430 + time * 6) % (width + 320)) - 160;
    const cy = 90 + index * 52;
    context.beginPath();
    context.ellipse(cx, cy, 120, 13, 0, 0, Math.PI * 2);
    context.ellipse(cx + 70, cy + 8, 80, 10, 0, 0, Math.PI * 2);
    context.fill();
  }

  // Distant rooftops with lit windows.
  for (let index = 0; index < FAR_BUILDINGS.length; index += 1) {
    const building = FAR_BUILDINGS[index];
    context.fillStyle = PALETTE.farRoof;
    context.fillRect(building.x, groundY - building.h, building.w, building.h);
    context.fillStyle = 'rgba(255, 207, 94, 0.75)';
    for (let w = 0; w < building.lit.length; w += 1) {
      const wx = building.x + 16 + (w % 3) * 34;
      const wy = groundY - building.h + 26 + Math.floor(building.lit[w] / 34) * 34;
      context.fillRect(wx, wy, 12, 16);
    }
  }

  // The dojo's curved roofline across the top of the frame.
  context.fillStyle = PALETTE.nearRoof;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(width, 0);
  context.lineTo(width, 46);
  context.quadraticCurveTo(width * 0.75, 74, width / 2, 58);
  context.quadraticCurveTo(width * 0.25, 74, 0, 46);
  context.closePath();
  context.fill();
  // Roof tiles.
  context.strokeStyle = 'rgba(255, 207, 94, 0.35)';
  context.lineWidth = 2;
  for (let x = 24; x < width; x += 48) {
    context.beginPath();
    context.moveTo(x, 8);
    context.lineTo(x, 52 - Math.sin((x / width) * Math.PI) * 8);
    context.stroke();
  }

  // Paper lanterns swaying from the eaves.
  for (let index = 0; index < LANTERNS.length; index += 1) {
    const lantern = LANTERNS[index];
    const sway = Math.sin(time * 0.9 + index * 1.7) * 4;
    const lx = lantern.x + sway;
    const ly = lantern.y;
    context.strokeStyle = '#1d1226';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(lx, 52);
    context.lineTo(lx, ly - lantern.r);
    context.stroke();
    const glow = context.createRadialGradient(lx, ly, 2, lx, ly, lantern.r * 2);
    glow.addColorStop(0, 'rgba(255, 207, 94, 0.9)');
    glow.addColorStop(1, 'rgba(255, 154, 61, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(lx, ly, lantern.r * 2, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.lantern;
    context.beginPath();
    context.ellipse(lx, ly, lantern.r * 0.72, lantern.r, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e23b2e';
    context.fillRect(lx - lantern.r * 0.72, ly - 3, lantern.r * 1.44, 6);
  }

  // Wooden rooftop floor.
  const floor = context.createLinearGradient(0, groundY, 0, height);
  floor.addColorStop(0, PALETTE.floor);
  floor.addColorStop(1, '#2c1a10');
  context.fillStyle = floor;
  context.fillRect(0, groundY, width, height - groundY);
  context.strokeStyle = PALETTE.floorLine;
  context.lineWidth = 2;
  for (let x = 0; x < width; x += 96) {
    context.beginPath();
    context.moveTo(x, groundY);
    context.lineTo(x - 18, height);
    context.stroke();
  }
  context.fillStyle = 'rgba(255, 126, 61, 0.25)';
  context.fillRect(0, groundY, width, 4);
}
