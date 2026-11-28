// input.js — keyboard and mouse for Tom's Great Escape. Space / W / Up /
// click jumps (the click also works on menu buttons); Down / S slides and,
// near a haystack, hides; P pauses; M mutes; R restarts after an ending.
// jumpPressed is an edge trigger consumed once per press by the game loop.
export class Input {
  constructor(canvas, onAction) {
    this.canvas = canvas;
    this.onAction = onAction; // (action, x, y) => void
    this.jumpQueued = false;
    this.slideHeld = false;
    this.keys = new Set();
    this.attach();
  }

  attach() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        this.jumpQueued = true;
        this.onAction('jump');
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        this.slideHeld = true;
        this.onAction('slide');
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        this.onAction('pause');
      } else if (e.code === 'KeyM') {
        this.onAction('mute');
      } else if (e.code === 'KeyR' || e.code === 'Enter') {
        this.onAction('restart');
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.slideHeld = false;
    });
    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
      this.jumpQueued = true;
      this.onAction('click', x, y);
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  consumeJump() {
    const j = this.jumpQueued;
    this.jumpQueued = false;
    return j;
  }
}
