(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  const THEME_PALETTES = {
    coastal: { ground: '#596b47', hill1: '#687951', hill2: '#78885e', water: '#274d6e', road: '#9b8d72' },
    italian: { ground: '#6d7e4b', hill1: '#7e8f58', hill2: '#929e67', water: '#2c6887', road: '#b8a682' },
    desert:  { ground: '#c7a770', hill1: '#d3b57f', hill2: '#dec28d', water: '#296c87', road: '#b28f56' },
    winter:  { ground: '#cfd6dc', hill1: '#dde3e8', hill2: '#edf1f5', water: '#3a5d75', road: '#8f897e' },
    autumn:  { ground: '#6e7242', hill1: '#7e804b', hill2: '#908d56', water: '#2d5c78', road: '#a59373' },
    mud:     { ground: '#58623d', hill1: '#656e45', hill2: '#737c50', water: '#325268', road: '#7b6a53' }
  };

  class BattleRenderer {
    constructor(canvas, engine, viewTeam = 0) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.engine = engine;
      this.viewTeam = viewTeam; // 0 for player 1 / campaign / host; 1 for hotseat p2 or p2p guest

      this.camera = { x: engine.map.width / 2, y: engine.map.height / 2, zoom: 0.92 };
      this.cameraMode = 'hero'; // 'hero' | 'free'
      this.selectedIds = [];
      this.dragBox = null; // { x1, y1, x2, y2 } in screen coords
      this.hoverWorld = null;
      this.terrainCache = null;
      this.weatherParticles = this._createWeatherParticles();
      this._buildTerrainCache();
      this.centerOnHero(true);
    }

    centerOnHero(instant = false) {
      const hero = this.engine.getHero ? this.engine.getHero(this.viewTeam) : null;
      if (!hero) {
        this.fitMap();
        return;
      }
      if (instant) {
        this.camera.x = hero.x + (this.viewTeam === 0 ? 120 : -120);
        this.camera.y = hero.y;
        this.camera.zoom = 0.95;
      } else {
        this.camera.x += (hero.x - this.camera.x) * 0.14;
        this.camera.y += (hero.y - this.camera.y) * 0.14;
      }
    }

    fitMap() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const zx = rect.width / this.engine.map.width;
      const zy = rect.height / this.engine.map.height;
      this.camera.zoom = Math.max(0.45, Math.min(zx, zy) * 0.96);
      this.camera.x = this.engine.map.width / 2;
      this.camera.y = this.engine.map.height / 2;
    }

    _createWeatherParticles() {
      const list = [];
      for (let i = 0; i < 110; i++) {
        list.push({
          x: Math.random() * this.engine.map.width,
          y: Math.random() * this.engine.map.height,
          vx: (Math.random() - 0.5) * 18,
          vy: 40 + Math.random() * 65,
          len: 6 + Math.random() * 10
        });
      }
      return list;
    }

    _buildTerrainCache() {
      const map = this.engine.map;
      const off = document.createElement('canvas');
      off.width = map.width;
      off.height = map.height;
      const g = off.getContext('2d');
      const pal = THEME_PALETTES[map.theme] || THEME_PALETTES.italian;

      // Base painted canvas wash
      g.fillStyle = pal.ground;
      g.fillRect(0, 0, map.width, map.height);

      // Subtle organic terrain grain patches
      for (let i = 0; i < 160; i++) {
        const px = (Math.sin(i * 78.23) * 0.5 + 0.5) * map.width;
        const py = (Math.cos(i * 45.17) * 0.5 + 0.5) * map.height;
        const pr = 65 + (i % 7) * 28;
        g.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.015)' : 'rgba(255,255,255,0.014)';
        g.beginPath();
        g.arc(px, py, pr, 0, Math.PI * 2);
        g.fill();
      }

      // Contour hills
      (map.hills || []).forEach((h) => {
        g.save();
        g.translate(h.x, h.y);
        g.rotate(h.angle || 0);
        const layers = (h.level || 1) + 2;
        for (let l = 0; l < layers; l++) {
          const scale = 1 - l * 0.22;
          g.fillStyle = l === 0 ? pal.hill1 : pal.hill2;
          g.globalAlpha = 0.72;
          g.beginPath();
          g.ellipse(0, 0, h.rx * scale, h.ry * scale, 0, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = 'rgba(42, 34, 22, 0.22)';
          g.lineWidth = 2;
          g.stroke();
        }
        g.restore();
      });

      // Rivers & Seas
      (map.rivers || []).forEach((r) => {
        g.save();
        g.lineCap = 'round';
        g.lineJoin = 'round';
        // Bank shadow
        g.strokeStyle = 'rgba(48, 38, 26, 0.45)';
        g.lineWidth = r.width + 14;
        g.beginPath();
        r.points.forEach(([x, y], idx) => (idx === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
        g.stroke();

        // Main water body
        g.strokeStyle = pal.water;
        g.lineWidth = r.width;
        g.beginPath();
        r.points.forEach(([x, y], idx) => (idx === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
        g.stroke();

        // Fords
        (r.fords || []).forEach((f) => {
          g.fillStyle = pal.road;
          g.globalAlpha = 0.7;
          g.beginPath();
          g.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          g.fill();
          g.globalAlpha = 1;
          g.strokeStyle = '#d4af37';
          g.setLineDash([5, 5]);
          g.lineWidth = 2;
          g.stroke();
          g.setLineDash([]);
        });

        // Stone Bridges
        (r.bridges || []).forEach((b) => {
          g.save();
          g.translate(b.x, b.y);
          g.rotate(b.angle || 0);
          g.fillStyle = '#8d7f6a';
          g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
          g.strokeStyle = '#3c3226';
          g.lineWidth = 3;
          g.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
          g.fillStyle = '#a89a82';
          g.fillRect(-b.w / 2 + 6, -b.h / 2 + 7, b.w - 12, b.h - 14);
          g.restore();
        });
        g.restore();
      });

      // Walls / Sunken Roads
      (map.walls || []).forEach((w) => {
        g.strokeStyle = '#5c4b37';
        g.lineWidth = 8;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(w.x1, w.y1);
        g.lineTo(w.x2, w.y2);
        g.stroke();
        g.strokeStyle = '#a8967a';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(w.x1, w.y1);
        g.lineTo(w.x2, w.y2);
        g.stroke();
      });

      // Structures (Chateaux, Redoubts, Villages, Pyramids)
      (map.structures || []).forEach((s) => {
        g.save();
        if (s.type === 'pyramid') {
          const cx = s.x + s.w / 2;
          const cy = s.y + s.h / 2;
          g.fillStyle = '#d6b472';
          g.beginPath();
          g.moveTo(cx, s.y);
          g.lineTo(s.x + s.w, s.y + s.h);
          g.lineTo(s.x, s.y + s.h);
          g.closePath();
          g.fill();
          g.fillStyle = '#a88446';
          g.beginPath();
          g.moveTo(cx, s.y);
          g.lineTo(s.x + s.w, s.y + s.h);
          g.lineTo(cx, s.y + s.h);
          g.closePath();
          g.fill();
        } else if (s.type === 'redoubt') {
          g.fillStyle = '#736148';
          g.fillRect(s.x, s.y, s.w, s.h);
          g.strokeStyle = '#3b2e1f';
          g.lineWidth = 4;
          g.strokeRect(s.x, s.y, s.w, s.h);
          g.fillStyle = '#524432';
          g.fillRect(s.x + 12, s.y + 12, s.w - 24, s.h - 24);
        } else {
          // Chateau / Village cluster
          g.fillStyle = '#b4a58c';
          g.fillRect(s.x, s.y, s.w, s.h);
          g.strokeStyle = '#403428';
          g.lineWidth = 3;
          g.strokeRect(s.x, s.y, s.w, s.h);
          // Terracotta / slate roofs
          g.fillStyle = '#8b3a2e';
          g.fillRect(s.x + 10, s.y + 10, s.w * 0.42, s.h * 0.42);
          g.fillStyle = '#6c3c31';
          g.fillRect(s.x + s.w * 0.48, s.y + s.h * 0.42, s.w * 0.42, s.h * 0.45);
        }
        g.fillStyle = 'rgba(255,255,255,0.85)';
        g.font = 'bold 12px Georgia, serif';
        g.textAlign = 'center';
        g.fillText(s.name, s.x + s.w / 2, s.y - 8);
        g.restore();
      });

      // Forests
      (map.forests || []).forEach((f) => {
        g.save();
        g.fillStyle = map.theme === 'desert' ? 'rgba(62, 108, 48, 0.45)' : 'rgba(28, 64, 34, 0.42)';
        g.beginPath();
        g.ellipse(f.x, f.y, f.rx, f.ry, 0, 0, Math.PI * 2);
        g.fill();

        const trees = 26;
        for (let t = 0; t < trees; t++) {
          const ang = (t * 2.39996);
          const rad = Math.sqrt((t + 0.5) / trees);
          const tx = f.x + Math.cos(ang) * f.rx * rad * 0.85;
          const ty = f.y + Math.sin(ang) * f.ry * rad * 0.85;
          const tr = 12 + (t % 4) * 3;
          g.fillStyle = map.theme === 'winter' ? '#365442' : '#264d2b';
          g.beginPath();
          g.arc(tx, ty, tr, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = map.theme === 'winter' ? '#63806d' : '#3a703e';
          g.beginPath();
          g.arc(tx - 3, ty - 3, tr * 0.65, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      });

      this.terrainCache = off;
    }

    screenToWorld(sx, sy) {
      const rect = this.canvas.getBoundingClientRect();
      const cx = sx - rect.left - rect.width / 2;
      const cy = sy - rect.top - rect.height / 2;
      return {
        x: this.camera.x + cx / this.camera.zoom,
        y: this.camera.y + cy / this.camera.zoom
      };
    }

    render() {
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }

      const ctx = this.ctx;
      if (this.cameraMode === 'hero' && !this.dragBox) {
        this.centerOnHero(false);
      }
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Parchment / dark slate framing
      ctx.fillStyle = '#0d1520';
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Camera transform
      ctx.translate(rect.width / 2, rect.height / 2);
      ctx.scale(this.camera.zoom, this.camera.zoom);
      ctx.translate(-this.camera.x, -this.camera.y);

      // 1. Pre-rendered terrain
      if (this.terrainCache) {
        ctx.drawImage(this.terrainCache, 0, 0);
      }

      // 2. Ground Craters / Decals
      for (const dec of this.engine.decals) {
        ctx.fillStyle = `rgba(38, 28, 18, ${dec.alpha})`;
        ctx.beginPath();
        ctx.arc(dec.x, dec.y, dec.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Strategic Objectives
      this._renderObjectives(ctx);

      // 4. Order Waypoints & Attack Lines (for active team only!)
      this._renderOrderVectors(ctx);

      // 5. Regiments & Individual Animated Soldiers
      for (const u of this.engine.units) {
        if (u.state === 'destroyed') continue;
        this._renderUnit(ctx, u);
      }

      // 6. Projectiles (Roundshot, Canister, Pistol)
      for (const p of this.engine.projectiles) {
        ctx.fillStyle = p.type === 'canister' ? '#ffcf66' : p.type === 'pistol' ? '#ffe999' : '#1b1b1e';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.type === 'canister' ? 2.5 : p.type === 'pistol' ? 3.2 : 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6b. Hero Saber Slash Arcs & Artillery Target Markers
      for (const arc of this.engine.slashArcs || []) {
        const alpha = Math.max(0, arc.life / arc.maxLife);
        ctx.save();
        ctx.strokeStyle = arc.team === 0 ? `rgba(255, 224, 115, ${alpha})` : `rgba(255, 110, 110, ${alpha})`;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(arc.x, arc.y, 64, arc.angle - 0.95, arc.angle + 0.95);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(arc.x, arc.y, 70, arc.angle - 0.85, arc.angle + 0.85);
        ctx.stroke();
        ctx.restore();
      }
      for (const tm of this.engine.targetMarkers || []) {
        const alpha = Math.max(0, tm.life / tm.maxLife);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 174, 66, ${alpha})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(tm.x, tm.y, 44 * (1.2 - alpha * 0.3), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Smoke & Sparks
      for (const pt of this.engine.particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 8. Floating Combat Callouts
      for (const ft of this.engine.floatingTexts) {
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = 'bold 13px Cinzel, Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      // 9. Atmospheric Weather Effects
      this._renderWeather(ctx);

      ctx.restore();

      // 10. Screen-space Selection Box
      if (this.dragBox) {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const x = Math.min(this.dragBox.x1, this.dragBox.x2) - rect.left;
        const y = Math.min(this.dragBox.y1, this.dragBox.y2) - rect.top;
        const w = Math.abs(this.dragBox.x2 - this.dragBox.x1);
        const h = Math.abs(this.dragBox.y2 - this.dragBox.y1);
        ctx.fillStyle = 'rgba(212, 175, 55, 0.14)';
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 1.5;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        ctx.restore();
      }
    }

    _renderObjectives(ctx) {
      for (const obj of this.engine.objectives) {
        const ringColor = obj.owner === 0 ? '#3a7bf5' : obj.owner === 1 ? '#d94545' : '#d4af37';
        ctx.save();
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(obj.x, obj.y, obj.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = obj.owner === 0 ? 'rgba(58, 123, 245, 0.10)' : obj.owner === 1 ? 'rgba(217, 69, 69, 0.10)' : 'rgba(212, 175, 55, 0.08)';
        ctx.beginPath();
        ctx.arc(obj.x, obj.y, obj.radius, 0, Math.PI * 2);
        ctx.fill();

        // Flag pole at objective center
        ctx.fillStyle = '#2a2016';
        ctx.fillRect(obj.x - 1.5, obj.y - 22, 3, 22);
        ctx.fillStyle = ringColor;
        ctx.beginPath();
        ctx.moveTo(obj.x + 1.5, obj.y - 22);
        ctx.lineTo(obj.x + 20, obj.y - 16);
        ctx.lineTo(obj.x + 1.5, obj.y - 10);
        ctx.fill();

        ctx.font = 'bold 12px Cinzel, Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillText(obj.name, obj.x + 1, obj.y + obj.radius + 17);
        ctx.fillStyle = '#f8efd8';
        ctx.fillText(obj.name, obj.x, obj.y + obj.radius + 16);
        ctx.restore();
      }
    }

    _renderOrderVectors(ctx) {
      for (const u of this.engine.units) {
        if (u.team !== this.viewTeam || u.state === 'destroyed') continue;
        const isSel = this.selectedIds.includes(u.id);
        if (!isSel && !u.targetX && !u.targetUnitId) continue;

        if (u.targetX !== null && u.targetY !== null) {
          ctx.save();
          ctx.strokeStyle = isSel ? 'rgba(240, 207, 112, 0.85)' : 'rgba(240, 207, 112, 0.35)';
          ctx.lineWidth = isSel ? 2 : 1.2;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(u.x, u.y);
          ctx.lineTo(u.targetX, u.targetY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#f0cf70';
          ctx.beginPath();
          ctx.arc(u.targetX, u.targetY, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (u.targetUnitId) {
          const t = this.engine.units.find((e) => e.id === u.targetUnitId && e.state !== 'destroyed');
          if (t) {
            ctx.save();
            ctx.strokeStyle = isSel ? 'rgba(235, 82, 82, 0.8)' : 'rgba(235, 82, 82, 0.3)';
            ctx.lineWidth = isSel ? 2 : 1.2;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.moveTo(u.x, u.y);
            ctx.lineTo(t.x, t.y);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    }

    _renderUnit(ctx, u) {
      const isSelected = this.selectedIds.includes(u.id);
      const form = NG.FORMATIONS[u.formation] || NG.FORMATIONS.line;

      ctx.save();
      ctx.translate(u.x, u.y);

      // Commander Aura Ring
      if (u.category === 'commander' && u.state !== 'routing') {
        const r = (u.def.auraRadius || 220) * (u.team === 0 ? (this.engine.modifiers.auraMult || 1) : 1);
        ctx.strokeStyle = u.team === 0 ? 'rgba(212, 175, 55, 0.25)' : 'rgba(209, 69, 69, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Firing arc preview when selected
      if (isSelected && u.def.range > 85) {
        const range = u.def.range + u.elevation * 42;
        ctx.fillStyle = u.category === 'artillery' ? 'rgba(255, 166, 66, 0.08)' : 'rgba(240, 215, 120, 0.07)';
        ctx.strokeStyle = 'rgba(240, 215, 120, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (u.formation === 'skirmish' || u.formation === 'square') {
          ctx.arc(0, 0, range, 0, Math.PI * 2);
        } else {
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, range, u.facing - 0.95, u.facing + 0.95);
          ctx.closePath();
        }
        ctx.fill();
        ctx.stroke();
      }

      // Selection Halo
      if (isSelected) {
        ctx.strokeStyle = '#ffd85e';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 28, 22, u.facing + Math.PI / 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rotate into unit facing space to draw actual formation of soldiers!
      ctx.save();
      ctx.rotate(u.facing);

      const aliveRatio = Math.max(0.15, u.hp / u.maxHp);
      const visibleSoldiers = Math.max(1, Math.round(u.soldierCount * aliveRatio));

      if (u.category === 'commander') {
        this._drawHeroCharacter(ctx, u);
      } else if (u.category === 'artillery') {
        this._drawArtilleryBattery(ctx, u);
      } else if (u.category === 'cavalry') {
        this._drawCavalrySquadron(ctx, u, visibleSoldiers, form);
      } else {
        this._drawInfantryFormation(ctx, u, visibleSoldiers, form);
      }

      // Damage hit flash
      if (u.flashTimer > 0) {
        ctx.fillStyle = 'rgba(255, 90, 90, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Overhead Regimental Banner, Health & Morale Bars
      const barW = 38;
      const barY = -28;
      // Banner Flag
      const fac = NG.FACTIONS[u.faction] || NG.FACTIONS.france;
      const colors = fac.flagColors;
      ctx.fillStyle = '#20170f';
      ctx.fillRect(-barW / 2 - 1, barY - 14, 2, 16);
      if (colors) {
        const sw = 12 / colors.length;
        colors.forEach((c, idx) => {
          ctx.fillStyle = c;
          ctx.fillRect(-barW / 2 + 1 + idx * sw, barY - 14, sw + 0.5, 9);
        });
      }

      // HP Bar
      ctx.fillStyle = 'rgba(10, 14, 22, 0.82)';
      ctx.fillRect(-barW / 2, barY, barW, 8);
      ctx.fillStyle = u.team === 0 ? '#438bff' : '#e04848';
      ctx.fillRect(-barW / 2 + 1, barY + 1, (barW - 2) * (u.hp / u.maxHp), 3);
      // Morale Bar
      ctx.fillStyle = u.state === 'routing' ? '#ff3b3b' : '#f0c64b';
      ctx.fillRect(-barW / 2 + 1, barY + 5, (barW - 2) * (u.morale / 100), 2);

      // Marshal star badge or Routing icon
      if (u.marshalId) {
        ctx.fillStyle = '#ffd85e';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('★', -barW / 2 + 15, barY - 5);
      }
      if (u.state === 'routing') {
        ctx.fillStyle = '#ff6b6b';
        ctx.font = 'bold 10px Cinzel, serif';
        ctx.textAlign = 'center';
        ctx.fillText('ROUT', 0, barY - 4);
      } else if (u.isHero) {
        ctx.fillStyle = u.team === 0 ? '#ffe27a' : '#ff9a9a';
        ctx.font = 'bold 11px Cinzel, serif';
        ctx.textAlign = 'center';
        ctx.fillText(u.heroWoundedTimer > 0 ? 'UNHORSED' : u.name.toUpperCase(), 0, barY - 17);
      }

      ctx.restore();
    }

    _drawHeroCharacter(ctx, u) {
      const isPlayerHero = u.team === 0;

      // Golden or Crimson Hero Halo under feet/horse
      ctx.save();
      ctx.strokeStyle = isPlayerHero ? 'rgba(255, 216, 94, 0.85)' : 'rgba(225, 78, 78, 0.78)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Escort Chasseurs flanking behind Hero
      const escortCoords = [[-13, -12], [-13, 12]];
      escortCoords.forEach(([ex, ey]) => {
        ctx.fillStyle = isPlayerHero ? '#4a3525' : '#3a2b28';
        ctx.beginPath();
        ctx.ellipse(ex, ey, 4.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = u.def.coatColor;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.3, 0, Math.PI * 2);
        ctx.fill();
      });

      if (u.mounted && u.heroWoundedTimer <= 0) {
        // White Arabian Charger Marengo (or enemy bay charger)
        ctx.fillStyle = isPlayerHero ? '#f3efe6' : '#5e4032';
        ctx.beginPath();
        ctx.ellipse(0, 0, 10.5, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2d241b';
        ctx.lineWidth = 1;
        ctx.stroke();
        // Flowing mane/tail
        ctx.fillStyle = isPlayerHero ? '#dcd7cc' : '#261a14';
        ctx.fillRect(-12, -1.8, 3.5, 3.6);
      }

      // Napoleon's Coat (Captain Blue vs Consul Red/Gold vs Iconic Grey Greatcoat)
      let coat = u.def.coatColor;
      if (isPlayerHero) {
        coat = u.uniformStyle === 'captain' ? '#1f427d' : u.uniformStyle === 'consul' ? '#9c242b' : '#717984';
      }
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();

      // Gold Epaulets
      ctx.fillStyle = '#f0c850';
      ctx.fillRect(-1.5, -5.5, 3, 2);
      ctx.fillRect(-1.5, 3.5, 3, 2);

      // Drawn Curved Officer Saber
      ctx.strokeStyle = '#eef4ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(3, 2.5);
      ctx.lineTo(14.5, 5);
      ctx.stroke();

      // Iconic Black Bicorne Hat (worn sideways!) + Tricolor Cockade
      ctx.fillStyle = '#12151d';
      ctx.fillRect(-2.4, -6.2, 4.8, 12.4);
      ctx.fillStyle = isPlayerHero ? '#d4af37' : '#ffffff';
      ctx.fillRect(-0.8, -1.2, 1.8, 2.4);
    }

    _drawInfantryFormation(ctx, u, count, form) {
      const coat = u.def.coatColor;
      const hat = u.def.hatType;
      const plume = u.def.plumeColor;

      if (u.formation === 'square') {
        // Hollow Square! 4 crisp edges of bayonets
        const side = 15;
        for (let i = 0; i < count; i++) {
          const edge = i % 4;
          const t = ((Math.floor(i / 4) + 0.5) / Math.max(1, Math.ceil(count / 4)) - 0.5) * 2 * side;
          let sx = 0;
          let sy = 0;
          if (edge === 0) { sx = side; sy = t; }
          else if (edge === 1) { sx = -side; sy = t; }
          else if (edge === 2) { sx = t; sy = side; }
          else { sx = t; sy = -side; }
          this._drawSoldierDot(ctx, sx, sy, coat, hat, plume);
        }
        return;
      }

      const cols = u.formation === 'column' ? 4 : u.formation === 'skirmish' ? 7 : 10;
      const rows = Math.max(1, Math.ceil(count / cols));
      const sxStep = u.formation === 'skirmish' ? 7 : u.formation === 'column' ? 6.5 : 5.5;
      const syStep = u.formation === 'skirmish' ? 8.5 : 5.2;

      for (let i = 0; i < count; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const jx = u.formation === 'skirmish' ? ((i * 17) % 5) - 2 : 0;
        const jy = u.formation === 'skirmish' ? ((i * 23) % 5) - 2 : 0;
        const sx = ((rows - 1) / 2 - r) * sxStep + jx;
        const sy = (c - (cols - 1) / 2) * syStep + jy;
        this._drawSoldierDot(ctx, sx, sy, coat, hat, plume);
      }
    }

    _drawSoldierDot(ctx, sx, sy, coat, hat, plume) {
      // Bayonet musket glint forward (+x)
      ctx.strokeStyle = '#d4dae3';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx + 1, sy + 1);
      ctx.lineTo(sx + 5.5, sy + 1);
      ctx.stroke();

      // Shoulders / Coat
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.7, 0, Math.PI * 2);
      ctx.fill();

      // Shako / Bearskin / Mitre
      ctx.fillStyle = hat === 'bearskin' ? '#101014' : hat === 'turban' ? '#f4ebd9' : '#1b1d24';
      ctx.beginPath();
      ctx.arc(sx + 0.5, sy, hat === 'bearskin' ? 2.1 : 1.7, 0, Math.PI * 2);
      ctx.fill();

      // Plume accent
      ctx.fillStyle = plume || '#d4af37';
      ctx.fillRect(sx - 0.5, sy - 0.7, 1.4, 1.4);
    }

    _drawCavalrySquadron(ctx, u, count, form) {
      const horse = u.def.horseColor || '#4a3126';
      const coat = u.def.coatColor;
      const cols = u.formation === 'line' ? 7 : 4;
      const rows = Math.max(1, Math.ceil(count / cols));

      for (let i = 0; i < count; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const wedgeShift = u.formation === 'wedge' ? -Math.abs(c - (cols - 1) / 2) * 3 : 0;
        const sx = ((rows - 1) / 2 - r) * 10 + wedgeShift;
        const sy = (c - (cols - 1) / 2) * 8.5;

        // Horse oval
        ctx.fillStyle = horse;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 4.6, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rider
        ctx.fillStyle = coat;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
        ctx.fill();

        // Lance / Saber forward
        ctx.strokeStyle = (u.def.traits || []).includes('lancer') ? '#c93a3a' : '#e0e6ef';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sx + 1, sy);
        ctx.lineTo(sx + ((u.def.traits || []).includes('lancer') ? 9 : 6.5), sy);
        ctx.stroke();

        if (u.category === 'commander') {
          // Bicorne hat highlight
          ctx.fillStyle = '#11141c';
          ctx.fillRect(sx - 1.5, sy - 3, 3, 6);
          ctx.fillStyle = '#ffd85e';
          ctx.fillRect(sx - 0.8, sy - 0.8, 1.6, 1.6);
        }
      }
    }

    _drawArtilleryBattery(ctx, u) {
      const guns = Math.max(1, Math.round(4 * (u.hp / u.maxHp)));
      for (let i = 0; i < guns; i++) {
        const sy = (i - (guns - 1) / 2) * 12;
        // Carriage wheels
        ctx.fillStyle = '#3b2c1d';
        ctx.fillRect(-4, sy - 4, 5, 8);
        // Brass cannon barrel
        ctx.fillStyle = '#d4a63f';
        ctx.fillRect(-3, sy - 1.5, 11, 3);
        // Crewman
        ctx.fillStyle = u.def.coatColor;
        ctx.beginPath();
        ctx.arc(-7, sy + 2, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _renderWeather(ctx) {
      const w = this.engine.weather;
      const map = this.engine.map;
      if (w === 'fog') {
        ctx.fillStyle = 'rgba(225, 232, 238, 0.17)';
        ctx.fillRect(0, 0, map.width, map.height);
      } else if (w === 'rain' || w === 'snow') {
        ctx.save();
        ctx.strokeStyle = w === 'rain' ? 'rgba(180, 210, 240, 0.35)' : 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = w === 'rain' ? 1.2 : 2.5;
        for (const pt of this.weatherParticles) {
          pt.x += (w === 'rain' ? -2.2 : 0.7);
          pt.y += (w === 'rain' ? 9 : 2.2);
          if (pt.y > map.height) { pt.y = 0; pt.x = Math.random() * map.width; }
          if (pt.x < 0) pt.x = map.width;
          if (pt.x > map.width) pt.x = 0;

          ctx.beginPath();
          if (w === 'rain') {
            ctx.moveTo(pt.x, pt.y);
            ctx.lineTo(pt.x - 4, pt.y + pt.len);
            ctx.stroke();
          } else {
            ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }
  }

  NG.BattleRenderer = BattleRenderer;
})(window);
