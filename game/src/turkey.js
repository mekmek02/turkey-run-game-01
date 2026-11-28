// turkey.js — Tom the turkey: the player. Runs, jumps (twice in the air),
// slides low under shelves, and hides in a haystack when the farmer is
// close. Three feathers are three lives; a stumble costs one and buys the
// farmer ground. Drawn entirely with canvas paths: fan tail, brown body,
// red wattle, orange beak, running legs.
import { GRAVITY, JUMP_V, DOUBLE_JUMP_V, MAX_FALL, GROUND_Y, PLAYER_X, PALETTE } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = PLAYER_X;
    this.y = GROUND_Y;
    this.vy = 0;
    this.w = 46;
    this.h = 58;
    this.onGround = true;
    this.jumps = 0;
    this.sliding = false;
    this.slideTimer = 0;
    this.hiding = false;
    this.hideTimer = 0;
    this.feathers = 3;
    this.invuln = 0;
    this.runPhase = 0;
    this.stumbleTimer = 0;
  }

  get footY() {
    return this.y;
  }

  // Hitbox is smaller than the drawing so near misses feel fair.
  hitbox() {
    if (this.sliding) return { x: this.x - 22, y: this.y - 26, w: 52, h: 26 };
    return { x: this.x - 16, y: this.y - 52, w: 34, h: 52 };
  }

  jump() {
    if (this.hiding) return false;
    if (this.onGround) {
      this.vy = JUMP_V;
      this.onGround = false;
      this.jumps = 1;
      this.sliding = false;
      return true;
    }
    if (this.jumps < 2) {
      this.vy = DOUBLE_JUMP_V;
      this.jumps = 2;
      return true;
    }
    return false;
  }

  slide() {
    if (!this.onGround || this.hiding) return;
    this.sliding = true;
    this.slideTimer = 0.55;
  }

  hide() {
    if (!this.onGround || this.hiding) return false;
    this.hiding = true;
    this.hideTimer = 1.6;
    this.sliding = false;
    return true;
  }

  stumble() {
    if (this.invuln > 0 || this.hiding) return false;
    this.feathers -= 1;
    this.invuln = 1.4;
    this.stumbleTimer = 0.45;
    return true;
  }

  update(dt, speed) {
    this.runPhase += dt * (this.onGround ? speed / 26 : 6);
    if (this.invuln > 0) this.invuln -= dt;
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.sliding = false;
    }
    if (this.hiding) {
      this.hideTimer -= dt;
      if (this.hideTimer <= 0) this.hiding = false;
      return;
    }
    this.vy = Math.min(this.vy + GRAVITY * dt, MAX_FALL);
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      this.jumps = 0;
    } else {
      this.onGround = false;
    }
  }

  draw(ctx, time) {
    if (this.hiding) return; // tucked inside the haystack, only tail tips show
    if (this.invuln > 0 && Math.floor(time * 14) % 2 === 0) return; // blink while hurt
    const bob = this.onGround && !this.sliding ? Math.sin(this.runPhase * 2) * 2 : 0;
    const legSwing = Math.sin(this.runPhase * 2) * 9;
    const x = this.x;
    const y = this.y + bob;
    const slide = this.sliding ? 14 : 0;

    ctx.save();
    ctx.translate(x, y);
    if (this.stumbleTimer > 0) ctx.rotate(-0.12);

    // Fan tail behind the body.
    ctx.fillStyle = PALETTE.tailA;
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.32 - 0.15);
      ctx.beginPath();
      ctx.ellipse(-26 - slide * 0.4, -42 - slide, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = PALETTE.tailB;
    ctx.beginPath();
    ctx.ellipse(-30, -34, 7, 18, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.tailC;
    ctx.beginPath();
    ctx.ellipse(-32, -26, 5, 12, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Legs, running.
    ctx.strokeStyle = PALETTE.beak;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(-4 + legSwing, 0);
    ctx.moveTo(6, -8);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();

    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -28 - slide * 0.5, 24, 26 - slide * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(-6, -26 - slide * 0.5, 13, 17, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Neck, head, beak, wattle, eye.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(14, -52 - slide, 8, 14, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(20, -64 - slide, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(28, -66 - slide);
    ctx.lineTo(40, -62 - slide);
    ctx.lineTo(28, -59 - slide);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(26, -56 - slide, 3.5, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1208';
    ctx.beginPath();
    ctx.arc(22, -67 - slide, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
