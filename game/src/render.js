// VERDANT VALE — everything the player sees.
// One job: draw the garden, the gardener with the watering can in hand,
// the HUD, the season calendar and both inventories, and the title /
// day-end / festival screens. Pure drawing: it never changes the world.

import {
  CROPS, cropById, GOAL_COINS, DAYS_TOTAL, DAYS_PER_SEASON, SEASONS,
  SEASON_COLORS, LAYOUT, bedRect, growthStage, STAGE_NAMES,
} from './config.js';
import { seasonOf, dayInSeason, starCropOfSeason, SIDE } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

// --- Crops: one recognisable shape per crop, per growth stage ---

function drawCrop(ctx, crop, stage, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (stage === 0) {
    // Seeds: three dots in the furrow.
    ctx.fillStyle = '#e8dcc3';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath(); ctx.arc(dx, 0, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: two small leaves.
    ctx.fillStyle = crop.sprout;
    for (const dx of [-8, 8]) {
      ctx.beginPath(); ctx.ellipse(dx, -4, 6, 10, dx > 0 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 2) {
    // Growing: a mid-size plant, no fruit yet.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(0, -12, 0, -18); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, rot] of [[-12, -10, -0.7], [12, -10, 0.7], [0, -20, 0]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 9, 5, rot, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Mature: full plant plus its fruit — the payoff, visible at a glance.
    ctx.fillStyle = crop.leaf;
    if (crop.id === 'lettuce') {
      for (const [dx, dy, r] of [[-10, -6, 12], [10, -6, 12], [0, -14, 14], [0, -2, 12]]) {
        ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(0, -10, 7, 0, Math.PI * 2); ctx.fill();
    } else if (crop.id === 'carrot') {
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
      for (const dx of [-8, 0, 8]) {
        ctx.beginPath(); ctx.moveTo(dx, 0); ctx.lineTo(dx * 1.4, -18); ctx.stroke();
      }
      ctx.fillStyle = crop.fruit;
      for (const dx of [-8, 0, 8]) {
        ctx.beginPath(); ctx.moveTo(dx - 5, 0); ctx.lineTo(dx + 5, 0); ctx.lineTo(dx, 12); ctx.closePath(); ctx.fill();
      }
    } else if (crop.id === 'tomato') {
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.quadraticCurveTo(-6, -10, 0, -20); ctx.stroke();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(-10, -8, 9, 5, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(11, -12, 9, 5, 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-8, 2], [8, -2], [0, 8]]) {
        ctx.beginPath(); ctx.arc(dx, dy, 7, 0, Math.PI * 2); ctx.fill();
      }
    } else if (crop.id === 'pumpkin') {
      ctx.fillStyle = crop.leaf;
      for (const [dx, dy, rot] of [[-14, -8, -0.6], [14, -8, 0.6], [0, -14, 0]]) {
        ctx.beginPath(); ctx.ellipse(dx, dy, 11, 6, rot, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(0, 2, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b85c14'; ctx.lineWidth = 2;
      for (const dx of [-7, 0, 7]) {
        ctx.beginPath(); ctx.moveTo(dx, -9); ctx.quadraticCurveTo(dx * 1.3, 2, dx, 13); ctx.stroke();
      }
    } else {
      // Moonmelon: pale melon with a crescent mark.
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(-12, -10, 10, 5, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(12, -10, 10, 5, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5fa88a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(-3, 0, 8, 0.3, Math.PI * 1.1); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBed(ctx, world, i) {
  const col = i % LAYOUT.cols;
  const row = Math.floor(i / LAYOUT.cols);
  const r = bedRect(col, row);
  const bed = world.beds[i];
  // Soil: dark when watered, pale and cracked when dry.
  const soil = bed.wilted ? '#8a6b4a' : bed.water > 0 ? '#5e3d24' : '#a9805a';
  ctx.fillStyle = '#7a5230';
  rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
  ctx.fill();
  ctx.fillStyle = soil;
  rr(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (const fy of [r.y + 52, r.y + 104, r.y + 152]) {
    ctx.beginPath(); ctx.moveTo(r.x + 10, fy); ctx.lineTo(r.x + r.w - 10, fy); ctx.stroke();
  }
  // Drought cracks on dry beds with a crop (or a wilted one) — drawn
  // under the crop so the plants sit on top. Dry soil must read as
  // parched at a glance, not just paler: dark, thick, jagged cracks
  // across every dry bed (v2: the v1 shot had cracks only on empty
  // beds, so a drought day full of crops showed none). Empty beds stay
  // crack-free so the Day 1 title screen does not look ruined already.
  if (bed.water === 0 && (bed.crop || bed.wilted)) {
    ctx.strokeStyle = 'rgba(52,28,10,0.8)';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    for (const pts of [
      [[28, 44], [58, 74], [44, 108], [66, 138]],
      [[150, 40], [128, 78], [146, 112]],
      [[96, 150], [118, 122], [104, 92]],
      [[170, 140], [150, 112], [168, 84]],
    ]) {
      ctx.beginPath();
      ctx.moveTo(r.x + pts[0][0], r.y + pts[0][1]);
      for (const [px, py] of pts.slice(1)) ctx.lineTo(r.x + px, r.y + py);
      ctx.stroke();
    }
  }
  // Moisture dots when watered.
  if (bed.water > 0) {
    ctx.fillStyle = 'rgba(90,160,255,0.5)';
    for (const [dx, dy] of [[30, 40], [160, 70], [90, 130], [150, 150]]) {
      ctx.beginPath(); ctx.arc(r.x + dx, r.y + dy, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (bed.wilted) {
    ctx.strokeStyle = '#5c4632';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(r.x + r.w / 2, r.y + 90); ctx.lineTo(r.x + r.w / 2 - 14, r.y + 60); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r.x + r.w / 2, r.y + 90); ctx.lineTo(r.x + r.w / 2 + 16, r.y + 62); ctx.stroke();
    text(ctx, 'WILTED — click to clear', r.x + r.w / 2, r.y + 34, 13, '#ffe1b0', 'bold', 'center');
    return;
  }
  if (bed.crop) {
    const crop = cropById(bed.crop);
    const stage = growthStage(bed.progress);
    // Four plants per bed, slightly larger — the beds must read as dense
    // and varied even shrunk to the contact-sheet cell (v2: was three
    // plants at scale 1.15, which thinned out at small size).
    for (const px of [r.x + 34, r.x + 80, r.x + 126, r.x + 172]) {
      drawCrop(ctx, crop, stage, px, r.y + 108, 1.25);
    }
    // Stage label + crop name, always readable. At Ready the badge says
    // it, so the label is just the crop name (a long name + "· Ready!"
    // would run under the badge).
    const label = stage === 3 ? crop.name : `${crop.name} · ${STAGE_NAMES[stage]}`;
    text(ctx, label, r.x + 12, r.y + 24, 13, '#fff', 'bold');
    if (stage === 3) {
      ctx.fillStyle = '#ffd94d';
      rr(ctx, r.x + r.w - 78, r.y + 8, 66, 22, 11);
      ctx.fill();
      text(ctx, 'READY!', r.x + r.w - 45, r.y + 24, 13, '#5b3a00', 'bold', 'center');
    }
    if (bed.water === 0 && stage < 3) {
      text(ctx, 'needs water', r.x + r.w - 12, r.y + r.h - 12, 12, '#ffe1b0', 'bold', 'right');
    }
  } else {
    text(ctx, 'empty bed — click to plant', r.x + r.w / 2, r.y + 92, 13, 'rgba(255,255,255,0.75)', 'bold', 'center');
  }
  // Aphids: black dots + a red warning bubble.
  if (bed.pest) {
    ctx.fillStyle = '#1c1c1c';
    for (const [dx, dy] of [[40, 60], [60, 76], [150, 60], [130, 84], [95, 66]]) {
      ctx.beginPath(); ctx.arc(r.x + dx, r.y + dy, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#d93829';
    ctx.beginPath(); ctx.arc(r.x + r.w - 22, r.y + 44, 14, 0, Math.PI * 2); ctx.fill();
    text(ctx, '!', r.x + r.w - 22, r.y + 49, 16, '#fff', 'bold', 'center');
    text(ctx, 'APHIDS — click to shoo', r.x + r.w / 2, r.y + r.h - 12, 12, '#ffb3ab', 'bold', 'center');
  }
}

function drawGardener(ctx, world) {
  const p = world.player;
  const bob = p.moving ? Math.sin(world.time * 10) * 2 : 0;
  // scale lets a staged shot make the gardener a visible hero instead of
  // a speck half-hidden behind a bed (v2 cover); play mode leaves it 1.
  const s = p.scale || 1;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.scale(s, s);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 16, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Legs (blue overalls), body (red shirt), head, straw hat.
  ctx.fillStyle = '#3a5a8c';
  ctx.fillRect(-8, 2, 7, 14);
  ctx.fillRect(1, 2, 7, 14);
  ctx.fillStyle = '#c0392b';
  rr(ctx, -11, -14, 22, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -20, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c832';
  ctx.beginPath(); ctx.ellipse(0, -24, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -26, 8, Math.PI, 0); ctx.fill();
  // The watering can, always in hand: grey-blue can with a spout, tilted
  // forward while watering, with droplets falling from the spout.
  const cx = p.dir * 16;
  ctx.save();
  ctx.translate(cx, -6);
  ctx.rotate(p.watering > 0 ? p.dir * -0.5 : p.dir * -0.08);
  ctx.fillStyle = '#7fa8c9';
  rr(ctx, -9, -8, 18, 14, 4);
  ctx.fill();
  ctx.strokeStyle = '#5d87a8';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(p.dir * 9, -4); ctx.lineTo(p.dir * 20, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-9, -6); ctx.quadraticCurveTo(-16, -8, -14, 2); ctx.stroke();
  ctx.restore();
  if (p.watering > 0) {
    ctx.fillStyle = '#5aa0ff';
    for (let k = 0; k < 5; k++) {
      const t = (world.time * 3 + k * 0.2) % 1;
      ctx.beginPath();
      ctx.arc(cx + p.dir * (20 + t * 14), 4 + t * 26, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPondAndShed(ctx, world) {
  const pond = LAYOUT.pond;
  ctx.fillStyle = '#4aa3df';
  rr(ctx, pond.x, pond.y, pond.w, pond.h, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(pond.x + 70, pond.y + 22, 46, 8, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(pond.x + 150, pond.y + 22, 34, 6, 0, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'POND — click to refill can', pond.x + pond.w / 2, pond.y + 27, 13, '#083a5e', 'bold', 'center');
  const shed = LAYOUT.shed;
  ctx.fillStyle = '#8a5a2b';
  rr(ctx, shed.x, shed.y, shed.w, shed.h, 8);
  ctx.fill();
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(shed.x + 14, shed.y + 8, 60, 28);
  text(ctx, 'TOOL SHED · compost corner', shed.x + 88, shed.y + 28, 13, '#ffe9c4', 'bold');
  if (world.scarecrow) {
    // Scarecrow standing guard at the garden's bottom edge.
    ctx.strokeStyle = '#6e4520';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(64, 706); ctx.lineTo(64, 756); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(44, 722); ctx.lineTo(84, 722); ctx.stroke();
    ctx.fillStyle = '#d97b29';
    ctx.beginPath(); ctx.arc(64, 712, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8c832';
    ctx.beginPath(); ctx.ellipse(64, 706, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'SCARECROW — crows keep away', 92, 736, 13, '#5b3a00', 'bold');
  }
}

// --- Top bar ---

function drawTopBar(ctx, world) {
  ctx.fillStyle = '#1e4d2b';
  ctx.fillRect(0, 0, 1280, LAYOUT.topBarH);
  text(ctx, 'VERDANT VALE', 20, 36, 22, '#ffe9a8');
  const season = seasonOf(world.day);
  const dispDay = Math.min(world.day, DAYS_TOTAL);
  const weatherIcon = { sunny: '☀', cloudy: '☁', rain: '☂', drought: '🔥' }[world.weather] || '☀';
  text(ctx, `Day ${dispDay}/${DAYS_TOTAL} · ${SEASONS[season]} ${dayInSeason(dispDay)}/7 · ${weatherIcon} ${world.weather}`, 250, 35, 16, '#eaf7e4');
  // Coins with a progress bar to the festival goal.
  text(ctx, `Coins ${world.coins}/${GOAL_COINS}`, 640, 35, 16, '#ffd94d');
  ctx.fillStyle = '#0f2f18';
  rr(ctx, 800, 18, 150, 20, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  const frac = Math.min(1, world.coins / GOAL_COINS);
  if (frac > 0) { rr(ctx, 800, 18, Math.max(20, 150 * frac), 20, 10); ctx.fill(); }
  text(ctx, `${Math.round(frac * 100)}%`, 958, 35, 14, '#eaf7e4');
  // Energy and water-can meters.
  text(ctx, `Energy ${world.energy}/20`, 1010, 24, 13, '#eaf7e4');
  ctx.fillStyle = '#0f2f18'; ctx.fillRect(1010, 30, 110, 8);
  ctx.fillStyle = '#7ed957'; ctx.fillRect(1010, 30, 110 * (world.energy / 20), 8);
  text(ctx, `Can ${world.can}/10`, 1140, 24, 13, '#bfe3ff');
  ctx.fillStyle = '#0f2f18'; ctx.fillRect(1140, 30, 110, 8);
  ctx.fillStyle = '#5aa0ff'; ctx.fillRect(1140, 30, 110 * (world.can / 10), 8);
}

// --- Sidebar: calendar, seeds, harvest, controls ---

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = '#f7f3e8';
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = '#1e4d2b';
  ctx.fillRect(x, y, w, 30);
  text(ctx, title, x + 12, y + 21, 14, '#ffe9a8');
}

function drawCalendar(ctx, world) {
  const x = SIDE.x;
  const y = 64;
  panel(ctx, x, y, SIDE.w, 188, 'SEASON CALENDAR — 4 seasons × 7 days');
  const season = seasonOf(world.day);
  for (let s = 0; s < 4; s++) {
    const ry = y + 40 + s * 38;
    text(ctx, SEASONS[s], x + 12, ry + 15, 13, SEASON_COLORS[s] === '#f2b705' ? '#8a6d00' : '#1e4d2b');
    const star = starCropOfSeason(s);
    text(ctx, `★ ${star ? star.name : ''}`, x + 12, ry + 31, 11, '#8a6d00');
    for (let d = 0; d < 7; d++) {
      const dayNum = s * 7 + d + 1;
      const cx = x + 92 + d * 39;
      const isPast = dayNum < world.day;
      const isToday = dayNum === world.day;
      ctx.fillStyle = isToday ? '#ffd94d' : isPast ? '#7ec850' : '#e3ddc8';
      rr(ctx, cx, ry, 35, 32, 6);
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#8a6d00'; ctx.lineWidth = 2.5;
        rr(ctx, cx, ry, 35, 32, 6); ctx.stroke();
      }
      text(ctx, String(d + 1), cx + 17, ry + 22, 13, isPast || isToday ? '#1e3d1e' : '#6b6350', 'bold', 'center');
      if (s === 3 && d === 6) text(ctx, '🎪', cx + 17, ry + 12, 10, '#000', 'bold', 'center');
    }
    if (s === season) {
      ctx.strokeStyle = '#1e4d2b'; ctx.lineWidth = 2;
      rr(ctx, x + 4, ry - 2, SIDE.w - 8, 36, 8); ctx.stroke();
    }
  }
}

function drawSeedPanel(ctx, world) {
  const x = SIDE.x;
  const y = 260;
  panel(ctx, x, y, SIDE.w, 188, 'SEEDS — click a row to select, + to buy');
  const season = seasonOf(world.day);
  CROPS.forEach((crop, idx) => {
    const ry = SIDE.seedRows.y0 + idx * SIDE.seedRows.h;
    const selected = world.selected === crop.id;
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, x + 6, ry - 4, SIDE.w - 12, 28, 7);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(x + 24, ry + 10, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${idx + 1} ${crop.name}`, x + 40, ry + 15, 14, '#1e3d1e');
    text(ctx, `${crop.days}d → ${crop.sell}c`, x + 190, ry + 15, 13, '#5b6b52');
    if (crop.starSeason === season) text(ctx, '★×2', x + 262, ry + 15, 12, '#b8860b', 'bold');
    text(ctx, `×${world.seeds[crop.id] || 0}`, x + 348, ry + 15, 14, '#1e3d1e', 'bold', 'right');
    ctx.fillStyle = '#1e4d2b';
    rr(ctx, SIDE.seedRows.buyX0, ry - 2, 60, 24, 6);
    ctx.fill();
    text(ctx, `+ ${crop.seedCost}c`, SIDE.seedRows.buyX0 + 30, ry + 15, 12, '#fff', 'bold', 'center');
  });
}

function drawHarvestPanel(ctx, world) {
  const x = SIDE.x;
  const y = 456;
  panel(ctx, x, y, SIDE.w, 170, 'HARVEST BASKET — sold automatically at dusk');
  const season = seasonOf(world.day);
  let total = 0;
  CROPS.forEach((crop, idx) => {
    const ry = y + 40 + idx * 22;
    const n = world.basket[crop.id] || 0;
    total += n;
    const value = n * crop.sell * (crop.starSeason === season ? 2 : 1);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(x + 24, ry + 4, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, x + 40, ry + 9, 13, '#1e3d1e');
    text(ctx, `×${n}`, x + 200, ry + 9, 13, '#1e3d1e', 'bold');
    text(ctx, n ? `${value}c tonight${crop.starSeason === season ? ' (★×2)' : ''}` : '—', x + 250, ry + 9, 13, '#5b6b52');
  });
  text(ctx, `Basket total: ${total} crop${total === 1 ? '' : 's'} waiting for dusk`, x + 12, y + 160, 12, '#5b6b52');
}

function drawControls(ctx, world) {
  const x = SIDE.x;
  const y = 628;
  panel(ctx, x, y, SIDE.w, 156, 'GOAL — 600 coins by the Harvest Festival');
  text(ctx, world.scarecrow ? 'Scarecrow: BUILT ✓' : 'Scarecrow: not built (40c)', x + 12, y + 52, 13, '#1e3d1e');
  text(ctx, `Harvested: ${world.stats.harvested} · Planted: ${world.stats.planted} · Watered: ${world.stats.watered}`, x + 12, y + 72, 12, '#5b6b52');
  const eb = SIDE.endDayBtn;
  ctx.fillStyle = '#1e4d2b';
  rr(ctx, eb.x, eb.y, eb.w, eb.h, 8);
  ctx.fill();
  text(ctx, 'END DAY  (N)', eb.x + eb.w / 2, eb.y + 28, 15, '#ffe9a8', 'bold', 'center');
  const sb = SIDE.scarecrowBtn;
  ctx.fillStyle = world.scarecrow ? '#7a8a7a' : '#b8860b';
  rr(ctx, sb.x, sb.y, sb.w, sb.h, 8);
  ctx.fill();
  text(ctx, 'SCARECROW (B)', sb.x + sb.w / 2, sb.y + 28, 13, '#fff', 'bold', 'center');
  // The latest log line only, below the buttons, truncated to the panel —
  // two lines ran under the buttons and overlapped them.
  const latest = world.log[world.log.length - 1] || '';
  const shown = latest.length > 46 ? latest.slice(0, 45) + '…' : latest;
  text(ctx, shown, x + 12, y + 136, 12, '#3d4a3d');
}

// --- Overlays ---

function overlay(ctx, title, lines, foot) {
  ctx.fillStyle = 'rgba(10,30,15,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#f7f3e8';
  rr(ctx, 340, 170, 600, 440, 16);
  ctx.fill();
  text(ctx, title, 640, 240, 34, '#1e4d2b', 'bold', 'center');
  lines.forEach((line, i) => {
    text(ctx, line, 640, 300 + i * 34, 17, '#3d4a3d', 'bold', 'center');
  });
  text(ctx, foot, 640, 560, 15, '#8a6d00', 'bold', 'center');
}

function drawTitle(ctx, world) {
  overlay(ctx, 'VERDANT VALE', [
    'Tend 12 beds through four seasons.',
    'Plant · Water · Harvest — earn 600 coins',
    'by the Harvest Festival on Day 28.',
    '',
    'WASD move · Click a bed to plant / water / harvest',
    '1–5 select seed · B buy seed · R refill can at pond',
    'Space water · E harvest · N end the day',
  ], 'Press ENTER to start gardening');
}

function drawSummary(ctx, world) {
  const s = world.summary || {};
  const lines = [
    `Day ${world.day - 1} is done — ${SEASONS[seasonOf(Math.max(1, world.day - 1))]} continues.`,
    s.grew ? `${s.grew} crop${s.grew > 1 ? 's' : ''} grew overnight.` : 'Nothing grew — dry beds do not grow.',
    s.sold ? `Sold the basket for ${s.sold} coins.` : 'Basket was empty — nothing sold.',
    s.stolen ? `A crow stole a ripe ${s.stolen}! (Build a scarecrow — B)` : '',
    s.wilted ? `${s.wilted} bed${s.wilted > 1 ? 's' : ''} wilted from thirst.` : '',
    s.pests ? `Aphids are eating ${s.pests} bed${s.pests > 1 ? 's' : ''} — click them to shoo.` : '',
    `Tomorrow: ${s.tomorrow || world.weather}. Coins: ${world.coins}/${GOAL_COINS}.`,
  ].filter((l) => l !== '');
  overlay(ctx, `Night ${world.day - 1} — Day ${world.day} dawns`, lines, 'Press ENTER to keep gardening');
}

function drawFestival(ctx, world) {
  const f = world.festival;
  const lines = f.won ? [
    `You banked ${f.coins} coins — past the 600 goal!`,
    'The vale feasts on your harvest tonight.',
    '',
    `Planted ${world.stats.planted} · Watered ${world.stats.watered} · Harvested ${world.stats.harvested}`,
    `Coins earned from sales: ${world.stats.earned}`,
  ] : [
    `You banked ${f.coins} coins — short of the 600 goal.`,
    'The festival still comes, but the tables are thin.',
    '',
    `Planted ${world.stats.planted} · Watered ${world.stats.watered} · Harvested ${world.stats.harvested}`,
    'Tip: plant the season star crop — it sells for double.',
  ];
  overlay(ctx, f.won ? '🎪 HARVEST FESTIVAL — YOU WIN!' : '🎪 HARVEST FESTIVAL', lines, 'Press ENTER to garden again');
}

// --- Main draw ---

export function drawWorld(ctx, world) {
  // Grass.
  ctx.fillStyle = '#79b657';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let gy = 70; gy < 800; gy += 46) {
    for (let gx = ((gy / 46) % 2) * 40; gx < 1280; gx += 80) {
      ctx.fillRect(gx, gy, 26, 4);
    }
  }
  drawTopBar(ctx, world);
  drawPondAndShed(ctx, world);
  for (let i = 0; i < world.beds.length; i++) drawBed(ctx, world, i);
  drawGardener(ctx, world);
  drawCalendar(ctx, world);
  drawSeedPanel(ctx, world);
  drawHarvestPanel(ctx, world);
  drawControls(ctx, world);
  if (world.mode === 'title') drawTitle(ctx, world);
  else if (world.mode === 'summary') drawSummary(ctx, world);
  else if (world.mode === 'festival') drawFestival(ctx, world);
  else if (world.mode === 'paused') {
    overlay(ctx, 'PAUSED', ['The garden waits for you.'], 'Press P to resume');
  }
}
