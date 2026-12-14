(function () {
  'use strict';

  const STORAGE_KEY = 'fju_exhibition_v8';
  const MEDIUM_LABELS = {
    pen: '原子筆畫 · Ballpoint Pen',
    marker: '麥克筆 · Marker',
    watercolor: '水彩 · Watercolor'
  };

  let state = loadState();
  let selectedArtistId = 'all';
  let selectedMedium = 'all';
  let currentModalWorkId = null;
  let artworkImageCache = new Map();
  let galleryApi = null;

  function cloneData(data) {
    return JSON.parse(JSON.stringify(data));
  }

  function loadState() {
    const base = cloneData(window.EXHIBITION_DATA);
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return base;
      const parsed = JSON.parse(saved);
      if (!parsed || !Array.isArray(parsed.artists)) return base;
      return {
        exhibition: Object.assign({}, base.exhibition, parsed.exhibition || {}),
        artists: parsed.artists
      };
    } catch (err) {
      return base;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Unable to save exhibition data to localStorage:', err);
    }
  }

  function getAllWorks() {
    const list = [];
    state.artists.forEach((artist) => {
      (artist.works || []).forEach((work) => {
        list.push({ work, artist });
      });
    });
    return list;
  }

  function findWorkById(workId) {
    for (const artist of state.artists) {
      const work = (artist.works || []).find((w) => w.id === workId);
      if (work) return { work, artist };
    }
    return null;
  }

  // Procedural medium-specific artwork generator when no image is uploaded
  function getWorkImageSrc(work, artist) {
    if (work.image && work.image.trim() !== '') {
      return work.image;
    }
    const cacheKey = `${work.id}|${work.mediumKey}|${work.title}|${(work.palette || []).join(',')}`;
    if (artworkImageCache.has(cacheKey)) {
      return artworkImageCache.get(cacheKey);
    }
    const dataUrl = generateArtworkDataUrl(work, artist);
    artworkImageCache.set(cacheKey, dataUrl);
    return dataUrl;
  }

  function seededRandom(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return function () {
      h += 0x6d2b79f5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generateArtworkDataUrl(work, artist) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    const rand = seededRandom(work.id + work.title);
    const pal = (work.palette && work.palette.length >= 4)
      ? work.palette
      : ['#2b3445', '#586e8a', '#9eb4cc', '#edf1f5'];

    // Paper background
    ctx.fillStyle = work.mediumKey === 'watercolor' ? '#faf8f3' : '#f4f2ed';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle paper grain
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.02)' : 'rgba(255,255,255,0.25)';
      ctx.fillRect(rand() * canvas.width, rand() * canvas.height, 2, 2);
    }

    if (work.mediumKey === 'pen') {
      // Ballpoint pen: fine cross-hatching, contour rings & architectural lines
      ctx.strokeStyle = pal[0];
      ctx.globalAlpha = 0.85;
      const cx = 200 + rand() * 240;
      const cy = 220 + rand() * 260;

      // Concentric organic contour lines
      for (let r = 24; r < 260; r += 9) {
        ctx.lineWidth = 0.8 + rand() * 0.9;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.12) {
          const wobble = Math.sin(a * 4 + r * 0.04) * 14 + Math.cos(a * 7) * 6;
          const x = cx + Math.cos(a) * (r + wobble);
          const y = cy + Math.sin(a) * (r * 1.15 + wobble);
          if (a === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Cross-hatching strokes
      ctx.strokeStyle = pal[1];
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 220; i++) {
        const x0 = 60 + rand() * 520;
        const y0 = 70 + rand() * 580;
        const len = 35 + rand() * 90;
        const angle = (rand() > 0.5 ? 0.65 : -0.65) + (rand() - 0.5) * 0.12;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + Math.cos(angle) * len, y0 + Math.sin(angle) * len);
        ctx.stroke();
      }
    } else if (work.mediumKey === 'marker') {
      // Marker: bold graphic color blocks, overlapping strokes & crisp highlights
      for (let i = 0; i < 14; i++) {
        ctx.save();
        ctx.translate(100 + rand() * 440, 110 + rand() * 520);
        ctx.rotate((rand() - 0.5) * 0.9);
        ctx.fillStyle = pal[i % 3];
        ctx.globalAlpha = 0.72;
        const w = 80 + rand() * 220;
        const h = 36 + rand() * 140;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.restore();
      }
      // Bold marker sweep strokes
      ctx.lineCap = 'butt';
      for (let i = 0; i < 12; i++) {
        ctx.strokeStyle = pal[(i + 1) % pal.length];
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 18 + rand() * 22;
        ctx.beginPath();
        const y = 90 + rand() * 560;
        ctx.moveTo(50 + rand() * 120, y);
        ctx.lineTo(420 + rand() * 160, y + (rand() - 0.5) * 140);
        ctx.stroke();
      }
      // Crisp white highlight lines
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const x = 90 + rand() * 460;
        const y = 120 + rand() * 500;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 90 + rand() * 110, y - 40 + rand() * 80);
        ctx.stroke();
      }
    } else {
      // Watercolor: soft layered translucent washes & organic blooms
      for (let i = 0; i < 18; i++) {
        const x = 80 + rand() * 480;
        const y = 100 + rand() * 520;
        const rad = 70 + rand() * 170;
        const grad = ctx.createRadialGradient(x, y, rad * 0.1, x, y, rad);
        const col = pal[i % 3];
        grad.addColorStop(0, col + '77');
        grad.addColorStop(0.65, col + '33');
        grad.addColorStop(1, col + '00');
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      // Delicate wet-edge pigment rings
      ctx.globalAlpha = 0.25;
      for (let i = 0; i < 8; i++) {
        ctx.strokeStyle = pal[i % 2];
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(
          140 + rand() * 360,
          160 + rand() * 420,
          50 + rand() * 120,
          40 + rand() * 100,
          rand() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
    }

    // Minimal exhibition label strip at bottom of placeholder
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillRect(32, 684, 576, 84);
    ctx.strokeStyle = 'rgba(30,31,34,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(32, 684, 576, 84);

    ctx.fillStyle = '#1e1f22';
    ctx.font = '600 22px "Noto Serif TC", serif';
    ctx.fillText(work.title, 52, 722);

    ctx.fillStyle = '#62666d';
    ctx.font = '15px "Noto Sans TC", sans-serif';
    ctx.fillText(`${artist.name}  ·  ${work.medium}  ·  ${work.size}`, 52, 750);

    return canvas.toDataURL('image/png');
  }

  function renderTexts() {
    const ex = state.exhibition;
    document.getElementById('hero-zh-title').textContent = ex.zhTitle;
    document.getElementById('hero-subtitle').textContent = ex.subtitle;
    document.getElementById('foreword-intro-text').textContent = ex.forewordIntro;
    document.getElementById('group-common-text').textContent = ex.groupCommonPoints;
  }

  function renderArtists() {
    const grid = document.getElementById('artists-grid');
    grid.innerHTML = '';

    state.artists.forEach((artist, idx) => {
      const card = document.createElement('article');
      card.className = 'artist-card' + (selectedArtistId === artist.id ? ' is-selected' : '');
      const mediums = Array.from(new Set((artist.works || []).map((w) => w.medium))).join(' / ');

      const avatarHtml = artist.avatar
        ? `<img src="${escapeAttr(artist.avatar)}" alt="${escapeAttr(artist.name)}" loading="lazy" />`
        : escapeHtml(artist.name.slice(0, 1));

      card.innerHTML = `
        <div class="artist-card-head">
          <div class="artist-avatar" style="background:${artist.accent || '#4f6d9a'}">${avatarHtml}</div>
          <div>
            <div class="artist-name">${escapeHtml(artist.name)}</div>
            <div class="artist-en">${escapeHtml(artist.enName || '')}</div>
          </div>
        </div>
        <div class="artist-role">${escapeHtml(artist.role || '')}</div>
        <p class="artist-bio">${escapeHtml(artist.bio || '')}</p>
        <div class="artist-card-foot">
          <span class="artist-work-count">${(artist.works || []).length} 件作品 · ${escapeHtml(mediums)}</span>
          <span class="artist-filter-link">${selectedArtistId === artist.id ? '已篩選 ✓' : '查看作品 →'}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        selectedArtistId = selectedArtistId === artist.id ? 'all' : artist.id;
        renderArtists();
        renderArtworks();
        if (selectedArtistId !== 'all') {
          document.getElementById('artworks').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });

      grid.appendChild(card);
    });
  }

  function renderArtworks() {
    const grid = document.getElementById('artworks-grid');
    const chip = document.getElementById('active-artist-chip');
    const chipName = document.getElementById('active-artist-name');

    if (selectedArtistId === 'all') {
      chip.classList.add('hidden');
    } else {
      const artist = state.artists.find((a) => a.id === selectedArtistId);
      chip.classList.remove('hidden');
      chipName.textContent = artist ? artist.name : '';
    }

    const items = getAllWorks().filter(({ work, artist }) => {
      const matchMedium = selectedMedium === 'all' || work.mediumKey === selectedMedium;
      const matchArtist = selectedArtistId === 'all' || artist.id === selectedArtistId;
      return matchMedium && matchArtist;
    });

    grid.innerHTML = '';
    if (items.length === 0) {
      grid.innerHTML = '<p style="color:#62666d;grid-column:1/-1;text-align:center;padding:40px 0;">此篩選條件下尚無作品。</p>';
      return;
    }

    items.forEach(({ work, artist }) => {
      const card = document.createElement('article');
      card.className = 'work-card';
      const imgSrc = getWorkImageSrc(work, artist);

      card.innerHTML = `
        <div class="work-thumb-wrap">
          <img src="${imgSrc}" alt="${escapeHtml(work.title)}" loading="lazy" />
          <span class="work-medium-badge" data-medium="${escapeAttr(work.mediumKey)}">${escapeHtml(work.medium)}</span>
          <span class="work-zoom-hint">🔍 點擊放大賞析</span>
        </div>
        <div class="work-body">
          <div class="work-title-row">
            <h3>${escapeHtml(work.title)}</h3>
            <span class="work-size">${escapeHtml(work.size || '')}</span>
          </div>
          <div class="work-author-row">
            ${artist.avatar ? `<img class="work-author-avatar" src="${escapeAttr(artist.avatar)}" alt="${escapeAttr(artist.name)}" loading="lazy" />` : ''}
            <span class="work-author-name">作者：<strong>${escapeHtml(artist.name)}</strong></span>
          </div>
          <div class="work-field">
            <span class="work-field-label">作品說明</span>
            <p>${escapeHtml(work.description || '')}</p>
          </div>
          <div class="work-card-actions">
            <button type="button" class="work-btn-link js-open-modal">🔍 放大賞析</button>
            <button type="button" class="work-btn-link js-jump-3d">🏛️ 前往 3D 展牆 →</button>
          </div>
        </div>
      `;

      card.querySelector('.work-thumb-wrap').addEventListener('click', () => openArtworkModal(work.id));
      card.querySelector('.js-open-modal').addEventListener('click', () => openArtworkModal(work.id));
      card.querySelector('.js-jump-3d').addEventListener('click', () => {
        document.getElementById('virtual-gallery').scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (galleryApi) {
          setTimeout(() => galleryApi.focusArtwork(work.id, true), 450);
        }
      });
      grid.appendChild(card);
    });
  }

  function openArtworkModal(workId) {
    const found = findWorkById(workId);
    if (!found) return;
    const { work, artist } = found;
    currentModalWorkId = workId;

    document.getElementById('modal-art-img').src = getWorkImageSrc(work, artist);
    document.getElementById('modal-art-medium').textContent = MEDIUM_LABELS[work.mediumKey] || work.medium;
    document.getElementById('modal-art-title').textContent = work.title;
    document.getElementById('modal-art-meta').textContent = `${work.year || ''} · ${work.size || ''}`;
    document.getElementById('modal-art-desc').textContent = work.description || '';
    document.getElementById('modal-artist-name').textContent = `${artist.name} (${artist.enName || ''})`;
    document.getElementById('modal-artist-role').textContent = artist.role || '';
    document.getElementById('modal-artist-bio').textContent = artist.bio || '';

    document.getElementById('artwork-modal').classList.remove('hidden');
  }

  function closeArtworkModal() {
    document.getElementById('artwork-modal').classList.add('hidden');
  }

  // Curator Editor Modal
  function openCuratorModal() {
    const select = document.getElementById('curator-artist-select');
    select.innerHTML = '';
    state.artists.forEach((artist, i) => {
      const opt = document.createElement('option');
      opt.value = artist.id;
      opt.textContent = `0${i + 1} · ${artist.name}`;
      select.appendChild(opt);
    });
    populateCuratorFields(select.value);
    document.getElementById('curator-modal').classList.remove('hidden');
  }

  function populateCuratorFields(artistId) {
    const artist = state.artists.find((a) => a.id === artistId);
    if (!artist) return;

    document.getElementById('cur-artist-name').value = artist.name || '';
    document.getElementById('cur-artist-role').value = artist.role || '';
    document.getElementById('cur-artist-bio').value = artist.bio || '';

    const worksList = document.getElementById('curator-works-list');
    worksList.innerHTML = '';

    (artist.works || []).forEach((work, idx) => {
      const box = document.createElement('div');
      box.className = 'curator-work-item';
      box.dataset.workId = work.id;
      box.innerHTML = `
        <h4>作品 ${idx + 1}（${escapeHtml(work.id)}）</h4>
        <div class="curator-row">
          <div class="curator-field">
            <label>作品名稱</label>
            <input type="text" class="cur-w-title" value="${escapeAttr(work.title)}" />
          </div>
          <div class="curator-field">
            <label>媒材分類</label>
            <select class="cur-w-medium">
              <option value="pen" ${work.mediumKey === 'pen' ? 'selected' : ''}>原子筆畫</option>
              <option value="marker" ${work.mediumKey === 'marker' ? 'selected' : ''}>麥克筆</option>
              <option value="watercolor" ${work.mediumKey === 'watercolor' ? 'selected' : ''}>水彩</option>
            </select>
          </div>
        </div>
        <div class="curator-row">
          <div class="curator-field">
            <label>尺寸</label>
            <input type="text" class="cur-w-size" value="${escapeAttr(work.size || '')}" />
          </div>
          <div class="curator-field">
            <label>上傳作品圖檔（選填，覆蓋預設視覺）</label>
            <input type="file" class="cur-w-file" accept="image/*" />
          </div>
        </div>
        <div class="curator-field">
          <label>作品說明</label>
          <textarea rows="3" class="cur-w-desc">${escapeHtml(work.description || '')}</textarea>
        </div>
      `;

      const fileInput = box.querySelector('.cur-w-file');
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          work.image = reader.result;
        };
        reader.readAsDataURL(file);
      });

      worksList.appendChild(box);
    });
  }

  function saveCuratorChanges() {
    const artistId = document.getElementById('curator-artist-select').value;
    const artist = state.artists.find((a) => a.id === artistId);
    if (!artist) return;

    artist.name = document.getElementById('cur-artist-name').value.trim() || artist.name;
    artist.role = document.getElementById('cur-artist-role').value.trim();
    artist.bio = document.getElementById('cur-artist-bio').value.trim();

    const boxes = document.querySelectorAll('#curator-works-list .curator-work-item');
    const keyToLabel = { pen: '原子筆畫', marker: '麥克筆', watercolor: '水彩' };
    boxes.forEach((box) => {
      const work = (artist.works || []).find((w) => w.id === box.dataset.workId);
      if (!work) return;
      work.title = box.querySelector('.cur-w-title').value.trim() || work.title;
      work.mediumKey = box.querySelector('.cur-w-medium').value;
      work.medium = keyToLabel[work.mediumKey] || '水彩';
      work.size = box.querySelector('.cur-w-size').value.trim();
      work.description = box.querySelector('.cur-w-desc').value.trim();
    });

    artworkImageCache.clear();
    saveState();
    renderArtists();
    renderArtworks();
    if (galleryApi) galleryApi.refreshTextures();
    document.getElementById('curator-modal').classList.add('hidden');
  }

  function exportExhibitionJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fju-exhibition-data.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  // =========================================================================
  // 3D Virtual Gallery (Three.js r128)
  // =========================================================================
  function initVirtualGallery() {
    const canvas = document.getElementById('gallery-3d-canvas');
    const stageWrap = document.getElementById('gallery-stage-wrap');
    if (!canvas || typeof THREE === 'undefined') return null;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (err) {
      console.warn('WebGL unavailable:', err);
      return null;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090a0e);
    scene.fog = new THREE.Fog(0x090a0e, 14, 38);

    const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 60);
    const player = {
      pos: new THREE.Vector3(0, 1.72, 7.5),
      yaw: 0,
      pitch: -0.02
    };
    let glideTarget = null;

    // Lighting: Dim moody "墨色微光" ambient + focused museum spotlights
    const hemiLight = new THREE.HemisphereLight(0x2a3347, 0x0b0a09, 0.22);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xdbeafe, 0.16);
    dirLight.position.set(4, 10, 4);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 28;
    dirLight.shadow.camera.left = -14;
    dirLight.shadow.camera.right = 14;
    dirLight.shadow.camera.top = 12;
    dirLight.shadow.camera.bottom = -12;
    scene.add(dirLight);

    // Central sculpture hero spotlight
    const centerSpot = new THREE.SpotLight(0xffe7c2, 2.4, 16, 0.48, 0.7, 1.3);
    centerSpot.position.set(0, 6.4, 1.4);
    centerSpot.target.position.set(0, 1.6, 0);
    scene.add(centerSpot);
    scene.add(centerSpot.target);

    // Room dimensions: 24m wide (X: -12..12), 30m deep (Z: -15..15), 6.8m high
    const ROOM_W = 24;
    const ROOM_D = 30;
    const ROOM_H = 6.8;

    // Procedural wood/terrazzo museum floor texture
    const floorTex = createFloorTexture();
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(8, 6);

    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_W, ROOM_D),
      new THREE.MeshStandardMaterial({ map: floorTex, color: 0x3b3835, roughness: 0.65, metalness: 0.08 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Walls (deep ink-charcoal museum plaster for "墨色微光")
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x181920, roughness: 0.92 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f1014, roughness: 0.7 });

    function addWall(w, h, x, y, z, ry) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = ry;
      mesh.receiveShadow = true;
      scene.add(mesh);

      // Baseboard trim
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 0.08), trimMat);
      base.position.set(x, 0.08, z);
      base.rotation.y = ry;
      scene.add(base);
    }

    addWall(ROOM_W, ROOM_H, 0, ROOM_H / 2, -ROOM_D / 2, 0); // North
    addWall(ROOM_W, ROOM_H, 0, ROOM_H / 2, ROOM_D / 2, Math.PI); // South
    addWall(ROOM_D, ROOM_H, -ROOM_W / 2, ROOM_H / 2, 0, Math.PI / 2); // West
    addWall(ROOM_D, ROOM_H, ROOM_W / 2, ROOM_H / 2, 0, -Math.PI / 2); // East

    // Ceiling & Dim Twilight Skylight
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_W, ROOM_D),
      new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.95 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = ROOM_H;
    scene.add(ceiling);

    const skylight = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 6),
      new THREE.MeshBasicMaterial({ color: 0x161b26 })
    );
    skylight.rotation.x = Math.PI / 2;
    skylight.position.set(0, ROOM_H - 0.02, 0);
    scene.add(skylight);

    // Skylight beams
    for (let bx = -4; bx <= 4; bx += 2) {
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.22, 6),
        new THREE.MeshStandardMaterial({ color: 0x1c1e26, roughness: 0.6 })
      );
      beam.position.set(bx, ROOM_H - 0.12, 0);
      scene.add(beam);
    }

    // Central Pedestal & FJU Applied Arts (AART) 3D Relief Sculpture
    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.15, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x1e2028, roughness: 0.55 })
    );
    pedestal.position.set(0, 0.575, 0);
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    function createAartReliefGroup() {
      const group = new THREE.Group();

      // Build AART vector silhouette matching FJU Applied Arts logo (frameless 3D sculpture)
      const s = new THREE.Shape();
      // Start at bottom-left of first A
      s.moveTo(-1.05, -0.38);
      s.lineTo(-1.05, 0.16);
      s.quadraticCurveTo(-1.05, 0.38, -0.82, 0.38);
      // Continuous top bar across A-A-R-T
      s.lineTo(1.06, 0.38);
      s.lineTo(1.06, 0.19);
      // T right overhang -> T stem
      s.lineTo(0.89, 0.19);
      s.lineTo(0.89, -0.38);
      s.lineTo(0.68, -0.38);
      s.lineTo(0.68, 0.19);
      // Gap between R and T
      s.lineTo(0.55, 0.19);
      // R right outer edge with subtle waist notch
      s.lineTo(0.55, 0.07);
      s.quadraticCurveTo(0.49, 0.03, 0.46, 0.01);
      s.quadraticCurveTo(0.54, -0.04, 0.55, -0.14);
      s.lineTo(0.55, -0.38);
      s.lineTo(0.35, -0.38);
      // Gap under R
      s.lineTo(0.35, -0.06);
      s.lineTo(0.20, -0.06);
      s.lineTo(0.20, -0.38);
      // Foot 3 (A2 right / R left)
      s.lineTo(0.00, -0.38);
      // Gap under 2nd A
      s.lineTo(0.00, -0.06);
      s.lineTo(-0.32, -0.06);
      s.lineTo(-0.32, -0.38);
      // Foot 2 (A1 right / A2 left)
      s.lineTo(-0.52, -0.38);
      // Gap under 1st A
      s.lineTo(-0.52, -0.06);
      s.lineTo(-0.84, -0.06);
      s.lineTo(-0.84, -0.38);
      s.closePath();

      // Arch hole 1 (first A)
      const h1 = new THREE.Path();
      h1.moveTo(-0.84, 0.05);
      h1.lineTo(-0.84, 0.15);
      h1.quadraticCurveTo(-0.84, 0.23, -0.75, 0.23);
      h1.lineTo(-0.52, 0.23);
      h1.lineTo(-0.52, 0.05);
      h1.closePath();
      s.holes.push(h1);

      // Arch hole 2 (second A)
      const h2 = new THREE.Path();
      h2.moveTo(-0.32, 0.05);
      h2.lineTo(-0.32, 0.15);
      h2.quadraticCurveTo(-0.32, 0.23, -0.23, 0.23);
      h2.lineTo(0.00, 0.23);
      h2.lineTo(0.00, 0.05);
      h2.closePath();
      s.holes.push(h2);

      // Bowl hole 3 (third letter R)
      const h3 = new THREE.Path();
      h3.moveTo(0.20, 0.05);
      h3.lineTo(0.20, 0.23);
      h3.lineTo(0.32, 0.23);
      h3.quadraticCurveTo(0.41, 0.23, 0.41, 0.14);
      h3.quadraticCurveTo(0.41, 0.05, 0.32, 0.05);
      h3.closePath();
      s.holes.push(h3);

      const extrudeGeo = new THREE.ExtrudeGeometry(s, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.018,
        bevelSegments: 3
      });
      extrudeGeo.center();
      extrudeGeo.computeBoundingBox();

      const aartMat = new THREE.MeshStandardMaterial({
        color: 0xed7b2d,
        emissive: 0x5c2608,
        emissiveIntensity: 0.22,
        roughness: 0.28,
        metalness: 0.24
      });

      const aartMesh = new THREE.Mesh(extrudeGeo, aartMat);
      aartMesh.castShadow = true;
      aartMesh.receiveShadow = true;
      group.add(aartMesh);
      group.userData.restY = 1.15 - extrudeGeo.boundingBox.min.y;

      return group;
    }

    const sculpture = createAartReliefGroup();
    sculpture.position.set(0, sculpture.userData.restY, 0);
    scene.add(sculpture);

    // Gallery Benches
    function addBench(x, z, ry) {
      const group = new THREE.Group();
      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.1, 0.8),
        new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.65 })
      );
      seat.position.y = 0.45;
      seat.castShadow = true;
      seat.receiveShadow = true;
      group.add(seat);

      [-1.05, 1.05].forEach((lx) => {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.45, 0.7),
          new THREE.MeshStandardMaterial({ color: 0x2a2d34, roughness: 0.5 })
        );
        leg.position.set(lx, 0.225, 0);
        leg.castShadow = true;
        group.add(leg);
      });

      group.position.set(x, 0, z);
      group.rotation.y = ry;
      scene.add(group);
    }

    addBench(-3.8, 0, Math.PI / 2);
    addBench(3.8, 0, Math.PI / 2);

    // Wall Zone Banners
    function addWallSign(text, subtext, x, y, z, ry) {
      const c = document.createElement('canvas');
      c.width = 768;
      c.height = 140;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#181920';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#d4a359';
      ctx.fillRect(0, 128, 120, 6);
      ctx.fillStyle = '#f3efe6';
      ctx.font = '600 44px "Noto Serif TC", serif';
      ctx.fillText(text, 0, 66);
      ctx.fillStyle = '#a8a29e';
      ctx.font = '24px "Cormorant Garamond", serif';
      ctx.fillText(subtext, 0, 108);

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.8, 0.7),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      sign.position.set(x, y, z);
      sign.rotation.y = ry;
      scene.add(sign);
    }

    addWallSign('原子筆畫展區', 'BALLPOINT PEN · NORTH WALL', 0, 4.65, -ROOM_D / 2 + 0.04, 0);
    addWallSign('麥克筆展區', 'MARKER · EAST WALL', ROOM_W / 2 - 0.04, 4.65, 0, -Math.PI / 2);
    addWallSign('水彩展區', 'WATERCOLOR · WEST WALL', -ROOM_W / 2 + 0.04, 4.65, 0, Math.PI / 2);
    addWallSign('輔大應美系 七人聯展', 'FJU APPLIED ARTS · SERENDIPITY', 0, 4.65, ROOM_D / 2 - 0.04, Math.PI);

    // Hang Artworks along the 3 medium walls + 7 Artist Portraits on the South Wall
    const clickableMeshes = [];
    const artworkNodes = [];
    const artistNodes = [];

    function createPlacardTexture(work, artist) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');

      // Warm museum placard paper
      ctx.fillStyle = '#fcfbf7';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle border
      ctx.strokeStyle = '#d6d0c4';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

      // Artwork title (auto-fit width)
      const title = work.title || '未命名作品';
      ctx.fillStyle = '#1c1917';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let titleSize = 36;
      ctx.font = `700 ${titleSize}px "Noto Serif TC", "Microsoft JhengHei", serif`;
      while (ctx.measureText(title).width > canvas.width - 48 && titleSize > 22) {
        titleSize -= 2;
        ctx.font = `700 ${titleSize}px "Noto Serif TC", "Microsoft JhengHei", serif`;
      }
      ctx.fillText(title, canvas.width / 2, 86);

      // Thin divider
      ctx.strokeStyle = '#e5e0d5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(140, 134);
      ctx.lineTo(canvas.width - 140, 134);
      ctx.stroke();

      // Artist name + medium
      ctx.fillStyle = '#57534e';
      ctx.font = '500 26px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      const subText = `${artist.name} · ${MEDIUM_LABELS[work.mediumKey] || work.medium || ''}`;
      ctx.fillText(subText, canvas.width / 2, 178);

      const tex = new THREE.CanvasTexture(canvas);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 4;
      return tex;
    }

    function createArtistPlacardTexture(artist) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 200;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#fcfbf7';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#d4a359';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

      ctx.fillStyle = '#1c1917';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 42px "Noto Serif TC", "Microsoft JhengHei", serif';
      ctx.fillText(artist.name || '', canvas.width / 2, 74);

      ctx.fillStyle = '#6b645c';
      ctx.font = '500 24px "Cormorant Garamond", "Noto Sans TC", sans-serif';
      ctx.fillText(artist.enName || '', canvas.width / 2, 134);

      const tex = new THREE.CanvasTexture(canvas);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 4;
      return tex;
    }

    function buildArtworkFrames() {
      // Clear previous if refreshing
      artworkNodes.forEach((node) => scene.remove(node.group));
      artworkNodes.length = 0;
      artistNodes.forEach((node) => scene.remove(node.group));
      artistNodes.length = 0;
      clickableMeshes.length = 0;

      const all = getAllWorks();
      const byMedium = {
        pen: all.filter((x) => x.work.mediumKey === 'pen'),
        marker: all.filter((x) => x.work.mediumKey === 'marker'),
        watercolor: all.filter((x) => x.work.mediumKey === 'watercolor')
      };

      const placements = [];

      // North Wall (pen)
      placeAlongWall(byMedium.pen, (i, count) => {
        const span = Math.min(ROOM_W - 4.5, Math.max(0, (count - 1) * 2.8));
        const x = count === 1 ? 0 : -span / 2 + (span / (count - 1)) * i;
        return { pos: new THREE.Vector3(x, 2.35, -ROOM_D / 2 + 0.06), ry: 0 };
      }, placements);

      // East Wall (marker)
      placeAlongWall(byMedium.marker, (i, count) => {
        const span = Math.min(ROOM_D - 4.0, Math.max(0, (count - 1) * 2.6));
        const z = count === 1 ? 0 : -span / 2 + (span / (count - 1)) * i;
        return { pos: new THREE.Vector3(ROOM_W / 2 - 0.06, 2.35, z), ry: -Math.PI / 2 };
      }, placements);

      // West Wall (watercolor)
      placeAlongWall(byMedium.watercolor, (i, count) => {
        const span = Math.min(ROOM_D - 4.0, Math.max(0, (count - 1) * 2.6));
        const z = count === 1 ? 0 : span / 2 - (span / (count - 1)) * i;
        return { pos: new THREE.Vector3(-ROOM_W / 2 + 0.06, 2.35, z), ry: Math.PI / 2 };
      }, placements);

      const frameMat = new THREE.MeshStandardMaterial({ color: 0x3a312a, roughness: 0.45 });
      const matboardMat = new THREE.MeshStandardMaterial({ color: 0xfaf8f2, roughness: 0.85 });

      placements.forEach(({ work, artist, pos, ry }) => {
        const group = new THREE.Group();
        group.position.copy(pos);
        group.rotation.y = ry;

        const frameW = 1.72;
        const frameH = 2.12;

        const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(frameW, frameH, 0.07), frameMat);
        outerFrame.castShadow = true;
        outerFrame.userData = { workId: work.id };
        group.add(outerFrame);

        const matboard = new THREE.Mesh(new THREE.BoxGeometry(frameW - 0.14, frameH - 0.14, 0.08), matboardMat);
        matboard.userData = { workId: work.id };
        group.add(matboard);

        const artMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.62,
          metalness: 0.02,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.16
        });
        const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.65), artMat);
        artPlane.position.z = 0.048;
        artPlane.userData = { workId: work.id };
        group.add(artPlane);

        // Overhead museum track spotlight fixture aimed at the artwork
        const fixture = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.08, 0.22, 12),
          new THREE.MeshStandardMaterial({ color: 0x111216, metalness: 0.7, roughness: 0.35 })
        );
        fixture.position.set(0, 2.85, 1.25);
        fixture.rotation.x = Math.PI / 5;
        group.add(fixture);

        // Museum wall placard centered below frame with artwork title & artist name
        const placardTex = createPlacardTexture(work, artist);
        const placard = new THREE.Mesh(
          new THREE.PlaneGeometry(0.68, 0.32),
          new THREE.MeshStandardMaterial({
            map: placardTex,
            roughness: 0.85,
            emissive: new THREE.Color(0xffffff),
            emissiveMap: placardTex,
            emissiveIntensity: 0.14
          })
        );
        placard.position.set(0, -frameH / 2 - 0.28, 0.01);
        placard.userData = { workId: work.id };
        group.add(placard);

        // Load artwork texture & adapt frame aspect ratio (portrait vs landscape)
        const imgSrc = getWorkImageSrc(work, artist);
        const texLoader = new THREE.TextureLoader();
        texLoader.load(imgSrc, (tex) => {
          tex.encoding = THREE.sRGBEncoding;
          artMat.map = tex;
          artMat.emissiveMap = tex;
          artMat.needsUpdate = true;

          if (tex.image && tex.image.width && tex.image.height) {
            const aspect = tex.image.width / tex.image.height;
            const maxSide = 1.54;
            const artW = aspect >= 1 ? maxSide : maxSide * aspect;
            const artH = aspect >= 1 ? maxSide / aspect : maxSide;
            artPlane.geometry.dispose();
            artPlane.geometry = new THREE.PlaneGeometry(artW, artH);
            matboard.geometry.dispose();
            matboard.geometry = new THREE.BoxGeometry(artW + 0.22, artH + 0.22, 0.08);
            outerFrame.geometry.dispose();
            outerFrame.geometry = new THREE.BoxGeometry(artW + 0.34, artH + 0.34, 0.07);
            placard.position.set(0, -(artH + 0.34) / 2 - 0.26, 0.01);
          }
        });

        // Compute ideal viewing position 2.75m in front of artwork & overhead spotlight position
        const normal = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
        const viewPos = pos.clone().addScaledVector(normal, 2.75);
        viewPos.y = 1.72;
        const spotPos = pos.clone().addScaledVector(normal, 1.65);
        spotPos.y = 5.45;
        // Camera forward is (-sin(yaw), 0, -cos(yaw)), so to face -normal we need yaw = atan2(normal.x, normal.z)
        const viewYaw = Math.atan2(normal.x, normal.z);

        clickableMeshes.push(artPlane, matboard, outerFrame, placard);
        artworkNodes.push({
          workId: work.id,
          mediumKey: work.mediumKey,
          group,
          artPos: pos.clone(),
          spotPos,
          viewPos,
          viewYaw
        });
        scene.add(group);
      });

      // South Wall: 7 Participating Artists (Avatar + Nameplate, click to view artist bio)
      const artists = state.artists || [];
      const southSpan = Math.min(ROOM_W - 4.4, Math.max(0, (artists.length - 1) * 2.9));
      const ry = Math.PI;
      const normal = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      const texLoader = new THREE.TextureLoader();

      artists.forEach((artist, idx) => {
        const x = artists.length === 1 ? 0 : southSpan / 2 - (southSpan / (artists.length - 1)) * idx;
        const pos = new THREE.Vector3(x, 2.45, ROOM_D / 2 - 0.06);
        const group = new THREE.Group();
        group.position.copy(pos);
        group.rotation.y = ry;

        const frameSize = 1.48;
        const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(frameSize, frameSize, 0.07), frameMat);
        outerFrame.castShadow = true;
        outerFrame.userData = { artistId: artist.id };
        group.add(outerFrame);

        const matboard = new THREE.Mesh(new THREE.BoxGeometry(frameSize - 0.14, frameSize - 0.14, 0.08), matboardMat);
        matboard.userData = { artistId: artist.id };
        group.add(matboard);

        const avatarMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.6,
          metalness: 0.02,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.16
        });
        const avatarPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 1.14), avatarMat);
        avatarPlane.position.z = 0.048;
        avatarPlane.userData = { artistId: artist.id };
        group.add(avatarPlane);

        if (artist.avatar) {
          texLoader.load(artist.avatar, (tex) => {
            tex.encoding = THREE.sRGBEncoding;
            avatarMat.map = tex;
            avatarMat.emissiveMap = tex;
            avatarMat.needsUpdate = true;
          });
        }

        // Overhead track spotlight fixture
        const fixture = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.08, 0.22, 12),
          new THREE.MeshStandardMaterial({ color: 0x111216, metalness: 0.7, roughness: 0.35 })
        );
        fixture.position.set(0, 2.75, 1.25);
        fixture.rotation.x = Math.PI / 5;
        group.add(fixture);

        // Nameplate below avatar
        const nameTex = createArtistPlacardTexture(artist);
        const nameplate = new THREE.Mesh(
          new THREE.PlaneGeometry(0.84, 0.33),
          new THREE.MeshStandardMaterial({
            map: nameTex,
            roughness: 0.85,
            emissive: new THREE.Color(0xffffff),
            emissiveMap: nameTex,
            emissiveIntensity: 0.16
          })
        );
        nameplate.position.set(0, -frameSize / 2 - 0.28, 0.01);
        nameplate.userData = { artistId: artist.id };
        group.add(nameplate);

        const viewPos = pos.clone().addScaledVector(normal, 2.75);
        viewPos.y = 1.72;
        const spotPos = pos.clone().addScaledVector(normal, 1.65);
        spotPos.y = 5.45;
        const viewYaw = Math.atan2(normal.x, normal.z);

        clickableMeshes.push(avatarPlane, matboard, outerFrame, nameplate);
        artistNodes.push({
          artistId: artist.id,
          group,
          artPos: pos.clone(),
          spotPos,
          viewPos,
          viewYaw
        });
        scene.add(group);
      });
    }

    function placeAlongWall(list, locator, out) {
      list.forEach((item, idx) => {
        const { pos, ry } = locator(idx, list.length);
        out.push({ work: item.work, artist: item.artist, pos, ry });
      });
    }

    buildArtworkFrames();

    // Dynamic pool of 6 focused museum SpotLights that illuminate the nearest & focused artworks
    const artworkSpots = Array.from({ length: 6 }, () => {
      const sp = new THREE.SpotLight(0xfff0d4, 2.6, 14, 0.44, 0.68, 1.35);
      scene.add(sp);
      scene.add(sp.target);
      return sp;
    });

    // Movement & Look Controls
    const keys = new Set();
    const dpadState = { forward: false, back: false, left: false, right: false };
    let isDragging = false;
    let dragMoved = false;
    let prevPointer = { x: 0, y: 0 };
    let downPointer = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => keys.delete(e.code));

    canvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      dragMoved = false;
      prevPointer = { x: e.clientX, y: e.clientY };
      downPointer = { x: e.clientX, y: e.clientY };
      glideTarget = null;
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDragging) {
        if (e.target === canvas) {
          const rect = canvas.getBoundingClientRect();
          pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointerNdc, camera);
          const hits = raycaster.intersectObjects(clickableMeshes, false);
          canvas.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
        }
        return;
      }
      const dx = e.clientX - prevPointer.x;
      const dy = e.clientY - prevPointer.y;
      if (Math.hypot(e.clientX - downPointer.x, e.clientY - downPointer.y) > 8) {
        dragMoved = true;
      }
      if (dragMoved) {
        player.yaw -= dx * 0.0042;
        player.pitch = Math.max(-0.55, Math.min(0.55, player.pitch - dy * 0.0032));
      }
      prevPointer = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('pointerup', (e) => {
      if (!isDragging) return;
      isDragging = false;
      if (!dragMoved && e.target === canvas) {
        handleCanvasClick(e);
      }
    });

    document.querySelectorAll('.dpad-btn').forEach((btn) => {
      const dir = btn.dataset.dir;
      const setOn = (val) => (ev) => {
        ev.preventDefault();
        dpadState[dir] = val;
        glideTarget = null;
      };
      btn.addEventListener('pointerdown', setOn(true));
      btn.addEventListener('pointerup', setOn(false));
      btn.addEventListener('pointerleave', setOn(false));
      btn.addEventListener('pointercancel', setOn(false));
      btn.addEventListener('contextmenu', (ev) => ev.preventDefault());
      btn.addEventListener('selectstart', (ev) => ev.preventDefault());
    });

    function handleCanvasClick(e) {
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const { workId, artistId } = hits[0].object.userData;
        if (workId) {
          focusArtwork(workId, true);
        } else if (artistId) {
          focusArtist(artistId);
        }
      }
    }

    function focusArtist(artistId) {
      const node = artistNodes.find((n) => n.artistId === artistId);
      if (node) {
        glideTarget = {
          pos: node.viewPos.clone(),
          yaw: node.viewYaw,
          pitch: 0.02
        };
      }
      showArtistPlacard(artistId);
    }

    function showArtistPlacard(artistId) {
      const artist = (state.artists || []).find((a) => a.id === artistId);
      if (!artist) return;
      currentPlacardWorkId = artist.works[0] ? artist.works[0].id : null;
      document.getElementById('placard-img').src = artist.avatar || '';
      document.getElementById('placard-medium').textContent = `參展創作者 · ${artist.works.length} 件作品`;
      document.getElementById('placard-title').textContent = artist.enName ? `${artist.name}（${artist.enName}）` : artist.name;
      document.getElementById('placard-meta').textContent = artist.role || '';
      document.getElementById('placard-primary-heading').textContent = '作者介紹';
      const worksSummary =
        artist.works.length > 0
          ? `\n\n展出作品：${artist.works.map((w) => `《${w.title}》`).join('、')}`
          : '';
      document.getElementById('placard-desc').textContent = `${artist.bio || ''}${worksSummary}`;
      document.getElementById('placard-artist-section').classList.add('hidden');
      const drawer = document.getElementById('placard-drawer');
      drawer.classList.remove('hidden');
      drawer.classList.add('is-open');
    }

    function focusArtwork(workId, openDrawer) {
      const idx = artworkNodes.findIndex((n) => n.workId === workId);
      const node = idx !== -1 ? artworkNodes[idx] : null;
      if (node) {
        tourIndex = idx;
        glideTarget = {
          pos: node.viewPos.clone(),
          yaw: node.viewYaw,
          pitch: 0.02
        };
      }
      if (openDrawer) showPlacard(workId);
    }

    let currentPlacardWorkId = null;

    function showPlacard(workId) {
      const found = findWorkById(workId);
      if (!found) return;
      const { work, artist } = found;
      currentPlacardWorkId = workId;
      document.getElementById('placard-img').src = getWorkImageSrc(work, artist);
      document.getElementById('placard-medium').textContent = MEDIUM_LABELS[work.mediumKey] || work.medium;
      document.getElementById('placard-title').textContent = work.title;
      document.getElementById('placard-meta').textContent = `${work.year || ''} · ${work.size || ''}`;
      document.getElementById('placard-primary-heading').textContent = '作品說明';
      document.getElementById('placard-desc').textContent = work.description || '';
      document.getElementById('placard-artist-section').classList.remove('hidden');
      document.getElementById('placard-artist-name').textContent = `${artist.name} (${artist.enName || ''})`;
      document.getElementById('placard-artist-role').textContent = artist.role || '';
      document.getElementById('placard-artist-bio').textContent = artist.bio || '';
      const drawer = document.getElementById('placard-drawer');
      drawer.classList.remove('hidden');
      drawer.classList.add('is-open');
    }

    document.getElementById('placard-img').addEventListener('click', () => {
      if (currentPlacardWorkId) openArtworkModal(currentPlacardWorkId);
    });

    // Zone buttons
    const ZONES = {
      overview: { pos: new THREE.Vector3(0, 1.72, 7.5), yaw: 0, pitch: -0.02 },
      pen: { pos: new THREE.Vector3(0, 1.72, -ROOM_D / 2 + 7.5), yaw: 0, pitch: 0.02 },
      marker: { pos: new THREE.Vector3(ROOM_W / 2 - 7.5, 1.72, 0), yaw: -Math.PI / 2, pitch: 0.02 },
      watercolor: { pos: new THREE.Vector3(-ROOM_W / 2 + 7.5, 1.72, 0), yaw: Math.PI / 2, pitch: 0.02 }
    };

    document.querySelectorAll('.zone-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.zone-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const z = ZONES[btn.dataset.zone];
        if (z) {
          glideTarget = { pos: z.pos.clone(), yaw: z.yaw, pitch: z.pitch };
        }
      });
    });

    let tourIndex = -1;
    document.getElementById('tour-next-btn').addEventListener('click', () => {
      if (artworkNodes.length === 0) return;
      tourIndex = (tourIndex + 1) % artworkNodes.length;
      focusArtwork(artworkNodes[tourIndex].workId, true);
    });

    document.getElementById('close-placard-btn').addEventListener('click', () => {
      const drawer = document.getElementById('placard-drawer');
      drawer.classList.remove('is-open');
      drawer.classList.add('hidden');
    });

    document.getElementById('fullscreen-3d-btn').addEventListener('click', () => {
      stageWrap.classList.toggle('is-fullscreen');
      resizeRenderer();
    });

    function resizeRenderer() {
      const w = stageWrap.clientWidth || 960;
      const h = stageWrap.clientHeight || 560;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    resizeRenderer();
    window.addEventListener('resize', resizeRenderer);
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resizeRenderer).observe(stageWrap);
    }

    // Animation loop
    let lastTime = performance.now();
    const forwardVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();

    function shortestAngleDiff(current, target) {
      let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      return diff;
    }

    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Gentle floating above the pedestal without rotating
      sculpture.position.y = 1.88 + Math.sin(now * 0.0022) * 0.12;
      sculpture.scale.set(1, 1, 1);

      // Manual movement
      const moveF = (keys.has('KeyW') || keys.has('ArrowUp') || dpadState.forward ? 1 : 0)
        - (keys.has('KeyS') || keys.has('ArrowDown') || dpadState.back ? 1 : 0);
      const moveR = (keys.has('KeyD') || keys.has('ArrowRight') || dpadState.right ? 1 : 0)
        - (keys.has('KeyA') || keys.has('ArrowLeft') || dpadState.left ? 1 : 0);

      if (moveF !== 0 || moveR !== 0) {
        glideTarget = null;
        const speed = 4.6 * dt;
        forwardVec.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
        rightVec.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
        player.pos.addScaledVector(forwardVec, moveF * speed);
        player.pos.addScaledVector(rightVec, moveR * speed);
      } else if (glideTarget) {
        const lerp = 1 - Math.exp(-5.5 * dt);
        player.pos.lerp(glideTarget.pos, lerp);
        const yawDiff = shortestAngleDiff(player.yaw, glideTarget.yaw);
        player.yaw += yawDiff * lerp;
        player.pitch += (glideTarget.pitch - player.pitch) * lerp;
        if (player.pos.distanceTo(glideTarget.pos) < 0.03 && Math.abs(yawDiff) < 0.01) {
          player.pos.copy(glideTarget.pos);
          player.yaw = glideTarget.yaw;
          player.pitch = glideTarget.pitch;
          glideTarget = null;
        }
      }

      // Clamp inside room walls & avoid central pedestal collision
      player.pos.x = Math.max(-ROOM_W / 2 + 1.1, Math.min(ROOM_W / 2 - 1.1, player.pos.x));
      player.pos.z = Math.max(-ROOM_D / 2 + 1.1, Math.min(ROOM_D / 2 - 1.1, player.pos.z));
      if (Math.abs(player.pos.x) < 1.35 && Math.abs(player.pos.z) < 1.35) {
        if (Math.abs(player.pos.x) > Math.abs(player.pos.z)) {
          player.pos.x = Math.sign(player.pos.x || 1) * 1.35;
        } else {
          player.pos.z = Math.sign(player.pos.z || 1) * 1.35;
        }
      }

      camera.position.copy(player.pos);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;

      // Focus the 6 SpotLights on the nearest artworks or artist portraits (prioritizing current tour/focused artwork)
      const spotCandidates = artworkNodes.concat(artistNodes);
      if (spotCandidates.length > 0) {
        const ranked = spotCandidates
          .map((n, i) => ({
            node: n,
            dist: i === tourIndex ? -1 : n.artPos.distanceToSquared(player.pos)
          }))
          .sort((a, b) => a.dist - b.dist);
        for (let i = 0; i < artworkSpots.length; i++) {
          const sp = artworkSpots[i];
          const item = ranked[i];
          if (item) {
            sp.visible = true;
            sp.position.copy(item.node.spotPos);
            sp.target.position.copy(item.node.artPos);
            sp.intensity = i === 0 ? 3.1 : 2.3;
          } else {
            sp.visible = false;
          }
        }
      }

      renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);

    return {
      focusArtwork,
      refreshTextures: buildArtworkFrames
    };
  }

  function createFloorTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#dcd7ce';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle terrazzo / architectural stone tile lines
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    const rand = seededRandom('terrazzo');
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(120,115,105,0.16)' : 'rgba(255,255,255,0.3)';
      ctx.fillRect(rand() * 512, rand() * 512, 3 + rand() * 3, 3 + rand() * 3);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
  }

  // Wire UI Events
  function initEvents() {
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mainNav = document.querySelector('.main-nav');
    mobileBtn.addEventListener('click', () => {
      mainNav.classList.toggle('is-open');
    });
    mainNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => mainNav.classList.remove('is-open'));
    });

    document.querySelectorAll('.filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.filter-tab').forEach((t) => t.classList.remove('is-active'));
        tab.classList.add('is-active');
        selectedMedium = tab.dataset.medium;
        renderArtworks();
      });
    });

    document.getElementById('clear-artist-filter').addEventListener('click', () => {
      selectedArtistId = 'all';
      renderArtists();
      renderArtworks();
    });

    document.getElementById('close-artwork-modal').addEventListener('click', closeArtworkModal);
    document.getElementById('artwork-modal').addEventListener('click', (e) => {
      if (e.target.id === 'artwork-modal') closeArtworkModal();
    });

    document.getElementById('modal-jump-3d-btn').addEventListener('click', () => {
      const workId = currentModalWorkId;
      closeArtworkModal();
      document.getElementById('virtual-gallery').scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (galleryApi && workId) {
        setTimeout(() => galleryApi.focusArtwork(workId, true), 450);
      }
    });

    document.getElementById('open-curator-btn').addEventListener('click', openCuratorModal);
    document.getElementById('close-curator-modal').addEventListener('click', () => {
      document.getElementById('curator-modal').classList.add('hidden');
    });
    document.getElementById('curator-modal').addEventListener('click', (e) => {
      if (e.target.id === 'curator-modal') document.getElementById('curator-modal').classList.add('hidden');
    });
    document.getElementById('curator-artist-select').addEventListener('change', (e) => {
      populateCuratorFields(e.target.value);
    });
    document.getElementById('curator-save-btn').addEventListener('click', saveCuratorChanges);
    document.getElementById('curator-export-btn').addEventListener('click', exportExhibitionJson);
    document.getElementById('curator-reset-btn').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      state = cloneData(window.EXHIBITION_DATA);
      artworkImageCache.clear();
      renderTexts();
      renderArtists();
      renderArtworks();
      if (galleryApi) galleryApi.refreshTextures();
      populateCuratorFields(document.getElementById('curator-artist-select').value);
    });
  }

  function initParallaxAndEffects() {
    const progressEl = document.getElementById('scroll-progress');
    const parallaxEls = document.querySelectorAll('.parallax-orb, .parallax-rings');
    let ticking = false;

    function updateScrollEffects() {
      ticking = false;
      const sy = window.scrollY || window.pageYOffset || 0;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (progressEl && docH > 0) {
        progressEl.style.width = `${Math.min(100, Math.max(0, (sy / docH) * 100))}%`;
      }
      parallaxEls.forEach((el) => {
        const speed = parseFloat(el.dataset.speed || '0.15');
        el.style.transform = `translate3d(0, ${(-sy * speed).toFixed(1)}px, 0)`;
      });
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateScrollEffects);
        }
      },
      { passive: true }
    );
    updateScrollEffects();

    // Subtle mouse parallax on hero concentric rings
    const heroBanner = document.querySelector('.hero-banner');
    const heroPrism = document.querySelector('.hero-prism');
    if (heroBanner && heroPrism) {
      heroBanner.addEventListener('pointermove', (e) => {
        const rect = heroBanner.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        heroPrism.style.setProperty('--mx', `${(-nx * 24).toFixed(1)}px`);
        heroPrism.style.setProperty('--my', `${(-ny * 18).toFixed(1)}px`);
      });
      heroBanner.addEventListener('pointerleave', () => {
        heroPrism.style.setProperty('--mx', '0px');
        heroPrism.style.setProperty('--my', '0px');
      });
    }

    // Floating golden glimmer dust particles in background
    const pCanvas = document.getElementById('glimmer-particles');
    if (pCanvas && pCanvas.getContext) {
      const ctx = pCanvas.getContext('2d');
      let pw = 0;
      let ph = 0;
      const resizeParticles = () => {
        pw = pCanvas.width = window.innerWidth;
        ph = pCanvas.height = window.innerHeight;
      };
      resizeParticles();
      window.addEventListener('resize', resizeParticles);

      const motes = Array.from({ length: 34 }, () => ({
        x: Math.random() * (pw || 1200),
        y: Math.random() * (ph || 800),
        r: 0.9 + Math.random() * 1.9,
        vy: 0.15 + Math.random() * 0.35,
        vx: (Math.random() - 0.5) * 0.2,
        phase: Math.random() * Math.PI * 2,
        gold: Math.random() > 0.35
      }));

      function drawParticles(t) {
        requestAnimationFrame(drawParticles);
        if (document.hidden) return;
        ctx.clearRect(0, 0, pw, ph);
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          m.y -= m.vy;
          m.x += m.vx + Math.sin(t * 0.0008 + m.phase) * 0.14;
          if (m.y < -10) {
            m.y = ph + 10;
            m.x = Math.random() * pw;
          }
          if (m.x < -10) m.x = pw + 10;
          if (m.x > pw + 10) m.x = -10;
          const alpha = 0.18 + 0.36 * (0.5 + 0.5 * Math.sin(t * 0.0018 + m.phase));
          ctx.fillStyle = m.gold
            ? `rgba(212, 163, 89, ${alpha.toFixed(2)})`
            : `rgba(243, 239, 230, ${(alpha * 0.7).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      requestAnimationFrame(drawParticles);
    }

    // Scroll-reveal animation for cards
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
      );
      const observeCards = () => {
        document.querySelectorAll('.editorial-card, .artist-card, .work-card').forEach((el) => {
          if (!el.classList.contains('is-revealed')) {
            el.classList.add('reveal-item');
            io.observe(el);
          }
        });
      };
      observeCards();
      const gridEl = document.getElementById('artworks-grid');
      if (gridEl && 'MutationObserver' in window) {
        new MutationObserver(observeCards).observe(gridEl, { childList: true });
      }
    }
  }

  // Boot
  renderTexts();
  renderArtists();
  renderArtworks();
  initEvents();
  initParallaxAndEffects();
  galleryApi = initVirtualGallery();
})();
