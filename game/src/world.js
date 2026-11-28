// world.js — the scrolling world Tom runs through: parallax sky, barn and
// kitchen scenery, falling autumn leaves, and the spawner that lays down
// obstacles, corn trails, pumpkin pie and haystack hide spots. The stage
// sets the scenery and the danger mix; distance sets the speed.
import { GROUND_Y, VIEW_W, VIEW_H, OBSTACLES, PICKUPS, stageFor } from './config.js';
import { range, pick, chance } from './random.js';

const STAGE_TABLES = {
  0: ['fence', 'fence', 'bale', 'bale', 'pin'],
  1: ['fence', 'bale', 'pin', 'pin', 'knife', 'shelf'],
  2: ['oven', 'oven', 'knife', 'knife', 'pin', 'shelf', 'bale'],
};

export class World {
  constructor(rng) {
    this.rng = rng;
    this.reset();
  }

  reset() {
    this.distance = 0;
    this.speed = 265;
    this.obstacles = [];
    this.pickups = [];
    this.haystacks = [];
    this.leaves = [];
    this.nextSpawnIn = 600;
    this.nextHayX = VIEW_W + 900;
    for (let i = 0; i < 14; i++) {
      this.leaves.push({ x: this.rng() * VIEW_W, y: this.rng() * VIEW_H * 0.7, s: range(this.rng, 3, 7), v: range(this.rng, 20, 55), ph: this.rng() * 6 });
    }
  }

  stageIndex() {
    if (this.distance < 400) return 0;
    if (this.distance < 800) return 1;
    return 2;
  }

  update(dt) {
    const stage = stageFor(this.distance);
    this.speed = stage.speed;
    this.distance += (this.speed * dt) / 10; // 10 px ~ 1 metre at stage speed
    const dx = this.speed * dt;
    for (const o of this.obstacles) o.x -= dx;
    for (const p of this.pickups) p.x -= dx;
    for (const h of this.haystacks) h.x -= dx;
    this.obstacles = this.obstacles.filter((o) => o.x > -220);
    this.pickups = this.pickups.filter((p) => p.x > -60);
    this.haystacks = this.haystacks.filter((h) => h.x > -140);
    for (const l of this.leaves) {
      l.x -= (dx * 0.25 + l.v * dt * 0.4);
      l.y += l.v * dt;
      l.ph += dt * 2;
      if (l.y > VIEW_H || l.x < -10) {
        l.x = VIEW_W + range(this.rng, 0, 120);
        l.y = range(this.rng, -30, 60);
      }
    }
    this.nextSpawnIn -= dx;
    this.nextHayX -= dx;
    if (this.nextSpawnIn <= 0) this.spawn();
    if (this.nextHayX <= 0) {
      this.haystacks.push({ x: VIEW_W + 120, y: GROUND_Y, w: 92, h: 74 });
      this.nextHayX = range(this.rng, 2600, 4200);
    }
  }

  spawn() {
    const si = this.stageIndex();
    const stage = stageFor(this.distance);
    const type = pick(this.rng, STAGE_TABLES[si]);
    const def = OBSTACLES[type];
    const x = VIEW_W + 120;
    if (type === 'knife') {
      this.obstacles.push({ type, x, y: -140, w: def.w, h: def.h, vy: 0, falling: true, landed: false, passed: false });
    } else if (type === 'shelf') {
      this.obstacles.push({ type, x, y: GROUND_Y - 150, w: def.w, h: def.h, passed: false });
    } else {
      this.obstacles.push({ type, x, y: GROUND_Y - def.h, w: def.w, h: def.h, passed: false });
    }
    // A corn trail sometimes follows an easy obstacle; pie and golden
    // feathers are rarer and sit in the open on purpose.
    if (chance(this.rng, 0.55)) {
      const n = 3 + Math.floor(this.rng() * 3);
      const baseY = chance(this.rng, 0.5) ? GROUND_Y - 52 : GROUND_Y - 150;
      for (let i = 0; i < n; i++) {
        this.pickups.push({ kind: 'corn', x: x + 90 + i * 34, y: baseY, taken: false });
      }
    } else if (chance(this.rng, 0.22)) {
      this.pickups.push({ kind: 'pie', x: x + 130, y: GROUND_Y - 60, taken: false });
    } else if (chance(this.rng, 0.1)) {
      this.pickups.push({ kind: 'golden', x: x + 130, y: GROUND_Y - 170, taken: false });
    }
    this.nextSpawnIn = range(this.rng, stage.gapMin, stage.gapMax);
  }

  updateFalling(dt) {
    for (const o of this.obstacles) {
      if (o.type === 'knife' && o.falling) {
        o.vy += 2600 * dt;
        o.y += o.vy * dt;
        if (o.y >= GROUND_Y - o.h) {
          o.y = GROUND_Y - o.h;
          o.falling = false;
          o.landed = true;
          o.landTimer = 1.1;
        }
      } else if (o.type === 'knife' && o.landed) {
        o.landTimer -= dt;
      }
    }
    this.obstacles = this.obstacles.filter((o) => !(o.type === 'knife' && o.landed && o.landTimer <= 0));
  }

  drawBackground(ctx, time) {
    const si = this.stageIndex();
    const stage = stageFor(this.distance);
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#ffd9a0');
    sky.addColorStop(0.55, stage.sky);
    sky.addColorStop(1, '#e8833a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Sun and slow clouds.
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(820, 84, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 214, 0.75)';
    const cloudX = ((time * 6 - this.distance * 0.05) % 1100 + 1100) % 1100 - 80;
    for (const [cx, cy, s] of [[cloudX, 70, 1], [cloudX + 420, 120, 0.7], [cloudX + 760, 55, 0.85]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 30 * s, cy + 6, 38 * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant silhouettes: barn, trees, then kitchen rooftops in stage 3.
    ctx.fillStyle = si === 2 ? 'rgba(94, 46, 20, 0.55)' : 'rgba(122, 74, 34, 0.5)';
    const par = (this.distance * 0.35) % 480;
    if (si === 2) {
      for (let i = -1; i < 3; i++) {
        const bx = i * 480 - par + 60;
        ctx.fillRect(bx, 300, 150, 152);
        ctx.beginPath();
        ctx.moveTo(bx - 12, 300);
        ctx.lineTo(bx + 75, 258);
        ctx.lineTo(bx + 162, 300);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(bx + 110, 268, 16, 40);
      }
    } else {
      for (let i = -1; i < 3; i++) {
        const bx = i * 480 - par + 40;
        ctx.fillRect(bx, 330, 120, 122);
        ctx.beginPath();
        ctx.moveTo(bx - 10, 330);
        ctx.lineTo(bx + 60, 288);
        ctx.lineTo(bx + 130, 330);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(bx + 84, 296, 14, 34);
      }
      for (let i = 0; i < 6; i++) {
        const tx = ((i * 173 - this.distance * 0.5) % 1100 + 1100) % 1100 - 60;
        ctx.fillStyle = 'rgba(93, 52, 24, 0.6)';
        ctx.beginPath();
        ctx.arc(tx, 380, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(tx - 5, 380, 10, 72);
      }
    }

    // Fence posts scrolling past, then the ground.
    ctx.fillStyle = '#6b4423';
    const fenceOff = (this.distance * 10) % 96;
    for (let x = -fenceOff; x < VIEW_W; x += 96) {
      ctx.fillRect(x, GROUND_Y - 46, 8, 46);
      if (si < 2) {
        ctx.fillRect(x - 44, GROUND_Y - 40, 96, 5);
        ctx.fillRect(x - 44, GROUND_Y - 24, 96, 5);
      }
    }
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
    // Ground speckles for speed feel.
    ctx.fillStyle = 'rgba(255, 220, 150, 0.35)';
    const gOff = (this.distance * 10) % 64;
    for (let x = -gOff; x < VIEW_W; x += 64) {
      ctx.fillRect(x, GROUND_Y + 26, 22, 3);
      ctx.fillRect(x + 30, GROUND_Y + 62, 16, 3);
    }

    // Falling leaves.
    for (const l of this.leaves) {
      ctx.fillStyle = l.s > 5 ? '#d95d39' : '#e9c46a';
      ctx.save();
      ctx.translate(l.x + Math.sin(l.ph) * 8, l.y);
      ctx.rotate(Math.sin(l.ph) * 0.7);
      ctx.fillRect(-l.s / 2, -l.s / 2, l.s, l.s * 0.7);
      ctx.restore();
    }
  }

  drawObstacles(ctx) {
    for (const h of this.haystacks) this.drawHaystack(ctx, h);
    for (const o of this.obstacles) {
      if (o.type === 'fence') this.drawFence(ctx, o);
      else if (o.type === 'bale') this.drawBale(ctx, o);
      else if (o.type === 'oven') this.drawOven(ctx, o);
      else if (o.type === 'knife') this.drawKnife(ctx, o);
      else if (o.type === 'pin') this.drawPin(ctx, o);
      else if (o.type === 'shelf') this.drawShelf(ctx, o);
    }
    for (const p of this.pickups) {
      if (p.taken) continue;
      if (p.kind === 'corn') this.drawCorn(ctx, p);
      else if (p.kind === 'pie') this.drawPie(ctx, p);
      else this.drawGolden(ctx, p);
    }
  }

  drawHaystack(ctx, h) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.moveTo(h.x, h.y);
    ctx.lineTo(h.x + 14, h.y - 58);
    ctx.lineTo(h.x + 46, h.y - 74);
    ctx.lineTo(h.x + 78, h.y - 58);
    ctx.lineTo(h.x + 92, h.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a87c22';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(h.x + 16 + i * 14, h.y - 8);
      ctx.lineTo(h.x + 22 + i * 12, h.y - 52);
      ctx.stroke();
    }
    ctx.fillStyle = '#2b1808';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDE ↓', h.x + 46, h.y - 84);
  }

  drawFence(ctx, o) {
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(o.x, o.y, 6, o.h);
    ctx.fillRect(o.x + o.w - 6, o.y, 6, o.h);
    ctx.fillRect(o.x - 4, o.y + 8, o.w + 8, 8);
    ctx.fillRect(o.x - 4, o.y + 32, o.w + 8, 8);
    ctx.fillStyle = '#93592e';
    ctx.fillRect(o.x - 4, o.y + 8, o.w + 8, 3);
  }

  drawBale(ctx, o) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2, o.y + o.h / 2, o.h / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a87c22';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2, o.y + o.h / 2, o.h / 2 - 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2, o.y + o.h / 2, o.h / 2 - 15, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawOven(ctx, o) {
    // The big kitchen oven: black iron, a glowing door, a chimney puff.
    ctx.fillStyle = '#4a4a55';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#33333d';
    ctx.fillRect(o.x, o.y, o.w, 12);
    ctx.fillStyle = '#ff7b00';
    ctx.beginPath();
    ctx.roundRect(o.x + 14, o.y + 34, o.w - 28, 46, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.roundRect(o.x + 20, o.y + 40, o.w - 40, 34, 4);
    ctx.fill();
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(o.x + 8, o.y + 92, o.w - 16, 6);
    ctx.fillStyle = '#c1272d';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', o.x + o.w / 2, o.y - 10);
    ctx.fillStyle = 'rgba(255, 123, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y + 57, o.w / 2 + 12, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawKnife(ctx, o) {
    ctx.save();
    ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
    ctx.rotate(o.falling ? 0.5 : 0.12);
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath();
    ctx.moveTo(-8, -48);
    ctx.lineTo(8, -48);
    ctx.lineTo(2, 18);
    ctx.lineTo(-8, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9fb2c8';
    ctx.fillRect(-8, -48, 4, 66);
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(-8, 18, 16, 26);
    ctx.fillStyle = '#c1272d';
    ctx.fillRect(-8, 18, 16, 4);
    ctx.restore();
    if (o.falling) {
      ctx.fillStyle = '#c1272d';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', o.x + o.w / 2, o.y - 8);
    }
  }

  drawPin(ctx, o) {
    ctx.fillStyle = '#b08954';
    ctx.beginPath();
    ctx.roundRect(o.x, o.y, o.w, o.h, 12);
    ctx.fill();
    ctx.fillStyle = '#8a6a3b';
    ctx.fillRect(o.x - 8, o.y + 4, 10, o.h - 8);
    ctx.fillRect(o.x + o.w - 2, o.y + 4, 10, o.h - 8);
  }

  drawShelf(ctx, o) {
    // A low kitchen shelf: slide under it, do not jump into it.
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(o.x, o.y + 96, o.w, 10);
    ctx.fillRect(o.x + 6, o.y + 106, 8, GROUND_Y - (o.y + 106));
    ctx.fillRect(o.x + o.w - 14, o.y + 106, 8, GROUND_Y - (o.y + 106));
    for (let i = 0; i < 3; i++) {
      const px = o.x + 14 + i * 36;
      ctx.fillStyle = ['#b3392e', '#3e5c76', '#c97b2d'][i];
      ctx.beginPath();
      ctx.moveTo(px, o.y + 96);
      ctx.lineTo(px + 6, o.y + 62);
      ctx.lineTo(px + 24, o.y + 62);
      ctx.lineTo(px + 30, o.y + 96);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#2b1808';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('SLIDE ↓', o.x + o.w / 2, o.y - 8);
  }

  drawCorn(ctx, p) {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 9, 14, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9a319';
    ctx.beginPath();
    ctx.ellipse(p.x - 3, p.y, 3, 10, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fb069';
    ctx.fillRect(p.x - 2, p.y + 12, 4, 8);
  }

  drawPie(ctx, p) {
    ctx.fillStyle = '#c97b2d';
    ctx.beginPath();
    ctx.moveTo(p.x - 18, p.y + 10);
    ctx.lineTo(p.x + 18, p.y + 10);
    ctx.lineTo(p.x + 10, p.y - 8);
    ctx.lineTo(p.x - 10, p.y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(p.x - 18, p.y + 8, 36, 4);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('+1', p.x, p.y - 16);
  }

  drawGolden(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.sin(p.x * 0.02) * 0.3);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e9a319';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 18);
    ctx.stroke();
    ctx.restore();
  }
}
