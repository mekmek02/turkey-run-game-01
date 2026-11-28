// main.js — Tom's Great Escape: the game loop, state machine, collisions
// and scoring. States: title → playing ⇄ paused → caught | escaped.
// Tom escapes by covering 1200 m; he is caught when his feathers run out
// or Farmer Gus closes the gap to zero. One file owns the loop; the world,
// the turkey, the farmer and the screens each own their own job.
import { VIEW_W, VIEW_H, GROUND_Y, GOAL_M, OBSTACLES, PICKUPS, stageFor } from './config.js';
import { mulberry32 } from './random.js';
import { SoundFX } from './audio.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { Input } from './input.js';
import { drawHUD, drawTitle, drawCaught, drawEscaped, drawPaused } from './render.js';
import { applyShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = new SoundFX();
    this.rng = mulberry32((Date.now() % 2147483647) || 1);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World(this.rng);
    this.state = 'title';
    this.score = 0;
    this.distance = 0;
    this.combo = 1;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem('toms-escape-best') || 0) || 0;
    } catch {
      this.best = 0;
    }
    this.floaters = [];
    this.time = 0;
    this.shake = 0;
    this.shotMode = null;
    this.input = new Input(canvas, (action, x, y) => this.onAction(action, x, y));
  }

  get stage() {
    return stageFor(this.distance);
  }

  resetRun(seed) {
    this.rng = mulberry32(seed || (Date.now() % 2147483647) || 1);
    this.world = new World(this.rng);
    this.turkey.reset();
    this.farmer.reset();
    this.score = 0;
    this.distance = 0;
    this.combo = 1;
    this.floaters = [];
    this.shake = 0;
    return this.rng;
  }

  startRun() {
    this.resetRun();
    this.state = 'playing';
    this.sound.ensure();
    this.sound.gobble();
  }

  endCaught() {
    this.state = 'caught';
    this.saveBest();
    this.sound.caught();
  }

  endEscaped() {
    this.state = 'escaped';
    this.score += 5000;
    this.saveBest();
    this.sound.escaped();
  }

  saveBest() {
    const d = Math.floor(this.distance);
    if (d > this.best) {
      this.best = d;
      try {
        window.localStorage.setItem('toms-escape-best', String(d));
      } catch {
        // Private mode: best score just lives for this session.
      }
    }
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, life: 0.9, color });
  }

  onAction(action, x, y) {
    if (action === 'mute') {
      this.sound.ensure();
      this.sound.toggleMute();
      return;
    }
    if (this.state === 'title') {
      if (action === 'jump' || action === 'click' || action === 'restart') this.startRun();
      return;
    }
    if (this.state === 'caught' || this.state === 'escaped') {
      if (action === 'restart' || action === 'click' || action === 'jump') this.startRun();
      return;
    }
    if (action === 'pause') {
      if (this.state === 'playing') this.state = 'paused';
      else if (this.state === 'paused') this.state = 'playing';
      return;
    }
    if (this.state === 'paused') {
      if (action === 'click' || action === 'jump') this.state = 'playing';
      return;
    }
    if (action === 'jump' || action === 'click') {
      // Keyboard jumps and canvas clicks both jump while playing.
      if (this.turkey.jump()) this.sound.jump();
    } else if (action === 'slide') {
      // Near a haystack, Down hides Tom instead of sliding.
      const nearHay = this.world.haystacks.some((h) => Math.abs(h.x + 46 - this.turkey.x) < 90);
      if (nearHay && this.turkey.hide()) {
        this.sound.hide();
        this.farmer.onHideReward();
        this.addFloater(this.turkey.x, this.turkey.y - 90, 'HIDDEN!', '#b7f0ad');
      } else {
        this.turkey.slide();
      }
    }
  }

  update(dt) {
    this.time += dt;
    for (const f of this.floaters) {
      f.y -= 34 * dt;
      f.life -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    if (this.shake > 0) this.shake -= dt;
    if (this.state !== 'playing') return;

    const speed = this.world.speed;
    this.world.update(dt);
    this.world.updateFalling(dt);
    this.distance = this.world.distance;
    this.turkey.update(dt, speed);
    this.farmer.update(dt, this.turkey.hiding, this.turkey.stumbleTimer > 0);
    this.score += Math.floor(speed * dt * 0.1);

    // Pickups.
    const tb = this.turkey.hitbox();
    for (const p of this.world.pickups) {
      if (p.taken) continue;
      if (Math.abs(p.x - (tb.x + tb.w / 2)) < 34 && Math.abs(p.y - (tb.y + tb.h / 2)) < 52) {
        p.taken = true;
        const def = PICKUPS[p.kind];
        this.score += def.value * this.combo;
        this.farmer.onCorn(def.gap);
        this.combo = Math.min(8, this.combo + 1);
        if (p.kind === 'pie') this.turkey.feathers = Math.min(3, this.turkey.feathers + 1);
        if (p.kind === 'golden') this.sound.golden();
        else this.sound.pickup();
        this.addFloater(p.x, p.y - 24, `+${def.value * this.combo}`, p.kind === 'golden' ? '#ffd23f' : '#fff3d6');
      }
    }

    // Obstacles: collision, and score for clearing one.
    for (const o of this.world.obstacles) {
      if (!o.passed && o.x + o.w < tb.x) {
        o.passed = true;
        const def = OBSTACLES[o.type];
        this.score += def.score;
        this.addFloater(tb.x + 20, tb.y - 60, `+${def.score}`, '#ffd23f');
      }
      if (o.type === 'knife' && o.falling) continue; // not on the ground yet
      const ob = { x: o.x + 4, y: o.y + 4, w: o.w - 8, h: o.h - 8 };
      if (o.type === 'shelf') {
        // The shelf board hangs at y = o.y + 106: only a sliding turkey
        // (hitbox top below the board) fits under it. Jumping into it hurts.
        if (tb.x + tb.w > ob.x && tb.x < ob.x + ob.w && tb.y < o.y + 106) {
          this.hitObstacle(o);
        }
        continue;
      }
      if (tb.x + tb.w > ob.x && tb.x < ob.x + ob.w && tb.y + tb.h > ob.y && tb.y < ob.y + ob.h) {
        this.hitObstacle(o);
      }
    }

    // The farmer catches Tom, or Tom reaches the woods.
    if (this.farmer.gap <= 0) {
      this.endCaught();
      return;
    }
    if (this.distance >= GOAL_M) {
      this.endEscaped();
    }
  }

  hitObstacle(o) {
    if (this.turkey.hiding) return;
    if (this.turkey.stumble()) {
      this.farmer.onStumble();
      this.combo = 1;
      this.shake = 0.35;
      this.sound.stumble();
      this.addFloater(this.turkey.x, this.turkey.y - 90, 'OUCH!', '#ff6b5e');
      // Shove the obstacle past so one hit cannot chain-stumble.
      o.x = this.turkey.x - o.w - 30;
      if (this.turkey.feathers <= 0) this.endCaught();
    }
  }

  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 7 * this.shake * 3, (Math.random() - 0.5) * 7 * this.shake * 3);
    }
    this.world.drawBackground(ctx, this.time);
    this.world.drawObstacles(ctx);
    if (this.state === 'caught') {
      // Farmer stands over Tom on the caught screen.
      this.farmer.draw(ctx, GROUND_Y);
      this.turkey.draw(ctx, this.time);
    } else if (this.state === 'escaped') {
      // Gus is far behind now: only Tom celebrates on the escaped screen.
      this.turkey.draw(ctx, this.time);
    } else if (this.state !== 'title') {
      this.farmer.draw(ctx, GROUND_Y);
      this.turkey.draw(ctx, this.time);
    } else {
      // Title screen: Tom poses at the left, clear of the centred text.
      this.turkey.x = 150;
      this.turkey.draw(ctx, this.time);
    }
    ctx.restore();

    if (this.state === 'playing' || this.state === 'paused') drawHUD(ctx, this);
    if (this.state === 'title') drawTitle(ctx, this);
    if (this.state === 'caught') drawCaught(ctx, this);
    if (this.state === 'escaped') drawEscaped(ctx, this);
    if (this.state === 'paused') drawPaused(ctx);
  }

  frame(now) {
    const dt = Math.min(0.05, (now - (this.lastNow || now)) / 1000 || 0.016);
    this.lastNow = now;
    this.input.consumeJump(); // jumps fire at once from Input.onAction
    this.update(dt);
    this.draw();
  }

  run() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (shot) {
      const seed = Number(params.get('seed') || 1);
      applyShot(this, shot, seed);
      this.draw();
      window.__shotReady = true;
      document.title = `Tom's Great Escape — ${shot}`;
      return;
    }
    const loop = (now) => {
      this.frame(now);
      window.requestAnimationFrame(loop);
    };
    window.requestAnimationFrame(loop);
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__game = game; // playtest hook: read state, never used by the game itself
game.run();
