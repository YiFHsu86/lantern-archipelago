(function (global) {
  'use strict';

  function angleDiff(a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function createPlayerSystem(world, audio) {
    const market = world.islands[0];
    const player = {
      x: market.x + 28,
      y: market.y + 18,
      vx: 0,
      vy: 0,
      radius: 12,
      angle: 0,
      aimAngle: 0,
      walkCycle: 0,
      inBoat: false,
      stepTimer: 0,
      pulseTimer: 0
    };

    const boat = {
      x: market.dock.x + 76,
      y: market.dock.y,
      vx: 0,
      vy: 0,
      radius: 21,
      angle: 0,
      speed: 0,
      wake: []
    };

    function reset() {
      player.x = market.x + 28;
      player.y = market.y + 18;
      player.vx = 0;
      player.vy = 0;
      player.angle = 0;
      player.inBoat = false;
      player.walkCycle = 0;
      player.pulseTimer = 0;

      boat.x = market.dock.x + 76;
      boat.y = market.dock.y;
      boat.vx = 0;
      boat.vy = 0;
      boat.angle = 0;
      boat.speed = 0;
      boat.wake = [];
    }

    function canBoard() {
      if (player.inBoat) return false;
      return Math.hypot(player.x - boat.x, player.y - boat.y) <= 125;
    }

    function findDisembarkPoint() {
      // Search concentric rings around boat for the nearest walkable land or dock
      const radii = [34, 48, 62, 76, 92, 108];
      const steps = 24;
      let best = null;
      let bestDist = Infinity;
      for (let ri = 0; ri < radii.length; ri++) {
        const rad = radii[ri];
        for (let si = 0; si < steps; si++) {
          const a = boat.angle + (si / steps) * Math.PI * 2;
          const cx = boat.x + Math.cos(a) * rad;
          const cy = boat.y + Math.sin(a) * rad;
          if (world.isWalkable(cx, cy, player.radius)) {
            const d = Math.hypot(cx - boat.x, cy - boat.y);
            if (d < bestDist) {
              bestDist = d;
              best = { x: cx, y: cy };
            }
          }
        }
        if (best) return best;
      }
      return null;
    }

    function tryToggleBoat() {
      if (!player.inBoat) {
        if (canBoard()) {
          player.inBoat = true;
          player.x = boat.x;
          player.y = boat.y;
          player.vx = 0;
          player.vy = 0;
          audio.playBoard();
          return { ok: true, action: 'board', message: 'Boarded your dusk sailboat.' };
        }
        return { ok: false, action: 'none' };
      } else {
        const spot = findDisembarkPoint();
        if (spot) {
          player.inBoat = false;
          player.x = spot.x;
          player.y = spot.y;
          boat.vx *= 0.2;
          boat.vy *= 0.2;
          audio.playDisembark();
          return { ok: true, action: 'disembark', message: 'Stepped ashore.' };
        }
        return { ok: false, action: 'blocked', message: 'Sail closer to a dock or shoreline to disembark.' };
      }
    }

    function triggerPulse() {
      player.pulseTimer = 1.0;
      audio.playPulse();
    }

    function moveWithSlide(entity, dx, dy, checkFn) {
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
      const sx = dx / steps;
      const sy = dy / steps;
      for (let i = 0; i < steps; i++) {
        if (checkFn(entity.x + sx, entity.y + sy, entity.radius)) {
          entity.x += sx;
          entity.y += sy;
        } else {
          if (checkFn(entity.x + sx, entity.y, entity.radius)) {
            entity.x += sx;
          } else if (checkFn(entity.x, entity.y + sy, entity.radius)) {
            entity.y += sy;
          }
        }
      }
    }

    function update(dt, input) {
      if (player.pulseTimer > 0) {
        player.pulseTimer = Math.max(0, player.pulseTimer - dt * 1.4);
      }

      let ix = 0;
      let iy = 0;
      if (input.up) iy -= 1;
      if (input.down) iy += 1;
      if (input.left) ix -= 1;
      if (input.right) ix += 1;
      const mag = Math.hypot(ix, iy);
      if (mag > 0) {
        ix /= mag;
        iy /= mag;
      }

      if (!player.inBoat) {
        const walkSpeed = 165;
        player.vx = ix * walkSpeed;
        player.vy = iy * walkSpeed;
        if (mag > 0) {
          moveWithSlide(player, player.vx * dt, player.vy * dt, world.isWalkable);
          const targetAngle = Math.atan2(iy, ix);
          player.angle += angleDiff(player.angle, targetAngle) * Math.min(1, dt * 14);
          player.walkCycle += dt * 10;
          player.stepTimer -= dt;
          if (player.stepTimer <= 0) {
            audio.playFootstep();
            player.stepTimer = 0.34;
          }
        }
        // Boat gently drifts to rest when moored
        boat.vx *= Math.pow(0.08, dt);
        boat.vy *= Math.pow(0.08, dt);
        boat.speed = Math.hypot(boat.vx, boat.vy);
      } else {
        const accel = 360;
        const maxSpeed = 255;
        if (mag > 0) {
          boat.vx += ix * accel * dt;
          boat.vy += iy * accel * dt;
          const spd = Math.hypot(boat.vx, boat.vy);
          if (spd > maxSpeed) {
            boat.vx = (boat.vx / spd) * maxSpeed;
            boat.vy = (boat.vy / spd) * maxSpeed;
          }
        } else {
          const drag = Math.pow(0.18, dt);
          boat.vx *= drag;
          boat.vy *= drag;
        }

        const prevX = boat.x;
        const prevY = boat.y;
        moveWithSlide(boat, boat.vx * dt, boat.vy * dt, world.isNavigableWater);
        const movedX = boat.x - prevX;
        const movedY = boat.y - prevY;
        const actualSpd = Math.hypot(movedX, movedY) / Math.max(dt, 0.001);
        boat.speed = actualSpd;

        if (actualSpd > 8) {
          const targetAngle = Math.atan2(movedY, movedX);
          boat.angle += angleDiff(boat.angle, targetAngle) * Math.min(1, dt * 8);
          if (Math.random() < dt * 16) {
            boat.wake.push({
              x: boat.x - Math.cos(boat.angle) * 20,
              y: boat.y - Math.sin(boat.angle) * 20,
              life: 1.0,
              r: 6 + Math.random() * 4
            });
          }
        } else if (mag > 0) {
          // Dampen velocity when bumping shoreline
          boat.vx *= 0.6;
          boat.vy *= 0.6;
        }

        player.x = boat.x;
        player.y = boat.y;
        player.angle = boat.angle;
      }

      // Update wake trail
      for (let i = boat.wake.length - 1; i >= 0; i--) {
        boat.wake[i].life -= dt * 0.9;
        boat.wake[i].r += dt * 14;
        if (boat.wake[i].life <= 0) boat.wake.splice(i, 1);
      }
    }

    return {
      player,
      boat,
      reset,
      canBoard,
      findDisembarkPoint,
      tryToggleBoat,
      triggerPulse,
      update
    };
  }

  global.LanternPlayer = { createPlayerSystem };
})(window);
