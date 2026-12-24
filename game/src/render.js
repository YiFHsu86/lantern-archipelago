(function (global) {
  'use strict';

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function getLighting(timeOfDay) {
    // 0.0-0.25 dusk, 0.25-0.65 deep twilight/night, 0.65-0.85 dawn, 0.85-1.0 golden afternoon
    const phase = timeOfDay;
    let darkness = 0.26;
    let tint = [24, 28, 66];
    let label = 'Golden Dusk';

    if (phase < 0.25) {
      const t = phase / 0.25;
      darkness = lerp(0.14, 0.34, t);
      tint = [lerp(66, 26, t), lerp(36, 26, t), lerp(56, 68, t)];
      label = 'Golden Dusk';
    } else if (phase < 0.55) {
      const t = (phase - 0.25) / 0.3;
      darkness = lerp(0.34, 0.52, t);
      tint = [lerp(26, 10, t), lerp(26, 16, t), lerp(68, 46, t)];
      label = 'Starlit Night';
    } else if (phase < 0.78) {
      const t = (phase - 0.55) / 0.23;
      darkness = lerp(0.52, 0.22, t);
      tint = [lerp(10, 74, t), lerp(16, 40, t), lerp(46, 72, t)];
      label = 'Rose Dawn';
    } else {
      const t = (phase - 0.78) / 0.22;
      darkness = lerp(0.22, 0.14, t);
      tint = [lerp(74, 66, t), lerp(40, 36, t), lerp(72, 56, t)];
      label = 'Amber Twilight';
    }

    return {
      darkness,
      r: Math.round(tint[0]),
      g: Math.round(tint[1]),
      b: Math.round(tint[2]),
      label
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function createRenderer() {
    function render(ctx, width, height, camera, world, playerSys, quests, audio) {
      const light = getLighting(world.timeOfDay);
      const t = world.elapsed;
      const p = playerSys.player;
      const b = playerSys.boat;

      // 1. Ocean background
      const seaGrad = ctx.createLinearGradient(0, 0, 0, height);
      seaGrad.addColorStop(0, '#132a47');
      seaGrad.addColorStop(0.5, '#193b5c');
      seaGrad.addColorStop(1, '#122944');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(width / 2 - camera.x, height / 2 - camera.y);

      // 2. Animated ocean wave crests
      drawOceanWaves(ctx, camera, width, height, t);

      // 3. Island coastlines, shallow water, ground, docks
      for (const isl of world.islands) {
        drawIsland(ctx, isl, t);
      }

      // 4. Decorative ground props
      drawProps(ctx, world, quests, t);

      // 5. Boat wake & boat
      drawBoatWake(ctx, b);
      drawBoat(ctx, b, t, p.inBoat);

      // 6. Obstacles / landmarks / trees / stalls
      drawObstacles(ctx, world, t);

      // 7. NPCs
      drawNPCs(ctx, world, p, t);

      // 8. Player (when on foot)
      if (!p.inBoat) {
        drawPlayer(ctx, p, t);
      }

      // 9. Target ground ring in world
      const step = quests.getCurrentStep();
      if (step) {
        const pulse = 24 + Math.sin(t * 4.5) * 6;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 217, 102, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(step.x, step.y, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 217, 102, 0.16)';
        ctx.beginPath();
        ctx.arc(step.x, step.y, pulse * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 10. Ambient fireflies & volcano embers
      drawFireflies(ctx, world, t);

      // 11. Volumetric lighthouse beam (when lit)
      if (world.lighthouseLit) {
        drawLighthouseBeam(ctx, world);
      }

      // 12. Warm additive lantern glows
      drawLanternGlows(ctx, world, p, b, t, light.darkness);

      // 13. Guidance arrow orbiting player
      if (step) {
        drawGuidanceArrow(ctx, p, step, t);
      }

      ctx.restore();

      // 14. Day/night atmospheric wash
      ctx.save();
      ctx.fillStyle = 'rgba(' + light.r + ',' + light.g + ',' + light.b + ',' + light.darkness.toFixed(3) + ')';
      ctx.fillRect(0, 0, width, height);

      // Soft warm vignette around screen edges
      const vig = ctx.createRadialGradient(
        width / 2, height / 2, Math.min(width, height) * 0.36,
        width / 2, height / 2, Math.max(width, height) * 0.72
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(5,9,20,0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      // 15. HUD + Minimap
      drawHUD(ctx, width, height, world, playerSys, quests, audio, light);
      global.LanternMinimap.drawMinimap(ctx, width, world, playerSys, quests);
    }

    function drawOceanWaves(ctx, camera, width, height, t) {
      const stepX = 110;
      const stepY = 78;
      const startX = Math.floor((camera.x - width / 2 - 80) / stepX) * stepX;
      const endX = camera.x + width / 2 + 80;
      const startY = Math.floor((camera.y - height / 2 - 80) / stepY) * stepY;
      const endY = camera.y + height / 2 + 80;

      ctx.strokeStyle = 'rgba(130, 198, 232, 0.16)';
      ctx.lineWidth = 1.6;
      for (let y = startY; y < endY; y += stepY) {
        for (let x = startX; x < endX; x += stepX) {
          const ox = x + ((y / stepY) % 2 === 0 ? 0 : stepX / 2) + Math.sin(t * 1.1 + y * 0.01) * 10;
          const oy = y + Math.cos(t * 0.9 + x * 0.01) * 4;
          ctx.beginPath();
          ctx.moveTo(ox - 16, oy);
          ctx.quadraticCurveTo(ox, oy - 5, ox + 16, oy);
          ctx.stroke();
        }
      }
    }

    function traceIsland(ctx, isl, scale) {
      ctx.beginPath();
      for (let i = 0; i < isl.points.length; i++) {
        const px = isl.x + (isl.points[i].x - isl.x) * scale;
        const py = isl.y + (isl.points[i].y - isl.y) * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    function drawIsland(ctx, isl, t) {
      const foamPulse = 1.1 + Math.sin(t * 2 + isl.x * 0.01) * 0.025;
      // Shallow water shelf
      traceIsland(ctx, isl, foamPulse + 0.06);
      ctx.fillStyle = 'rgba(54, 146, 173, 0.28)';
      ctx.fill();

      // Animated shoreline foam
      traceIsland(ctx, isl, foamPulse);
      ctx.strokeStyle = 'rgba(218, 242, 250, 0.34)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Beach / rock rim
      traceIsland(ctx, isl, 1.0);
      ctx.fillStyle = isl.rimColor;
      ctx.fill();

      // Inner biome surface
      traceIsland(ctx, isl, 0.89);
      ctx.fillStyle = isl.groundColor;
      ctx.fill();

      // Timber dock
      const d = isl.dock;
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(d.x - d.w / 2 + 4, d.y - d.h / 2 + 5, d.w, d.h);
      ctx.fillStyle = '#7c5334';
      ctx.fillRect(d.x - d.w / 2, d.y - d.h / 2, d.w, d.h);
      ctx.strokeStyle = '#53351f';
      ctx.lineWidth = 1.5;
      const horiz = d.w > d.h;
      if (horiz) {
        for (let px = d.x - d.w / 2 + 8; px < d.x + d.w / 2; px += 10) {
          ctx.beginPath();
          ctx.moveTo(px, d.y - d.h / 2);
          ctx.lineTo(px, d.y + d.h / 2);
          ctx.stroke();
        }
      } else {
        for (let py = d.y - d.h / 2 + 8; py < d.y + d.h / 2; py += 10) {
          ctx.beginPath();
          ctx.moveTo(d.x - d.w / 2, py);
          ctx.lineTo(d.x + d.w / 2, py);
          ctx.stroke();
        }
      }
      // Corner bollards
      ctx.fillStyle = '#4a2e1a';
      const corners = [
        [d.x - d.w / 2 + 4, d.y - d.h / 2 + 4],
        [d.x + d.w / 2 - 4, d.y - d.h / 2 + 4],
        [d.x - d.w / 2 + 4, d.y + d.h / 2 - 4],
        [d.x + d.w / 2 - 4, d.y + d.h / 2 - 4]
      ];
      for (const c of corners) {
        ctx.beginPath();
        ctx.arc(c[0], c[1], 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawProps(ctx, world, quests, t) {
      for (const pr of world.props) {
        if (pr.type === 'plaza') {
          ctx.fillStyle = '#8b7f6e';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(244, 215, 165, 0.35)';
          ctx.lineWidth = 3;
          ctx.stroke();
          // Decorative lantern string circle
          ctx.strokeStyle = 'rgba(65, 48, 36, 0.5)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r - 22, 0, Math.PI * 2);
          ctx.stroke();
        } else if (pr.type === 'pond') {
          ctx.fillStyle = '#2d7b8c';
          ctx.beginPath();
          ctx.ellipse(pr.x, pr.y, pr.rx, pr.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#97b8a2';
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (pr.type === 'stonePath') {
          const steps = 11;
          for (let i = 0; i <= steps; i++) {
            const f = i / steps;
            const sx = lerp(pr.x1, pr.x2, f);
            const sy = lerp(pr.y1, pr.y2, f);
            ctx.fillStyle = '#aba192';
            ctx.beginPath();
            ctx.ellipse(sx, sy, 12, 8, 0.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (pr.type === 'torii') {
          ctx.save();
          ctx.translate(pr.x, pr.y);
          ctx.fillStyle = '#c4372d';
          ctx.fillRect(-34, -22, 8, 28);
          ctx.fillRect(26, -22, 8, 28);
          ctx.fillRect(-42, -26, 84, 8);
          ctx.fillStyle = '#2c2224';
          ctx.fillRect(-45, -30, 90, 5);
          ctx.restore();
        } else if (pr.type === 'treasureGlint' && !quests.state.collectedLens) {
          const s = 1 + Math.sin(t * 6) * 0.2;
          ctx.save();
          ctx.translate(pr.x, pr.y);
          ctx.fillStyle = '#734a26';
          ctx.fillRect(-13, -9, 26, 18);
          ctx.strokeStyle = '#f5cb5c';
          ctx.lineWidth = 2;
          ctx.strokeRect(-13, -9, 26, 18);
          ctx.fillStyle = '#fff1a8';
          ctx.beginPath();
          ctx.arc(0, -14, 5 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (pr.type === 'emberCrystal' && !quests.state.collectedEmber) {
          ctx.save();
          ctx.translate(pr.x, pr.y);
          ctx.fillStyle = '#ff7b2e';
          ctx.beginPath();
          ctx.moveTo(0, -16);
          ctx.lineTo(11, 4);
          ctx.lineTo(0, 12);
          ctx.lineTo(-11, 4);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffe082';
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(5, 3);
          ctx.lineTo(-5, 3);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    function drawObstacles(ctx, world, t) {
      for (const o of world.obstacles) {
        ctx.save();
        ctx.translate(o.x, o.y);

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
        ctx.beginPath();
        ctx.ellipse(4, 6, o.r * 0.96, o.r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();

        if (o.type === 'stall') {
          ctx.fillStyle = o.color;
          roundRect(ctx, -26, -18, 52, 36, 6);
          ctx.fill();
          ctx.fillStyle = o.stripe;
          for (let sx = -20; sx <= 14; sx += 16) {
            ctx.fillRect(sx, -18, 7, 36);
          }
          ctx.strokeStyle = '#3d2415';
          ctx.lineWidth = 2;
          roundRect(ctx, -26, -18, 52, 36, 6);
          ctx.stroke();
          // Hanging paper lantern
          ctx.fillStyle = '#ffd275';
          ctx.beginPath();
          ctx.arc(0, -19, 5, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.type === 'cottage') {
          ctx.fillStyle = '#dfd1b4';
          ctx.fillRect(-24, -18, 48, 36);
          ctx.fillStyle = o.roof || '#8f4038';
          ctx.beginPath();
          ctx.moveTo(-29, -16);
          ctx.lineTo(0, -34);
          ctx.lineTo(29, -16);
          ctx.lineTo(29, 16);
          ctx.lineTo(-29, 16);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffd275';
          ctx.fillRect(-7, 6, 14, 10);
        } else if (o.type === 'shrine') {
          // Tiered shrine pavilion
          ctx.fillStyle = '#584c4c';
          roundRect(ctx, -44, -34, 88, 68, 8);
          ctx.fill();
          ctx.fillStyle = '#b9362e';
          roundRect(ctx, -36, -26, 72, 52, 6);
          ctx.fill();
          ctx.fillStyle = '#302933';
          roundRect(ctx, -26, -20, 52, 40, 6);
          ctx.fill();
          ctx.fillStyle = '#f2c15c';
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.type === 'shipwreck') {
          ctx.rotate(-0.32);
          ctx.fillStyle = '#634129';
          ctx.beginPath();
          ctx.moveTo(-54, 0);
          ctx.quadraticCurveTo(-24, -28, 48, -14);
          ctx.lineTo(54, 0);
          ctx.lineTo(48, 14);
          ctx.quadraticCurveTo(-24, 28, -54, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#3c2516';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          // Broken ribs & leaning mast with tattered sail
          ctx.fillStyle = '#472c1a';
          ctx.fillRect(-10, -14, 12, 28);
          ctx.strokeStyle = '#e7dec6';
          ctx.fillStyle = 'rgba(235, 224, 198, 0.85)';
          ctx.beginPath();
          ctx.moveTo(-4, -4);
          ctx.lineTo(22, -32);
          ctx.lineTo(36, -8);
          ctx.closePath();
          ctx.fill();
        } else if (o.type === 'volcano') {
          // Terraced basalt volcano cone + glowing magma caldera
          ctx.fillStyle = '#383036';
          ctx.beginPath();
          ctx.arc(0, 0, 72, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4d3e42';
          ctx.beginPath();
          ctx.arc(-3, -3, 52, 0, Math.PI * 2);
          ctx.fill();
          const pulse = 25 + Math.sin(t * 3.4) * 3;
          const lava = ctx.createRadialGradient(0, 0, 4, 0, 0, pulse + 10);
          lava.addColorStop(0, '#fff29e');
          lava.addColorStop(0.45, '#ff6d1f');
          lava.addColorStop(1, '#7a1f14');
          ctx.fillStyle = lava;
          ctx.beginPath();
          ctx.arc(0, 0, pulse + 6, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.type === 'lighthouse') {
          // Stone base
          ctx.fillStyle = '#7b7c82';
          ctx.beginPath();
          ctx.arc(0, 0, 38, 0, Math.PI * 2);
          ctx.fill();
          // Red & white striped tower
          ctx.fillStyle = '#f2ede2';
          ctx.beginPath();
          ctx.arc(0, -10, 27, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#c83e37';
          ctx.beginPath();
          ctx.arc(0, -18, 21, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f5f0e6';
          ctx.beginPath();
          ctx.arc(0, -25, 16, 0, Math.PI * 2);
          ctx.fill();
          // Lantern dome
          ctx.fillStyle = world.lighthouseLit ? '#fff4b0' : '#4a5a70';
          ctx.beginPath();
          ctx.arc(0, -30, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#272c38';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (o.type === 'pine') {
          const s = o.scale || 1;
          ctx.fillStyle = '#254a3a';
          ctx.beginPath();
          ctx.arc(0, 0, 18 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#33634c';
          ctx.beginPath();
          ctx.arc(-2, -4, 12 * s, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.type === 'sakura') {
          const s = o.scale || 1;
          ctx.fillStyle = '#cf7c9a';
          ctx.beginPath();
          ctx.arc(0, 0, 19 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f3b3c8';
          ctx.beginPath();
          ctx.arc(-3, -4, 12 * s, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.type === 'palm') {
          const s = o.scale || 1;
          ctx.fillStyle = '#5e432b';
          ctx.beginPath();
          ctx.arc(0, 0, 5 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#3b7548';
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.ellipse(Math.cos(a) * 11 * s, Math.sin(a) * 11 * s, 10 * s, 4 * s, a, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Rock / basalt
          ctx.fillStyle = o.type === 'basalt' ? '#39333a' : '#7a7870';
          ctx.beginPath();
          ctx.arc(0, 0, o.r * 0.92, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = o.type === 'basalt' ? '#514752' : '#96938a';
          ctx.beginPath();
          ctx.arc(-3, -3, o.r * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }
    }

    function drawBoatWake(ctx, boat) {
      for (const w of boat.wake) {
        ctx.strokeStyle = 'rgba(214, 240, 255, ' + (w.life * 0.42).toFixed(3) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function drawBoat(ctx, boat, t, hasPlayer) {
      ctx.save();
      ctx.translate(boat.x, boat.y + Math.sin(t * 2.4) * 1.6);
      ctx.rotate(boat.angle);

      // Water shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 27, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hull
      ctx.fillStyle = '#8b5732';
      ctx.beginPath();
      ctx.moveTo(28, 0);
      ctx.quadraticCurveTo(10, -14, -22, -11);
      ctx.lineTo(-25, 0);
      ctx.lineTo(-22, 11);
      ctx.quadraticCurveTo(10, 14, 28, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#472a14';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner deck
      ctx.fillStyle = '#b47b4a';
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.quadraticCurveTo(8, -9, -18, -7);
      ctx.lineTo(-18, 7);
      ctx.quadraticCurveTo(8, 9, 20, 0);
      ctx.closePath();
      ctx.fill();

      // Player seated inside boat
      if (hasPlayer) {
        ctx.fillStyle = '#2d687b';
        ctx.beginPath();
        ctx.arc(-7, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2d3ad';
        ctx.beginPath();
        ctx.arc(-5, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Billowing cream sail
      const billow = 7 + Math.min(8, boat.speed * 0.03) + Math.sin(t * 4) * 1.2;
      ctx.fillStyle = '#f8efd8';
      ctx.beginPath();
      ctx.moveTo(4, -15);
      ctx.quadraticCurveTo(4 + billow, 0, 4, 15);
      ctx.quadraticCurveTo(2, 0, 4, -15);
      ctx.fill();
      ctx.strokeStyle = '#c8b898';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Bow lantern
      ctx.fillStyle = '#ffda79';
      ctx.beginPath();
      ctx.arc(23, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function drawPlayer(ctx, player, t) {
      const bob = Math.sin(player.walkCycle) * 2;
      ctx.save();
      ctx.translate(player.x, player.y);

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 11, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(player.angle);

      // Cloak body
      ctx.fillStyle = '#2b6c80';
      ctx.beginPath();
      ctx.ellipse(-1, bob * 0.3, 10, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e7c67b';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Head & hood
      ctx.fillStyle = '#f4d6b0';
      ctx.beginPath();
      ctx.arc(2, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f4d5c';
      ctx.beginPath();
      ctx.arc(0, 0, 6.4, Math.PI * 0.55, Math.PI * 1.45);
      ctx.fill();

      // Handheld brass lantern
      ctx.fillStyle = '#ffdf78';
      ctx.beginPath();
      ctx.arc(11, 7 + bob * 0.5, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Lantern pulse ring
      if (player.pulseTimer > 0) {
        const prog = 1 - player.pulseTimer;
        ctx.strokeStyle = 'rgba(255, 224, 130, ' + (player.pulseTimer * 0.85).toFixed(3) + ')';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.x, player.y, 18 + prog * 120, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function drawNPCs(ctx, world, player, t) {
      let closestNpc = null;
      let closestDist = 115;
      for (const npc of world.npcs) {
        const d = Math.hypot(player.x - npc.x, player.y - npc.y);
        if (d < closestDist) {
          closestDist = d;
          closestNpc = npc;
        }
      }

      for (const npc of world.npcs) {
        const bob = Math.sin(npc.walkCycle) * 1.5;
        ctx.save();
        ctx.translate(npc.x, npc.y);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.beginPath();
        ctx.ellipse(0, 5, 9, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = npc.cloak;
        ctx.beginPath();
        ctx.arc(0, bob * 0.25, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = npc.hat;
        ctx.beginPath();
        ctx.arc(0, -3 + bob * 0.25, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Draw speech bubble only for the single nearest NPC so bubbles never overlap
      if (closestNpc) {
        ctx.save();
        ctx.translate(closestNpc.x, closestNpc.y);
        ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
        const txt = closestNpc.name + ': ' + closestNpc.line;
        const tw = ctx.measureText(txt).width + 16;
        ctx.fillStyle = 'rgba(13, 21, 38, 0.9)';
        ctx.strokeStyle = 'rgba(255, 210, 128, 0.5)';
        ctx.lineWidth = 1;
        roundRect(ctx, -tw / 2, -40, tw, 22, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8ebd0';
        ctx.textAlign = 'center';
        ctx.fillText(txt, 0, -25);
        ctx.restore();
      }
    }

    function drawFireflies(ctx, world, t) {
      for (const f of world.fireflies) {
        const fx = f.x + Math.sin(t * f.speed + f.phase) * 14;
        const fy = f.y + Math.cos(t * f.speed * 0.8 + f.phase) * 12;
        const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3 + f.phase));
        ctx.fillStyle = f.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function drawLighthouseBeam(ctx, world) {
      const lh = world.landmarks.lighthouse;
      const ox = lh.x;
      const oy = lh.y - 30;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) {
        const a = world.beaconAngle + i * Math.PI;
        const grad = ctx.createRadialGradient(ox, oy, 10, ox, oy, 760);
        grad.addColorStop(0, 'rgba(255, 240, 165, 0.52)');
        grad.addColorStop(0.5, 'rgba(255, 208, 102, 0.22)');
        grad.addColorStop(1, 'rgba(255, 190, 80, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.arc(ox, oy, 760, a - 0.16, a + 0.16);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function drawLanternGlows(ctx, world, player, boat, t, darkness) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const boost = 0.55 + darkness * 0.9;

      function glow(x, y, rad, rgbaInner) {
        const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
        g.addColorStop(0, rgbaInner);
        g.addColorStop(1, 'rgba(255, 170, 60, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const l of world.lanterns) {
        const fl = 0.92 + Math.sin(t * 5 + l.phase) * 0.08;
        glow(l.x, l.y, l.radius * fl, 'rgba(255, 196, 102, ' + (0.28 * boost).toFixed(3) + ')');
      }

      // Player lantern & boat bow lantern
      glow(player.x, player.y, 130 + player.pulseTimer * 120, 'rgba(255, 218, 130, ' + (0.34 * boost).toFixed(3) + ')');
      if (!player.inBoat) {
        glow(boat.x, boat.y, 85, 'rgba(130, 224, 255, ' + (0.24 * boost).toFixed(3) + ')');
      }

      if (world.lighthouseLit) {
        const lh = world.landmarks.lighthouse;
        glow(lh.x, lh.y - 30, 260, 'rgba(255, 236, 145, 0.55)');
      }

      ctx.restore();
    }

    function drawGuidanceArrow(ctx, player, step, t) {
      const dx = step.x - player.x;
      const dy = step.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 70) return;

      const a = Math.atan2(dy, dx);
      const orbit = 48 + Math.sin(t * 4) * 3;
      const ax = player.x + Math.cos(a) * orbit;
      const ay = player.y + Math.sin(a) * orbit;

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(a);
      ctx.fillStyle = '#ffd76b';
      ctx.strokeStyle = '#291c08';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-7, -7);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-7, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    function drawHUD(ctx, width, height, world, playerSys, quests, audio, light) {
      const p = playerSys.player;
      const step = quests.getCurrentStep();

      // Top-left Quest HUD card
      const cardW = 340;
      const cardH = 98;
      ctx.save();
      ctx.fillStyle = 'rgba(10, 18, 34, 0.84)';
      ctx.strokeStyle = 'rgba(255, 206, 126, 0.42)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, 18, 18, cardW, cardH, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffd478';
      ctx.font = '700 12px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      const header = quests.state.allComplete
        ? 'ALL QUESTS COMPLETE (3/3)'
        : 'QUEST ' + (step.questIndex + 1) + ' OF 3  •  ' + step.questTitle.toUpperCase();
      ctx.fillText(header, 32, 40);

      ctx.fillStyle = '#f5ecd9';
      ctx.font = '600 14px -apple-system, BlinkMacSystemFont, sans-serif';
      const objText = quests.state.allComplete
        ? 'The Great Lighthouse shines across the dusk archipelago!'
        : step.objective;
      wrapText(ctx, objText, 32, 62, cardW - 28, 18);

      // Distance indicator
      if (step) {
        const distM = Math.round(Math.hypot(step.x - p.x, step.y - p.y) / 4);
        ctx.fillStyle = '#9ac6e8';
        ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText('Target: ' + step.island + ' (' + distM + 'm)', 32, 104);
      }

      // Bottom-left status pill
      const modeText = (p.inBoat ? 'Sailing Boat' : 'On Foot') + '  •  ' + light.label + '  •  Audio: ' + (audio.isEnabled() ? 'On' : 'Off');
      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
      const mw = ctx.measureText(modeText).width + 28;
      ctx.fillStyle = 'rgba(10, 18, 34, 0.78)';
      roundRect(ctx, 18, height - 46, mw, 30, 10);
      ctx.fill();
      ctx.fillStyle = '#dce8f8';
      ctx.fillText(modeText, 32, height - 27);

      // Bottom-center contextual [E] prompt
      let promptText = '';
      if (quests.isNearCurrentTarget(p)) {
        promptText = '[E] ' + step.prompt;
      } else if (!p.inBoat && playerSys.canBoard()) {
        promptText = '[E] Board Dusk Sailboat';
      } else if (p.inBoat && playerSys.findDisembarkPoint()) {
        promptText = '[E] Disembark Ashore';
      }

      if (promptText) {
        ctx.font = '700 14px -apple-system, BlinkMacSystemFont, sans-serif';
        const pw = ctx.measureText(promptText).width + 36;
        const px = (width - pw) / 2;
        const py = height - 64;
        ctx.fillStyle = 'rgba(20, 30, 52, 0.9)';
        ctx.strokeStyle = '#ffd573';
        ctx.lineWidth = 1.6;
        roundRect(ctx, px, py, pw, 36, 18);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff2ce';
        ctx.textAlign = 'center';
        ctx.fillText(promptText, width / 2, py + 23);
      }

      // Toast banner
      if (quests.state.toastTimer > 0 && quests.state.toastText) {
        ctx.font = '600 14px -apple-system, BlinkMacSystemFont, sans-serif';
        const tw = ctx.measureText(quests.state.toastText).width + 40;
        const tx = (width - tw) / 2;
        const ty = 22;
        ctx.fillStyle = 'rgba(255, 206, 112, 0.94)';
        roundRect(ctx, tx, ty, tw, 36, 12);
        ctx.fill();
        ctx.fillStyle = '#1b1307';
        ctx.textAlign = 'center';
        ctx.fillText(quests.state.toastText, width / 2, ty + 23);
      }

      ctx.restore();
    }

    function wrapText(ctx, text, x, y, maxW, lineH) {
      const words = text.split(' ');
      let line = '';
      let cy = y;
      for (let i = 0; i < words.length; i++) {
        const test = line ? line + ' ' + words[i] : words[i];
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, x, cy);
          line = words[i];
          cy += lineH;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, x, cy);
    }

    return { render };
  }

  global.LanternRender = { createRenderer };
})(window);
