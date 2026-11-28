// shots.js — deterministic screenshot presets. ?shot=start|play|caught|
// escaped&seed=1 builds one fixed frame of the real game (same code path
// as play, no mock drawing) so the dossier screenshots are true renders
// of the game's own code. The cover (1-start) is the title screen.
import { GROUND_Y, VIEW_W } from './config.js';

export function applyShot(game, name, seed) {
  const rng = game.resetRun(seed);
  if (name === 'start') {
    game.state = 'title';
    return;
  }
  if (name === 'play') {
    // Mid-run, stage 2, the farmer closing in: Tom jumps an oven while a
    // carving knife falls, corn ahead, HUD full.
    game.state = 'playing';
    game.world.distance = 640;
    game.world.speed = 315;
    game.score = 1840;
    game.combo = 6;
    game.distance = 640;
    game.turkey.y = GROUND_Y - 118;
    game.turkey.vy = -320;
    game.turkey.onGround = false;
    game.turkey.jumps = 1;
    game.farmer.gap = 13;
    game.world.obstacles = [
      { type: 'oven', x: 430, y: GROUND_Y - 122, w: 96, h: 122, passed: false },
      { type: 'knife', x: 640, y: 140, w: 34, h: 96, vy: 300, falling: true, landed: false, passed: false },
      { type: 'fence', x: 830, y: GROUND_Y - 66, w: 30, h: 66, passed: false },
    ];
    game.world.pickups = [
      { kind: 'corn', x: 520, y: GROUND_Y - 52, taken: false },
      { kind: 'corn', x: 554, y: GROUND_Y - 52, taken: false },
      { kind: 'corn', x: 588, y: GROUND_Y - 52, taken: false },
      { kind: 'pie', x: 730, y: GROUND_Y - 60, taken: false },
    ];
    game.world.haystacks = [];
    game.floaters = [{ x: 520, y: 300, text: '+50', life: 0.8, color: '#ffd23f' }];
    return;
  }
  if (name === 'caught') {
    game.state = 'caught';
    game.score = 2310;
    game.distance = 512;
    game.best = 512;
    game.world.distance = 512;
    game.turkey.feathers = 0;
    game.turkey.y = GROUND_Y;
    game.turkey.x = 250; // Gus grabs from the left, Tom stumbles right
    game.farmer.gap = 0;
    game.farmer.grabTimer = 0.4;
    game.world.obstacles = [
      { type: 'bale', x: 560, y: GROUND_Y - 56, w: 58, h: 56, passed: false },
    ];
    game.world.pickups = [];
    game.world.haystacks = [];
    return;
  }
  if (name === 'escaped') {
    game.state = 'escaped';
    game.score = 12480;
    game.distance = 1200;
    game.best = 1200;
    game.world.distance = 1200;
    game.turkey.y = GROUND_Y;
    game.farmer.gap = 62;
    game.world.obstacles = [];
    game.world.pickups = [
      { kind: 'golden', x: 700, y: GROUND_Y - 170, taken: false },
      { kind: 'corn', x: 760, y: GROUND_Y - 52, taken: false },
    ];
    game.world.haystacks = [];
    // Confetti leaves for the win frame.
    for (let i = 0; i < 24; i++) {
      game.world.leaves.push({ x: (i * 41) % VIEW_W, y: (i * 53) % 300, s: 6, v: 30, ph: i });
    }
    return;
  }
  game.state = 'title';
}
