(function (global) {
  'use strict';

  const WORLD_W = 3200;
  const WORLD_H = 2400;

  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function islandRadiusAt(island, angle) {
    const h = island.harmonics;
    let r = island.radius;
    for (let i = 0; i < h.length; i++) {
      r += Math.sin(angle * h[i].f + h[i].p) * h[i].a;
    }
    return r;
  }

  function createWorld() {
    const rand = seededRandom(42071);

    const islands = [
      {
        id: 'market',
        name: 'Harbor Market Isle',
        landmark: 'market',
        x: 940,
        y: 1220,
        radius: 285,
        groundColor: '#4c6744',
        rimColor: '#c7aa74',
        minimapColor: '#769a5c',
        harmonics: [
          { f: 2, p: 0.4, a: 22 },
          { f: 3, p: 1.5, a: 16 },
          { f: 5, p: 0.8, a: 9 }
        ],
        dock: { x: 1222, y: 1225, w: 92, h: 40, dir: 'east' }
      },
      {
        id: 'shrine',
        name: 'Moonpetal Shrine Isle',
        landmark: 'shrine',
        x: 840,
        y: 520,
        radius: 235,
        groundColor: '#416552',
        rimColor: '#bfa982',
        minimapColor: '#d2899f',
        harmonics: [
          { f: 2, p: 1.9, a: 18 },
          { f: 4, p: 0.3, a: 14 },
          { f: 5, p: 2.1, a: 8 }
        ],
        dock: { x: 840, y: 745, w: 40, h: 86, dir: 'south' }
      },
      {
        id: 'shipwreck',
        name: 'Reef of Wrecks',
        landmark: 'shipwreck',
        x: 980,
        y: 1900,
        radius: 225,
        groundColor: '#b99f6b',
        rimColor: '#d4be8a',
        minimapColor: '#cdb37c',
        harmonics: [
          { f: 2, p: 2.7, a: 24 },
          { f: 3, p: 0.6, a: 15 },
          { f: 5, p: 1.1, a: 10 }
        ],
        dock: { x: 1015, y: 1672, w: 40, h: 80, dir: 'north' }
      },
      {
        id: 'volcano',
        name: 'Ember Peak Isle',
        landmark: 'volcano',
        x: 2340,
        y: 1790,
        radius: 265,
        groundColor: '#4a434a',
        rimColor: '#6d5c55',
        minimapColor: '#c95c3c',
        harmonics: [
          { f: 2, p: 0.9, a: 20 },
          { f: 3, p: 2.2, a: 16 },
          { f: 5, p: 0.4, a: 11 }
        ],
        dock: { x: 2075, y: 1690, w: 86, h: 40, dir: 'west' }
      },
      {
        id: 'lighthouse',
        name: 'Beacon Rock Isle',
        landmark: 'lighthouse',
        x: 2400,
        y: 660,
        radius: 245,
        groundColor: '#4c6354',
        rimColor: '#989483',
        minimapColor: '#e5ba68',
        harmonics: [
          { f: 2, p: 1.1, a: 20 },
          { f: 3, p: 2.8, a: 14 },
          { f: 5, p: 1.7, a: 8 }
        ],
        dock: { x: 2158, y: 748, w: 88, h: 40, dir: 'west' }
      }
    ];

    // Precompute polygon points for fast rendering
    for (const isl of islands) {
      isl.points = [];
      const steps = 48;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const r = islandRadiusAt(isl, a);
        isl.points.push({ x: isl.x + Math.cos(a) * r, y: isl.y + Math.sin(a) * r });
      }
    }

    const obstacles = [];
    const lanterns = [];
    const props = [];
    const npcs = [];
    const landmarks = {};

    function addObstacle(o) {
      obstacles.push(o);
    }

    function addLantern(x, y, radius, color, flickerPhase) {
      lanterns.push({
        x,
        y,
        radius: radius || 110,
        color: color || '#ffba5c',
        phase: flickerPhase !== undefined ? flickerPhase : rand() * Math.PI * 2
      });
    }

    // --- 1. HARBOR MARKET ISLE ---
    const m = islands[0];
    landmarks.market = { x: m.x, y: m.y, interactX: m.x - 10, interactY: m.y - 16 };
    props.push({ type: 'plaza', x: m.x + 10, y: m.y, r: 128 });
    const stallSpecs = [
      { dx: -95, dy: -72, color: '#c94a3f', stripe: '#f7d9a4', label: 'Spices' },
      { dx: 12, dy: -98, color: '#d88a2e', stripe: '#fff0c7', label: 'Lanterns' },
      { dx: 108, dy: -66, color: '#2f8a7b', stripe: '#e7f3dc', label: 'Silks' },
      { dx: -98, dy: 68, color: '#b44f6c', stripe: '#fae4c8', label: 'Tea' },
      { dx: 15, dy: 96, color: '#3e6e9c', stripe: '#eef2d8', label: 'Charts' },
      { dx: 112, dy: 64, color: '#ba6932', stripe: '#f8e3b2', label: 'Fish' }
    ];
    for (const st of stallSpecs) {
      const sx = m.x + st.dx;
      const sy = m.y + st.dy;
      addObstacle({ type: 'stall', x: sx, y: sy, r: 27, color: st.color, stripe: st.stripe, label: st.label });
      addLantern(sx, sy - 16, 115, '#ffbe63');
    }
    // Market cottages
    addObstacle({ type: 'cottage', x: m.x - 175, y: m.y - 12, r: 34, roof: '#8f4038' });
    addLantern(m.x - 150, m.y + 12, 95, '#ffba5c');
    // Dock lanterns
    addLantern(m.dock.x + 36, m.dock.y - 14, 110, '#ffc76c');
    addLantern(m.dock.x + 36, m.dock.y + 14, 110, '#ffc76c');

    // --- 2. MOONPETAL SHRINE ISLE ---
    const sh = islands[1];
    landmarks.shrine = { x: sh.x, y: sh.y - 36, interactX: sh.x, interactY: sh.y + 28 };
    props.push({ type: 'pond', x: sh.x - 95, y: sh.y + 42, rx: 46, ry: 32 });
    props.push({ type: 'stonePath', x1: sh.x, y1: sh.y + 195, x2: sh.x, y2: sh.y + 10 });
    addObstacle({ type: 'shrine', x: sh.x, y: sh.y - 46, r: 46 });
    props.push({ type: 'torii', x: sh.x, y: sh.y + 92 });
    addLantern(sh.x - 42, sh.y + 20, 120, '#ffd485');
    addLantern(sh.x + 42, sh.y + 20, 120, '#ffd485');
    addLantern(sh.x - 32, sh.y + 115, 95, '#ffc875');
    addLantern(sh.x + 32, sh.y + 115, 95, '#ffc875');
    addLantern(sh.dock.x, sh.dock.y + 32, 100, '#ffcb74');

    // --- 3. REEF OF WRECKS (SHIPWRECK) ---
    const sw = islands[2];
    landmarks.shipwreck = { x: sw.x - 18, y: sw.y + 26, interactX: sw.x + 36, interactY: sw.y - 8 };
    addObstacle({ type: 'shipwreck', x: sw.x - 18, y: sw.y + 28, r: 50 });
    props.push({ type: 'treasureGlint', x: sw.x + 34, y: sw.y - 6 });
    addLantern(sw.x + 34, sw.y - 6, 105, '#ffe078');
    addLantern(sw.x - 58, sw.y + 24, 90, '#72e0d1');
    addLantern(sw.dock.x, sh ? sw.dock.y - 30 : sw.dock.y, 95, '#ffc76c');

    // --- 4. EMBER PEAK (VOLCANO) ---
    const vo = islands[3];
    landmarks.volcano = { x: vo.x + 12, y: vo.y + 10, interactX: vo.x - 76, interactY: vo.y - 44 };
    addObstacle({ type: 'volcano', x: vo.x + 12, y: vo.y + 10, r: 74 });
    props.push({ type: 'emberCrystal', x: vo.x - 76, y: vo.y - 44 });
    addLantern(vo.x + 12, vo.y + 10, 210, '#ff6a2b');
    addLantern(vo.x - 76, vo.y - 44, 115, '#ff9442');
    addLantern(vo.dock.x - 32, vo.dock.y, 100, '#ffba5c');

    // --- 5. BEACON ROCK (LIGHTHOUSE) ---
    const lh = islands[4];
    landmarks.lighthouse = { x: lh.x + 18, y: lh.y - 26, interactX: lh.x - 36, interactY: lh.y + 26 };
    props.push({ type: 'stonePath', x1: lh.x - 195, y1: lh.y + 82, x2: lh.x - 24, y2: lh.y + 14 });
    addObstacle({ type: 'lighthouse', x: lh.x + 18, y: lh.y - 26, r: 40 });
    addObstacle({ type: 'cottage', x: lh.x + 105, y: lh.y + 42, r: 30, roof: '#3d5e7a' });
    addLantern(lh.x + 82, lh.y + 62, 105, '#ffbe63');
    addLantern(lh.dock.x - 34, lh.dock.y, 105, '#ffc76c');

    // Scatter trees and rocks on islands, avoiding docks, paths, and landmarks
    for (const isl of islands) {
      const count = isl.id === 'shipwreck' ? 12 : 18;
      for (let i = 0; i < count; i++) {
        const a = rand() * Math.PI * 2;
        const maxR = islandRadiusAt(isl, a) - 34;
        const dist = 95 + rand() * Math.max(20, maxR - 95);
        const tx = isl.x + Math.cos(a) * dist;
        const ty = isl.y + Math.sin(a) * dist;

        // Keep clear of dock entrance and existing obstacles
        const dDock = Math.hypot(tx - isl.dock.x, ty - isl.dock.y);
        if (dDock < 95) continue;

        let blocked = false;
        for (const o of obstacles) {
          if (Math.hypot(tx - o.x, ty - o.y) < o.r + 42) {
            blocked = true;
            break;
          }
        }
        const lm = landmarks[isl.landmark];
        if (lm && Math.hypot(tx - lm.interactX, ty - lm.interactY) < 62) blocked = true;
        // Keep a clear walkable corridor from each island's dock to its landmark
        if (lm) {
          const ax = isl.dock.x;
          const ay = isl.dock.y;
          const bx = lm.interactX;
          const by = lm.interactY;
          const abx = bx - ax;
          const aby = by - ay;
          const abLenSq = abx * abx + aby * aby || 1;
          const proj = Math.max(0, Math.min(1, ((tx - ax) * abx + (ty - ay) * aby) / abLenSq));
          const cx = ax + proj * abx;
          const cy = ay + proj * aby;
          if (Math.hypot(tx - cx, ty - cy) < 52) blocked = true;
        }
        if (isl.id === 'market' && Math.hypot(tx - isl.x, ty - isl.y) < 145) blocked = true;
        if (isl.id === 'shrine' && Math.abs(tx - isl.x) < 48 && ty > isl.y) blocked = true;
        if (blocked) continue;

        let kind = 'pine';
        if (isl.id === 'shrine') kind = rand() < 0.65 ? 'sakura' : 'pine';
        else if (isl.id === 'shipwreck') kind = rand() < 0.6 ? 'rock' : 'palm';
        else if (isl.id === 'volcano') kind = 'basalt';
        else if (isl.id === 'lighthouse') kind = rand() < 0.55 ? 'pine' : 'rock';
        else kind = rand() < 0.7 ? 'palm' : 'pine';

        addObstacle({
          type: kind,
          x: tx,
          y: ty,
          r: kind === 'rock' || kind === 'basalt' ? 16 + rand() * 8 : 17 + rand() * 5,
          scale: 0.85 + rand() * 0.35
        });
      }
    }

    // Wandering & landmark NPCs
    const npcDefs = [
      { id: 'merchant', name: 'Merchant Lin', island: 'market', x: m.x - 16, y: m.y - 34, homeX: m.x - 16, homeY: m.y - 34, wander: 22, cloak: '#d96b43', hat: '#f5d48a', line: 'Take this spiced oil to Moonpetal Shrine!' },
      { id: 'villager1', name: 'Taro', island: 'market', x: m.x + 58, y: m.y + 12, homeX: m.x + 40, homeY: m.y + 10, wander: 75, cloak: '#4d8b8c', hat: '#e9d3a3', line: 'The market lanterns glow brightest at dusk.' },
      { id: 'villager2', name: 'Mina', island: 'market', x: m.x - 52, y: m.y + 22, homeX: m.x - 36, homeY: m.y + 18, wander: 68, cloak: '#9e567c', hat: '#f4dec0', line: 'Your boat is moored at the east pier!' },
      { id: 'shrineKeeper', name: 'Keeper Hana', island: 'shrine', x: sh.x + 18, y: sh.y + 18, homeX: sh.x + 18, homeY: sh.y + 18, wander: 24, cloak: '#c44242', hat: '#fff3e2', line: 'May the shrine lanterns guide your voyage.' },
      { id: 'monk1', name: 'Sora', island: 'shrine', x: sh.x - 62, y: sh.y - 12, homeX: sh.x - 58, homeY: sh.y - 10, wander: 52, cloak: '#6d5c8e', hat: '#e5d8c5', line: 'Cherry petals drift when twilight deepens.' },
      { id: 'comber', name: 'Old Salt', island: 'shipwreck', x: sw.x + 76, y: sw.y + 22, homeX: sw.x + 74, homeY: sw.y + 22, wander: 48, cloak: '#5a7896', hat: '#d6bc8b', line: 'A brass lighthouse lens washed up in that wreck!' },
      { id: 'scout', name: 'Scout Kael', island: 'volcano', x: vo.x - 108, y: vo.y + 18, homeX: vo.x - 104, homeY: vo.y + 16, wander: 52, cloak: '#b35c37', hat: '#4f3a36', line: 'Ember cores cool along the northwest ridge.' },
      { id: 'keeper', name: 'Keeper Orin', island: 'lighthouse', x: lh.x - 56, y: lh.y + 38, homeX: lh.x - 56, homeY: lh.y + 38, wander: 28, cloak: '#3b648f', hat: '#f0cf85', line: 'With oil, lens, and ember, the beacon will burn!' }
    ];

    for (const def of npcDefs) {
      npcs.push({
        ...def,
        vx: 0,
        vy: 0,
        angle: rand() * Math.PI * 2,
        targetX: def.homeX,
        targetY: def.homeY,
        waitTimer: 1 + rand() * 3,
        walkCycle: rand() * 10
      });
    }

    // Fireflies / ambient sparkles
    const fireflies = [];
    for (let i = 0; i < 65; i++) {
      const isl = islands[i % islands.length];
      const a = rand() * Math.PI * 2;
      const d = rand() * (isl.radius - 20);
      fireflies.push({
        x: isl.x + Math.cos(a) * d,
        y: isl.y + Math.sin(a) * d,
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 1.1,
        color: isl.id === 'volcano' ? '#ff8b3d' : (isl.id === 'shrine' ? '#ffc2d9' : '#ffe484')
      });
    }

    const world = {
      width: WORLD_W,
      height: WORLD_H,
      islands,
      obstacles,
      lanterns,
      props,
      npcs,
      landmarks,
      fireflies,
      timeOfDay: 0.17, // Starts at rich golden-violet dusk
      timeSpeed: 1 / 190,
      lighthouseLit: false,
      beaconAngle: 0,
      elapsed: 0
    };

    function isPointOnDock(x, y, pad) {
      const p = pad || 0;
      for (const isl of islands) {
        const d = isl.dock;
        if (
          x >= d.x - d.w / 2 - p &&
          x <= d.x + d.w / 2 + p &&
          y >= d.y - d.h / 2 - p &&
          y <= d.y + d.h / 2 + p
        ) {
          return isl;
        }
      }
      return null;
    }

    function getIslandAt(x, y, margin) {
      const mrg = margin || 0;
      for (const isl of islands) {
        const dx = x - isl.x;
        const dy = y - isl.y;
        const dist = Math.hypot(dx, dy);
        if (dist > isl.radius + 55 + mrg) continue;
        const r = islandRadiusAt(isl, Math.atan2(dy, dx)) + mrg;
        if (dist <= r) return isl;
      }
      return null;
    }

    function isLand(x, y) {
      return Boolean(getIslandAt(x, y, -4) || isPointOnDock(x, y, 0));
    }

    function hitsObstacle(x, y, radius) {
      for (const o of obstacles) {
        const minD = o.r + radius;
        const dx = x - o.x;
        const dy = y - o.y;
        if (dx * dx + dy * dy < minD * minD) return o;
      }
      return null;
    }

    function isWalkable(x, y, radius) {
      const r = radius || 12;
      if (x < 30 || y < 30 || x > WORLD_W - 30 || y > WORLD_H - 30) return false;
      if (!isLand(x, y)) return false;
      if (hitsObstacle(x, y, r)) return false;
      return true;
    }

    function isNavigableWater(x, y, radius) {
      const r = radius || 22;
      if (x < 48 || y < 48 || x > WORLD_W - 48 || y > WORLD_H - 48) return false;
      if (getIslandAt(x, y, r - 4)) return false;
      if (isPointOnDock(x, y, r - 6)) return false;
      return true;
    }

    function updateWorld(dt) {
      world.elapsed += dt;
      world.timeOfDay = (world.timeOfDay + dt * world.timeSpeed) % 1;
      if (world.lighthouseLit) {
        world.beaconAngle = (world.beaconAngle + dt * 0.65) % (Math.PI * 2);
      }

      for (const npc of npcs) {
        npc.waitTimer -= dt;
        const dx = npc.targetX - npc.x;
        const dy = npc.targetY - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const spd = 34;
          const step = Math.min(dist, spd * dt);
          const nx = npc.x + (dx / dist) * step;
          const ny = npc.y + (dy / dist) * step;
          if (isWalkable(nx, ny, 10)) {
            npc.x = nx;
            npc.y = ny;
            npc.angle = Math.atan2(dy, dx);
            npc.walkCycle += dt * 7;
          } else {
            npc.targetX = npc.x;
            npc.targetY = npc.y;
            npc.waitTimer = 1.2;
          }
        } else if (npc.waitTimer <= 0) {
          const a = rand() * Math.PI * 2;
          const r = rand() * npc.wander;
          const tx = npc.homeX + Math.cos(a) * r;
          const ty = npc.homeY + Math.sin(a) * r;
          if (isWalkable(tx, ty, 12)) {
            npc.targetX = tx;
            npc.targetY = ty;
          }
          npc.waitTimer = 2.2 + rand() * 3.5;
        }
      }
    }

    world.isPointOnDock = isPointOnDock;
    world.getIslandAt = getIslandAt;
    world.isLand = isLand;
    world.hitsObstacle = hitsObstacle;
    world.isWalkable = isWalkable;
    world.isNavigableWater = isNavigableWater;
    world.update = updateWorld;

    return world;
  }

  global.LanternWorld = { createWorld, WORLD_W, WORLD_H };
})(window);
