/* Dodge the Blocks — Phaser 3 with an explicitly selected WebGL renderer. */
'use strict';

// A wider desktop arena gives the game more screen space; keep the compact mobile arena.
const WIDTH = window.matchMedia('(min-width: 781px)').matches ? 840 : 640;
const HEIGHT = 530;
document.documentElement.style.setProperty('--game-ratio', WIDTH + ' / ' + HEIGHT);
const SHATTER_SECONDS = 0.68;
const PLAYER_Y = HEIGHT - 54;
const SAVE_KEY = 'dodge-the-blocks-scores-v1';
const $ = id => document.getElementById(id);
let state = 'ready';
let newRecord = false;
let scene;
let elapsed = 0;
let score = 0;
let level = 1;
let touchDirection = 0;
let targetX = null;
let scores = loadScores();

// Short, locally bundled sound effects. Playback starts in response to game actions.
const SOUND_KEY = 'dodge-the-blocks-sound-v1';
const MUSIC_KEY = 'dodge-the-blocks-music-v1';
const MUSIC_VOLUME = 0.20; // Music stays much quieter than the sound effects.
let musicEnabled = true;
try { musicEnabled = localStorage.getItem(MUSIC_KEY) !== 'off'; } catch {}
const backgroundMusic = new Audio('assets/music/arcade-loop.mp3');
backgroundMusic.preload = 'auto';
backgroundMusic.loop = true;
backgroundMusic.volume = MUSIC_VOLUME;

function playMusic() {
  if (!musicEnabled || state !== 'running' || document.hidden) return;
  if (backgroundMusic.paused) backgroundMusic.play().catch(() => {});
}
function pauseMusic(reset = false) {
  backgroundMusic.pause();
  if (reset) backgroundMusic.currentTime = 0;
}
function renderMusicButton() {
  const button = $('music-toggle');
  button.textContent = musicEnabled ? '♪ Music on' : '♪ Music off';
  button.setAttribute('aria-pressed', String(musicEnabled));
  button.setAttribute('aria-label', musicEnabled ? 'Music on; mute background music' : 'Music off; enable background music');
}
renderMusicButton();
$('music-toggle').addEventListener('click', () => {
  musicEnabled = !musicEnabled;
  if (musicEnabled) playMusic();
  else pauseMusic();
  try { localStorage.setItem(MUSIC_KEY, musicEnabled ? 'on' : 'off'); } catch {}
  renderMusicButton();
});
let soundEnabled = true;
try { soundEnabled = localStorage.getItem(SOUND_KEY) !== 'off'; } catch {}
const effects = {};
for (const [name, file] of Object.entries({
  start: 'start.wav',
  level: 'level-up.wav',
  collision: 'collision.wav',
  record: 'record.wav'
})) {
  const clip = new Audio('assets/sfx/' + file);
  clip.preload = 'auto';
  clip.volume = 0.75;
  effects[name] = clip;
}

function playEffect(name) {
  if (!soundEnabled) return;
  const clip = effects[name];
  if (!clip) return;
  clip.currentTime = 0;
  // Some browsers require user interaction before sound can play.
  clip.play().catch(() => {});
}
function stopEffects() {
  for (const clip of Object.values(effects)) {
    clip.pause();
    clip.currentTime = 0;
  }
}
function renderSoundButton() {
  const button = $('sound-toggle');
  button.textContent = soundEnabled ? '🔊 Sound on' : '🔇 Sound off';
  button.setAttribute('aria-pressed', String(soundEnabled));
  button.setAttribute('aria-label', soundEnabled ? 'Sound on; mute sound effects' : 'Sound off; enable sound effects');
}
renderSoundButton();
$('sound-toggle').addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  if (!soundEnabled) stopEffects();
  else playEffect('start');
  try { localStorage.setItem(SOUND_KEY, soundEnabled ? 'on' : 'off'); } catch {}
  renderSoundButton();
});


function loadScores() {
  try {
    const records = JSON.parse(localStorage.getItem(SAVE_KEY) || '[]');
    return Array.isArray(records) ? records.filter(n => Number.isSafeInteger(n) && n >= 0).sort((a,b) => b-a).slice(0, 5) : [];
  } catch { return []; }
}
function saveScore(value) {
  scores = [...scores, value].sort((a,b) => b-a).slice(0, 5);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(scores)); } catch { /* Keep session scores if storage is restricted. */ }
  renderScores();
}
function formatScore(value) { return String(value).padStart(4, '0'); }
function renderScores() {
  $('scores').replaceChildren();
  for (let i = 0; i < 5; i++) {
    const li = document.createElement('li');
    const rank = document.createElement('span');
    rank.className = i === 0 ? 'rank first' : 'rank';
    rank.textContent = String(i + 1).padStart(2, '0');
    const value = document.createElement('span');
    value.className = 'rank-score';
    value.textContent = scores[i] === undefined ? '—' : formatScore(scores[i]);
    li.append(rank, value);
    $('scores').append(li);
  }
  $('best').textContent = formatScore(scores[0] || 0);
}
function renderHud() {
  $('score').textContent = formatScore(score);
  $('level').textContent = String(level).padStart(2, '0');
  const seconds = Math.floor(elapsed);
  $('live-time').textContent = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}
function showOverlay(kicker, title, description, action, shortcut) {
  $('overlay-kicker').textContent = kicker;
  $('overlay-title').textContent = title;
  $('overlay-description').textContent = description;
  $('play').innerHTML = action + ' <span aria-hidden="true">→</span>';
  $('shortcut').textContent = shortcut;
  $('overlay').hidden = false;
}
function setPauseButton() {
  $('pause').disabled = state !== 'running' && state !== 'paused';
  $('pause').textContent = state === 'paused' ? '▶  Resume' : 'Ⅱ  Pause';
  $('pause').setAttribute('aria-label', state === 'paused' ? 'Resume game' : 'Pause game');
}
function startRun() {
  if (!scene || (state !== 'ready' && state !== 'over')) return;
  newRecord = false;
  elapsed = score = 0;
  level = 1;
  touchDirection = 0;
  targetX = null;
  stopEffects();
  pauseMusic(true);
  scene.resetRun();
  state = 'running';
  playEffect('start');
  playMusic();
  $('overlay').hidden = true;
  setPauseButton();
  renderHud();
  $('play').blur();
}
function togglePause() {
  if (state === 'running') {
    state = 'paused';
    pauseMusic();
    stopEffects();
    touchDirection = 0;
    targetX = null;
    showOverlay('TAKE A BREAK', 'Paused', 'Your score is safe. Continue whenever you are ready.', 'Resume', 'Press P or Enter to resume');
  } else if (state === 'paused') {
    state = 'running';
    playMusic();
    $('overlay').hidden = true;
  }
  setPauseButton();
}
function endRun() {
  if (state !== 'running') return;
  // Freeze gameplay immediately, save the score once, and let the fragments play.
  state = 'dying';
  pauseMusic(true);
  newRecord = score > (scores[0] || 0);
  saveScore(score);
  stopEffects();
  playEffect('collision');
  touchDirection = 0;
  targetX = null;
  setPauseButton();
}
function completeDeath() {
  if (state !== 'dying') return;
  state = 'over';
  if (newRecord && soundEnabled && !document.hidden) playEffect('record');
  setPauseButton();
  showOverlay(newRecord ? 'NEW PERSONAL BEST' : 'RUN COMPLETE', 'Game over', 'You scored ' + score + ' points and reached level ' + level + '.', 'Play again', 'Press Enter to restart');
}
function failRenderer() {
  $('renderer-status').classList.add('error');
  $('renderer-status').innerHTML = '<span class="dot"></span> WebGL unavailable';
  showOverlay('GRAPHICS UNAVAILABLE', 'WebGL is required', 'Enable hardware acceleration or try another WebGL-capable browser.', 'Play game', '');
  $('play').disabled = true;
}
renderScores();

if (typeof Phaser === 'undefined') {
  failRenderer();
} else {
  class DodgeScene extends Phaser.Scene {
    constructor() { super('DodgeScene'); }
    create() {
      scene = this;
      this.background = this.add.graphics();
      this.actors = this.add.graphics();
      this.playerX = WIDTH / 2;
      this.obstacles = [];
      this.spawnIn = 0.6;
      this.playerVisible = true;
      this.fragments = [];
      this.deathTime = 0;
      this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,A,D');
      this.input.on('pointerdown', p => {
        if (state === 'running') targetX = p.x;
      });
      this.input.on('pointermove', p => {
        if (state === 'running' && p.isDown) targetX = p.x;
      });
      this.input.on('pointerup', () => { targetX = null; });
      this.game.canvas.addEventListener('pointercancel', () => { targetX = null; });
      this.input.keyboard.on('keydown', event => {
        if (event.repeat) return;
        if (event.code === 'Enter' && ![$('sound-toggle'), $('music-toggle')].includes(event.target) && ['ready', 'paused', 'over'].includes(state)) {
          event.preventDefault();
          state === 'paused' ? togglePause() : startRun();
        } else if (event.code === 'KeyP' || event.code === 'Escape') {
          togglePause();
        }
      });
      this.drawBackground();
      this.drawActors();
      $('renderer-status').innerHTML = '<span class="dot"></span> WebGL active';
      $('play').disabled = false;
    }
    resetRun() {
      this.playerX = WIDTH / 2;
      this.obstacles = [];
      this.spawnIn = 0.55;
      this.playerVisible = true;
      this.fragments = [];
      this.deathTime = 0;
      this.drawActors();
    }
    drawBackground() {
      const g = this.background;
      g.fillStyle(0x111421, 1).fillRect(0, 0, WIDTH, HEIGHT);
      g.lineStyle(1, 0x262c43, 0.65);
      for (let x=0; x<=WIDTH; x+=40) g.lineBetween(x, 0, x, HEIGHT);
      for (let y=0; y<=HEIGHT; y+=40) g.lineBetween(0, y, WIDTH, y);
      g.fillStyle(0x1b2134, 0.95).fillRect(0, HEIGHT - 34, WIDTH, 34);
      g.lineStyle(1, 0x75e9de, 0.35).lineBetween(0, HEIGHT - 34, WIDTH, HEIGHT - 34);
    }
    spawnObstacle() {
      const w = Phaser.Math.Between(49, 103);
      const h = Phaser.Math.Between(30, 57);
      this.obstacles.push({
        x: Phaser.Math.Between(18 + w/2, WIDTH - 18 - w/2),
        y: -h, w, h,
        speed: Math.min(430, 165 + (level - 1) * 21) + Phaser.Math.Between(0, 45),
        color: Phaser.Utils.Array.GetRandom([0xff788e,0xff9b8b,0xdd81bc])
      });
    }
    drawActors() {
      const g = this.actors;
      g.clear();
      for (const b of this.obstacles) {
        g.fillStyle(b.color, 0.08).fillRoundedRect(b.x-b.w/2-5,b.y-b.h/2-5,b.w+10,b.h+10,10);
        g.fillStyle(b.color, 0.97).fillRoundedRect(b.x-b.w/2,b.y-b.h/2,b.w,b.h,6);
        g.fillStyle(0xffffff, 0.18).fillRoundedRect(b.x-b.w/2+5,b.y-b.h/2+5,b.w-10,4,2);
      }
      const x = this.playerX;
      if (this.playerVisible) {
        g.fillStyle(0x75e9de, 0.10).fillRoundedRect(x-26,PLAYER_Y-26,52,52,12);
        g.fillStyle(0x75e9de, 0.22).fillRoundedRect(x-21,PLAYER_Y-21,42,42,9);
        g.fillStyle(0x75e9de, 1).fillRoundedRect(x-16,PLAYER_Y-16,32,32,6);
        g.fillStyle(0x155858, 0.9).fillRoundedRect(x-9,PLAYER_Y-9,18,8,3);
      }
      if (state === 'dying') {
        const progress = Math.min(1, this.deathTime / SHATTER_SECONDS);
        // An expanding, low-opacity impact ring, followed by fading square pixels.
        if (progress < 0.55) {
          g.lineStyle(2.5, 0x75e9de, 0.45 * (1-progress/0.55))
            .strokeCircle(x, PLAYER_Y, 18 + progress*105);
        }
        for (const p of this.fragments) {
          const alpha = Math.max(0, 1 - progress*progress);
          const size = p.size * (1 - progress*0.25);
          const half = size/2;
          const c = Math.cos(p.rotation), sin = Math.sin(p.rotation);
          // Rotate each tiny square around its center.
          const corners = [[-half,-half],[half,-half],[half,half],[-half,half]]
            .map(([dx,dy]) => ({x:p.x + dx*c - dy*sin, y:p.y + dx*sin + dy*c}));
          g.fillStyle(p.color, alpha*0.13).fillRect(p.x-size,p.y-size,size*2,size*2);
          g.fillStyle(p.color, alpha).fillPoints(corners, true);
        }
      }
    }
    beginShatter() {
      this.playerVisible = false;
      this.deathTime = 0;
      this.fragments = [];
      // Break the 32px player into a grid of 25 distinct, outward-moving squares.
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 5; col++) {
          const dx = (col-2)*6.2;
          const dy = (row-2)*6.2;
          this.fragments.push({
            x: this.playerX + dx,
            y: PLAYER_Y + dy,
            vx: dx*11 + Phaser.Math.Between(-65,65),
            vy: dy*6 - Phaser.Math.Between(105,205),
            size: Phaser.Math.FloatBetween(4.7,6.2),
            rotation: Phaser.Math.FloatBetween(-0.15,0.15),
            spin: Phaser.Math.FloatBetween(-7,7),
            color: Phaser.Utils.Array.GetRandom([0x75e9de,0x75e9de,0x51c9bd,0xc2fff5,0x3ca9a5])
          });
        }
      }
    }
    updateShatter(delta) {
      const dt = Math.min(delta/1000, 0.1);
      this.deathTime += dt;
      for (const p of this.fragments) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        p.rotation += p.spin * dt;
      }
      if (this.deathTime >= SHATTER_SECONDS) {
        this.fragments = [];
        completeDeath();
      }
      this.drawActors();
    }
    update(_time, delta) {
      if (state === 'dying') {
        this.updateShatter(delta);
        return;
      }
      if (state !== 'running') return;
      const dt = Math.min(delta / 1000, 0.05);
      elapsed += dt;
      score = Math.floor(elapsed * 10);
      const nextLevel = Math.min(14, 1 + Math.floor(elapsed / 12));
      if (nextLevel > level) playEffect('level');
      level = nextLevel;
      const left = this.keys.LEFT.isDown || this.keys.A.isDown;
      const right = this.keys.RIGHT.isDown || this.keys.D.isDown;
      let direction = (right ? 1 : 0) - (left ? 1 : 0);
      direction = direction || touchDirection;
      const speed = 360;
      if (direction) {
        this.playerX += direction * speed * dt;
        targetX = null;
      } else if (targetX !== null) {
        const difference = targetX - this.playerX;
        this.playerX += Phaser.Math.Clamp(difference, -speed*dt, speed*dt);
      }
      this.playerX = Phaser.Math.Clamp(this.playerX, 17, WIDTH - 17);

      this.spawnIn -= dt;
      if (this.spawnIn <= 0) {
        this.spawnObstacle();
        this.spawnIn = Math.max(0.36, 0.95 - (level - 1) * 0.052);
      }
      for (const b of this.obstacles) {
        b.y += b.speed * dt;
        // A slightly smaller player hitbox makes dodging feel fair.
        if (Math.abs(b.x - this.playerX) < b.w/2 + 12 &&
            Math.abs(b.y - PLAYER_Y) < b.h/2 + 12) {
          renderHud();
          this.beginShatter();
          endRun();
          this.drawActors();
          return;
        }
      }
      this.obstacles = this.obstacles.filter(b => b.y - b.h/2 < HEIGHT);
      this.drawActors();
      renderHud();
    }
  }
  try {
    const probe = document.createElement('canvas').getContext('webgl');
    if (!probe) {
      failRenderer();
    } else {
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      // WEBGL is forced: no automatic Canvas fallback.
      window.dodgeGame = new Phaser.Game({
        type: Phaser.WEBGL,
        parent: 'game',
        width: WIDTH,
        height: HEIGHT,
        backgroundColor: '#111421',
        render: { antialias: true, powerPreference: 'high-performance' },
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        scene: DodgeScene,
        audio: { noAudio: true },
        banner: false
      });
    }
  } catch (error) {
    console.error(error);
    failRenderer();
  }
}
$('play').addEventListener('click', () => state === 'paused' ? togglePause() : startRun());
$('pause').addEventListener('click', togglePause);
document.querySelectorAll('[data-move]').forEach(button => {
  button.addEventListener('pointerdown', event => {
    if (state !== 'running') return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    touchDirection = Number(button.dataset.move);
    targetX = null;
  });
  const release = () => { if (touchDirection === Number(button.dataset.move)) touchDirection = 0; };
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
});
window.addEventListener('blur', () => { if (state === 'running') togglePause(); else { stopEffects(); pauseMusic(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state === 'running') togglePause(); else { stopEffects(); pauseMusic(); } } });
