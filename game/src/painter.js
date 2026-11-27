// The painter: every pixel of Gobble's world is drawn here on one canvas —
// the turkey, the farmer, the farmyard, the barn, the kitchen, the HUD and
// every screen. Autumn palette throughout; no image files, no fonts fetched.
import { FARMER, FIELD, LIVES, PALETTE, FONT } from './tuning.js';
import { farmerDrawX, farmerY, FARMER_CORNER, FARMER_SEARCH } from './farmer.js';
import { KIND_CORN, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN, KIND_PUMPKIN } from './obstacles.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_END = 'end';

export function createPainter(canvas) {
  const ctx = canvas.getContext('2d');
  const state = { width: 0, height: 0, scale: 1, offsetX: 0, offsetY: 0 };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    state.width = rect.width;
    state.height = rect.height;
    state.scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height) * dpr;
    state.offsetX = (canvas.width - FIELD.width * state.scale) / 2;
    state.offsetY = (canvas.height - FIELD.height * state.scale) / 2;
  }

  function drawTurkey(turkey) {
    const x = turkey.x;
    const y = turkey.y;
    const w = turkey.width;
    const h = turkey.height;
    const bob = Math.sin(turkey.runPhase) * (turkey.onGround ? 3 : 0);
    const blink = turkey.invulnerableLeft > 0 && Math.floor(turkey.invulnerableLeft * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    ctx.save();
    ctx.translate(x + w / 2, y + h + bob);
    if (turkey.hiding) ctx.globalAlpha = 0.25;
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.turkeyTail[i % PALETTE.turkeyTail.length];
      ctx.beginPath();
      ctx.ellipse(0, -34, 11, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -24, 26, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing, flapping with the run.
    const flap = Math.sin(turkey.runPhase * 2) * 0.35;
    ctx.save();
    ctx.translate(-4, -24);
    ctx.rotate(flap);
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(-8, 0, 18, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Legs, scissoring while running.
    const legSwing = Math.sin(turkey.runPhase) * 8;
    ctx.strokeStyle = '#f2a93b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -4);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
    // Head, beak and wattle.
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(20, -46, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(30, -48);
    ctx.lineTo(44, -44);
    ctx.lineTo(30, -40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ctx.beginPath();
    ctx.ellipse(28, -34, 4, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1410';
    ctx.beginPath();
    ctx.arc(24, -49, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFarmer(farmer, turkey) {
    // Clamped to the left edge: even at his furthest, the farmer stays in
    // frame, running at the edge of the screen, so the chase is always visible.
    const x = Math.max(-30, farmerDrawX(farmer, turkey));
    const y = farmerY();
    const swing = Math.sin(farmer.stride) * 10;
    ctx.save();
    ctx.translate(x + FARMER.width / 2, y + FARMER.height);
    // Legs.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-8, -34);
    ctx.lineTo(-8 + swing, 0);
    ctx.moveTo(8, -34);
    ctx.lineTo(8 - swing, 0);
    ctx.stroke();
    // Body: overalls and shirt.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-20, -72, 40, 42);
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-18, -52, 36, 26);
    // Arms reaching for the turkey.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(14, -64);
    ctx.lineTo(34 + Math.sin(farmer.armSwing) * 4, -52);
    ctx.moveTo(-14, -64);
    ctx.lineTo(-30, -48);
    ctx.stroke();
    // Head and straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(2, -84, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(2, -94, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-10, -108, 24, 14);
    // Moustache.
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-6, -80, 16, 4);
    ctx.restore();
    if (farmer.mood === FARMER_SEARCH) {
      ctx.fillStyle = '#fff';
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillText('?', x + FARMER.width / 2 - 6, y - 18);
    }
  }

  function drawObstacle(item) {
    const x = item.x;
    const y = item.y;
    if (item.kind === KIND_FENCE) {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(x, y + 8, item.width, 8);
      ctx.fillRect(x, y + 34, item.width, 8);
      ctx.fillStyle = '#8a6a3b';
      ctx.fillRect(x + 4, y, 8, item.height);
      ctx.fillRect(x + item.width - 12, y, 8, item.height);
    } else if (item.kind === KIND_HAY) {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.ellipse(x + item.width / 2, y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a87c2a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x + item.width / 2, y + item.height / 2, item.width / 2 - 10, item.height / 2 - 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#3b2a18';
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText('HIDE', x + item.width / 2 - 20, y + item.height / 2 + 5);
    } else if (item.kind === KIND_PUMPKIN) {
      ctx.fillStyle = '#e07b28';
      ctx.beginPath();
      ctx.arc(x + item.width / 2, y + item.height / 2, item.width / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b85c14';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + item.width / 2, y + 4);
      ctx.lineTo(x + item.width / 2, y + item.height - 4);
      ctx.stroke();
      ctx.fillStyle = '#3f7a2e';
      ctx.fillRect(x + item.width / 2 - 3, y - 6, 6, 10);
    } else if (item.kind === KIND_OVEN) {
      ctx.fillStyle = '#4a4a52';
      ctx.fillRect(x, y, item.width, item.height);
      ctx.fillStyle = '#2c2c33';
      ctx.fillRect(x + 10, y + 34, item.width - 20, 44);
      const flicker = 0.6 + Math.sin(item.bob * 6 + performance.now() / 90) * 0.4;
      ctx.fillStyle = `rgba(255,${Math.floor(120 + 80 * flicker)},30,${0.75 * flicker + 0.2})`;
      ctx.fillRect(x + 16, y + 40, item.width - 32, 32);
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(x + 8, y + 8, item.width - 16, 14);
      ctx.fillStyle = '#e5534b';
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText('OVEN!', x + item.width / 2 - 24, y - 8);
    } else if (item.kind === KIND_KNIFE) {
      ctx.save();
      ctx.translate(x + item.width / 2, y + item.height / 2);
      ctx.rotate(0.15);
      ctx.fillStyle = '#e8ecf2';
      ctx.beginPath();
      ctx.moveTo(-7, -30);
      ctx.lineTo(7, -30);
      ctx.lineTo(0, 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(-5, 18, 10, 14);
      ctx.restore();
    } else if (item.kind === KIND_CORN) {
      const bobY = Math.sin(item.bob) * 4;
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath();
      ctx.ellipse(x + item.width / 2, y + item.height / 2 + bobY, 11, 15, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f7a2e';
      ctx.beginPath();
      ctx.ellipse(x + item.width / 2 - 8, y + item.height / 2 + bobY, 5, 10, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBackground(world, time) {
    const zone = world.zone;
    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, zone.sky);
    sky.addColorStop(1, '#f7e0a8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun and drifting clouds.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(1080, 110, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const scroll = world.distanceMetres * 22;
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 - scroll * 0.3) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.ellipse(cx, 90 + i * 42, 70, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant trees / barn / kitchen silhouettes, parallaxed by distance.
    const far = (world.distanceMetres * 8) % 1280;
    ctx.fillStyle = 'rgba(90,60,30,0.35)';
    for (let i = 0; i < 6; i += 1) {
      const tx = ((i * 260 - far) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.moveTo(tx, FIELD.groundY);
      ctx.lineTo(tx + 34, FIELD.groundY - 90);
      ctx.lineTo(tx + 68, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    }
    if (world.distanceMetres >= 400 && world.distanceMetres < 850) {
      ctx.fillStyle = '#a83c2e';
      ctx.fillRect(980, FIELD.groundY - 150, 220, 150);
      ctx.fillStyle = '#7a2a20';
      ctx.beginPath();
      ctx.moveTo(960, FIELD.groundY - 150);
      ctx.lineTo(1090, FIELD.groundY - 220);
      ctx.lineTo(1220, FIELD.groundY - 150);
      ctx.closePath();
      ctx.fill();
    }
    if (world.distanceMetres >= 850) {
      ctx.fillStyle = '#5a3a2e';
      ctx.fillRect(40, FIELD.groundY - 190, 200, 190);
      ctx.fillStyle = '#e8e0d0';
      ctx.fillRect(70, FIELD.groundY - 150, 50, 50);
      ctx.fillRect(150, FIELD.groundY - 150, 50, 50);
      ctx.fillStyle = '#3b2a18';
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText('KITCHEN', 62, FIELD.groundY - 200);
    }
    // Ground.
    ctx.fillStyle = zone.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = zone.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 12);
    // Ground texture dashes scrolling with the run.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    const dash = (world.distanceMetres * 22) % 90;
    for (let x = -dash; x < FIELD.width; x += 90) {
      ctx.fillRect(x, FIELD.groundY + 44, 46, 6);
    }
    void time;
  }

  function drawHud(world) {
    const summary = {
      score: Math.floor(world.score),
      distance: Math.floor(world.distanceMetres),
      lives: world.lives,
    };
    ctx.fillStyle = PALETTE.hudBg;
    ctx.beginPath();
    ctx.roundRect(14, 12, 660, 86, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${summary.score}`, 30, 46);
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(`DISTANCE ${summary.distance} m  ·  ${world.zone.name}  ·  CORN ${world.cornCollected}  ·  BEST ${world.best}`, 30, 78);
    // Lives as hearts, top-right of the HUD panel.
    for (let i = 0; i < LIVES; i += 1) {
      const hx = 560 + i * 34;
      const hy = 34;
      ctx.fillStyle = i < summary.lives ? '#e5534b' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(hx, hy, 9, 0, Math.PI * 2);
      ctx.arc(hx + 16, hy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - 8, hy + 4);
      ctx.lineTo(hx + 8, hy + 20);
      ctx.lineTo(hx + 24, hy + 4);
      ctx.closePath();
      ctx.fill();
    }
    // Farmer proximity meter on the right.
    const gap = world.farmer.gap;
    const danger = 1 - gap / 320;
    ctx.fillStyle = PALETTE.hudBg;
    ctx.beginPath();
    ctx.roundRect(FIELD.width - 314, 12, 300, 86, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(world.farmer.mood === FARMER_SEARCH ? 'FARMER IS SEARCHING…' : world.farmer.mood === FARMER_CORNER ? 'HE IS RIGHT BEHIND YOU!' : 'FARMER', FIELD.width - 296, 40);
    ctx.fillStyle = '#3b2a18';
    ctx.fillRect(FIELD.width - 296, 54, 264, 18);
    ctx.fillStyle = danger > 0.66 ? '#e5534b' : danger > 0.33 ? '#f2a93b' : '#7fbf5a';
    ctx.fillRect(FIELD.width - 296, 54, 264 * danger, 18);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('ESCAPE AT 1200 m', FIELD.width - 296, 88);
    if (world.farmer.spottedFlash > 0 && Math.floor(world.farmer.spottedFlash * 8) % 2 === 0) {
      ctx.fillStyle = 'rgba(229,83,75,0.16)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = '#e5534b';
      ctx.font = `bold 34px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('SPOTTED!', FIELD.width / 2, 170);
      ctx.textAlign = 'left';
    }
  }

  // A panel sized to its own content: title, then each line, then the button,
  // then the footer — nothing overlaps, whatever the screen says.
  function drawPanel(title, lines, buttonLabel, footer) {
    const panelTop = 110;
    const titleY = panelTop + 62;
    const firstLineY = titleY + 52;
    const lineHeight = 34;
    const buttonTop = firstLineY + lines.length * lineHeight + 18;
    const footerY = buttonTop + (buttonLabel ? 104 : 30);
    const panelBottom = footerY + 30;
    ctx.fillStyle = 'rgba(20,12,6,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(FIELD.width / 2 - 340, panelTop, 680, panelBottom - panelTop, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = `bold 42px ${FONT}`;
    ctx.fillText(title, FIELD.width / 2, titleY);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    let y = firstLineY;
    for (const line of lines) {
      ctx.fillText(line, FIELD.width / 2, y);
      y += lineHeight;
    }
    if (buttonLabel) {
      ctx.fillStyle = '#e5534b';
      ctx.beginPath();
      ctx.roundRect(FIELD.width / 2 - 160, buttonTop, 320, 62, 12);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillText(buttonLabel, FIELD.width / 2, buttonTop + 40);
    }
    if (footer) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `18px ${FONT}`;
      ctx.fillText(footer, FIELD.width / 2, footerY);
    }
    ctx.textAlign = 'left';
  }

  function draw(world, screen, time) {
    resize();
    ctx.setTransform(state.scale, 0, 0, state.scale, state.offsetX, state.offsetY);
    ctx.fillStyle = '#1c1410';
    ctx.fillRect(-state.offsetX / state.scale, -state.offsetY / state.scale, FIELD.width + 200, FIELD.height + 200);
    drawBackground(world, time);
    for (const item of world.pool.items) drawObstacle(item);
    drawFarmer(world.farmer, world.turkey);
    drawTurkey(world.turkey);

    if (screen === SCREEN_TITLE) {
      drawPanel(
        'GOBBLE\u2019S GREAT ESCAPE',
        [
          'Thanksgiving is coming — and YOU are the dinner.',
          'Outrun Farmer Bram from the farmyard to the kitchen door,',
          'jump fences and ovens, hide behind hay, dodge the knives.',
          '',
          'SPACE / CLICK — jump      SHIFT / X — dash',
          'DOWN / hold low — hide behind hay',
          'SPACE again in the air — double jump',
          'P — pause      M — mute',
          `Best score ${world.best}  ·  Best distance ${world.bestDistance} m`,
        ],
        'START THE RUN  (Enter)',
        'Reach 1200 m to escape. Three lives. Mind the farmer.',
      );
    } else if (screen === SCREEN_PAUSED) {
      drawHud(world);
      drawPanel('PAUSED', ['The farmer waits for no turkey.', 'Take a breath — then run.'], 'RESUME  (P)', 'M — mute sound');
    } else if (screen === SCREEN_END) {
      drawHud(world);
      const escaped = world.outcome === 'escaped';
      drawPanel(
        escaped ? 'YOU ESCAPED!' : 'CAUGHT!',
        [
          escaped ? world.outcomeReason : world.outcomeReason,
          '',
          `Score ${Math.floor(world.score)}  ·  Distance ${Math.floor(world.distanceMetres)} m  ·  Corn ${world.cornCollected}`,
          `Dodged ${world.dodged}  ·  Hid ${world.hides} time${world.hides === 1 ? '' : 's'}  ·  Best ${world.best}`,
          escaped ? 'Gobble lives to gobble another day.' : 'The oven was already warm. Run again, faster.',
        ],
        'RUN AGAIN  (R / Enter)',
        'Click or press Enter to restart',
      );
    } else {
      drawHud(world);
      if (world.turkey.hiding) {
        ctx.fillStyle = PALETTE.text;
        ctx.font = `bold 24px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('HIDING… stay still, he is searching', FIELD.width / 2, 150);
        ctx.textAlign = 'left';
      }
      if (world.time < 3.5) {
        ctx.fillStyle = 'rgba(255,246,224,0.95)';
        ctx.font = `bold 30px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('RUN! The farmer is coming!', FIELD.width / 2, 200);
        ctx.textAlign = 'left';
      }
    }
  }

  return { draw, resize };
}
