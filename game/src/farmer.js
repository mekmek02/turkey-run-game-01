// farmer.js — Farmer Gus, the chaser. He never stops walking after Tom:
// the gap in metres shrinks slowly on its own, shrinks a lot on every
// stumble, and grows when Tom eats corn or hides well. At gap zero he
// grabs Tom and the run ends caught. When Tom hides, Gus stops, looks
// around and scratches his head — the hide buys distance back.
import { PALETTE } from './config.js';

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = 58; // metres behind Tom
    this.searching = false;
    this.searchTimer = 0;
    this.walkPhase = 0;
    this.grabTimer = 0;
  }

  get x() {
    // Tom runs at x=185; the farmer is gap metres behind, 3.1 px per metre.
    return 185 - this.gap * 3.1;
  }

  update(dt, hiding, stumbling) {
    this.walkPhase += dt * 7;
    if (this.searching) {
      this.searchTimer -= dt;
      if (this.searchTimer <= 0) this.searching = false;
      return;
    }
    if (hiding) {
      this.searching = true;
      this.searchTimer = 1.6;
      return;
    }
    // The slow squeeze: even a perfect run must reach the woods in time.
    this.gap -= dt * 1.05;
    if (stumbling) this.gap -= dt * 6;
    if (this.gap < 0) this.gap = 0;
  }

  onStumble() {
    this.gap = Math.max(0, this.gap - 17);
  }

  onCorn(metres) {
    this.gap = Math.min(70, this.gap + metres);
  }

  onHideReward() {
    this.gap = Math.min(70, this.gap + 9);
  }

  get danger() {
    if (this.gap < 14) return 'close';
    if (this.gap < 30) return 'near';
    return 'far';
  }

  draw(ctx, groundY) {
    const x = this.x;
    if (x < -90) return; // still out of frame, far behind
    const legSwing = Math.sin(this.walkPhase * 2) * 8;
    const y = groundY;
    ctx.save();
    ctx.translate(x, y);

    // Legs, marching.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -34);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();

    // Overalls + plaid shirt.
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-14, -62, 28, 32);
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-16, -78, 32, 20);
    ctx.fillStyle = '#7d1f1a';
    ctx.fillRect(-16, -70, 32, 3);
    ctx.fillRect(-2, -78, 3, 20);

    // Arm reaching forward, and the other arm pumping.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(10, -72);
    ctx.lineTo(30, -58 + Math.sin(this.walkPhase * 2) * 4);
    ctx.moveTo(-12, -72);
    ctx.lineTo(-26, -56 - Math.sin(this.walkPhase * 2) * 4);
    ctx.stroke();

    // Head + straw hat.
    ctx.fillStyle = '#e8b48a';
    ctx.beginPath();
    ctx.arc(2, -88, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(2, -96, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-9, -108, 22, 13);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-9, -97, 22, 3);
    // Angry eyes and moustache.
    ctx.fillStyle = '#1d1208';
    ctx.fillRect(4, -92, 4, 2);
    ctx.fillRect(12, -92, 4, 2);
    ctx.fillStyle = '#5d3418';
    ctx.fillRect(6, -82, 12, 3);
    ctx.restore();

    if (this.searching) {
      ctx.save();
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', x + 2, groundY - 128);
      ctx.restore();
    }
  }
}
