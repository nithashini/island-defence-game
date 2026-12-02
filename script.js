/**
 * Island Defense – 2D Survival Game (G0674)
 * Complete Canvas Gameplay Engine with Pixel Art, Sound Synthesis,
 * 5 Rich Levels, Disaster Waves, Build Mechanics, and Particle Systems.
 */

// Sound Engine using Web Audio API (zero external asset dependency)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmOscs = [];
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, type = 'sine', duration = 0.1, gainVal = 0.15) {
    if (this.muted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {}
  }

  // Synthesized Sound Effects
  playCollectWood() {
    this.playTone(320, 'square', 0.08, 0.12);
    setTimeout(() => this.playTone(480, 'triangle', 0.09, 0.1), 60);
  }

  playCollectStone() {
    this.playTone(180, 'sawtooth', 0.1, 0.12);
    setTimeout(() => this.playTone(260, 'square', 0.1, 0.1), 70);
  }

  playCollectCoin() {
    this.playTone(987.77, 'sine', 0.08, 0.15); // B5
    setTimeout(() => this.playTone(1318.51, 'sine', 0.18, 0.15), 80); // E6
  }

  playBuild() {
    this.playTone(220, 'square', 0.08, 0.2);
    setTimeout(() => this.playTone(330, 'triangle', 0.1, 0.2), 70);
    setTimeout(() => this.playTone(440, 'triangle', 0.15, 0.18), 140);
  }

  playWaveImpact() {
    // Low frequency rumble & noise
    if (this.muted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.4);

      gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.4);
    } catch (e) {}
  }

  playThunder() {
    if (this.muted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(80, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(25, this.ctx.currentTime + 0.7);

      gain.gain.setValueAtTime(0.35, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.7);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.7);
    } catch (e) {}
  }

  playTowerShoot() {
    this.playTone(580, 'sine', 0.08, 0.1);
    setTimeout(() => this.playTone(880, 'triangle', 0.1, 0.08), 50);
  }

  playPlayerHit() {
    this.playTone(150, 'sawtooth', 0.15, 0.25);
  }

  playLevelWin() {
    const notes = [261.63, 329.63, 392.00, 523.25];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'triangle', 0.2, 0.2), idx * 110);
    });
  }

  playGameOver() {
    const notes = [300, 260, 220, 160];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'sawtooth', 0.25, 0.2), idx * 160);
    });
  }
}

// ---------------- GAME ENGINE ----------------
class IslandDefenseGame {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.width = this.canvas.width;
    this.height = this.canvas.height;

    this.sound = new SoundEngine();

    // Game Progression & Levels
    this.currentLevel = 1;
    this.maxUnlockedLevel = 1;
    this.score = 0;
    this.totalScore = 0;
    this.levelBaseScore = 0; // Snapshot for level replay/restart
    this.state = 'START'; // 'START', 'PLAYING', 'PAUSED', 'WIN', 'LOSE', 'FINAL_VICTORY'

    // Level Configs
    this.levelConfigs = {
      1: {
        name: "Beginner Island",
        time: 50,
        subTitle: "Ocean Tides Introduction",
        waveInterval: 7.5,
        waveSpeed: 1.6,
        waveDmg: 12,
        rainIntensity: 0,
        floodSpeed: 0,
        debris: false,
        treeCount: 7,
        rockCount: 6,
        coinDropChance: 0.15,
        desc: "Learn movement, resource gathering, and basic wall defense."
      },
      2: {
        name: "Storm Challenge",
        time: 55,
        subTitle: "Heavy Rain & Surging Waves",
        waveInterval: 5.5,
        waveSpeed: 2.2,
        waveDmg: 18,
        rainIntensity: 45,
        floodSpeed: 0,
        debris: false,
        treeCount: 6,
        rockCount: 6,
        coinDropChance: 0.25,
        desc: "Survive multiple environmental storm waves with heavier impact."
      },
      3: {
        name: "Flood Survival",
        time: 60,
        subTitle: "Rising Waters & Submerged Shores",
        waveInterval: 4.8,
        waveSpeed: 2.5,
        waveDmg: 22,
        rainIntensity: 70,
        floodSpeed: 0.25, // causes island edges to be temporarily waterlogged
        debris: false,
        treeCount: 5,
        rockCount: 5,
        coinDropChance: 0.3,
        desc: "High tide shrinks the safe island perimeter! Defend the core."
      },
      4: {
        name: "Extreme Storm",
        time: 65,
        subTitle: "Massive Waves & Falling Debris",
        waveInterval: 3.8,
        waveSpeed: 3.1,
        waveDmg: 28,
        rainIntensity: 110,
        floodSpeed: 0.4,
        debris: true, // falling rocks/coconuts from sky
        treeCount: 5,
        rockCount: 5,
        coinDropChance: 0.4,
        desc: "Dodge falling debris and stop massive tidal surges!"
      },
      5: {
        name: "Ultimate Island Defense",
        time: 75,
        subTitle: "The Super Cyclone Apocalypse",
        waveInterval: 3.0,
        waveSpeed: 3.8,
        waveDmg: 35,
        rainIntensity: 160,
        floodSpeed: 0.55,
        debris: true,
        treeCount: 4,
        rockCount: 4,
        coinDropChance: 0.5,
        desc: "Ultimate battle against nature: combined hurricanes, tsunamis and flash floods."
      }
    };

    // Entities
    this.player = null;
    this.islandHealth = 100;
    this.maxIslandHealth = 100;
    this.resources = { wood: 0, stone: 0, coins: 0 };
    this.buildings = [];
    this.resourcesEntities = [];
    this.enemiesWaves = [];
    this.particles = [];
    this.debrisList = [];
    this.floatingTexts = [];
    this.projectiles = [];

    // Weather & Timing
    this.levelTimeLeft = 60;
    this.lastTime = 0;
    this.waveSpawnTimer = 0;
    this.rainDrops = [];
    this.thunderFlash = 0;
    this.floodLevel = 0; // Current flood tide offset
    this.floodDirection = 1;
    this.stats = { builtCount: 0, timeSurvived: 0 };

    // Building modes
    this.selectedBuildType = 1; // 1: Wood Wall, 2: Stone Wall, 3: Watch Tower
    this.isBuildMenuOpen = false;

    // Island bounds & Island core center
    this.islandCenter = { x: this.width / 2, y: this.height / 2 + 10 };
    this.islandRadiusX = 360;
    this.islandRadiusY = 220;

    // Keys State
    this.keys = {};

    this.initDOM();
    this.bindEvents();
    this.setupRain();
  }

  initDOM() {
    // HUD Elements
    this.uiLevel = document.getElementById('level-display');
    this.uiPlayerHpTxt = document.getElementById('player-hp-txt');
    this.uiPlayerHpBar = document.getElementById('player-hp-bar');
    this.uiIslandHpTxt = document.getElementById('island-hp-txt');
    this.uiIslandHpBar = document.getElementById('island-hp-bar');
    this.uiPlayerEnergyTxt = document.getElementById('player-energy-txt');
    this.uiPlayerEnergyBar = document.getElementById('player-energy-bar');
    this.uiWood = document.getElementById('wood-display');
    this.uiStone = document.getElementById('stone-display');
    this.uiCoin = document.getElementById('coin-display');
    this.uiScore = document.getElementById('score-display');
    this.uiTimer = document.getElementById('timer-display');
    this.uiWarning = document.getElementById('warning-banner');
    this.buildIndicator = document.getElementById('build-indicator');
    this.promptFloat = document.getElementById('prompt-float');

    // Modals
    this.startModal = document.getElementById('start-modal');
    this.pauseModal = document.getElementById('pause-modal');
    this.winModal = document.getElementById('win-modal');
    this.loseModal = document.getElementById('lose-modal');
    this.victoryModal = document.getElementById('victory-modal');

    // Level buttons
    this.lvlBtns = document.querySelectorAll('.lvl-btn');
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      this.sound.init();
      this.keys[e.key.toLowerCase()] = true;
      this.keys[e.code] = true;

      // Single-press Actions
      if (e.key === 'p' || e.key === 'P') {
        this.togglePause();
      } else if (e.key === 'r' || e.key === 'R') {
        this.restartLevel();
      } else if (e.key === 'b' || e.key === 'B') {
        this.toggleBuildMenu();
      } else if (e.key === '1' && this.isBuildMenuOpen) {
        this.selectBuildType(1);
      } else if (e.key === '2' && this.isBuildMenuOpen) {
        this.selectBuildType(2);
      } else if (e.key === '3' && this.isBuildMenuOpen) {
        this.selectBuildType(3);
      } else if (e.key === ' ' || e.code === 'Space') {
        this.handleActionKey();
      } else if (e.key === 'm' || e.key === 'M') {
        this.toggleMute();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
      this.keys[e.code] = false;
    });

    // Button interactions
    document.getElementById('btn-play-game').addEventListener('click', () => {
      this.sound.init();
      this.startLevel(this.currentLevel);
    });

    document.getElementById('btn-pause').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-restart').addEventListener('click', () => this.restartLevel());
    document.getElementById('btn-audio').addEventListener('click', () => this.toggleMute());

    // Pause Modal Buttons
    document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      this.pauseModal.classList.add('hidden');
      this.restartLevel();
    });
    document.getElementById('btn-pause-menu').addEventListener('click', () => {
      this.pauseModal.classList.add('hidden');
      this.showStartMenu();
    });

    // Win Modal Buttons
    document.getElementById('btn-next-level').addEventListener('click', () => {
      this.winModal.classList.add('hidden');
      if (this.currentLevel < 5) {
        this.startLevel(this.currentLevel + 1);
      } else {
        this.showFinalVictory();
      }
    });
    document.getElementById('btn-win-replay').addEventListener('click', () => {
      this.winModal.classList.add('hidden');
      this.restartLevel();
    });
    document.getElementById('btn-win-menu').addEventListener('click', () => {
      this.winModal.classList.add('hidden');
      this.showStartMenu();
    });

    // Lose Modal Buttons
    document.getElementById('btn-try-again').addEventListener('click', () => {
      this.loseModal.classList.add('hidden');
      this.restartLevel();
    });
    document.getElementById('btn-lose-menu').addEventListener('click', () => {
      this.loseModal.classList.add('hidden');
      this.showStartMenu();
    });

    // Victory Modal
    document.getElementById('btn-vic-restart').addEventListener('click', () => {
      this.victoryModal.classList.add('hidden');
      this.currentLevel = 1;
      this.showStartMenu();
    });

    // Level Selection Clicks
    this.lvlBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const lvl = parseInt(btn.getAttribute('data-level'), 10);
        if (lvl <= this.maxUnlockedLevel) {
          this.currentLevel = lvl;
          this.updateLevelSelectUI();
        }
      });
    });
  }

  toggleMute() {
    this.sound.muted = !this.sound.muted;
    const btn = document.getElementById('btn-audio');
    btn.textContent = this.sound.muted ? '🔇' : '🔊';
  }

  updateLevelSelectUI() {
    this.lvlBtns.forEach(btn => {
      const lvl = parseInt(btn.getAttribute('data-level'), 10);
      btn.classList.remove('active');
      if (lvl <= this.maxUnlockedLevel) {
        btn.classList.remove('locked');
        btn.querySelector('.lvl-status').textContent = 'UNLOCKED';
      } else {
        btn.classList.add('locked');
        btn.querySelector('.lvl-status').textContent = '🔒 LOCKED';
      }
      if (lvl === this.currentLevel) {
        btn.classList.add('active');
      }
    });
  }

  showStartMenu() {
    this.state = 'START';
    this.updateLevelSelectUI();
    this.startModal.classList.remove('hidden');
    this.pauseModal.classList.add('hidden');
    this.winModal.classList.add('hidden');
    this.loseModal.classList.add('hidden');
    this.victoryModal.classList.add('hidden');
  }

  startLevel(lvl) {
    this.currentLevel = lvl;
    this.state = 'PLAYING';
    this.startModal.classList.add('hidden');
    this.winModal.classList.add('hidden');
    this.loseModal.classList.add('hidden');
    this.victoryModal.classList.add('hidden');

    const cfg = this.levelConfigs[lvl];
    this.levelTimeLeft = cfg.time;
    this.waveSpawnTimer = 3.0; // Grace period before first wave
    this.floodLevel = 0;
    this.floodDirection = 1;
    this.stats = { builtCount: 0, timeSurvived: 0 };

    // Reset score to starting score of this level to prevent exploit
    this.score = this.levelBaseScore;

    // Reset player
    this.player = {
      x: this.islandCenter.x,
      y: this.islandCenter.y,
      vx: 0,
      vy: 0,
      speed: 3.8, // Snappier movement
      hp: 100,
      maxHp: 100,
      energy: 100,
      maxEnergy: 100,
      energyRegen: 0.15,
      direction: 'down',
      width: 24,
      height: 32,
      harvestTimer: 0,
      invulnerable: 0,
      animFrame: 0,
      animTimer: 0
    };

    // Starting Resources based on level
    this.resources = {
      wood: 4 + (lvl - 1) * 2,
      stone: 4 + (lvl - 1) * 2,
      coins: this.resources.coins || 0
    };

    this.islandHealth = 100;
    this.buildings = [];
    this.resourcesEntities = [];
    this.enemiesWaves = [];
    this.particles = [];
    this.debrisList = [];
    this.floatingTexts = [];
    this.projectiles = [];
    this.isBuildMenuOpen = false;
    this.buildIndicator.classList.add('hidden');

    // Spawn natural resources on the island
    this.spawnIslandResources(cfg.treeCount, cfg.rockCount);

    this.updateHUD();
    this.addFloatingText(this.player.x, this.player.y - 40, `Level ${lvl}: ${cfg.name}!`, '#ffd54f');
  }

  spawnIslandResources(trees, rocks) {
    // Distribute trees and rocks within the island's oval boundary
    for (let i = 0; i < trees; i++) {
      const pos = this.getRandomIslandPosition(0.75);
      this.resourcesEntities.push({
        id: 'tree_' + i,
        type: 'tree',
        x: pos.x,
        y: pos.y,
        width: 32,
        height: 40,
        hp: 3,
        maxHp: 3,
        respawnTimer: 0
      });
    }

    for (let i = 0; i < rocks; i++) {
      const pos = this.getRandomIslandPosition(0.75);
      this.resourcesEntities.push({
        id: 'rock_' + i,
        type: 'rock',
        x: pos.x,
        y: pos.y,
        width: 28,
        height: 24,
        hp: 3,
        maxHp: 3,
        respawnTimer: 0
      });
    }
  }

  getRandomIslandPosition(scale = 0.8) {
    // Generate inside ellipse
    let valid = false;
    let x = 0, y = 0;
    let attempts = 0;
    while (!valid && attempts < 50) {
      attempts++;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * scale;
      x = this.islandCenter.x + Math.cos(angle) * (this.islandRadiusX * r);
      y = this.islandCenter.y + Math.sin(angle) * (this.islandRadiusY * r);

      // Distance from center heart
      const distCenter = Math.hypot(x - this.islandCenter.x, y - this.islandCenter.y);
      if (distCenter > 45) {
        valid = true;
      }
    }
    return { x, y };
  }

  setupRain() {
    this.rainDrops = [];
    for (let i = 0; i < 200; i++) {
      this.rainDrops.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        len: 8 + Math.random() * 12,
        speed: 9 + Math.random() * 6
      });
    }
  }

  togglePause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.pauseModal.classList.remove('hidden');
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.pauseModal.classList.add('hidden');
    }
  }

  restartLevel() {
    this.startLevel(this.currentLevel);
  }

  toggleBuildMenu() {
    if (this.state !== 'PLAYING') return;
    this.isBuildMenuOpen = !this.isBuildMenuOpen;
    if (this.isBuildMenuOpen) {
      this.buildIndicator.classList.remove('hidden');
      this.updateBuildMenuHighlight();
      this.sound.playTone(400, 'sine', 0.08, 0.1);
    } else {
      this.buildIndicator.classList.add('hidden');
    }
  }

  selectBuildType(type) {
    this.selectedBuildType = type;
    this.updateBuildMenuHighlight();
    this.sound.playTone(550, 'triangle', 0.08, 0.1);
  }

  updateBuildMenuHighlight() {
    const opts = this.buildIndicator.querySelectorAll('.option');
    opts.forEach((opt, idx) => {
      if (idx + 1 === this.selectedBuildType) {
        opt.classList.add('active-opt');
      } else {
        opt.classList.remove('active-opt');
      }
    });
  }

  handleActionKey() {
    if (this.state !== 'PLAYING') return;

    // Check if near resource to harvest first
    let harvested = false;
    for (let res of this.resourcesEntities) {
      if (res.hp > 0) {
        const dist = Math.hypot(this.player.x - res.x, this.player.y - res.y);
        if (dist < 46) {
          harvested = true;
          this.harvestResource(res);
          break;
        }
      }
    }

    // If not harvesting and build menu is open, build right here!
    if (!harvested && this.isBuildMenuOpen) {
      this.constructDefense();
    }
  }

  harvestResource(res) {
    if (this.player.energy < 8) {
      this.addFloatingText(this.player.x, this.player.y - 30, "Not Enough Energy!", "#ff5252");
      return;
    }

    this.player.energy -= 8;
    res.hp--;

    // Particle splash
    this.createParticles(res.x, res.y, res.type === 'tree' ? '#8d6e63' : '#b0bec5', 6);

    if (res.type === 'tree') {
      this.resources.wood += 2;
      this.score += 20;
      this.sound.playCollectWood();
      this.addFloatingText(res.x, res.y - 20, "+2 Wood 🪵", "#8d6e63");
    } else {
      this.resources.stone += 2;
      this.score += 25;
      this.sound.playCollectStone();
      this.addFloatingText(res.x, res.y - 20, "+2 Stone 🪨", "#b0bec5");
    }

    // Chance to discover coins
    const cfg = this.levelConfigs[this.currentLevel];
    if (Math.random() < cfg.coinDropChance) {
      this.resources.coins += 1;
      this.score += 50;
      this.sound.playCollectCoin();
      this.addFloatingText(res.x, res.y - 35, "+1 Coin 🪙!", "#ffd54f");
    }

    if (res.hp <= 0) {
      res.respawnTimer = 15; // respawn after 15 seconds
      this.addFloatingText(res.x, res.y - 15, "Depleted!", "#ef5350");
    }

    this.updateHUD();
  }

  constructDefense() {
    // Costs:
    // 1: Wood Wall (3 Wood)
    // 2: Stone Wall (2 Wood, 3 Stone)
    // 3: Watch Tower (5 Wood, 5 Stone)
    const type = this.selectedBuildType;
    let canAfford = false;
    let bData = {};

    if (type === 1) {
      if (this.resources.wood >= 3) {
        this.resources.wood -= 3;
        canAfford = true;
        bData = {
          type: 'wood_wall',
          name: 'Wood Wall',
          hp: 75,
          maxHp: 75,
          width: 48,
          height: 48
        };
      }
    } else if (type === 2) {
      if (this.resources.wood >= 2 && this.resources.stone >= 3) {
        this.resources.wood -= 2;
        this.resources.stone -= 3;
        canAfford = true;
        bData = {
          type: 'stone_wall',
          name: 'Stone Barrier',
          hp: 160,
          maxHp: 160,
          width: 52,
          height: 52
        };
      }
    } else if (type === 3) {
      if (this.resources.wood >= 5 && this.resources.stone >= 5) {
        this.resources.wood -= 5;
        this.resources.stone -= 5;
        canAfford = true;
        bData = {
          type: 'tower',
          name: 'Watch Tower',
          hp: 120,
          maxHp: 120,
          width: 50,
          height: 56,
          range: 200,
          fireCooldown: 0,
          fireRate: 1.0
        };
      }
    }

    if (!canAfford) {
      this.sound.playTone(160, 'sawtooth', 0.15, 0.2);
      this.addFloatingText(this.player.x, this.player.y - 35, "Need More Resources!", "#ff5252");
      return;
    }

    // Place building at player position with slight forward offset
    let bx = this.player.x;
    let by = this.player.y;
    if (this.player.direction === 'up') by -= 28;
    else if (this.player.direction === 'down') by += 28;
    else if (this.player.direction === 'left') bx -= 28;
    else if (this.player.direction === 'right') bx += 28;

    // Check if inside island perimeter
    if (!this.isInsideIsland(bx, by, 0.95)) {
      this.addFloatingText(this.player.x, this.player.y - 35, "Cannot build in deep water!", "#ff5252");
      // refund
      if (type === 1) this.resources.wood += 3;
      if (type === 2) { this.resources.wood += 2; this.resources.stone += 3; }
      if (type === 3) { this.resources.wood += 5; this.resources.stone += 5; }
      return;
    }

    bData.x = bx;
    bData.y = by;
    this.buildings.push(bData);
    this.stats.builtCount++;
    this.score += 40;
    this.sound.playBuild();
    this.createParticles(bx, by, '#ffd54f', 10);
    this.addFloatingText(bx, by - 25, `Built ${bData.name}! 🛡️`, '#a5d6a7');
    this.updateHUD();
  }

  isInsideIsland(x, y, scale = 1.0) {
    const rx = (this.islandRadiusX - this.floodLevel) * scale;
    const ry = (this.islandRadiusY - this.floodLevel * 0.7) * scale;
    const dx = x - this.islandCenter.x;
    const dy = y - this.islandCenter.y;
    return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1.0;
  }

  // Wave Spawning: Waves come from outside the screen towards island core
  spawnDisasterWave() {
    const cfg = this.levelConfigs[this.currentLevel];
    const angle = Math.random() * Math.PI * 2;
    const spawnDist = 580;
    const startX = this.islandCenter.x + Math.cos(angle) * spawnDist;
    const startY = this.islandCenter.y + Math.sin(angle) * spawnDist;

    // Target either island center or closest building
    const targetX = this.islandCenter.x + (Math.random() - 0.5) * 60;
    const targetY = this.islandCenter.y + (Math.random() - 0.5) * 60;
    const dirX = targetX - startX;
    const dirY = targetY - startY;
    const dist = Math.hypot(dirX, dirY);

    const waveType = (this.currentLevel >= 4 && Math.random() > 0.6) ? 'tidal_surge' : 'ocean_wave';

    this.enemiesWaves.push({
      x: startX,
      y: startY,
      vx: (dirX / dist) * cfg.waveSpeed,
      vy: (dirY / dist) * cfg.waveSpeed,
      hp: waveType === 'tidal_surge' ? 70 : 40,
      maxHp: waveType === 'tidal_surge' ? 70 : 40,
      radius: waveType === 'tidal_surge' ? 36 : 24,
      damage: waveType === 'tidal_surge' ? cfg.waveDmg * 1.5 : cfg.waveDmg,
      type: waveType,
      anim: 0
    });

    // Alert HUD
    this.uiWarning.classList.remove('hidden');
    setTimeout(() => {
      this.uiWarning.classList.add('hidden');
    }, 2400);

    if (Math.random() < 0.4 && this.currentLevel >= 2) {
      this.sound.playThunder();
      this.thunderFlash = 12;
    }
  }

  spawnFallingDebris() {
    // Falls randomly over island
    const pos = this.getRandomIslandPosition(0.85);
    this.debrisList.push({
      x: pos.x,
      y: -40,
      targetY: pos.y,
      vy: 5 + Math.random() * 4,
      radius: 14,
      damage: 18,
      shadowScale: 0.1
    });
  }

  // ---------------- MAIN LOOP ----------------
  startLoop() {
    const loop = (timestamp) => {
      if (!this.lastTime) this.lastTime = timestamp;
      const dt = Math.min((timestamp - this.lastTime) / 1000, 0.1);
      this.lastTime = timestamp;

      this.update(dt);
      this.render();

      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  update(dt) {
    if (this.state !== 'PLAYING') return;

    const cfg = this.levelConfigs[this.currentLevel];

    // Countdown Timer
    this.levelTimeLeft -= dt;
    this.stats.timeSurvived += dt;
    if (this.levelTimeLeft <= 0) {
      this.levelTimeLeft = 0;
      this.winLevel();
      return;
    }

    // Energy regeneration
    if (this.player.energy < this.player.maxEnergy) {
      this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + this.player.energyRegen);
    }

    // Invulnerability ticker
    if (this.player.invulnerable > 0) {
      this.player.invulnerable -= dt;
    }

    // Thunder Flash Fader
    if (this.thunderFlash > 0) {
      this.thunderFlash -= dt * 25;
      if (this.thunderFlash < 0) this.thunderFlash = 0;
    }

    // Flood Dynamics (Level 3+)
    if (cfg.floodSpeed > 0) {
      this.floodLevel += this.floodDirection * cfg.floodSpeed * dt * 8;
      if (this.floodLevel > 50) {
        this.floodLevel = 50;
        this.floodDirection = -1;
      } else if (this.floodLevel < 0) {
        this.floodLevel = 0;
        this.floodDirection = 1;
      }
    }

    // Wave Spawning logic
    this.waveSpawnTimer -= dt;
    if (this.waveSpawnTimer <= 0) {
      this.spawnDisasterWave();
      // Level 4 and 5 might trigger a secondary wave simultaneously
      if (this.currentLevel >= 4 && Math.random() < 0.4) {
        setTimeout(() => this.spawnDisasterWave(), 400);
      }
      this.waveSpawnTimer = cfg.waveInterval + (Math.random() - 0.5) * 1.5;
    }

    // Debris Spawning logic
    if (cfg.debris && Math.random() < 0.04) {
      this.spawnFallingDebris();
    }

    // Update Player Movement & Bounds
    this.updatePlayer(dt);

    // Update Resource Respawns & Proximity prompts
    this.updateResources(dt);

    // Update Watch Towers & Projectiles
    this.updateTowers(dt);
    this.updateProjectiles(dt);

    // Update Waves & Collision with Barriers/Island
    this.updateDisasterWaves(dt);

    // Update Falling Debris
    this.updateDebris(dt);

    // Update Particles & Floating Text
    this.updateFX(dt);

    // Rain particles
    this.updateRain(dt);

    // Check Win / Lose states
    if (this.islandHealth <= 0 || this.player.hp <= 0) {
      this.loseGame(this.player.hp <= 0 ? "You collapsed from disaster damage!" : "The island core was destroyed by waves!");
      return;
    }

    this.updateHUD();
  }

  updatePlayer(dt) {
    let dx = 0;
    let dy = 0;

    if (this.keys['w'] || this.keys['arrowup']) { dy -= 1; this.player.direction = 'up'; }
    if (this.keys['s'] || this.keys['arrowdown']) { dy += 1; this.player.direction = 'down'; }
    if (this.keys['a'] || this.keys['arrowleft']) { dx -= 1; this.player.direction = 'left'; }
    if (this.keys['d'] || this.keys['arrowright']) { dx += 1; this.player.direction = 'right'; }

    // Normalize diagonal
    if (dx !== 0 && dy !== 0) {
      dx *= 0.7071;
      dy *= 0.7071;
    }

    let speed = this.player.speed;
    // Check if player is standing in flooded zone
    if (!this.isInsideIsland(this.player.x, this.player.y, 0.9)) {
      speed *= 0.65; // Water drag
    }

    this.player.x += dx * speed;
    this.player.y += dy * speed;

    // Boundary constraint (keep on island or shallow water)
    const maxRx = this.islandRadiusX * 1.1;
    const maxRy = this.islandRadiusY * 1.1;
    const diffX = this.player.x - this.islandCenter.x;
    const diffY = this.player.y - this.islandCenter.y;
    const distRatio = (diffX * diffX) / (maxRx * maxRx) + (diffY * diffY) / (maxRy * maxRy);
    if (distRatio > 1.0) {
      const angle = Math.atan2(diffY, diffX);
      this.player.x = this.islandCenter.x + Math.cos(angle) * maxRx;
      this.player.y = this.islandCenter.y + Math.sin(angle) * maxRy;
    }

    // Walking animation
    if (dx !== 0 || dy !== 0) {
      this.player.animTimer += dt * 8;
      this.player.animFrame = Math.floor(this.player.animTimer) % 4;
      if (Math.random() < 0.15) {
        this.createParticles(this.player.x, this.player.y + 12, '#d7ccc8', 1);
      }
    } else {
      this.player.animFrame = 0;
    }
  }

  updateResources(dt) {
    let nearAny = false;
    for (let res of this.resourcesEntities) {
      if (res.hp <= 0) {
        res.respawnTimer -= dt;
        if (res.respawnTimer <= 0) {
          res.hp = res.maxHp;
          this.createParticles(res.x, res.y, '#81c784', 6);
        }
      } else {
        const dist = Math.hypot(this.player.x - res.x, this.player.y - res.y);
        if (dist < 42) {
          nearAny = true;
        }
      }
    }

    if (nearAny) {
      this.promptFloat.classList.remove('hidden');
    } else {
      this.promptFloat.classList.add('hidden');
    }
  }

  updateTowers(dt) {
    for (let b of this.buildings) {
      if (b.type === 'tower') {
        b.fireCooldown -= dt;
        if (b.fireCooldown <= 0) {
          // Find closest wave
          let closest = null;
          let minDist = b.range;
          for (let wave of this.enemiesWaves) {
            const dist = Math.hypot(wave.x - b.x, wave.y - b.y);
            if (dist < minDist) {
              minDist = dist;
              closest = wave;
            }
          }

          if (closest) {
            b.fireCooldown = b.fireRate;
            this.sound.playTowerShoot();
            const angle = Math.atan2(closest.y - b.y, closest.x - b.x);
            this.projectiles.push({
              x: b.x,
              y: b.y - 12,
              vx: Math.cos(angle) * 7.5,
              vy: Math.sin(angle) * 7.5,
              damage: 22,
              life: 1.5
            });
          }
        }
      }
    }
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= dt;

      // Check collision with waves
      let hit = false;
      for (let wave of this.enemiesWaves) {
        if (Math.hypot(p.x - wave.x, p.y - wave.y) < wave.radius + 6) {
          wave.hp -= p.damage;
          this.createParticles(p.x, p.y, '#00e5ff', 5);
          hit = true;
          if (wave.hp <= 0) {
            this.score += 35;
            this.addFloatingText(wave.x, wave.y, "Disrupted! 💥", "#80d8ff");
          }
          break;
        }
      }

      if (hit || p.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  updateDisasterWaves(dt) {
    for (let i = this.enemiesWaves.length - 1; i >= 0; i--) {
      const wave = this.enemiesWaves[i];
      wave.x += wave.vx;
      wave.y += wave.vy;
      wave.anim += dt * 5;

      // Foam trail particles
      if (Math.random() < 0.3) {
        this.createParticles(wave.x, wave.y, '#e0f7fa', 2);
      }

      // Check collision with defensive buildings
      let intercepted = false;
      for (let j = this.buildings.length - 1; j >= 0; j--) {
        const b = this.buildings[j];
        const dist = Math.hypot(wave.x - b.x, wave.y - b.y);
        if (dist < wave.radius + b.width / 2) {
          intercepted = true;
          b.hp -= wave.damage;
          this.sound.playWaveImpact();
          this.createParticles(b.x, b.y, '#0288d1', 12);
          this.addFloatingText(b.x, b.y - 15, `-${Math.round(wave.damage)} Barrier HP`, '#ff8a80');

          if (b.hp <= 0) {
            this.buildings.splice(j, 1);
            this.sound.playTone(130, 'sawtooth', 0.2, 0.25);
            this.addFloatingText(b.x, b.y - 25, "Defensive Barrier Broken!", "#d50000");
          }
          break;
        }
      }

      // Check collision with Player
      const distPlayer = Math.hypot(wave.x - this.player.x, wave.y - this.player.y);
      if (distPlayer < wave.radius + 14 && this.player.invulnerable <= 0) {
        const playerDmg = Math.round(wave.damage * 0.4);
        this.player.hp -= playerDmg;
        this.player.invulnerable = 1.0;
        this.sound.playPlayerHit();
        this.createParticles(this.player.x, this.player.y, '#ff1744', 8);
        this.addFloatingText(this.player.x, this.player.y - 25, `-${playerDmg} HP`, '#ff1744');
      }

      // Check collision with Island Core
      const distIsland = Math.hypot(wave.x - this.islandCenter.x, wave.y - this.islandCenter.y);
      if (distIsland < 45) {
        intercepted = true;
        this.islandHealth -= wave.damage;
        this.sound.playWaveImpact();
        this.createParticles(this.islandCenter.x, this.islandCenter.y, '#ff5252', 15);
        this.addFloatingText(this.islandCenter.x, this.islandCenter.y - 20, `Island Damaged! -${Math.round(wave.damage)}`, '#ff1744');
      }

      if (intercepted || wave.hp <= 0) {
        this.enemiesWaves.splice(i, 1);
      }
    }
  }

  updateDebris(dt) {
    for (let i = this.debrisList.length - 1; i >= 0; i--) {
      const d = this.debrisList[i];
      d.y += d.vy;
      d.shadowScale = Math.min(1.0, d.y / d.targetY);

      if (d.y >= d.targetY) {
        // Impact!
        this.sound.playWaveImpact();
        this.createParticles(d.x, d.targetY, '#795548', 10);

        // Check if hitting player
        if (Math.hypot(this.player.x - d.x, this.player.y - d.targetY) < 24 && this.player.invulnerable <= 0) {
          this.player.hp -= d.damage;
          this.player.invulnerable = 1.0;
          this.sound.playPlayerHit();
          this.addFloatingText(this.player.x, this.player.y - 20, `-${d.damage} Falling Debris!`, '#ff1744');
        }

        // Check if hitting building
        for (let j = this.buildings.length - 1; j >= 0; j--) {
          const b = this.buildings[j];
          if (Math.hypot(b.x - d.x, b.y - d.targetY) < 24) {
            b.hp -= d.damage * 0.8;
            this.addFloatingText(b.x, b.y - 15, `Debris Hit!`, '#ff8a80');
            if (b.hp <= 0) this.buildings.splice(j, 1);
            break;
          }
        }

        this.debrisList.splice(i, 1);
      }
    }
  }

  updateRain(dt) {
    const cfg = this.levelConfigs[this.currentLevel];
    if (cfg.rainIntensity > 0) {
      for (let drop of this.rainDrops) {
        drop.y += drop.speed;
        drop.x -= 1.8; // Slanted storm rain
        if (drop.y > this.height) {
          drop.y = -10;
          drop.x = Math.random() * (this.width + 100);
        }
      }
    }
  }

  updateFX(dt) {
    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Floating text
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 18 * dt;
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  createParticles(x, y, color, count = 6) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 2.5;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        color,
        size: 2 + Math.random() * 3,
        life: 0.4 + Math.random() * 0.4
      });
    }
  }

  addFloatingText(x, y, text, color = '#fff') {
    this.floatingTexts.push({
      x, y, text, color,
      life: 1.2
    });
  }

  winLevel() {
    this.state = 'WIN';
    this.sound.playLevelWin();

    const bonus = Math.round(this.islandHealth * 5 + this.player.hp * 2);
    this.score += bonus;
    this.totalScore += this.score;

    if (this.currentLevel === this.maxUnlockedLevel && this.maxUnlockedLevel < 5) {
      this.maxUnlockedLevel++;
    }

    // Save base score for next level
    this.levelBaseScore = this.score;

    // Populate Win modal
    document.getElementById('win-title').textContent = `LEVEL ${this.currentLevel} SURVIVED! 🎉`;
    document.getElementById('win-score').textContent = this.score;
    document.getElementById('win-island-hp').textContent = `${Math.max(0, Math.round(this.islandHealth))}%`;
    document.getElementById('win-defenses').textContent = this.stats.builtCount;

    if (this.currentLevel === 5) {
      document.getElementById('btn-next-level').textContent = "VIEW VICTORY 👑";
    } else {
      document.getElementById('btn-next-level').textContent = "NEXT LEVEL ➔";
    }

    this.winModal.classList.remove('hidden');
  }

  loseGame(reason) {
    this.state = 'LOSE';
    this.sound.playGameOver();

    document.getElementById('lose-reason').textContent = reason;
    document.getElementById('lose-score').textContent = this.score;
    document.getElementById('lose-time').textContent = `${Math.round(this.stats.timeSurvived)}s`;

    this.loseModal.classList.remove('hidden');
  }

  showFinalVictory() {
    this.state = 'FINAL_VICTORY';
    this.sound.playLevelWin();
    document.getElementById('vic-total-score').textContent = this.totalScore + this.score;
    document.getElementById('vic-coins').textContent = this.resources.coins;
    this.victoryModal.classList.remove('hidden');
  }

  updateHUD() {
    this.uiLevel.textContent = this.currentLevel;
    this.uiPlayerHpTxt.textContent = `${Math.max(0, Math.round(this.player.hp))}/100`;
    this.uiPlayerHpBar.style.width = `${Math.max(0, this.player.hp)}%`;

    this.uiIslandHpTxt.textContent = `${Math.max(0, Math.round(this.islandHealth))}/100`;
    this.uiIslandHpBar.style.width = `${Math.max(0, this.islandHealth)}%`;

    this.uiPlayerEnergyTxt.textContent = `${Math.max(0, Math.round(this.player.energy))}/100`;
    this.uiPlayerEnergyBar.style.width = `${Math.max(0, this.player.energy)}%`;

    this.uiWood.textContent = this.resources.wood;
    this.uiStone.textContent = this.resources.stone;
    this.uiCoin.textContent = this.resources.coins;
    this.uiScore.textContent = this.score;
    this.uiTimer.textContent = `${Math.ceil(this.levelTimeLeft)}s`;
  }

  // ---------------- RENDERING ----------------
  render() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    // 1. Draw Ocean Background with animated wave layers
    this.renderOcean();

    // 2. Draw Tropical Island Sandy Shore & Green Core
    this.renderIsland();

    // 3. Draw Island Heart / Monument (Island Protection Target)
    this.renderIslandHeart();

    // 4. Draw Harvestable Natural Resources (Trees & Rocks)
    this.renderResources();

    // 5. Draw Player Constructed Defenses (Walls & Watchtowers)
    this.renderBuildings();

    // 6. Draw Falling Debris Shadows & Rocks
    this.renderDebris();

    // 7. Draw Environmental Disaster Waves & Surges
    this.renderWaves();

    // 8. Draw Watch Tower Projectiles
    this.renderProjectiles();

    // 9. Draw Player Character (Pixel Art)
    this.renderPlayer();

    // 10. Draw Particle FX & Floating Texts
    this.renderFX();

    // 11. Weather Effects (Rain & Lightning Thunder)
    this.renderWeather();
  }

  renderOcean() {
    const time = Date.now() * 0.002;
    // Base ocean gradient
    const grad = this.ctx.createLinearGradient(0, 0, 0, this.height);
    if (this.currentLevel <= 2) {
      grad.addColorStop(0, '#0277bd');
      grad.addColorStop(1, '#01579b');
    } else if (this.currentLevel <= 4) {
      grad.addColorStop(0, '#01579b');
      grad.addColorStop(1, '#002f6c');
    } else {
      // Super Apocalypse Storm
      grad.addColorStop(0, '#002f6c');
      grad.addColorStop(1, '#001026');
    }
    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, this.width, this.height);

    // Animated pixel wave lines
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    this.ctx.lineWidth = 2;
    for (let y = 30; y < this.height; y += 45) {
      this.ctx.beginPath();
      for (let x = 0; x < this.width; x += 30) {
        const offset = Math.sin(time + x * 0.05 + y * 0.02) * 5;
        this.ctx.lineTo(x, y + offset);
      }
      this.ctx.stroke();
    }
  }

  renderIsland() {
    const cx = this.islandCenter.x;
    const cy = this.islandCenter.y;
    const rx = Math.max(120, this.islandRadiusX - this.floodLevel);
    const ry = Math.max(80, this.islandRadiusY - this.floodLevel * 0.7);

    // Outer Wet Sand / Flood boundary
    this.ctx.beginPath();
    this.ctx.ellipse(cx, cy, rx + 18, ry + 16, 0, 0, Math.PI * 2);
    this.ctx.fillStyle = '#bcaaa4'; // Wet Sand
    this.ctx.fill();

    // Sand Shoreline
    this.ctx.beginPath();
    this.ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    this.ctx.fillStyle = '#e6c587'; // Warm sand
    this.ctx.fill();
    this.ctx.strokeStyle = '#c7a76d';
    this.ctx.lineWidth = 4;
    this.ctx.stroke();

    // Inner Lush Tropical Green Plateau
    this.ctx.beginPath();
    this.ctx.ellipse(cx, cy, rx * 0.78, ry * 0.75, 0, 0, Math.PI * 2);
    const greenGrad = this.ctx.createRadialGradient(cx, cy, 30, cx, cy, rx * 0.78);
    greenGrad.addColorStop(0, '#43a047');
    greenGrad.addColorStop(1, '#2e7d32');
    this.ctx.fillStyle = greenGrad;
    this.ctx.fill();
    this.ctx.strokeStyle = '#1b5e20';
    this.ctx.lineWidth = 3;
    this.ctx.stroke();

    // Grass texture pixel tufts
    this.ctx.fillStyle = '#66bb6a';
    const tufts = [
      [-120, -50], [-70, 60], [80, -40], [140, 30], [-180, 20], [60, 80], [-30, -90]
    ];
    for (let t of tufts) {
      const tx = cx + t[0];
      const ty = cy + t[1];
      this.ctx.fillRect(tx, ty, 4, 6);
      this.ctx.fillRect(tx + 4, ty - 2, 4, 8);
    }
  }

  renderIslandHeart() {
    // Ancient Island Totem/Heart that protects the realm
    const hx = this.islandCenter.x;
    const hy = this.islandCenter.y;

    // Glowing base
    this.ctx.beginPath();
    this.ctx.ellipse(hx, hy + 8, 28, 14, 0, 0, Math.PI * 2);
    this.ctx.fillStyle = 'rgba(0, 230, 118, 0.3)';
    this.ctx.fill();

    // Totem stone altar
    this.ctx.fillStyle = '#455a64';
    this.ctx.fillRect(hx - 18, hy - 20, 36, 28);
    this.ctx.fillStyle = '#37474f';
    this.ctx.fillRect(hx - 22, hy - 4, 44, 12);

    // Glowing ancient rune crystal
    const pulse = Math.sin(Date.now() * 0.005) * 4;
    this.ctx.fillStyle = '#00e676';
    this.ctx.beginPath();
    this.ctx.moveTo(hx, hy - 32 + pulse);
    this.ctx.lineTo(hx + 12, hy - 14 + pulse);
    this.ctx.lineTo(hx, hy + 2 + pulse);
    this.ctx.lineTo(hx - 12, hy - 14 + pulse);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.strokeStyle = '#e8f5e9';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    // Heart Banner Label
    this.ctx.font = '8px "Press Start 2P"';
    this.ctx.fillStyle = '#ffffff';
    this.ctx.textAlign = 'center';
    this.ctx.fillText("ISLAND HEART", hx, hy + 24);
  }

  renderResources() {
    for (let res of this.resourcesEntities) {
      if (res.hp <= 0) {
        // Stump or depleted rock
        if (res.type === 'tree') {
          this.ctx.fillStyle = '#5d4037';
          this.ctx.fillRect(res.x - 6, res.y - 4, 12, 8);
        } else {
          this.ctx.fillStyle = '#546e7a';
          this.ctx.fillRect(res.x - 8, res.y - 3, 16, 6);
        }
        continue;
      }

      if (res.type === 'tree') {
        // Shadow
        this.ctx.beginPath();
        this.ctx.ellipse(res.x, res.y + 12, 14, 7, 0, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(0,0,0,0.25)';
        this.ctx.fill();

        // Brown trunk
        this.ctx.fillStyle = '#6d4c41';
        this.ctx.fillRect(res.x - 5, res.y - 6, 10, 18);

        // Palm leaves / Foliage (Pixel style)
        this.ctx.fillStyle = '#2e7d32';
        this.ctx.beginPath();
        this.ctx.arc(res.x, res.y - 18, 18, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#43a047';
        this.ctx.beginPath();
        this.ctx.arc(res.x - 6, res.y - 20, 14, 0, Math.PI * 2);
        this.ctx.fill();

        // Coconut detail
        this.ctx.fillStyle = '#3e2723';
        this.ctx.fillRect(res.x - 3, res.y - 10, 6, 6);
      } else {
        // Rock
        this.ctx.beginPath();
        this.ctx.ellipse(res.x, res.y + 6, 15, 8, 0, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(0,0,0,0.25)';
        this.ctx.fill();

        this.ctx.fillStyle = '#78909c';
        this.ctx.beginPath();
        this.ctx.arc(res.x, res.y, 14, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#90a4ae';
        this.ctx.beginPath();
        this.ctx.arc(res.x - 4, res.y - 4, 8, 0, Math.PI * 2);
        this.ctx.fill();
      }

      // Small HP indicators if hit
      if (res.hp < res.maxHp) {
        this.ctx.fillStyle = 'rgba(0,0,0,0.6)';
        this.ctx.fillRect(res.x - 12, res.y - 32, 24, 4);
        this.ctx.fillStyle = '#66bb6a';
        this.ctx.fillRect(res.x - 12, res.y - 32, (res.hp / res.maxHp) * 24, 4);
      }
    }
  }

  renderBuildings() {
    for (let b of this.buildings) {
      if (b.type === 'wood_wall') {
        // Wood Palisade Barrier
        this.ctx.fillStyle = '#5d4037';
        this.ctx.fillRect(b.x - 15, b.y - 15, 30, 30);
        this.ctx.fillStyle = '#8d6e63';
        this.ctx.fillRect(b.x - 12, b.y - 13, 10, 26);
        this.ctx.fillRect(b.x + 2, b.y - 13, 10, 26);
        // Spikes
        this.ctx.fillStyle = '#d7ccc8';
        this.ctx.fillRect(b.x - 10, b.y - 18, 6, 5);
        this.ctx.fillRect(b.x + 4, b.y - 18, 6, 5);
      } else if (b.type === 'stone_wall') {
        // Reinforced Stone Bastion
        this.ctx.fillStyle = '#37474f';
        this.ctx.fillRect(b.x - 16, b.y - 16, 32, 32);
        this.ctx.fillStyle = '#78909c';
        this.ctx.fillRect(b.x - 14, b.y - 14, 28, 28);
        this.ctx.fillStyle = '#cfd8dc';
        // Brick patterns
        this.ctx.fillRect(b.x - 12, b.y - 10, 10, 6);
        this.ctx.fillRect(b.x + 2, b.y - 10, 10, 6);
        this.ctx.fillRect(b.x - 6, b.y, 12, 6);
      } else if (b.type === 'tower') {
        // Watch Tower
        this.ctx.fillStyle = '#4e342e';
        this.ctx.fillRect(b.x - 14, b.y - 8, 28, 28);
        // Tower platform
        this.ctx.fillStyle = '#ffb300';
        this.ctx.fillRect(b.x - 18, b.y - 20, 36, 12);
        // Roof
        this.ctx.fillStyle = '#d32f2f';
        this.ctx.beginPath();
        this.ctx.moveTo(b.x, b.y - 32);
        this.ctx.lineTo(b.x + 18, b.y - 20);
        this.ctx.lineTo(b.x - 18, b.y - 20);
        this.ctx.closePath();
        this.ctx.fill();

        // Range indicator ring in faint cyan
        this.ctx.beginPath();
        this.ctx.arc(b.x, b.y, b.range, 0, Math.PI * 2);
        this.ctx.strokeStyle = 'rgba(0, 229, 255, 0.12)';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();
      }

      // Barrier Health Bar
      this.ctx.fillStyle = '#263238';
      this.ctx.fillRect(b.x - 15, b.y - 24, 30, 4);
      const hpPct = Math.max(0, b.hp / b.maxHp);
      this.ctx.fillStyle = hpPct > 0.5 ? '#00e676' : '#ff5252';
      this.ctx.fillRect(b.x - 15, b.y - 24, hpPct * 30, 4);
    }
  }

  renderWaves() {
    for (let wave of this.enemiesWaves) {
      this.ctx.save();
      this.ctx.translate(wave.x, wave.y);

      if (wave.type === 'tidal_surge') {
        // Massive Tidal Surge (Dark ominous wave with crest)
        this.ctx.beginPath();
        this.ctx.arc(0, 0, wave.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = '#01579b';
        this.ctx.fill();

        // Frothing White Crest
        this.ctx.fillStyle = '#e0f7fa';
        this.ctx.beginPath();
        this.ctx.arc(0, -6, wave.radius * 0.7, 0, Math.PI);
        this.ctx.fill();

        // Inner surge swirl
        this.ctx.strokeStyle = '#80d8ff';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, wave.radius * 0.45, 0, Math.PI * 2);
        this.ctx.stroke();
      } else {
        // Ocean Wave
        this.ctx.beginPath();
        this.ctx.arc(0, 0, wave.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = '#0288d1';
        this.ctx.fill();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(-wave.radius * 0.6, -wave.radius * 0.5, wave.radius * 1.2, 5);
      }

      // Wave Health Indicator
      this.ctx.fillStyle = 'rgba(0,0,0,0.5)';
      this.ctx.fillRect(-15, -wave.radius - 8, 30, 4);
      this.ctx.fillStyle = '#00e5ff';
      this.ctx.fillRect(-15, -wave.radius - 8, (wave.hp / wave.maxHp) * 30, 4);

      this.ctx.restore();
    }
  }

  renderDebris() {
    for (let d of this.debrisList) {
      // Ground Shadow
      this.ctx.beginPath();
      this.ctx.ellipse(d.x, d.targetY, d.radius * d.shadowScale, (d.radius / 2) * d.shadowScale, 0, 0, Math.PI * 2);
      this.ctx.fillStyle = 'rgba(0,0,0,0.4)';
      this.ctx.fill();

      // Falling Boulder / Debris
      this.ctx.fillStyle = '#4e342e';
      this.ctx.beginPath();
      this.ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#795548';
      this.ctx.beginPath();
      this.ctx.arc(d.x - 3, d.y - 3, d.radius * 0.6, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  renderProjectiles() {
    for (let p of this.projectiles) {
      this.ctx.fillStyle = '#00e5ff';
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  renderPlayer() {
    const p = this.player;
    if (!p) return;
    this.ctx.save();
    this.ctx.translate(p.x, p.y);

    // Flicker if invulnerable
    if (p.invulnerable > 0 && Math.floor(Date.now() / 80) % 2 === 0) {
      this.ctx.globalAlpha = 0.4;
    }

    // Shadow
    this.ctx.beginPath();
    this.ctx.ellipse(0, 14, 12, 6, 0, 0, Math.PI * 2);
    this.ctx.fillStyle = 'rgba(0,0,0,0.3)';
    this.ctx.fill();

    // Pixel Survivor Model:
    // Feet (Walk cycle frame offset)
    const legOffset = (p.animFrame === 1) ? 2 : (p.animFrame === 3) ? -2 : 0;
    this.ctx.fillStyle = '#37474f';
    this.ctx.fillRect(-8, 8 + legOffset, 5, 8);
    this.ctx.fillRect(3, 8 - legOffset, 5, 8);

    // Body (Red tropical survival vest)
    this.ctx.fillStyle = '#e53935';
    this.ctx.fillRect(-9, -6, 18, 16);
    this.ctx.fillStyle = '#ffd54f'; // Belt
    this.ctx.fillRect(-9, 6, 18, 3);

    // Arms
    this.ctx.fillStyle = '#ffcc80';
    this.ctx.fillRect(-13, -4, 4, 12);
    this.ctx.fillRect(9, -4, 4, 12);

    // Head
    this.ctx.fillStyle = '#ffcc80';
    this.ctx.fillRect(-7, -20, 14, 14);

    // Hair / Straw Hat
    this.ctx.fillStyle = '#fbc02d';
    this.ctx.fillRect(-11, -22, 22, 4); // Hat brim
    this.ctx.fillRect(-7, -26, 14, 5); // Hat top
    this.ctx.fillStyle = '#d32f2f';
    this.ctx.fillRect(-7, -23, 14, 2); // Hat band

    // Eyes according to direction
    this.ctx.fillStyle = '#212121';
    if (p.direction === 'down') {
      this.ctx.fillRect(-4, -14, 2, 3);
      this.ctx.fillRect(2, -14, 2, 3);
    } else if (p.direction === 'up') {
      // back of head
      this.ctx.fillStyle = '#5d4037';
      this.ctx.fillRect(-6, -20, 12, 8);
    } else if (p.direction === 'left') {
      this.ctx.fillRect(-5, -14, 2, 3);
    } else if (p.direction === 'right') {
      this.ctx.fillRect(3, -14, 2, 3);
    }

    this.ctx.restore();
  }

  renderFX() {
    // Particles
    for (let p of this.particles) {
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(p.x, p.y, p.size, p.size);
    }

    // Floating text
    this.ctx.font = '9px "Press Start 2P"';
    this.ctx.textAlign = 'center';
    for (let ft of this.floatingTexts) {
      this.ctx.fillStyle = ft.color;
      this.ctx.fillText(ft.text, ft.x, ft.y);
    }
  }

  renderWeather() {
    const cfg = this.levelConfigs[this.currentLevel];

    // Rain
    if (cfg.rainIntensity > 0) {
      this.ctx.strokeStyle = 'rgba(179, 229, 252, 0.45)';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      const count = Math.min(this.rainDrops.length, cfg.rainIntensity);
      for (let i = 0; i < count; i++) {
        const d = this.rainDrops[i];
        this.ctx.moveTo(d.x, d.y);
        this.ctx.lineTo(d.x - 4, d.y + d.len);
      }
      this.ctx.stroke();
    }

    // Lightning Flash
    if (this.thunderFlash > 0) {
      this.ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.65, this.thunderFlash * 0.08)})`;
      this.ctx.fillRect(0, 0, this.width, this.height);
    }
  }
}

// Instantiate and start game when loaded
window.addEventListener('DOMContentLoaded', () => {
  const game = new IslandDefenseGame();
  game.startLoop();
});
