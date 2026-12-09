(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  const THEME_3D = {
    coastal: { skyTop: 0x3b4d63, skyBot: 0x798a99, fog: 0x6f7f8c, ground: [0.32, 0.41, 0.25], hill: [0.42, 0.47, 0.31], water: 0x245070, sun: 0xdbe5f0 },
    italian: { skyTop: 0x3f75b5, skyBot: 0xd9c79e, fog: 0xbcb69f, ground: [0.39, 0.48, 0.25], hill: [0.51, 0.54, 0.34], water: 0x266a8c, sun: 0xffe4b5 },
    desert:  { skyTop: 0x5c8ab8, skyBot: 0xedd19b, fog: 0xd6b984, ground: [0.76, 0.62, 0.39], hill: [0.84, 0.70, 0.45], water: 0x226885, sun: 0xfff0c2 },
    winter:  { skyTop: 0x7c8ea3, skyBot: 0xdbe3eb, fog: 0xc9d3dc, ground: [0.78, 0.82, 0.85], hill: [0.89, 0.92, 0.95], water: 0x32566e, sun: 0xfff2dc },
    autumn:  { skyTop: 0x45688f, skyBot: 0xd8b27e, fog: 0xbba484, ground: [0.41, 0.43, 0.23], hill: [0.54, 0.49, 0.28], water: 0x295d7a, sun: 0xffd79e },
    mud:     { skyTop: 0x384557, skyBot: 0x7a8289, fog: 0x6c7378, ground: [0.31, 0.35, 0.21], hill: [0.39, 0.42, 0.26], water: 0x2e4b5e, sun: 0xdce4eb }
  };

  function dist2D(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  class BattleRenderer3D {
    constructor(canvas, engine, viewTeam = 0) {
      if (!global.THREE) throw new Error('Three.js not loaded');
      this.canvas = canvas;
      this.engine = engine;
      this.viewTeam = viewTeam;

      // GTA Over-the-Shoulder & Tactical Camera State
      this.cameraMode = 'tps'; // 'tps' (GTA Over-the-Shoulder) | 'tactical' (Eagle-Eye)
      this.camYaw = viewTeam === 0 ? 0 : Math.PI; // looking east from player spawn
      this.camPitch = 0.24; // slight downward over-shoulder angle
      this.camDist = 46;
      this.aiming = false;
      this.selectedIds = [];
      this.dragBox = null;
      this.tacticalTarget = { x: engine.map.width / 2, z: engine.map.height / 2, dist: 460 };

      this.theme = THEME_3D[engine.map.theme] || THEME_3D.italian;
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(this.theme.skyBot);
      this.scene.fog = new THREE.FogExp2(this.theme.fog, engine.weather === 'fog' ? 0.0024 : 0.00085);

      this.camera = new THREE.PerspectiveCamera(58, 16 / 9, 1.5, 2800);
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance'
      });
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (THREE.ACESFilmicToneMapping) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.1;
      }

      this.raycaster = new THREE.Raycaster();
      this.clock = new THREE.Clock();
      this.animTime = 0;

      // Dynamic Pools
      this.heroRigs = new Map();
      this.heroSlashAnim = { 0: 0, 1: 0 };
      this.lastSeenSlashId = 0;
      this.unitFlags = new Map();
      this.projMeshes = [];
      this.smokeMeshes = [];
      this.slashEffects = [];
      this.weatherSystem = null;
      this.terrainMesh = null;
      this.waterMeshes = [];
      this.sunLight = null;

      this._setupLightsAndSky();
      this._buildTerrain();
      this._buildEnvironmentProps();
      this._buildInstancedArmyPools();
      this._buildHeroRigs();
      this._buildWeatherParticles();

      this.resize();
      this._snapCameraToHero();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(rect.width, rect.height, false);
      this.camera.aspect = rect.width / rect.height;
      this.camera.updateProjectionMatrix();
    }

    fitMap() {
      this.tacticalTarget.x = this.engine.map.width / 2;
      this.tacticalTarget.z = this.engine.map.height / 2;
      this.tacticalTarget.dist = 580;
    }

    centerOnHero(instant = false) {
      if (instant) this._snapCameraToHero();
    }

    _snapCameraToHero() {
      const hero = this.engine.getHero ? this.engine.getHero(this.viewTeam) : null;
      if (!hero) return;
      this.camYaw = hero.facing;
      const groundY = this.getTerrainY(hero.x, hero.y);
      const backX = hero.x - Math.cos(this.camYaw) * 44;
      const backZ = hero.y - Math.sin(this.camYaw) * 44;
      this.camera.position.set(backX, groundY + 24, backZ);
      this.camera.lookAt(hero.x + Math.cos(this.camYaw) * 50, groundY + 11, hero.y + Math.sin(this.camYaw) * 50);
    }

    getTerrainY(x, z) {
      const map = this.engine.map;
      let h = Math.sin(x * 0.012) * Math.cos(z * 0.012) * 2.2 + Math.sin(x * 0.03 + z * 0.025) * 0.9;

      // Hills
      for (const hill of map.hills || []) {
        const cos = Math.cos(-(hill.angle || 0));
        const sin = Math.sin(-(hill.angle || 0));
        const dx = x - hill.x;
        const dz = z - hill.y;
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        const norm = (lx * lx) / (hill.rx * hill.rx) + (lz * lz) / (hill.ry * hill.ry);
        if (norm < 1) {
          const smooth = Math.pow(1 - norm, 1.35);
          h += smooth * (hill.level || 1) * 24;
        }
      }

      // Carve subtle river channels (except on bridges!)
      const riv = this.engine.getRiverState(x, z);
      if (riv.inWater && !riv.onBridge) {
        h -= riv.onFord ? 3.2 : 6.5;
      }
      return h;
    }

    _createGroundTexture() {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ececec';
      ctx.fillRect(0, 0, 512, 512);
      // Organic earth & grass mottling
      for (let i = 0; i < 4200; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const v = 198 + Math.floor(Math.random() * 56);
        ctx.fillStyle = `rgb(${v},${v + (i % 6)},${v - 6})`;
        ctx.fillRect(x, y, 2 + Math.random() * 6, 2 + Math.random() * 6);
      }
      // Subtle grass blade strokes
      ctx.lineWidth = 1;
      for (let i = 0; i < 1600; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(175, 195, 165, 0.32)' : 'rgba(245, 245, 225, 0.28)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (Math.random() - 0.5) * 4, y - 4 - Math.random() * 5);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(44, 28);
      if (this.renderer && this.renderer.capabilities && this.renderer.capabilities.getMaxAnisotropy) {
        tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      }
      return tex;
    }

    _setupLightsAndSky() {
      // Sky Dome Gradient
      const skyCanvas = document.createElement('canvas');
      skyCanvas.width = 16;
      skyCanvas.height = 256;
      const sctx = skyCanvas.getContext('2d');
      const grad = sctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#' + this.theme.skyTop.toString(16).padStart(6, '0'));
      grad.addColorStop(0.58, '#' + this.theme.skyBot.toString(16).padStart(6, '0'));
      grad.addColorStop(1, '#' + this.theme.fog.toString(16).padStart(6, '0'));
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 16, 256);
      const skyTex = new THREE.CanvasTexture(skyCanvas);
      const skyGeo = new THREE.SphereGeometry(1950, 24, 16);
      const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
      const sky = new THREE.Mesh(skyGeo, skyMat);
      sky.position.set(this.engine.map.width / 2, 0, this.engine.map.height / 2);
      this.scene.add(sky);

      // Sun Disc + Atmospheric Corona Glow
      const sunDisc = new THREE.Mesh(
        new THREE.CircleGeometry(75, 24),
        new THREE.MeshBasicMaterial({ color: this.theme.sun, fog: false })
      );
      sunDisc.position.set(1650, 520, -450);
      sunDisc.lookAt(900, 0, 550);
      this.scene.add(sunDisc);

      const sunHalo = new THREE.Mesh(
        new THREE.RingGeometry(75, 165, 32),
        new THREE.MeshBasicMaterial({ color: this.theme.sun, transparent: true, opacity: 0.22, side: THREE.DoubleSide, fog: false })
      );
      sunHalo.position.copy(sunDisc.position);
      sunHalo.lookAt(900, 0, 550);
      this.scene.add(sunHalo);

      // Drifting 3D Sky Clouds
      this.cloudGroup = new THREE.Group();
      const cloudMat = new THREE.MeshBasicMaterial({
        color: this.engine.weather === 'rain' ? 0x5c6670 : 0xffffff,
        transparent: true,
        opacity: this.engine.weather === 'rain' ? 0.55 : 0.42,
        fog: false
      });
      for (let i = 0; i < 28; i++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(28 + (i % 4) * 14, 7, 5), cloudMat);
        puff.scale.set(2.4, 0.42, 1.5);
        puff.position.set(
          -200 + ((i * 317) % 2200),
          240 + (i % 5) * 32,
          -200 + ((i * 541) % 1500)
        );
        this.cloudGroup.add(puff);
      }
      this.scene.add(this.cloudGroup);

      // Hemisphere sky/ground bounce light
      const hemi = new THREE.HemisphereLight(this.theme.sun, 0x2c3324, 0.78);
      this.scene.add(hemi);

      // Dynamic Shadow-Casting Sun
      this.sunLight = new THREE.DirectionalLight(this.theme.sun, 1.38);
      this.sunLight.position.set(1100, 320, 300);
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.width = 2048;
      this.sunLight.shadow.mapSize.height = 2048;
      this.sunLight.shadow.camera.near = 20;
      this.sunLight.shadow.camera.far = 950;
      const d = 280;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.scene.add(this.sunLight);
      this.scene.add(this.sunLight.target);

      this.muzzleLight = new THREE.PointLight(0xffaa44, 0, 95);
      this.scene.add(this.muzzleLight);
    }

    _buildTerrain() {
      const map = this.engine.map;
      const segX = 140;
      const segZ = 88;
      const geo = new THREE.PlaneGeometry(map.width, map.height, segX, segZ);
      geo.rotateX(-Math.PI / 2);
      geo.translate(map.width / 2, 0, map.height / 2);

      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const baseC = this.theme.ground;
      const hillC = this.theme.hill;

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const y = this.getTerrainY(vx, vz);
        pos.setY(i, y);

        const t = Math.max(0, Math.min(1, y / 46));
        const noise = (Math.sin(vx * 0.08) * Math.cos(vz * 0.08)) * 0.03;
        let r = baseC[0] * (1 - t) + hillC[0] * t + noise;
        let g = baseC[1] * (1 - t) + hillC[1] * t + noise;
        let b = baseC[2] * (1 - t) + hillC[2] * t + noise;

        const riv = this.engine.getRiverState(vx, vz);
        if (riv.inWater && !riv.onBridge) {
          r = 0.25; g = 0.23; b = 0.18;
        }
        colors[i * 3] = Math.max(0, Math.min(1, r));
        colors[i * 3 + 1] = Math.max(0, Math.min(1, g));
        colors[i * 3 + 2] = Math.max(0, Math.min(1, b));
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const tex = this._createGroundTexture();
      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: tex,
        bumpMap: tex,
        bumpScale: 1.9,
        roughness: 0.88,
        metalness: 0.03
      });
      this.terrainMesh = new THREE.Mesh(geo, mat);
      this.terrainMesh.receiveShadow = true;
      this.scene.add(this.terrainMesh);

      // Surround outer border horizon floor so world never ends abruptly
      const skirtGeo = new THREE.PlaneGeometry(5400, 4400);
      skirtGeo.rotateX(-Math.PI / 2);
      const skirtMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(baseC[0], baseC[1], baseC[2]),
        roughness: 0.95
      });
      const skirt = new THREE.Mesh(skirtGeo, skirtMat);
      skirt.position.set(map.width / 2, -2.5, map.height / 2);
      skirt.receiveShadow = true;
      this.scene.add(skirt);
    }

    _buildEnvironmentProps() {
      const map = this.engine.map;

      // 1. Rivers & Stone Bridges
      (map.rivers || []).forEach((r) => {
        const pts = r.points;
        for (let i = 0; i < pts.length - 1; i++) {
          const [x1, z1] = pts[i];
          const [x2, z2] = pts[i + 1];
          const len = dist2D(x1, z1, x2, z2) + 25;
          const ang = Math.atan2(z2 - z1, x2 - x1);
          const waterGeo = new THREE.PlaneGeometry(len, r.width * 1.1);
          waterGeo.rotateX(-Math.PI / 2);
          const waterMat = new THREE.MeshStandardMaterial({
            color: this.theme.water,
            roughness: 0.16,
            metalness: 0.42,
            transparent: true,
            opacity: 0.86
          });
          const wm = new THREE.Mesh(waterGeo, waterMat);
          wm.position.set((x1 + x2) / 2, -2.6, (z1 + z2) / 2);
          wm.rotation.y = -ang;
          wm.receiveShadow = true;
          this.scene.add(wm);
          this.waterMeshes.push(wm);
        }

        (r.bridges || []).forEach((b) => {
          const bg = new THREE.Group();
          const deck = new THREE.Mesh(
            new THREE.BoxGeometry(b.w, 6, b.h),
            new THREE.MeshStandardMaterial({ color: 0x8f826d, roughness: 0.85 })
          );
          deck.position.y = 0.5;
          deck.castShadow = true;
          deck.receiveShadow = true;
          bg.add(deck);

          const wallMat = new THREE.MeshStandardMaterial({ color: 0x6b6050, roughness: 0.9 });
          [-b.h / 2 + 2.5, b.h / 2 - 2.5].forEach((wz) => {
            const para = new THREE.Mesh(new THREE.BoxGeometry(b.w, 5.5, 4), wallMat);
            para.position.set(0, 5.5, wz);
            para.castShadow = true;
            bg.add(para);
          });
          bg.position.set(b.x, 0, b.y);
          bg.rotation.y = -(b.angle || 0);
          this.scene.add(bg);
        });
      });

      // 2. Walls / Sunken Roads
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x7c6f5d, roughness: 0.92 });
      (map.walls || []).forEach((w) => {
        const len = dist2D(w.x1, w.y1, w.x2, w.y2);
        const mx = (w.x1 + w.x2) / 2;
        const mz = (w.y1 + w.y2) / 2;
        const ang = Math.atan2(w.y2 - w.y1, w.x2 - w.x1);
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, 6.5, 5), wallMat);
        mesh.position.set(mx, this.getTerrainY(mx, mz) + 2.8, mz);
        mesh.rotation.y = -ang;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.scene.add(mesh);
      });

      // 3. Structures (Pyramids, Redoubts, Chateaux, Villages)
      (map.structures || []).forEach((s) => {
        const cx = s.x + s.w / 2;
        const cz = s.y + s.h / 2;
        const baseY = this.getTerrainY(cx, cz);
        const grp = new THREE.Group();
        grp.position.set(cx, baseY, cz);

        if (s.type === 'pyramid') {
          const pyr = new THREE.Mesh(
            new THREE.ConeGeometry(s.w * 0.9, 105, 4),
            new THREE.MeshStandardMaterial({ color: 0xd9b879, roughness: 0.88 })
          );
          pyr.position.y = 50;
          pyr.rotation.y = Math.PI / 4;
          pyr.castShadow = true;
          pyr.receiveShadow = true;
          grp.add(pyr);
        } else if (s.type === 'redoubt') {
          const earth = new THREE.Mesh(
            new THREE.BoxGeometry(s.w, 12, s.h),
            new THREE.MeshStandardMaterial({ color: 0x6b563c, roughness: 0.95 })
          );
          earth.position.y = 5;
          earth.castShadow = true;
          earth.receiveShadow = true;
          grp.add(earth);
          const parapet = new THREE.Mesh(
            new THREE.BoxGeometry(s.w * 0.82, 7, s.h * 0.82),
            new THREE.MeshStandardMaterial({ color: 0x4b3b28, roughness: 0.95 })
          );
          parapet.position.y = 11;
          grp.add(parapet);
        } else {
          // Chateau / Manor & Farmhouse
          const stone = new THREE.MeshStandardMaterial({ color: 0xd9ceb8, roughness: 0.85 });
          const roofMat = new THREE.MeshStandardMaterial({ color: 0x8f392c, roughness: 0.78 });
          const body = new THREE.Mesh(new THREE.BoxGeometry(s.w * 0.56, 18, s.h * 0.45), stone);
          body.position.y = 9;
          body.castShadow = true;
          body.receiveShadow = true;
          grp.add(body);

          const roof = new THREE.Mesh(new THREE.ConeGeometry(s.w * 0.42, 14, 4), roofMat);
          roof.position.y = 24;
          roof.rotation.y = Math.PI / 4;
          roof.castShadow = true;
          grp.add(roof);

          // Courtyard perimeter wall
          const cwall = new THREE.Mesh(
            new THREE.BoxGeometry(s.w, 7, s.h),
            new THREE.MeshStandardMaterial({ color: 0x9e927c, roughness: 0.9, wireframe: false, transparent: true, opacity: 0.45 })
          );
          cwall.position.y = 3;
          grp.add(cwall);
        }
        this.scene.add(grp);
      });

      // 4. Multi-Tiered Lush 3D Forests + Countryside Boulders
      const treeSpecs = [];
      (map.forests || []).forEach((f) => {
        const trees = 32;
        for (let t = 0; t < trees; t++) {
          const ang = t * 2.39996;
          const rad = Math.sqrt((t + 0.5) / trees);
          const tx = f.x + Math.cos(ang) * f.rx * rad * 0.9;
          const tz = f.y + Math.sin(ang) * f.ry * rad * 0.9;
          const ty = this.getTerrainY(tx, tz);
          treeSpecs.push({ x: tx, y: ty, z: tz, scale: 0.8 + (t % 5) * 0.16 });
        }
      });

      if (treeSpecs.length) {
        const trunkGeo = new THREE.CylinderGeometry(1.1, 2.1, 15, 7);
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3522, roughness: 0.95 });
        const boughGeo1 = new THREE.ConeGeometry(12, 16, 8);
        const boughGeo2 = new THREE.ConeGeometry(9.2, 15, 8);
        const boughGeo3 = new THREE.ConeGeometry(6.0, 13, 8);
        const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });

        const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpecs.length);
        const tier1 = new THREE.InstancedMesh(boughGeo1, crownMat, treeSpecs.length);
        const tier2 = new THREE.InstancedMesh(boughGeo2, crownMat, treeSpecs.length);
        const tier3 = new THREE.InstancedMesh(boughGeo3, crownMat, treeSpecs.length);
        [trunks, tier1, tier2, tier3].forEach((m) => {
          m.castShadow = true;
          m.receiveShadow = true;
        });

        const dummy = new THREE.Object3D();
        const tCol = new THREE.Color();
        treeSpecs.forEach((tr, idx) => {
          dummy.position.set(tr.x, tr.y + 7.5 * tr.scale, tr.z);
          dummy.scale.set(tr.scale, tr.scale, tr.scale);
          dummy.rotation.y = idx * 0.7;
          dummy.updateMatrix();
          trunks.setMatrixAt(idx, dummy.matrix);

          const baseHex = map.theme === 'winter' ? 0x2f4d3b : map.theme === 'desert' ? 0x4d7d38 : (idx % 2 === 0 ? 0x26542c : 0x326334);
          tCol.setHex(baseHex);

          dummy.position.set(tr.x, tr.y + 16 * tr.scale, tr.z);
          dummy.updateMatrix();
          tier1.setMatrixAt(idx, dummy.matrix);
          tier1.setColorAt(idx, tCol);

          dummy.position.set(tr.x, tr.y + 24 * tr.scale, tr.z);
          dummy.rotation.y += 0.5;
          dummy.updateMatrix();
          tier2.setMatrixAt(idx, dummy.matrix);
          tier2.setColorAt(idx, tCol.clone().multiplyScalar(1.08));

          dummy.position.set(tr.x, tr.y + 32 * tr.scale, tr.z);
          dummy.updateMatrix();
          tier3.setMatrixAt(idx, dummy.matrix);
          tier3.setColorAt(idx, tCol.clone().multiplyScalar(1.16));
        });
        [tier1, tier2, tier3].forEach((m) => { if (m.instanceColor) m.instanceColor.needsUpdate = true; });
        this.scene.add(trunks, tier1, tier2, tier3);
      }

      // Scattered natural rock outcrops for ground-level parallax feel
      const rockCount = 45;
      const rocks = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(3.2, 0),
        new THREE.MeshStandardMaterial({ color: 0x6f6c64, roughness: 0.92 }),
        rockCount
      );
      rocks.castShadow = true;
      rocks.receiveShadow = true;
      const rDummy = new THREE.Object3D();
      for (let i = 0; i < rockCount; i++) {
        const rx = 140 + ((i * 397) % (map.width - 280));
        const rz = 90 + ((i * 613) % (map.height - 180));
        const ry = this.getTerrainY(rx, rz);
        rDummy.position.set(rx, ry + 0.6, rz);
        rDummy.rotation.set(i * 0.4, i * 1.1, i * 0.2);
        rDummy.scale.set(0.8 + (i % 3) * 0.5, 0.5 + (i % 2) * 0.35, 0.8 + (i % 4) * 0.35);
        rDummy.updateMatrix();
        rocks.setMatrixAt(i, rDummy.matrix);
      }
      this.scene.add(rocks);

      // 5. Objective Capture Rings on 3D Ground
      this.objectiveRings = [];
      for (const obj of this.engine.objectives) {
        const ringGeo = new THREE.RingGeometry(obj.radius - 3.5, obj.radius, 48);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xd4af37, side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(obj.x, this.getTerrainY(obj.x, obj.y) + 1.2, obj.y);
        this.scene.add(ring);

        // Tall Objective Flagpole
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.6, 0.8, 34, 6),
          new THREE.MeshStandardMaterial({ color: 0x3a2a1a })
        );
        pole.position.set(obj.x, this.getTerrainY(obj.x, obj.y) + 17, obj.y);
        this.scene.add(pole);

        const banner = new THREE.Mesh(
          new THREE.BoxGeometry(12, 7, 0.8),
          new THREE.MeshStandardMaterial({ color: 0xd4af37 })
        );
        banner.position.set(obj.x + 6, this.getTerrainY(obj.x, obj.y) + 30, obj.y);
        this.scene.add(banner);
        this.objectiveRings.push({ id: obj.id, ringMat, bannerMat: banner.material });
      }
    }

    _buildInstancedArmyPools() {
      // Pre-allocate generous instanced pools for silky 60fps rendering of 1,200+ soldiers/horses/cannons!
      const MAX_INF = 1100;
      const MAX_CAV = 280;
      const MAX_GUNS = 60;

      // Infantry body, head/hat, musket
      this.infBodyPool = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(1.15, 1.45, 4.6, 7),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }),
        MAX_INF
      );
      this.infHeadPool = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.95, 0.85, 2.2, 7),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }),
        MAX_INF
      );
      this.infMusketPool = new THREE.InstancedMesh(
        new THREE.BoxGeometry(5.6, 0.28, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xd0d8e4, metalness: 0.65, roughness: 0.3 }),
        MAX_INF
      );
      [this.infBodyPool, this.infHeadPool, this.infMusketPool].forEach((m) => {
        m.castShadow = true;
        m.frustumCulled = false;
        this.scene.add(m);
      });

      // Cavalry horses + riders
      this.cavHorsePool = new THREE.InstancedMesh(
        new THREE.BoxGeometry(6.8, 3.6, 2.4),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }),
        MAX_CAV
      );
      this.cavRiderPool = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(1.1, 1.3, 4.6, 7),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }),
        MAX_CAV
      );
      [this.cavHorsePool, this.cavRiderPool].forEach((m) => {
        m.castShadow = true;
        m.frustumCulled = false;
        this.scene.add(m);
      });

      // Artillery Brass Barrels & Carriages
      this.gunBarrelPool = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.65, 0.95, 7.6, 8),
        new THREE.MeshStandardMaterial({ color: 0xd4a438, metalness: 0.75, roughness: 0.25 }),
        MAX_GUNS
      );
      this.gunWheelPool = new THREE.InstancedMesh(
        new THREE.BoxGeometry(4.2, 3.2, 4.6),
        new THREE.MeshStandardMaterial({ color: 0x453220, roughness: 0.9 }),
        MAX_GUNS
      );
      [this.gunBarrelPool, this.gunWheelPool].forEach((m) => {
        m.castShadow = true;
        m.frustumCulled = false;
        this.scene.add(m);
      });

      // Regimental Standards / Flags above each non-hero unit
      this.engine.units.forEach((u) => {
        if (u.isHero) return;
        const fac = NG.FACTIONS[u.faction] || NG.FACTIONS.france;
        const fGrp = new THREE.Group();
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.28, 16, 5),
          new THREE.MeshStandardMaterial({ color: 0x3a2a18 })
        );
        pole.position.y = 8;
        fGrp.add(pole);

        const colHex = fac.flagColors ? fac.flagColors[0] : '#1b3b6f';
        const flagMesh = new THREE.Mesh(
          new THREE.BoxGeometry(6.2, 3.8, 0.35),
          new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.7 })
        );
        flagMesh.position.set(3.1, 14, 0);
        fGrp.add(flagMesh);

        // Selection ring under regiment
        const selGeo = new THREE.RingGeometry(17, 19.5, 24);
        selGeo.rotateX(-Math.PI / 2);
        const selMesh = new THREE.Mesh(
          selGeo,
          new THREE.MeshBasicMaterial({ color: 0xffd85e, side: THREE.DoubleSide })
        );
        selMesh.position.y = 0.7;
        selMesh.visible = false;
        fGrp.add(selMesh);

        this.scene.add(fGrp);
        this.unitFlags.set(u.id, { group: fGrp, flagMesh, selMesh });
      });
    }

    _buildHeroRigs() {
      this.engine.units.filter((u) => u.isHero).forEach((hero) => {
        const rig = this._createHeroRig(hero);
        this.scene.add(rig.root);
        this.heroRigs.set(hero.id, rig);
      });
    }

    _createHeroRig(u) {
      const isPlayer = u.team === 0;
      const root = new THREE.Group();

      // Glowing Imperial Aura Ring on Ground
      const auraGeo = new THREE.RingGeometry(12, 13.5, 36);
      auraGeo.rotateX(-Math.PI / 2);
      const auraMat = new THREE.MeshBasicMaterial({
        color: isPlayer ? 0xffd85e : 0xe55353,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75
      });
      const aura = new THREE.Mesh(auraGeo, auraMat);
      aura.position.y = 0.6;
      root.add(aura);

      const mountGroup = new THREE.Group();
      root.add(mountGroup);

      // Sculpted Anatomical White Arabian Horse Marengo (or Rival Charger)
      const horseColor = isPlayer ? 0xf5f1e8 : 0x5c3a28;
      const horseMat = new THREE.MeshStandardMaterial({ color: horseColor, roughness: 0.58 });
      const maneColor = isPlayer ? 0xded8cc : 0x1e1815;
      const maneMat = new THREE.MeshStandardMaterial({ color: maneColor, roughness: 0.8 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e1a18, roughness: 0.82 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.78, roughness: 0.22 });
      const crimsonMat = new THREE.MeshStandardMaterial({ color: isPlayer ? 0x991b22 : 0x1c355c, roughness: 0.72 });

      // Horse Barrel, Chest & Haunches (smooth sculpted spheres + rounded barrel)
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.95, 6.2, 12), horseMat);
      barrel.rotation.z = Math.PI / 2;
      barrel.scale.set(1.0, 1.0, 0.92);
      barrel.position.set(0, 5.2, 0);
      barrel.castShadow = true;
      mountGroup.add(barrel);

      const chest = new THREE.Mesh(new THREE.SphereGeometry(2.05, 12, 10), horseMat);
      chest.scale.set(1.1, 1.05, 0.9);
      chest.position.set(3.2, 5.3, 0);
      chest.castShadow = true;
      mountGroup.add(chest);

      const rump = new THREE.Mesh(new THREE.SphereGeometry(2.1, 12, 10), horseMat);
      rump.scale.set(1.15, 1.02, 0.92);
      rump.position.set(-3.2, 5.3, 0);
      rump.castShadow = true;
      mountGroup.add(rump);

      // Gold-Trimmed Imperial Saddle Blanket (Shabraque) & Leather Saddle
      const blanketTrim = new THREE.Mesh(new THREE.CylinderGeometry(2.04, 2.04, 4.9, 12, 1, false, -1.1, 2.2), goldMat);
      blanketTrim.rotation.z = Math.PI / 2;
      blanketTrim.rotation.x = Math.PI;
      blanketTrim.position.set(-0.3, 5.35, 0);
      mountGroup.add(blanketTrim);

      const blanket = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.2, 3.8), crimsonMat);
      blanket.position.set(-0.3, 5.35, 0);
      mountGroup.add(blanket);

      const saddle = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 3.0, 10), darkMat);
      saddle.rotation.z = Math.PI / 2;
      saddle.position.set(-0.2, 6.9, 0);
      mountGroup.add(saddle);

      // Sculpted Arched Neck, Head, Ears & Flowing Mane
      const neckGroup = new THREE.Group();
      neckGroup.position.set(3.6, 6.0, 0);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.45, 4.6, 10), horseMat);
      neck.position.set(1.1, 1.8, 0);
      neck.rotation.z = -0.45;
      neck.castShadow = true;
      neckGroup.add(neck);

      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.05, 3.2, 10), horseMat);
      head.position.set(2.9, 3.4, 0);
      head.rotation.z = 1.2;
      head.castShadow = true;
      neckGroup.add(head);

      [-0.45, 0.45].forEach((ez) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.75, 5), horseMat);
        ear.position.set(2.1, 4.45, ez);
        neckGroup.add(ear);
      });

      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.2, 0.45), maneMat);
      mane.position.set(0.25, 2.0, 0);
      mane.rotation.z = -0.45;
      neckGroup.add(mane);
      mountGroup.add(neckGroup);

      // Flowing Arched Tail
      const tailPivot = new THREE.Group();
      tailPivot.position.set(-4.9, 5.9, 0);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.75, 5.2, 8), maneMat);
      tail.position.set(-1.1, -2.0, 0);
      tail.rotation.z = -0.5;
      tailPivot.add(tail);
      mountGroup.add(tailPivot);

      // 4 Articulated Legs
      const legOffsets = [
        [3.1, 3.8, 1.15],
        [3.1, 3.8, -1.15],
        [-3.2, 3.8, 1.15],
        [-3.2, 3.8, -1.15]
      ];
      const legs = legOffsets.map(([lx, ly, lz]) => {
        const lp = new THREE.Group();
        lp.position.set(lx, ly, lz);
        const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.34, 3.8, 8), horseMat);
        limb.position.y = -1.8;
        limb.castShadow = true;
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.65, 8), darkMat);
        hoof.position.y = -3.7;
        lp.add(limb);
        lp.add(hoof);
        mountGroup.add(lp);
        return lp;
      });

      // Napoleon / Rival Commander Seated Rider
      const riderGroup = new THREE.Group();
      riderGroup.position.set(-0.2, 7.2, 0);
      mountGroup.add(riderGroup);

      // Riding Boots & White Breeches
      [-1.35, 1.35].forEach((rz) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.44, 2.5, 8), new THREE.MeshStandardMaterial({ color: 0xf4f0e6 }));
        leg.position.set(0.4, 0.25, rz);
        leg.rotation.z = 0.28;
        riderGroup.add(leg);
        const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.4, 2.2, 8), darkMat);
        boot.position.set(0.65, -1.35, rz * 1.05);
        riderGroup.add(boot);
      });

      // Iconic Flared Grey Greatcoat / Uniform Coat
        const coatColor = isPlayer
        ? (u.uniformStyle === 'montecristo' ? 0x14161f : u.uniformStyle === 'captain' ? 0x1c3f7a : u.uniformStyle === 'consul' ? 0x9b222a : 0x6c7480)
        : (u.faction === 'france' ? 0x6c7480 : u.faction === 'britain' ? 0x1a2c4f : 0x222c44);
      const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.76 });

      const riderTorso = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.9, 4.1, 10), coatMat);
      riderTorso.position.y = 2.35;
      riderTorso.castShadow = true;
      riderGroup.add(riderTorso);

      // Draped Greatcoat Back Skirt over Saddle
      const cape = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 2.6, 8, 1, false, Math.PI * 0.45, Math.PI * 1.1), coatMat);
      cape.position.set(-0.6, 1.0, 0);
      cape.rotation.z = 0.35;
      riderGroup.add(cape);

      // Gold Epaulets & Crimson Sash
      [-1.35, 1.35].forEach((ez) => {
        const ep = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 6), goldMat);
        ep.scale.set(1.2, 0.65, 1.1);
        ep.position.set(0, 4.1, ez);
        riderGroup.add(ep);
      });

      // Head & Sculpted Curved Sideways Black Bicorne Hat!
      const riderHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xf0c9a8, roughness: 0.72 })
      );
      riderHead.position.set(0.2, 4.95, 0);
      riderHead.castShadow = true;
      riderGroup.add(riderHead);

      const bicorneMat = new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.85 });
      const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 1.2, 10), bicorneMat);
      hatCrown.position.set(0.15, 5.75, 0);
      riderGroup.add(hatCrown);
      const bicorneWing = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.95, 14, 1, false, 0, Math.PI), bicorneMat);
      bicorneWing.rotation.z = Math.PI / 2;
      bicorneWing.rotation.y = Math.PI / 2;
      bicorneWing.scale.set(1.0, 0.75, 0.55);
      bicorneWing.position.set(0.18, 5.75, 0);
      bicorneWing.castShadow = true;
      riderGroup.add(bicorneWing);

      // Tricolor Cockade on Bicorne
      const cockade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.25, 8),
        isPlayer ? crimsonMat : new THREE.MeshStandardMaterial({ color: 0xffffff })
      );
      cockade.rotation.z = Math.PI / 2;
      cockade.position.set(0.95, 6.05, 0);
      riderGroup.add(cockade);

      // Left Rein Arm
      const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 2.5, 7), coatMat);
      leftArm.rotation.z = Math.PI / 2 - 0.35;
      leftArm.rotation.y = -0.35;
      leftArm.position.set(1.1, 3.25, -1.35);
      riderGroup.add(leftArm);

      // Articulated Right Weapon Arm (Saber + Pistol!)
      const weaponArm = new THREE.Group();
      weaponArm.position.set(0.2, 3.8, 1.45);
      const armSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.36, 2.6, 7), coatMat);
      armSleeve.rotation.z = Math.PI / 2;
      armSleeve.position.set(1.2, 0, 0);
      weaponArm.add(armSleeve);

      // Cavalry Saber (1)
      const saberGroup = new THREE.Group();
      saberGroup.position.set(2.4, 0, 0);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.5), goldMat);
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.25, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xf2f7ff, metalness: 0.92, roughness: 0.12 })
      );
      blade.position.set(3.4, 0.5, 0);
      blade.rotation.z = 0.15;
      saberGroup.add(guard, blade);
      weaponArm.add(saberGroup);

      // Damascus Heavy Scimitar (5)
      const scimitarGroup = new THREE.Group();
      scimitarGroup.position.set(2.4, 0, 0);
      const sGuard = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 0.5), goldMat);
      const sBlade1 = new THREE.Mesh(
        new THREE.BoxGeometry(5.5, 0.55, 0.18),
        new THREE.MeshStandardMaterial({ color: 0xe6f0ff, metalness: 0.95, roughness: 0.1 })
      );
      sBlade1.position.set(2.8, 0.5, 0);
      sBlade1.rotation.z = 0.18;
      const sBlade2 = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.45, 0.16),
        new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.95, roughness: 0.1 })
      );
      sBlade2.position.set(6.2, 1.5, 0);
      sBlade2.rotation.z = 0.58;
      scimitarGroup.add(sGuard, sBlade1, sBlade2);
      scimitarGroup.visible = false;
      weaponArm.add(scimitarGroup);

      // Officer's Flintlock Pistol / Twin Pistols (2)
      const pistolGroup = new THREE.Group();
      pistolGroup.position.set(2.4, 0, 0);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 0.4), new THREE.MeshStandardMaterial({ color: 0x5c381f }));
      const pBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.5, 6), goldMat);
      pBarrel.rotation.z = Math.PI / 2;
      pBarrel.position.set(1.3, 0.2, 0);
      pistolGroup.add(stock, pBarrel);
      pistolGroup.visible = false;
      weaponArm.add(pistolGroup);

      // Long Musket / Baker Sniper Rifle (3 & 4)
      const rifleGroup = new THREE.Group();
      rifleGroup.position.set(2.2, 0, 0);
      const rStock = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 0.42), new THREE.MeshStandardMaterial({ color: 0x4b2c16 }));
      rStock.position.set(1.8, 0, 0);
      const rBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 6), new THREE.MeshStandardMaterial({ color: 0x3a404a, metalness: 0.85, roughness: 0.25 }));
      rBarrel.rotation.z = Math.PI / 2;
      rBarrel.position.set(3.2, 0.28, 0);
      const rScope = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.4, 6), goldMat);
      rScope.rotation.z = Math.PI / 2;
      rScope.position.set(1.8, 0.65, 0);
      rifleGroup.add(rStock, rBarrel, rScope);
      rifleGroup.visible = false;
      weaponArm.add(rifleGroup);

      // Hand Grenade (6)
      const grenadeGroup = new THREE.Group();
      grenadeGroup.position.set(2.4, 0, 0);
      const bomb = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), new THREE.MeshStandardMaterial({ color: 0x202228, metalness: 0.6 }));
      const fuse = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff8822 }));
      fuse.position.set(0.2, 0.65, 0);
      grenadeGroup.add(bomb, fuse);
      grenadeGroup.visible = false;
      weaponArm.add(grenadeGroup);

      // Steel Parry Shield Glint
      const parryShield = new THREE.Mesh(
        new THREE.RingGeometry(3.2, 4.2, 20),
        new THREE.MeshBasicMaterial({ color: 0x8ce4ff, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
      );
      parryShield.rotation.y = Math.PI / 2;
      parryShield.position.set(3.8, 3.2, 0);
      parryShield.visible = false;
      riderGroup.add(parryShield);

      riderGroup.add(weaponArm);

      return {
        root,
        mountGroup,
        horseMeshes: [barrel, chest, rump, blanketTrim, blanket, saddle, neckGroup, tailPivot, ...legs],
        neckGroup,
        tailPivot,
        legs,
        riderGroup,
        weaponArm,
        saberGroup,
        scimitarGroup,
        pistolGroup,
        rifleGroup,
        grenadeGroup,
        parryShield,
        aura
      };
    }

    _buildWeatherParticles() {
      // Dynamic Swaying 3D Grass Tufts Pool (carpet around Hero for next-gen ground detail!)
      if (this.engine.map.theme !== 'desert') {
        const GRASS_COUNT = 1200;
        const bladeGeo = new THREE.ConeGeometry(0.45, 3.2, 3);
        bladeGeo.translate(0, 1.6, 0);
        const bladeMat = new THREE.MeshStandardMaterial({
          color: this.engine.map.theme === 'winter' ? 0x899488 : this.engine.map.theme === 'autumn' ? 0x857f3e : 0x457834,
          roughness: 0.85
        });
        this.grassMesh = new THREE.InstancedMesh(bladeGeo, bladeMat, GRASS_COUNT);
        this.grassMesh.frustumCulled = false;
        this.grassOffsets = [];
        for (let i = 0; i < GRASS_COUNT; i++) {
          this.grassOffsets.push({
            ox: ((i * 73) % 240) - 120 + (Math.random() - 0.5) * 8,
            oz: ((i * 137) % 240) - 120 + (Math.random() - 0.5) * 8,
            sc: 0.7 + (i % 5) * 0.22
          });
        }
        this.scene.add(this.grassMesh);
      }
      const w = this.engine.weather;
      if (w !== 'rain' && w !== 'snow') return;
      const count = w === 'rain' ? 750 : 500;
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 420;
        positions[i * 3 + 1] = Math.random() * 140;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 420;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: w === 'rain' ? 0xbcd4eb : 0xffffff,
        size: w === 'rain' ? 1.4 : 2.1,
        transparent: true,
        opacity: w === 'rain' ? 0.52 : 0.78
      });
      this.weatherSystem = new THREE.Points(geo, mat);
      this.scene.add(this.weatherSystem);
    }

    // Raycast Aim Target from Screen Center (for GTA Shoot/Artillery) or Mouse Click
    getAimWorldPoint(screenNdcX = 0, screenNdcY = 0) {
      this.raycaster.setFromCamera(new THREE.Vector2(screenNdcX, screenNdcY), this.camera);

      // Priority 1: Direct hit on any enemy 3D hero hitbox under the reticle!
      const enemyRoots = [];
      (this.engine.units || []).forEach((u) => {
        if (u.isHero && u.team !== this.viewTeam && u.state !== 'destroyed') {
          const rig = this.heroRigs.get(u.id);
          if (rig && rig.root && rig.root.visible) enemyRoots.push(rig.root);
        }
      });
      if (enemyRoots.length > 0) {
        const heroHits = this.raycaster.intersectObjects(enemyRoots, true);
        if (heroHits.length > 0 && heroHits[0].distance <= 950) {
          return { x: heroHits[0].point.x, y: heroHits[0].point.z, hit3D: heroHits[0].point };
        }
      }

      // Priority 2: Terrain hit within reasonable tactical horizon
      if (this.terrainMesh) {
        const hits = this.raycaster.intersectObject(this.terrainMesh);
        if (hits.length > 0 && hits[0].distance <= 950) {
          return { x: hits[0].point.x, y: hits[0].point.z, hit3D: hits[0].point };
        }
      }

      // Priority 3: Ground plane ONLY if ray points forward/downward; otherwise project straight ahead along ray (prevents shooting behind at 0,0!)
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const pt = new THREE.Vector3();
      const hitPlane = this.raycaster.ray.intersectPlane(plane, pt);
      if (hitPlane && pt.distanceTo(this.raycaster.ray.origin) <= 900) {
        return { x: pt.x, y: pt.z, hit3D: pt };
      }

      pt.copy(this.raycaster.ray.origin).addScaledVector(this.raycaster.ray.direction, 320);
      return { x: pt.x, y: pt.z, hit3D: pt };
    }

    screenToWorld(sx, sy) {
      const rect = this.canvas.getBoundingClientRect();
      const ndcX = ((sx - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((sy - rect.top) / rect.height) * 2 + 1;
      return this.getAimWorldPoint(ndcX, ndcY);
    }

    render() {
      const dt = Math.min(0.05, this.clock.getDelta());
      this.animTime += dt;

      this._updateCameraAndShadows(dt);
      this._updateInstancedArmies(dt);
      this._updateHeroMeshes(dt);
      this._updateDynamicEffects(dt);
      this._updateWeather(dt);

      this.renderer.render(this.scene, this.camera);
    }

    _updateCameraAndShadows(dt) {
      const hero = this.engine.getHero ? this.engine.getHero(this.viewTeam) : null;

      if (this.cameraMode === 'tps' && hero) {
        // GTA 6 / RDR2 Over-the-Shoulder Third-Person Action Camera!
        const targetDist = this.aiming ? 22 : 44 + Math.min(8, (hero.currentSpeed || 0) * 0.05);
        this.camDist += (targetDist - this.camDist) * Math.min(1, 11 * dt);
        const equippedWeapon = (window.NG && NG.WEAPONS)
          ? NG.WEAPONS.find(w => w.id === (hero.weaponId || 'saber'))
          : null;
        const aimFov = (equippedWeapon && equippedWeapon.fovZoom) ? equippedWeapon.fovZoom : 42;
        const targetFov = this.aiming ? aimFov : 58 + Math.min(6, (hero.currentSpeed || 0) * 0.035);
        if (Math.abs(this.camera.fov - targetFov) > 0.1) {
          this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, 10 * dt);
          this.camera.updateProjectionMatrix();
        }

        const heroGround = this.getTerrainY(hero.x, hero.y) + (hero.jumpY || 0);
        // Right shoulder offset perpendicular to camYaw
        const shoulderOffset = this.aiming ? 6.8 : 8.5;
        const rightX = -Math.sin(this.camYaw) * shoulderOffset;
        const rightZ = Math.cos(this.camYaw) * shoulderOffset;

        const horizDist = Math.cos(this.camPitch) * this.camDist;
        const vertHeight = Math.sin(this.camPitch) * this.camDist + (this.aiming ? 12.5 : 14.5);

        const desiredX = hero.x - Math.cos(this.camYaw) * horizDist + rightX;
        const desiredZ = hero.y - Math.sin(this.camYaw) * horizDist + rightZ;
        const minTerrainY = this.getTerrainY(desiredX, desiredZ) + 4.5;
        const desiredY = Math.max(minTerrainY, heroGround + vertHeight);

        this.camera.position.lerp(new THREE.Vector3(desiredX, desiredY, desiredZ), Math.min(1, 16 * dt));

        const lookDist = 140;
        const lookX = hero.x + Math.cos(this.camYaw) * lookDist + rightX;
        const lookZ = hero.y + Math.sin(this.camYaw) * lookDist + rightZ;
        const lookY = heroGround + 11.5 - Math.sin(this.camPitch) * 65;
        this.camera.lookAt(lookX, lookY, lookZ);
      } else {
        // Tactical 3D Eagle-Eye Camera
        if (Math.abs(this.camera.fov - 52) > 0.2) {
          this.camera.fov = 52;
          this.camera.updateProjectionMatrix();
        }
        const tx = this.tacticalTarget.x;
        const tz = this.tacticalTarget.z;
        const ty = this.getTerrainY(tx, tz);
        const dist = this.tacticalTarget.dist;
        const desired = new THREE.Vector3(tx, ty + dist * 0.92, tz + dist * 0.62);
        this.camera.position.lerp(desired, Math.min(1, 9 * dt));
        this.camera.lookAt(tx, ty, tz);
      }

      // Move Shadow Light centered near focus for crisp high-res local shadows!
      const focusX = hero && this.cameraMode === 'tps' ? hero.x : this.tacticalTarget.x;
      const focusZ = hero && this.cameraMode === 'tps' ? hero.y : this.tacticalTarget.z;
      this.sunLight.position.set(focusX + 180, 260, focusZ - 140);
      this.sunLight.target.position.set(focusX, 0, focusZ);
      this.sunLight.target.updateMatrixWorld();
    }

    _updateInstancedArmies(dt) {
      let infIdx = 0;
      let cavIdx = 0;
      let gunIdx = 0;
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();

      for (const u of this.engine.units) {
        const flagObj = this.unitFlags.get(u.id);
        if (u.state === 'destroyed') {
          if (flagObj) flagObj.group.visible = false;
          continue;
        }
        if (u.isHero) continue;

        const baseY = this.getTerrainY(u.x, u.y);
        if (flagObj) {
          flagObj.group.visible = true;
          flagObj.group.position.set(u.x, baseY, u.y);
          flagObj.flagMesh.rotation.y = Math.sin(this.animTime * 4.5 + u.x * 0.1) * 0.22;
          flagObj.selMesh.visible = this.selectedIds.includes(u.id);
        }

        const aliveRatio = Math.max(0.15, u.hp / u.maxHp);
        const count = Math.max(1, Math.round(u.soldierCount * aliveRatio));
        const isMoving = u.state === 'moving' || u.state === 'charging' || u.state === 'routing';
        const cos = Math.cos(u.facing);
        const sin = Math.sin(u.facing);

        if (u.category === 'artillery') {
          const guns = Math.max(1, Math.round(4 * (u.hp / u.maxHp)));
          for (let i = 0; i < guns && gunIdx < 60; i++) {
            const sy = (i - (guns - 1) / 2) * 14;
            const gx = u.x - sin * sy;
            const gz = u.y + cos * sy;
            const gy = this.getTerrainY(gx, gz);

            dummy.position.set(gx, gy + 2.4, gz);
            dummy.rotation.set(0, -u.facing + Math.PI / 2, Math.PI / 2);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            this.gunBarrelPool.setMatrixAt(gunIdx, dummy.matrix);

            dummy.rotation.set(0, -u.facing, 0);
            dummy.position.set(gx, gy + 1.8, gz);
            dummy.updateMatrix();
            this.gunWheelPool.setMatrixAt(gunIdx, dummy.matrix);
            gunIdx++;
          }
          continue;
        }

        if (u.category === 'cavalry') {
          const cols = u.formation === 'line' ? 7 : 4;
          const rows = Math.max(1, Math.ceil(count / cols));
          const hCol = u.def.horseColor || '#4a3126';
          const cCol = u.def.coatColor || '#1a2f57';
          for (let i = 0; i < count && cavIdx < 280; i++) {
            const r = Math.floor(i / cols);
            const c = i % cols;
            const wedgeShift = u.formation === 'wedge' ? -Math.abs(c - (cols - 1) / 2) * 4.5 : 0;
            const lx = ((rows - 1) / 2 - r) * 11 + wedgeShift;
            const lz = (c - (cols - 1) / 2) * 9.5;
            const wx = u.x + lx * cos - lz * sin;
            const wz = u.y + lx * sin + lz * cos;
            const bob = isMoving ? Math.abs(Math.sin(this.animTime * 11 + i)) * 1.1 : 0;
            const wy = this.getTerrainY(wx, wz) + bob;

            dummy.position.set(wx, wy + 3.2, wz);
            dummy.rotation.set(0, -u.facing, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            this.cavHorsePool.setMatrixAt(cavIdx, dummy.matrix);
            color.set(hCol);
            this.cavHorsePool.setColorAt(cavIdx, color);

            dummy.position.set(wx, wy + 6.8, wz);
            dummy.updateMatrix();
            this.cavRiderPool.setMatrixAt(cavIdx, dummy.matrix);
            color.set(cCol);
            this.cavRiderPool.setColorAt(cavIdx, color);
            cavIdx++;
          }
          continue;
        }

        // Infantry / Skirmishers in Line, Column, Square, or Skirmish!
        const coatCol = u.def.coatColor || '#1e3d73';
        const hatCol = u.def.hatType === 'bearskin' ? '#101014' : u.def.hatType === 'turban' ? '#f4ebd9' : '#1b1d24';
        const cols = u.formation === 'column' ? 4 : u.formation === 'skirmish' ? 7 : 10;
        const rows = Math.max(1, Math.ceil(count / cols));

        for (let i = 0; i < count && infIdx < 1100; i++) {
          let lx = 0;
          let lz = 0;
          if (u.formation === 'square') {
            const side = 19;
            const edge = i % 4;
            const t = ((Math.floor(i / 4) + 0.5) / Math.max(1, Math.ceil(count / 4)) - 0.5) * 2 * side;
            if (edge === 0) { lx = side; lz = t; }
            else if (edge === 1) { lx = -side; lz = t; }
            else if (edge === 2) { lx = t; lz = side; }
            else { lx = t; lz = -side; }
          } else {
            const r = Math.floor(i / cols);
            const c = i % cols;
            const sxStep = u.formation === 'skirmish' ? 8.5 : 6.4;
            const szStep = u.formation === 'skirmish' ? 10 : 6.2;
            const jx = u.formation === 'skirmish' ? ((i * 17) % 5) - 2 : 0;
            const jz = u.formation === 'skirmish' ? ((i * 23) % 5) - 2 : 0;
            lx = ((rows - 1) / 2 - r) * sxStep + jx;
            lz = (c - (cols - 1) / 2) * szStep + jz;
          }

          const wx = u.x + lx * cos - lz * sin;
          const wz = u.y + lx * sin + lz * cos;
          const stride = isMoving ? Math.abs(Math.sin(this.animTime * 9 + i * 0.6)) * 0.7 : 0;
          const wy = this.getTerrainY(wx, wz) + stride;

          // Body
          dummy.position.set(wx, wy + 2.4, wz);
          dummy.rotation.set(0, -u.facing, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          this.infBodyPool.setMatrixAt(infIdx, dummy.matrix);
          color.set(coatCol);
          this.infBodyPool.setColorAt(infIdx, color);

          // Head & Shako/Bearskin
          dummy.position.set(wx, wy + 5.7, wz);
          dummy.scale.set(1, u.def.hatType === 'bearskin' ? 1.45 : 1.0, 1);
          dummy.updateMatrix();
          this.infHeadPool.setMatrixAt(infIdx, dummy.matrix);
          color.set(hatCol);
          this.infHeadPool.setColorAt(infIdx, color);

          // Musket & Bayonet
          dummy.position.set(wx + cos * 2.2, wy + (u.state === 'firing' ? 3.9 : 3.2), wz + sin * 2.2);
          dummy.rotation.set(0, -u.facing, u.state === 'firing' ? 0 : 0.45);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          this.infMusketPool.setMatrixAt(infIdx, dummy.matrix);

          infIdx++;
        }
      }

      this.infBodyPool.count = infIdx;
      this.infHeadPool.count = infIdx;
      this.infMusketPool.count = infIdx;
      this.cavHorsePool.count = cavIdx;
      this.cavRiderPool.count = cavIdx;
      this.gunBarrelPool.count = gunIdx;
      this.gunWheelPool.count = gunIdx;

      [
        this.infBodyPool, this.infHeadPool, this.infMusketPool,
        this.cavHorsePool, this.cavRiderPool,
        this.gunBarrelPool, this.gunWheelPool
      ].forEach((m) => {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      });
    }

    _updateHeroMeshes(dt) {
      // Detect every fresh saber/scimitar slash trigger reliably by monotonic ID
      const arcs = this.engine.slashArcs || [];
      for (let i = 0; i < arcs.length; i++) {
        const arc = arcs[i];
        if (arc && (arc.id || 0) > this.lastSeenSlashId) {
          this.lastSeenSlashId = arc.id;
          this.heroSlashAnim[arc.team] = 0.28;
        }
      }

      [0, 1].forEach((t) => {
        if (this.heroSlashAnim[t] > 0) this.heroSlashAnim[t] = Math.max(0, this.heroSlashAnim[t] - dt);
      });

      this.engine.units.filter((u) => u.isHero).forEach((u) => {
        const rig = this.heroRigs.get(u.id);
        if (!rig) return;
        if (u.state === 'destroyed') {
          rig.root.visible = false;
          return;
        }
        rig.root.visible = true;

        const baseY = this.getTerrainY(u.x, u.y);
        const spd = u.currentSpeed || Math.hypot(u.vx || 0, u.vy || 0);
        const gallopRate = spd > 100 ? 15 : 8.5;
        const bob = (spd > 8 && (u.jumpY || 0) <= 0.1) ? Math.abs(Math.sin(this.animTime * gallopRate)) * 0.9 : 0;

        if (rig.aura) {
          if (u.aiWindup) {
            const wScale = 1.2 + Math.sin(this.animTime * 18) * 0.22;
            rig.aura.scale.set(wScale, wScale, wScale);
            rig.aura.material.color.setHex(0xff5a36);
            rig.aura.material.opacity = 0.95;
          } else if (u.imperialBuffTimer > 0) {
            const bScale = 1.45 + Math.sin(this.animTime * 8) * 0.2;
            rig.aura.scale.set(bScale, bScale, bScale);
            rig.aura.material.color.setHex(0xffe875);
            rig.aura.material.opacity = 0.92;
          } else {
            rig.aura.scale.set(1, 1, 1);
            rig.aura.material.color.setHex(u.team === 0 ? 0xffd85e : 0xe55353);
            rig.aura.material.opacity = 0.72;
          }
        }

        const isMounted = u.mounted !== false;
        rig.horseMeshes.forEach((hm) => { hm.visible = isMounted; });
        rig.riderGroup.position.y = isMounted ? 7.2 : 2.1;

        rig.root.position.set(u.x, baseY + (u.jumpY || 0) + bob, u.y);
        rig.mountGroup.rotation.y = -u.facing;
        rig.mountGroup.rotation.x = isMounted ? -(u.leanAngle || 0) : 0;
        rig.mountGroup.rotation.z = (u.jumpY || 0) > 1 ? 0.18 : 0;

        // Animated 4-legged gallop & neck bob
        if (isMounted && (u.jumpY || 0) > 1) {
          rig.legs[0].rotation.z = 0.75;
          rig.legs[1].rotation.z = 0.65;
          rig.legs[2].rotation.z = -0.65;
          rig.legs[3].rotation.z = -0.75;
        } else if (isMounted && spd > 6) {
          const p = this.animTime * gallopRate;
          rig.legs[0].rotation.z = Math.sin(p) * 0.65;
          rig.legs[1].rotation.z = Math.sin(p + 0.5) * 0.65;
          rig.legs[2].rotation.z = Math.sin(p + Math.PI) * 0.65;
          rig.legs[3].rotation.z = Math.sin(p + Math.PI + 0.5) * 0.65;
          rig.neckGroup.rotation.z = Math.sin(p) * 0.08;
          rig.tailPivot.rotation.z = Math.sin(p * 1.2) * 0.25 - 0.15;
        } else if (isMounted) {
          rig.legs.forEach((l) => (l.rotation.z *= 0.8));
          rig.neckGroup.rotation.z = Math.sin(this.animTime * 2) * 0.03;
          rig.tailPivot.rotation.z = Math.sin(this.animTime * 2.5) * 0.08;
        }

        // Weapon Arm: 6 Distinct Weapons + Parry Shield + Aiming Pose!
        const slashT = this.heroSlashAnim[u.team] || 0;
        const wId = u.weaponId || 'saber';
        rig.saberGroup.visible = wId === 'saber';
        rig.scimitarGroup.visible = wId === 'scimitar';
        rig.pistolGroup.visible = wId === 'dualpistol';
        rig.rifleGroup.visible = wId === 'musket' || wId === 'rifle';
        rig.grenadeGroup.visible = wId === 'grenade';
        rig.parryShield.visible = !!u.parrying;

        const isGunAim = (wId === 'dualpistol' || wId === 'musket' || wId === 'rifle' || wId === 'grenade') && ((u.team === this.viewTeam && this.aiming) || u.aiming);

        if (slashT > 0) {
          const swingProgress = 1 - slashT / 0.28;
          rig.weaponArm.rotation.y = (swingProgress - 0.5) * 2.5;
          rig.weaponArm.rotation.z = -0.25;
        } else if (u.parrying) {
          rig.weaponArm.rotation.y = 1.25;
          rig.weaponArm.rotation.z = 0.72;
        } else if (isGunAim) {
          rig.weaponArm.rotation.y = 0;
          rig.weaponArm.rotation.z = u.team === this.viewTeam ? -this.camPitch * 0.9 + 0.12 : 0.1;
        } else {
          rig.weaponArm.rotation.y = 0.25;
          rig.weaponArm.rotation.z = 0.45 + Math.sin(this.animTime * 3) * 0.05;
        }

        // Unhorsed flash
        rig.riderGroup.visible = (u.heroWoundedTimer || 0) <= 0;
      });
    }

    _updateDynamicEffects(dt) {
      // Objective ring ownership colors
      (this.engine.objectives || []).forEach((obj, idx) => {
        const ref = this.objectiveRings[idx];
        if (!ref) return;
        const hex = obj.owner === 0 ? 0x3b82f6 : obj.owner === 1 ? 0xef4444 : 0xd4af37;
        ref.ringMat.color.setHex(hex);
        ref.bannerMat.color.setHex(hex);
      });

      // Projectiles & Dynamic Muzzle Flash Light
      let activeFlash = false;
      while (this.projMeshes.length < this.engine.projectiles.length) {
        const pm = new THREE.Mesh(
          new THREE.SphereGeometry(1.1, 6, 6),
          new THREE.MeshBasicMaterial({ color: 0xffd566 })
        );
        this.scene.add(pm);
        this.projMeshes.push(pm);
      }
      this.projMeshes.forEach((pm, i) => {
        const p = this.engine.projectiles[i];
        if (!p) {
          pm.visible = false;
          return;
        }
        pm.visible = true;
        const gy = this.getTerrainY(p.x, p.y);
        let py = gy + (p.type === 'pistol' ? 10 : 6);
        if (p.type === 'grenade' && p.maxLife) {
          const prog = 1 - Math.max(0, p.life / p.maxLife);
          py = gy + 6 + Math.sin(prog * Math.PI) * 32;
        }
        pm.position.set(p.x, py, p.y);
        pm.material.color.setHex(
          p.type === 'grapeshot' ? 0xff8828 : (p.type === 'roundshot' || p.type === 'grenade' ? 0x202024 : 0xffe488)
        );
        const s = p.type === 'grenade' ? 1.85 : p.type === 'roundshot' ? 1.5 : p.type === 'grapeshot' ? 1.38 : 0.85;
        pm.scale.set(s, s, s);
        if ((p.type === 'pistol' || p.type === 'grapeshot') && !activeFlash) {
          this.muzzleLight.position.set(p.x, py + 2, p.y);
          this.muzzleLight.intensity = p.type === 'grapeshot' ? 4.4 : 3.2;
          activeFlash = true;
        }
      });

      // Smoke, Sparks & 3D Fireball Explosions
      const pts = this.engine.particles || [];
      while (this.smokeMeshes.length < Math.min(90, pts.length)) {
        const sm = new THREE.Mesh(
          new THREE.SphereGeometry(1, 7, 6),
          new THREE.MeshStandardMaterial({ color: 0xe8e4dc, transparent: true, opacity: 0.55, roughness: 1 })
        );
        this.scene.add(sm);
        this.smokeMeshes.push(sm);
      }
      this.smokeMeshes.forEach((sm, i) => {
        const pt = pts[i];
        if (!pt) {
          sm.visible = false;
          return;
        }
        sm.visible = true;
        const gy = this.getTerrainY(pt.x, pt.y);
        const lifeRatio = Math.max(0.05, pt.life / pt.maxLife);
        if (pt.type === 'sunburst') {
          sm.position.set(pt.x, gy + 12, pt.y);
          const srad = 18 + (1 - lifeRatio) * 95;
          sm.scale.set(srad, srad * 0.48, srad);
          sm.material.color.set('#ffe066');
          sm.material.emissive.set('#ffbb22');
          sm.material.emissiveIntensity = lifeRatio * 2.6;
          sm.material.opacity = lifeRatio * 0.62;
          if (!activeFlash) {
            this.muzzleLight.position.set(pt.x, gy + 32, pt.y);
            this.muzzleLight.intensity = 6.5 * lifeRatio;
            activeFlash = true;
          }
        } else if (pt.type === 'fireball') {
          sm.position.set(pt.x, gy + 8 + (1 - lifeRatio) * 10, pt.y);
          const brad = 10 + (1 - lifeRatio) * 38;
          sm.scale.set(brad, brad, brad);
          sm.material.color.set('#ff6a18');
          sm.material.emissive.set('#ff5500');
          sm.material.emissiveIntensity = lifeRatio * 2.2;
          sm.material.opacity = lifeRatio * 0.85;
          if (!activeFlash) {
            this.muzzleLight.position.set(pt.x, gy + 24, pt.y);
            this.muzzleLight.intensity = 5.5 * lifeRatio;
            activeFlash = true;
          }
        } else {
          sm.position.set(pt.x, gy + 5 + (1 - lifeRatio) * 14, pt.y);
          const rad = pt.type === 'smoke' ? pt.r * 0.9 : 1.1;
          sm.scale.set(rad, rad, rad);
          sm.material.color.set(pt.type === 'spark' ? '#ffcc55' : '#e6e2da');
          sm.material.emissive.set('#000000');
          sm.material.emissiveIntensity = 0;
          sm.material.opacity = lifeRatio * (pt.type === 'smoke' ? 0.45 : 0.85);
        }
      });
      if (!activeFlash && this.muzzleLight) {
        this.muzzleLight.intensity = Math.max(0, this.muzzleLight.intensity - dt * 22);
      }

      // 3D Saber Slash Arc Trails
      const arcs = this.engine.slashArcs || [];
      while (this.slashEffects.length < arcs.length) {
        const arcGeo = new THREE.RingGeometry(10, 19, 16, 1, -0.9, 1.8);
        arcGeo.rotateX(-Math.PI / 2);
        const arcMesh = new THREE.Mesh(
          arcGeo,
          new THREE.MeshBasicMaterial({ color: 0xffe885, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
        );
        this.scene.add(arcMesh);
        this.slashEffects.push(arcMesh);
      }
      this.slashEffects.forEach((m, i) => {
        const a = arcs[i];
        if (!a) { m.visible = false; return; }
        m.visible = true;
        const gy = this.getTerrainY(a.x, a.y);
        m.position.set(a.x, gy + 9.5, a.y);
        m.rotation.y = -a.angle;
        m.material.opacity = Math.max(0, a.life / a.maxLife);
      });
    }

    _updateWeather(dt) {
      const hero = this.engine.getHero ? this.engine.getHero(this.viewTeam) : null;
      const cx = hero ? hero.x : 900;
      const cz = hero ? hero.y : 550;

      // Drift sky clouds lazily overhead
      if (this.cloudGroup) {
        this.cloudGroup.children.forEach((c, idx) => {
          c.position.x += (6 + (idx % 3) * 2) * dt;
          if (c.position.x > 2100) c.position.x = -250;
        });
      }

      // Snap swaying grass carpet around hero position & animate wind sway
      if (this.grassMesh && this.grassOffsets) {
        const snapX = Math.round(cx / 18) * 18;
        const snapZ = Math.round(cz / 18) * 18;
        const dummy = new THREE.Object3D();
        for (let i = 0; i < this.grassOffsets.length; i++) {
          const g = this.grassOffsets[i];
          const gx = snapX + g.ox;
          const gz = snapZ + g.oz;
          const riv = this.engine.getRiverState(gx, gz);
          if (riv.inWater || gx < 10 || gx > this.engine.map.width - 10 || gz < 10 || gz > this.engine.map.height - 10) {
            dummy.scale.set(0, 0, 0);
          } else {
            const gy = this.getTerrainY(gx, gz);
            dummy.position.set(gx, gy, gz);
            dummy.rotation.set(Math.sin(this.animTime * 2.3 + gx * 0.09) * 0.22, i * 0.5, Math.cos(this.animTime * 1.9 + gz * 0.09) * 0.16);
            dummy.scale.set(g.sc, g.sc, g.sc);
          }
          dummy.updateMatrix();
          this.grassMesh.setMatrixAt(i, dummy.matrix);
        }
        this.grassMesh.instanceMatrix.needsUpdate = true;
      }

      if (!this.weatherSystem) return;
      this.weatherSystem.position.set(cx, 0, cz);

      const pos = this.weatherSystem.geometry.attributes.position;
      const isRain = this.engine.weather === 'rain';
      const fallSpd = isRain ? 180 : 32;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - fallSpd * dt;
        let x = pos.getX(i) + (isRain ? -18 : 8) * dt;
        if (y < 0) y = 140;
        if (x < -210) x = 210;
        if (x > 210) x = -210;
        pos.setY(i, y);
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }

    dispose() {
      try {
        if (this.renderer.forceContextLoss) this.renderer.forceContextLoss();
        this.renderer.dispose();
      } catch (e) {}
    }
  }

  NG.BattleRenderer3D = BattleRenderer3D;
})(window);
