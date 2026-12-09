(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  const App = {
    currentScreen: 'title',
    engine: null,
    renderer: null,
    animId: null,
    lastFrameTime: 0,
    snapshotTimer: 0,
    hudTimer: 0,
    lastPowerKey: '',
    lastStripKey: '',
    lastHeroSkillKey: '',
    wasHeroMoving: false,
    heroWeapon: 'saber', // 'saber' | 'dualpistol' | 'musket' | 'rifle' | 'scimitar' | 'grenade'
    rightAimHeld: false,
    tpsDragLook: false,
    lastMouseWorld: { x: 800, y: 550 },
    trackpadOrderMode: false,
    keysPressed: {},
    isPanning: false,
    panStart: null,

    // Lobby / Duel Draft State
    lobby: {
      mode: 'skirmish', // 'hotseat' | 'broadcast' | 'peerjs' | 'manual_rtc' | 'skirmish'
      combatFormat: 'pure_duel', // 'pure_duel' | 'vanguard'
      p1Persona: 'montecristo',
      p1Weapon: 'saber',
      p2Rival: 'napoleon',
      mapId: 'montecristo_duel',
      budget: 2800,
      weather: 'map_default',
      p1Faction: 'france',
      p2Faction: 'britain',
      p1Roster: [],
      p2Roster: [],
      p1Ready: false,
      p2Ready: false,
      statusText: 'Choose 1-on-1 Duel mode, hero persona, and map.'
    },

    init() {
      this._bindGlobalEvents();
      this._refreshTitleScreen();
      this._initLobbyDefaults();
      this._setupMultiplayerListeners();
      NG.sound.startMusic('menu');
    },

    showScreen(name) {
      document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
      const el = document.getElementById('screen-' + name);
      if (el) el.classList.add('active');
      this.currentScreen = name;

      if (name === 'battle') {
        NG.sound.startMusic('battle');
        if (this.renderer) {
          setTimeout(() => this.renderer.fitMap(), 40);
        }
      } else {
        NG.sound.startMusic('menu');
      }
    },

    _bindGlobalEvents() {
      const unlockAudio = () => {
        NG.sound.init();
        document.removeEventListener('pointerdown', unlockAudio);
      };
      document.addEventListener('pointerdown', unlockAudio);

      // Title Hall
      document.getElementById('btn-new-campaign').onclick = () => {
        NG.sound.playClick();
        NG.campaign.createNewCampaign('napoleon');
        this.renderCampaignHub();
        this.showScreen('campaign');
      };
      const btnMC = document.getElementById('btn-new-montecristo');
      if (btnMC) {
        btnMC.onclick = () => {
          NG.sound.playClick();
          NG.campaign.createNewCampaign('montecristo');
          this.renderCampaignHub();
          this.showScreen('campaign');
        };
      }
      const btnDuelNap = document.getElementById('btn-duel-napoleon');
      if (btnDuelNap) {
        btnDuelNap.onclick = () => {
          NG.sound.playBugleCharge();
          this.launchDuelVsNapoleon();
        };
      }
      document.getElementById('btn-continue-campaign').onclick = () => {
        NG.sound.playClick();
        if (NG.campaign.load()) {
          this.renderCampaignHub();
          this.showScreen('campaign');
        }
      };
      document.getElementById('btn-open-multiplayer').onclick = () => {
        NG.sound.playClick();
        this.setLobbyMode('hotseat');
        this.showScreen('lobby');
      };
      document.getElementById('btn-open-skirmish').onclick = () => {
        NG.sound.playClick();
        this.setLobbyMode('skirmish');
        this.showScreen('lobby');
      };
      document.getElementById('btn-open-codex').onclick = () => this.openCodex();
      document.getElementById('btn-camp-codex').onclick = () => this.openCodex();
      document.getElementById('btn-close-codex').onclick = () => {
        document.getElementById('modal-codex').classList.add('hidden');
      };

      const toggleAudio = () => {
        NG.sound.init();
        NG.sound.setMuted(!NG.sound.muted);
        const lbl = NG.sound.muted ? 'OFF' : 'ON';
        const btnTitle = document.getElementById('btn-toggle-audio-title');
        if (btnTitle) btnTitle.textContent = `Audio: ${lbl}`;
        ['btn-camp-audio', 'btn-lobby-audio', 'btn-battle-audio'].forEach((id) => {
          const b = document.getElementById(id);
          if (b) b.textContent = NG.sound.muted ? '🔇' : '🔊';
        });
      };
      document.getElementById('btn-toggle-audio-title').onclick = toggleAudio;
      document.getElementById('btn-camp-audio').onclick = toggleAudio;
      document.getElementById('btn-lobby-audio').onclick = toggleAudio;
      document.getElementById('btn-battle-audio').onclick = toggleAudio;

      // Campaign Navigation & Tabs
      document.getElementById('btn-campaign-home').onclick = () => {
        this._refreshTitleScreen();
        this.showScreen('title');
      };
      document.querySelectorAll('.camp-tab').forEach((btn) => {
        btn.onclick = () => {
          NG.sound.playClick();
          document.querySelectorAll('.camp-tab').forEach((t) => t.classList.remove('active'));
          document.querySelectorAll('.camp-tab-pane').forEach((p) => p.classList.remove('active'));
          btn.classList.add('active');
          document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
        };
      });

      // Save Export / Import
      document.getElementById('btn-save-export').onclick = () => {
        if (!NG.campaign.state) return;
        const blob = new Blob([NG.campaign.exportJson()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `empereur_napoleon_ch${NG.campaign.state.currentChapterIndex + 1}.json`;
        a.click();
        URL.revokeObjectURL(url);
      };
      document.getElementById('btn-save-import').onclick = () => {
        document.getElementById('file-import-save').click();
      };
      document.getElementById('file-import-save').onchange = (ev) => {
        const f = ev.target.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          try {
            NG.campaign.importJson(r.result);
            this.renderCampaignHub();
            alert('Imperial chronicle loaded successfully.');
          } catch (e) {
            alert('Invalid save file.');
          }
        };
        r.readAsText(f);
      };

      // Lobby bindings
      document.getElementById('btn-lobby-back').onclick = () => {
        NG.multiplayer.disconnect();
        this.showScreen('title');
      };
      document.querySelectorAll('#lobby-mode-buttons .mode-btn').forEach((btn) => {
        btn.onclick = () => {
          NG.sound.playClick();
          this.setLobbyMode(btn.dataset.mode);
        };
      });
      document.getElementById('lobby-map-select').onchange = (e) => {
        this.lobby.mapId = e.target.value;
        this._syncLobbyConfig();
      };
      const fmtSel = document.getElementById('lobby-format-select');
      if (fmtSel) {
        fmtSel.onchange = (e) => {
          this.lobby.combatFormat = e.target.value;
          this._renderLobbyDraft();
          this._syncLobbyConfig();
        };
      }
      const personaSel = document.getElementById('lobby-hero-persona');
      if (personaSel) {
        personaSel.onchange = (e) => {
          this.lobby.p1Persona = e.target.value;
          this._renderLobbyDraft();
          this._syncLobbyConfig();
        };
      }
      const wepSel = document.getElementById('lobby-p1-weapon');
      if (wepSel) {
        wepSel.onchange = (e) => {
          this.lobby.p1Weapon = e.target.value;
          this._renderLobbyDraft();
        };
      }
      const rivalSel = document.getElementById('lobby-rival-select');
      if (rivalSel) {
        rivalSel.onchange = (e) => {
          this.lobby.p2Rival = e.target.value;
          this._renderLobbyDraft();
        };
      }
      document.getElementById('lobby-weather-select').onchange = (e) => {
        this.lobby.weather = e.target.value;
        this._syncLobbyConfig();
      };
      document.getElementById('lobby-p1-faction').onchange = (e) => {
        this.lobby.p1Faction = e.target.value;
        this.lobby.p1Roster = [];
        this._populateAutoDraft(1);
        this._renderLobbyDraft();
        this._syncLobbyConfig();
      };
      document.getElementById('lobby-p2-faction').onchange = (e) => {
        this.lobby.p2Faction = e.target.value;
        this.lobby.p2Roster = [];
        this._populateAutoDraft(2);
        this._renderLobbyDraft();
        this._syncLobbyConfig();
      };
      document.getElementById('btn-send-chat').onclick = () => this._sendLobbyChat();
      document.getElementById('chat-input').onkeydown = (e) => {
        if (e.key === 'Enter') this._sendLobbyChat();
      };
      document.getElementById('btn-launch-multiplayer').onclick = () => this._launchLobbyBattle();

      // Battle HUD Controls
      document.getElementById('btn-battle-retreat').onclick = () => {
        this.keysPressed = {};
        this.rightAimHeld = false;
        this.tpsDragLook = null;
        this.isPanning = false;
        if (this.renderer) this.renderer.aiming = false;
        if (confirm('Withdraw from combat?')) {
          this.stopBattleLoop();
          if (this.engine && this.engine.mode === 'campaign') {
            this.showScreen('campaign');
            this.renderCampaignHub();
          } else {
            NG.multiplayer.disconnect();
            this.showScreen('title');
          }
        }
      };
      document.getElementById('btn-battle-pause').onclick = () => {
        if (!this.engine || this.engine.mode === 'p2p_client') return;
        this.engine.paused = !this.engine.paused;
        document.getElementById('btn-battle-pause').textContent = this.engine.paused ? '▶ Resume' : '⏸ Pause';
      };
      document.getElementById('btn-mouse-lock').onclick = () => {
        const canvas = document.getElementById('battle-canvas');
        if (!canvas || !this.renderer || !this.renderer.tacticalTarget) return;
        if (document.pointerLockElement === canvas) {
          document.exitPointerLock();
        } else {
          this.renderer.cameraMode = 'tps';
          this._syncCameraModeBtn();
          if (canvas.requestPointerLock) canvas.requestPointerLock();
        }
      };
      document.addEventListener('pointerlockchange', () => {
        const locked = document.pointerLockElement === document.getElementById('battle-canvas');
        const btn = document.getElementById('btn-mouse-lock');
        if (btn) btn.textContent = locked ? 'Mouse Locked [Esc]' : 'Mouse Look [M]';
        this._updateCrosshairVisibility();
      });
      document.getElementById('btn-hotseat-commit').onclick = () => this._handleHotseatCommit();
      document.getElementById('btn-curtain-ready').onclick = () => {
        document.getElementById('hotseat-curtain').classList.add('hidden');
      };

      // Pure Action Hero Keyboard Shortcuts (All 6 Weapons, Parry, Mount/Dismount, Call Army)
      window.addEventListener('keydown', (e) => {
        this.keysPressed[e.key.toLowerCase()] = true;
        if (this.currentScreen !== 'battle' || !this.engine || !this.renderer) return;
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

        const keyNum = Number(e.key);
        const weaponsList = NG.WEAPONS || [];
        if (keyNum >= 1 && keyNum <= weaponsList.length) {
          this._selectHeroWeapon(weaponsList[keyNum - 1].id);
        } else if (e.key.toLowerCase() === 't') {
          this._dispatchBattleCommand(this._getActiveCommandTeam(), { type: 'hero_mount' });
          this._renderBattleHUD();
        } else if (e.key.toLowerCase() === 'm') {
          document.getElementById('btn-mouse-lock').click();
        } else if (e.key.toLowerCase() === 'p') {
          document.getElementById('btn-battle-pause').click();
        } else if (e.key === ' ') {
          e.preventDefault();
          this._dispatchBattleCommand(this._getActiveCommandTeam(), { type: 'hero_jump' });
        } else if (e.key.toLowerCase() === 'g') {
          const team = this._getActiveCommandTeam();
          const hero = this.engine.getHero(team);
          const aim = this._getTpsOrWorldAim();
          const ang = hero ? Math.atan2(aim.y - hero.y, aim.x - hero.x) : 0;
          this._dispatchBattleCommand(team, { type: 'hero_attack', x: aim.x, y: aim.y, angle: ang });
        } else if (e.key.toLowerCase() === 'q') {
          const team = this._getActiveCommandTeam();
          const aim = this._getTpsOrWorldAim();
          this._dispatchBattleCommand(team, { type: 'hero_barrage', x: aim.x, y: aim.y });
        } else if (e.key.toLowerCase() === 'e') {
          this._dispatchBattleCommand(this._getActiveCommandTeam(), { type: 'hero_charge' });
        } else if (e.key.toLowerCase() === 'r') {
          this._dispatchBattleCommand(this._getActiveCommandTeam(), { type: 'hero_rally' });
        } else if (e.key.toLowerCase() === 'z') {
          const team = this._getActiveCommandTeam();
          const aim = this._getTpsOrWorldAim();
          this._dispatchBattleCommand(team, { type: 'hero_grapeshot', x: aim.x, y: aim.y });
          this._renderBattleHUD();
        } else if (e.key.toLowerCase() === 'x') {
          const team = this._getActiveCommandTeam();
          const hero = this.engine.getHero(team);
          const aim = this._getTpsOrWorldAim();
          const ang = document.pointerLockElement === document.getElementById('battle-canvas')
            ? this.renderer.camYaw
            : (hero ? Math.atan2(aim.y - hero.y, aim.x - hero.x) : 0);
          this._dispatchBattleCommand(team, { type: 'hero_tempest', angle: ang });
          this._renderBattleHUD();
        } else if (e.key.toLowerCase() === 'c') {
          this._dispatchBattleCommand(this._getActiveCommandTeam(), { type: 'hero_sun' });
          this._renderBattleHUD();
        }
      });
      window.addEventListener('keyup', (e) => {
        this.keysPressed[e.key.toLowerCase()] = false;
      });
      window.addEventListener('blur', () => {
        this.keysPressed = {};
        this.rightAimHeld = false;
        this.tpsDragLook = null;
        this.isPanning = false;
        if (this.renderer) this.renderer.aiming = false;
        this._updateCrosshairVisibility();
      });
      window.addEventListener('mouseup', (e) => {
        if (e.button === 2 && this.rightAimHeld) {
          this.rightAimHeld = false;
          if (this.renderer) this.renderer.aiming = false;
          this._updateCrosshairVisibility();
          this._renderBattleHUD();
        }
        this.tpsDragLook = null;
        this.isPanning = false;
        this.panStart = null;
      });
      window.addEventListener('resize', () => {
        if (this.renderer && this.renderer.resize) this.renderer.resize();
      });
    },

    _refreshTitleScreen() {
      const btnCont = document.getElementById('btn-continue-campaign');
      if (NG.campaign.hasSave()) btnCont.classList.remove('hidden');
      else btnCont.classList.add('hidden');
    },

    // ==================== CAMPAIGN HUB RENDERING ====================
    renderCampaignHub() {
      const st = NG.campaign.state;
      if (!st) return;
      const chap = NG.campaign.getCurrentChapter();

      document.getElementById('camp-chapter-badge').textContent =
        st.chapterPhase === 'complete' ? 'EPILOGUE' : `CHAPTER ${chap.code}`;
      document.getElementById('camp-chapter-title').textContent = chap.title;
      document.getElementById('camp-chapter-year').textContent = `${chap.year} • ${chap.location}`;

      document.getElementById('stat-gold').textContent = `${st.gold} F`;
      document.getElementById('stat-authority').textContent = `${st.authority}%`;
      document.getElementById('stat-morale').textContent = `${st.baseMoraleBonus >= 0 ? '+' : ''}${st.baseMoraleBonus}`;
      document.getElementById('stat-threat').textContent = `${st.coalitionThreat}%`;

      document.getElementById('camp-traits-list').innerHTML = st.traits
        .map((t) => `<span class="trait-chip">${t}</span>`)
        .join('');

      const chapters = NG.campaign.getChaptersList();

      // Timeline Strip
      document.getElementById('campaign-timeline').innerHTML = chapters.map((c, idx) => {
        const done = st.completedChapters[c.id];
        const cls = idx === st.currentChapterIndex && st.chapterPhase !== 'complete'
          ? 'current'
          : done ? 'done' : '';
        return `<div class="timeline-pill ${cls}">${c.code}. ${c.title} (${c.year})</div>`;
      }).join('');

      // Theater SVG Nodes & Routes
      const routesG = document.getElementById('theater-routes');
      const nodesG = document.getElementById('theater-nodes');
      const getCoords = (c, idx) => c.mapCoords || { x: 250 + idx * 145, y: 420 + (idx % 2 === 0 ? -36 : 36) };
      let routeSvg = '';
      let nodesSvg = '';
      chapters.forEach((c, idx) => {
        const curCoords = getCoords(c, idx);
        if (idx > 0) {
          const prevCoords = getCoords(chapters[idx - 1], idx - 1);
          const activeLine = idx <= st.currentChapterIndex;
          routeSvg += `<line x1="${prevCoords.x}" y1="${prevCoords.y}" x2="${curCoords.x}" y2="${curCoords.y}" stroke="${activeLine ? '#d4af37' : '#3d516b'}" stroke-width="${activeLine ? 2.5 : 1.5}" stroke-dasharray="${activeLine ? '' : '5,5'}" />`;
        }
        const isCurrent = idx === st.currentChapterIndex && st.chapterPhase !== 'complete';
        const isDone = !!st.completedChapters[c.id];
        const fill = isCurrent ? '#ffd85e' : isDone ? '#4fc17a' : '#4a607a';
        nodesSvg += `
          <g>
            ${isCurrent ? `<circle cx="${curCoords.x}" cy="${curCoords.y}" r="18" fill="rgba(255,216,94,0.22)" stroke="#ffd85e" stroke-width="1.5"/>` : ''}
            <circle cx="${curCoords.x}" cy="${curCoords.y}" r="${isCurrent ? 9 : 6.5}" fill="${fill}" stroke="#0d1522" stroke-width="2"/>
            <text x="${curCoords.x}" y="${curCoords.y - 12}" text-anchor="middle" fill="${isCurrent ? '#ffd85e' : '#b7c7db'}" font-size="${isCurrent ? 13 : 11}" font-family="Cinzel, serif" font-weight="${isCurrent ? '700' : '500'}">${c.code}. ${c.title}</text>
          </g>
        `;
      });
      routesG.innerHTML = routeSvg;
      nodesG.innerHTML = nodesSvg;

      // History Feed
      document.getElementById('camp-history-log').innerHTML = st.historyLog
        .slice(0, 14)
        .map((line) => `<li>• ${line}</li>`)
        .join('');

      this._renderCampaignStoryTab();
      this._renderCampaignHeroTab();
      this._renderCampaignMarshalsTab();
    },

    _renderCampaignHeroTab() {
      const st = NG.campaign.state;
      const h = st.hero;
      const chap = NG.campaign.getCurrentChapter();
      const pane = document.getElementById('tab-hero');
      if (!h || !pane) return;

      const statDefs = [
        { key: 'martial', name: 'Sword & Parry Mastery', desc: 'Raises Hero HP, Parry window, and Saber/Scimitar damage.' },
        { key: 'tactics', name: 'Ballistic & Grenade Craft', desc: 'Boosts Twin Pistols, Musket, Baker Rifle & Grenade blast power.' },
        { key: 'charisma', name: 'Battlefield Presence', desc: 'Strengthens [E] Call My Army charge morale for autonomous allies.' },
        { key: 'willpower', name: 'Iron Stamina', desc: 'Boosts Horseback Gallop stamina, Leap recovery, & [R] Healing.' }
      ];

      const xpPct = Math.min(100, Math.round((h.xp / Math.max(1, h.nextXp)) * 100));
      const talked = !!h.tentTalkedChapters[chap.id];
      const companion = chap.tentCompanion;
      const weaponsList = NG.WEAPONS || [];

      pane.innerHTML = `
        <div class="hero-sheet-layout">
          <div>
            <div class="data-card highlighted" style="margin-bottom:14px;">
              <div class="data-card-head">
                <strong>${st.commanderName}</strong>
                <span class="badge-gold">LEVEL ${h.level}</span>
              </div>
              <div class="muted-sub">${chap.napoleonRank || 'Hero Duelist'} • ${chap.mounted ? 'Mounted' : 'Dismounted (Press T to Mount)'}</div>
              <div class="mini-stats">XP: ${h.xp} / ${h.nextXp} • Personal Kills: <strong>${h.personalKills}</strong> • Duels Won: <strong>${h.duelsWon}</strong></div>
              <div class="progress-mini"><div style="width:${xpPct}%"></div></div>
            </div>

            <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin-bottom:8px;">
              Character Attributes ${h.statPoints > 0 ? `<span class="badge-gold">${h.statPoints} Points Available!</span>` : ''}
            </h3>
            ${statDefs.map((sd) => `
              <div class="hero-stat-row">
                <div>
                  <strong style="color:var(--ivory);font-size:13.5px;">${sd.name}: <span style="color:var(--gold-bright)">${h.stats[sd.key]}</span></strong>
                  <div class="muted-sub">${sd.desc}</div>
                </div>
                <button class="btn btn-gold btn-sm btn-alloc-stat" data-stat="${sd.key}" ${h.statPoints > 0 ? '' : 'disabled'}>+1</button>
              </div>
            `).join('')}

            <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:14px 0 8px;">Personal Bonds</h3>
            <div class="cards-grid" style="grid-template-columns:repeat(2,1fr);gap:8px;">
              ${Object.entries(h.relationships || {}).map(([name, val]) => `
                <div class="data-card" style="padding:9px 11px;">
                  <div style="display:flex;justify-content:space-between;font-size:12px;">
                    <strong style="text-transform:capitalize;">${name}</strong>
                    <span style="color:var(--gold-bright);">${val}%</span>
                  </div>
                  <div class="progress-mini"><div style="width:${val}%;background:${val < 40 ? '#e55353' : '#d4af37'}"></div></div>
                </div>
              `).join('')}
            </div>
          </div>

          <div>
            ${companion ? `
              <div class="tent-dialogue-box" style="margin-bottom:14px;">
                <span class="badge-gold">PERSONAL ENCOUNTER • ${chap.year}</span>
                <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:10px 0 8px;">${companion.name}</h3>
                <p style="font-family:var(--font-serif);font-size:18px;line-height:1.5;color:var(--ivory);margin-bottom:16px;">${companion.prompt}</p>
                ${talked
                  ? `<div class="briefing-box"><strong style="color:var(--success);">✓ Conversation Completed This Chapter</strong><p class="muted-sub" style="margin-top:4px;">Your personal choices have shaped your hero attributes for the duel ahead.</p></div>`
                  : `<div class="choice-list">
                      ${companion.replies.map((r, i) => `
                        <button class="choice-btn btn-tent-reply" data-idx="${i}">
                          <strong>${r.label}</strong>
                          <span>${r.response}</span>
                        </button>
                      `).join('')}
                    </div>`}
              </div>
            ` : ''}

            <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin-bottom:6px;">All 6 Unlocked Weapons (Hotkeys 1–6)</h3>
            <div class="weapons-arsenal-grid">
              ${weaponsList.map((w, idx) => `
                <div class="weapon-arsenal-card">
                  <div class="data-card-head">
                    <strong>[${idx + 1}] ${w.name}</strong>
                    <span class="badge-gold" style="background:rgba(79,193,122,0.22);color:#72e89d;">UNLOCKED</span>
                  </div>
                  <div class="muted-sub">${w.kind.toUpperCase()} • DMG ${w.damage} • RNG ${w.range}</div>
                  <p class="mini-stats">${w.desc}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;

      pane.querySelectorAll('.btn-alloc-stat').forEach((b) => {
        b.onclick = () => {
          NG.sound.playClick();
          NG.campaign.allocateHeroStat(b.dataset.stat);
          this.renderCampaignHub();
        };
      });
      pane.querySelectorAll('.btn-tent-reply').forEach((b) => {
        b.onclick = () => {
          NG.sound.playClick();
          const rep = companion.replies[Number(b.dataset.idx)];
          NG.campaign.answerTentDialogue(rep);
          this.renderCampaignHub();
        };
      });
    },

    _renderCampaignStoryTab() {
      const st = NG.campaign.state;
      const chap = NG.campaign.getCurrentChapter();
      const pane = document.getElementById('tab-story');

      const isMC = st.storyMode === 'montecristo';
      const totalChapters = NG.campaign.getChaptersList().length;

      if (st.chapterPhase === 'complete') {
        const wonWaterloo = st.endingReached === 'imperial_ascendant';
        const wonMC = st.endingReached === 'montecristo_justice';
        const victories = Object.values(st.completedChapters).filter((x) => x.outcome === 'victory').length;
        pane.innerHTML = `
          <div class="story-card">
            <span class="badge-gold">${isMC ? 'COUNT OF MONTE CRISTO FINALE' : wonWaterloo ? 'ALTERNATE HISTORY LEGACY' : 'ST. HELENA MEMOIRS • 1821'}</span>
            <h2 style="font-family:var(--font-display);margin:10px 0;color:var(--gold-bright);">
              ${isMC
                ? (wonMC ? 'Vengeance Fulfilled: Wait and Hope' : 'Shadow of the Emperor')
                : (wonWaterloo ? 'The Eagle Triumphant Over Europe' : 'The Rock of St. Helena & Immortal Legacy')}
            </h2>
            <p class="story-prose">
              ${isMC
                ? 'Having escaped the dungeons of Château d’If, crossed blades with Fernand Mondego in Paris, and faced Emperor Napoleon Bonaparte himself in single combat, Edmond Dantès seals his legend across Europe. "All human wisdom is summed up in two words: Wait and hope."'
                : (wonWaterloo
                  ? 'Against all odds, the Old Guard crested Mont-Saint-Jean and broke Europe’s Seventh Coalition. Your personal valor stands unshaken from Paris to Warsaw.'
                  : 'Beneath the Atlantic winds of Longwood House on St. Helena, you dictate the story of your sixty battles. On May 5, 1821, your final whispered words echo: "France, the army, head of the army, Joséphine."')}
            </p>
            <div class="outcome-stats-grid">
              <div class="outcome-stat"><span>Chapters Won</span><strong>${victories} / ${totalChapters}</strong></div>
              <div class="outcome-stat"><span>Hero Level</span><strong>Lv.${st.hero.level}</strong></div>
              <div class="outcome-stat"><span>Duels &amp; Kills</span><strong>${st.hero.personalKills}</strong></div>
              <div class="outcome-stat"><span>Treasury</span><strong>${st.gold} F</strong></div>
            </div>
            <div class="btn-row">
              <button id="btn-replay-new-life" class="btn btn-gold">Replay This Story</button>
              <button id="btn-ending-skirmish" class="btn btn-outline">Enter 1-on-1 PvP Arena</button>
            </div>
          </div>
        `;
        document.getElementById('btn-replay-new-life').onclick = () => {
          NG.campaign.createNewCampaign(st.storyMode || 'napoleon');
          this.renderCampaignHub();
        };
        document.getElementById('btn-ending-skirmish').onclick = () => {
          this.setLobbyMode('skirmish');
          this.showScreen('lobby');
        };
        return;
      }

      if (st.chapterPhase === 'story') {
        const beat = chap.narrativeBeats[st.storyBeatIndex] || chap.narrativeBeats[0];
        pane.innerHTML = `
          <div class="story-card">
            <div class="story-quote">${chap.quote}</div>
            <div class="story-speaker">${beat.speaker} • (${chap.year})</div>
            <p class="story-prose">${beat.text}</p>
            <div class="choice-list">
              ${beat.choices.map((c, idx) => `
                <button class="choice-btn" data-choice-idx="${idx}">
                  <strong>${c.label}</strong>
                  <span>${c.hint}</span>
                </button>
              `).join('')}
            </div>
          </div>
        `;
        pane.querySelectorAll('.choice-btn').forEach((btn) => {
          btn.onclick = () => {
            NG.sound.playClick();
            const c = beat.choices[Number(btn.dataset.choiceIdx)];
            NG.campaign.applyNarrativeChoice(c);
            this.renderCampaignHub();
          };
        });
      } else {
        const map = NG.BATTLE_MAPS[chap.mapId];
        const rival = NG.RIVAL_GENERALS[chap.rivalGeneral];
        const enemyFac = NG.FACTIONS[chap.enemyFaction] || NG.FACTIONS.france;
        const duelModeText = chap.isPureDuel
          ? 'PURE 1-ON-1 HERO DUEL (No Armies — Pure Skill, Parry & All 6 Weapons)'
          : 'DIRECT HERO ACTION (Support Armies Fight Autonomously When Called with [E])';

        pane.innerHTML = `
          <div class="story-card">
            <span class="badge-gold">${chap.isPureDuel ? '1-ON-1 DUEL BRIEFING' : 'ACTION COMBAT BRIEFING'}</span>
            <h2 style="font-family:var(--font-display);font-size:24px;margin:10px 0;color:var(--ivory);">${map.name}</h2>
            <p class="muted-sub">Rival Boss: <strong>${chap.rivalLabel || (rival ? rival.name : 'Rival Commander')}</strong> (${enemyFac.name}) • Weather: <strong>${map.weather.toUpperCase()}</strong></p>

            <div class="briefing-box">
              <strong style="color:var(--gold-bright);display:block;margin-bottom:6px;">${duelModeText}</strong>
              <p style="font-size:14px;line-height:1.5;">${chap.battleBriefing}</p>
            </div>

            <div class="briefing-grid">
              <div class="mini-list-card">
                <h4>Your Combat Controls</h4>
                <ul>
                  <li>• <strong>1–6</strong>: All 6 Weapons Unlocked (Saber, Twin Pistols, Musket, Baker Rifle, Scimitar, Grenades)</li>
                  <li>• <strong>Left-Click</strong>: Attack / Fire • <strong>Right-Click Hold</strong>: Parry (Steel) / Zoom Aim (Guns)</li>
                  <li>• <strong>T</strong>: Mount / Dismount Horse • <strong>Space</strong>: Leap Dodge • <strong>E</strong>: Call Autonomous Army</li>
                </ul>
              </div>
              <div class="mini-list-card">
                <h4>Duel Stakes</h4>
                <ul>
                  <li>• Boss Target: <strong>${chap.rivalLabel || (rival ? rival.name : 'Enemy Commander')}</strong></li>
                  <li>• Combat Focus: <strong>${chap.isPureDuel ? 'Strict 1-on-1 Duel' : 'Hero vs Rival + Autonomous Vanguard'}</strong></li>
                </ul>
              </div>
            </div>

            <div class="btn-row">
              <button id="btn-launch-chapter-battle" class="btn btn-gold btn-lg">⚔ Enter 3D Combat — Fight Now!</button>
            </div>
          </div>
        `;
        document.getElementById('btn-launch-chapter-battle').onclick = () => {
          NG.sound.playBugleCharge();
          this.startCampaignBattle();
        };
      }
    },

    _renderCampaignArmyTab() {
      const st = NG.campaign.state;
      const mods = NG.campaign.getCampaignModifiers();
      const pane = document.getElementById('tab-army');

      const recruitable = ['fr_fusiliers', 'fr_voltigeurs', 'fr_young_guard', 'fr_hussars', 'fr_cuirassiers', 'fr_lancers', 'fr_artillery_12', 'fr_horse_artillery'];
      if (mods.unlockOldGuard) recruitable.unshift('fr_old_guard');

      pane.innerHTML = `
        <div class="section-grid-2">
          <div>
            <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin-bottom:10px;">Standing Regiments (${st.armyRoster.length} / 11)</h3>
            <div class="cards-grid">
              ${st.armyRoster.map((reg) => {
                const def = NG.UNIT_TYPES[reg.type];
                const vet = NG.campaign.getVeterancyRank(reg.xp || 0);
                const pct = Math.round((reg.healthPct || 1) * 100);
                const missing = 1 - (reg.healthPct || 1);
                const healCost = Math.max(25, Math.round(NG.campaign.getRecruitCost(reg.type) * missing * 0.55));
                return `
                  <div class="data-card ${vet.badge ? 'highlighted' : ''}">
                    <div class="data-card-head">
                      <strong>${reg.name}</strong>
                      <span class="badge-gold">${vet.badge || 'NEW'} ${vet.label}</span>
                    </div>
                    <div class="mini-stats">
                      Strength: <strong>${pct}%</strong> • Kills: <strong>${reg.kills || 0}</strong> • XP: ${reg.xp || 0}
                    </div>
                    <div class="progress-mini"><div style="width:${pct}%"></div></div>
                    <div class="btn-row">
                      ${pct < 99 ? `<button class="btn btn-gold btn-sm btn-reinforce" data-uid="${reg.uid}">Reinforce (${healCost} F)</button>` : '<span class="muted-sub">Full Strength</span>'}
                      ${st.armyRoster.length > 2 ? `<button class="btn btn-ghost btn-sm btn-disband" data-uid="${reg.uid}">Disband</button>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div>
            <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin-bottom:10px;">Levy &amp; Commission New Regiments</h3>
            <div class="cards-grid">
              ${recruitable.map((typeId) => {
                const def = NG.UNIT_TYPES[typeId];
                const cost = NG.campaign.getRecruitCost(typeId);
                return `
                  <div class="data-card">
                    <div class="data-card-head">
                      <strong>${def.name}</strong>
                      <span class="budget-badge">${cost} F</span>
                    </div>
                    <div class="mini-stats">${def.desc}</div>
                    <div class="mini-stats">Men: ${def.manpower} • Fire: ${def.firepower} • Melee: ${def.meleeAttack} • Morale: ${def.morale}</div>
                    <button class="btn btn-primary btn-sm btn-recruit" data-type="${typeId}" ${st.gold < cost || st.armyRoster.length >= 11 ? 'disabled' : ''}>Recruit Regiment</button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;

      pane.querySelectorAll('.btn-reinforce').forEach((b) => {
        b.onclick = () => {
          NG.sound.playClick();
          const res = NG.campaign.reinforceRegiment(b.dataset.uid);
          if (!res.ok) alert(res.reason);
          this.renderCampaignHub();
        };
      });
      pane.querySelectorAll('.btn-disband').forEach((b) => {
        b.onclick = () => {
          NG.sound.playClick();
          NG.campaign.disbandRegiment(b.dataset.uid);
          this.renderCampaignHub();
        };
      });
      pane.querySelectorAll('.btn-recruit').forEach((b) => {
        b.onclick = () => {
          NG.sound.playClick();
          const res = NG.campaign.addRegiment(b.dataset.type);
          if (!res.ok) alert(res.reason);
          this.renderCampaignHub();
        };
      });
    },

    _renderCampaignMarshalsTab() {
      const st = NG.campaign.state;
      const pane = document.getElementById('tab-marshals');
      pane.innerHTML = `
        <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin-bottom:12px;">The Imperial Marshalate &amp; General Staff</h3>
        <div class="cards-grid">
          ${Object.values(NG.MARSHALS).map((m) => {
            const stateM = st.marshals[m.id];
            const unlocked = !!stateM;
            const loyalty = stateM ? stateM.loyalty : m.loyalty;
            return `
              <div class="data-card ${unlocked ? 'highlighted' : ''}" style="opacity:${unlocked ? 1 : 0.48}">
                <div class="data-card-head">
                  <strong>${m.name}</strong>
                  <span class="badge-gold">${unlocked ? 'ACTIVE' : 'FUTURE ERA'}</span>
                </div>
                <span class="muted-sub">${m.title} (${m.era})</span>
                <p class="mini-stats">${m.bio}</p>
                <div class="mini-stats">
                  Command: ${m.command} • Tactics: ${m.tactics} • Loyalty: <strong>${loyalty}%</strong>
                </div>
                <div class="progress-mini"><div style="width:${loyalty}%;background:${loyalty < 50 ? '#e55353' : '#d4af37'}"></div></div>
                <div class="mini-stats" style="color:var(--gold-bright);">Battle Power: <strong>${m.abilityName}</strong> — ${m.abilityDesc}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    },

    _renderCampaignReformsTab() {
      const st = NG.campaign.state;
      const pane = document.getElementById('tab-reforms');
      const branches = ['Grande Armée Doctrine', 'Artillery & Logistics', 'Code Napoléon & Statecraft'];

      pane.innerHTML = branches.map((br) => {
        const list = NG.REFORMS.filter((r) => r.branch === br);
        return `
          <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:14px 0 8px;">${br}</h3>
          <div class="cards-grid" style="margin-bottom:14px;">
            ${list.map((r) => {
              const owned = !!st.unlockedReforms[r.id];
              const reqOk = !r.requires || !!st.unlockedReforms[r.requires];
              const canBuy = !owned && reqOk && st.gold >= r.cost && st.authority >= r.minAuthority;
              return `
                <div class="data-card ${owned ? 'highlighted' : ''}">
                  <div class="data-card-head">
                    <strong>${r.name}</strong>
                    <span class="badge-gold">${owned ? 'ENACTED' : `${r.cost} F`}</span>
                  </div>
                  <p class="mini-stats">${r.desc}</p>
                  <div class="mini-stats" style="color:var(--gold-bright);">${r.effectText}</div>
                  <div class="mini-stats">Req: ${r.minAuthority}% Authority${r.requires ? ` & ${NG.REFORMS.find((x) => x.id === r.requires)?.name}` : ''}</div>
                  ${owned
                    ? '<span style="color:var(--success);font-size:12px;font-weight:700;">✓ Active Across Empire</span>'
                    : `<button class="btn btn-gold btn-sm btn-enact-reform" data-id="${r.id}" ${canBuy ? '' : 'disabled'}>Enact Decree</button>`}
                </div>
              `;
            }).join('')}
          </div>
        `;
      }).join('');

      pane.querySelectorAll('.btn-enact-reform').forEach((b) => {
        b.onclick = () => {
          NG.sound.playClick();
          const res = NG.campaign.unlockReform(b.dataset.id);
          if (!res.ok) alert(res.reason);
          this.renderCampaignHub();
        };
      });
    },

    // ==================== LOBBY & MULTIPLAYER ====================
    _initLobbyDefaults() {
      const mapSel = document.getElementById('lobby-map-select');
      mapSel.innerHTML = Object.values(NG.BATTLE_MAPS)
        .map((m) => `<option value="${m.id}">${m.name} (${m.date})</option>`)
        .join('');
      if (NG.BATTLE_MAPS[this.lobby.mapId]) mapSel.value = this.lobby.mapId;

      const wepSel = document.getElementById('lobby-p1-weapon');
      if (wepSel && NG.WEAPONS) {
        wepSel.innerHTML = NG.WEAPONS.map((w, i) => `<option value="${w.id}">[${i + 1}] ${w.name} (${w.kind.toUpperCase()})</option>`).join('');
        wepSel.value = this.lobby.p1Weapon || 'saber';
      }

      const facOpts = Object.values(NG.FACTIONS)
        .map((f) => `<option value="${f.id}">${f.name}</option>`)
        .join('');
      document.getElementById('lobby-p1-faction').innerHTML = facOpts;
      document.getElementById('lobby-p2-faction').innerHTML = facOpts;
      document.getElementById('lobby-p1-faction').value = this.lobby.p1Faction;
      document.getElementById('lobby-p2-faction').value = this.lobby.p2Faction;

      this._populateAutoDraft(1);
      this._populateAutoDraft(2);
      this._renderLobbyDraft();
    },

    _getFactionUnitCatalog(factionId) {
      return Object.values(NG.UNIT_TYPES).filter(
        (u) => u.category !== 'commander' && (u.faction === factionId || (u.faction === 'any' && factionId !== 'france'))
      );
    },

    _populateAutoDraft(playerNum) {
      const fac = playerNum === 1 ? this.lobby.p1Faction : this.lobby.p2Faction;
      const catalog = this._getFactionUnitCatalog(fac);
      const roster = [];
      let spent = 0;
      const budget = this.lobby.budget;
      let guard = 0;
      while (spent < budget * 0.72 && roster.length < 5 && guard < 25) {
        const pick = catalog[guard % catalog.length];
        if (pick && spent + pick.cost <= budget) {
          roster.push({ type: pick.id, name: pick.name });
          spent += pick.cost;
        }
        guard++;
      }
      if (playerNum === 1) this.lobby.p1Roster = roster;
      else this.lobby.p2Roster = roster;
    },

    setLobbyMode(mode) {
      this.lobby.mode = mode;
      document.querySelectorAll('#lobby-mode-buttons .mode-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.mode === mode);
      });

      const isLocalDual = mode === 'hotseat' || mode === 'skirmish';
      document.getElementById('lobby-p2-controls').classList.toggle('hidden', !isLocalDual);
      document.getElementById('lobby-remote-chat').classList.toggle('hidden', isLocalDual);

      document.getElementById('draft-p1-title').textContent = mode === 'hotseat' ? '2. Player 1 Fighter' : '2. Your Fighter';
      document.getElementById('draft-p2-title').textContent =
        mode === 'hotseat' ? '3. Player 2 Fighter' : mode === 'skirmish' ? '3. Opponent Champion' : '3. Remote Opponent & Dispatches';

      this._renderConnectionBox();
      this._renderLobbyDraft();
    },

    _renderConnectionBox() {
      const box = document.getElementById('lobby-connection-box');
      const m = this.lobby.mode;

      if (m === 'hotseat') {
        box.innerHTML = `<strong>Commanders' Table (2-Player Hotseat)</strong><p class="muted-sub" style="margin-top:4px;">Take turns behind the privacy curtain queuing each duel move &amp; weapon stance, then execute 12 seconds of simultaneous 3D combat!</p>`;
      } else if (m === 'skirmish') {
        box.innerHTML = `<strong>Custom 3D Duel vs Champion AI</strong><p class="muted-sub" style="margin-top:4px;">Pick Pure 1-on-1 Duel or Autonomous Vanguard format, choose your hero persona &amp; rival boss, and fight with all 6 weapons unlocked.</p>`;
      } else if (m === 'broadcast') {
        box.innerHTML = `
          <strong>Cross-Tab Live Real-Time Arena</strong>
          <div class="field-row" style="margin-top:8px;">
            <input id="inp-room-code" type="text" value="AIGLE1805" placeholder="Room Code"/>
            <div style="display:flex;gap:6px;">
              <button id="btn-host-room" class="btn btn-gold btn-sm">Host Tab</button>
              <button id="btn-join-room" class="btn btn-primary btn-sm">Join Tab</button>
            </div>
          </div>
          <p id="net-status-text" class="muted-sub" style="margin-top:6px;">${this.lobby.statusText}</p>
        `;
      } else if (m === 'peerjs') {
        box.innerHTML = `
          <strong>Online P2P Room (Internet WebRTC)</strong>
          <div class="field-row" style="margin-top:8px;">
            <input id="inp-room-code" type="text" value="AIGLE-${Math.floor(100 + Math.random() * 899)}" placeholder="Room Code"/>
            <div style="display:flex;gap:6px;">
              <button id="btn-host-room" class="btn btn-gold btn-sm">Host Online</button>
              <button id="btn-join-room" class="btn btn-primary btn-sm">Join Online</button>
            </div>
          </div>
          <p id="net-status-text" class="muted-sub" style="margin-top:6px;">${this.lobby.statusText}</p>
        `;
      } else if (m === 'manual_rtc') {
        box.innerHTML = `
          <strong>Serverless Direct WebRTC (Works Everywhere)</strong>
          <div class="btn-row" style="margin-top:6px;">
            <button id="btn-rtc-create-offer" class="btn btn-gold btn-sm">1. Host: Generate Invite Token</button>
            <button id="btn-rtc-accept-offer" class="btn btn-primary btn-sm">2. Guest: Paste Invite → Reply</button>
          </div>
          <textarea id="rtc-token-io" rows="3" style="width:100%;margin-top:8px;font-size:11px;" placeholder="Paste Offer/Answer token here..."></textarea>
          <div class="btn-row">
            <button id="btn-rtc-finish" class="btn btn-outline btn-sm">3. Host: Apply Guest Reply Token</button>
          </div>
          <p id="net-status-text" class="muted-sub" style="margin-top:6px;">${this.lobby.statusText}</p>
        `;
      }

      // Wire dynamic connection buttons
      const hostBtn = document.getElementById('btn-host-room');
      const joinBtn = document.getElementById('btn-join-room');
      if (hostBtn && joinBtn) {
        hostBtn.onclick = () => {
          const code = document.getElementById('inp-room-code').value;
          if (m === 'broadcast') NG.multiplayer.startCrossTab('host', code);
          else NG.multiplayer.startOnlinePeer('host', code);
        };
        joinBtn.onclick = () => {
          const code = document.getElementById('inp-room-code').value;
          if (m === 'broadcast') NG.multiplayer.startCrossTab('guest', code);
          else NG.multiplayer.startOnlinePeer('guest', code);
        };
      }

      const btnOffer = document.getElementById('btn-rtc-create-offer');
      const btnAccept = document.getElementById('btn-rtc-accept-offer');
      const btnFinish = document.getElementById('btn-rtc-finish');
      if (btnOffer) {
        btnOffer.onclick = async () => {
          const io = document.getElementById('rtc-token-io');
          io.value = 'Generating WebRTC Invite Token...';
          try {
            io.value = await NG.multiplayer.createManualOffer();
            document.getElementById('net-status-text').textContent = 'Copy this Invite Token and send it to your opponent!';
          } catch (e) {
            io.value = 'Error: ' + e.message;
          }
        };
        btnAccept.onclick = async () => {
          const io = document.getElementById('rtc-token-io');
          try {
            io.value = await NG.multiplayer.acceptManualOffer(io.value);
            document.getElementById('net-status-text').textContent = 'Copy this Reply Token and send it back to Host!';
          } catch (e) {
            document.getElementById('net-status-text').textContent = 'Invalid Offer Token: ' + e.message;
          }
        };
        btnFinish.onclick = async () => {
          const io = document.getElementById('rtc-token-io');
          try {
            await NG.multiplayer.finalizeManualAnswer(io.value);
            document.getElementById('net-status-text').textContent = 'Connecting WebRTC channel...';
          } catch (e) {
            document.getElementById('net-status-text').textContent = 'Invalid Reply Token: ' + e.message;
          }
        };
      }
    },

    _renderLobbyDraft() {
      const isPure = this.lobby.combatFormat !== 'vanguard';
      const p1RosterEl = document.getElementById('lobby-p1-roster');
      const p2RosterEl = document.getElementById('lobby-p2-roster');
      const p1Badge = document.getElementById('draft-p1-budget');
      const p2Badge = document.getElementById('draft-p2-budget');

      const personaLabel = this.lobby.p1Persona === 'montecristo'
        ? 'Edmond Dantès (Count of Monte Cristo)'
        : 'Napoleon Bonaparte (The Emperor)';
      const wep = (NG.WEAPONS || []).find((w) => w.id === (this.lobby.p1Weapon || 'saber'));

      if (p1Badge) p1Badge.textContent = isPure ? '1-ON-1 DUEL' : 'HERO + AUTO ARMY';
      if (p2Badge) p2Badge.textContent = isPure ? 'BOSS DUEL' : 'AUTO VANGUARD';

      if (p1RosterEl) {
        p1RosterEl.innerHTML = `
          <div class="draft-item"><strong>Hero:</strong><span>${personaLabel}</span></div>
          <div class="draft-item"><strong>Arsenal:</strong><span>All 6 Weapons Unlocked (Start: ${wep ? wep.name : 'Saber'})</span></div>
          <div class="draft-item"><strong>Format:</strong><span>${isPure ? 'Strict 1-on-1 Hero Duel (Zero RTS Micromanagement)' : `${this.lobby.p1Roster.length} Autonomous Units (Rally on [E])`}</span></div>
        `;
      }

      if (p2RosterEl) {
        const rivalLabel = this.lobby.p2Rival === 'napoleon'
          ? 'Napoleon Bonaparte (Boss Duel)'
          : this.lobby.p2Rival === 'montecristo'
            ? 'Fernand Mondego / Duelist'
            : 'Coalition Commander';
        p2RosterEl.innerHTML = `
          <div class="draft-item"><strong>Opponent:</strong><span>${this.lobby.mode === 'hotseat' ? 'Player 2 Hero' : rivalLabel}</span></div>
          <div class="draft-item"><strong>Stance:</strong><span>${isPure ? 'Single-Combat Master (850–960 HP)' : `Autonomous Commander + ${this.lobby.p2Roster.length} Regiments`}</span></div>
        `;
      }

      const launchBtn = document.getElementById('btn-launch-multiplayer');
      const isNet = ['broadcast', 'peerjs', 'manual_rtc'].includes(this.lobby.mode);
      if (isNet) {
        if (!NG.multiplayer.connected) {
          launchBtn.disabled = true;
          launchBtn.textContent = 'Waiting for Opponent Connection...';
        } else if (NG.multiplayer.role === 'guest') {
          launchBtn.disabled = false;
          launchBtn.textContent = this.lobby.p2Ready ? '✓ Ready! Waiting for Host Launch' : 'Mark Duelist Ready!';
        } else {
          launchBtn.disabled = !this.lobby.p2Ready;
          launchBtn.textContent = this.lobby.p2Ready ? '⚔ Launch Online 1v1 PvP!' : 'Waiting for Guest to Ready Up...';
        }
      } else {
        launchBtn.disabled = false;
        launchBtn.textContent = isPure ? '⚔ Launch 1-on-1 3D Duel!' : '⚔ Enter 3D Battlefield!';
      }
    },

    _setupMultiplayerListeners() {
      NG.multiplayer.setHandlers({
        onStatus: (txt) => {
          this.lobby.statusText = txt;
          const el = document.getElementById('net-status-text');
          if (el) el.textContent = txt;
        },
        onConnected: () => {
          this._appendChat('System', 'Opponent connected! Draft your armies and Ready Up.');
          this._syncLobbyConfig();
          this._renderLobbyDraft();
        },
        onDisconnected: () => {
          this._appendChat('System', 'Opponent disconnected.');
          this.lobby.p2Ready = false;
          this._renderLobbyDraft();
        },
        onMessage: (msg) => {
          if (msg.type === 'chat') {
            this._appendChat('Opponent', msg.text);
          } else if (msg.type === 'lobby_sync') {
            if (NG.multiplayer.role === 'guest') {
              this.lobby.mapId = msg.mapId;
              this.lobby.combatFormat = msg.combatFormat || 'pure_duel';
              this.lobby.weather = msg.weather;
              this.lobby.p1Faction = msg.hostFaction;
              this.lobby.p1Roster = msg.hostRoster;
              const mapEl = document.getElementById('lobby-map-select');
              const fmtEl = document.getElementById('lobby-format-select');
              const weaEl = document.getElementById('lobby-weather-select');
              if (mapEl) mapEl.value = msg.mapId;
              if (fmtEl) fmtEl.value = this.lobby.combatFormat;
              if (weaEl) weaEl.value = msg.weather;
            } else {
              this.lobby.p2Faction = msg.guestFaction;
              this.lobby.p2Roster = msg.guestRoster;
              this.lobby.p2Ready = !!msg.guestReady;
            }
            this._renderLobbyDraft();
          } else if (msg.type === 'start_battle') {
            this._startNetworkGuestBattle(msg.config);
          } else if (msg.type === 'battle_cmd' && this.engine && NG.multiplayer.role === 'host') {
            this.engine.issueCommand(1, msg.cmd);
          } else if (msg.type === 'battle_snap' && this.engine && NG.multiplayer.role === 'guest') {
            this.engine.applyNetworkSnapshot(msg.snap);
          }
        }
      });
    },

    _syncLobbyConfig() {
      if (!NG.multiplayer.connected) return;
      if (NG.multiplayer.role === 'host') {
        NG.multiplayer.send({
          type: 'lobby_sync',
          mapId: this.lobby.mapId,
          combatFormat: this.lobby.combatFormat,
          weather: this.lobby.weather,
          hostFaction: this.lobby.p1Faction,
          hostRoster: this.lobby.p1Roster
        });
      } else {
        NG.multiplayer.send({
          type: 'lobby_sync',
          guestFaction: this.lobby.p1Faction,
          guestRoster: this.lobby.p1Roster,
          guestReady: this.lobby.p2Ready
        });
      }
    },

    _sendLobbyChat() {
      const inp = document.getElementById('chat-input');
      const txt = inp.value.trim();
      if (!txt) return;
      inp.value = '';
      this._appendChat('You', txt);
      NG.multiplayer.send({ type: 'chat', text: txt });
    },

    _appendChat(sender, txt) {
      const box = document.getElementById('chat-messages');
      if (!box) return;
      const div = document.createElement('div');
      div.innerHTML = `<strong style="color:var(--gold-bright)">${sender}:</strong> ${txt.replace(/</g, '&lt;')}`;
      box.appendChild(div);
      box.scrollTop = box.scrollHeight;
    },

    _launchLobbyBattle() {
      const isPure = this.lobby.combatFormat !== 'vanguard';
      const isMC = this.lobby.p1Persona === 'montecristo';
      const rivalIsNap = this.lobby.p2Rival === 'napoleon';
      const p1Hero = {
        type: 'commander_napoleon',
        name: isMC ? 'Edmond Dantès (Monte Cristo)' : 'Napoleon Bonaparte',
        uniformStyle: isMC ? 'montecristo' : 'emperor',
        bossHp: isPure ? 880 : undefined,
        weaponId: this.lobby.p1Weapon || 'saber',
        marshalId: 'napoleon',
        isBonaparte: !isMC
      };
      const p2Hero = {
        type: 'commander_coalition',
        name: this.lobby.mode === 'hotseat'
          ? 'Player 2 Champion'
          : rivalIsNap
            ? 'Napoleon Bonaparte (Boss)'
            : this.lobby.p2Rival === 'montecristo'
              ? 'Fernand Mondego'
              : 'Coalition Commander',
        uniformStyle: rivalIsNap ? 'emperor' : (this.lobby.p2Rival === 'montecristo' ? 'montecristo' : 'emperor'),
        bossHp: isPure ? (rivalIsNap ? 1350 : 1080) : undefined,
        weaponId: 'saber',
        marshalId: rivalIsNap ? 'napoleon' : 'ney',
        isBonaparte: rivalIsNap
      };

      const p1List = isPure ? [p1Hero] : [p1Hero, ...this.lobby.p1Roster];
      const p2List = isPure ? [p2Hero] : [p2Hero, ...this.lobby.p2Roster];

      const isNet = ['broadcast', 'peerjs', 'manual_rtc'].includes(this.lobby.mode);
      if (isNet) {
        if (NG.multiplayer.role === 'guest') {
          this.lobby.p2Ready = !this.lobby.p2Ready;
          this._syncLobbyConfig();
          this._renderLobbyDraft();
          return;
        }
        const config = {
          mode: 'p2p_host',
          isPureDuel: isPure,
          isDuelFocus: true,
          startingWeapon: this.lobby.p1Weapon || 'saber',
          mapId: this.lobby.mapId,
          weather: this.lobby.weather === 'map_default' ? null : this.lobby.weather,
          playerFaction: this.lobby.p1Faction,
          enemyFaction: this.lobby.p2Faction,
          playerRoster: p1List,
          enemyRoster: p2List
        };
        NG.multiplayer.send({ type: 'start_battle', config });
        this.launchBattleEngine(config, 0);
        return;
      }

      const config = {
        mode: this.lobby.mode === 'hotseat' ? 'hotseat' : 'skirmish',
        isPureDuel: isPure,
        isDuelFocus: true,
        startingWeapon: this.lobby.p1Weapon || 'saber',
        mapId: this.lobby.mapId,
        weather: this.lobby.weather === 'map_default' ? null : this.lobby.weather,
        playerFaction: this.lobby.p1Faction,
        enemyFaction: this.lobby.p2Faction,
        playerRoster: p1List,
        enemyRoster: p2List
      };
      this.launchBattleEngine(config, 0);
    },

    launchDuelVsNapoleon() {
      const heroMods = NG.campaign.state ? NG.campaign.getCampaignModifiers() : {};
      this.launchBattleEngine({
        mode: 'skirmish',
        quickDuel: true,
        isPureDuel: true,
        isDuelFocus: true,
        startingWeapon: 'saber',
        mapId: NG.BATTLE_MAPS.montecristo_duel ? 'montecristo_duel' : 'waterloo_1815',
        weather: 'clear',
        modifiers: heroMods,
        playerFaction: 'france',
        enemyFaction: 'britain',
        playerRoster: [
          {
            type: 'commander_napoleon',
            name: 'Edmond Dantès (Monte Cristo)',
            uniformStyle: 'montecristo',
            bossHp: 960,
            weaponId: 'saber',
            marshalId: 'napoleon',
            isBonaparte: false
          }
        ],
        enemyRoster: [
          {
            type: 'commander_coalition',
            name: 'Napoleon Bonaparte (Emperor)',
            uniformStyle: 'emperor',
            bossHp: 1350,
            weaponId: 'saber',
            marshalId: 'napoleon',
            isBonaparte: true
          }
        ]
      }, 0);
    },

    _startNetworkGuestBattle(hostConfig) {
      const guestConfig = { ...hostConfig, mode: 'p2p_client' };
      this.launchBattleEngine(guestConfig, 1);
    },

    // ==================== CAMPAIGN BATTLE LAUNCH ====================
    startCampaignBattle() {
      const chap = NG.campaign.getCurrentChapter();
      const mods = NG.campaign.getCampaignModifiers();
      const playerRoster = NG.campaign.buildPlayerBattleFleet();

      this.launchBattleEngine({
        mode: 'campaign',
        mapId: chap.mapId,
        chapter: chap,
        isPureDuel: !!chap.isPureDuel,
        isDuelFocus: !!chap.isDuelFocus || (NG.campaign.state?.storyMode === 'montecristo'),
        modifiers: mods,
        playerFaction: 'france',
        enemyFaction: chap.enemyFaction,
        playerRoster,
        enemyRoster: chap.enemyRoster
      }, 0);
    },

    // ==================== BATTLE ENGINE & CANVAS WIRING ====================
    launchBattleEngine(config, viewTeam) {
      this.stopBattleLoop();
      if (this.renderer && this.renderer.dispose) {
        this.renderer.dispose();
      }
      this.engine = new NG.BattleEngine(config);

      // Recreate clean canvas element so WebGL/2D contexts never collide across battles
      const oldCanvas = document.getElementById('battle-canvas');
      const canvas = oldCanvas.cloneNode(false);
      oldCanvas.parentNode.replaceChild(canvas, oldCanvas);

      this.heroWeapon = config.startingWeapon || 'saber';
      this.lastConfig = config;
      this.rightAimHeld = false;
      try {
        if (NG.BattleRenderer3D && global.THREE) {
          this.renderer = new NG.BattleRenderer3D(canvas, this.engine, viewTeam);
        } else {
          this.renderer = new NG.BattleRenderer(canvas, this.engine, viewTeam);
        }
      } catch (err) {
        this.renderer = new NG.BattleRenderer(canvas, this.engine, viewTeam);
      }

      if (this.renderer.tacticalTarget) {
        this.renderer.cameraMode = 'tps';
        if (this.renderer.centerOnHero) this.renderer.centerOnHero(true);
      }
      this._dispatchBattleCommand(viewTeam, { type: 'hero_weapon', weaponId: this.heroWeapon });

      this.engine.onMidBattleBanner = (ev) => {
        const ban = document.getElementById('battle-event-banner');
        document.getElementById('event-banner-title').textContent = ev.title;
        document.getElementById('event-banner-text').textContent = ev.text;
        ban.classList.remove('hidden');
        setTimeout(() => ban.classList.add('hidden'), 6500);
      };

      this.engine.onBattleEnd = (summary) => {
        this._showOutcomeModal(summary);
      };

      // Setup HUD Labels
      const h0 = this.engine.getHero ? this.engine.getHero(0) : null;
      const h1 = this.engine.getHero ? this.engine.getHero(1) : null;
      document.getElementById('battle-title').textContent = this.engine.map.name;
      document.getElementById('battle-weather-badge').textContent = this.engine.weather.toUpperCase();
      document.getElementById('hud-p1-name').textContent = (this.engine.isPureDuel && h0)
        ? h0.name.split(' (')[0].toUpperCase()
        : (NG.FACTIONS[this.engine.playerFaction]?.shortName.toUpperCase() || 'TEAM 1');
      document.getElementById('hud-p2-name').textContent = (this.engine.isPureDuel && h1)
        ? h1.name.split(' (')[0].toUpperCase()
        : (NG.FACTIONS[this.engine.enemyFaction]?.shortName.toUpperCase() || 'TEAM 2');

      const isHotseat = this.engine.hotseat.active;
      document.getElementById('realtime-controls').classList.toggle('hidden', isHotseat || this.engine.mode === 'p2p_client');
      document.getElementById('hotseat-controls').classList.toggle('hidden', !isHotseat);
      document.getElementById('battle-mode-label').textContent = isHotseat
        ? 'WEGO HOTSEAT'
        : this.engine.isPureDuel
          ? '1-ON-1 DUEL'
          : this.engine.mode.startsWith('p2p') ? 'ONLINE PVP' : 'ACTION COMBAT';
      document.getElementById('hotseat-curtain').classList.add('hidden');
      document.getElementById('modal-outcome').classList.add('hidden');

      this._bindCanvasInput(canvas);
      this.lastPowerKey = '';
      this.lastStripKey = '';
      this.lastHeroSkillKey = '';
      this.wasHeroMoving = false;
      this.showScreen('battle');
      this._syncCameraModeBtn();
      this._updateCrosshairVisibility();
      if (this.renderer.resize) setTimeout(() => this.renderer.resize(), 40);
      this._renderBattleHUD();

      this.lastFrameTime = performance.now();
      this.hudTimer = 0;
      this.lastPowerKey = '';
      this.lastStripKey = '';
      const loop = (now) => {
        const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
        this.lastFrameTime = now;
        this._handleCameraKeys(dt);
        this.engine.update(dt);
        this.renderer.render();
        this.hudTimer += dt;
        if (this.hudTimer >= 0.2) {
          this.hudTimer = 0;
          this._renderBattleHUD();
        }

        if (this.engine.mode === 'p2p_host' && NG.multiplayer.connected) {
          this.snapshotTimer += dt;
          if (this.snapshotTimer >= 0.065) {
            this.snapshotTimer = 0;
            NG.multiplayer.send({ type: 'battle_snap', snap: this.engine.exportNetworkSnapshot() });
          }
        }
        this.animId = requestAnimationFrame(loop);
      };
      this.animId = requestAnimationFrame(loop);
    },

    stopBattleLoop() {
      this.keysPressed = {};
      this.rightAimHeld = false;
      this.tpsDragLook = null;
      this.isPanning = false;
      this.panStart = null;
      if (this.renderer) this.renderer.aiming = false;
      if (this.animId) {
        cancelAnimationFrame(this.animId);
        this.animId = null;
      }
      if (document.pointerLockElement) {
        try { document.exitPointerLock(); } catch (e) {}
      }
    },

    _getActiveCommandTeam() {
      if (!this.engine) return 0;
      if (this.engine.hotseat.active) {
        return this.engine.hotseat.phase === 'planning_p2' ? 1 : 0;
      }
      return this.renderer ? this.renderer.viewTeam : 0;
    },

    _dispatchBattleCommand(team, cmd) {
      if (!this.engine) return;
      if (this.engine.mode === 'p2p_client') {
        NG.multiplayer.send({ type: 'battle_cmd', cmd });
      } else {
        this.engine.issueCommand(team, cmd);
      }
    },

    _handleHotseatCommit() {
      if (!this.engine || !this.engine.hotseat.active) return;
      const phase = this.engine.hotseat.phase;
      if (phase === 'planning_p1') {
        this.engine.commitHotseatTurn();
        this.renderer.viewTeam = 1;
        document.getElementById('curtain-title').textContent = 'Pass Controls to Player 2';
        document.getElementById('curtain-desc').textContent = 'Player 1 orders are locked. Hand controls to Player 2, then press Ready.';
        document.getElementById('hotseat-curtain').classList.remove('hidden');
      } else if (phase === 'planning_p2') {
        this.engine.commitHotseatTurn();
        this.renderer.viewTeam = 0;
      }
      this._renderBattleHUD();
    },

    _selectHeroWeapon(weaponId) {
      this.heroWeapon = weaponId;
      if (this.engine) {
        const t = this._getActiveCommandTeam();
        this._dispatchBattleCommand(t, { type: 'hero_weapon', weaponId });
        const wDef = (NG.WEAPONS || []).find((x) => x.id === weaponId);
        if (this.renderer) {
          this.renderer.aiming = !!(this.rightAimHeld && wDef && wDef.kind !== 'melee');
        }
      }
      this._updateCrosshairVisibility();
      this._renderBattleHUD();
    },

    _syncCameraModeBtn() {
      this._updateCrosshairVisibility();
    },

    _updateCrosshairVisibility() {
      const ch = document.getElementById('tps-crosshair');
      if (!ch || !this.renderer) return;
      const wDef = (NG.WEAPONS || []).find((x) => x.id === (this.heroWeapon || 'saber'));
      const isRanged = wDef && wDef.kind !== 'melee';
      const show = (isRanged && (this.rightAimHeld || document.pointerLockElement === document.getElementById('battle-canvas')))
        || (this.rightAimHeld && isRanged);
      ch.classList.toggle('hidden', !show);
    },

    _getTpsOrWorldAim() {
      if (this.renderer && this.renderer.cameraMode === 'tps' && this.renderer.getAimWorldPoint) {
        const pt = this.renderer.getAimWorldPoint(0, 0);
        if (pt && Number.isFinite(pt.x)) return pt;
      }
      return this.lastMouseWorld;
    },

    _handleCameraKeys(dt) {
      if (!this.renderer || !this.engine || this.currentScreen !== 'battle') return;
      const activeTeam = this._getActiveCommandTeam();
      const wDef = (NG.WEAPONS || []).find((x) => x.id === (this.heroWeapon || 'saber'));
      const isMelee = !wDef || wDef.kind === 'melee';

      if (this.renderer.tacticalTarget) {
        this.renderer.cameraMode = 'tps';
        // Arrow keys smoothly orbit the GTA Over-the-Shoulder camera!
        if (this.keysPressed['arrowleft']) this.renderer.camYaw -= 2.2 * dt;
        if (this.keysPressed['arrowright']) this.renderer.camYaw += 2.2 * dt;
        if (this.keysPressed['arrowup']) this.renderer.camPitch = Math.max(-0.22, this.renderer.camPitch - 1.3 * dt);
        if (this.keysPressed['arrowdown']) this.renderer.camPitch = Math.min(0.68, this.renderer.camPitch + 1.3 * dt);

        // WASD rides relative to Camera Yaw!
        let fwd = 0;
        let strafe = 0;
        if (this.keysPressed['w']) fwd += 1;
        if (this.keysPressed['s']) fwd -= 1;
        if (this.keysPressed['d']) strafe += 1;
        if (this.keysPressed['a']) strafe -= 1;

        const yaw = this.renderer.camYaw;
        const dx = fwd * Math.cos(yaw) - strafe * Math.sin(yaw);
        const dy = fwd * Math.sin(yaw) + strafe * Math.cos(yaw);
        const moving = fwd !== 0 || strafe !== 0;

        if (moving || this.wasHeroMoving || this.rightAimHeld) {
          this._dispatchBattleCommand(activeTeam, {
            type: 'hero_move',
            dx,
            dy,
            sprint: !!this.keysPressed['shift'],
            aiming: this.rightAimHeld && !isMelee,
            parrying: this.rightAimHeld && isMelee,
            aimFacing: yaw
          });
          this.wasHeroMoving = moving || this.rightAimHeld;
        }
        return;
      }

      // 2D Fallback mode
      let dx = 0;
      let dy = 0;
      if (this.keysPressed['w'] || this.keysPressed['arrowup']) dy -= 1;
      if (this.keysPressed['s'] || this.keysPressed['arrowdown']) dy += 1;
      if (this.keysPressed['a'] || this.keysPressed['arrowleft']) dx -= 1;
      if (this.keysPressed['d'] || this.keysPressed['arrowright']) dx += 1;
      const moving = dx !== 0 || dy !== 0;
      if (moving || this.wasHeroMoving || this.rightAimHeld) {
        this._dispatchBattleCommand(activeTeam, {
          type: 'hero_move',
          dx,
          dy,
          sprint: !!this.keysPressed['shift'],
          aiming: this.rightAimHeld && !isMelee,
          parrying: this.rightAimHeld && isMelee
        });
        this.wasHeroMoving = moving || this.rightAimHeld;
      }
    },

    _bindCanvasInput(canvas) {
      canvas.oncontextmenu = (e) => e.preventDefault();

      canvas.onmousedown = (e) => {
        if (!this.renderer || !this.engine) return;
        const activeTeam = this._getActiveCommandTeam();
        const wDef = (NG.WEAPONS || []).find((x) => x.id === (this.heroWeapon || 'saber'));
        const isMelee = !wDef || wDef.kind === 'melee';

        if (this.renderer.tacticalTarget) {
          this.renderer.cameraMode = 'tps';
          if (e.button === 2) {
            this.rightAimHeld = true;
            this.renderer.aiming = !isMelee;
            this._dispatchBattleCommand(activeTeam, {
              type: 'hero_move',
              dx: 0,
              dy: 0,
              sprint: false,
              aiming: !isMelee,
              parrying: isMelee,
              aimFacing: this.renderer.camYaw
            });
            this._updateCrosshairVisibility();
            this._renderBattleHUD();
            return;
          }
          if (e.button === 1) {
            this.isPanning = true;
            this.panStart = { x: e.clientX, y: e.clientY };
            return;
          }
          if (e.button === 0) {
            const hero = this.engine.getHero(activeTeam);
            if (!hero) return;
            this.tpsDragLook = { x: e.clientX, y: e.clientY, moved: 0 };
            const aimPt = document.pointerLockElement === canvas || this.rightAimHeld
              ? this.renderer.getAimWorldPoint(0, 0)
              : this.renderer.screenToWorld(e.clientX, e.clientY);
            const attackAngle = document.pointerLockElement === canvas
              ? this.renderer.camYaw
              : Math.atan2(aimPt.y - hero.y, aimPt.x - hero.x);
            this._dispatchBattleCommand(activeTeam, {
              type: 'hero_attack',
              x: aimPt.x,
              y: aimPt.y,
              angle: attackAngle
            });
            return;
          }
          return;
        }

        // 2D fallback pure hero click controls
        const world = this.renderer.screenToWorld(e.clientX, e.clientY);
        if (e.button === 2) {
          this.rightAimHeld = true;
          return;
        }
        if (e.button === 0) {
          const hero = this.engine.getHero(activeTeam);
          const ang = hero ? Math.atan2(world.y - hero.y, world.x - hero.x) : 0;
          this._dispatchBattleCommand(activeTeam, { type: 'hero_attack', x: world.x, y: world.y, angle: ang });
        }
      };

      canvas.onmousemove = (e) => {
        if (!this.renderer) return;

        if (this.renderer.tacticalTarget) {
          if (document.pointerLockElement === canvas) {
            this.renderer.camYaw += e.movementX * 0.0032;
            this.renderer.camPitch = Math.max(-0.22, Math.min(0.68, this.renderer.camPitch + e.movementY * 0.0028));
            return;
          }
          if (this.rightAimHeld || this.isPanning || (this.tpsDragLook && (e.buttons & 1))) {
            const dx = e.movementX || (this.tpsDragLook ? e.clientX - this.tpsDragLook.x : 0);
            const dy = e.movementY || (this.tpsDragLook ? e.clientY - this.tpsDragLook.y : 0);
            this.renderer.camYaw += dx * 0.0042;
            this.renderer.camPitch = Math.max(-0.22, Math.min(0.68, this.renderer.camPitch + dy * 0.0034));
            if (this.tpsDragLook) {
              this.tpsDragLook.x = e.clientX;
              this.tpsDragLook.y = e.clientY;
            }
            return;
          }
        }

        this.lastMouseWorld = this.renderer.screenToWorld(e.clientX, e.clientY);
      };

      canvas.onmouseup = (e) => {
        if (e.button === 2 && this.rightAimHeld) {
          this.rightAimHeld = false;
          if (this.renderer) this.renderer.aiming = false;
          this._updateCrosshairVisibility();
          this._renderBattleHUD();
          return;
        }
        this.tpsDragLook = null;
        if (this.isPanning) {
          this.isPanning = false;
          this.panStart = null;
        }
      };

      canvas.onwheel = (e) => {
        if (!this.renderer) return;
        e.preventDefault();
        if (this.renderer.tacticalTarget) {
          this.renderer.camDist = Math.max(24, Math.min(82, this.renderer.camDist + e.deltaY * 0.04));
        } else {
          const factor = e.deltaY < 0 ? 1.1 : 0.91;
          this.renderer.camera.zoom = Math.max(0.42, Math.min(1.9, this.renderer.camera.zoom * factor));
        }
      };
    },

    _renderBattleHUD() {
      if (!this.engine || !this.renderer) return;
      const e = this.engine;

      // Top team health & VP bars
      const sumTeam = (t) => {
        const list = e.units.filter((u) => u.team === t);
        const max = list.reduce((s, u) => s + u.maxHp, 0) || 1;
        const cur = list.reduce((s, u) => s + u.hp, 0);
        return Math.round((cur / max) * 100);
      };
      document.getElementById('hud-p1-bar').style.width = sumTeam(0) + '%';
      document.getElementById('hud-p2-bar').style.width = sumTeam(1) + '%';
      document.getElementById('hud-p1-vp').textContent = `${Math.round(e.vp[0])} VP`;
      document.getElementById('hud-p2-vp').textContent = `${Math.round(e.vp[1])} VP`;

      const m = Math.floor(e.time / 60);
      const s = Math.floor(e.time % 60);
      document.getElementById('battle-timer').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

      if (e.hotseat.active) {
        const badge = document.getElementById('hotseat-phase-badge');
        const btn = document.getElementById('btn-hotseat-commit');
        if (e.hotseat.phase === 'planning_p1') {
          badge.textContent = `TURN ${e.hotseat.turnNumber} • PLAYER 1`;
          btn.disabled = false;
          btn.textContent = 'Lock Turn ▶';
        } else if (e.hotseat.phase === 'planning_p2') {
          badge.textContent = `TURN ${e.hotseat.turnNumber} • PLAYER 2`;
          btn.disabled = false;
          btn.textContent = 'Execute Duel ▶';
        } else {
          badge.textContent = `CLASHING (${Math.ceil(e.hotseat.execTimer)}s)`;
          btn.disabled = true;
          btn.textContent = 'Fighting...';
        }
      }

      // Live Dispatch Log
      document.getElementById('battle-log-list').innerHTML = e.eventsLog
        .slice(0, 8)
        .map((l) => `<li><span style="color:var(--gold)">[${l.time}]</span> ${l.text}</li>`)
        .join('');

      const activeTeam = this._getActiveCommandTeam();

      // 1-on-1 Rival / Napoleon Boss Health Bar
      const bossBar = document.getElementById('boss-duel-bar');
      const boss = e.units.find((u) => u.team !== activeTeam && u.isHero);
      if (bossBar) {
        if (boss) {
          bossBar.classList.remove('hidden');
          const hp = Math.max(0, Math.round(boss.hp));
          const maxHp = Math.max(1, Math.round(boss.maxHp));
          const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
          const nmEl = document.getElementById('boss-name-label');
          const hpEl = document.getElementById('boss-hp-label');
          const fillEl = document.getElementById('boss-hp-fill');
          if (nmEl) {
            const stateTags = [];
            if (boss.isBonaparte) stateTags.push('IMPERIAL SPECIALS');
            if (boss.parrying) stateTags.push('🛡 GUARDING');
            if (boss.aiWindup) stateTags.push(`⚠ ${boss.aiWindup.action.toUpperCase()}!`);
            if (boss.imperialBuffTimer > 0) stateTags.push('☀ AURA');
            nmEl.textContent = `${boss.name.toUpperCase()}${stateTags.length ? ' • ' + stateTags.join(' • ') : ''}`;
          }
          if (hpEl) hpEl.textContent = boss.state === 'destroyed' ? 'DEFEATED!' : `${hp} / ${maxHp} HP`;
          if (fillEl) fillEl.style.width = `${pct}%`;
        } else {
          bossBar.classList.add('hidden');
        }
      }

      // Hero Action & 6-Weapon Unlocked Arsenal HUD
      const hero = e.getHero ? e.getHero(activeTeam) : null;
      const heroHud = document.getElementById('hero-action-hud');
      if (heroHud && hero) {
        const sk = e.heroSkills[activeTeam] || {};
        const hHp = Math.round((hero.hp / hero.maxHp) * 100);
        const hStam = Math.round(hero.stamina);
        const hasAllies = e.units.some((u) => u.team === activeTeam && !u.isHero && u.state !== 'destroyed');
        const skillKey = `${activeTeam}|${hero.heroWoundedTimer > 0 ? 1 : 0}|${hasAllies ? 1 : 0}|${hero.isBonaparte ? 1 : 0}`;
        const weaponsList = NG.WEAPONS || [];

        if (this.lastHeroSkillKey !== skillKey) {
          this.lastHeroSkillKey = skillKey;
          heroHud.innerHTML = `
            <div class="hero-hud-top">
              <strong style="font-family:var(--font-display);font-size:12px;color:var(--gold-bright);white-space:nowrap;">${hero.name}</strong>
              <span id="hero-mount-badge" class="muted-sub" style="font-size:11px;white-space:nowrap;"></span>
              <span id="hero-stance-badge"></span>
              <div class="hero-hud-bars">
                <div class="hero-bar-wrap">HP <strong id="hero-hp-num"></strong><div class="progress-mini"><div id="hero-hp-fill" style="width:${hHp}%;background:#59d47e;"></div></div></div>
                <div class="hero-bar-wrap">STM <div class="progress-mini"><div id="hero-stam-fill" style="width:${hStam}%;background:#60a5fa;"></div></div></div>
              </div>
            </div>
            <div class="weapon-dock-row">
              ${weaponsList.map((w, idx) => `
                <button class="weapon-slot-btn" data-wid="${w.id}" title="${w.desc}">[${idx + 1}] ${w.name}</button>
              `).join('')}
            </div>
            <div class="hero-skills-row">
              <button class="hero-skill-btn" data-act="attack">⚔ Attack [L-Click]</button>
              <button class="hero-skill-btn" data-act="mount">🐎 [T] Dismount</button>
              <button class="hero-skill-btn" data-act="jump">[Space] Leap</button>
              <button class="hero-skill-btn" data-act="charge">[E] Call My Army</button>
              <button class="hero-skill-btn" data-act="rally">[R] Heal</button>
              <button class="hero-skill-btn" data-act="barrage">[Q] Artillery</button>
              ${hero.isBonaparte ? `
                <button class="hero-special-btn" data-act="grapeshot" title="5-round armor-piercing bronze cannon fan">🔥 [Z] Grapeshot</button>
                <button class="hero-special-btn" data-act="tempest" title="Lightning horseback lunge & cleave">⚡ [X] Eagle Dash</button>
                <button class="hero-special-btn" data-act="sun" title="Solar shockwave + heal + 7.5s Imperial Aura">☀ [C] Sun of Austerlitz</button>
              ` : ''}
            </div>
          `;

          heroHud.onclick = (ev) => {
            const wBtn = ev.target.closest('.weapon-slot-btn');
            if (wBtn) {
              this._selectHeroWeapon(wBtn.dataset.wid);
              return;
            }
            const btn = ev.target.closest('.hero-skill-btn, .hero-special-btn');
            if (!btn || btn.disabled) return;
            const t = this._getActiveCommandTeam();
            const h = this.engine.getHero(t);
            const enemies = this.engine.units.filter((u) => u.team !== t && u.state !== 'destroyed');
            let nearE = null;
            let bestD = Infinity;
            if (h) {
              enemies.forEach((en) => {
                const d = Math.hypot(en.x - h.x, en.y - h.y);
                if (d < bestD) { bestD = d; nearE = en; }
              });
            }
            const aimX = nearE ? nearE.x : (h ? h.x + Math.cos(h.facing) * 240 : this.lastMouseWorld.x);
            const aimY = nearE ? nearE.y : (h ? h.y + Math.sin(h.facing) * 240 : this.lastMouseWorld.y);
            const act = btn.dataset.act;
            if (act === 'attack') {
              const ang = (nearE && h) ? Math.atan2(nearE.y - h.y, nearE.x - h.x) : (h ? h.facing : 0);
              this._dispatchBattleCommand(t, { type: 'hero_attack', x: aimX, y: aimY, angle: ang });
            } else if (act === 'mount') {
              this._dispatchBattleCommand(t, { type: 'hero_mount' });
            } else if (act === 'jump') {
              this._dispatchBattleCommand(t, { type: 'hero_jump' });
            } else if (act === 'barrage') {
              this._dispatchBattleCommand(t, { type: 'hero_barrage', x: aimX, y: aimY });
            } else if (act === 'charge') {
              this._dispatchBattleCommand(t, { type: 'hero_charge' });
            } else if (act === 'rally') {
              this._dispatchBattleCommand(t, { type: 'hero_rally' });
            } else if (act === 'grapeshot') {
              this._dispatchBattleCommand(t, { type: 'hero_grapeshot', x: aimX, y: aimY });
            } else if (act === 'tempest') {
              const ang = (nearE && h) ? Math.atan2(nearE.y - h.y, nearE.x - h.x) : (h ? h.facing : 0);
              this._dispatchBattleCommand(t, { type: 'hero_tempest', angle: ang });
            } else if (act === 'sun') {
              this._dispatchBattleCommand(t, { type: 'hero_sun' });
            }
            this._renderBattleHUD();
          };
        }

        const hpFill = document.getElementById('hero-hp-fill');
        const hpNum = document.getElementById('hero-hp-num');
        const stamFill = document.getElementById('hero-stam-fill');
        const mountBadge = document.getElementById('hero-mount-badge');
        const stanceBadge = document.getElementById('hero-stance-badge');
        if (hpFill) hpFill.style.width = `${hHp}%`;
        if (hpNum) hpNum.textContent = `${Math.max(0, Math.round(hero.hp))}/${Math.round(hero.maxHp)}`;
        if (stamFill) stamFill.style.width = `${hStam}%`;
        if (mountBadge) mountBadge.textContent = hero.mounted !== false ? 'Mounted' : 'On Foot';
        if (stanceBadge) {
          const badges = [];
          if (hero.imperialBuffTimer > 0) badges.push(`<span class="status-badge-aura">☀ IMPERIAL AURA (${Math.ceil(hero.imperialBuffTimer)}s)</span>`);
          if (hero.counterBonusTimer > 0) badges.push('<span class="status-badge-riposte">⚡ 2.4x RIPOSTE</span>');
          if (hero.parrying) badges.push('<span class="status-badge-parry">🛡 PARRYING</span>');
          stanceBadge.innerHTML = badges.join(' ');
        }

        const activeWepId = hero.weaponId || this.heroWeapon || 'saber';
        this.heroWeapon = activeWepId;
        heroHud.querySelectorAll('.weapon-slot-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.wid === activeWepId);
        });

        const wDef = weaponsList.find((x) => x.id === activeWepId) || { kind: 'melee', name: 'Saber' };
        const atkCd = wDef.kind === 'melee' ? sk.slash : sk.pistol;
        const mapBtns = {
          attack: [wDef.kind === 'melee' ? `⚔ Strike (${wDef.name.split(' ')[0]})` : `🎯 Fire (${wDef.name.split(' ')[0]})`, atkCd, false],
          mount: [hero.mounted !== false ? '🐎 [T] Dismount' : '🐎 [T] Mount Horse', 0, false],
          jump: ['[Space] Leap', 0, false],
          charge: ['[E] Call My Army', sk.charge, !hasAllies],
          rally: ['[R] Heal', sk.rally, false],
          barrage: ['[Q] Artillery', sk.barrage, !!e.isPureDuel],
          grapeshot: ['🔥 [Z] Grapeshot', sk.grapeshot, !hero.isBonaparte],
          tempest: ['⚡ [X] Eagle Dash', sk.tempest, !hero.isBonaparte],
          sun: ['☀ [C] Sun of Austerlitz', sk.sun, !hero.isBonaparte]
        };
        Object.entries(mapBtns).forEach(([k, [lbl, cd, forceDisabled]]) => {
          const b = heroHud.querySelector(`[data-act="${k}"]`);
          if (!b) return;
          const rem = Math.ceil(cd || 0);
          b.disabled = hero.heroWoundedTimer > 0 || rem > 0 || !!forceDisabled;
          b.textContent = rem > 0 ? `${lbl} (${rem}s)` : lbl;
        });
      }
    },

    _showOutcomeModal(summary) {
      this.stopBattleLoop();
      const modal = document.getElementById('modal-outcome');
      const isCampaign = this.engine.mode === 'campaign';
      const isQuickDuel = !!this.lastConfig?.quickDuel;
      const viewTeam = this.renderer ? this.renderer.viewTeam : 0;
      const isWinner = summary.winnerTeam === viewTeam;

      let narrative = summary.reason;
      if (isCampaign) {
        const chap = NG.campaign.getCurrentChapter();
        narrative = summary.winnerTeam === 0 ? chap.victoryText : chap.defeatText;
        NG.campaign.resolveBattleOutcome(summary);
      }

      document.getElementById('outcome-badge').textContent = isWinner ? 'DUEL VICTORY' : 'DEFEATED IN COMBAT';
      document.getElementById('outcome-title').textContent = this.engine.map.name;
      document.getElementById('outcome-narrative').textContent = narrative;
      document.getElementById('outcome-stats').innerHTML = `
        <div class="outcome-stat"><span>Result</span><strong>${isWinner ? 'Victory' : 'Defeat'}</strong></div>
        <div class="outcome-stat"><span>Enemy Forces Fallen</span><strong>${summary.playerKills}</strong></div>
        <div class="outcome-stat"><span>Your Hero Kills</span><strong>${summary.heroKills || 0}</strong></div>
        <div class="outcome-stat"><span>Duration</span><strong>${summary.duration}s</strong></div>
      `;

      const act = document.getElementById('outcome-actions');
      if (isCampaign) {
        const isMC = NG.campaign.state?.storyMode === 'montecristo';
        act.innerHTML = `<button id="btn-outcome-continue" class="btn btn-gold btn-lg">${isMC ? 'Continue Monte Cristo’s Story ▶' : 'Continue Napoleon’s Story ▶'}</button>`;
        document.getElementById('btn-outcome-continue').onclick = () => {
          modal.classList.add('hidden');
          this.renderCampaignHub();
          this.showScreen('campaign');
        };
      } else if (isQuickDuel) {
        act.innerHTML = `
          <button id="btn-outcome-rematch" class="btn btn-gold">⚔ Rematch Napoleon 1-on-1</button>
          <button id="btn-outcome-title" class="btn btn-outline">Main Hall</button>
        `;
        document.getElementById('btn-outcome-rematch').onclick = () => {
          modal.classList.add('hidden');
          this.launchDuelVsNapoleon();
        };
        document.getElementById('btn-outcome-title').onclick = () => {
          modal.classList.add('hidden');
          this.showScreen('title');
        };
      } else {
        act.innerHTML = `
          <button id="btn-outcome-lobby" class="btn btn-gold">Return to Duel Lobby</button>
          <button id="btn-outcome-title" class="btn btn-outline">Main Hall</button>
        `;
        document.getElementById('btn-outcome-lobby').onclick = () => {
          modal.classList.add('hidden');
          this.showScreen('lobby');
        };
        document.getElementById('btn-outcome-title').onclick = () => {
          modal.classList.add('hidden');
          NG.multiplayer.disconnect();
          this.showScreen('title');
        };
      }

      modal.classList.remove('hidden');
    },

    openCodex() {
      NG.sound.playClick();
      const unlocked = NG.campaign.state?.unlockedCodex || {};
      document.getElementById('codex-grid').innerHTML = NG.CODEX_ENTRIES.map((c) => {
        const isOpen = c.unlockedByDefault || unlocked[c.id];
        return `
          <div class="codex-entry ${isOpen ? '' : 'locked'}">
            <small>${c.category} • ${c.era}</small>
            <h4>${isOpen ? c.title : 'Locked Historical Archive'}</h4>
            <p>${isOpen ? c.body : 'Progress further in Napoleon’s Campaign to unlock this historical chronicle.'}</p>
          </div>
        `;
      }).join('');
      document.getElementById('modal-codex').classList.remove('hidden');
    }
  };

  window.addEventListener('DOMContentLoaded', () => {
    NG.app = App;
    App.init();
  });
})(window);
