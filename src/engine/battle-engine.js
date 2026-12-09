(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function dist(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function angleDiff(a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return dist(px, py, x1, y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return dist(px, py, x1 + t * dx, y1 + t * dy);
  }

  class BattleEngine {
    constructor(config) {
      this.map = NG.BATTLE_MAPS[config.mapId] || NG.BATTLE_MAPS.austerlitz_1805;
      this.mode = config.mode || 'campaign'; // 'campaign' | 'skirmish' | 'hotseat' | 'p2p_host' | 'p2p_client'
      this.modifiers = config.modifiers || {};
      this.chapter = config.chapter || null;
      this.playerFaction = config.playerFaction || 'france';
      this.enemyFaction = config.enemyFaction || (this.chapter?.enemyFaction || 'britain');
      this.weather = config.weather || this.map.weather || 'clear';

      this.time = 0;
      this.paused = false;
      this.speedMult = 1;
      this.ended = false;
      this.winnerTeam = null;
      this.endReason = '';

      // WeGo Hotseat mode state
      this.hotseat = {
        active: this.mode === 'hotseat',
        phase: 'planning_p1', // 'planning_p1' | 'planning_p2' | 'executing' | 'ended'
        execTimer: 0,
        execDuration: 12,
        turnNumber: 1
      };

      this.units = [];
      this.projectiles = [];
      this.particles = [];
      this.decals = [];
      this.floatingTexts = [];
      this.eventsLog = [];
      this.objectives = (this.map.objectives || []).map((o) => ({
        ...o,
        owner: -1, // -1 neutral, 0 team 0, 1 team 1
        captureProgress: 0 // -100..+100
      }));
      this.vp = [0, 0];

      this.nextUnitId = 1;
      this.midBattleTriggered = false;
      this.aiTimer = 0;
      this.abilityCooldowns = { 0: {}, 1: {} };
      this.activeBuffs = { 0: {}, 1: {} };
      this.heroInput = {
        0: { dx: 0, dy: 0, sprint: false },
        1: { dx: 0, dy: 0, sprint: false }
      };
      this.heroSkills = {
        0: { slash: 0, pistol: 0, barrage: 0, charge: 0, rally: 0 },
        1: { slash: 0, pistol: 0, barrage: 0, charge: 0, rally: 0 }
      };
      this.slashArcs = [];
      this.targetMarkers = [];
      this.heroKills = 0;
      this.enemyCommanderDefeated = false;

      this._spawnArmies(config.playerRoster, config.enemyRoster);
      this.logEvent(`Battle joined at ${this.map.name} (${this.weather.toUpperCase()}).`);
    }

    _spawnArmies(playerRoster, enemyRoster) {
      const pRect = this.map.playerSpawnRect;
      const eRect = this.map.enemySpawnRect;

      this._spawnTeamRoster(0, this.playerFaction, playerRoster, pRect, 0);
      this._spawnTeamRoster(1, this.enemyFaction, enemyRoster, eRect, Math.PI);
    }

    _spawnTeamRoster(team, factionId, roster, rect, facing) {
      const fBonus = NG.FACTIONS[factionId] || NG.FACTIONS.france;
      const mods = team === 0 ? this.modifiers : {};
      const count = roster.length;

      // Sort logically: artillery rear, infantry center, cavalry flanks, commander rear-center
      const cols = Math.max(2, Math.ceil(count / 4));
      roster.forEach((entry, idx) => {
        const def = NG.UNIT_TYPES[entry.type];
        if (!def) return;

        let xOffsetRatio = 0.55;
        if (def.category === 'artillery') xOffsetRatio = 0.22;
        else if (def.category === 'commander') xOffsetRatio = 0.14;
        else if (def.category === 'skirmisher') xOffsetRatio = 0.88;
        else if (def.category === 'cavalry') xOffsetRatio = 0.45;
        else xOffsetRatio = 0.65;

        const dir = team === 0 ? 1 : -1;
        const x = team === 0
          ? rect.x + rect.w * xOffsetRatio + ((idx % 2) * 34 - 17)
          : rect.x + rect.w * (1 - xOffsetRatio) + ((idx % 2) * 34 - 17);
        const ySpacing = rect.h / Math.max(1, count + 0.5);
        const y = rect.y + ySpacing * (idx + 0.8);

        const vet = NG.campaign ? NG.campaign.getVeterancyRank(entry.xp || 0) : { mult: 1, label: 'Recruits', badge: '' };
        const heroStats = (team === 0 && def.category === 'commander' && mods.heroStats) ? mods.heroStats : null;
        const hpScale = (entry.healthPct || 1.0) * (fBonus.hpMult || 1) * (def.category === 'cavalry' ? (mods.cavalryHpMult || 1) : 1) * vet.mult;
        let maxHp = Math.round(def.hp * (def.manpower / 100 || 1) * 1.15);
        if (def.category === 'commander') {
          maxHp = Math.round(240 + (heroStats ? heroStats.martial * 18 + heroStats.willpower * 10 : 65));
        }
        const currentHp = def.category === 'commander' ? maxHp : Math.max(Math.round(maxHp * 0.45), Math.round(maxHp * hpScale));
        const maxManpower = Math.round(def.manpower * (fBonus.manpowerMult || 1));

        const baseMorale = clamp(
          def.morale + (fBonus.moraleBonus || 0) + (mods.moraleFlat || 0) + (vet.mult > 1 ? 6 : 0),
          45,
          100
        );

        const unit = {
          id: 'u_' + (this.nextUnitId++),
          uid: entry.uid || null,
          team,
          faction: factionId,
          type: def.id,
          name: entry.name || def.name,
          category: def.category,
          marshalId: entry.marshalId || null,
          vetLabel: vet.label,
          vetBadge: vet.badge,
          x: clamp(x, 70, this.map.width - 70),
          y: clamp(y, 70, this.map.height - 70),
          vx: 0,
          vy: 0,
          facing,
          targetX: null,
          targetY: null,
          targetUnitId: null,
          formation: def.defaultFormation,
          allowedFormations: def.allowedFormations.slice(),
          ammoMode: 'auto', // 'auto' | 'roundshot' | 'canister'
          hp: currentHp,
          maxHp: Math.max(currentHp, maxHp),
          manpower: Math.max(1, Math.round(maxManpower * (currentHp / Math.max(currentHp, maxHp)))),
          maxManpower,
          soldierCount: def.soldierCount,
          morale: baseMorale,
          maxMorale: 100,
          stamina: 100,
          ammo: def.ammo + (def.category === 'artillery' ? (mods.artilleryAmmoBonus || 0) : (mods.infantryAmmoBonus || 0)),
          maxAmmo: def.ammo + (def.category === 'artillery' ? (mods.artilleryAmmoBonus || 0) : (mods.infantryAmmoBonus || 0)),
          reloadTimer: Math.random() * 0.6,
          meleeTimer: 0,
          state: 'idle', // 'idle' | 'moving' | 'firing' | 'melee' | 'charging' | 'routing' | 'destroyed'
          kills: 0,
          formationCooldown: 0,
          flashTimer: 0,
          auraBuffed: false,
          inCover: false,
          elevation: 0,
          aiReactTimer: 0,
          isHero: def.category === 'commander',
          heroWoundedTimer: 0,
          mounted: def.category === 'commander' ? true : def.category === 'cavalry',
          jumpY: 0,
          jumpVz: 0,
          aiming: false,
          weaponMode: 'saber',
          currentSpeed: 0,
          leanAngle: 0,
          hoofTimer: 0,
          uniformStyle: (team === 0 && this.chapter?.uniformStyle) || 'emperor',
          def
        };

        this.units.push(unit);
      });
    }

    logEvent(msg) {
      const m = Math.floor(this.time / 60);
      const s = Math.floor(this.time % 60);
      const ts = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      this.eventsLog.unshift({ time: ts, text: msg });
      if (this.eventsLog.length > 40) this.eventsLog.pop();
    }

    addFloatingText(x, y, text, color = '#f4ebd9') {
      this.floatingTexts.push({ x, y, text, color, life: 1.5, maxLife: 1.5 });
    }

    getElevationAt(x, y) {
      let elev = 0;
      (this.map.hills || []).forEach((h) => {
        const cos = Math.cos(-(h.angle || 0));
        const sin = Math.sin(-(h.angle || 0));
        const dx = x - h.x;
        const dy = y - h.y;
        const lx = dx * cos - dy * sin;
        const ly = dx * sin + dy * cos;
        const norm = (lx * lx) / (h.rx * h.rx) + (ly * ly) / (h.ry * h.ry);
        if (norm <= 1) elev = Math.max(elev, h.level || 1);
      });
      return elev;
    }

    isInForest(x, y) {
      return (this.map.forests || []).some((f) => {
        const dx = x - f.x;
        const dy = y - f.y;
        return (dx * dx) / (f.rx * f.rx) + (dy * dy) / (f.ry * f.ry) <= 1;
      });
    }

    getStructureAt(x, y) {
      return (this.map.structures || []).find(
        (s) => x >= s.x - 10 && x <= s.x + s.w + 10 && y >= s.y - 10 && y <= s.y + s.h + 10
      ) || null;
    }

    isNearWall(x, y) {
      return (this.map.walls || []).some((w) => pointToSegmentDist(x, y, w.x1, w.y1, w.x2, w.y2) <= 28);
    }

    getRiverState(x, y) {
      for (const r of this.map.rivers || []) {
        // Check bridge passability first
        for (const b of r.bridges || []) {
          if (Math.abs(x - b.x) <= b.w * 0.55 && Math.abs(y - b.y) <= b.h * 0.65) {
            return { inWater: false, onBridge: true, onFord: false, blocked: false };
          }
        }
        // Check ford passability
        for (const f of r.fords || []) {
          if (dist(x, y, f.x, f.y) <= f.r) {
            return { inWater: true, onBridge: false, onFord: true, blocked: false };
          }
        }
        // Check river centerline
        const pts = r.points;
        for (let i = 0; i < pts.length - 1; i++) {
          const d = pointToSegmentDist(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
          if (d <= r.width * 0.52) {
            return { inWater: true, onBridge: false, onFord: false, blocked: true, isSea: !!r.isSea };
          }
        }
      }
      return { inWater: false, onBridge: false, onFord: false, blocked: false };
    }

    // Command issuing (supports local, hotseat, and P2P network)
    issueCommand(team, cmd) {
      if (this.ended) return false;
      if (this.hotseat.active) {
        if (this.hotseat.phase === 'planning_p1' && team !== 0) return false;
        if (this.hotseat.phase === 'planning_p2' && team !== 1) return false;
        if (this.hotseat.phase === 'executing') return false;
      }

      if (cmd.type === 'move') {
        const ids = cmd.unitIds || [];
        const n = ids.length;
        ids.forEach((id, i) => {
          const u = this.units.find((x) => x.id === id && x.team === team);
          if (!u || u.state === 'destroyed' || u.state === 'routing') return;
          // Spread formation horizontally/perpendicularly when moving multiple units
          const offset = n > 1 ? (i - (n - 1) / 2) * 74 : 0;
          const ang = Math.atan2(cmd.y - u.y, cmd.x - u.x) + Math.PI / 2;
          u.targetX = clamp(cmd.x + Math.cos(ang) * offset, 50, this.map.width - 50);
          u.targetY = clamp(cmd.y + Math.sin(ang) * offset, 50, this.map.height - 50);
          u.targetUnitId = null;
        });
        return true;
      }

      if (cmd.type === 'attack') {
        const target = this.units.find((x) => x.id === cmd.targetId && x.team !== team && x.state !== 'destroyed');
        if (!target) return false;
        (cmd.unitIds || []).forEach((id) => {
          const u = this.units.find((x) => x.id === id && x.team === team);
          if (!u || u.state === 'destroyed' || u.state === 'routing') return;
          u.targetUnitId = target.id;
          u.targetX = null;
          u.targetY = null;
        });
        return true;
      }

      if (cmd.type === 'formation') {
        (cmd.unitIds || []).forEach((id) => {
          const u = this.units.find((x) => x.id === id && x.team === team);
          if (!u || u.state === 'destroyed' || u.state === 'routing') return;
          if (!u.allowedFormations.includes(cmd.formation)) return;
          if (u.formation !== cmd.formation) {
            u.formation = cmd.formation;
            u.formationCooldown = 1.4;
            this.addFloatingText(u.x, u.y - 24, NG.FORMATIONS[cmd.formation].short.toUpperCase(), '#f0cf70');
          }
        });
        return true;
      }

      if (cmd.type === 'ammoMode') {
        (cmd.unitIds || []).forEach((id) => {
          const u = this.units.find((x) => x.id === id && x.team === team && x.category === 'artillery');
          if (!u) return;
          u.ammoMode = cmd.ammoMode;
          this.addFloatingText(u.x, u.y - 24, `AMMO: ${cmd.ammoMode.toUpperCase()}`, '#ffae52');
        });
        return true;
      }

      if (cmd.type === 'halt') {
        (cmd.unitIds || []).forEach((id) => {
          const u = this.units.find((x) => x.id === id && x.team === team);
          if (!u) return;
          u.targetX = null;
          u.targetY = null;
          u.targetUnitId = null;
        });
        return true;
      }

      if (cmd.type === 'ability') {
        return this.triggerMarshalAbility(team, cmd.marshalId || 'napoleon', cmd.sourceUnitId);
      }

      if (cmd.type === 'hero_move') {
        this.heroInput[team] = {
          dx: clamp(cmd.dx || 0, -1, 1),
          dy: clamp(cmd.dy || 0, -1, 1),
          sprint: !!cmd.sprint,
          aiming: !!cmd.aiming,
          aimFacing: typeof cmd.aimFacing === 'number' ? cmd.aimFacing : null
        };
        const hero = this.getHero(team);
        if (hero) {
          hero.aiming = !!cmd.aiming;
          if (typeof cmd.aimFacing === 'number' && cmd.aiming) {
            hero.facing = cmd.aimFacing;
          }
          if (cmd.dx || cmd.dy) {
            hero.targetX = null;
            hero.targetY = null;
            hero.targetUnitId = null;
          }
        }
        return true;
      }

      if (cmd.type === 'hero_jump') {
        const hero = this.getHero(team);
        if (hero && hero.jumpY <= 0.1 && hero.stamina >= 12) {
          hero.jumpVz = 48;
          hero.stamina = Math.max(0, hero.stamina - 12);
          if (NG.sound && NG.sound.playHorseWhinny) NG.sound.playHorseWhinny();
          return true;
        }
        return false;
      }

      if (cmd.type === 'hero_slash') {
        return this.performHeroSlash(team, cmd.angle);
      }

      if (cmd.type === 'hero_pistol') {
        return this.performHeroPistol(team, cmd.x, cmd.y);
      }

      if (cmd.type === 'hero_barrage') {
        return this.performHeroBarrage(team, cmd.x, cmd.y);
      }

      if (cmd.type === 'hero_charge') {
        return this.performHeroChargeOrder(team);
      }

      if (cmd.type === 'hero_rally') {
        return this.performHeroRally(team);
      }

      if (cmd.type === 'hero_square') {
        return this.performHeroToggleSquare(team);
      }

      return false;
    }

    getHero(team) {
      return this.units.find((u) => u.team === team && u.category === 'commander') || null;
    }

    performHeroSlash(team, aimAngle) {
      const hero = this.getHero(team);
      if (!hero || hero.state === 'destroyed' || hero.heroWoundedTimer > 0) return false;
      const sk = this.heroSkills[team];
      if (sk.slash > 0) return false;
      sk.slash = 0.6;

      const ang = typeof aimAngle === 'number' ? aimAngle : hero.facing;
      hero.facing = ang;
      const stats = (team === 0 && this.modifiers.heroStats) || { martial: 5 };
      const gallopBonus = hero.currentSpeed > 95 ? 1.45 : 1.0;
      const dmg = Math.round((42 + stats.martial * 6) * gallopBonus);

      this.slashArcs.push({ x: hero.x, y: hero.y, angle: ang, life: 0.26, maxLife: 0.26, team });
      if (NG.sound && NG.sound.playSaberSlash) NG.sound.playSaberSlash();

      let hits = 0;
      for (const e of this.units) {
        if (e.team === team || e.state === 'destroyed') continue;
        const d = dist(hero.x, hero.y, e.x, e.y);
        if (d <= 98) {
          const diff = Math.abs(angleDiff(ang, Math.atan2(e.y - hero.y, e.x - hero.x)));
          if (diff <= 1.3 || d <= 42) {
            this._applyDamage(e, dmg, 12, hero, e.isHero ? 'HERO DUEL!' : gallopBonus > 1.1 ? 'GALLOP CLEAVE!' : 'SABER STRIKE!');
            this._spawnSparks(e.x, e.y, '#ffd866', 7);
            hits++;
            if (hits >= 5) break;
          }
        }
      }
      return true;
    }

    performHeroPistol(team, tx, ty) {
      const hero = this.getHero(team);
      if (!hero || hero.state === 'destroyed' || hero.heroWoundedTimer > 0) return false;
      const sk = this.heroSkills[team];
      if (sk.pistol > 0) return false;
      sk.pistol = 2.1;

      const ang = Math.atan2(ty - hero.y, tx - hero.x);
      hero.facing = ang;
      const stats = (team === 0 && this.modifiers.heroStats) || { martial: 5, tactics: 5 };
      const dmg = Math.round(52 + stats.tactics * 4 + stats.martial * 3);

      this.projectiles.push({
        type: 'pistol',
        team,
        sourceId: hero.id,
        x: hero.x + Math.cos(ang) * 16,
        y: hero.y + Math.sin(ang) * 16,
        vx: Math.cos(ang) * 840,
        vy: Math.sin(ang) * 840,
        life: 0.62,
        dmg,
        bounced: false
      });

      this.particles.push({
        type: 'smoke',
        x: hero.x + Math.cos(ang) * 18,
        y: hero.y + Math.sin(ang) * 18,
        vx: Math.cos(ang) * 30,
        vy: Math.sin(ang) * 30,
        r: 7,
        life: 0.9,
        maxLife: 0.9,
        color: 'rgba(240, 238, 230, 0.8)'
      });
      if (NG.sound && NG.sound.playPistol) NG.sound.playPistol();
      return true;
    }

    performHeroBarrage(team, tx, ty) {
      const hero = this.getHero(team);
      if (!hero || hero.state === 'destroyed' || hero.heroWoundedTimer > 0) return false;
      const sk = this.heroSkills[team];
      if (sk.barrage > 0) return false;
      sk.barrage = 13;

      const stats = (team === 0 && this.modifiers.heroStats) || { tactics: 5 };
      const dmg = Math.round((56 + stats.tactics * 5) * (team === 0 ? (this.modifiers.artilleryDamageMult || 1) : 1));
      const guns = this.units.filter((u) => u.team === team && u.category === 'artillery' && u.state !== 'destroyed');
      const originX = guns.length ? guns[0].x : hero.x;
      const originY = guns.length ? guns[0].y : hero.y;

      this.targetMarkers.push({ x: tx, y: ty, life: 1.6, maxLife: 1.6, color: '#ffae42' });
      this.addFloatingText(hero.x, hero.y - 34, 'FIRE THE BATTERY!', '#ffb84d');
      if (NG.sound) NG.sound.playCannon(false);

      for (let i = -1; i <= 1; i++) {
        const sx = tx + i * 26;
        const sy = ty + (i === 0 ? -18 : 16);
        const ang = Math.atan2(sy - originY, sx - originX);
        const d = dist(originX, originY, sx, sy);
        const speed = 520;
        this.projectiles.push({
          type: 'roundshot',
          team,
          sourceId: hero.id,
          x: originX,
          y: originY,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          life: Math.max(0.35, d / speed + 0.12),
          dmg,
          bounced: false
        });
      }
      return true;
    }

    performHeroChargeOrder(team) {
      const hero = this.getHero(team);
      if (!hero || hero.state === 'destroyed' || hero.heroWoundedTimer > 0) return false;
      const sk = this.heroSkills[team];
      if (sk.charge > 0) return false;
      sk.charge = 15;

      this.activeBuffs[team].ney = Math.max(this.activeBuffs[team].ney || 0, 8);
      const radius = 340 * (team === 0 ? (this.modifiers.auraMult || 1) : 1);
      const pushDist = 230;
      let count = 0;
      this.units.forEach((u) => {
        if (u.team !== team || u.id === hero.id || u.state === 'destroyed' || u.category === 'artillery') return;
        if (dist(u.x, u.y, hero.x, hero.y) <= radius) {
          if (u.state === 'routing') u.state = 'idle';
          u.morale = Math.min(100, u.morale + 10);
          u.targetUnitId = null;
          u.targetX = clamp(u.x + Math.cos(hero.facing) * pushDist, 60, this.map.width - 60);
          u.targetY = clamp(u.y + Math.sin(hero.facing) * pushDist, 60, this.map.height - 60);
          if (u.category === 'infantry' && u.allowedFormations.includes('column')) u.formation = 'column';
          count++;
        }
      });
      this.addFloatingText(hero.x, hero.y - 36, 'EN AVANT! FOLLOW YOUR EMPEROR!', '#ffd866');
      if (NG.sound) NG.sound.playBugleCharge();
      this.logEvent(`${hero.name} leads ${count} regiments forward in person!`);
      return true;
    }

    performHeroRally(team) {
      const hero = this.getHero(team);
      if (!hero || hero.state === 'destroyed') return false;
      const sk = this.heroSkills[team];
      if (sk.rally > 0) return false;
      sk.rally = 22;

      const stats = (team === 0 && this.modifiers.heroStats) || { charisma: 4, willpower: 4 };
      hero.hp = Math.min(hero.maxHp, hero.hp + 45 + stats.willpower * 5);
      hero.stamina = 100;
      hero.heroWoundedTimer = 0;
      this.triggerMarshalAbility(team, 'napoleon', hero.id);
      return true;
    }

    performHeroToggleSquare(team) {
      const hero = this.getHero(team);
      if (!hero || hero.state === 'destroyed') return false;
      const radius = 340 * (team === 0 ? (this.modifiers.auraMult || 1) : 1);
      const inf = this.units.filter(
        (u) => u.team === team && u.category === 'infantry' && u.state !== 'destroyed' && u.allowedFormations.includes('square') && dist(u.x, u.y, hero.x, hero.y) <= radius
      );
      if (!inf.length) return false;
      const anyNotSquare = inf.some((u) => u.formation !== 'square');
      const targetForm = anyNotSquare ? 'square' : 'line';
      inf.forEach((u) => {
        u.formation = targetForm;
        u.formationCooldown = 1.0;
        if (targetForm === 'square') {
          u.targetX = null;
          u.targetY = null;
        }
      });
      this.addFloatingText(hero.x, hero.y - 32, targetForm === 'square' ? 'FORMEZ LE CARRÉ!' : 'FORM BATTLE LINE!', '#8ecaff');
      if (NG.sound) NG.sound.playFormationChange();
      return true;
    }

    triggerMarshalAbility(team, marshalId, sourceUnitId) {
      const m = NG.MARSHALS[marshalId];
      if (!m) return false;
      const cdMap = this.abilityCooldowns[team];
      if ((cdMap[marshalId] || 0) > 0) return false;

      const mods = team === 0 ? this.modifiers : {};
      const cdMult = mods.abilityCooldownMult || 1;
      cdMap[marshalId] = m.abilityCooldown * cdMult;

      let source = this.units.find((u) => u.id === sourceUnitId && u.team === team && u.state !== 'destroyed')
        || this.units.find((u) => u.team === team && u.marshalId === marshalId && u.state !== 'destroyed')
        || this.units.find((u) => u.team === team && u.category === 'commander' && u.state !== 'destroyed');

      const sx = source ? source.x : this.map.width / 2;
      const sy = source ? source.y : this.map.height / 2;
      const radius = 340 * (mods.auraMult || 1);

      if (marshalId === 'napoleon') {
        this.units.forEach((u) => {
          if (u.team !== team || u.state === 'destroyed') return;
          if (dist(u.x, u.y, sx, sy) <= radius || team === 0) {
            u.morale = Math.min(100, u.morale + 22);
            if (u.state === 'routing' && u.morale >= 28) {
              u.state = 'idle';
              this.addFloatingText(u.x, u.y - 26, 'RALLIED!', '#5ee388');
            }
          }
        });
        this.addFloatingText(sx, sy - 34, "VIVE L'EMPEREUR!", '#ffd866');
      } else if (marshalId === 'murat') {
        this.activeBuffs[team].murat = 12;
        this.units.forEach((u) => {
          if (u.team === team && u.category === 'cavalry' && u.state !== 'destroyed') {
            u.stamina = 100;
            u.morale = Math.min(100, u.morale + 14);
          }
        });
        this.addFloatingText(sx, sy - 34, 'THUNDER OF THE SABERS!', '#f07be0');
      } else if (marshalId === 'davout') {
        this.activeBuffs[team].davout = 16;
        this.addFloatingText(sx, sy - 34, 'IRON DISCIPLINE!', '#7ec4ff');
      } else if (marshalId === 'ney') {
        this.activeBuffs[team].ney = 14;
        this.addFloatingText(sx, sy - 34, 'HEADLONG ASSAULT!', '#ff6e6e');
      } else if (marshalId === 'lannes') {
        this.activeBuffs[team].lannes = 15;
        this.addFloatingText(sx, sy - 34, 'SPEARHEAD SHOCK!', '#ffba52');
      } else if (marshalId === 'berthier') {
        this.activeBuffs[team].berthier = 16;
        this.addFloatingText(sx, sy - 34, 'GRAND STAFF COORDINATION!', '#b5ccff');
      } else {
        this.activeBuffs[team][marshalId] = 15;
        this.units.forEach((u) => {
          if (u.team === team && u.state !== 'destroyed') u.morale = Math.min(100, u.morale + 14);
        });
        this.addFloatingText(sx, sy - 34, m.abilityName.toUpperCase() + '!', '#ffd866');
      }

      if (NG.sound) NG.sound.playMarshalAbility();
      this.logEvent(`${m.name} activates "${m.abilityName}"!`);
      return true;
    }

    commitHotseatTurn() {
      if (!this.hotseat.active) return;
      if (this.hotseat.phase === 'planning_p1') {
        this.hotseat.phase = 'planning_p2';
      } else if (this.hotseat.phase === 'planning_p2') {
        this.hotseat.phase = 'executing';
        this.hotseat.execTimer = this.hotseat.execDuration;
        if (NG.sound) NG.sound.playOrder();
      }
    }

    update(dt) {
      if (this.ended) return;
      if (this.mode === 'p2p_client') {
        // Guest only animates local particles & projectiles visually; state comes from host snapshots
        this._updateParticles(dt);
        return;
      }

      if (this.hotseat.active) {
        if (this.hotseat.phase === 'planning_p1' || this.hotseat.phase === 'planning_p2') {
          return;
        }
        if (this.hotseat.phase === 'executing') {
          this.hotseat.execTimer -= dt;
          if (this.hotseat.execTimer <= 0) {
            this.hotseat.phase = 'planning_p1';
            this.hotseat.turnNumber += 1;
            this.logEvent(`Turn ${this.hotseat.turnNumber}: Command Planning Phase.`);
            return;
          }
        }
      } else if (this.paused) {
        return;
      }

      const simDt = Math.min(0.05, dt) * (this.hotseat.active ? 1 : this.speedMult);
      this.time += simDt;

      // Cooldowns & buffs
      [0, 1].forEach((team) => {
        Object.keys(this.abilityCooldowns[team]).forEach((k) => {
          if (this.abilityCooldowns[team][k] > 0) this.abilityCooldowns[team][k] = Math.max(0, this.abilityCooldowns[team][k] - simDt);
        });
        Object.keys(this.activeBuffs[team]).forEach((k) => {
          if (this.activeBuffs[team][k] > 0) this.activeBuffs[team][k] = Math.max(0, this.activeBuffs[team][k] - simDt);
        });
        Object.keys(this.heroSkills[team]).forEach((k) => {
          if (this.heroSkills[team][k] > 0) this.heroSkills[team][k] = Math.max(0, this.heroSkills[team][k] - simDt);
        });
      });
      for (let i = this.slashArcs.length - 1; i >= 0; i--) {
        this.slashArcs[i].life -= simDt;
        if (this.slashArcs[i].life <= 0) this.slashArcs.splice(i, 1);
      }
      for (let i = this.targetMarkers.length - 1; i >= 0; i--) {
        this.targetMarkers[i].life -= simDt;
        if (this.targetMarkers[i].life <= 0) this.targetMarkers.splice(i, 1);
      }

      // Scripted historical reinforcements!
      this._checkMidBattleEvent();

      // AI updates every 0.8s (only when single-player / campaign / skirmish vs AI)
      if (this.mode === 'campaign' || this.mode === 'skirmish') {
        this.aiTimer -= simDt;
        if (this.aiTimer <= 0) {
          this.aiTimer = 0.85;
          this._updateAI(1);
        }
      }

      this._updateAuras();
      this._updateUnits(simDt);
      this._updateProjectiles(simDt);
      this._updateParticles(simDt);
      this._updateObjectives(simDt);
      this._checkVictory();
    }

    _checkMidBattleEvent() {
      if (this.midBattleTriggered || !this.chapter || !this.chapter.midBattleEvent) return;
      const ev = this.chapter.midBattleEvent;
      if (this.time < ev.triggerSeconds) return;
      this.midBattleTriggered = true;

      this.logEvent(`REINFORCEMENTS: ${ev.title} — ${ev.text}`);
      if (NG.sound) NG.sound.playBugleCharge();

      (ev.spawns || []).forEach((sp) => {
        const def = NG.UNIT_TYPES[sp.type];
        if (!def) return;
        const isFrench = def.faction === 'france';
        const team = isFrench ? 0 : 1;
        const faction = isFrench ? this.playerFaction : def.faction;
        const maxHp = Math.round(def.hp * (def.manpower / 100 || 1) * 1.15);
        const unit = {
          id: 'u_' + (this.nextUnitId++),
          uid: null,
          team,
          faction,
          type: def.id,
          name: sp.name || def.name,
          category: def.category,
          marshalId: sp.marshalId || null,
          vetLabel: 'Fresh Reserves',
          vetBadge: '★',
          x: sp.x,
          y: sp.y,
          vx: 0,
          vy: 0,
          facing: team === 0 ? 0 : Math.PI,
          targetX: team === 0 ? sp.x + 220 : sp.x - 240,
          targetY: sp.y,
          targetUnitId: null,
          formation: def.defaultFormation,
          allowedFormations: def.allowedFormations.slice(),
          ammoMode: 'auto',
          hp: maxHp,
          maxHp,
          manpower: def.manpower,
          maxManpower: def.manpower,
          soldierCount: def.soldierCount,
          morale: Math.min(100, def.morale + 8),
          maxMorale: 100,
          stamina: 100,
          ammo: def.ammo,
          maxAmmo: def.ammo,
          reloadTimer: 0,
          meleeTimer: 0,
          state: 'moving',
          kills: 0,
          formationCooldown: 0,
          flashTimer: 0,
          auraBuffed: false,
          inCover: false,
          elevation: 0,
          aiReactTimer: 0,
          def
        };
        this.units.push(unit);
        this.addFloatingText(unit.x, unit.y - 30, 'REINFORCEMENTS!', '#ffd866');
      });

      if (this.onMidBattleBanner) {
        this.onMidBattleBanner(ev);
      }
    }

    _updateAuras() {
      const commanders = this.units.filter((u) => (u.category === 'commander' || u.marshalId) && u.state !== 'destroyed' && u.state !== 'routing');
      this.units.forEach((u) => {
        if (u.state === 'destroyed') return;
        u.auraBuffed = commanders.some((c) => {
          if (c.team !== u.team) return false;
          const r = (c.def.auraRadius || 200) * (c.team === 0 ? (this.modifiers.auraMult || 1) : 1);
          return dist(u.x, u.y, c.x, c.y) <= r;
        });
      });
    }

    _updateUnits(dt) {
      for (const u of this.units) {
        if (u.state === 'destroyed') continue;

        if (u.flashTimer > 0) u.flashTimer = Math.max(0, u.flashTimer - dt);
        if (u.formationCooldown > 0) u.formationCooldown = Math.max(0, u.formationCooldown - dt);
        if (u.reloadTimer > 0) u.reloadTimer = Math.max(0, u.reloadTimer - dt);
        if (u.meleeTimer > 0) u.meleeTimer = Math.max(0, u.meleeTimer - dt);
        if (u.heroWoundedTimer > 0) {
          u.heroWoundedTimer = Math.max(0, u.heroWoundedTimer - dt);
          if (u.heroWoundedTimer === 0) {
            u.hp = Math.round(u.maxHp * 0.45);
            this.addFloatingText(u.x, u.y - 30, 'BACK IN THE SADDLE!', '#ffd866');
          }
          continue;
        }

        // Environmental state
        u.elevation = this.getElevationAt(u.x, u.y);
        const inForest = this.isInForest(u.x, u.y);
        const struct = this.getStructureAt(u.x, u.y);
        const nearWall = this.isNearWall(u.x, u.y);
        u.inCover = inForest || !!struct || nearWall;

        // Direct WASD Horseback Roleplay Hero Physics!
        if (u.isHero) {
          // Vertical horse leap physics
          if (u.jumpY > 0 || u.jumpVz !== 0) {
            u.jumpY += u.jumpVz * dt;
            u.jumpVz -= 135 * dt;
            if (u.jumpY <= 0) {
              u.jumpY = 0;
              u.jumpVz = 0;
              if (NG.sound && NG.sound.playHoofbeat) NG.sound.playHoofbeat(true);
            }
          }

          const hIn = this.heroInput[u.team];
          const hasMove = hIn && (hIn.dx !== 0 || hIn.dy !== 0);
          if (hasMove) {
            const len = Math.hypot(hIn.dx, hIn.dy) || 1;
            const nx = hIn.dx / len;
            const ny = hIn.dy / len;
            const sprinting = hIn.sprint && u.stamina > 6 && !u.aiming;
            const baseHeroSpd = u.aiming ? 68 : 118;
            const targetSpd = baseHeroSpd * (sprinting ? 1.54 : 1.0);
            const targetAngle = Math.atan2(ny, nx);
            if (!u.aiming) {
              const turnDelta = angleDiff(u.facing, targetAngle);
              u.facing += clamp(turnDelta, -7.2 * dt, 7.2 * dt);
              u.leanAngle += (clamp(turnDelta * 0.45, -0.35, 0.35) - u.leanAngle) * Math.min(1, 10 * dt);
            } else {
              u.leanAngle *= 0.85;
            }
            const nextX = u.x + nx * targetSpd * dt;
            const nextY = u.y + ny * targetSpd * dt;
            const riv = this.getRiverState(nextX, nextY);
            if (!riv.blocked) {
              const fordMult = riv.onFord ? 0.72 : 1;
              const goalVx = nx * targetSpd * fordMult;
              const goalVy = ny * targetSpd * fordMult;
              u.vx += (goalVx - u.vx) * Math.min(1, 9.5 * dt);
              u.vy += (goalVy - u.vy) * Math.min(1, 9.5 * dt);
              u.x = clamp(u.x + u.vx * dt, 38, this.map.width - 38);
              u.y = clamp(u.y + u.vy * dt, 38, this.map.height - 38);
              u.currentSpeed = Math.hypot(u.vx, u.vy);
              u.state = sprinting ? 'charging' : 'moving';
              if (sprinting) u.stamina = Math.max(0, u.stamina - 15 * dt);
              else u.stamina = Math.min(100, u.stamina + 9 * dt);

              // Synced horse hoofbeats & dust trail
              if (u.jumpY <= 0.1) {
                u.hoofTimer -= dt;
                if (u.hoofTimer <= 0) {
                  u.hoofTimer = sprinting ? 0.18 : 0.31;
                  if (u.team === 0 && NG.sound && NG.sound.playHoofbeat) NG.sound.playHoofbeat(sprinting);
                  if (sprinting) {
                    this.particles.push({
                      type: 'smoke',
                      x: u.x - Math.cos(u.facing) * 10,
                      y: u.y - Math.sin(u.facing) * 10,
                      vx: (Math.random() - 0.5) * 12,
                      vy: (Math.random() - 0.5) * 12,
                      r: 3.5,
                      life: 0.48,
                      maxLife: 0.48,
                      color: 'rgba(182, 166, 140, 0.42)'
                    });
                  }
                }
              }
            } else {
              u.vx = 0;
              u.vy = 0;
              u.currentSpeed = 0;
            }
            u.morale = 100;
            continue;
          } else {
            // Smooth horse deceleration to halt
            u.vx *= Math.max(0, 1 - 10 * dt);
            u.vy *= Math.max(0, 1 - 10 * dt);
            u.currentSpeed = Math.hypot(u.vx, u.vy);
            u.leanAngle *= 0.85;
            if (u.currentSpeed > 4) {
              u.x = clamp(u.x + u.vx * dt, 38, this.map.width - 38);
              u.y = clamp(u.y + u.vy * dt, 38, this.map.height - 38);
            }
          }
        }

        // Morale recovery / routing checks
        if (u.state !== 'routing') {
          if (u.morale <= 14 && !(u.def.traits || []).includes('fearless')) {
            u.state = 'routing';
            u.targetUnitId = null;
            u.targetX = null;
            u.targetY = null;
            this.addFloatingText(u.x, u.y - 26, 'ROUTING!', '#ff5c5c');
            this.logEvent(`${u.name} breaks and routs from the field!`);
            // Chain panic to nearby allies
            this.units.forEach((ally) => {
              if (ally.team === u.team && ally.id !== u.id && ally.state !== 'destroyed' && dist(ally.x, ally.y, u.x, u.y) <= 110) {
                ally.morale = Math.max(5, ally.morale - 6);
              }
            });
          } else {
            const regen = u.auraBuffed ? 2.4 : 0.75;
            u.morale = Math.min(u.maxMorale, u.morale + regen * dt);
          }
        } else {
          // Routing flight toward own edge
          const fleeX = u.team === 0 ? 45 : this.map.width - 45;
          const ang = Math.atan2((this.map.height * 0.5) - u.y, fleeX - u.x);
          const fleeSpeed = u.def.speed * 1.25;
          u.x = clamp(u.x + Math.cos(ang) * fleeSpeed * dt, 35, this.map.width - 35);
          u.y = clamp(u.y + Math.sin(ang) * fleeSpeed * dt, 35, this.map.height - 35);
          u.facing = ang;
          const recovery = u.auraBuffed ? 3.5 : 1.2;
          u.morale = Math.min(100, u.morale + recovery * dt);
          if (u.morale >= 38 && u.hp > u.maxHp * 0.25) {
            u.state = 'idle';
            this.addFloatingText(u.x, u.y - 24, 'RALLIED!', '#6cf096');
          }
          continue;
        }

        // Resolve attack target position if pursuing an enemy
        let destX = u.targetX;
        let destY = u.targetY;
        let explicitTarget = null;
        if (u.targetUnitId) {
          explicitTarget = this.units.find((e) => e.id === u.targetUnitId && e.state !== 'destroyed');
          if (!explicitTarget) {
            u.targetUnitId = null;
          } else {
            const dToTarget = dist(u.x, u.y, explicitTarget.x, explicitTarget.y);
            const desiredRange = u.def.range > 85 ? u.def.range * 0.84 : 26;
            if (dToTarget > desiredRange && u.formation !== 'unlimbered' && u.formation !== 'square') {
              destX = explicitTarget.x;
              destY = explicitTarget.y;
            } else {
              destX = null;
              destY = null;
              // Turn toward target
              const targetAngle = Math.atan2(explicitTarget.y - u.y, explicitTarget.x - u.x);
              const diff = angleDiff(u.facing, targetAngle);
              u.facing += clamp(diff, -2.4 * dt, 2.4 * dt);
            }
          }
        }

        // Movement & Terrain Friction
        const mods = u.team === 0 ? this.modifiers : {};
        const fBonus = NG.FACTIONS[u.faction] || {};
        const form = NG.FORMATIONS[u.formation] || NG.FORMATIONS.line;

        if (destX !== null && destY !== null && u.formationCooldown <= 0) {
          const dx = destX - u.x;
          const dy = destY - u.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d <= 12) {
            u.targetX = null;
            u.targetY = null;
            u.vx = 0;
            u.vy = 0;
            if (u.state === 'moving' || u.state === 'charging') u.state = 'idle';
          } else {
            const desiredAngle = Math.atan2(dy, dx);
            const turnRate = u.category === 'cavalry' ? 4.2 : 2.9;
            u.facing += clamp(angleDiff(u.facing, desiredAngle), -turnRate * dt, turnRate * dt);

            let speed = u.def.speed * form.speedMult * (fBonus.speedBonus ? 1 + fBonus.speedBonus : 1) * (mods.speedMult || 1);
            if (this.activeBuffs[u.team].ney) speed *= 1.3;
            if (this.weather === 'snow') speed *= 0.85;
            if (this.weather === 'heat') speed *= 0.92;
            if (u.stamina < 25) speed *= 0.72;
            if (inForest && u.category === 'cavalry') speed *= 0.62;
            if (inForest && u.category === 'artillery') speed *= 0.65;

            const nextX = u.x + Math.cos(desiredAngle) * speed * dt;
            const nextY = u.y + Math.sin(desiredAngle) * speed * dt;
            const riv = this.getRiverState(nextX, nextY);

            if (riv.blocked) {
              // Slide gently or stop at deep river bank
              u.vx = 0;
              u.vy = 0;
              u.targetX = null;
              u.targetY = null;
              if (u.team === 0) this.addFloatingText(u.x, u.y - 20, 'USE BRIDGE OR FORD!', '#8ecaff');
            } else {
              if (riv.onFord) speed *= 0.65 * (mods.fordSpeedMult || 1);
              u.vx = Math.cos(desiredAngle) * speed;
              u.vy = Math.sin(desiredAngle) * speed;
              u.x = clamp(u.x + u.vx * dt, 40, this.map.width - 40);
              u.y = clamp(u.y + u.vy * dt, 40, this.map.height - 40);
              u.stamina = Math.max(0, u.stamina - (u.category === 'cavalry' ? 4.2 : 2.1) * dt);
              u.state = (u.category === 'cavalry' && speed > 78) ? 'charging' : 'moving';
            }
          }
        } else {
          u.vx = 0;
          u.vy = 0;
          const regen = (this.weather === 'heat' ? 4.5 : 7.5) * (mods.staminaRegenMult || 1);
          u.stamina = Math.min(100, u.stamina + regen * dt);
          if (u.state === 'moving' || u.state === 'charging') u.state = 'idle';
        }

        // Soft unit separation (avoid stacking identically)
        for (const other of this.units) {
          if (other.id === u.id || other.state === 'destroyed') continue;
          const d = dist(u.x, u.y, other.x, other.y);
          const minSep = u.team === other.team ? 34 : 28;
          if (d > 0 && d < minSep) {
            const push = ((minSep - d) / minSep) * 32 * dt;
            u.x = clamp(u.x + ((u.x - other.x) / d) * push, 35, this.map.width - 35);
            u.y = clamp(u.y + ((u.y - other.y) / d) * push, 35, this.map.height - 35);
          }
        }

        // Melee Engagement
        const meleeEngaged = this._checkMeleeForUnit(u, dt);
        if (meleeEngaged) continue;

        // Ranged Fire
        if (u.def.firepower > 0 && u.ammo > 0 && u.formation !== 'limbered' && u.formationCooldown <= 0) {
          this._tryRangedFire(u, explicitTarget);
        }
      }
    }

    _checkMeleeForUnit(u, dt) {
      let nearestEnemy = null;
      let nearestD = 42;
      for (const e of this.units) {
        if (e.team === u.team || e.state === 'destroyed') continue;
        const d = dist(u.x, u.y, e.x, e.y);
        if (d < nearestD) {
          nearestD = d;
          nearestEnemy = e;
        }
      }
      if (!nearestEnemy) return false;

      u.state = 'melee';
      if (u.meleeTimer > 0) return true;
      u.meleeTimer = 0.65;

      const form = NG.FORMATIONS[u.formation] || NG.FORMATIONS.line;
      const eForm = NG.FORMATIONS[nearestEnemy.formation] || NG.FORMATIONS.line;
      const mods = u.team === 0 ? this.modifiers : {};
      const fBonus = NG.FACTIONS[u.faction] || {};

      let atk = u.def.meleeAttack * (form.meleeMult || 1);
      if (u.category === 'infantry' && mods.infantryMeleeMult) atk *= mods.infantryMeleeMult;
      if (this.activeBuffs[u.team].poniatowski) atk *= 1.4;

      // Charge shock if moving briskly or charging
      const isCharging = Math.hypot(u.vx, u.vy) > u.def.speed * 0.55;
      if (isCharging) {
        let charge = u.def.chargeBonus * (form.chargeMult || 1) * (fBonus.cavalryChargeBonus ? 1 + fBonus.cavalryChargeBonus : 1);
        if (u.category === 'cavalry' && mods.cavalryChargeMult) charge *= mods.cavalryChargeMult;
        if (this.activeBuffs[u.team].ney) charge *= 1.45;
        if (this.activeBuffs[u.team].murat && u.category === 'cavalry') charge *= 1.55;
        if (this.isInForest(nearestEnemy.x, nearestEnemy.y) && u.category === 'cavalry') charge *= 0.45;
        atk += charge * 0.45;
      }

      // Hollow Square anti-cavalry devastator!
      if (u.category === 'cavalry' && nearestEnemy.formation === 'square') {
        const reflectDmg = Math.round(32 * (eForm.antiCavalryReflect || 2.5));
        this._applyDamage(u, reflectDmg, 24, nearestEnemy, 'SHATTERED ON SQUARE!');
        this.addFloatingText(nearestEnemy.x, nearestEnemy.y - 28, 'SQUARE HOLDS!', '#75eb9d');
        // Knock cavalry backward slightly
        const backAng = Math.atan2(u.y - nearestEnemy.y, u.x - nearestEnemy.x);
        u.x = clamp(u.x + Math.cos(backAng) * 34, 40, this.map.width - 40);
        u.y = clamp(u.y + Math.sin(backAng) * 34, 40, this.map.height - 40);
        u.targetX = null;
        u.targetY = null;
        return true;
      }

      // Commander Duel callout!
      if (u.category === 'commander' && nearestEnemy.category === 'commander') {
        this.addFloatingText((u.x + nearestEnemy.x) / 2, u.y - 34, 'COMMANDERS CLASH!', '#ffe270');
      }

      const hpFactor = clamp(0.35 + 0.65 * (u.hp / u.maxHp), 0.35, 1.0);
      const defFactor = Math.max(8, nearestEnemy.def.meleeDefense * (this.activeBuffs[nearestEnemy.team].davout ? 1.35 : 1));
      const dmg = Math.max(4, Math.round((atk * hpFactor * 1.15) / (1 + defFactor * 0.032)));

      // Flank check
      const angToTarget = Math.atan2(nearestEnemy.y - u.y, nearestEnemy.x - u.x);
      const flankDot = Math.cos(angleDiff(nearestEnemy.facing, angToTarget));
      const isFlanked = flankDot > 0.2; // hitting from side/rear!
      const moraleHit = isFlanked ? 13 : 5.5;

      this._applyDamage(nearestEnemy, dmg, moraleHit, u, isFlanked ? 'FLANKED!' : null);
      this._spawnSparks((u.x + nearestEnemy.x) / 2, (u.y + nearestEnemy.y) / 2, '#f5d782', 4);
      return true;
    }

    _tryRangedFire(u, explicitTarget) {
      const mods = u.team === 0 ? this.modifiers : {};
      const fBonus = NG.FACTIONS[u.faction] || {};
      const elevRange = u.elevation * 42;
      const effectiveRange = u.def.range + elevRange;

      let target = explicitTarget;
      if (!target || dist(u.x, u.y, target.x, target.y) > effectiveRange) {
        // Pick closest valid enemy in range
        let bestD = effectiveRange;
        target = null;
        for (const e of this.units) {
          if (e.team === u.team || e.state === 'destroyed') continue;
          const d = dist(u.x, u.y, e.x, e.y);
          if (d <= bestD) {
            bestD = d;
            target = e;
          }
        }
      }
      if (!target) return;

      const d = dist(u.x, u.y, target.x, target.y);
      if (d > effectiveRange) return;

      // Turn smoothly toward target if idle
      const aimAngle = Math.atan2(target.y - u.y, target.x - u.x);
      const diff = angleDiff(u.facing, aimAngle);
      const maxArc = (u.formation === 'skirmish' || u.formation === 'square') ? Math.PI : 1.08;
      if (Math.abs(diff) > maxArc) {
        if (!u.targetX) u.facing += clamp(diff, -0.25, 0.25);
        return;
      }

      if (u.reloadTimer > 0) return;

      const form = NG.FORMATIONS[u.formation] || NG.FORMATIONS.line;
      let reload = u.def.reloadTime * (form.reloadMult || 1);
      if (this.weather === 'rain') reload *= 1.18;
      if (u.category === 'artillery') {
        reload *= (fBonus.artilleryReloadMult || 1) * (mods.artilleryReloadMult || 1);
        if (this.activeBuffs[u.team].berthier) reload *= 0.72;
      } else {
        if (this.activeBuffs[u.team].lannes) reload *= 0.78;
        if (this.activeBuffs[u.team].desaix) reload *= 0.74;
      }

      u.reloadTimer = Math.max(1.2, reload);
      u.ammo = Math.max(0, u.ammo - 1);
      u.state = 'firing';

      // Execute Shot
      if (u.category === 'artillery') {
        const useCanister = (u.ammoMode === 'canister' && d <= 210)
          || (u.ammoMode === 'auto' && d <= 165);
        this._fireArtillery(u, target, aimAngle, useCanister, mods);
      } else {
        this._fireMuskets(u, target, aimAngle, d, mods, fBonus, form);
      }
    }

    _fireMuskets(u, target, aimAngle, d, mods, fBonus, form) {
      const hpRatio = clamp(0.35 + 0.65 * (u.hp / u.maxHp), 0.35, 1.0);
      let acc = u.def.accuracy + (fBonus.accuracyBonus || 0) + (this.isInForest(u.x, u.y) && u.category === 'skirmisher' ? 0.12 : 0);
      if (this.weather === 'fog' && d > 160) acc *= 0.75;
      const distMult = clamp(1.15 - (d / (u.def.range + 60)) * 0.45, 0.5, 1.15);

      let dmg = u.def.firepower * hpRatio * form.firepowerMult * acc * distMult;
      if (u.category === 'infantry' && mods.infantryFireMult) dmg *= mods.infantryFireMult;
      if (this.activeBuffs[u.team].lannes) dmg *= 1.25;

      // Target cover & formation reductions
      const tForm = NG.FORMATIONS[target.formation] || NG.FORMATIONS.line;
      let reduction = 0;
      if (tForm.musketCoverBonus) reduction += tForm.musketCoverBonus;
      if (this.isInForest(target.x, target.y)) reduction += 0.35;
      const tStruct = this.getStructureAt(target.x, target.y);
      if (tStruct) reduction += tStruct.defenseBonus + (target.team === 0 ? (mods.coverBonus || 0) : 0);
      if (this.isNearWall(target.x, target.y)) reduction += 0.22;
      if (target.elevation > u.elevation) reduction += 0.12;
      dmg *= clamp(1 - reduction, 0.25, 1.2);

      // Flank bonus
      const flankDot = Math.cos(angleDiff(target.facing, aimAngle));
      const isFlanked = flankDot > 0.25;
      const finalDmg = Math.max(3, Math.round(dmg * (isFlanked ? 1.35 : 1.0)));
      const moraleHit = (finalDmg * 0.28) + (isFlanked ? 8 : 0);

      this._applyDamage(target, finalDmg, moraleHit, u, isFlanked ? 'ENFILADE!' : null);

      // Visual volley smoke & flashes
      const muzzleCount = Math.min(8, Math.max(3, Math.round(u.soldierCount * 0.3)));
      for (let i = 0; i < muzzleCount; i++) {
        const spread = (i / Math.max(1, muzzleCount - 1) - 0.5) * 32;
        const perp = aimAngle + Math.PI / 2;
        const mx = u.x + Math.cos(aimAngle) * 14 + Math.cos(perp) * spread;
        const my = u.y + Math.sin(aimAngle) * 14 + Math.sin(perp) * spread;
        this.particles.push({
          type: 'smoke',
          x: mx,
          y: my,
          vx: Math.cos(aimAngle) * (22 + Math.random() * 18),
          vy: Math.sin(aimAngle) * (22 + Math.random() * 18) - 4,
          r: 4 + Math.random() * 6,
          life: 1.4,
          maxLife: 1.4,
          color: 'rgba(235, 232, 224, 0.72)'
        });
      }
      this._spawnSparks(u.x + Math.cos(aimAngle) * 15, u.y + Math.sin(aimAngle) * 15, '#ffbb44', 3);
      if (NG.sound) NG.sound.playMusketVolley(hpRatio);
    }

    _fireArtillery(u, target, aimAngle, isCanister, mods) {
      if (NG.sound) NG.sound.playCannon(isCanister);

      // Big cannon smoke cloud
      for (let i = 0; i < 6; i++) {
        this.particles.push({
          type: 'smoke',
          x: u.x + Math.cos(aimAngle) * 18,
          y: u.y + Math.sin(aimAngle) * 18,
          vx: Math.cos(aimAngle + (Math.random() - 0.5) * 0.4) * (30 + Math.random() * 25),
          vy: Math.sin(aimAngle + (Math.random() - 0.5) * 0.4) * (30 + Math.random() * 25),
          r: 8 + Math.random() * 8,
          life: 2.1,
          maxLife: 2.1,
          color: 'rgba(220, 218, 212, 0.8)'
        });
      }

      if (isCanister) {
        // Immediate deadly grape cone
        const dmg = Math.round(u.def.firepower * 1.45 * (mods.artilleryDamageMult || 1));
        for (let p = -2; p <= 2; p++) {
          const a = aimAngle + p * 0.08;
          this.projectiles.push({
            type: 'canister',
            team: u.team,
            sourceId: u.id,
            x: u.x + Math.cos(a) * 18,
            y: u.y + Math.sin(a) * 18,
            vx: Math.cos(a) * 560,
            vy: Math.sin(a) * 560,
            life: 0.36,
            dmg: Math.round(dmg / 4.2),
            bounced: false
          });
        }
        this.addFloatingText(u.x, u.y - 24, 'CANISTER!', '#ff9640');
      } else {
        // Long-range Roundshot ballistics
        const acc = u.def.accuracy + (mods.artilleryAccuracyBonus || 0);
        const scatter = (1 - clamp(acc, 0.4, 0.92)) * 0.14;
        const shotAngle = aimAngle + (Math.random() - 0.5) * scatter;
        const dmg = Math.round(u.def.firepower * (mods.artilleryDamageMult || 1));
        this.projectiles.push({
          type: 'roundshot',
          team: u.team,
          sourceId: u.id,
          x: u.x + Math.cos(shotAngle) * 20,
          y: u.y + Math.sin(shotAngle) * 20,
          vx: Math.cos(shotAngle) * 440,
          vy: Math.sin(shotAngle) * 440,
          life: 1.45,
          dmg,
          bounced: false
        });
      }
    }

    _updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;

        // Check unit collision
        let hit = false;
        for (const u of this.units) {
          if (u.team === p.team || u.state === 'destroyed') continue;
          if (dist(p.x, p.y, u.x, u.y) <= (u.formation === 'skirmish' ? 22 : 28)) {
            const form = NG.FORMATIONS[u.formation] || NG.FORMATIONS.line;
            const mods = u.team === 0 ? this.modifiers : {};
            let dmg = p.dmg * (form.artilleryVuln || 1);
            const struct = this.getStructureAt(u.x, u.y);
            if (struct) dmg *= (1 - struct.defenseBonus * 0.6);
            if (this.isInForest(u.x, u.y)) dmg *= 0.72;
            const source = this.units.find((s) => s.id === p.sourceId);

            this._applyDamage(u, Math.max(4, Math.round(dmg)), p.type === 'canister' ? 9 : 12, source, u.formation === 'square' ? 'SQUARE SHELL-SHOCK!' : null);
            this._spawnSparks(p.x, p.y, '#7a5e44', 5);
            this.decals.push({ x: p.x, y: p.y, r: p.type === 'canister' ? 4 : 8, alpha: 0.45 });
            if (this.decals.length > 90) this.decals.shift();

            if (p.type === 'roundshot' && !p.bounced && this.weather !== 'mud') {
              // Roundshot ricochets once with halved damage!
              p.bounced = true;
              p.dmg = Math.round(p.dmg * 0.52);
              p.life = Math.min(p.life, 0.25);
              p.x += (p.vx / 440) * 32;
              p.y += (p.vy / 440) * 32;
            } else {
              hit = true;
            }
            break;
          }
        }

        if (hit || p.life <= 0 || p.x < 0 || p.x > this.map.width || p.y < 0 || p.y > this.map.height) {
          if (!hit && p.type === 'roundshot') {
            this.decals.push({ x: p.x, y: p.y, r: 7, alpha: 0.35 });
            if (this.decals.length > 90) this.decals.shift();
          }
          this.projectiles.splice(i, 1);
        }
      }
    }

    _applyDamage(target, dmg, moraleShock, attacker, bannerText) {
      if (target.state === 'destroyed') return;
      if (this.activeBuffs[target.team].davout) {
        dmg = Math.round(dmg * 0.78);
        moraleShock *= 0.5;
      }
      if (this.activeBuffs[target.team].poniatowski && target.category === 'cavalry') {
        moraleShock *= 0.3;
      }

      const prevHp = target.hp;
      target.hp = Math.max(0, target.hp - dmg);
      target.manpower = Math.max(0, Math.round(target.maxManpower * (target.hp / target.maxHp)));
      target.morale = Math.max(0, target.morale - moraleShock);
      target.flashTimer = 0.16;

      if (attacker) {
        const lostMen = Math.max(1, Math.round((prevHp - target.hp) * 0.55));
        attacker.kills += lostMen;
        if (attacker.isHero && attacker.team === 0) {
          this.heroKills += lostMen;
        }
      }

      if (bannerText && Math.random() < 0.65) {
        this.addFloatingText(target.x, target.y - 22, bannerText, '#ffad5c');
      }

      if (target.hp <= 0) {
        if (target.isHero) {
          if (target.team === 0) {
            target.heroWoundedTimer = 8;
            target.hp = Math.round(target.maxHp * 0.2);
            this.addFloatingText(target.x, target.y - 30, 'HORSE SHOT! REMOUNTING...', '#ff8a4d');
            this.logEvent(`${target.name} is unhorsed in thick combat and scrambles up sword in hand!`);
            return;
          } else if (!this.enemyCommanderDefeated) {
            this.enemyCommanderDefeated = true;
            this.vp[0] += 18;
            this.units.forEach((e) => {
              if (e.team === 1 && e.state !== 'destroyed') e.morale = Math.max(8, e.morale - 20);
            });
            this.addFloatingText(target.x, target.y - 34, 'COMMANDER DEFEATED!', '#ffd866');
            this.logEvent(`DUEL VICTORY: ${target.name} is driven wounded from the field!`);
          }
        }
        target.state = 'destroyed';
        target.manpower = 0;
        this.addFloatingText(target.x, target.y - 26, 'REGIMENT DESTROYED', '#ff4d4d');
        this.logEvent(`${target.name} has been wiped out!`);
      }
    }

    _spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 25 + Math.random() * 55;
        this.particles.push({
          type: 'spark',
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: 2.2,
          life: 0.35,
          maxLife: 0.35,
          color
        });
      }
    }

    _updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
        if (pt.type === 'smoke') pt.r += 4.5 * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 16 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    _updateObjectives(dt) {
      for (const obj of this.objectives) {
        let p0 = 0;
        let p1 = 0;
        for (const u of this.units) {
          if (u.state === 'destroyed' || u.state === 'routing') continue;
          if (dist(u.x, u.y, obj.x, obj.y) <= obj.radius) {
            if (u.team === 0) p0 += 1;
            else p1 += 1;
          }
        }
        if (p0 > p1) {
          obj.captureProgress = Math.min(100, obj.captureProgress + (p0 - p1) * 18 * dt);
        } else if (p1 > p0) {
          obj.captureProgress = Math.max(-100, obj.captureProgress - (p1 - p0) * 18 * dt);
        }

        const prevOwner = obj.owner;
        if (obj.captureProgress >= 65) obj.owner = 0;
        else if (obj.captureProgress <= -65) obj.owner = 1;

        if (obj.owner !== prevOwner && obj.owner !== -1) {
          this.logEvent(`${obj.owner === 0 ? 'Imperial French' : 'Coalition'} forces seize ${obj.name}!`);
          this.addFloatingText(obj.x, obj.y - 24, `${obj.name.toUpperCase()} CAPTURED!`, obj.owner === 0 ? '#6db3ff' : '#ff7b7b');
        }

        if (obj.owner === 0) this.vp[0] += (obj.points || 1) * 0.95 * dt;
        else if (obj.owner === 1) this.vp[1] += (obj.points || 1) * 0.95 * dt;
      }
    }

    _updateAI(aiTeam) {
      const myUnits = this.units.filter((u) => u.team === aiTeam && u.state !== 'destroyed' && u.state !== 'routing');
      const enemies = this.units.filter((u) => u.team !== aiTeam && u.state !== 'destroyed');
      if (!myUnits.length || !enemies.length) return;

      for (const u of myUnits) {
        // Closest enemy
        let nearE = null;
        let nearD = Infinity;
        let nearCav = null;
        let nearCavD = Infinity;
        for (const e of enemies) {
          if (e.state === 'routing' && u.category !== 'cavalry') continue;
          const d = dist(u.x, u.y, e.x, e.y);
          if (d < nearD) {
            nearD = d;
            nearE = e;
          }
          if (e.category === 'cavalry' && e.state !== 'routing' && d < nearCavD) {
            nearCavD = d;
            nearCav = e;
          }
        }
        if (!nearE) nearE = enemies[0];

        // Infantry Square Defense against incoming Cavalry
        if (u.category === 'infantry' && u.allowedFormations.includes('square')) {
          if (nearCav && nearCavD < 125 && u.formation !== 'square') {
            u.formation = 'square';
            u.formationCooldown = 1.2;
            u.targetX = null;
            u.targetY = null;
            continue;
          } else if (u.formation === 'square' && (!nearCav || nearCavD > 195)) {
            u.formation = 'line';
            u.formationCooldown = 1.0;
          }
        }

        if (u.category === 'artillery') {
          if (nearD < 85 && u.formation === 'unlimbered') {
            u.formation = 'limbered';
            u.targetX = aiTeam === 1 ? Math.min(this.map.width - 120, u.x + 180) : Math.max(120, u.x - 180);
            u.targetY = u.y;
          } else if (nearD > 160 && u.formation === 'limbered') {
            u.formation = 'unlimbered';
            u.targetX = null;
            u.targetY = null;
          } else if (u.formation === 'unlimbered') {
            u.targetUnitId = nearE.id;
          }
          continue;
        }

        if (u.category === 'commander') {
          // Rival General AI: rides near infantry, duels if Napoleon closes in!
          const pHero = this.getHero(0);
          if (pHero && pHero.state !== 'destroyed' && pHero.heroWoundedTimer <= 0) {
            const dHero = dist(u.x, u.y, pHero.x, pHero.y);
            if (dHero <= 78) {
              this.performHeroSlash(aiTeam, Math.atan2(pHero.y - u.y, pHero.x - u.x));
            } else if (dHero <= 220 && Math.random() < 0.45) {
              this.performHeroPistol(aiTeam, pHero.x, pHero.y);
            }
          }
          const avg = myUnits.filter((m) => m.category === 'infantry');
          if (avg.length) {
            const cx = avg.reduce((s, m) => s + m.x, 0) / avg.length + (aiTeam === 1 ? 110 : -110);
            const cy = avg.reduce((s, m) => s + m.y, 0) / avg.length;
            if (dist(u.x, u.y, cx, cy) > 85) {
              u.targetX = clamp(cx, 80, this.map.width - 80);
              u.targetY = clamp(cy, 80, this.map.height - 80);
            }
          }
          continue;
        }

        if (u.category === 'cavalry') {
          // Hunt artillery, skirmishers, or exposed flanks!
          const prio = enemies.find((e) => (e.category === 'artillery' || e.category === 'skirmisher') && e.state !== 'destroyed')
            || enemies.find((e) => e.formation !== 'square' && e.state !== 'destroyed')
            || nearE;
          if (prio) {
            if (prio.formation === 'square' && dist(u.x, u.y, prio.x, prio.y) < 160) {
              // Abort suicidal charge into square!
              u.targetUnitId = null;
              u.targetX = clamp(u.x + (aiTeam === 1 ? 150 : -150), 90, this.map.width - 90);
              u.targetY = clamp(u.y + (u.y > 550 ? -160 : 160), 90, this.map.height - 90);
            } else {
              u.targetUnitId = prio.id;
            }
          }
          continue;
        }

        // Infantry / Skirmishers contest objectives or engage nearest threat
        const unheldObj = this.objectives.find((o) => o.owner !== aiTeam);
        if (nearD < 260) {
          if (u.category === 'infantry' && nearD < 210 && nearD > 95 && u.formation === 'column') {
            u.formation = 'line';
          }
          u.targetUnitId = nearE.id;
        } else if (unheldObj) {
          u.targetX = unheldObj.x + (aiTeam === 1 ? 35 : -35);
          u.targetY = unheldObj.y;
        } else {
          u.targetUnitId = nearE.id;
        }
      }
    }

    _checkVictory() {
      const alive0 = this.units.filter((u) => u.team === 0 && u.category !== 'commander' && u.state !== 'destroyed' && u.state !== 'routing');
      const alive1 = this.units.filter((u) => u.team === 1 && u.category !== 'commander' && u.state !== 'destroyed' && u.state !== 'routing');

      if (alive1.length === 0) {
        this._finish(0, 'Coalition Army Shattered');
      } else if (alive0.length === 0) {
        this._finish(1, 'Imperial Army Broken');
      } else if (this.vp[0] >= 120) {
        this._finish(0, 'Decisive Strategic Dominance');
      } else if (this.vp[1] >= 120) {
        this._finish(1, 'Enemy Secured Key Positions');
      }
    }

    _finish(winnerTeam, reason) {
      this.ended = true;
      this.winnerTeam = winnerTeam;
      this.endReason = reason;
      if (this.hotseat.active) this.hotseat.phase = 'ended';
      this.logEvent(`BATTLE CONCLUDED: ${reason} (${winnerTeam === 0 ? 'Victory' : 'Defeat'})`);
      if (NG.sound) {
        if (winnerTeam === 0) NG.sound.playVictoryFanfare();
        else NG.sound.playDefeatDirge();
      }
      if (this.onBattleEnd) {
        this.onBattleEnd(this.getSummary());
      }
    }

    getSummary() {
      const pUnits = this.units.filter((u) => u.team === 0);
      const eUnits = this.units.filter((u) => u.team === 1);
      const playerKills = pUnits.reduce((s, u) => s + (u.kills || 0), 0);
      const playerLosses = pUnits.reduce((s, u) => s + Math.max(0, u.maxManpower - u.manpower), 0);
      return {
        winnerTeam: this.winnerTeam,
        reason: this.endReason,
        duration: Math.round(this.time),
        playerKills,
        playerLosses,
        heroKills: this.heroKills,
        enemyCommanderDefeated: this.enemyCommanderDefeated,
        vp: [Math.round(this.vp[0]), Math.round(this.vp[1])],
        playerUnitReports: pUnits.filter((u) => u.uid).map((u) => ({
          uid: u.uid,
          name: u.name,
          kills: u.kills,
          hpPct: u.hp / Math.max(1, u.maxHp)
        }))
      };
    }

    exportNetworkSnapshot() {
      return {
        t: Number(this.time.toFixed(2)),
        ended: this.ended,
        winnerTeam: this.winnerTeam,
        endReason: this.endReason,
        vp: [Math.round(this.vp[0]), Math.round(this.vp[1])],
        eventsLog: this.eventsLog.slice(0, 8),
        slashArcs: this.slashArcs.map((a) => ({ ...a })),
        targetMarkers: this.targetMarkers.map((m) => ({ ...m })),
        heroSkills: this.heroSkills,
        objectives: this.objectives.map((o) => ({
          id: o.id,
          owner: o.owner,
          captureProgress: Math.round(o.captureProgress)
        })),
        units: this.units.map((u) => ({
          id: u.id,
          x: Math.round(u.x * 10) / 10,
          y: Math.round(u.y * 10) / 10,
          facing: Math.round(u.facing * 100) / 100,
          formation: u.formation,
          ammoMode: u.ammoMode,
          hp: u.hp,
          manpower: u.manpower,
          morale: Math.round(u.morale),
          stamina: Math.round(u.stamina),
          ammo: u.ammo,
          state: u.state,
          kills: u.kills,
          flashTimer: u.flashTimer > 0 ? 0.1 : 0,
          heroWoundedTimer: u.heroWoundedTimer || 0,
          jumpY: u.jumpY || 0,
          aiming: !!u.aiming,
          leanAngle: u.leanAngle || 0,
          currentSpeed: u.currentSpeed || 0,
          auraBuffed: u.auraBuffed,
          targetX: u.targetX,
          targetY: u.targetY,
          targetUnitId: u.targetUnitId
        })),
        projectiles: this.projectiles.map((p) => ({
          type: p.type,
          x: Math.round(p.x),
          y: Math.round(p.y)
        }))
      };
    }

    applyNetworkSnapshot(snap) {
      if (!snap) return;
      this.time = snap.t;
      this.vp = snap.vp || this.vp;
      if (snap.eventsLog) this.eventsLog = snap.eventsLog;
      if (snap.slashArcs) this.slashArcs = snap.slashArcs;
      if (snap.targetMarkers) this.targetMarkers = snap.targetMarkers;
      if (snap.heroSkills) this.heroSkills = snap.heroSkills;
      if (snap.objectives) {
        snap.objectives.forEach((so) => {
          const obj = this.objectives.find((o) => o.id === so.id);
          if (obj) {
            obj.owner = so.owner;
            obj.captureProgress = so.captureProgress;
          }
        });
      }
      if (snap.units) {
        snap.units.forEach((su) => {
          const u = this.units.find((x) => x.id === su.id);
          if (u) Object.assign(u, su);
        });
      }
      this.projectiles = (snap.projectiles || []).map((p) => ({ ...p }));
      if (snap.ended && !this.ended) {
        this._finish(snap.winnerTeam, snap.endReason);
      }
    }
  }

  NG.BattleEngine = BattleEngine;
})(window);
