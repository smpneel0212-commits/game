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
    heroWeapon: 'saber', // 'saber' | 'pistol'
    rightAimHeld: false,
    tpsDragLook: false,
    lastMouseWorld: { x: 800, y: 550 },
    trackpadOrderMode: false,
    keysPressed: {},
    isPanning: false,
    panStart: null,

    // Lobby / Multiplayer Draft State
    lobby: {
      mode: 'hotseat', // 'hotseat' | 'broadcast' | 'peerjs' | 'manual_rtc' | 'skirmish'
      mapId: 'waterloo_1815',
      budget: 2800,
      weather: 'map_default',
      p1Faction: 'france',
      p2Faction: 'britain',
      p1Roster: [],
      p2Roster: [],
      p1Ready: false,
      p2Ready: false,
      statusText: 'Choose a mode and commission your regiments.'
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
        NG.campaign.createNewCampaign();
        this.renderCampaignHub();
        this.showScreen('campaign');
      };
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
      document.getElementById('lobby-budget-select').onchange = (e) => {
        this.lobby.budget = Number(e.target.value);
        this.lobby.p1Roster = [];
        this.lobby.p2Roster = [];
        this._populateAutoDraft(1);
        this._populateAutoDraft(2);
        this._renderLobbyDraft();
        this._syncLobbyConfig();
      };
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
        if (confirm('Withdraw from the battlefield?')) {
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
      document.querySelectorAll('.speed-btn').forEach((btn) => {
        btn.onclick = () => {
          if (!this.engine) return;
          this.engine.speedMult = Number(btn.dataset.speed);
          document.querySelectorAll('.speed-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
        };
      });
      document.getElementById('btn-fit-map').onclick = () => {
        if (!this.renderer) return;
        this.renderer.cameraMode = this.renderer.tacticalTarget ? 'tactical' : 'free';
        this.renderer.fitMap();
        this._syncCameraModeBtn();
      };
      document.getElementById('btn-camera-mode').onclick = () => {
        if (!this.renderer) return;
        if (this.renderer.tacticalTarget) {
          this.renderer.cameraMode = this.renderer.cameraMode === 'tps' ? 'tactical' : 'tps';
        } else {
          this.renderer.cameraMode = this.renderer.cameraMode === 'hero' ? 'free' : 'hero';
        }
        if (this.renderer.cameraMode === 'tps' || this.renderer.cameraMode === 'hero') {
          this.renderer.centerOnHero(true);
        } else {
          if (document.pointerLockElement) document.exitPointerLock();
          this.renderer.fitMap();
        }
        this._syncCameraModeBtn();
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
      });
      document.getElementById('btn-toggle-order-mode').onclick = () => {
        this.trackpadOrderMode = !this.trackpadOrderMode;
        document.getElementById('btn-toggle-order-mode').textContent =
          `Trackpad Order Mode: ${this.trackpadOrderMode ? 'ON (Left-Click Orders)' : 'OFF'}`;
      };
      document.getElementById('btn-hotseat-commit').onclick = () => this._handleHotseatCommit();
      document.getElementById('btn-curtain-ready').onclick = () => {
        document.getElementById('hotseat-curtain').classList.add('hidden');
        if (this.renderer) {
          this.renderer.selectedIds = [];
          this._renderSelectionPanel();
        }
      };

      // Keyboard Camera Panning & Formation Shortcuts
      window.addEventListener('keydown', (e) => {
        this.keysPressed[e.key.toLowerCase()] = true;
        if (this.currentScreen !== 'battle' || !this.engine || !this.renderer) return;
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

        const formMap = { '1': 'line', '2': 'column', '3': 'square', '4': 'skirmish' };
        if (this.renderer.cameraMode !== 'tps' && formMap[e.key] && this.renderer.selectedIds.length) {
          const team = this._getActiveCommandTeam();
          const sel = this.engine.units.filter((u) => this.renderer.selectedIds.includes(u.id));
          let chosen = formMap[e.key];
          if (chosen === 'column' && sel[0]?.category === 'cavalry') chosen = 'wedge';
          if (chosen === 'line' && sel[0]?.category === 'artillery') chosen = 'unlimbered';
          if (chosen === 'column' && sel[0]?.category === 'artillery') chosen = 'limbered';
          this._dispatchBattleCommand(team, { type: 'formation', unitIds: this.renderer.selectedIds, formation: chosen });
          NG.sound.playFormationChange();
          this._renderSelectionPanel();
        } else if (e.key === '1' && this.renderer.cameraMode === 'tps') {
          this.heroWeapon = 'saber';
          const h = this.engine.getHero(this._getActiveCommandTeam());
          if (h) h.weaponMode = 'saber';
          this._updateCrosshairVisibility();
          this._renderBattleHUD();
        } else if (e.key === '2' && this.renderer.cameraMode === 'tps') {
          this.heroWeapon = 'pistol';
          const h = this.engine.getHero(this._getActiveCommandTeam());
          if (h) h.weaponMode = 'pistol';
          this._updateCrosshairVisibility();
          this._renderBattleHUD();
        } else if (e.key.toLowerCase() === 'm') {
          document.getElementById('btn-mouse-lock').click();
        } else if (e.key.toLowerCase() === 'h' && this.renderer.selectedIds.length) {
          this._dispatchBattleCommand(this._getActiveCommandTeam(), { type: 'halt', unitIds: this.renderer.selectedIds });
        } else if (e.key.toLowerCase() === 'p') {
          document.getElementById('btn-battle-pause').click();
        } else if (e.key === 'Tab') {
          e.preventDefault();
          document.getElementById('btn-camera-mode').click();
        } else if (e.key === ' ') {
          e.preventDefault();
          const team = this._getActiveCommandTeam();
          if (this.renderer.cameraMode === 'tps') {
            this._dispatchBattleCommand(team, { type: 'hero_jump' });
          } else {
            const hero = this.engine.getHero(team);
            const ang = hero ? Math.atan2(this.lastMouseWorld.y - hero.y, this.lastMouseWorld.x - hero.x) : 0;
            this._dispatchBattleCommand(team, { type: 'hero_slash', angle: ang });
          }
        } else if (e.key.toLowerCase() === 'g') {
          const team = this._getActiveCommandTeam();
          const aim = this._getTpsOrWorldAim();
          this._dispatchBattleCommand(team, { type: 'hero_pistol', x: aim.x, y: aim.y });
        } else if (e.key.toLowerCase() === 'q') {
          const team = this._getActiveCommandTeam();
          const aim = this._getTpsOrWorldAim();
          this._dispatchBattleCommand(team, { type: 'hero_barrage', x: aim.x, y: aim.y });
        } else if (e.key.toLowerCase() === 'e') {
          this._dispatchBattleCommand(this._getActiveCommandTeam(), { type: 'hero_charge' });
        } else if (e.key.toLowerCase() === 'r') {
          this._dispatchBattleCommand(this._getActiveCommandTeam(), { type: 'hero_rally' });
        } else if (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'c') {
          this._dispatchBattleCommand(this._getActiveCommandTeam(), { type: 'hero_square' });
        }
      });
      window.addEventListener('keyup', (e) => {
        this.keysPressed[e.key.toLowerCase()] = false;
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

      // Timeline Strip
      document.getElementById('campaign-timeline').innerHTML = NG.CAMPAIGN_CHAPTERS.map((c, idx) => {
        const done = st.completedChapters[c.id];
        const cls = idx === st.currentChapterIndex && st.chapterPhase !== 'complete'
          ? 'current'
          : done ? 'done' : '';
        return `<div class="timeline-pill ${cls}">${c.code}. ${c.title} (${c.year})</div>`;
      }).join('');

      // Theater SVG Nodes & Routes
      const routesG = document.getElementById('theater-routes');
      const nodesG = document.getElementById('theater-nodes');
      let routeSvg = '';
      let nodesSvg = '';
      NG.CAMPAIGN_CHAPTERS.forEach((c, idx) => {
        if (idx > 0) {
          const prev = NG.CAMPAIGN_CHAPTERS[idx - 1];
          const activeLine = idx <= st.currentChapterIndex;
          routeSvg += `<line x1="${prev.mapCoords.x}" y1="${prev.mapCoords.y}" x2="${c.mapCoords.x}" y2="${c.mapCoords.y}" stroke="${activeLine ? '#d4af37' : '#3d516b'}" stroke-width="${activeLine ? 2.5 : 1.5}" stroke-dasharray="${activeLine ? '' : '5,5'}" />`;
        }
        const isCurrent = idx === st.currentChapterIndex && st.chapterPhase !== 'complete';
        const isDone = !!st.completedChapters[c.id];
        const fill = isCurrent ? '#ffd85e' : isDone ? '#4fc17a' : '#4a607a';
        nodesSvg += `
          <g>
            ${isCurrent ? `<circle cx="${c.mapCoords.x}" cy="${c.mapCoords.y}" r="18" fill="rgba(255,216,94,0.22)" stroke="#ffd85e" stroke-width="1.5"/>` : ''}
            <circle cx="${c.mapCoords.x}" cy="${c.mapCoords.y}" r="${isCurrent ? 9 : 6.5}" fill="${fill}" stroke="#0d1522" stroke-width="2"/>
            <text x="${c.mapCoords.x}" y="${c.mapCoords.y - 12}" text-anchor="middle" fill="${isCurrent ? '#ffd85e' : '#b7c7db'}" font-size="${isCurrent ? 13 : 11}" font-family="Cinzel, serif" font-weight="${isCurrent ? '700' : '500'}">${c.code}. ${c.title}</text>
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
      this._renderCampaignArmyTab();
      this._renderCampaignMarshalsTab();
      this._renderCampaignReformsTab();
    },

    _renderCampaignHeroTab() {
      const st = NG.campaign.state;
      const h = st.hero;
      const chap = NG.campaign.getCurrentChapter();
      const pane = document.getElementById('tab-hero');
      if (!h || !pane) return;

      const statDefs = [
        { key: 'martial', name: 'Sword & Valor', desc: 'Raises Napoleon’s Battle HP and Imperial Saber slash damage.' },
        { key: 'tactics', name: 'Ballistic Genius', desc: 'Boosts Flintlock Pistol, Aim the Battery damage & accuracy.' },
        { key: 'charisma', name: 'Imperial Presence', desc: 'Widens Command Aura, boosts Morale & cuts Recruitment cost.' },
        { key: 'willpower', name: 'Iron Will', desc: 'Boosts Gallop stamina recovery, HP & Rally healing.' }
      ];

      const xpPct = Math.min(100, Math.round((h.xp / Math.max(1, h.nextXp)) * 100));
      const talked = !!h.tentTalkedChapters[chap.id];
      const companion = chap.tentCompanion;

      pane.innerHTML = `
        <div class="hero-sheet-layout">
          <div>
            <div class="data-card highlighted" style="margin-bottom:14px;">
              <div class="data-card-head">
                <strong>${st.commanderName}</strong>
                <span class="badge-gold">LEVEL ${h.level}</span>
              </div>
              <div class="muted-sub">${chap.napoleonRank || 'Commander'} • ${chap.mounted ? 'Mounted on Marengo' : 'On Foot'}</div>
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
              <div class="tent-dialogue-box">
                <span class="badge-gold">PERSONAL COMMAND TENT • ${chap.year}</span>
                <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:10px 0 8px;">${companion.name}</h3>
                <p style="font-family:var(--font-serif);font-size:19px;line-height:1.5;color:var(--ivory);margin-bottom:16px;">${companion.prompt}</p>
                ${talked
                  ? `<div class="briefing-box"><strong style="color:var(--success);">✓ Conversation Completed This Chapter</strong><p class="muted-sub" style="margin-top:4px;">Your personal choices have shaped Napoleon’s stats and bonds for the battle ahead.</p></div>`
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

      if (st.chapterPhase === 'complete') {
        const wonWaterloo = st.endingReached === 'imperial_ascendant';
        const victories = Object.values(st.completedChapters).filter((x) => x.outcome === 'victory').length;
        pane.innerHTML = `
          <div class="story-card">
            <span class="badge-gold">${wonWaterloo ? 'ALTERNATE HISTORY LEGACY' : 'ST. HELENA MEMOIRS • 1821'}</span>
            <h2 style="font-family:var(--font-display);margin:10px 0;color:var(--gold-bright);">
              ${wonWaterloo ? 'The Eagle Triumphant Over Europe' : 'The Rock of St. Helena & Immortal Legacy'}
            </h2>
            <p class="story-prose">
              ${wonWaterloo
                ? 'Against all odds, the Old Guard crested Mont-Saint-Jean and broke Europe’s Seventh Coalition. Your Code Napoléon stands unshaken from Paris to Warsaw, and history bends beneath the Emperor’s baton.'
                : 'Beneath the Atlantic winds of Longwood House on St. Helena, you dictate the story of your sixty battles and the Civil Code. On May 5, 1821, your final whispered words echo: "France, the army, head of the army, Joséphine."'}
            </p>
            <div class="outcome-stats-grid">
              <div class="outcome-stat"><span>Chapters Won</span><strong>${victories} / 10</strong></div>
              <div class="outcome-stat"><span>Final Authority</span><strong>${st.authority}%</strong></div>
              <div class="outcome-stat"><span>Reforms Enacted</span><strong>${Object.keys(st.unlockedReforms).length}</strong></div>
              <div class="outcome-stat"><span>Treasury</span><strong>${st.gold} F</strong></div>
            </div>
            <div class="btn-row">
              <button id="btn-replay-new-life" class="btn btn-gold">Begin Another Life Path</button>
              <button id="btn-ending-skirmish" class="btn btn-outline">Fight Multiplayer Arena</button>
            </div>
          </div>
        `;
        document.getElementById('btn-replay-new-life').onclick = () => {
          NG.campaign.createNewCampaign();
          this.renderCampaignHub();
        };
        document.getElementById('btn-ending-skirmish').onclick = () => {
          this.setLobbyMode('hotseat');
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
        // War Council / Pre-Battle Briefing
        const map = NG.BATTLE_MAPS[chap.mapId];
        const rival = NG.RIVAL_GENERALS[chap.rivalGeneral];
        const enemyFac = NG.FACTIONS[chap.enemyFaction];
        const pRoster = NG.campaign.buildPlayerBattleFleet();

        pane.innerHTML = `
          <div class="story-card">
            <span class="badge-gold">IMPERIAL WAR COUNCIL • READY FOR BATTLE</span>
            <h2 style="font-family:var(--font-display);font-size:24px;margin:10px 0;color:var(--ivory);">${map.name}</h2>
            <p class="muted-sub">Opposing Commander: <strong>${rival ? rival.name : 'Coalition Command'}</strong> (${enemyFac.name}) • Weather: <strong>${map.weather.toUpperCase()}</strong></p>

            <div class="briefing-box">
              <strong style="color:var(--gold-bright);display:block;margin-bottom:6px;">Tactical Objectives &amp; Intelligence</strong>
              <p style="font-size:14px;line-height:1.5;">${chap.battleBriefing}</p>
            </div>

            <div class="briefing-grid">
              <div class="mini-list-card">
                <h4>Your Deployed Grande Armée (${pRoster.length} Formations)</h4>
                <ul>
                  ${pRoster.map((u) => `<li>• ${u.name} ${u.marshalId ? '★' : ''}</li>`).join('')}
                </ul>
              </div>
              <div class="mini-list-card">
                <h4>Enemy Sighted Forces (${chap.enemyRoster.length} Formations)</h4>
                <ul>
                  ${chap.enemyRoster.map((u) => `<li>• ${u.name}</li>`).join('')}
                </ul>
              </div>
            </div>

            <p class="muted-sub" style="margin-bottom:12px;">Tip: Visit the <strong>Grande Armée Camp</strong> and <strong>Reforms</strong> tabs above to reinforce veterans or enact Code Napoléon decrees before launching!</p>
            <div class="btn-row">
              <button id="btn-launch-chapter-battle" class="btn btn-gold btn-lg">⚔ Sound the Advance — Launch Battle!</button>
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
      mapSel.value = this.lobby.mapId;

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
      while (spent < budget * 0.85 && roster.length < 7 && guard < 25) {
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

      document.getElementById('draft-p1-title').textContent = mode === 'hotseat' ? '2. Player 1 Army' : '2. Draft Your Army';
      document.getElementById('draft-p2-title').textContent =
        mode === 'hotseat' ? '3. Player 2 Army' : mode === 'skirmish' ? '3. AI Opponent Army' : '3. Remote Opponent & Dispatches';

      this._renderConnectionBox();
      this._renderLobbyDraft();
    },

    _renderConnectionBox() {
      const box = document.getElementById('lobby-connection-box');
      const m = this.lobby.mode;

      if (m === 'hotseat') {
        box.innerHTML = `<strong>Commanders' Table (2-Player Hotseat)</strong><p class="muted-sub" style="margin-top:4px;">Draft both armies below! In battle, each commander plans covert moves behind a privacy curtain, then both armies clash simultaneously for 12 seconds per turn.</p>`;
      } else if (m === 'skirmish') {
        box.innerHTML = `<strong>Custom Battle vs AI General</strong><p class="muted-sub" style="margin-top:4px;">Configure both armies, pick any historical battlefield and weather, and fight the Coalition AI in real time.</p>`;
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
      this._renderSingleDraft(1);
      if (this.lobby.mode === 'hotseat' || this.lobby.mode === 'skirmish') {
        this._renderSingleDraft(2);
      }
      const launchBtn = document.getElementById('btn-launch-multiplayer');
      const isNet = ['broadcast', 'peerjs', 'manual_rtc'].includes(this.lobby.mode);
      if (isNet) {
        if (!NG.multiplayer.connected) {
          launchBtn.disabled = true;
          launchBtn.textContent = 'Waiting for Opponent Connection...';
        } else if (NG.multiplayer.role === 'guest') {
          launchBtn.disabled = false;
          launchBtn.textContent = this.lobby.p2Ready ? '✓ Ready! Waiting for Host Launch' : 'Mark Army Ready!';
        } else {
          launchBtn.disabled = !this.lobby.p2Ready;
          launchBtn.textContent = this.lobby.p2Ready ? '⚔ Launch Online PvP Battle!' : 'Waiting for Guest to Ready Up...';
        }
      } else {
        launchBtn.disabled = false;
        launchBtn.textContent = '⚔ Launch Battle!';
      }
    },

    _renderSingleDraft(playerNum) {
      const fac = playerNum === 1 ? this.lobby.p1Faction : this.lobby.p2Faction;
      const roster = playerNum === 1 ? this.lobby.p1Roster : this.lobby.p2Roster;
      const catalog = this._getFactionUnitCatalog(fac);
      const spent = roster.reduce((s, r) => s + (NG.UNIT_TYPES[r.type]?.cost || 0), 0);

      document.getElementById(`draft-p${playerNum}-budget`).textContent = `${spent} / ${this.lobby.budget} F`;
      const shopEl = document.getElementById(`lobby-p${playerNum}-shop`);
      shopEl.innerHTML = catalog.map((u) => `
        <div class="draft-item">
          <div>
            <strong>${u.name}</strong>
            <span class="muted-sub"> (${u.cost} F • ${u.category})</span>
          </div>
          <button class="btn btn-outline btn-sm btn-draft-add" data-p="${playerNum}" data-type="${u.id}" ${spent + u.cost > this.lobby.budget || roster.length >= 10 ? 'disabled' : ''}>+ Add</button>
        </div>
      `).join('');

      const rosEl = document.getElementById(`lobby-p${playerNum}-roster`);
      rosEl.innerHTML = roster.map((r, idx) => `
        <div class="draft-item">
          <span>${idx + 1}. ${r.name}</span>
          <button class="btn btn-ghost btn-sm btn-draft-rem" data-p="${playerNum}" data-idx="${idx}">✕</button>
        </div>
      `).join('');

      shopEl.querySelectorAll('.btn-draft-add').forEach((b) => {
        b.onclick = () => {
          NG.sound.playClick();
          const p = Number(b.dataset.p);
          const def = NG.UNIT_TYPES[b.dataset.type];
          if (p === 1) this.lobby.p1Roster.push({ type: def.id, name: def.name });
          else this.lobby.p2Roster.push({ type: def.id, name: def.name });
          this._renderLobbyDraft();
          this._syncLobbyConfig();
        };
      });

      rosEl.querySelectorAll('.btn-draft-rem').forEach((b) => {
        b.onclick = () => {
          const p = Number(b.dataset.p);
          const idx = Number(b.dataset.idx);
          if (p === 1) this.lobby.p1Roster.splice(idx, 1);
          else this.lobby.p2Roster.splice(idx, 1);
          this._renderLobbyDraft();
          this._syncLobbyConfig();
        };
      });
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
              this.lobby.budget = msg.budget;
              this.lobby.weather = msg.weather;
              this.lobby.p1Faction = msg.hostFaction;
              this.lobby.p1Roster = msg.hostRoster;
              document.getElementById('lobby-map-select').value = msg.mapId;
              document.getElementById('lobby-budget-select').value = String(msg.budget);
              document.getElementById('lobby-weather-select').value = msg.weather;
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
          budget: this.lobby.budget,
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
      const isNet = ['broadcast', 'peerjs', 'manual_rtc'].includes(this.lobby.mode);
      if (isNet) {
        if (NG.multiplayer.role === 'guest') {
          this.lobby.p2Ready = !this.lobby.p2Ready;
          this._syncLobbyConfig();
          this._renderLobbyDraft();
          return;
        }
        // Host starts online PvP battle
        const config = {
          mode: 'p2p_host',
          mapId: this.lobby.mapId,
          weather: this.lobby.weather === 'map_default' ? null : this.lobby.weather,
          playerFaction: this.lobby.p1Faction,
          enemyFaction: this.lobby.p2Faction,
          playerRoster: [
            { type: 'commander_napoleon', name: 'Host General', marshalId: 'napoleon' },
            ...this.lobby.p1Roster
          ],
          enemyRoster: [
            { type: 'commander_coalition', name: 'Opponent General', marshalId: 'napoleon' },
            ...this.lobby.p2Roster
          ]
        };
        NG.multiplayer.send({ type: 'start_battle', config });
        this.launchBattleEngine(config, 0);
        return;
      }

      // Hotseat or Solo Skirmish
      const config = {
        mode: this.lobby.mode === 'hotseat' ? 'hotseat' : 'skirmish',
        mapId: this.lobby.mapId,
        weather: this.lobby.weather === 'map_default' ? null : this.lobby.weather,
        playerFaction: this.lobby.p1Faction,
        enemyFaction: this.lobby.p2Faction,
        playerRoster: [
          { type: 'commander_napoleon', name: 'Player 1 Headquarters', marshalId: 'napoleon' },
          ...this.lobby.p1Roster
        ],
        enemyRoster: [
          { type: 'commander_coalition', name: this.lobby.mode === 'hotseat' ? 'Player 2 Headquarters' : 'Coalition Staff', marshalId: 'ney' },
          ...this.lobby.p2Roster
        ]
      };
      this.launchBattleEngine(config, 0);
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

      this.heroWeapon = 'saber';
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
      document.getElementById('battle-title').textContent = this.engine.map.name;
      document.getElementById('battle-weather-badge').textContent = this.engine.weather.toUpperCase();
      document.getElementById('hud-p1-name').textContent = NG.FACTIONS[this.engine.playerFaction]?.shortName.toUpperCase() || 'TEAM 1';
      document.getElementById('hud-p2-name').textContent = NG.FACTIONS[this.engine.enemyFaction]?.shortName.toUpperCase() || 'TEAM 2';

      const isHotseat = this.engine.hotseat.active;
      document.getElementById('realtime-controls').classList.toggle('hidden', isHotseat || this.engine.mode === 'p2p_client');
      document.getElementById('hotseat-controls').classList.toggle('hidden', !isHotseat);
      document.getElementById('battle-mode-label').textContent = isHotseat ? 'WEGO HOTSEAT' : this.engine.mode.startsWith('p2p') ? 'ONLINE PVP' : 'REAL-TIME';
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
      this._renderSelectionPanel();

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

    _syncCameraModeBtn() {
      const btn = document.getElementById('btn-camera-mode');
      if (!btn || !this.renderer) return;
      if (this.renderer.tacticalTarget) {
        btn.textContent = this.renderer.cameraMode === 'tps' ? 'Cam: 3D Horseback [Tab]' : 'Cam: 3D Tactical [Tab]';
      } else {
        btn.textContent = this.renderer.cameraMode === 'hero' ? 'Cam: Follow Napoleon [Tab]' : 'Cam: Tactical Map [Tab]';
      }
      this._updateCrosshairVisibility();
    },

    _updateCrosshairVisibility() {
      const ch = document.getElementById('tps-crosshair');
      if (!ch || !this.renderer) return;
      const show = this.renderer.cameraMode === 'tps' && (this.rightAimHeld || this.heroWeapon === 'pistol' || document.pointerLockElement === document.getElementById('battle-canvas'));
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

      if (this.renderer.cameraMode === 'tps' && this.renderer.tacticalTarget) {
        // Arrow keys smoothly orbit the GTA Over-the-Shoulder camera!
        if (this.keysPressed['arrowleft']) this.renderer.camYaw -= 2.2 * dt;
        if (this.keysPressed['arrowright']) this.renderer.camYaw += 2.2 * dt;
        if (this.keysPressed['arrowup']) this.renderer.camPitch = Math.max(-0.22, this.renderer.camPitch - 1.3 * dt);
        if (this.keysPressed['arrowdown']) this.renderer.camPitch = Math.min(0.68, this.renderer.camPitch + 1.3 * dt);

        // WASD rides Marengo relative to Camera Yaw!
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
            aiming: this.rightAimHeld || this.heroWeapon === 'pistol',
            aimFacing: yaw
          });
          this.wasHeroMoving = moving;
        }
        return;
      }

      if (this.renderer.cameraMode === 'tactical' && this.renderer.tacticalTarget) {
        const panSpd = 380;
        if (this.keysPressed['w'] || this.keysPressed['arrowup']) this.renderer.tacticalTarget.z -= panSpd * dt;
        if (this.keysPressed['s'] || this.keysPressed['arrowdown']) this.renderer.tacticalTarget.z += panSpd * dt;
        if (this.keysPressed['a'] || this.keysPressed['arrowleft']) this.renderer.tacticalTarget.x -= panSpd * dt;
        if (this.keysPressed['d'] || this.keysPressed['arrowright']) this.renderer.tacticalTarget.x += panSpd * dt;
        return;
      }

      // 2D Fallback mode
      const panSpd = 520 / (this.renderer.camera.zoom || 1);
      if (this.renderer.cameraMode === 'hero') {
        let dx = 0;
        let dy = 0;
        if (this.keysPressed['w'] || this.keysPressed['arrowup']) dy -= 1;
        if (this.keysPressed['s'] || this.keysPressed['arrowdown']) dy += 1;
        if (this.keysPressed['a'] || this.keysPressed['arrowleft']) dx -= 1;
        if (this.keysPressed['d'] || this.keysPressed['arrowright']) dx += 1;
        const moving = dx !== 0 || dy !== 0;
        if (moving || this.wasHeroMoving) {
          this._dispatchBattleCommand(activeTeam, {
            type: 'hero_move',
            dx,
            dy,
            sprint: !!this.keysPressed['shift']
          });
          this.wasHeroMoving = moving;
        }
      } else {
        if (this.keysPressed['w'] || this.keysPressed['arrowup']) this.renderer.camera.y -= panSpd * dt;
        if (this.keysPressed['s'] || this.keysPressed['arrowdown']) this.renderer.camera.y += panSpd * dt;
        if (this.keysPressed['a'] || this.keysPressed['arrowleft']) this.renderer.camera.x -= panSpd * dt;
        if (this.keysPressed['d'] || this.keysPressed['arrowright']) this.renderer.camera.x += panSpd * dt;
      }
    },

    _bindCanvasInput(canvas) {
      canvas.oncontextmenu = (e) => e.preventDefault();

      canvas.onmousedown = (e) => {
        if (!this.renderer || !this.engine) return;
        const activeTeam = this._getActiveCommandTeam();

        // GTA 3D Horseback Over-the-Shoulder Controls
        if (this.renderer.cameraMode === 'tps' && this.renderer.tacticalTarget) {
          if (e.button === 2) {
            this.rightAimHeld = true;
            this.renderer.aiming = true;
            this._updateCrosshairVisibility();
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
            const aimPt = document.pointerLockElement === canvas
              ? this.renderer.getAimWorldPoint(0, 0)
              : (this.rightAimHeld || this.heroWeapon === 'pistol'
                ? this.renderer.getAimWorldPoint(0, 0)
                : this.renderer.screenToWorld(e.clientX, e.clientY));

            if (this.rightAimHeld || this.heroWeapon === 'pistol') {
              this._dispatchBattleCommand(activeTeam, { type: 'hero_pistol', x: aimPt.x, y: aimPt.y });
            } else {
              // Swing Cavalry Saber! Also allow short-drag to orbit camera smoothly if cursor isn't locked
              this.tpsDragLook = { x: e.clientX, y: e.clientY, moved: 0 };
              const slashAng = document.pointerLockElement === canvas
                ? this.renderer.camYaw
                : Math.atan2(aimPt.y - hero.y, aimPt.x - hero.x);
              this._dispatchBattleCommand(activeTeam, { type: 'hero_slash', angle: slashAng });
            }
            return;
          }
          return;
        }

        if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
          this.isPanning = true;
          this.panStart = {
            x: e.clientX,
            y: e.clientY,
            cx: this.renderer.tacticalTarget ? this.renderer.tacticalTarget.x : this.renderer.camera.x,
            cy: this.renderer.tacticalTarget ? this.renderer.tacticalTarget.z : this.renderer.camera.y
          };
          return;
        }

        const world = this.renderer.screenToWorld(e.clientX, e.clientY);

        if (e.button === 2 || (e.button === 0 && this.trackpadOrderMode && this.renderer.selectedIds.length > 0)) {
          const clickedEnemy = this.engine.units.find(
            (u) => u.team !== activeTeam && u.state !== 'destroyed' && Math.hypot(u.x - world.x, u.y - world.y) <= 34
          );
          if (clickedEnemy && this.renderer.selectedIds.length > 0) {
            this._dispatchBattleCommand(activeTeam, {
              type: 'attack',
              unitIds: this.renderer.selectedIds.slice(),
              targetId: clickedEnemy.id
            });
            NG.sound.playOrder();
            this.engine.addFloatingText(clickedEnemy.x, clickedEnemy.y - 28, 'TARGET LOCKED', '#ff6e6e');
            return;
          }
          if (this.trackpadOrderMode && e.button === 0) {
            const clickedFriendly = this.engine.units.find(
              (u) => u.team === activeTeam && u.state !== 'destroyed' && Math.hypot(u.x - world.x, u.y - world.y) <= 30
            );
            if (clickedFriendly) {
              this.renderer.selectedIds = [clickedFriendly.id];
              this._renderSelectionPanel();
              return;
            }
          }
          if (this.renderer.selectedIds.length > 0) {
            this._dispatchBattleCommand(activeTeam, {
              type: 'move',
              unitIds: this.renderer.selectedIds.slice(),
              x: world.x,
              y: world.y
            });
            NG.sound.playOrder();
          }
          return;
        }

        if (e.button === 0) {
          this.renderer.dragBox = { x1: e.clientX, y1: e.clientY, x2: e.clientX, y2: e.clientY };
        }
      };

      canvas.onmousemove = (e) => {
        if (!this.renderer) return;

        if (this.renderer.cameraMode === 'tps' && this.renderer.tacticalTarget) {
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
        if (this.isPanning && this.panStart) {
          if (this.renderer.tacticalTarget) {
            this.renderer.tacticalTarget.x = this.panStart.cx - (e.clientX - this.panStart.x) * 0.65;
            this.renderer.tacticalTarget.z = this.panStart.cy - (e.clientY - this.panStart.y) * 0.65;
          } else {
            const dx = (e.clientX - this.panStart.x) / this.renderer.camera.zoom;
            const dy = (e.clientY - this.panStart.y) / this.renderer.camera.zoom;
            this.renderer.camera.x = this.panStart.cx - dx;
            this.renderer.camera.y = this.panStart.cy - dy;
          }
          return;
        }
        if (this.renderer.dragBox) {
          this.renderer.dragBox.x2 = e.clientX;
          this.renderer.dragBox.y2 = e.clientY;
        }
      };

      canvas.onmouseup = (e) => {
        if (e.button === 2 && this.rightAimHeld) {
          this.rightAimHeld = false;
          if (this.renderer) this.renderer.aiming = false;
          this._updateCrosshairVisibility();
          return;
        }
        this.tpsDragLook = null;
        if (this.isPanning) {
          this.isPanning = false;
          this.panStart = null;
          return;
        }
        if (!this.renderer || !this.engine || !this.renderer.dragBox) return;

        const box = this.renderer.dragBox;
        this.renderer.dragBox = null;
        const activeTeam = this._getActiveCommandTeam();
        const dragDist = Math.hypot(box.x2 - box.x1, box.y2 - box.y1);

        if (dragDist < 8) {
          const world = this.renderer.screenToWorld(e.clientX, e.clientY);
          const clicked = this.engine.units.find(
            (u) => u.team === activeTeam && u.state !== 'destroyed' && Math.hypot(u.x - world.x, u.y - world.y) <= 34
          );
          if (clicked) {
            if (e.ctrlKey) {
              if (!this.renderer.selectedIds.includes(clicked.id)) this.renderer.selectedIds.push(clicked.id);
            } else {
              this.renderer.selectedIds = [clicked.id];
            }
          } else if (!this.trackpadOrderMode) {
            this.renderer.selectedIds = [];
          }
        } else {
          const p1 = this.renderer.screenToWorld(Math.min(box.x1, box.x2), Math.min(box.y1, box.y2));
          const p2 = this.renderer.screenToWorld(Math.max(box.x1, box.x2), Math.max(box.y1, box.y2));
          const minX = Math.min(p1.x, p2.x);
          const maxX = Math.max(p1.x, p2.x);
          const minY = Math.min(p1.y, p2.y);
          const maxY = Math.max(p1.y, p2.y);
          this.renderer.selectedIds = this.engine.units
            .filter((u) => u.team === activeTeam && u.state !== 'destroyed' && u.x >= minX && u.x <= maxX && u.y >= minY && u.y <= maxY)
            .map((u) => u.id);
        }
        this._renderSelectionPanel();
      };

      canvas.onwheel = (e) => {
        if (!this.renderer) return;
        e.preventDefault();
        if (this.renderer.tacticalTarget) {
          if (this.renderer.cameraMode === 'tactical') {
            this.renderer.tacticalTarget.dist = Math.max(180, Math.min(880, this.renderer.tacticalTarget.dist + e.deltaY * 0.4));
          } else {
            this.renderer.camDist = Math.max(24, Math.min(82, this.renderer.camDist + e.deltaY * 0.04));
          }
        } else {
          const factor = e.deltaY < 0 ? 1.1 : 0.91;
          this.renderer.camera.zoom = Math.max(0.42, Math.min(1.9, this.renderer.camera.zoom * factor));
        }
      };
    },

    _renderBattleHUD() {
      if (!this.engine || !this.renderer) return;
      const e = this.engine;

      // Top bars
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
          badge.textContent = `TURN ${e.hotseat.turnNumber} • PLAYER 1 PLANNING`;
          btn.disabled = false;
          btn.textContent = 'Lock P1 Orders ▶';
        } else if (e.hotseat.phase === 'planning_p2') {
          badge.textContent = `TURN ${e.hotseat.turnNumber} • PLAYER 2 PLANNING`;
          btn.disabled = false;
          btn.textContent = 'Execute Simultaneous Turn ▶';
        } else {
          badge.textContent = `EXECUTING (${Math.ceil(e.hotseat.execTimer)}s)`;
          btn.disabled = true;
          btn.textContent = 'Clashing...';
        }
      }

      // Live Dispatch Log
      document.getElementById('battle-log-list').innerHTML = e.eventsLog
        .slice(0, 8)
        .map((l) => `<li><span style="color:var(--gold)">[${l.time}]</span> ${l.text}</li>`)
        .join('');

      // Bottom Roster Strip for active viewing team (only rebuild DOM structure when roster/team changes; update bars in-place so clicks never drop!)
      const activeTeam = this._getActiveCommandTeam();
      const myUnits = e.units.filter((u) => u.team === activeTeam);
      const stripKey = `${activeTeam}|${myUnits.map((u) => u.id).join(',')}`;
      const stripEl = document.getElementById('battle-unit-strip');
      if (stripKey !== this.lastStripKey) {
        this.lastStripKey = stripKey;
        stripEl.innerHTML = myUnits.map((u) => `
          <div class="unit-card-mini" data-uid="${u.id}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:78px;">${u.name}</strong>
              <span style="color:var(--gold)">${u.marshalId ? '★' : ''}</span>
            </div>
            <div class="muted-sub unit-meta" style="font-size:10px;"></div>
            <div>
              <div class="progress-mini" style="margin-bottom:3px;"><div class="unit-hp-bar" style="width:100%;background:#4a90ff;"></div></div>
              <div class="progress-mini"><div class="unit-morale-bar" style="width:100%;background:#f0c64b;"></div></div>
            </div>
          </div>
        `).join('');

        stripEl.onclick = (ev) => {
          const card = ev.target.closest('.unit-card-mini');
          if (!card || !this.engine || !this.renderer) return;
          const id = card.dataset.uid;
          const u = this.engine.units.find((x) => x.id === id);
          if (!u || u.state === 'destroyed') return;
          this.renderer.selectedIds = [id];
          this.renderer.camera.x = u.x;
          this.renderer.camera.y = u.y;
          this._renderBattleHUD();
          this._renderSelectionPanel();
        };
      }

      myUnits.forEach((u) => {
        const card = stripEl.querySelector(`.unit-card-mini[data-uid="${u.id}"]`);
        if (!card) return;
        card.classList.toggle('selected', this.renderer.selectedIds.includes(u.id));
        card.classList.toggle('routing', u.state === 'routing');
        card.classList.toggle('destroyed', u.state === 'destroyed');
        const meta = card.querySelector('.unit-meta');
        if (meta) meta.textContent = `${u.manpower} men • ${NG.FORMATIONS[u.formation]?.short || u.formation}`;
        const hpBar = card.querySelector('.unit-hp-bar');
        if (hpBar) hpBar.style.width = `${Math.round((u.hp / u.maxHp) * 100)}%`;
        const morBar = card.querySelector('.unit-morale-bar');
        if (morBar) morBar.style.width = `${Math.round(u.morale)}%`;
      });

      // Marshal Powers Bar (rebuild only when active marshals change; update cooldown text in-place)
      const activeMarshals = [];
      myUnits.forEach((u) => {
        if (u.marshalId && NG.MARSHALS[u.marshalId] && !activeMarshals.some((x) => x.id === u.marshalId)) {
          activeMarshals.push(NG.MARSHALS[u.marshalId]);
        }
      });
      if (!activeMarshals.length) activeMarshals.push(NG.MARSHALS.napoleon);

      const powerKey = `${activeTeam}|${activeMarshals.map((m) => m.id).join(',')}`;
      const powersGrid = document.getElementById('battle-powers-grid');
      if (powerKey !== this.lastPowerKey) {
        this.lastPowerKey = powerKey;
        powersGrid.innerHTML = activeMarshals.map((m) => `
          <button class="btn btn-outline btn-sm btn-marshal-power" data-mid="${m.id}" title="${m.abilityDesc}">${m.abilityName}</button>
        `).join('');

        powersGrid.onclick = (ev) => {
          const btn = ev.target.closest('.btn-marshal-power');
          if (!btn || btn.disabled) return;
          this._dispatchBattleCommand(this._getActiveCommandTeam(), { type: 'ability', marshalId: btn.dataset.mid });
          this._renderBattleHUD();
        };
      }
      activeMarshals.forEach((m) => {
        const btn = powersGrid.querySelector(`.btn-marshal-power[data-mid="${m.id}"]`);
        if (!btn) return;
        const cd = Math.ceil(e.abilityCooldowns[activeTeam][m.id] || 0);
        btn.disabled = cd > 0;
        btn.textContent = cd > 0 ? `${m.abilityName} (${cd}s)` : m.abilityName;
      });

      // Napoleon / Commander Hero Action Bar
      const hero = e.getHero ? e.getHero(activeTeam) : null;
      const heroHud = document.getElementById('hero-action-hud');
      if (heroHud && hero) {
        const sk = e.heroSkills[activeTeam] || {};
        const hHp = Math.round((hero.hp / hero.maxHp) * 100);
        const hStam = Math.round(hero.stamina);
        const skillKey = `${activeTeam}|${hero.heroWoundedTimer > 0 ? 1 : 0}`;
        if (this.lastHeroSkillKey !== skillKey) {
          this.lastHeroSkillKey = skillKey;
          heroHud.innerHTML = `
            <div class="hero-hud-top">
              <strong style="font-family:var(--font-display);font-size:12px;color:var(--gold-bright);white-space:nowrap;">${hero.name}</strong>
              <div class="hero-hud-bars">
                <div class="hero-bar-wrap">HP <div class="progress-mini"><div id="hero-hp-fill" style="width:${hHp}%;background:#59d47e;"></div></div></div>
                <div class="hero-bar-wrap">STM <div class="progress-mini"><div id="hero-stam-fill" style="width:${hStam}%;background:#60a5fa;"></div></div></div>
              </div>
            </div>
            <div class="hero-skills-row">
              <button class="hero-skill-btn" data-act="wep_saber">[1] Sword Mode</button>
              <button class="hero-skill-btn" data-act="wep_pistol">[2] Gun Mode</button>
              <button class="hero-skill-btn" data-act="slash">Swing Saber</button>
              <button class="hero-skill-btn" data-act="pistol">[G] Shoot Gun</button>
              <button class="hero-skill-btn" data-act="jump">[Space] Leap</button>
              <button class="hero-skill-btn" data-act="barrage">[Q] Aim Battery</button>
              <button class="hero-skill-btn" data-act="charge">[E] Charge!</button>
              <button class="hero-skill-btn" data-act="rally">[R] Rally</button>
              <button class="hero-skill-btn" data-act="square">[F] Square</button>
            </div>
          `;
          heroHud.onclick = (ev) => {
            const btn = ev.target.closest('.hero-skill-btn');
            if (!btn || btn.disabled) return;
            const t = this._getActiveCommandTeam();
            const h = this.engine.getHero(t);
            const enemies = this.engine.units.filter((u) => u.team !== t && u.state !== 'destroyed');
            let nearE = null;
            let bestD = Infinity;
            if (h) {
              enemies.forEach((e) => {
                const d = Math.hypot(e.x - h.x, e.y - h.y);
                if (d < bestD) { bestD = d; nearE = e; }
              });
            }
            const aimX = nearE ? nearE.x : (h ? h.x + Math.cos(h.facing) * 240 : this.lastMouseWorld.x);
            const aimY = nearE ? nearE.y : (h ? h.y + Math.sin(h.facing) * 240 : this.lastMouseWorld.y);
            const act = btn.dataset.act;
            if (act === 'wep_saber') {
              this.heroWeapon = 'saber';
              if (h) h.weaponMode = 'saber';
              this._updateCrosshairVisibility();
              this._renderBattleHUD();
            } else if (act === 'wep_pistol') {
              this.heroWeapon = 'pistol';
              if (h) h.weaponMode = 'pistol';
              this._updateCrosshairVisibility();
              this._renderBattleHUD();
            } else if (act === 'jump') {
              this._dispatchBattleCommand(t, { type: 'hero_jump' });
            } else if (act === 'slash') {
              this._dispatchBattleCommand(t, { type: 'hero_slash', angle: nearE && h && bestD < 140 ? Math.atan2(nearE.y - h.y, nearE.x - h.x) : (h ? h.facing : 0) });
            } else if (act === 'pistol') {
              this._dispatchBattleCommand(t, { type: 'hero_pistol', x: aimX, y: aimY });
            } else if (act === 'barrage') {
              this._dispatchBattleCommand(t, { type: 'hero_barrage', x: aimX, y: aimY });
            } else if (act === 'charge') {
              this._dispatchBattleCommand(t, { type: 'hero_charge' });
            } else if (act === 'rally') {
              this._dispatchBattleCommand(t, { type: 'hero_rally' });
            } else if (act === 'square') {
              this._dispatchBattleCommand(t, { type: 'hero_square' });
            }
          };
        }
        const hpFill = document.getElementById('hero-hp-fill');
        const stamFill = document.getElementById('hero-stam-fill');
        if (hpFill) hpFill.style.width = `${hHp}%`;
        if (stamFill) stamFill.style.width = `${hStam}%`;
        const btnSaberMode = heroHud.querySelector('.hero-skill-btn[data-act="wep_saber"]');
        const btnPistolMode = heroHud.querySelector('.hero-skill-btn[data-act="wep_pistol"]');
        if (btnSaberMode) btnSaberMode.classList.toggle('active-weapon', this.heroWeapon === 'saber');
        if (btnPistolMode) btnPistolMode.classList.toggle('active-weapon', this.heroWeapon === 'pistol');
        const mapBtns = {
          slash: ['Swing Saber', sk.slash],
          pistol: ['[G] Shoot Gun', sk.pistol],
          barrage: ['[Q] Aim Battery', sk.barrage],
          charge: ['[E] Charge!', sk.charge],
          rally: ['[R] Rally', sk.rally],
          square: ['[F] Square', 0]
        };
        Object.entries(mapBtns).forEach(([k, [lbl, cd]]) => {
          const b = heroHud.querySelector(`.hero-skill-btn[data-act="${k}"]`);
          if (!b) return;
          const rem = Math.ceil(cd || 0);
          b.disabled = hero.heroWoundedTimer > 0 || rem > 0;
          b.textContent = rem > 0 ? `${lbl} (${rem}s)` : lbl;
        });
      }
    },

    _renderSelectionPanel() {
      const panel = document.getElementById('battle-selection-panel');
      if (!this.engine || !this.renderer || !this.renderer.selectedIds.length) {
        panel.innerHTML = '<div class="empty-selection">Select a regiment on the battlefield or bottom strip to issue formations and orders.</div>';
        return;
      }

      const activeTeam = this._getActiveCommandTeam();
      const sel = this.engine.units.filter((u) => this.renderer.selectedIds.includes(u.id) && u.state !== 'destroyed');
      if (!sel.length) {
        panel.innerHTML = '<div class="empty-selection">Selected regiment destroyed.</div>';
        return;
      }

      const primary = sel[0];
      const title = sel.length > 1 ? `${sel.length} Regiments Selected (${primary.name}...)` : primary.name;
      const tags = [];
      if (primary.elevation > 0) tags.push('High Ground');
      if (primary.inCover) tags.push('In Cover');
      if (primary.auraBuffed) tags.push('Marshal Aura');

      panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <strong style="font-family:var(--font-display);font-size:13px;color:var(--gold-bright);">${title}</strong>
            <span class="muted-sub" style="margin-left:8px;">${tags.join(' • ') || 'Open Field'}</span>
          </div>
          <span class="muted-sub">Men: ${primary.manpower}/${primary.maxManpower} • Morale: ${Math.round(primary.morale)} • Ammo: ${primary.ammo} • Kills: ${primary.kills}</span>
        </div>

        <div class="formation-bar">
          ${primary.allowedFormations.map((fKey) => {
            const f = NG.FORMATIONS[fKey];
            return `<button class="btn btn-outline btn-sm form-btn ${primary.formation === fKey ? 'active' : ''}" data-form="${fKey}" title="${f.desc}">[${f.key}] ${f.short}</button>`;
          }).join('')}
          ${primary.category === 'artillery' ? `
            <button class="btn btn-ghost btn-sm btn-ammo-mode ${primary.ammoMode === 'auto' ? 'active' : ''}" data-ammo="auto">Auto Shot</button>
            <button class="btn btn-ghost btn-sm btn-ammo-mode ${primary.ammoMode === 'roundshot' ? 'active' : ''}" data-ammo="roundshot">Roundshot</button>
            <button class="btn btn-ghost btn-sm btn-ammo-mode ${primary.ammoMode === 'canister' ? 'active' : ''}" data-ammo="canister">Canister</button>
          ` : ''}
          <button class="btn btn-ghost btn-sm" id="btn-sel-halt">[H] Halt</button>
        </div>
      `;

      panel.querySelectorAll('.form-btn').forEach((b) => {
        b.onclick = () => {
          this._dispatchBattleCommand(activeTeam, {
            type: 'formation',
            unitIds: this.renderer.selectedIds.slice(),
            formation: b.dataset.form
          });
          NG.sound.playFormationChange();
          this._renderSelectionPanel();
        };
      });
      panel.querySelectorAll('.btn-ammo-mode').forEach((b) => {
        b.onclick = () => {
          this._dispatchBattleCommand(activeTeam, {
            type: 'ammoMode',
            unitIds: this.renderer.selectedIds.slice(),
            ammoMode: b.dataset.ammo
          });
          this._renderSelectionPanel();
        };
      });
      const haltBtn = document.getElementById('btn-sel-halt');
      if (haltBtn) {
        haltBtn.onclick = () => {
          this._dispatchBattleCommand(activeTeam, { type: 'halt', unitIds: this.renderer.selectedIds.slice() });
        };
      }
    },

    _showOutcomeModal(summary) {
      this.stopBattleLoop();
      const modal = document.getElementById('modal-outcome');
      const isCampaign = this.engine.mode === 'campaign';
      const viewTeam = this.renderer ? this.renderer.viewTeam : 0;
      const isWinner = summary.winnerTeam === viewTeam;

      let narrative = summary.reason;
      if (isCampaign) {
        const chap = NG.campaign.getCurrentChapter();
        narrative = summary.winnerTeam === 0 ? chap.victoryText : chap.defeatText;
        NG.campaign.resolveBattleOutcome(summary);
      }

      document.getElementById('outcome-badge').textContent = isWinner ? 'GLORIOUS VICTORY' : 'ARMY RETREATS';
      document.getElementById('outcome-title').textContent = this.engine.map.name;
      document.getElementById('outcome-narrative').textContent = narrative;
      document.getElementById('outcome-stats').innerHTML = `
        <div class="outcome-stat"><span>Result</span><strong>${isWinner ? 'Victory' : 'Defeat'}</strong></div>
        <div class="outcome-stat"><span>Army Kills</span><strong>${summary.playerKills}</strong></div>
        <div class="outcome-stat"><span>Napoleon Kills</span><strong>${summary.heroKills || 0}</strong></div>
        <div class="outcome-stat"><span>Duration</span><strong>${summary.duration}s</strong></div>
      `;

      const act = document.getElementById('outcome-actions');
      if (isCampaign) {
        act.innerHTML = `<button id="btn-outcome-continue" class="btn btn-gold btn-lg">Continue Napoleon's Life Story ▶</button>`;
        document.getElementById('btn-outcome-continue').onclick = () => {
          modal.classList.add('hidden');
          this.renderCampaignHub();
          this.showScreen('campaign');
        };
      } else {
        act.innerHTML = `
          <button id="btn-outcome-lobby" class="btn btn-gold">Return to War Room</button>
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
