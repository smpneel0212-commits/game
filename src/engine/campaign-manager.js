(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});
  const SAVE_KEY_PREFIX = 'napoleon_empereur_save_v1_';

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  class CampaignManager {
    constructor() {
      this.state = null;
      this.activeSlot = '1';
    }

    createNewCampaign(storyMode = 'napoleon') {
      const isMC = storyMode === 'montecristo';
      const marshalsUnlocked = {
        napoleon: { unlocked: true, loyalty: 100, battles: 0 }
      };
      const unlockedCodex = {};
      NG.CODEX_ENTRIES.forEach((c) => {
        if (c.unlockedByDefault) unlockedCodex[c.id] = true;
      });

      this.state = {
        version: 2,
        storyMode,
        commanderName: isMC ? 'Edmond Dantès (Count of Monte Cristo)' : 'Napoleon Bonaparte',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        currentChapterIndex: 0,
        completedChapters: {}, // chapterId -> { outcome, kills, losses, grade }
        chapterPhase: 'story', // 'story' | 'council' | 'complete'
        storyBeatIndex: 0,
        gold: isMC ? 2500 : 600,
        authority: 30,
        baseMoraleBonus: 0,
        coalitionThreat: 15,
        traits: isMC ? ['Prisoner of Château d’If', 'Wait and Hope'] : [],
        unlockedReforms: {},
        unlockedCodex,
        marshals: marshalsUnlocked,
        hero: {
          level: 1,
          xp: 0,
          nextXp: 100,
          statPoints: 2,
          stats: { martial: 5, tactics: 5, charisma: 4, willpower: 5 },
          relationships: {
            josephine: 65,
            lannes: 85,
            ney: 75,
            davout: 80,
            murat: 70
          },
          personalKills: 0,
          duelsWon: 0,
          tentTalkedChapters: {}
        },
        // Autonomous Grande Armée carried between chapters (player never micromanages them!)
        armyRoster: isMC ? [] : [
          { uid: 'reg_1', type: 'fr_fusiliers', name: '1st Line Fusiliers (Corsican)', xp: 20, kills: 0, healthPct: 1.0 },
          { uid: 'reg_2', type: 'fr_fusiliers', name: '2nd Line Fusiliers (Toulon)', xp: 10, kills: 0, healthPct: 1.0 },
          { uid: 'reg_3', type: 'fr_voltigeurs', name: 'Chasseurs Voltigeurs', xp: 15, kills: 0, healthPct: 1.0 },
          { uid: 'reg_4', type: 'fr_artillery_12', name: 'La Batterie des Sans-Culottes', xp: 25, kills: 0, healthPct: 1.0 }
        ],
        nextUid: 10,
        chapterModifiers: {
          extraAmmo: 0,
          artilleryBonus: 0,
          tempUnits: []
        },
        historyLog: [
          isMC
            ? '1815 — Delivered Napoleon’s secret Elba letter and vowed vengeance as Edmond Dantès.'
            : '1793 — Entered Revolutionary service as an artillery captain at the Siege of Toulon.'
        ],
        endingReached: null
      };
      this.save(this.activeSlot);
      return this.state;
    }

    getChaptersList() {
      return this.state?.storyMode === 'montecristo' && NG.MONTE_CRISTO_CHAPTERS
        ? NG.MONTE_CRISTO_CHAPTERS
        : NG.CAMPAIGN_CHAPTERS;
    }

    hasSave(slot = '1') {
      try {
        return !!localStorage.getItem(SAVE_KEY_PREFIX + slot);
      } catch (e) {
        return false;
      }
    }

    save(slot = this.activeSlot) {
      if (!this.state) return;
      this.activeSlot = slot;
      this.state.updatedAt = Date.now();
      try {
        localStorage.setItem(SAVE_KEY_PREFIX + slot, JSON.stringify(this.state));
      } catch (e) {
        // Ignore storage quota errors
      }
    }

    load(slot = '1') {
      try {
        const raw = localStorage.getItem(SAVE_KEY_PREFIX + slot);
        if (!raw) return null;
        this.activeSlot = slot;
        this.state = JSON.parse(raw);
        if (!this.state.hero) {
          this.state.hero = {
            level: 1,
            xp: 0,
            nextXp: 100,
            statPoints: 2,
            stats: { martial: 4, tactics: 5, charisma: 4, willpower: 4 },
            relationships: { josephine: 65, lannes: 85, ney: 75, davout: 80, murat: 70 },
            personalKills: 0,
            duelsWon: 0,
            tentTalkedChapters: {}
          };
        }
        return this.state;
      } catch (e) {
        return null;
      }
    }

    grantHeroXp(amount) {
      if (!this.state || !this.state.hero || !amount) return false;
      const h = this.state.hero;
      h.xp += amount;
      let leveled = false;
      while (h.xp >= h.nextXp) {
        h.xp -= h.nextXp;
        h.level += 1;
        h.statPoints += 2;
        h.nextXp = Math.round(h.nextXp * 1.35);
        leveled = true;
      }
      if (leveled && NG.sound && NG.sound.playLevelUp) NG.sound.playLevelUp();
      return leveled;
    }

    allocateHeroStat(key) {
      if (!this.state || !this.state.hero) return false;
      const h = this.state.hero;
      if (h.statPoints <= 0 || typeof h.stats[key] !== 'number') return false;
      h.stats[key] += 1;
      h.statPoints -= 1;
      this.save();
      return true;
    }

    answerTentDialogue(reply) {
      if (!this.state || !reply) return;
      const chap = this.getCurrentChapter();
      this.state.hero.tentTalkedChapters[chap.id] = true;
      this._applyEffects(reply.effects || {});
      this.state.historyLog.unshift(`${chap.year} (Personal Tent): ${reply.label}`);
      this.save();
    }

    _applyEffects(ef) {
      if (ef.gold) this.state.gold += ef.gold;
      if (ef.authority) this.state.authority = Math.max(0, Math.min(100, this.state.authority + ef.authority));
      if (ef.morale) this.state.baseMoraleBonus = Math.max(-12, Math.min(20, this.state.baseMoraleBonus + ef.morale));
      if (ef.coalitionThreat) this.state.coalitionThreat = Math.max(0, Math.min(100, this.state.coalitionThreat + ef.coalitionThreat));
      if (ef.trait && !this.state.traits.includes(ef.trait)) this.state.traits.push(ef.trait);
      if (ef.artilleryBonus) this.state.chapterModifiers.artilleryBonus += ef.artilleryBonus;
      if (ef.extraAmmo) this.state.chapterModifiers.extraAmmo += ef.extraAmmo;
      if (ef.unlockCodex) this.state.unlockedCodex[ef.unlockCodex] = true;
      if (ef.freeUnit) this.addRegiment(ef.freeUnit, null, true);
      if (ef.heroXp) this.grantHeroXp(ef.heroXp);
      if (ef.stat && this.state.hero) {
        Object.entries(ef.stat).forEach(([k, v]) => {
          if (typeof this.state.hero.stats[k] === 'number') this.state.hero.stats[k] += v;
        });
      }
      if (ef.relationship && this.state.hero?.relationships) {
        Object.entries(ef.relationship).forEach(([k, v]) => {
          const cur = this.state.hero.relationships[k] ?? 70;
          this.state.hero.relationships[k] = Math.max(0, Math.min(100, cur + v));
        });
      }
      if (ef.marshalLoyalty) {
        Object.entries(ef.marshalLoyalty).forEach(([mId, delta]) => {
          if (!this.state.marshals[mId]) {
            const base = NG.MARSHALS[mId]?.loyalty || 80;
            this.state.marshals[mId] = { unlocked: true, loyalty: base, battles: 0 };
          }
          this.state.marshals[mId].loyalty = Math.max(10, Math.min(100, this.state.marshals[mId].loyalty + delta));
        });
      }
    }

    getCurrentChapter() {
      const list = this.getChaptersList();
      if (!this.state) return list[0];
      const idx = Math.min(this.state.currentChapterIndex, list.length - 1);
      return list[idx];
    }

    applyNarrativeChoice(choice) {
      if (!this.state || !choice) return;
      this._applyEffects(choice.effects || {});

      const chap = this.getCurrentChapter();
      this.state.historyLog.unshift(`${chap.year} (${chap.title}): ${choice.label}`);
      this.state.storyBeatIndex += 1;
      if (this.state.storyBeatIndex >= chap.narrativeBeats.length) {
        this.state.chapterPhase = 'council';
        // Unlock chapter's marshal & codex upon entering War Council
        if (chap.unlockMarshal && !this.state.marshals[chap.unlockMarshal]) {
          const base = NG.MARSHALS[chap.unlockMarshal]?.loyalty || 85;
          this.state.marshals[chap.unlockMarshal] = { unlocked: true, loyalty: base, battles: 0 };
        }
        if (chap.unlockCodex) {
          this.state.unlockedCodex[chap.unlockCodex] = true;
        }
      }
      this.save();
    }

    getCampaignModifiers() {
      const heroStats = this.state?.hero?.stats || { martial: 4, tactics: 5, charisma: 4, willpower: 4 };
      const mods = {
        heroLevel: this.state?.hero?.level || 1,
        heroStats,
        speedMult: 1,
        infantryFireMult: 1,
        infantryMeleeMult: 1,
        moraleFlat: (this.state ? this.state.baseMoraleBonus : 0) + Math.max(0, heroStats.charisma - 4) * 1.5,
        staminaRegenMult: 1 + Math.max(0, heroStats.willpower - 4) * 0.04,
        victoryGoldBonus: 0,
        cavalryChargeMult: 1,
        cavalryHpMult: 1,
        artilleryDamageMult: 1 + (this.state?.chapterModifiers?.artilleryBonus || 0) + Math.max(0, heroStats.tactics - 5) * 0.03,
        artilleryReloadMult: 1,
        artilleryAccuracyBonus: Math.max(0, heroStats.tactics - 5) * 0.02,
        artilleryAmmoBonus: this.state?.chapterModifiers?.extraAmmo || 0,
        infantryAmmoBonus: this.state?.chapterModifiers?.extraAmmo || 0,
        fordSpeedMult: 1,
        coverBonus: 0,
        chapterGoldBonus: 0,
        auraMult: 1 + Math.max(0, heroStats.charisma - 4) * 0.05,
        abilityCooldownMult: 1,
        recruitDiscount: Math.min(0.12, Math.max(0, heroStats.charisma - 4) * 0.015),
        unlockOldGuard: (this.state?.currentChapterIndex || 0) >= 3
      };

      if (!this.state) return mods;

      NG.REFORMS.forEach((ref) => {
        if (!this.state.unlockedReforms[ref.id]) return;
        const e = ref.effects || {};
        if (e.speedMult) mods.speedMult *= e.speedMult;
        if (e.infantryFireMult) mods.infantryFireMult *= e.infantryFireMult;
        if (e.infantryMeleeMult) mods.infantryMeleeMult *= e.infantryMeleeMult;
        if (e.moraleFlat) mods.moraleFlat += e.moraleFlat;
        if (e.staminaRegenMult) mods.staminaRegenMult *= e.staminaRegenMult;
        if (e.victoryGoldBonus) mods.victoryGoldBonus += e.victoryGoldBonus;
        if (e.cavalryChargeMult) mods.cavalryChargeMult *= e.cavalryChargeMult;
        if (e.cavalryHpMult) mods.cavalryHpMult *= e.cavalryHpMult;
        if (e.artilleryDamageMult) mods.artilleryDamageMult *= e.artilleryDamageMult;
        if (e.artilleryReloadMult) mods.artilleryReloadMult *= e.artilleryReloadMult;
        if (e.artilleryAccuracyBonus) mods.artilleryAccuracyBonus += e.artilleryAccuracyBonus;
        if (e.artilleryAmmoBonus) mods.artilleryAmmoBonus += e.artilleryAmmoBonus;
        if (e.infantryAmmoBonus) mods.infantryAmmoBonus += e.infantryAmmoBonus;
        if (e.fordSpeedMult) mods.fordSpeedMult *= e.fordSpeedMult;
        if (e.coverBonus) mods.coverBonus += e.coverBonus;
        if (e.chapterGoldBonus) mods.chapterGoldBonus += e.chapterGoldBonus;
        if (e.auraMult) mods.auraMult *= e.auraMult;
        if (e.abilityCooldownMult) mods.abilityCooldownMult *= e.abilityCooldownMult;
        if (e.recruitDiscount) mods.recruitDiscount += e.recruitDiscount;
        if (e.unlockOldGuard) mods.unlockOldGuard = true;
      });
      return mods;
    }

    unlockReform(reformId) {
      if (!this.state) return { ok: false, reason: 'No active campaign' };
      const ref = NG.REFORMS.find((r) => r.id === reformId);
      if (!ref) return { ok: false, reason: 'Reform not found' };
      if (this.state.unlockedReforms[reformId]) return { ok: false, reason: 'Already enacted' };
      if (ref.requires && !this.state.unlockedReforms[ref.requires]) {
        return { ok: false, reason: 'Prerequisite reform not yet enacted' };
      }
      if (this.state.authority < ref.minAuthority) {
        return { ok: false, reason: `Requires ${ref.minAuthority} Imperial Authority` };
      }
      if (this.state.gold < ref.cost) {
        return { ok: false, reason: `Requires ${ref.cost} Francs` };
      }
      this.state.gold -= ref.cost;
      this.state.unlockedReforms[reformId] = true;
      if (ref.effects.authorityGain) {
        this.state.authority = Math.min(100, this.state.authority + ref.effects.authorityGain);
      }
      if (ref.effects.loyaltyBonus) {
        Object.keys(this.state.marshals).forEach((mId) => {
          this.state.marshals[mId].loyalty = Math.min(100, this.state.marshals[mId].loyalty + ref.effects.loyaltyBonus);
        });
      }
      this.state.historyLog.unshift(`Enacted Reform: ${ref.name}`);
      this.save();
      return { ok: true };
    }

    getRecruitCost(unitTypeId) {
      const def = NG.UNIT_TYPES[unitTypeId];
      if (!def) return 9999;
      const mods = this.getCampaignModifiers();
      return Math.round(def.cost * (1 - mods.recruitDiscount));
    }

    addRegiment(unitTypeId, customName = null, free = false) {
      if (!this.state) return { ok: false, reason: 'No campaign' };
      const def = NG.UNIT_TYPES[unitTypeId];
      if (!def) return { ok: false, reason: 'Unknown regiment' };
      const maxArmy = 11;
      if (this.state.armyRoster.length >= maxArmy) {
        return { ok: false, reason: `Corps capacity full (${maxArmy} regiments max)` };
      }
      const cost = free ? 0 : this.getRecruitCost(unitTypeId);
      if (this.state.gold < cost) {
        return { ok: false, reason: `Insufficient Treasury (${cost} Francs needed)` };
      }
      this.state.gold -= cost;
      const uid = 'reg_' + (this.state.nextUid++);
      this.state.armyRoster.push({
        uid,
        type: unitTypeId,
        name: customName || def.name,
        xp: 0,
        kills: 0,
        healthPct: 1.0
      });
      this.save();
      return { ok: true, uid };
    }

    reinforceRegiment(uid) {
      if (!this.state) return { ok: false, reason: 'No campaign' };
      const reg = this.state.armyRoster.find((r) => r.uid === uid);
      if (!reg) return { ok: false, reason: 'Regiment not found' };
      if (reg.healthPct >= 0.99) return { ok: false, reason: 'Already at full strength' };
      const missing = 1 - reg.healthPct;
      const cost = Math.max(25, Math.round(this.getRecruitCost(reg.type) * missing * 0.55));
      if (this.state.gold < cost) return { ok: false, reason: `Need ${cost} Francs to reinforce` };
      this.state.gold -= cost;
      reg.healthPct = 1.0;
      this.save();
      return { ok: true };
    }

    disbandRegiment(uid) {
      if (!this.state) return;
      if (this.state.armyRoster.length <= 2) return;
      this.state.armyRoster = this.state.armyRoster.filter((r) => r.uid !== uid);
      this.save();
    }

    buildPlayerBattleFleet() {
      const chap = this.getCurrentChapter();
      if (this.state?.storyMode === 'montecristo' || chap.isPureDuel) {
        return clone(chap.playerRoster);
      }
      // Combine Napoleon HQ + autonomous Grande Armée regiments
      const roster = [
        clone(chap.playerRoster[0]) // Commander Napoleon
      ];
      const standing = this.state ? this.state.armyRoster : [];
      standing.forEach((reg, idx) => {
        const chapSlot = chap.playerRoster[idx + 1];
        roster.push({
          uid: reg.uid,
          type: reg.type,
          name: reg.name,
          xp: reg.xp || 0,
          healthPct: Math.max(0.45, reg.healthPct || 1.0),
          marshalId: chapSlot?.marshalId || null
        });
      });
      return roster;
    }

    resolveBattleOutcome(summary) {
      if (!this.state) return;
      const chap = this.getCurrentChapter();
      const mods = this.getCampaignModifiers();
      const won = summary.winnerTeam === 0;

      // Update standing army veterancy and losses
      if (Array.isArray(summary.playerUnitReports)) {
        summary.playerUnitReports.forEach((rep) => {
          const reg = this.state.armyRoster.find((r) => r.uid === rep.uid);
          if (!reg) return;
          reg.xp = Math.min(200, (reg.xp || 0) + (won ? 28 : 14) + Math.floor((rep.kills || 0) / 10));
          reg.kills = (reg.kills || 0) + (rep.kills || 0);
          // Partial post-battle camp recovery (never permanently delete core campaign units unless 0 left -> rebuilt to 45% skeleton)
          reg.healthPct = Math.max(0.55, Math.min(1.0, (rep.hpPct || 0.5) + 0.25));
        });
      }

      const goldReward = won
        ? chap.rewardGold + mods.victoryGoldBonus + mods.chapterGoldBonus
        : Math.round(chap.rewardGold * 0.45) + mods.chapterGoldBonus;
      this.state.gold += goldReward;
      this.state.authority = Math.max(0, Math.min(100, this.state.authority + (won ? 8 : -6)));
      if (this.state.hero) {
        this.state.hero.personalKills += summary.heroKills || 0;
        if (summary.enemyCommanderDefeated) this.state.hero.duelsWon += 1;
        this.grantHeroXp((won ? 80 : 35) + (summary.heroKills || 0) * 3);
      }

      this.state.completedChapters[chap.id] = {
        outcome: won ? 'victory' : 'defeat',
        kills: summary.playerKills || 0,
        losses: summary.playerLosses || 0,
        duration: summary.duration || 0
      };

      this.state.historyLog.unshift(
        `${chap.year} — ${chap.title}: ${won ? 'VICTORY' : 'DEFEAT'} (Enemy casualties: ${summary.playerKills || 0})`
      );

      // Reset temporary chapter battle mods
      this.state.chapterModifiers = { extraAmmo: 0, artilleryBonus: 0, tempUnits: [] };

      if (chap.isFinalChapter) {
        this.state.chapterPhase = 'complete';
        this.state.endingReached = this.state.storyMode === 'montecristo'
          ? (won ? 'montecristo_justice' : 'montecristo_shadow')
          : (won ? 'imperial_ascendant' : 'st_helena');
      } else {
        this.state.currentChapterIndex += 1;
        this.state.storyBeatIndex = 0;
        this.state.chapterPhase = 'story';
        if (this.state.storyMode !== 'montecristo') {
          if (this.state.currentChapterIndex === 4 && this.state.armyRoster.length < 9) {
            this.addRegiment('fr_old_guard', '1st Grenadiers of the Old Guard', true);
          } else if (this.state.currentChapterIndex === 5 && this.state.armyRoster.length < 10) {
            this.addRegiment('fr_cuirassiers', '1st Heavy Cuirassiers', true);
          } else if (this.state.currentChapterIndex === 7 && this.state.armyRoster.length < 10) {
            this.addRegiment('fr_lancers', 'Vistula Guard Lancers', true);
          }
        }
      }
      this.save();
    }

    getVeterancyRank(xp) {
      if (xp >= 120) return { label: 'Immortal Guard', mult: 1.24, badge: '★★★' };
      if (xp >= 70) return { label: 'Grognards', mult: 1.16, badge: '★★' };
      if (xp >= 30) return { label: 'Veterans', mult: 1.08, badge: '★' };
      return { label: 'Recruits', mult: 1.0, badge: '' };
    }

    exportJson() {
      return JSON.stringify(this.state, null, 2);
    }

    importJson(raw) {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.currentChapterIndex !== 'number') {
        throw new Error('Invalid campaign save file');
      }
      this.state = parsed;
      this.save();
      return this.state;
    }
  }

  NG.campaign = new CampaignManager();
})(window);
