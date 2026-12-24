(function (global) {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const startOverlay = document.getElementById('startOverlay');
  const winOverlay = document.getElementById('winOverlay');
  const winStats = document.getElementById('winStats');
  const startBtn = document.getElementById('startBtn');
  const continueBtn = document.getElementById('continueBtn');
  const restartBtn = document.getElementById('restartBtn');

  const world = global.LanternWorld.createWorld();
  const audio = global.LanternAudio.createAudio();
  const playerSys = global.LanternPlayer.createPlayerSystem(world, audio);
  const quests = global.LanternQuests.createQuestSystem(world, audio);
  const renderer = global.LanternRender.createRenderer();

  let gameMode = 'start'; // 'start' | 'playing' | 'won'
  let playSeconds = 0;
  let winShown = false;

  const camera = {
    x: playerSys.player.x,
    y: playerSys.player.y
  };

  const input = {
    up: false,
    down: false,
    left: false,
    right: false
  };

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resize);
  resize();

  function startGame() {
    audio.unlock();
    gameMode = 'playing';
    startOverlay.classList.add('hidden');
    quests.showToast('Welcome to Harbor Market! Collect Spiced Lantern Oil from Merchant Lin.', 5.0);
  }

  function restartGame() {
    audio.unlock();
    world.timeOfDay = 0.17;
    playerSys.reset();
    quests.reset();
    camera.x = playerSys.player.x;
    camera.y = playerSys.player.y;
    playSeconds = 0;
    winShown = false;
    winOverlay.classList.add('hidden');
    startOverlay.classList.add('hidden');
    gameMode = 'playing';
    quests.showToast('New voyage started! Visit Merchant Lin at Harbor Market.', 4.5);
  }

  function handleInteract() {
    if (gameMode !== 'playing') return;
    audio.unlock();

    // Prioritize quest target interaction when on foot and in range
    const qRes = quests.tryInteract(playerSys.player);
    if (qRes.ok) {
      if (qRes.completedAll && !winShown) {
        winShown = true;
        setTimeout(function () {
          if (quests.state.allComplete) {
            const mins = Math.floor(playSeconds / 60);
            const secs = Math.floor(playSeconds % 60);
            winStats.textContent = 'Quests Completed: 3/3  •  Islands Explored: 5/5  •  Voyage Time: ' + mins + 'm ' + secs + 's';
            gameMode = 'won';
            winOverlay.classList.remove('hidden');
          }
        }, 1200);
      }
      return;
    }

    // Otherwise try boarding or disembarking boat
    const bRes = playerSys.tryToggleBoat();
    if (bRes.message) {
      quests.showToast(bRes.message, 2.6);
    }
  }

  function setKey(code, down) {
    if (code === 'KeyW' || code === 'ArrowUp') input.up = down;
    if (code === 'KeyS' || code === 'ArrowDown') input.down = down;
    if (code === 'KeyA' || code === 'ArrowLeft') input.left = down;
    if (code === 'KeyD' || code === 'ArrowRight') input.right = down;
  }

  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    if (gameMode === 'start' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      startGame();
      return;
    }
    setKey(e.code, true);
    if (e.code === 'KeyE') {
      e.preventDefault();
      handleInteract();
    } else if (e.code === 'Space' && gameMode === 'playing') {
      e.preventDefault();
      playerSys.triggerPulse();
    } else if (e.code === 'KeyM') {
      const on = audio.toggle();
      quests.showToast(on ? 'Audio enabled.' : 'Audio muted.', 2.0);
    } else if (e.code === 'KeyN' && gameMode === 'playing') {
      world.timeOfDay = (world.timeOfDay + 0.25) % 1;
      quests.showToast('Time of day shifted.', 1.8);
    }
  });

  window.addEventListener('keyup', function (e) {
    setKey(e.code, false);
  });

  canvas.addEventListener('mousemove', function (e) {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left - viewW / 2 + camera.x;
    const my = e.clientY - rect.top - viewH / 2 + camera.y;
    playerSys.player.aimAngle = Math.atan2(my - playerSys.player.y, mx - playerSys.player.x);
  });

  startBtn.addEventListener('click', startGame);
  continueBtn.addEventListener('click', function () {
    winOverlay.classList.add('hidden');
    gameMode = 'playing';
  });
  restartBtn.addEventListener('click', restartGame);

  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    world.update(dt);
    quests.update(dt);

    if (gameMode === 'playing') {
      playSeconds += dt;
      playerSys.update(dt, input);
    }

    // Smooth camera tracking clamped to world bounds
    const targetX = playerSys.player.x;
    const targetY = playerSys.player.y;
    camera.x += (targetX - camera.x) * Math.min(1, dt * 6.5);
    camera.y += (targetY - camera.y) * Math.min(1, dt * 6.5);

    const halfW = viewW / 2;
    const halfH = viewH / 2;
    camera.x = Math.max(halfW * 0.5, Math.min(world.width - halfW * 0.5, camera.x));
    camera.y = Math.max(halfH * 0.5, Math.min(world.height - halfH * 0.5, camera.y));

    renderer.render(ctx, viewW, viewH, camera, world, playerSys, quests, audio);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);

  // Local inspection hook for automated verification
  global.__LANTERN_GAME__ = {
    world,
    playerSys,
    quests,
    camera,
    getMode: function () { return gameMode; },
    startGame,
    handleInteract,
    hideWinOverlay: function () {
      winOverlay.classList.add('hidden');
      gameMode = 'playing';
    }
  };
})(window);
