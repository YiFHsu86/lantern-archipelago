(function (global) {
  'use strict';

  function drawMinimap(ctx, width, world, playerSys, quests) {
    const size = 186;
    const pad = 18;
    const x0 = width - size - pad;
    const y0 = pad;
    const scaleX = (size - 20) / world.width;
    const scaleY = (size - 20) / world.height;
    const ox = x0 + 10;
    const oy = y0 + 10;

    ctx.save();

    // Panel backdrop
    ctx.fillStyle = 'rgba(10, 18, 34, 0.84)';
    ctx.strokeStyle = 'rgba(255, 206, 126, 0.45)';
    ctx.lineWidth = 1.6;
    roundRect(ctx, x0, y0, size, size, 14);
    ctx.fill();
    ctx.stroke();

    // Inner ocean box
    ctx.save();
    roundRect(ctx, x0 + 5, y0 + 5, size - 10, size - 10, 10);
    ctx.clip();

    ctx.fillStyle = '#122740';
    ctx.fillRect(x0 + 5, y0 + 5, size - 10, size - 10);

    // Subtle nautical grid
    ctx.strokeStyle = 'rgba(130, 182, 224, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const gx = x0 + (size / 4) * i;
      const gy = y0 + (size / 4) * i;
      ctx.beginPath();
      ctx.moveTo(gx, y0 + 5);
      ctx.lineTo(gx, y0 + size - 5);
      ctx.moveTo(x0 + 5, gy);
      ctx.lineTo(x0 + size - 5, gy);
      ctx.stroke();
    }

    // Islands
    for (const isl of world.islands) {
      ctx.beginPath();
      for (let i = 0; i < isl.points.length; i++) {
        const px = ox + isl.points[i].x * scaleX;
        const py = oy + isl.points[i].y * scaleY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = isl.minimapColor;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 238, 198, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Dock pip
      const dx = ox + isl.dock.x * scaleX;
      const dy = oy + isl.dock.y * scaleY;
      ctx.fillStyle = '#d4a36a';
      ctx.fillRect(dx - 2, dy - 2, 4, 4);
    }

    const p = playerSys.player;
    const b = playerSys.boat;
    const px = ox + p.x * scaleX;
    const py = oy + p.y * scaleY;

    // Quest target marker + dashed route
    const step = quests.getCurrentStep();
    if (step) {
      const tx = ox + step.x * scaleX;
      const ty = oy + step.y * scaleY;

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(255, 214, 102, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();

      const pulse = 5 + Math.sin(world.elapsed * 5.2) * 2.5;
      ctx.beginPath();
      ctx.arc(tx, ty, pulse + 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 212, 92, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(tx, ty, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffda6b';
      ctx.fill();
    }

    // Boat marker when on foot
    if (!p.inBoat) {
      const bx = ox + b.x * scaleX;
      const by = oy + b.y * scaleY;
      ctx.fillStyle = '#7fe4ff';
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player marker with heading
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(p.angle);
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.moveTo(6.5, 0);
    ctx.lineTo(-4.5, -4);
    ctx.lineTo(-2.5, 0);
    ctx.lineTo(-4.5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore(); // end clip

    // Compass letters
    ctx.fillStyle = 'rgba(255, 228, 173, 0.82)';
    ctx.font = '700 10px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', x0 + size / 2, y0 + 16);
    ctx.fillText('S', x0 + size / 2, y0 + size - 8);
    ctx.fillText('W', x0 + 13, y0 + size / 2 + 3);
    ctx.fillText('E', x0 + size - 13, y0 + size / 2 + 3);

    // Mini legend underneath
    ctx.fillStyle = 'rgba(10, 18, 34, 0.78)';
    roundRect(ctx, x0, y0 + size + 6, size, 24, 8);
    ctx.fill();
    ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    const currIsl = world.getIslandAt(p.x, p.y, 40);
    ctx.fillStyle = '#e8d8b5';
    ctx.fillText(currIsl ? currIsl.name : 'Open Dusk Sea', x0 + size / 2, y0 + size + 22);

    ctx.restore();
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

  global.LanternMinimap = { drawMinimap };
})(window);
