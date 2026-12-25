(function () {
  'use strict';

  const STORAGE_KEY = 'fju_exhibition_v11';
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
        ? `<img src="${escapeAttr(artist.avatar)}" alt="${escapeAttr(artist.name)}" loading="lazy" decoding="async" />`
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
          <img src="${imgSrc}" alt="${escapeHtml(work.title)}" loading="lazy" decoding="async" />
          <span class="work-medium-badge" data-medium="${escapeAttr(work.mediumKey)}">${escapeHtml(work.medium)}</span>
          <span class="work-zoom-hint">🔍 點擊放大賞析</span>
        </div>
        <div class="work-body">
          <div class="work-title-row">
            <h3>${escapeHtml(work.title)}</h3>
            <span class="work-size">${escapeHtml(work.size || '')}</span>
          </div>
          <div class="work-author-row">
            ${artist.avatar ? `<img class="work-author-avatar" src="${escapeAttr(artist.avatar)}" alt="${escapeAttr(artist.name)}" loading="lazy" decoding="async" />` : ''}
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

    const modal = document.getElementById('artwork-modal');
    modal.classList.remove('hidden');
    const card = modal.querySelector('.artwork-modal-card');
    if (card) card.scrollTop = 0;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }

  function closeArtworkModal() {
    document.getElementById('artwork-modal').classList.add('hidden');
    const mag = document.getElementById('modal-magnifier');
    if (mag) mag.classList.add('hidden');
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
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
    renderer.localClippingEnabled = true;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090a0e);
    scene.fog = new THREE.Fog(0x090a0e, 14, 38);

    const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 60);
    scene.add(camera);
    const handLight = new THREE.PointLight(0xfff0d4, 1.1, 3.5);
    handLight.position.set(-0.25, 0.35, 0.15);
    camera.add(handLight);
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

    // Dynamic Watercolor Wash Mist Sprites + Ambient Mood Target
    const DEFAULT_MOOD = {
      bg: new THREE.Color(0x090a0e),
      sky: new THREE.Color(0x2a3347),
      ground: new THREE.Color(0x0b0a09),
      hemiInt: 0.22,
      fogNear: 16,
      fogFar: 48,
      mistOpacity: 0,
      c1: new THREE.Color(0xd4a359),
      c2: new THREE.Color(0x6d4c7d)
    };
    const activeMood = {
      bg: DEFAULT_MOOD.bg.clone(),
      sky: DEFAULT_MOOD.sky.clone(),
      ground: DEFAULT_MOOD.ground.clone(),
      hemiInt: DEFAULT_MOOD.hemiInt,
      fogNear: DEFAULT_MOOD.fogNear,
      fogFar: DEFAULT_MOOD.fogFar,
      mistOpacity: 0,
      c1: DEFAULT_MOOD.c1.clone(),
      c2: DEFAULT_MOOD.c2.clone()
    };
    let targetMood = DEFAULT_MOOD;

    function createMistTexture() {
      const mc = document.createElement('canvas');
      mc.width = 128;
      mc.height = 128;
      const mctx = mc.getContext('2d');
      const grad = mctx.createRadialGradient(64, 64, 4, 64, 64, 64);
      grad.addColorStop(0, 'rgba(255,255,255,0.65)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.22)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      mctx.fillStyle = grad;
      mctx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(mc);
    }

    const mistTex = createMistTexture();
    const mistClouds = Array.from({ length: 18 }, (_, i) => {
      const mat = new THREE.SpriteMaterial({
        map: mistTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const sp = new THREE.Sprite(mat);
      const scale = 4.2 + (i % 4) * 1.4;
      sp.scale.set(scale * 1.35, scale * 0.85, 1);
      sp.position.set(
        ((i * 7) % 18) - 9,
        1.1 + (i % 5) * 0.55,
        ((i * 11) % 24) - 12
      );
      scene.add(sp);
      return { sprite: sp, mat, phase: i * 0.9, baseX: sp.position.x, baseZ: sp.position.z, baseY: sp.position.y };
    });

    function hasWhiteBackground(img) {
      if (!img || !img.width || !img.height) return false;
      try {
        const c = document.createElement('canvas');
        c.width = 16;
        c.height = 16;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        let whiteCount = 0;
        let edgeTotal = 0;
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            if (x === 0 || x === 15 || y === 0 || y === 15) {
              const idx = (y * 16 + x) * 4;
              const r = data[idx], g = data[idx + 1], b = data[idx + 2];
              const max = Math.max(r, g, b);
              const min = Math.min(r, g, b);
              edgeTotal++;
              if (min > 205 && (max - min) < 28) whiteCount++;
            }
          }
        }
        return whiteCount / edgeTotal > 0.55;
      } catch (e) {
        return false;
      }
    }

    function setGalleryMoodForWork(work, artist) {
      const imgSrc = work && artist ? getWorkImageSrc(work, artist) : '';
      const cachedTex = imgSrc ? texCache.get(imgSrc) : null;
      const whiteBg = cachedTex ? hasWhiteBackground(cachedTex.image) : false;

      if (!whiteBg && work && work.mediumKey === 'watercolor' && Array.isArray(work.palette) && work.palette.length > 0) {
        const c1 = new THREE.Color(work.palette[0]);
        const c2 = new THREE.Color(work.palette[1] || work.palette[0]);
        targetMood = {
          bg: DEFAULT_MOOD.bg.clone().lerp(c1, 0.22),
          sky: c1.clone().lerp(c2, 0.4),
          ground: c2.clone().multiplyScalar(0.35),
          hemiInt: 0.34,
          fogNear: 12.5,
          fogFar: 36,
          mistOpacity: 0.085,
          c1,
          c2
        };
      } else {
        targetMood = DEFAULT_MOOD;
      }
    }

    // Central sculpture hero spotlight
    const centerSpot = new THREE.SpotLight(0xffe7c2, 2.4, 16, 0.48, 0.7, 1.3);
    centerSpot.position.set(0, 6.4, 1.4);
    centerSpot.target.position.set(0, 1.6, 0);
    scene.add(centerSpot);
    scene.add(centerSpot.target);

    // Heptagonal Museum Rotunda: 7 spacious walls (one dedicated wall per artist), R_IN = 17.5m, 6.8m high
    const WALL_COUNT = 7;
    const R_IN = 17.5;
    const R_OUT = R_IN / Math.cos(Math.PI / WALL_COUNT);
    const WALL_W = 2 * R_IN * Math.tan(Math.PI / WALL_COUNT);
    const ROOM_W = R_IN * 2;
    const ROOM_D = R_IN * 2;
    const ROOM_H = 6.8;

    const WALL_META = Array.from({ length: WALL_COUNT }, (_, w) => {
      const theta = (w / WALL_COUNT) * Math.PI * 2;
      const outX = Math.sin(theta);
      const outZ = -Math.cos(theta);
      return {
        idx: w,
        theta,
        ry: -theta,
        outX,
        outZ,
        inX: -outX,
        inZ: -outZ,
        rightX: Math.cos(theta),
        rightZ: Math.sin(theta)
      };
    });

    function clampInsideHeptagon(pos, margin) {
      const limit = R_IN - margin;
      for (let i = 0; i < WALL_META.length; i++) {
        const w = WALL_META[i];
        const dOut = pos.x * w.outX + pos.z * w.outZ;
        if (dOut > limit) {
          const push = dOut - limit;
          pos.x += w.inX * push;
          pos.z += w.inZ * push;
        }
      }
    }

    function makeHeptagonShape(radius) {
      const shape = new THREE.Shape();
      for (let i = 0; i < WALL_COUNT; i++) {
        const tv = ((i + 0.5) / WALL_COUNT) * Math.PI * 2;
        const vx = Math.sin(tv) * radius;
        const vy = Math.cos(tv) * radius;
        if (i === 0) shape.moveTo(vx, vy);
        else shape.lineTo(vx, vy);
      }
      shape.closePath();
      return shape;
    }

    // Procedural wood/terrazzo museum floor texture
    const floorTex = createFloorTexture();
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(0.28, 0.28);

    const floorMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(makeHeptagonShape(R_OUT)),
      new THREE.MeshStandardMaterial({ map: floorTex, color: 0x3b3835, roughness: 0.65, metalness: 0.08 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // 7 Perimeter Walls + Corner Pilasters (Night at the Canvas Museum)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x181920, roughness: 0.92 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f1014, roughness: 0.7 });

    WALL_META.forEach((w) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(WALL_W + 0.16, ROOM_H), wallMat);
      mesh.position.set(w.outX * R_IN, ROOM_H / 2, w.outZ * R_IN);
      mesh.rotation.y = w.ry;
      mesh.receiveShadow = true;
      scene.add(mesh);

      const base = new THREE.Mesh(new THREE.BoxGeometry(WALL_W + 0.16, 0.16, 0.08), trimMat);
      base.position.set(w.outX * R_IN, 0.08, w.outZ * R_IN);
      base.rotation.y = w.ry;
      scene.add(base);

      const tv = ((w.idx + 0.5) / WALL_COUNT) * Math.PI * 2;
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.26, ROOM_H, 0.26), trimMat);
      pilaster.position.set(Math.sin(tv) * R_OUT, ROOM_H / 2, -Math.cos(tv) * R_OUT);
      pilaster.rotation.y = -tv;
      scene.add(pilaster);
    });

    // Heptagonal Ceiling with real 10x6 skylight cutout, recessed glass pane & dynamic starry sky / sun-moon / clouds
    const skyW = 10;
    const skyD = 6;
    const ceilShape = makeHeptagonShape(R_OUT);
    const skyHole = new THREE.Path();
    skyHole.moveTo(-skyW / 2, -skyD / 2);
    skyHole.lineTo(-skyW / 2, skyD / 2);
    skyHole.lineTo(skyW / 2, skyD / 2);
    skyHole.lineTo(skyW / 2, -skyD / 2);
    skyHole.closePath();
    ceilShape.holes.push(skyHole);

    const ceiling = new THREE.Mesh(
      new THREE.ShapeGeometry(ceilShape),
      new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.95, side: THREE.DoubleSide })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = ROOM_H;
    scene.add(ceiling);

    // Recessed skylight shaft frame
    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x151821, roughness: 0.7 });
    [
      { w: skyW + 0.2, d: 0.12, x: 0, z: -skyD / 2 },
      { w: skyW + 0.2, d: 0.12, x: 0, z: skyD / 2 },
      { w: 0.12, d: skyD, x: -skyW / 2, z: 0 },
      { w: 0.12, d: skyD, x: skyW / 2, z: 0 }
    ].forEach((s) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.44, s.d), shaftMat);
      wall.position.set(s.x, ROOM_H + 0.22, s.z);
      scene.add(wall);
    });

    // Semi-transparent glass skylight pane embedded in upper half of the recessed frame (above the beams)
    const glassY = ROOM_H + 0.26;
    const glassCanvas = document.createElement('canvas');
    glassCanvas.width = 512;
    glassCanvas.height = 308;
    const glassCtx = glassCanvas.getContext('2d');
    const glassTex = new THREE.CanvasTexture(glassCanvas);
    glassTex.encoding = THREE.sRGBEncoding;

    const skylightGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(skyW, skyD),
      new THREE.MeshBasicMaterial({
        map: glassTex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false
      })
    );
    skylightGlass.rotation.x = Math.PI / 2;
    skylightGlass.position.set(0, glassY, 0);
    scene.add(skylightGlass);

    // Dynamic shadow-casting skylight SpotLight + soft ground light pool (moves with sun/moon; no trapezoid mesh)
    const skylightBeamLight = new THREE.SpotLight(0x8cb4f5, 0.55, 24, 0.56, 0.72, 1.0);
    skylightBeamLight.position.set(0, ROOM_H + 5.2, 0);
    skylightBeamLight.target.position.set(0, 0, 0);
    skylightBeamLight.castShadow = true;
    skylightBeamLight.shadow.mapSize.set(1024, 1024);
    skylightBeamLight.shadow.bias = -0.0005;
    skylightBeamLight.shadow.camera.near = 2;
    skylightBeamLight.shadow.camera.far = 20;
    scene.add(skylightBeamLight);
    scene.add(skylightBeamLight.target);

    const floorPoolCanvas = document.createElement('canvas');
    floorPoolCanvas.width = 256;
    floorPoolCanvas.height = 256;
    const fpCtx = floorPoolCanvas.getContext('2d');
    const fpGrad = fpCtx.createRadialGradient(128, 128, 12, 128, 128, 126);
    fpGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
    fpGrad.addColorStop(0.5, 'rgba(255,255,255,0.38)');
    fpGrad.addColorStop(1, 'rgba(255,255,255,0)');
    fpCtx.fillStyle = fpGrad;
    fpCtx.fillRect(0, 0, 256, 256);
    const floorPoolMat = new THREE.MeshBasicMaterial({
      color: 0x8cb4f5,
      map: new THREE.CanvasTexture(floorPoolCanvas),
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const skylightFloorPool = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 7.6), floorPoolMat);
    skylightFloorPool.rotation.x = -Math.PI / 2;
    skylightFloorPool.position.set(0, 0.014, 0);
    scene.add(skylightFloorPool);

    const activeSkylightColor = new THREE.Color(0x8cb4f5);
    const activeSkylightTarget = new THREE.Vector3(0, 0, 0);
    let activeSkylightStrength = 0.25;

    function applySkylightTint(rootObj, tintCol, weight) {
      rootObj.traverse((node) => {
        if (!node.isMesh || !node.material) return;
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        for (let m = 0; m < mats.length; m++) {
          const mat = mats[m];
          if (!mat || !mat.isMeshStandardMaterial) continue;
          if (!mat.userData._skyOrigSaved) {
            mat.userData._skyOrigSaved = true;
            mat.userData._origEmissive = mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000);
            mat.userData._origEmissiveInt = typeof mat.emissiveIntensity === 'number' ? mat.emissiveIntensity : 0;
          }
          const origCol = mat.userData._origEmissive;
          const origInt = mat.userData._origEmissiveInt;
          if (weight > 0.01) {
            mat.emissive.copy(origCol).lerp(tintCol, Math.min(0.85, weight));
            mat.emissiveIntensity = Math.max(origInt, weight * 0.42);
          } else {
            mat.emissive.copy(origCol);
            mat.emissiveIntensity = origInt;
          }
        }
      });
    }

    // Dynamic outdoor sky canvas (starry night, soft seamless clouds, moving moon & sun)
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 1024;
    skyCanvas.height = 614;
    const skyCtx = skyCanvas.getContext('2d');
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.encoding = THREE.sRGBEncoding;
    skyTex.wrapS = THREE.RepeatWrapping;

    const skyBackdrop = new THREE.Mesh(
      new THREE.SphereGeometry(6.2, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
    );
    skyBackdrop.position.set(0, ROOM_H + 0.05, 0);
    skyBackdrop.rotation.y = Math.PI / 2;
    scene.add(skyBackdrop);

    // Large 3D Perspective Rainbow Arch clipped strictly inside the 10x6 skylight opening & above ceiling
    const rainbowGroup = new THREE.Group();
    rainbowGroup.position.set(0, ROOM_H + 0.14, -0.4);
    rainbowGroup.rotation.x = 0.24;
    rainbowGroup.rotation.y = 0.14;
    const rainbowClip = [
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -(ROOM_H + 0.08)),
      new THREE.Plane(new THREE.Vector3(1, 0, 0), skyW / 2 - 0.12),
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), skyW / 2 - 0.12),
      new THREE.Plane(new THREE.Vector3(0, 0, 1), skyD / 2 - 0.12),
      new THREE.Plane(new THREE.Vector3(0, 0, -1), skyD / 2 - 0.12)
    ];
    const rainbowMats = [];
    const rbColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7];
    rbColors.forEach((col, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        clippingPlanes: rainbowClip
      });
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(6.0 - idx * 0.13, 0.072, 8, 56, Math.PI),
        mat
      );
      rainbowGroup.add(arc);
      rainbowMats.push(mat);
    });
    scene.add(rainbowGroup);

    // 3D Falling Rain Streaks (falling from high above down onto the skylight glass)
    const rainCount = 110;
    const rainPos = new Float32Array(rainCount * 6);
    const rainVel = Array.from({ length: rainCount }, () => ({
      x: (Math.random() - 0.5) * (skyW - 0.6),
      y: ROOM_H + 0.05 + Math.random() * 2.5,
      z: (Math.random() - 0.5) * (skyD - 0.6),
      speed: 4.5 + Math.random() * 3.0
    }));
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xcbe7ff,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    scene.add(rainLines);

    // 3D Falling Snowflakes (drifting from high above down onto the skylight glass)
    const snowCount = 120;
    const snowPos = new Float32Array(snowCount * 3);
    const snowVel = Array.from({ length: snowCount }, () => ({
      x: (Math.random() - 0.5) * (skyW - 0.6),
      y: ROOM_H + 0.05 + Math.random() * 2.5,
      z: (Math.random() - 0.5) * (skyD - 0.6),
      speed: 0.65 + Math.random() * 0.55,
      sway: Math.random() * Math.PI * 2
    }));
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowSprite = document.createElement('canvas');
    snowSprite.width = 32;
    snowSprite.height = 32;
    const sCtx = snowSprite.getContext('2d');
    const sGrad = sCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
    sGrad.addColorStop(0, 'rgba(255,255,255,1)');
    sGrad.addColorStop(0.5, 'rgba(230,244,255,0.65)');
    sGrad.addColorStop(1, 'rgba(230,244,255,0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 32, 32);
    const snowMat = new THREE.PointsMaterial({
      size: 0.14,
      map: new THREE.CanvasTexture(snowSprite),
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    scene.add(snowPoints);

    // Sparse daytime roof silhouettes walking across the skylight & occasionally crouching to peek inside
    const roofClip = [
      new THREE.Plane(new THREE.Vector3(1, 0, 0), skyW / 2 - 0.08),
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), skyW / 2 - 0.08),
      new THREE.Plane(new THREE.Vector3(0, 0, 1), skyD / 2 - 0.08),
      new THREE.Plane(new THREE.Vector3(0, 0, -1), skyD / 2 - 0.08)
    ];
    const roofSilMat = new THREE.MeshBasicMaterial({
      color: 0x07090e,
      transparent: true,
      opacity: 0.82,
      clippingPlanes: roofClip
    });
    function buildRoofSilhouette() {
      const g = new THREE.Group();
      const body = new THREE.Group();
      g.add(body);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.56, 10), roofSilMat);
      torso.position.y = 0.92;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 12), roofSilMat);
      head.position.y = 1.36;

      // Proper shoulder pivots at y=1.14 so arms swing from the shoulder
      const makeArmPivot = (x) => {
        const pivot = new THREE.Group();
        pivot.position.set(x, 1.14, 0);
        const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.48, 8), roofSilMat);
        limb.position.y = -0.24;
        pivot.add(limb);
        return pivot;
      };
      const armL = makeArmPivot(-0.22);
      const armR = makeArmPivot(0.22);

      // Proper hip pivots at y=0.64 so legs swing from the hip + feet at bottom
      const makeLegPivot = (x) => {
        const pivot = new THREE.Group();
        pivot.position.set(x, 0.64, 0);
        const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.048, 0.62, 8), roofSilMat);
        limb.position.y = -0.31;
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.16), roofSilMat);
        foot.position.set(0, -0.61, 0.04);
        pivot.add(limb, foot);
        return pivot;
      };
      const legL = makeLegPivot(-0.1);
      const legR = makeLegPivot(0.1);

      // Umbrella held in right hand when raining
      const umbrella = new THREE.Group();
      umbrella.position.set(0, -0.44, 0.06);
      umbrella.rotation.x = 1.15;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 6), roofSilMat);
      shaft.position.y = 0.42;
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.2, 14), roofSilMat);
      canopy.position.y = 0.82;
      umbrella.add(shaft, canopy);
      umbrella.visible = false;
      armR.add(umbrella);

      body.add(torso, head, armL, armR, legL, legR);
      g.userData = { body, torso, head, armL, armR, legL, legR, umbrella };
      return g;
    }

    const roofWalkers = [];
    let nextRoofSpawnAt = 4000;
    function updateRoofSilhouettes(now, dt, dayFactor) {
      const isDay = dayFactor > 0.45;
      const isRaining = weatherType === 'rain';
      if (isDay && roofWalkers.length < 2 && now >= nextRoofSpawnAt) {
        nextRoofSpawnAt = now + 9000 + Math.random() * 11000;
        const alongX = Math.random() < 0.65;
        const dir = Math.random() < 0.5 ? 1 : -1;
        const startPos = alongX
          ? new THREE.Vector3(-dir * (skyW / 2 + 0.6), glassY + 0.02, (Math.random() - 0.5) * (skyD - 1.6))
          : new THREE.Vector3((Math.random() - 0.5) * (skyW - 2.0), glassY + 0.02, -dir * (skyD / 2 + 0.6));
        const endPos = alongX
          ? new THREE.Vector3(dir * (skyW / 2 + 0.8), glassY + 0.02, startPos.z + (Math.random() - 0.5) * 1.2)
          : new THREE.Vector3(startPos.x + (Math.random() - 0.5) * 1.2, glassY + 0.02, dir * (skyD / 2 + 0.8));
        const willPeek = Math.random() < 0.6;
        const peekFrac = 0.32 + Math.random() * 0.36;
        const peekPos = new THREE.Vector3().lerpVectors(startPos, endPos, peekFrac);
        const mesh = buildRoofSilhouette();
        mesh.position.copy(startPos);
        scene.add(mesh);
        roofWalkers.push({
          mesh,
          startPos,
          endPos,
          peekPos,
          willPeek,
          hasPeeked: false,
          mode: 'walk',
          peekTimer: 0,
          crouchAmt: 0,
          speed: 1.15 + Math.random() * 0.35,
          phase: Math.random() * Math.PI * 2
        });
      }

      for (let i = roofWalkers.length - 1; i >= 0; i--) {
        const rw = roofWalkers[i];
        const ud = rw.mesh.userData;
        ud.umbrella.visible = isRaining;

        if (rw.mode === 'walk') {
          rw.crouchAmt = Math.max(0, rw.crouchAmt - dt * 2.5);
          const dest = rw.willPeek && !rw.hasPeeked ? rw.peekPos : rw.endPos;
          const toD = dest.clone().sub(rw.mesh.position);
          toD.y = 0;
          const dist = toD.length();
          if (dist < 0.12) {
            if (rw.willPeek && !rw.hasPeeked) {
              rw.hasPeeked = true;
              rw.mode = 'peek';
              rw.peekTimer = 3.5 + Math.random() * 2.5;
            } else {
              scene.remove(rw.mesh);
              roofWalkers.splice(i, 1);
              continue;
            }
          } else {
            const step = Math.min(dist, rw.speed * dt);
            rw.mesh.position.addScaledVector(toD.divideScalar(dist), step);
            const yaw = Math.atan2(toD.x, toD.z);
            rw.mesh.rotation.y += shortestAngleDiff(rw.mesh.rotation.y, yaw) * Math.min(1, dt * 7);
            const swing = Math.sin(now * 0.0065 + rw.phase) * 0.42;
            ud.legL.rotation.x = swing;
            ud.legR.rotation.x = -swing;
            ud.armL.rotation.x = -swing * 0.65;
            ud.armR.rotation.x = isRaining ? -1.15 : swing * 0.65;
          }
        } else if (rw.mode === 'peek') {
          rw.crouchAmt = Math.min(1, rw.crouchAmt + dt * 2.2);
          rw.peekTimer -= dt;
          ud.legL.rotation.x = -rw.crouchAmt * 0.72;
          ud.legR.rotation.x = -rw.crouchAmt * 0.72;
          ud.armL.rotation.x = -rw.crouchAmt * 0.45;
          ud.armR.rotation.x = isRaining ? -1.15 : -rw.crouchAmt * 0.45;
          ud.head.rotation.y = Math.sin(now * 0.002 + rw.phase) * 0.32;
          if (rw.peekTimer <= 0) {
            rw.mode = 'walk';
            ud.head.rotation.y = 0;
          }
        }

        // Apply natural crouch posture (lowers hips & leans torso/head forward to peer down)
        ud.body.position.y = -rw.crouchAmt * 0.24;
        ud.torso.rotation.x = rw.crouchAmt * 0.46;
        ud.armL.position.z = rw.crouchAmt * 0.14;
        ud.armR.position.z = rw.crouchAmt * 0.14;
        ud.head.position.set(0, 1.36 - rw.crouchAmt * 0.12, rw.crouchAmt * 0.26);
        ud.head.rotation.x = rw.crouchAmt * 0.48;
      }
    }

    const skyStars = Array.from({ length: 95 }, () => ({
      x: Math.random() * skyCanvas.width,
      y: Math.random() * skyCanvas.height,
      r: 0.8 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2
    }));
    const skyClouds = Array.from({ length: 9 }, (_, idx) => ({
      x: (idx / 9) * (skyCanvas.width + 260) - 130,
      y: 70 + ((idx * 97) % (skyCanvas.height - 140)),
      scale: 0.85 + (idx % 3) * 0.35,
      speed: 7 + (idx % 4) * 3.0
    }));
    const skyPrecip = Array.from({ length: 75 }, () => ({
      x: Math.random() * skyCanvas.width,
      y: Math.random() * skyCanvas.height,
      speed: 140 + Math.random() * 180,
      size: 1.4 + Math.random() * 2.2,
      sway: Math.random() * Math.PI * 2
    }));
    const glassDrops = Array.from({ length: 34 }, () => ({
      x: Math.random() * glassCanvas.width,
      y: Math.random() * glassCanvas.height,
      r: 2 + Math.random() * 7,
      life: Math.random(),
      dx: (Math.random() - 0.5) * 8,
      dy: 6 + Math.random() * 14
    }));
    const glassSnow = Array.from({ length: 42 }, () => ({
      x: Math.random() * glassCanvas.width,
      y: Math.random() * glassCanvas.height,
      r: 3 + Math.random() * 8,
      alpha: 0
    }));

    let weatherType = 'clear';
    let nextWeatherAt = 16000;
    let lastSkyUpdate = -1000;
    function updateSkylight(now) {
      if (now - lastSkyUpdate < 50 && lastSkyUpdate >= 0) return;
      const dtSky = lastSkyUpdate < 0 ? 0.05 : Math.min(0.25, (now - lastSkyUpdate) * 0.001);
      lastSkyUpdate = now;
      const W = skyCanvas.width;
      const H = skyCanvas.height;
      // 300s (5 minutes) full celestial day-night cycle starting in deep starry night
      const tSec = now * 0.001;
      const cycle = (tSec / 300) % 1;
      const dayFactor = THREE.MathUtils.clamp(Math.sin((cycle - 0.35) * Math.PI * 2) * 0.9 + 0.1, 0, 1);
      const twilight = Math.max(0, 1 - Math.abs(dayFactor - 0.42) * 3.2);

      // Random weather transitions every 18-30 seconds (rainbows only during daytime)
      const isDaytime = dayFactor > 0.55;
      if (now >= nextWeatherAt) {
        const roll = Math.random();
        if (isDaytime && weatherType === 'rain' && roll < 0.5) {
          weatherType = 'rainbow';
        } else if (roll < 0.32) {
          weatherType = 'rain';
        } else if (roll < 0.58) {
          weatherType = 'snow';
        } else if (isDaytime && roll < 0.78) {
          weatherType = 'rainbow';
        } else {
          weatherType = 'clear';
        }
        nextWeatherAt = now + 18000 + Math.random() * 12000;
      }
      if (!isDaytime && weatherType === 'rainbow') {
        weatherType = 'clear';
      }

      const lerpCh = (a, b, t) => Math.round(a + (b - a) * t);
      const overcast = weatherType === 'rain' ? 0.65 : weatherType === 'snow' ? 0.8 : 1.0;
      const topR = Math.round((lerpCh(5, 28, dayFactor) + twilight * 24) * overcast);
      const topG = Math.round((lerpCh(8, 56, dayFactor) + twilight * 10) * overcast);
      const topB = Math.round(lerpCh(22, 102, dayFactor) * overcast);
      const botR = Math.round((lerpCh(12, 68, dayFactor) + twilight * 62) * overcast);
      const botG = Math.round((lerpCh(20, 118, dayFactor) + twilight * 22) * overcast);
      const botB = Math.round(lerpCh(46, 166, dayFactor) * overcast);

      const bgGrad = skyCtx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, `rgb(${topR},${topG},${topB})`);
      bgGrad.addColorStop(1, `rgb(${botR},${botG},${botB})`);
      skyCtx.fillStyle = bgGrad;
      skyCtx.fillRect(0, 0, W, H);

      // Twinkling stars (dimmed by overcast or daylight)
      const starAlpha = Math.max(0, 1 - dayFactor * 1.65) * (weatherType === 'rain' ? 0.25 : 1);
      if (starAlpha > 0.02) {
        for (let i = 0; i < skyStars.length; i++) {
          const st = skyStars[i];
          const tw = 0.55 + 0.45 * Math.sin(tSec * 2.1 + st.phase);
          skyCtx.fillStyle = `rgba(255, 248, 225, ${(starAlpha * tw).toFixed(2)})`;
          skyCtx.beginPath();
          skyCtx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          skyCtx.fill();
        }
      }

      // Moon arc during night phase (cycle 0.0 .. 0.55)
      if (cycle < 0.55) {
        const mProg = cycle / 0.55;
        const mx = 110 + mProg * (W - 220);
        const my = H * 0.52 - Math.sin(mProg * Math.PI) * (H * 0.28);
        const mGlow = skyCtx.createRadialGradient(mx, my, 12, mx, my, 110);
        mGlow.addColorStop(0, 'rgba(255, 248, 214, 0.72)');
        mGlow.addColorStop(0.35, 'rgba(214, 228, 255, 0.22)');
        mGlow.addColorStop(1, 'rgba(214, 228, 255, 0)');
        skyCtx.fillStyle = mGlow;
        skyCtx.beginPath();
        skyCtx.arc(mx, my, 110, 0, Math.PI * 2);
        skyCtx.fill();

        skyCtx.fillStyle = '#fef6dc';
        skyCtx.beginPath();
        skyCtx.arc(mx, my, 24, 0, Math.PI * 2);
        skyCtx.fill();
      }

      // Sun arc during day phase (cycle 0.45 .. 1.0)
      if (cycle >= 0.45) {
        const sProg = (cycle - 0.45) / 0.55;
        const sx = 110 + sProg * (W - 220);
        const sy = H * 0.56 - Math.sin(sProg * Math.PI) * (H * 0.34);
        const sGlow = skyCtx.createRadialGradient(sx, sy, 10, sx, sy, 150);
        sGlow.addColorStop(0, 'rgba(255, 242, 195, 0.92)');
        sGlow.addColorStop(0.3, 'rgba(251, 191, 36, 0.34)');
        sGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        skyCtx.fillStyle = sGlow;
        skyCtx.beginPath();
        skyCtx.arc(sx, sy, 150, 0, Math.PI * 2);
        skyCtx.fill();

        skyCtx.fillStyle = '#fff7d6';
        skyCtx.beginPath();
        skyCtx.arc(sx, sy, 28, 0, Math.PI * 2);
        skyCtx.fill();
      }

      // Update 3D Rainbow Arch opacity smoothly (daytime only)
      const rbTarget = weatherType === 'rainbow' && dayFactor > 0.48 ? 0.32 * Math.min(1, (dayFactor - 0.48) * 3.5) : 0;
      for (let b = 0; b < rainbowMats.length; b++) {
        rainbowMats[b].opacity += (rbTarget - rainbowMats[b].opacity) * Math.min(1, dtSky * 2.5);
      }
      rainbowGroup.visible = rainbowMats[0].opacity > 0.01;

      // Update 3D Falling Rain & Snow particles in real perspective above the glass
      const rainTargetOp = weatherType === 'rain' ? 0.55 : 0;
      rainMat.opacity += (rainTargetOp - rainMat.opacity) * Math.min(1, dtSky * 3.0);
      rainLines.visible = rainMat.opacity > 0.01;
      if (rainLines.visible) {
        for (let i = 0; i < rainCount; i++) {
          const rv = rainVel[i];
          rv.y -= rv.speed * dtSky;
          rv.x += 0.35 * dtSky;
          if (rv.y < glassY + 0.01) {
            rv.y = ROOM_H + 2.55;
            rv.x = (Math.random() - 0.5) * (skyW - 0.6);
            rv.z = (Math.random() - 0.5) * (skyD - 0.6);
          }
          const base = i * 6;
          rainPos[base] = rv.x;
          rainPos[base + 1] = rv.y;
          rainPos[base + 2] = rv.z;
          rainPos[base + 3] = rv.x - 0.04;
          rainPos[base + 4] = rv.y + 0.24;
          rainPos[base + 5] = rv.z - 0.02;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      const snowTargetOp = weatherType === 'snow' ? 0.85 : 0;
      snowMat.opacity += (snowTargetOp - snowMat.opacity) * Math.min(1, dtSky * 2.5);
      snowPoints.visible = snowMat.opacity > 0.01;
      if (snowPoints.visible) {
        for (let i = 0; i < snowCount; i++) {
          const sv = snowVel[i];
          sv.y -= sv.speed * dtSky;
          sv.x += Math.sin(tSec * 1.4 + sv.sway) * 0.28 * dtSky;
          if (sv.y < glassY + 0.01) {
            sv.y = ROOM_H + 2.55;
            sv.x = (Math.random() - 0.5) * (skyW - 0.6);
            sv.z = (Math.random() - 0.5) * (skyD - 0.6);
          }
          const base = i * 3;
          snowPos[base] = sv.x;
          snowPos[base + 1] = sv.y;
          snowPos[base + 2] = sv.z;
        }
        snowGeo.attributes.position.needsUpdate = true;
      }

      // Soft seamless blurred drifting clouds (radial puffs wrapped across seam so no straight line appears)
      const cloudR = lerpCh(120, 245, dayFactor) + Math.round(twilight * 35);
      const cloudG = lerpCh(135, 248, dayFactor);
      const cloudB = lerpCh(175, 255, dayFactor);
      const cloudAlpha = Math.min(0.42, (0.14 + dayFactor * 0.2) * (weatherType === 'rain' ? 1.3 : 1));
      const drawCloudPuff = (px, py, rad) => {
        const g = skyCtx.createRadialGradient(px, py, rad * 0.12, px, py, rad);
        g.addColorStop(0, `rgba(${cloudR},${cloudG},${cloudB},${cloudAlpha.toFixed(2)})`);
        g.addColorStop(0.55, `rgba(${cloudR},${cloudG},${cloudB},${(cloudAlpha * 0.45).toFixed(2)})`);
        g.addColorStop(1, `rgba(${cloudR},${cloudG},${cloudB},0)`);
        skyCtx.fillStyle = g;
        skyCtx.beginPath();
        skyCtx.arc(px, py, rad, 0, Math.PI * 2);
        skyCtx.fill();
      };
      for (let i = 0; i < skyClouds.length; i++) {
        const cl = skyClouds[i];
        const baseX = (cl.x + tSec * cl.speed) % W;
        const cy = cl.y;
        const s = cl.scale;
        [-W, 0, W].forEach((wrapOff) => {
          const cx = baseX + wrapOff;
          if (cx < -180 || cx > W + 180) return;
          drawCloudPuff(cx, cy, 62 * s);
          drawCloudPuff(cx + 38 * s, cy - 14 * s, 72 * s);
          drawCloudPuff(cx + 78 * s, cy - 2 * s, 60 * s);
          drawCloudPuff(cx + 38 * s, cy + 16 * s, 56 * s);
        });
      }

      skyTex.needsUpdate = true;

      // Update glass surface effects (wet raindrops/ripples during rain, frost/snowflakes during snow)
      const gW = glassCanvas.width;
      const gH = glassCanvas.height;
      glassCtx.clearRect(0, 0, gW, gH);
      glassCtx.fillStyle = 'rgba(165, 196, 222, 0.10)';
      glassCtx.fillRect(0, 0, gW, gH);

      if (weatherType === 'rain') {
        for (let i = 0; i < glassDrops.length; i++) {
          const d = glassDrops[i];
          d.life += dtSky * (0.45 + (i % 3) * 0.18);
          d.x = (d.x + d.dx * dtSky + gW) % gW;
          d.y = (d.y + d.dy * dtSky) % gH;
          if (d.life > 1) {
            d.life = 0;
            d.x = Math.random() * gW;
            d.y = Math.random() * gH;
          }
          const alpha = Math.sin(d.life * Math.PI) * 0.52;
          // Expanding raindrop ripple + glistening droplet core
          glassCtx.strokeStyle = `rgba(210, 236, 255, ${(alpha * 0.75).toFixed(2)})`;
          glassCtx.lineWidth = 1.4;
          glassCtx.beginPath();
          glassCtx.arc(d.x, d.y, d.r + d.life * 16, 0, Math.PI * 2);
          glassCtx.stroke();

          glassCtx.fillStyle = `rgba(235, 248, 255, ${alpha.toFixed(2)})`;
          glassCtx.beginPath();
          glassCtx.arc(d.x, d.y, 2.2, 0, Math.PI * 2);
          glassCtx.fill();
        }
      }

      // Snowflakes settling & slowly melting on the glass
      let anySnowOnGlass = false;
      for (let i = 0; i < glassSnow.length; i++) {
        const sn = glassSnow[i];
        if (weatherType === 'snow') {
          if (sn.alpha <= 0.01 && Math.random() < 0.08) {
            sn.x = Math.random() * gW;
            sn.y = Math.random() * gH;
          }
          sn.alpha = Math.min(0.62, sn.alpha + dtSky * 0.22);
        } else {
          sn.alpha = Math.max(0, sn.alpha - dtSky * 0.14);
        }
        if (sn.alpha > 0.02) {
          anySnowOnGlass = true;
          const sg = glassCtx.createRadialGradient(sn.x, sn.y, 0, sn.x, sn.y, sn.r * 2.2);
          sg.addColorStop(0, `rgba(248, 252, 255, ${sn.alpha.toFixed(2)})`);
          sg.addColorStop(0.5, `rgba(230, 242, 255, ${(sn.alpha * 0.45).toFixed(2)})`);
          sg.addColorStop(1, 'rgba(230, 242, 255, 0)');
          glassCtx.fillStyle = sg;
          glassCtx.beginPath();
          glassCtx.arc(sn.x, sn.y, sn.r * 2.2, 0, Math.PI * 2);
          glassCtx.fill();
        }
      }
      if (weatherType === 'snow' && anySnowOnGlass) {
        const frost = glassCtx.createRadialGradient(gW / 2, gH / 2, gH * 0.35, gW / 2, gH / 2, gW * 0.6);
        frost.addColorStop(0, 'rgba(240, 248, 255, 0)');
        frost.addColorStop(1, 'rgba(235, 246, 255, 0.22)');
        glassCtx.fillStyle = frost;
        glassCtx.fillRect(0, 0, gW, gH);
      }

      glassTex.needsUpdate = true;
      updateRoofSilhouettes(now, dtSky, dayFactor);

      // Project dynamic skylight beam & atmospheric light shaft into the gallery interior
      const skyBeamCol = new THREE.Color(0x8cb4f5);
      const dayBeamCol = new THREE.Color(0xfff1cc);
      const twiBeamCol = new THREE.Color(0xf4a261);
      skyBeamCol.lerp(dayBeamCol, dayFactor);
      if (twilight > 0.05) {
        skyBeamCol.lerp(twiBeamCol, Math.min(0.65, twilight * 0.7));
      }
      let beamInt = 0.38 + dayFactor * 1.15;
      let shaftOp = 0.014 + dayFactor * 0.036;
      if (weatherType === 'rain') {
        skyBeamCol.lerp(new THREE.Color(0x6c88a8), 0.55);
        beamInt *= 0.45;
        shaftOp *= 0.35;
      } else if (weatherType === 'snow') {
        skyBeamCol.lerp(new THREE.Color(0xdbeafe), 0.45);
        beamInt *= 0.72;
        shaftOp *= 0.65;
      } else if (weatherType === 'rainbow') {
        skyBeamCol.lerp(new THREE.Color(0xfde68a), 0.3);
        beamInt *= 1.08;
        shaftOp *= 1.15;
      }

      // Move real shadow-casting SpotLight & floor light pool with the sun/moon arc
      const arcProg = cycle >= 0.45 ? (cycle - 0.45) / 0.55 : cycle / 0.55;
      const celestialX = (arcProg - 0.5) * 6.2;
      const celestialZ = -Math.sin(arcProg * Math.PI) * 2.2;
      const targetX = -celestialX * 0.65;
      const targetZ = -celestialZ * 0.55;

      skylightBeamLight.color.copy(skyBeamCol);
      skylightBeamLight.intensity = beamInt * 1.25;
      skylightBeamLight.position.set(celestialX, ROOM_H + 5.2, celestialZ);
      skylightBeamLight.target.position.set(targetX, 0, targetZ);
      skylightBeamLight.target.updateMatrixWorld();

      floorPoolMat.color.copy(skyBeamCol);
      floorPoolMat.opacity = Math.min(0.26, shaftOp * 4.2);
      skylightFloorPool.position.set(targetX, 0.014, targetZ);

      activeSkylightColor.copy(skyBeamCol);
      activeSkylightTarget.set(targetX, 0, targetZ);
      activeSkylightStrength = THREE.MathUtils.clamp(beamInt / 1.5, 0.12, 1.0);
    }
    updateSkylight(0);

    // Skylight beams embedded inside the lower half of the 0.44m recessed frame (under the glass)
    for (let bx = -4; bx <= 4; bx += 2) {
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.22, skyD - 0.12),
        new THREE.MeshStandardMaterial({ color: 0x1c1e26, roughness: 0.6 })
      );
      beam.position.set(bx, ROOM_H + 0.11, 0);
      scene.add(beam);
    }

    // Ceiling Museum Track Lighting Rails (aligned directly above artwork & pedestal spot positions)
    const trackMat = new THREE.MeshStandardMaterial({ color: 0x1f2430, metalness: 0.65, roughness: 0.4 });
    const fixtureMat = new THREE.MeshStandardMaterial({ color: 0x161922, metalness: 0.72, roughness: 0.32 });
    const trackY = ROOM_H - 0.24;
    const addTrackRail = (w, d, x, z, ry = 0) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), trackMat);
      rail.position.set(x, trackY, z);
      rail.rotation.y = ry;
      scene.add(rail);
      const len = Math.max(w, d);
      const count = Math.max(2, Math.round(len / 4.5));
      for (let i = 0; i < count; i++) {
        const frac = count === 1 ? 0.5 : i / (count - 1) - 0.5;
        const off = frac * (len - 1);
        const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 6), trackMat);
        hanger.position.set(x + Math.cos(ry) * off, ROOM_H - 0.12, z - Math.sin(ry) * off);
        scene.add(hanger);
      }
    };
    const railR = R_IN - 1.71;
    WALL_META.forEach((w) => {
      addTrackRail(WALL_W - 1.8, 0.09, w.outX * railR, w.outZ * railR, w.ry);
    });
    addTrackRail(2.8, 0.09, 0, 1.4, 0); // Center sculpture hero rail

    function createTrackSpotlight(spotPos, targetPos, alwaysLit) {
      const mount = new THREE.Group();
      mount.position.set(spotPos.x, trackY, spotPos.z);

      // Track adapter & vertical stem from rail down to lamp head
      const adapter = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.11), trackMat);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), trackMat);
      stem.position.y = -0.11;
      mount.add(adapter, stem);

      // Projector lamp head aimed directly at targetPos
      const headPivot = new THREE.Group();
      headPivot.position.set(0, -0.22, 0);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.28, 14), fixtureMat);
      can.rotation.x = Math.PI / 2;
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.014, 8, 14), trackMat);
      bezel.position.z = 0.14;
      const lensMat = new THREE.MeshBasicMaterial({
        color: alwaysLit ? 0xfff3d1 : 0x3b352a
      });
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.078, 14), lensMat);
      lens.position.z = 0.142;
      headPivot.add(can, bezel, lens);
      mount.add(headPivot);

      scene.add(mount);
      headPivot.lookAt(targetPos);
      return lensMat;
    }

    // Physical ceiling projector lamp for the central pedestal/AART sculpture
    createTrackSpotlight(new THREE.Vector3(0, 6.32, 1.4), new THREE.Vector3(0, 1.6, 0), true);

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

    // Wall Zone Projections (large Chinese-only light-projected typography directly on the dark wall)
    function addWallSign(text, _subtext, x, y, z, ry) {
      const signGroup = new THREE.Group();
      signGroup.position.set(x, y, z);
      signGroup.rotation.y = ry;

      const c = document.createElement('canvas');
      c.width = 1200;
      c.height = 200;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, c.width, c.height);

      // Clean Chinese projected typography at original sign scale (no backing glow/box, no English subtitle)
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 54px "Noto Serif TC", serif';
      ctx.shadowColor = 'rgba(255, 224, 160, 0.9)';
      ctx.shadowBlur = 20;
      ctx.fillStyle = 'rgba(255, 248, 228, 0.95)';
      ctx.fillText(text, 600, 92);
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#fff9eb';
      ctx.fillText(text, 600, 92);

      // Subtle projected light underline
      ctx.shadowColor = 'rgba(226, 184, 116, 0.75)';
      ctx.shadowBlur = 12;
      const lineGrad = ctx.createLinearGradient(300, 0, 900, 0);
      lineGrad.addColorStop(0, 'rgba(226, 184, 116, 0)');
      lineGrad.addColorStop(0.5, 'rgba(226, 184, 116, 0.68)');
      lineGrad.addColorStop(1, 'rgba(226, 184, 116, 0)');
      ctx.fillStyle = lineGrad;
      ctx.fillRect(300, 146, 600, 2.5);

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      const projPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 0.94),
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      projPlane.position.z = 0.025;
      signGroup.add(projPlane);

      scene.add(signGroup);
      return signGroup;
    }

    // Hang each artist's wall sign, framed portrait & works on one dedicated wall of the 7-sided heptagon
    const wallSignGroups = [];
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

    // Shared texture loader with concurrency-limited queue (4 at a time) + cache
    const sharedTexLoader = new THREE.TextureLoader();
    const texCache = new Map();
    const texQueue = [];
    let texInFlight = 0;

    function pumpTexQueue() {
      while (texInFlight < 4 && texQueue.length > 0) {
        const job = texQueue.shift();
        if (texCache.has(job.url)) {
          job.onLoad(texCache.get(job.url));
          continue;
        }
        texInFlight++;
        sharedTexLoader.load(
          job.url,
          (tex) => {
            tex.encoding = THREE.sRGBEncoding;
            texCache.set(job.url, tex);
            texInFlight--;
            job.onLoad(tex);
            pumpTexQueue();
          },
          undefined,
          () => {
            texInFlight--;
            pumpTexQueue();
          }
        );
      }
    }

    function loadTextureQueued(url, onLoad) {
      if (texCache.has(url)) {
        onLoad(texCache.get(url));
        return;
      }
      texQueue.push({ url, onLoad });
      pumpTexQueue();
    }

    function buildArtworkFrames() {
      // Clear previous if refreshing
      artworkNodes.forEach((node) => scene.remove(node.group));
      artworkNodes.length = 0;
      artistNodes.forEach((node) => scene.remove(node.group));
      artistNodes.length = 0;
      wallSignGroups.forEach((sg) => scene.remove(sg));
      wallSignGroups.length = 0;
      clickableMeshes.length = 0;

      const WALL_HERO_CONFIG = [
        {
          heroId: 'w1-5',
          signTitle: '閉館之後，劍鋒上的復仇仍在低語',
          signSub: 'AFTER CLOSING… THE BLADE STILL WHISPERS VENGEANCE'
        },
        {
          heroId: 'w2-5',
          signTitle: '閉館之後，人魚帶著金鱗游出了畫框',
          signSub: 'AFTER CLOSING… THE GOLDEN MERMAID SWIMS FREE'
        },
        {
          heroId: 'w3-3',
          signTitle: '閉館之後，誰偷咬了一口深夜的漢堡？',
          signSub: 'AFTER CLOSING… WHO TOOK A BITE AT MIDNIGHT?'
        },
        {
          heroId: 'w4-5',
          signTitle: '閉館之後，深海巨獸正悄悄張開巨口',
          signSub: 'AFTER CLOSING… THE LEVIATHAN RISES FROM THE DEEP'
        },
        {
          heroId: 'w5-4',
          signTitle: '閉館之後，擠出的顏料長出了雙腳',
          signSub: 'AFTER CLOSING… SPILLED PAINT FINDS ITS OWN FEET'
        },
        {
          heroId: 'w6-3',
          signTitle: '閉館之後，小象踏破了畫紙的邊界',
          signSub: 'AFTER CLOSING… THE LITTLE ELEPHANT STEPS OUT'
        },
        {
          heroId: 'w7-5',
          signTitle: '閉館之後，覆面的繁花仍在夜色中綻放',
          signSub: 'AFTER CLOSING… FLOWERS BLOOM IN THE SILENT DARK'
        }
      ];

      // Spacious whole-wall salon slots: centered enlarged Hero + generously spaced staggered supporting works
      const SUPPORT_SLOTS = [
        { s: -5.15, y: 3.25 },
        { s: -2.95, y: 1.50 },
        { s: 2.95, y: 3.25 },
        { s: 5.15, y: 1.50 },
        { s: 6.85, y: 3.15 }
      ];

      const artists = state.artists || [];
      const placements = [];

      artists.forEach((artist, wIdx) => {
        const wm = WALL_META[wIdx % WALL_META.length];
        const cfg = WALL_HERO_CONFIG[wIdx % WALL_HERO_CONFIG.length];
        const works = artist.works || [];
        const wallR = R_IN - 0.06;

        // 3D relief poetic "閉館之後…" wall sign (no artist name) inspired by the wall's hero artwork
        wallSignGroups.push(
          addWallSign(
            cfg.signTitle,
            cfg.signSub,
            wm.outX * (R_IN - 0.04),
            5.32,
            wm.outZ * (R_IN - 0.04),
            wm.ry
          )
        );

        const heroWork = works.find((w) => w.id === cfg.heroId) || works[0];
        const otherWorks = works.filter((w) => w !== heroWork);

        // Enlarged Hero Artwork centerpiece at exact wall center
        if (heroWork) {
          placements.push({
            work: heroWork,
            artist,
            isHero: true,
            pos: new THREE.Vector3(
              wm.outX * wallR,
              2.68,
              wm.outZ * wallR
            ),
            ry: wm.ry
          });
        }

        // Supporting works staggered across the whole wall
        otherWorks.forEach((work, k) => {
          const slot = SUPPORT_SLOTS[k] || { s: -4.2 + k * 2.1, y: 2.3 };
          placements.push({
            work,
            artist,
            isHero: false,
            pos: new THREE.Vector3(
              wm.outX * wallR + wm.rightX * slot.s,
              slot.y,
              wm.outZ * wallR + wm.rightZ * slot.s
            ),
            ry: wm.ry
          });
        });
      });

      const frameMat = new THREE.MeshStandardMaterial({ color: 0x2b241f, roughness: 0.38, metalness: 0.12 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xb88b4a, roughness: 0.35, metalness: 0.55 });
      const matboardMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.85 });

      function createHollowFrameGeo(outerW, outerH, innerW, innerH, depth, bevel) {
        const s = new THREE.Shape();
        s.moveTo(-outerW / 2, -outerH / 2);
        s.lineTo(outerW / 2, -outerH / 2);
        s.lineTo(outerW / 2, outerH / 2);
        s.lineTo(-outerW / 2, outerH / 2);
        s.closePath();
        const h = new THREE.Path();
        h.moveTo(-innerW / 2, -innerH / 2);
        h.lineTo(-innerW / 2, innerH / 2);
        h.lineTo(innerW / 2, innerH / 2);
        h.lineTo(innerW / 2, -innerH / 2);
        h.closePath();
        s.holes.push(h);
        return new THREE.ExtrudeGeometry(s, {
          depth,
          bevelEnabled: bevel > 0,
          bevelThickness: bevel,
          bevelSize: bevel,
          bevelSegments: 2
        });
      }

      function createRecessedFrameRig(group, artW, artH, userData, clickableList) {
        const outerFrame = new THREE.Mesh(
          createHollowFrameGeo(artW + 0.38, artH + 0.38, artW + 0.22, artH + 0.22, 0.085, 0.012),
          frameMat
        );
        outerFrame.position.z = 0.005;
        outerFrame.castShadow = false;
        outerFrame.userData = userData;

        const innerTrim = new THREE.Mesh(
          createHollowFrameGeo(artW + 0.24, artH + 0.24, artW + 0.19, artH + 0.19, 0.052, 0.004),
          trimMat
        );
        innerTrim.position.z = 0.012;
        innerTrim.userData = userData;

        const matboard = new THREE.Mesh(
          createHollowFrameGeo(artW + 0.22, artH + 0.22, artW - 0.01, artH - 0.01, 0.026, 0.004),
          matboardMat
        );
        matboard.position.z = 0.018;
        matboard.userData = userData;

        const backboard = new THREE.Mesh(
          new THREE.BoxGeometry(artW + 0.22, artH + 0.22, 0.014),
          frameMat
        );
        backboard.position.z = 0.007;
        backboard.userData = userData;

        group.add(backboard, matboard, innerTrim, outerFrame);
        if (clickableList) {
          clickableList.push(outerFrame, innerTrim, matboard);
        }

        return (newW, newH) => {
          outerFrame.geometry.dispose();
          outerFrame.geometry = createHollowFrameGeo(newW + 0.38, newH + 0.38, newW + 0.22, newH + 0.22, 0.085, 0.012);
          innerTrim.geometry.dispose();
          innerTrim.geometry = createHollowFrameGeo(newW + 0.24, newH + 0.24, newW + 0.19, newH + 0.19, 0.052, 0.004);
          matboard.geometry.dispose();
          matboard.geometry = createHollowFrameGeo(newW + 0.22, newH + 0.22, newW - 0.01, newH - 0.01, 0.026, 0.004);
          backboard.geometry.dispose();
          backboard.geometry = new THREE.BoxGeometry(newW + 0.22, newH + 0.22, 0.014);
        };
      }

      placements.forEach(({ work, artist, isHero, pos, ry }) => {
        const group = new THREE.Group();
        group.position.copy(pos);
        group.rotation.y = ry;

        const initW = isHero ? 2.05 : 1.15;
        const initH = isHero ? 2.25 : 1.42;
        const resizeFrame = createRecessedFrameRig(group, initW, initH, { workId: work.id }, clickableMeshes);

        const artMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.62,
          metalness: 0.02,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.16
        });
        const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(initW, initH), artMat);
        artPlane.position.z = 0.016;
        artPlane.userData = { workId: work.id };
        group.add(artPlane);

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
        placard.position.set(0, -(initH + 0.38) / 2 - 0.28, 0.01);
        placard.userData = { workId: work.id };
        group.add(placard);

        // Load artwork texture via staggered queue & adapt frame aspect ratio (portrait vs landscape)
        const imgSrc = getWorkImageSrc(work, artist);
        loadTextureQueued(imgSrc, (tex) => {
          artMat.map = tex;
          artMat.emissiveMap = tex;
          artMat.needsUpdate = true;

          if (tex.image && tex.image.width && tex.image.height) {
            const aspect = tex.image.width / tex.image.height;
            const maxSide = isHero ? 2.55 : 1.38;
            const artW = aspect >= 1 ? maxSide : maxSide * aspect;
            const artH = aspect >= 1 ? maxSide / aspect : maxSide;
            artPlane.geometry.dispose();
            artPlane.geometry = new THREE.PlaneGeometry(artW, artH);
            resizeFrame(artW, artH);
            placard.position.set(0, -(artH + 0.38) / 2 - 0.26, 0.01);
          }
        });

        // Compute ideal viewing position (further back for enlarged hero centerpiece) & ceiling spotlight
        const normal = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
        const viewPos = pos.clone().addScaledVector(normal, isHero ? 3.55 : 2.55);
        viewPos.y = isHero ? 2.05 : 1.72;
        const spotPos = pos.clone().addScaledVector(normal, 1.65);
        spotPos.y = 6.28;
        const spotLensMat = createTrackSpotlight(spotPos, pos, false);
        // Camera forward is (-sin(yaw), 0, -cos(yaw)), so to face -normal we need yaw = atan2(normal.x, normal.z)
        const viewYaw = Math.atan2(normal.x, normal.z);

        clickableMeshes.push(artPlane, placard);
        artworkNodes.push({
          workId: work.id,
          mediumKey: work.mediumKey,
          group,
          artPos: pos.clone(),
          spotPos,
          spotLensMat,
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

    let touchLookActive = false;
    let touchPressTimer = null;
    let activeTouchId = null;

    const clearTouchLook = () => {
      if (touchPressTimer) {
        clearTimeout(touchPressTimer);
        touchPressTimer = null;
      }
      touchLookActive = false;
      activeTouchId = null;
      stageWrap.classList.remove('is-touch-looking', 'is-camera-active');
    };

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        clearTouchLook();
        activeTouchId = e.pointerId;
        isDragging = true;
        dragMoved = false;
        prevPointer = { x: e.clientX, y: e.clientY };
        downPointer = { x: e.clientX, y: e.clientY };
        touchPressTimer = setTimeout(() => {
          if (isDragging && !dragMoved && activeTouchId === e.pointerId) {
            touchLookActive = true;
            glideTarget = null;
            stageWrap.classList.add('is-touch-looking', 'is-camera-active');
            if (navigator.vibrate) navigator.vibrate(35);
          }
        }, 260);
        return;
      }
      isDragging = true;
      dragMoved = false;
      prevPointer = { x: e.clientX, y: e.clientY };
      downPointer = { x: e.clientX, y: e.clientY };
      glideTarget = null;
      stageWrap.classList.add('is-camera-active');
    });

    canvas.addEventListener(
      'touchmove',
      (e) => {
        if (touchLookActive) {
          e.preventDefault();
        }
      },
      { passive: false }
    );

    window.addEventListener('pointermove', (e) => {
      if (!isDragging) {
        if (e.target === canvas && e.pointerType !== 'touch') {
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
      const movedDist = Math.hypot(e.clientX - downPointer.x, e.clientY - downPointer.y);

      if (e.pointerType === 'touch') {
        if (!touchLookActive) {
          // Swiping immediately without long-press -> let page scroll naturally
          if (movedDist > 10) {
            isDragging = false;
            dragMoved = true;
            clearTouchLook();
          }
          return;
        }
        if (movedDist > 8) dragMoved = true;
        player.yaw -= dx * 0.0052;
        player.pitch = Math.max(-0.65, Math.min(0.65, player.pitch - dy * 0.004));
        prevPointer = { x: e.clientX, y: e.clientY };
        return;
      }

      if (movedDist > 8) {
        dragMoved = true;
      }
      if (dragMoved) {
        player.yaw -= dx * 0.0042;
        player.pitch = Math.max(-0.65, Math.min(0.65, player.pitch - dy * 0.0032));
      }
      prevPointer = { x: e.clientX, y: e.clientY };
    });

    const finishPointer = (e) => {
      if (!isDragging) {
        clearTouchLook();
        return;
      }
      const wasTouchLook = touchLookActive;
      isDragging = false;
      clearTouchLook();
      if (!dragMoved && !wasTouchLook && e.target === canvas) {
        handleCanvasClick(e);
      }
    };
    window.addEventListener('pointerup', finishPointer);
    window.addEventListener('pointercancel', () => {
      isDragging = false;
      clearTouchLook();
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

    // --- Interactive 3D Gallery Companions, Audio Ambience & First-Person Props ---
    const roamCompanions = [];
    let firstPersonHand = null;
    let lastEatTrigger = 0;

    // Web Audio API synthesizer (eagle screech, ocean tide swells, cat meows, dog barks)
    let audioCtx = null;
    let isGalleryMuted = false;
    let noiseBuffer = null;
    let lastBirdSound = 0;
    let lastCatSound = 0;
    let lastDogSound = 0;
    let lastElephantSound = 0;
    let lastOceanSound = 0;

    function ensureAudio() {
      if (isGalleryMuted) return null;
      if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      if (audioCtx && !noiseBuffer) {
        const bufSize = audioCtx.sampleRate * 4;
        noiseBuffer = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < bufSize; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + w * 0.029;
          b1 = 0.985 * b1 + w * 0.032;
          b2 = 0.95 * b2 + w * 0.048;
          data[i] = (b0 + b1 + b2) * 0.55;
        }
      }
      return audioCtx;
    }

    function playEagleScreech() {
      const ctx = ensureAudio();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;

      // Fierce raptor shriek: sharp upward attack -> piercing downward scream + raspy throat noise
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(2400, t);
      filt.frequency.linearRampToValueAtTime(3100, t + 0.08);
      filt.frequency.exponentialRampToValueAtTime(1450, t + 0.95);
      filt.Q.value = 4.2;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, t);
      master.gain.linearRampToValueAtTime(0.008, t + 0.045);
      master.gain.setValueAtTime(0.006, t + 0.38);
      master.gain.exponentialRampToValueAtTime(0.001, t + 1.05);

      // Rough vocal-cord FM growl (55 Hz)
      const fm = ctx.createOscillator();
      const fmGain = ctx.createGain();
      fm.frequency.value = 58;
      fmGain.gain.value = 140;
      fm.connect(fmGain);

      [0, 19].forEach((detune) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(2150 + detune, t);
        osc.frequency.exponentialRampToValueAtTime(2980 + detune, t + 0.09);
        osc.frequency.exponentialRampToValueAtTime(1380 + detune, t + 0.98);
        fmGain.connect(osc.frequency);
        osc.connect(filt);
        osc.start(t);
        osc.stop(t + 1.08);
      });

      // Raspy breathy air layer
      if (noiseBuffer) {
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = noiseBuffer;
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, t);
        nGain.gain.linearRampToValueAtTime(0.18, t + 0.06);
        nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
        nSrc.connect(nGain);
        nGain.connect(filt);
        nSrc.start(t);
        nSrc.stop(t + 1.05);
      }

      fm.start(t);
      fm.stop(t + 1.08);
      filt.connect(master);
      master.connect(ctx.destination);
    }

    function playOceanWave() {
      const ctx = ensureAudio();
      if (!ctx || ctx.state !== 'running' || !noiseBuffer) return;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(110, t);
      lpf.frequency.exponentialRampToValueAtTime(520, t + 1.5);
      lpf.frequency.exponentialRampToValueAtTime(120, t + 3.8);
      lpf.Q.value = 0.7;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 1.35);
      g.gain.exponentialRampToValueAtTime(0.001, t + 3.9);

      src.connect(lpf);
      lpf.connect(g);
      g.connect(ctx.destination);
      src.start(t);
      src.stop(t + 3.95);
    }

    const wavCache = new Map();
    function playCachedWav(url, volume) {
      const ctx = ensureAudio();
      if (!ctx) return;
      let entry = wavCache.get(url);
      if (!entry) {
        entry = { buffer: null, loading: false };
        wavCache.set(url, entry);
      }
      if (!entry.buffer && !entry.loading) {
        entry.loading = true;
        fetch(url)
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))))
          .then((buf) => ctx.decodeAudioData(buf))
          .then((decoded) => {
            entry.buffer = decoded;
          })
          .catch(() => {
            entry.loading = false;
          });
      }
      const trigger = (c) => {
        if (isGalleryMuted || !entry.buffer || !c || c.state !== 'running') return false;
        const src = c.createBufferSource();
        src.buffer = entry.buffer;
        const g = c.createGain();
        g.gain.value = volume;
        src.connect(g);
        g.connect(c.destination);
        src.start();
        return true;
      };
      if (!trigger(ctx)) {
        setTimeout(() => trigger(audioCtx), 320);
      }
    }

    function playCatMeow() {
      playCachedWav('assets/cat-meow.wav', 0.045);
    }

    function playBigDogBark() {
      playCachedWav('assets/big-dog-bark.wav', 0.11);
    }

    function playLeviathanChomp() {
      const ctx = ensureAudio();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.22);

      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(360, t);
      lpf.frequency.exponentialRampToValueAtTime(110, t + 0.22);

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

      osc.connect(lpf);
      lpf.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    }

    function playElephantTrumpet() {
      const ctx = ensureAudio();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const bpf = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(620, t + 0.14);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.28);
      osc.frequency.exponentialRampToValueAtTime(290, t + 0.52);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(510, t);
      overtone.frequency.exponentialRampToValueAtTime(930, t + 0.14);
      overtone.frequency.exponentialRampToValueAtTime(435, t + 0.52);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(16, t);
      lfoGain.gain.setValueAtTime(18, t);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      bpf.type = 'bandpass';
      bpf.frequency.setValueAtTime(950, t);
      bpf.frequency.exponentialRampToValueAtTime(1450, t + 0.15);
      bpf.frequency.exponentialRampToValueAtTime(750, t + 0.52);
      bpf.Q.value = 1.9;

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.022, t + 0.06);
      g.gain.setValueAtTime(0.02, t + 0.26);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.54);

      osc.connect(bpf);
      overtone.connect(bpf);
      bpf.connect(g);
      g.connect(ctx.destination);

      lfo.start(t);
      osc.start(t);
      overtone.start(t);
      lfo.stop(t + 0.56);
      osc.stop(t + 0.56);
      overtone.stop(t + 0.56);
    }

    function playDuckQuack() {
      const ctx = ensureAudio();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;

      for (let i = 0; i < 2; i++) {
        const s = t + i * 0.19;
        const osc = ctx.createOscillator();
        const bpf = ctx.createBiquadFilter();
        const g = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(390 + i * 25, s);
        osc.frequency.exponentialRampToValueAtTime(250, s + 0.12);

        bpf.type = 'bandpass';
        bpf.frequency.setValueAtTime(980, s);
        bpf.frequency.exponentialRampToValueAtTime(720, s + 0.12);
        bpf.Q.value = 3.2;

        g.gain.setValueAtTime(0.001, s);
        g.gain.linearRampToValueAtTime(0.02, s + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, s + 0.13);

        osc.connect(bpf);
        bpf.connect(g);
        g.connect(ctx.destination);
        osc.start(s);
        osc.stop(s + 0.15);
      }
    }

    function playDeerCall() {
      const ctx = ensureAudio();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(430, t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.09);
      osc.frequency.exponentialRampToValueAtTime(310, t + 0.36);

      sub.type = 'sine';
      sub.frequency.setValueAtTime(215, t);
      sub.frequency.exponentialRampToValueAtTime(155, t + 0.36);

      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(980, t);
      lpf.Q.value = 1.4;

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.018, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

      osc.connect(lpf);
      sub.connect(lpf);
      lpf.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      sub.start(t);
      osc.stop(t + 0.4);
      sub.stop(t + 0.4);
    }

    function playDogBark() {
      const ctx = ensureAudio();
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;

      // Realistic punchy puppy "Woof! Woof!" with chesty pitch drop + breathy attack burst
      for (let i = 0; i < 2; i++) {
        const s = t + i * 0.2;
        const osc = ctx.createOscillator();
        const lpf = ctx.createBiquadFilter();
        const g = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(240 + i * 25, s);
        osc.frequency.exponentialRampToValueAtTime(105, s + 0.09);

        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(1100, s);
        lpf.frequency.exponentialRampToValueAtTime(340, s + 0.1);
        lpf.Q.value = 2.2;

        g.gain.setValueAtTime(0.001, s);
        g.gain.linearRampToValueAtTime(0.026, s + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, s + 0.105);

        osc.connect(lpf);
        lpf.connect(g);
        g.connect(ctx.destination);
        osc.start(s);
        osc.stop(s + 0.12);

        if (noiseBuffer) {
          const nSrc = ctx.createBufferSource();
          nSrc.buffer = noiseBuffer;
          const nFilt = ctx.createBiquadFilter();
          nFilt.type = 'bandpass';
          nFilt.frequency.value = 680;
          nFilt.Q.value = 1.5;
          const nG = ctx.createGain();
          nG.gain.setValueAtTime(0.001, s);
          nG.gain.linearRampToValueAtTime(0.09, s + 0.01);
          nG.gain.exponentialRampToValueAtTime(0.001, s + 0.085);
          nSrc.connect(nFilt);
          nFilt.connect(nG);
          nG.connect(ctx.destination);
          nSrc.start(s);
          nSrc.stop(s + 0.095);
        }
      }
    }

    // Crowd murmur drone removed per user preference (no hollow background noise)

    function getCompanionSpec(work) {
      const id = work.id;
      if (id === 'w1-2' || id === 'w1-3') return { kind: 'hand', item: 'soda' };
      if (id === 'w3-2') return { kind: 'hand', item: 'extinguisher' };
      if (id === 'w7-2') return { kind: 'hand', item: 'boba' };
      if (id === 'w3-3') return { kind: 'hand', item: 'burger' };
      if (id === 'w4-2') return { kind: 'hand', item: 'apple' };
      if (id === 'w2-3' || id === 'w3-5' || id === 'w4-3' || id === 'w5-3') return { kind: 'hand', item: 'cake' };
      if (id === 'w4-1') return { kind: 'bird' };
      if (id === 'w2-5') return { kind: 'mermaid' };
      if (id === 'w5-5') return { kind: 'fish', color: 0xea580c, accent: 0xfef3c7 };
      if (id === 'w4-4') return { kind: 'fish', color: 0x059669, accent: 0xf59e0b };
      if (id === 'w4-5') return { kind: 'leviathan' };
      if (id === 'w7-3') return { kind: 'fish', color: 0xf97316, accent: 0xfef08a };
      if (id === 'w3-1' || id === 'w5-1') return { kind: 'walker', style: 'fox', color: 0x1e3a8a };
      if (id === 'w5-2') return { kind: 'walker', style: 'duck', color: 0xffffff };
      if (id === 'w3-4' || id === 'w7-4') return { kind: 'walker', style: 'bear', color: 0x22c55e };
      if (id === 'w7-1') return { kind: 'walker', style: 'envy', color: 0x6d28d9 };
      if (id === 'w5-4') return { kind: 'paint_tube' };
      if (id === 'w1-4') return { kind: 'walker', style: 'pearl', color: 0xca8a04 };
      if (id === 'w1-5') return { kind: 'walker', style: 'judith', color: 0xb45309 };
      if (id === 'w2-1') return { kind: 'walker', style: 'purple_girl', color: 0xa855f7 };
      if (id === 'w7-5') return { kind: 'walker', style: 'flora', color: 0x6ee7b7 };
      return { kind: 'walker', style: 'visitor', color: 0xd4a359 };
    }

    function clearAllCompanions() {
      roamCompanions.forEach((c) => scene.remove(c.group));
      roamCompanions.length = 0;
      if (firstPersonHand) {
        camera.remove(firstPersonHand);
        firstPersonHand = null;
      }
      targetMood = DEFAULT_MOOD;
    }

    function buildBirdMesh() {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.45 });
      const chestMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 });
      const headMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
      const beakMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.3 });
      const wingMatL = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48, side: THREE.DoubleSide });
      const wingMatR = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.48, side: THREE.DoubleSide });
      const tipMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.5, side: THREE.DoubleSide });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), bodyMat);
      body.scale.set(0.9, 0.82, 1.7);
      g.add(body);

      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), chestMat);
      chest.position.set(0, -0.05, 0.12);
      g.add(chest);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), headMat);
      head.position.set(0, 0.1, 0.36);
      g.add(head);

      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 8), beakMat);
      beak.rotation.x = Math.PI / 2 + 0.18;
      beak.position.set(0, 0.06, 0.53);
      g.add(beak);

      // Eyes
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      [-0.1, 0.1].forEach((ex) => {
        const ring = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), ringMat);
        ring.position.set(ex, 0.13, 0.44);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
        pupil.position.set(ex * 1.05, 0.13, 0.46);
        g.add(ring, pupil);
      });

      // Fanned tail feathers
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.34), tipMat);
      tail.position.set(0, 0.02, -0.42);
      g.add(tail);

      const leftWing = new THREE.Group();
      const lwInner = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.03, 0.3), wingMatL);
      lwInner.position.x = -0.27;
      const lwTip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.22), tipMat);
      lwTip.position.set(-0.66, 0, -0.04);
      leftWing.add(lwInner, lwTip);
      leftWing.position.set(-0.1, 0.06, 0.06);
      g.add(leftWing);

      const rightWing = new THREE.Group();
      const rwInner = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.03, 0.3), wingMatR);
      rwInner.position.x = 0.27;
      const rwTip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.22), tipMat);
      rwTip.position.set(0.66, 0, -0.04);
      rightWing.add(rwInner, rwTip);
      rightWing.position.set(0.1, 0.06, 0.06);
      g.add(rightWing);

      g.userData.leftWing = leftWing;
      g.userData.rightWing = rightWing;
      return g;
    }

    function buildFishMesh(color, accent) {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.25,
        roughness: 0.3
      });
      const finMat = new THREE.MeshStandardMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: 0.22,
        roughness: 0.35,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide
      });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), bodyMat);
      body.scale.set(0.72, 1.05, 1.5);
      g.add(body);

      // Flowing double-veil goldfish tail
      const tailGroup = new THREE.Group();
      tailGroup.position.z = -0.32;
      [-0.08, 0.08].forEach((ang) => {
        const lobe = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 5), finMat);
        lobe.rotation.x = -Math.PI / 2;
        lobe.rotation.z = ang;
        lobe.scale.set(0.18, 1, 1);
        lobe.position.set(ang * 0.6, 0, -0.18);
        tailGroup.add(lobe);
      });
      g.add(tailGroup);

      const topFin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), finMat);
      topFin.position.set(0, 0.25, -0.02);
      topFin.scale.set(0.18, 1, 1);
      g.add(topFin);

      // Pectoral side fins
      [-1, 1].forEach((side) => {
        const pFin = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.12), finMat);
        pFin.position.set(side * 0.18, -0.06, 0.06);
        pFin.rotation.y = side * 0.65;
        g.add(pFin);
      });

      const scleraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      [-0.12, 0.12].forEach((ex) => {
        const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), scleraMat);
        sclera.position.set(ex, 0.05, 0.22);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
        pupil.position.set(ex * 1.1, 0.05, 0.245);
        g.add(sclera, pupil);
      });

      g.scale.setScalar(0.55);
      g.userData.tail = tailGroup;
      return g;
    }

    function buildLeviathanMesh() {
      const g = new THREE.Group();
      const purpleMat = new THREE.MeshStandardMaterial({
        color: 0x6d28d9,
        emissive: 0x3b0764,
        emissiveIntensity: 0.25,
        roughness: 0.45
      });
      const spikeMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.45 });
      const jawMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.5 });
      const throatMat = new THREE.MeshStandardMaterial({
        color: 0xea580c,
        emissive: 0x9a3412,
        emissiveIntensity: 0.45,
        roughness: 0.4
      });
      const toothMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });

      // Wide open jaws + glowing orange throat + pointed teeth
      const headGroup = new THREE.Group();
      const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.55), jawMat);
      upperJaw.position.set(0, 0.22, 0.42);
      upperJaw.rotation.x = -0.35;
      const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.52), jawMat);
      lowerJaw.position.set(0, -0.18, 0.4);
      lowerJaw.rotation.x = 0.38;
      const throat = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), throatMat);
      throat.position.set(0, 0.02, 0.26);
      headGroup.add(upperJaw, lowerJaw, throat);

      // Teeth along upper & lower jaws
      for (let t = -2; t <= 2; t++) {
        const uTooth = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 6), toothMat);
        uTooth.rotation.x = Math.PI;
        uTooth.position.set(t * 0.1, 0.1, 0.62);
        const lTooth = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 6), toothMat);
        lTooth.position.set(t * 0.1, -0.06, 0.6);
        headGroup.add(uTooth, lTooth);
      }
      g.add(headGroup);

      // Undulating segmented serpent body with dorsal spikes
      const segments = [];
      for (let s = 0; s < 5; s++) {
        const seg = new THREE.Group();
        const r = 0.32 - s * 0.042;
        const body = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), purpleMat);
        body.scale.set(0.95, 0.95, 1.35);
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24 - s * 0.02, 4), spikeMat);
        spike.position.y = r + 0.08;
        spike.rotation.x = -0.3;
        seg.add(body, spike);
        seg.position.set(0, 0, -s * 0.46);
        g.add(seg);
        segments.push(seg);
      }

      g.userData.segments = segments;
      g.userData.upperJaw = upperJaw;
      g.userData.lowerJaw = lowerJaw;
      return g;
    }

    function buildPaintTubeMesh() {
      const g = new THREE.Group();
      const tubeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.25 });
      const blueBandMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });
      const redBandMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 });
      const blobMat = new THREE.MeshStandardMaterial({
        color: 0xfb7185,
        emissive: 0x9f1239,
        emissiveIntensity: 0.2,
        roughness: 0.35
      });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });

      // Tilted paint tube body
      const tubeGroup = new THREE.Group();
      tubeGroup.position.set(0, 0.62, 0);
      tubeGroup.rotation.z = 0.38;

      const crimp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.05), tubeMat);
      crimp.position.y = 0.42;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.72, 14), tubeMat);
      body.castShadow = true;
      const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.142, 0.1, 14), blueBandMat);
      band1.position.y = 0.22;
      const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.12, 0.08, 14), redBandMat);
      band2.position.y = -0.16;
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12), tubeMat);
      nozzle.position.y = -0.4;
      tubeGroup.add(crimp, body, band1, band2, nozzle);
      g.add(tubeGroup);

      // Cute squeezed paint creature emerging at the bottom!
      const blob = new THREE.Group();
      blob.position.set(0.18, 0.18, 0.05);
      const blobBody = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), blobMat);
      blobBody.scale.set(1.2, 0.85, 1.0);
      blobBody.castShadow = true;
      blob.add(blobBody);
      [-0.08, 0.08].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), redBandMat);
        ear.position.set(ex, 0.14, 0.02);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
        eye.position.set(ex * 0.75, 0.03, 0.155);
        blob.add(ear, eye);
      });
      g.add(blob);

      g.userData.tubeGroup = tubeGroup;
      g.userData.blob = blob;
      return g;
    }

    function buildMermaidMesh() {
      const g = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6d3b5, roughness: 0.55 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.65 });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xeab308,
        emissive: 0x854d0e,
        emissiveIntensity: 0.25,
        roughness: 0.3,
        metalness: 0.2
      });
      const finMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xca8a04,
        emissiveIntensity: 0.2,
        roughness: 0.35,
        side: THREE.DoubleSide
      });

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), skinMat);
      head.position.set(0, 0.22, 0.24);
      g.add(head);

      // Flowing long brown hair
      const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
      hairTop.position.set(0, 0.24, 0.22);
      const hairFlow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.58, 10), hairMat);
      hairFlow.rotation.x = -Math.PI / 2.2;
      hairFlow.position.set(0, 0.24, -0.04);
      g.add(hairTop, hairFlow);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.34, 12), skinMat);
      torso.rotation.x = Math.PI / 2.4;
      torso.position.set(0, 0.1, 0.04);
      g.add(torso);

      const goldTop = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.125, 0.11, 12), goldMat);
      goldTop.rotation.x = Math.PI / 2.4;
      goldTop.position.set(0, 0.12, 0.08);
      g.add(goldTop);

      // Golden scaly tail + single graceful ruffled mermaid tail fin
      const tailBody = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 12), goldMat);
      tailBody.rotation.x = -Math.PI / 2;
      tailBody.position.set(0, -0.02, -0.32);
      g.add(tailBody);

      const tailFin = new THREE.Group();
      tailFin.position.set(0, -0.02, -0.62);
      const singleFin = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 6), finMat);
      singleFin.rotation.x = -Math.PI / 2;
      singleFin.scale.set(1.2, 1, 0.14);
      singleFin.position.set(0, 0, -0.18);
      tailFin.add(singleFin);
      g.add(tailFin);

      g.userData.tail = tailFin;
      return g;
    }

    function buildDogMesh(variant) {
      const g = new THREE.Group();
      const isBlack = variant === 'black';
      const furMat = new THREE.MeshStandardMaterial({ color: isBlack ? 0x1e293b : 0xf8fafc, roughness: 0.65 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
      const eyeColorMat = new THREE.MeshBasicMaterial({ color: isBlack ? 0xf8fafc : 0x0f172a });
      const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 });

      const bodyGroup = new THREE.Group();
      g.add(bodyGroup);

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), furMat);
      torso.scale.set(0.85, 0.85, 1.4);
      torso.position.set(0, 0.25, 0);
      torso.castShadow = true;
      bodyGroup.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), furMat);
      head.position.set(0, 0.4, 0.24);
      head.castShadow = true;
      bodyGroup.add(head);

      if (isBlack) {
        // Longer snout/muzzle + prominent floppy ears + larger big-dog scale
        const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.095, 0.17), furMat);
        muzzle.position.set(0, 0.37, 0.38);
        const bigNose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), darkMat);
        bigNose.position.set(0, 0.39, 0.47);
        const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.02), pinkMat);
        tongue.position.set(0, 0.32, 0.43);
        bodyGroup.add(muzzle, bigNose, tongue);

        [-0.16, 0.16].forEach((ex) => {
          const ear = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.21, 0.11), furMat);
          ear.position.set(ex, 0.39, 0.23);
          ear.rotation.z = ex * 1.1;
          bodyGroup.add(ear);
        });
        g.scale.setScalar(1.42);
      } else {
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), darkMat);
        nose.position.set(0, 0.39, 0.39);
        const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.02), pinkMat);
        tongue.position.set(0, 0.34, 0.37);
        bodyGroup.add(nose, tongue);

        [-0.14, 0.14].forEach((ex) => {
          const ear = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.08), furMat);
          ear.position.set(ex, 0.42, 0.22);
          ear.rotation.z = ex * 1.8;
          bodyGroup.add(ear);
        });
      }

      [-0.055, 0.055].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeColorMat);
        eye.position.set(ex, 0.43, 0.365);
        bodyGroup.add(eye);
      });

      const flLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.22, 8), furMat);
      flLeg.position.set(-0.09, 0.11, 0.14);
      const frLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.22, 8), furMat);
      frLeg.position.set(0.09, 0.11, 0.14);
      const blLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.22, 8), furMat);
      blLeg.position.set(-0.09, 0.11, -0.14);
      const brLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.22, 8), furMat);
      brLeg.position.set(0.09, 0.11, -0.14);
      bodyGroup.add(flLeg, frLeg, blLeg, brLeg);

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.22, 8), isBlack ? furMat : darkMat);
      tail.position.set(0, 0.36, -0.26);
      tail.rotation.x = -0.6;
      bodyGroup.add(tail);

      g.userData = { bodyGroup, flLeg, frLeg, blLeg, brLeg, tail };
      return g;
    }

    function buildElephantMesh() {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
      const patchMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 });
      const earMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

      const bodyGroup = new THREE.Group();
      g.add(bodyGroup);

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), bodyMat);
      torso.scale.set(0.95, 0.9, 1.3);
      torso.position.set(0, 0.44, 0);
      torso.castShadow = true;
      bodyGroup.add(torso);

      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), patchMat);
      patch.position.set(0.14, 0.48, -0.06);
      bodyGroup.add(patch);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), bodyMat);
      head.position.set(0, 0.62, 0.32);
      head.castShadow = true;
      bodyGroup.add(head);

      [-0.26, 0.26].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.04, 12), earMat);
        ear.rotation.z = Math.PI / 2;
        ear.rotation.y = ex * 0.8;
        ear.position.set(ex, 0.64, 0.26);
        bodyGroup.add(ear);
      });

      [-0.09, 0.09].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
        eye.position.set(ex, 0.67, 0.51);
        bodyGroup.add(eye);
      });

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.035, 0.38, 10), patchMat);
      trunk.position.set(0, 0.46, 0.56);
      trunk.rotation.x = -0.35;
      bodyGroup.add(trunk);

      const flLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.34, 10), bodyMat);
      flLeg.position.set(-0.15, 0.17, 0.2);
      const frLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.34, 10), bodyMat);
      frLeg.position.set(0.15, 0.17, 0.2);
      const blLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.34, 10), patchMat);
      blLeg.position.set(-0.15, 0.17, -0.2);
      const brLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.34, 10), patchMat);
      brLeg.position.set(0.15, 0.17, -0.2);
      bodyGroup.add(flLeg, frLeg, blLeg, brLeg);

      g.scale.setScalar(1.32);
      g.userData = { bodyGroup, flLeg, frLeg, blLeg, brLeg, trunk };
      return g;
    }

    function buildDeerMesh() {
      const g = new THREE.Group();
      const brownMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 });
      const hornMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
      const darkMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

      const bodyGroup = new THREE.Group();
      g.add(bodyGroup);

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), brownMat);
      torso.scale.set(0.85, 0.85, 1.5);
      torso.position.set(0, 0.42, 0);
      torso.castShadow = true;
      bodyGroup.add(torso);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.32, 10), brownMat);
      neck.position.set(0, 0.62, 0.22);
      neck.rotation.x = 0.25;
      bodyGroup.add(neck);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), brownMat);
      head.position.set(0, 0.78, 0.3);
      head.castShadow = true;
      bodyGroup.add(head);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), darkMat);
      nose.position.set(0, 0.76, 0.44);
      bodyGroup.add(nose);

      [-0.07, 0.07].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), darkMat);
        eye.position.set(ex, 0.8, 0.4);
        bodyGroup.add(eye);
      });

      // Branched antlers with glowing Christmas lights!
      const bulbs = [];
      const bulbColors = [0xdc2626, 0xfacc15, 0x22c55e, 0x38bdf8];
      [-0.1, 0.1].forEach((ex, sideIdx) => {
        const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.38, 6), hornMat);
        antler.position.set(ex * 1.3, 1.02, 0.28);
        antler.rotation.z = -ex * 2.2;
        const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.18, 6), hornMat);
        tine.position.set(ex * 1.8, 1.04, 0.32);
        tine.rotation.z = ex * 3.0;
        bodyGroup.add(antler, tine);

        const bMat = new THREE.MeshStandardMaterial({
          color: bulbColors[sideIdx * 2],
          emissive: bulbColors[sideIdx * 2],
          emissiveIntensity: 0.9
        });
        const bulb1 = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), bMat);
        bulb1.position.set(ex * 1.7, 1.12, 0.28);
        const bMat2 = new THREE.MeshStandardMaterial({
          color: bulbColors[sideIdx * 2 + 1],
          emissive: bulbColors[sideIdx * 2 + 1],
          emissiveIntensity: 0.9
        });
        const bulb2 = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), bMat2);
        bulb2.position.set(ex * 0.9, 0.62, 0.34);
        bodyGroup.add(bulb1, bulb2);
        bulbs.push(bMat, bMat2);
      });

      const flLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.36, 8), brownMat);
      flLeg.position.set(-0.09, 0.18, 0.16);
      const frLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.36, 8), brownMat);
      frLeg.position.set(0.09, 0.18, 0.16);
      const blLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.36, 8), brownMat);
      blLeg.position.set(-0.09, 0.18, -0.16);
      const brLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.36, 8), brownMat);
      brLeg.position.set(0.09, 0.18, -0.16);
      bodyGroup.add(flLeg, frLeg, blLeg, brLeg);

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 6), bellyMat);
      tail.position.set(0, 0.48, -0.28);
      tail.rotation.x = -0.6;
      bodyGroup.add(tail);

      g.userData = { bodyGroup, flLeg, frLeg, blLeg, brLeg, tail, bulbs };
      return g;
    }

    function buildDucklingMesh() {
      const g = new THREE.Group();
      const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
      const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 });
      const darkMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

      const bodyGroup = new THREE.Group();
      g.add(bodyGroup);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), yellowMat);
      body.scale.set(0.9, 0.85, 1.25);
      body.position.set(0, 0.18, 0);
      body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), yellowMat);
      head.position.set(0, 0.34, 0.14);
      const bill = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.09), orangeMat);
      bill.position.set(0, 0.32, 0.25);
      [-0.05, 0.05].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), darkMat);
        eye.position.set(ex, 0.37, 0.22);
        bodyGroup.add(eye);
      });
      bodyGroup.add(body, head, bill);
      g.userData = { bodyGroup };
      return g;
    }

    function buildWalkerMesh(style, color) {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
      const headColor =
        style === 'envy' ? 0x38bdf8 :
        style === 'duck' ? 0xffffff :
        style === 'bear' ? 0xb45309 :
        style === 'fox' || style === 'nick' ? 0xf97316 :
        style === 'judy' ? 0x9ca3af :
        style === 'sully' ? 0x2dd4bf :
        style === 'mike' ? 0x84cc16 :
        style === 'sonic' ? 0x2563eb :
        style === 'paint' ? 0xf8fafc : 0xf6d3b5;
      const headMat = new THREE.MeshStandardMaterial({ color: headColor, roughness: 0.5 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
      const legMat =
        style === 'fox' ? new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 }) :
        style === 'nick' ? new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 }) :
        style === 'judy' ? new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.6 }) :
        style === 'mike' ? new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.6 }) :
        style === 'sully' ? headMat :
        style === 'sonic' ? new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }) : darkMat;

      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.4, 10), legMat);
      legL.position.set(-0.12, 0.2, 0);
      g.add(legL);
      const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.4, 10), legMat);
      legR.position.set(0.12, 0.2, 0);
      g.add(legR);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.26, 0.56, 14), bodyMat);
      torso.position.y = 0.68;
      torso.castShadow = true;
      g.add(torso);

      const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 10), bodyMat);
      armL.position.set(-0.28, 0.68, 0);
      g.add(armL);
      const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 10), bodyMat);
      armR.position.set(0.28, 0.68, 0);
      g.add(armR);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), headMat);
      head.position.y = 1.16;
      head.castShadow = true;
      g.add(head);

      // Detailed eyes (Mike gets ONE giant central eye & spherical body!)
      if (style === 'mike') {
        torso.geometry.dispose();
        torso.geometry = new THREE.SphereGeometry(0.32, 18, 16);
        torso.scale.set(0.96, 1.05, 0.92);
        torso.position.y = 0.68;
        head.visible = false;
        armL.position.set(-0.32, 0.66, 0);
        armR.position.set(0.32, 0.66, 0);

        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 14), whiteMat);
        eyeW.position.set(0, 0.76, 0.22);
        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 12), new THREE.MeshStandardMaterial({ color: 0x059669 }));
        iris.position.set(0, 0.76, 0.32);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), darkMat);
        pupil.position.set(0, 0.76, 0.36);
        const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.016, 6, 12, Math.PI), darkMat);
        mouth.rotation.z = Math.PI;
        mouth.position.set(0, 0.56, 0.28);
        const hornMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
        [-0.14, 0.14].forEach((hx) => {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.1, 8), hornMat);
          horn.position.set(hx, 0.99, 0.02);
          horn.rotation.z = -hx * 1.4;
          g.add(horn);
        });
        g.add(eyeW, iris, pupil, mouth);
      } else {
        [-0.085, 0.085].forEach((ex) => {
          const eyeW = new THREE.Mesh(new THREE.SphereGeometry(style === 'envy' ? 0.068 : 0.045, 10, 10), whiteMat);
          eyeW.position.set(ex, 1.18, 0.21);
          const pupil = new THREE.Mesh(new THREE.SphereGeometry(style === 'envy' ? 0.045 : 0.028, 10, 10), darkMat);
          pupil.position.set(ex, 1.18, 0.235);
          g.add(eyeW, pupil);
        });
      }

      if (style === 'sully') {
        // Huge furry Sulley with purple spots & curved horns
        torso.scale.set(1.45, 1.12, 1.25);
        const spotMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.7 });
        [[-0.18, 0.75, -0.22], [0.22, 0.62, 0.18], [0, 0.85, -0.25]].forEach((sp) => {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), spotMat);
          dot.position.set(sp[0], sp[1], sp[2]);
          g.add(dot);
        });
        [-0.15, 0.15].forEach((ex) => {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 8), new THREE.MeshStandardMaterial({ color: 0xeab308 }));
          horn.position.set(ex, 1.4, 0.02);
          horn.rotation.z = -ex * 1.5;
          g.add(horn);
        });
        g.scale.setScalar(1.38);
      } else if (style === 'mike') {
        g.scale.setScalar(0.62);
      } else if (style === 'sonic') {
        // Blue head quills, tan muzzle, white gloves & red shoes
        const tanMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.55 });
        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), tanMat);
        belly.position.set(0, 0.68, 0.13);
        const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), tanMat);
        muzzle.position.set(0, 1.12, 0.2);
        for (let q = 0; q < 3; q++) {
          const quill = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 8), headMat);
          quill.rotation.x = -Math.PI / 2.2 + q * 0.25;
          quill.position.set(0, 1.22 - q * 0.1, -0.26);
          g.add(quill);
        }
        g.add(belly, muzzle);
        g.scale.setScalar(0.92);
      } else if (style === 'betty') {
        // Black curled bob hair, pink polka-dot dress, gold hoop earrings
        const hairMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
        const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), hairMat);
        hairTop.position.y = 1.19;
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 });
        [-0.24, 0.24].forEach((ex) => {
          const curl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), hairMat);
          curl.position.set(ex, 1.1, -0.02);
          const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 12), goldMat);
          hoop.position.set(ex * 1.05, 1.08, 0.06);
          g.add(curl, hoop);
        });
        g.add(hairTop);
      } else if (style === 'pearl') {
        // Blue & yellow headscarf matching Vermeer's Pearl Girl
        const blueBand = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1d4ed8 }));
        blueBand.position.y = 1.19;
        const tailCloth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.08), new THREE.MeshStandardMaterial({ color: 0xeab308 }));
        tailCloth.position.set(0, 1.02, -0.22);
        const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), whiteMat);
        pearl.position.set(-0.22, 1.06, 0.05);
        g.add(blueBand, tailCloth, pearl);
      } else if (style === 'judith') {
        // Golden-blonde Baroque updo hair, golden-yellow gown with crimson trim & gleaming sword in right hand!
        const blondeMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5 });
        const crownHair = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), blondeMat);
        crownHair.position.y = 1.21;
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), blondeMat);
        bun.position.set(0, 1.38, -0.1);
        const skirt = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, 0.5, 14),
          new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.55 })
        );
        skirt.position.y = 0.44;
        const trimBand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14),
          new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 })
        );
        trimBand.position.y = 0.88;

        // Sword held in right arm
        const swordGroup = new THREE.Group();
        swordGroup.position.set(0, -0.2, 0.05);
        swordGroup.rotation.x = Math.PI / 3;
        const hilt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8),
          new THREE.MeshStandardMaterial({ color: 0x78350f })
        );
        const guard = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.025, 0.03),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 })
        );
        guard.position.y = 0.07;
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.62, 0.012),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 })
        );
        blade.position.y = 0.39;
        swordGroup.add(hilt, guard, blade);
        armR.add(swordGroup);

        g.add(crownHair, bun, skirt, trimBand);
      } else if (style === 'purple_girl') {
        // Long flowing chestnut-brown hair with violet flowers, lavender dress & swirling purple petals
        const hairMat = new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.65 });
        const crown = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
        crown.position.y = 1.2;
        const backHair = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.78, 12), hairMat);
        backHair.position.set(0, 0.92, -0.14);
        backHair.rotation.x = 0.16;
        const dressSkirt = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, 0.52, 14),
          new THREE.MeshStandardMaterial({ color: 0xc4b5fd, roughness: 0.6 })
        );
        dressSkirt.position.y = 0.44;

        // Violet flowers tucked in her hair
        const flowerColors = [0x7e22ce, 0xa855f7, 0xc084fc];
        [[-0.22, 1.24, 0.08], [0.22, 1.18, 0.06], [0.06, 1.36, 0.14], [-0.14, 1.02, -0.16]].forEach((fp, idx) => {
          const fl = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.055, 0),
            new THREE.MeshStandardMaterial({
              color: flowerColors[idx % flowerColors.length],
              emissive: 0x581c87,
              emissiveIntensity: 0.25
            })
          );
          fl.position.set(fp[0], fp[1], fp[2]);
          g.add(fl);
        });

        // Falling swirling purple petals aura around her
        const petalGeo = new THREE.PlaneGeometry(0.085, 0.055);
        const petals = [];
        for (let p = 0; p < 24; p++) {
          const pMat = new THREE.MeshBasicMaterial({
            color: flowerColors[p % flowerColors.length],
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.85
          });
          const petal = new THREE.Mesh(petalGeo, pMat);
          const ang = (p / 24) * Math.PI * 2;
          const rad = 0.45 + (p % 4) * 0.28;
          petal.position.set(Math.cos(ang) * rad, 0.2 + (p * 0.11) % 2.4, Math.sin(ang) * rad);
          petal.userData = { rad, ang, speedY: 0.35 + (p % 5) * 0.08, phase: p * 0.7 };
          g.add(petal);
          petals.push(petal);
        }
        g.userData.petals = petals;
        g.add(crown, backHair, dressSkirt);
      } else if (style === 'flora') {
        // Goddess of Flowers (花神): spiraling thorny vines around torso/neck + lush floral & foliage crown
        const vineMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.6 });
        const darkLeafMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.65 });
        const budMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.2 });

        const dressSkirt = new THREE.Mesh(
          new THREE.ConeGeometry(0.34, 0.56, 14),
          new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.62 })
        );
        dressSkirt.position.y = 0.44;
        g.add(dressSkirt);

        // Crimson lips & single crimson petal teardrop on cheek (matching the painting)
        const lip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), budMat);
        lip.scale.set(1.35, 0.55, 0.6);
        lip.position.set(0, 1.07, 0.225);
        const cheekPetal = new THREE.Mesh(new THREE.PlaneGeometry(0.028, 0.042), budMat);
        cheekPetal.position.set(0.085, 1.11, 0.222);
        cheekPetal.rotation.z = -0.25;
        g.add(lip, cheekPetal);

        // Helical green vines wrapping around skirt, torso, shoulders & neck
        for (let v = 0; v < 3; v++) {
          const pts = [];
          const offsetAng = (v / 3) * Math.PI * 2;
          for (let s = 0; s <= 12; s++) {
            const frac = s / 12;
            const y = 0.26 + frac * 0.84;
            const rad = y < 0.55 ? 0.31 - (y - 0.26) * 0.2 : y < 0.92 ? 0.25 : 0.14;
            const a = offsetAng + frac * Math.PI * 2.4;
            pts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
          }
          const vineGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.016, 6, false);
          g.add(new THREE.Mesh(vineGeo, vineMat));

          // Leaves & red buds sprouting along each vine
          for (let k = 2; k <= 10; k += 2) {
            const p = pts[k];
            const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 5), leafMat);
            leaf.position.copy(p);
            leaf.rotation.set(0.6, k * 0.8, 0.5);
            const bud = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), budMat);
            bud.position.set(p.x * 1.08, p.y + 0.02, p.z * 1.08);
            g.add(leaf, bud);
          }
        }

        // Lush foliage & blooming flowers covering the top/upper-face of her head (Flora crown)
        const floraGroup = new THREE.Group();
        floraGroup.position.set(0, 1.32, 0.01);
        for (let f = 0; f < 16; f++) {
          const ang = (f / 16) * Math.PI * 2;
          const r = 0.14 + (f % 3) * 0.075;
          const h = 0.02 + (f % 4) * 0.065;
          const bush = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.095 + (f % 2) * 0.035, 0),
            f % 4 === 0 ? darkLeafMat : leafMat
          );
          bush.position.set(Math.cos(ang) * r, h, Math.sin(ang) * r);
          bush.scale.set(1.1, 0.85, 1.1);
          floraGroup.add(bush);
        }

        const bloomColors = [0xdc2626, 0xfef08a, 0xfb7185, 0xfffbeb, 0x818cf8, 0x34d399];
        for (let b = 0; b < 14; b++) {
          const ang = (b / 14) * Math.PI * 2 + 0.2;
          const r = 0.15 + (b % 3) * 0.065;
          const y = 0.04 + (b % 4) * 0.075;
          const col = bloomColors[b % bloomColors.length];
          const bloom = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.055 + (b % 2) * 0.018, 0),
            new THREE.MeshStandardMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: 0.22,
              roughness: 0.45
            })
          );
          bloom.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r + 0.03);
          floraGroup.add(bloom);
        }
        g.add(floraGroup);

        // Swirling crimson, cream & mint petals aura
        const petalGeo = new THREE.PlaneGeometry(0.085, 0.055);
        const petals = [];
        const petalCols = [0xdc2626, 0xfef08a, 0x6ee7b7, 0xfb7185];
        for (let p = 0; p < 24; p++) {
          const pMat = new THREE.MeshBasicMaterial({
            color: petalCols[p % petalCols.length],
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.85
          });
          const petal = new THREE.Mesh(petalGeo, pMat);
          const ang = (p / 24) * Math.PI * 2;
          const rad = 0.45 + (p % 4) * 0.28;
          petal.position.set(Math.cos(ang) * rad, 0.2 + (p * 0.11) % 2.4, Math.sin(ang) * rad);
          petal.userData = { rad, ang, speedY: 0.35 + (p % 5) * 0.08, phase: p * 0.7 };
          g.add(petal);
          petals.push(petal);
        }
        g.userData.petals = petals;
      }

      if (style === 'fox' || style === 'nick') {
        [-0.17, 0.17].forEach((ex) => {
          const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 6), headMat);
          ear.position.set(ex, 1.41, 0);
          g.add(ear);
        });
        const muzzle = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 8), whiteMat);
        muzzle.rotation.x = Math.PI / 2;
        muzzle.position.set(0, 1.11, 0.26);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), darkMat);
        nose.position.set(0, 1.12, 0.35);
        // Fluffy fox tail
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 10), headMat);
        tail.rotation.x = -Math.PI / 3;
        tail.position.set(0, 0.55, -0.32);
        if (style === 'fox') {
          const band = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.022, 8, 20, Math.PI), darkMat);
          band.position.y = 1.18;
          const hpMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
          [-0.25, 0.25].forEach((ex) => {
            const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.055, 12), hpMat);
            cup.rotation.z = Math.PI / 2;
            cup.position.set(ex, 1.18, 0);
            g.add(cup);
          });
          g.add(band);
        } else {
          // Purple tie for Nick Wilde
          const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.04), new THREE.MeshStandardMaterial({ color: 0x6d28d9 }));
          tie.position.set(0, 0.72, 0.22);
          g.add(tie);
        }
        g.add(muzzle, nose, tail);
      } else if (style === 'judy') {
        // Tall rabbit ears with pink inner lining + blue police vest
        const pinkInner = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 });
        [-0.1, 0.1].forEach((ex) => {
          const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.42, 8), headMat);
          ear.position.set(ex, 1.5, 0);
          ear.rotation.z = -ex * 0.8;
          const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.34, 8), pinkInner);
          inner.position.set(ex, 1.5, 0.025);
          inner.rotation.z = -ex * 0.8;
          g.add(ear, inner);
        });
        const badge = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7 }));
        badge.position.set(0.11, 0.76, 0.22);
        const cottonTail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), whiteMat);
        cottonTail.position.set(0, 0.48, -0.24);
        g.add(badge, cottonTail);
        g.scale.setScalar(0.84);
      } else if (style === 'bear') {
        [-0.17, 0.17].forEach((ex) => {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), headMat);
          ear.position.set(ex, 1.38, 0);
          g.add(ear);
        });
        const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfde68a }));
        muzzle.position.set(0, 1.11, 0.22);
        const bow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.05), new THREE.MeshStandardMaterial({ color: 0xf43f5e }));
        bow.position.set(0, 0.93, 0.22);
        g.add(muzzle, bow);
      } else if (style === 'duck') {
        const billMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
        const bill = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.055, 0.16), billMat);
        bill.position.set(0, 1.12, 0.26);
        const capMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
        cap.position.y = 1.18;
        const brim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.16), capMat);
        brim.position.set(0, 1.24, 0.22);
        g.add(bill, cap, brim);
      } else if (style === 'envy') {
        const hairMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 });
        [-0.22, 0.22].forEach((ex) => {
          const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), hairMat);
          lobe.position.set(ex, 1.15, -0.04);
          g.add(lobe);
        });
        const topHair = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), hairMat);
        topHair.position.y = 1.18;
        g.add(topHair);
      }

      g.userData.head = head;
      g.userData.legL = legL;
      g.userData.legR = legR;
      g.userData.armL = armL;
      g.userData.armR = armR;
      return g;
    }

    function createRealisticHand(isLeft, skinMat, sleeveMat, cuffMat) {
      const hg = new THREE.Group();
      const s = isLeft ? -1 : 1; // Palm facing UP: left hand thumb on -X (outer), fingers on +X (inner); right hand mirrored

      // Tapered forearm & sleeve cuff
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.052, 0.3, 14), sleeveMat);
      arm.rotation.x = Math.PI / 2.8;
      arm.rotation.z = -s * 0.14;
      arm.position.set(-s * 0.035, -0.115, 0.14);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.022, 14), cuffMat);
      cuff.rotation.x = Math.PI / 2.8;
      cuff.rotation.z = -s * 0.14;
      cuff.position.set(-s * 0.015, -0.055, 0.052);
      hg.add(arm, cuff);

      // Wrist & sculpted organic palm supporting from underneath
      const wrist = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), skinMat);
      wrist.scale.set(1.1, 0.75, 1.0);
      wrist.position.set(0, -0.032, 0.032);
      hg.add(wrist);

      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), skinMat);
      palm.scale.set(1.05, 0.48, 1.1);
      palm.position.set(0, -0.022, -0.004);
      hg.add(palm);

      // Thenar muscle pad at thumb base
      const thenarPad = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), skinMat);
      thenarPad.scale.set(0.85, 0.75, 1.15);
      thenarPad.position.set(s * 0.034, -0.012, 0.006);
      hg.add(thenarPad);

      // Opposable Thumb positioned outside the food/cup rim (no clipping!)
      const thumbRoot = new THREE.Group();
      thumbRoot.position.set(s * 0.054, -0.01, 0.004);
      thumbRoot.rotation.set(-0.22, s * 0.25, -s * 0.36);
      const thSeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0125, 0.036, 10), skinMat);
      thSeg1.position.y = 0.018;
      const thJoint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), skinMat);
      thJoint.position.y = 0.036;
      const thTipGroup = new THREE.Group();
      thTipGroup.position.y = 0.036;
      thTipGroup.rotation.z = s * 0.44;
      const thSeg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0105, 0.028, 10), skinMat);
      thSeg2.position.y = 0.014;
      const thCap = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), skinMat);
      thCap.position.y = 0.028;
      thTipGroup.add(thSeg2, thCap);
      thumbRoot.add(thSeg1, thJoint, thTipGroup);
      hg.add(thumbRoot);

      // 4 Articulated Fingers curling around the opposite outer rim
      const lengths = [0.92, 1.0, 0.94, 0.78];
      for (let f = 0; f < 4; f++) {
        const lenScale = lengths[f];
        const fRoot = new THREE.Group();
        fRoot.position.set(-s * 0.052, -0.016, -0.034 + f * 0.02);
        fRoot.rotation.set((f - 1.5) * 0.05, 0, s * 0.34);

        const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 8), skinMat);
        const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.0095, 0.036 * lenScale, 10), skinMat);
        seg1.position.y = 0.018 * lenScale;
        const midJoint = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 8, 8), skinMat);
        midJoint.position.y = 0.036 * lenScale;

        const curlGroup = new THREE.Group();
        curlGroup.position.y = 0.036 * lenScale;
        curlGroup.rotation.z = -s * 0.56;
        const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.008, 0.03 * lenScale, 10), skinMat);
        seg2.position.y = 0.015 * lenScale;
        const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 8, 8), skinMat);
        tipCap.position.y = 0.03 * lenScale;
        curlGroup.add(seg2, tipCap);

        fRoot.add(knuckle, seg1, midJoint, curlGroup);
        hg.add(fRoot);
      }
      return hg;
    }

    function buildFirstPersonHand(itemType) {
      const g = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0be96, roughness: 0.58 });
      const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
      const cuffMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.45, metalness: 0.25 });

      if (itemType !== 'extinguisher') {
        g.add(createRealisticHand(true, skinMat, sleeveMat, cuffMat));
      }

      // Food/Drink container with progressive bite-stages
      const foodGroup = new THREE.Group();
      const biteStages = [];

      if (itemType === 'extinguisher') {
        // Two-handed Fire Extinguisher: left hand holds red cylinder, right hand aims black hose & silver nozzle!
        const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.2 });
        const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 });
        const hoseMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });

        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 16), redMat);
        tank.position.set(0, 0.07, 0);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), redMat);
        dome.position.set(0, 0.19, 0);
        const label = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.07, 0.07, 16),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
        );
        label.position.set(0, 0.1, 0);
        const valve = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.06), silverMat);
        valve.position.set(0, 0.26, 0);
        foodGroup.add(tank, dome, label, valve);

        // Right articulated hand + hose + flared spray horn on right side of view
        const rightGroup = new THREE.Group();
        rightGroup.position.set(0.54, 0.04, 0.04);
        rightGroup.add(createRealisticHand(false, skinMat, sleeveMat, cuffMat));
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.12, 12), silverMat);
        horn.rotation.x = Math.PI / 2;
        horn.position.set(0, 0.04, -0.09);
        const sprayMist = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 0.42, 12),
          new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.45 })
        );
        sprayMist.rotation.x = Math.PI / 2;
        sprayMist.position.set(0, 0.04, -0.34);
        sprayMist.visible = false;
        rightGroup.add(horn, sprayMist);

        // Curved hose connecting tank valve seamlessly into the back of the spray horn
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(0.02, 0.255, 0),
          new THREE.Vector3(0.28, -0.01, 0.05),
          new THREE.Vector3(0.54, 0.08, 0.01)
        );
        const hose = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.014, 8, false), hoseMat);
        foodGroup.add(rightGroup, hose);
        foodGroup.userData.sprayMist = sprayMist;
      } else if (itemType === 'cake') {
        // Layered strawberry shortcake slice (3 sequential bite chunks!)
        const spongeMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 });
        const creamMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.45 });
        const crustMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 });
        const berryMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.3 });

        const base = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.014, 0.055), crustMat);
        base.position.set(0, 0.022, -0.015);
        const spongeBack = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.045, 0.052), spongeMat);
        spongeBack.position.set(0, 0.05, -0.015);
        const creamTop = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.014, 0.054), creamMat);
        creamTop.position.set(0, 0.078, -0.015);
        foodGroup.add(base, spongeBack, creamTop);

        // Bite 2 (middle chunk)
        const midGroup = new THREE.Group();
        const spongeMid = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.055, 0.045), spongeMat);
        spongeMid.position.set(0, 0.05, 0.028);
        const creamMid = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.014, 0.046), creamMat);
        creamMid.position.set(0, 0.08, 0.028);
        midGroup.add(spongeMid, creamMid);
        foodGroup.add(midGroup);

        // Bite 1 (front pointed tip + strawberry)
        const tipGroup = new THREE.Group();
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.055, 3), spongeMat);
        tip.rotation.x = Math.PI / 2;
        tip.position.set(0, 0.052, 0.072);
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), berryMat);
        berry.position.set(0, 0.095, 0.035);
        tipGroup.add(tip, berry);
        foodGroup.add(tipGroup);

        biteStages.push(tipGroup, midGroup);
      } else if (itemType === 'burger') {
        const bunMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
        const pattyMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.75 });
        const cheeseMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
        const lettuceMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });
        const seedMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });

        const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.058, 0.024, 16), bunMat);
        bot.position.y = 0.028;
        const patty = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.024, 16), pattyMat);
        patty.position.y = 0.052;
        const cheese = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.008, 0.1), cheeseMat);
        cheese.rotation.y = 0.4;
        cheese.position.y = 0.067;
        const letM = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.01, 12), lettuceMat);
        letM.position.y = 0.075;
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), bunMat);
        top.position.y = 0.08;
        foodGroup.add(bot, patty, cheese, letM, top);

        // Sesame seeds
        for (let s = 0; s < 6; s++) {
          const ang = (s / 6) * Math.PI * 2;
          const seed = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 6), seedMat);
          seed.position.set(Math.cos(ang) * 0.032, 0.132, Math.sin(ang) * 0.032);
          foodGroup.add(seed);
        }
      } else if (itemType === 'boba' || itemType === 'soda') {
        const isBoba = itemType === 'boba';
        const cupMat = new THREE.MeshStandardMaterial({
          color: isBoba ? 0xfef3c7 : 0xdc2626,
          roughness: 0.22,
          metalness: isBoba ? 0.05 : 0.45,
          transparent: isBoba,
          opacity: isBoba ? 0.88 : 1
        });
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.145, 16), cupMat);
        cup.position.y = 0.065;
        foodGroup.add(cup);

        if (isBoba) {
          // Dark boba pearls + caramel rim + waffle cone sticking out!
          const pearlMat = new THREE.MeshStandardMaterial({ color: 0x291509, roughness: 0.2 });
          for (let p = 0; p < 6; p++) {
            const ang = (p / 6) * Math.PI * 2;
            const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), pearlMat);
            pearl.position.set(Math.cos(ang) * 0.022, 0.005 + (p % 2) * 0.012, Math.sin(ang) * 0.022);
            foodGroup.add(pearl);
          }
          const cream = new THREE.Mesh(
            new THREE.SphereGeometry(0.044, 12, 10),
            new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.45 })
          );
          cream.position.y = 0.14;
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(0.022, 0.09, 10),
            new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 })
          );
          cone.position.set(-0.02, 0.17, -0.01);
          cone.rotation.z = 0.35;
          foodGroup.add(cream, cone);
          biteStages.push(cone, cream);
        } else {
          const rim = new THREE.Mesh(
            new THREE.CylinderGeometry(0.048, 0.048, 0.012, 16),
            new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 })
          );
          rim.position.y = 0.14;
          const stripe = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.042, 0.03, 16),
            new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
          );
          stripe.position.y = 0.075;
          foodGroup.add(rim, stripe);
        }
        const straw = new THREE.Mesh(
          new THREE.CylinderGeometry(0.005, 0.005, 0.075, 8),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc })
        );
        straw.position.set(0.012, 0.17, 0);
        straw.rotation.z = -0.16;
        foodGroup.add(straw);
      } else {
        // Glossy Apple with stem and leaf
        const appleMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28 });
        const apple = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), appleMat);
        apple.position.y = 0.06;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.004, 0.004, 0.032, 6),
          new THREE.MeshStandardMaterial({ color: 0x78350f })
        );
        stem.position.y = 0.125;
        const leaf = new THREE.Mesh(
          new THREE.SphereGeometry(0.018, 8, 6),
          new THREE.MeshStandardMaterial({ color: 0x16a34a })
        );
        leaf.scale.set(1.6, 0.3, 0.8);
        leaf.position.set(0.02, 0.12, 0);
        foodGroup.add(apple, stem, leaf);
      }

      g.add(foodGroup);
      g.userData.itemType = itemType;
      g.userData.foodGroup = foodGroup;
      g.userData.biteStages = biteStages;
      g.userData.biteCount = 0;
      g.userData.wasEating = false;
      g.position.set(-0.34, -0.3, -0.54);
      return g;
    }

    function buildCatMesh() {
      const g = new THREE.Group();
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xf5ebd6, roughness: 0.6 });
      const sealMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.65 }); // Siamese dark points
      const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });
      const blueEyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

      const bodyGroup = new THREE.Group();
      g.add(bodyGroup);

      // Torso (quadruped cat)
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), creamMat);
      torso.scale.set(0.85, 0.85, 1.55);
      torso.position.set(0, 0.28, 0);
      torso.castShadow = true;
      bodyGroup.add(torso);

      // Head + dark Siamese mask
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 14), creamMat);
      head.position.set(0, 0.44, 0.28);
      head.castShadow = true;
      bodyGroup.add(head);

      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), sealMat);
      mask.scale.set(1.0, 0.8, 0.65);
      mask.position.set(0, 0.41, 0.39);
      bodyGroup.add(mask);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pinkMat);
      nose.position.set(0, 0.41, 0.46);
      bodyGroup.add(nose);

      // Pointed dark Siamese ears
      [-0.1, 0.1].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), sealMat);
        ear.position.set(ex, 0.59, 0.27);
        ear.rotation.z = -ex * 1.4;
        bodyGroup.add(ear);
      });

      // Vivid blue Siamese eyes
      const eyes = [];
      [-0.06, 0.06].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), blueEyeMat);
        eye.position.set(ex, 0.45, 0.42);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), pupilMat);
        pupil.position.set(ex, 0.45, 0.442);
        bodyGroup.add(eye, pupil);
        eyes.push(eye, pupil);
      });

      // 4 dark-pointed paws/legs
      const flLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.24, 8), sealMat);
      flLeg.position.set(-0.09, 0.12, 0.16);
      const frLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.24, 8), sealMat);
      frLeg.position.set(0.09, 0.12, 0.16);
      const blLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.24, 8), sealMat);
      blLeg.position.set(-0.09, 0.12, -0.16);
      const brLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.24, 8), sealMat);
      brLeg.position.set(0.09, 0.12, -0.16);
      bodyGroup.add(flLeg, frLeg, blLeg, brLeg);

      // Curved Siamese dark tail
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.036, 0.38, 8), sealMat);
      tail.position.set(0, 0.38, -0.34);
      tail.rotation.x = -0.65;
      bodyGroup.add(tail);

      g.userData = { bodyGroup, head, flLeg, frLeg, blLeg, brLeg, tail, eyes };
      return g;
    }

    function clampOutsideObstacles(pos, ignoreBenchSide) {
      const obstacles = [{ cx: 0, cz: 0, hw: 1.52, hd: 1.12 }];
      if (ignoreBenchSide !== -1) obstacles.push({ cx: -3.8, cz: 0, hw: 0.78, hd: 1.72 });
      if (ignoreBenchSide !== 1) obstacles.push({ cx: 3.8, cz: 0, hw: 0.78, hd: 1.72 });
      for (let i = 0; i < obstacles.length; i++) {
        const ob = obstacles[i];
        const dx = pos.x - ob.cx;
        const dz = pos.z - ob.cz;
        if (Math.abs(dx) < ob.hw && Math.abs(dz) < ob.hd) {
          const px = ob.hw - Math.abs(dx);
          const pz = ob.hd - Math.abs(dz);
          if (px < pz) pos.x = ob.cx + (dx >= 0 ? ob.hw : -ob.hw);
          else pos.z = ob.cz + (dz >= 0 ? ob.hd : -ob.hd);
        }
      }
      clampInsideHeptagon(pos, 1.35);
    }

    function getAgentRadius(c) {
      if (c.workId === 'w6-5') return 0.48;
      if (c.kind === 'cat' || c.kind === 'dog' || c.kind === 'duckling') return 0.34;
      if (c.kind === 'elephant') return 0.68;
      if (c.workId === 'w1-1-sully') return 0.6;
      if (c.kind === 'deer') return 0.42;
      if (c.workId === 'w1-1-mike') return 0.32;
      return 0.44;
    }

    // Shared floor movement: repulsive steering around pedestal, benches & other characters + progress watchdog
    function moveFloorAgent(agent, target, speed, dt, ignoreBenchSide) {
      const pos = agent.group.position;
      const toT = target.clone().sub(pos);
      toT.y = 0;
      const dist = toT.length();
      if (dist < 0.001) return 0;

      const steer = toT.clone().divideScalar(dist);

      const obstacles = [{ id: 'ped', cx: 0, cz: 0, hw: 1.52, hd: 1.12 }];
      if (ignoreBenchSide !== -1) obstacles.push({ id: 'bL', cx: -3.8, cz: 0, hw: 0.78, hd: 1.72 });
      if (ignoreBenchSide !== 1) obstacles.push({ id: 'bR', cx: 3.8, cz: 0, hw: 0.78, hd: 1.72 });

      for (let i = 0; i < obstacles.length; i++) {
        const ob = obstacles[i];
        const qx = Math.max(ob.cx - ob.hw, Math.min(ob.cx + ob.hw, pos.x));
        const qz = Math.max(ob.cz - ob.hd, Math.min(ob.cz + ob.hd, pos.z));
        let rx = pos.x - qx;
        let rz = pos.z - qz;
        const d = Math.hypot(rx, rz);
        const sense = 0.85;
        if (d < sense) {
          if (d < 0.001) {
            rx = pos.x - ob.cx;
            rz = pos.z - ob.cz;
            const dl = Math.hypot(rx, rz) || 1;
            rx /= dl;
            rz /= dl;
          } else {
            rx /= d;
            rz /= d;
          }
          const w = (sense - d) / sense;
          // Push outward from obstacle surface
          steer.x += rx * w * 2.4;
          steer.z += rz * w * 2.4;
          // Tangential flow around obstacle (lock direction per obstacle so it never oscillates)
          if (agent._detourId !== ob.id) {
            agent._detourId = ob.id;
            const cross = rx * steer.z - rz * steer.x;
            agent._detourSign = cross >= 0 ? 1 : -1;
          }
          steer.x += -rz * agent._detourSign * w * 1.9;
          steer.z += rx * agent._detourSign * w * 1.9;
        } else if (agent._detourId === ob.id && d > sense + 0.25) {
          agent._detourId = null;
        }
      }

      // Steer around other floor characters before colliding
      const myR = getAgentRadius(agent);
      for (let i = 0; i < roamCompanions.length; i++) {
        const other = roamCompanions[i];
        if (other === agent || other.group.position.y >= 0.2 || other.mode === 'sit') continue;
        if (other.kind !== 'walker' && other.kind !== 'dog' && other.kind !== 'cat' && other.kind !== 'elephant' && other.kind !== 'deer' && other.kind !== 'duckling' && other.kind !== 'paint_tube') continue;
        const dx = pos.x - other.group.position.x;
        const dz = pos.z - other.group.position.z;
        const d = Math.hypot(dx, dz);
        const avoidR = myR + getAgentRadius(other) + 0.55;
        if (d > 0.001 && d < avoidR) {
          const w = (avoidR - d) / avoidR;
          steer.x += (dx / d) * w * 1.8;
          steer.z += (dz / d) * w * 1.8;
        }
      }

      const sl = Math.hypot(steer.x, steer.z);
      if (sl > 0.001) {
        pos.x += (steer.x / sl) * Math.min(dist, speed * dt);
        pos.z += (steer.z / sl) * Math.min(dist, speed * dt);
      }

      clampOutsideObstacles(pos, ignoreBenchSide);

      // Progress watchdog: if stuck for > 1.0s, pick a new open point
      if (!agent._watchPos) {
        agent._watchPos = pos.clone();
        agent._watchTime = 0;
      }
      agent._watchTime += dt;
      if (agent._watchTime > 1.0) {
        if (pos.distanceTo(agent._watchPos) < 0.35 && agent.mode !== 'to_bench' && agent.mode !== 'to_pedestal') {
          target.copy(pickSafeFloorPoint());
          agent._detourId = null;
        }
        agent._watchPos.copy(pos);
        agent._watchTime = 0;
      }

      return pos.distanceTo(target);
    }

    function resolveFloorAgentCollisions() {
      const floorAgents = roamCompanions.filter(
        (c) =>
          (c.kind === 'dog' ||
            c.kind === 'elephant' ||
            c.kind === 'deer' ||
            c.kind === 'duckling' ||
            c.kind === 'paint_tube' ||
            (c.kind === 'walker' && c.mode !== 'sit') ||
            (c.kind === 'cat' && (c.mode === 'roam' || c.mode === 'to_pedestal' || c.mode === 'to_bench'))) &&
          c.group.position.y < 0.2
      );
      for (let i = 0; i < floorAgents.length; i++) {
        for (let j = i + 1; j < floorAgents.length; j++) {
          const a = floorAgents[i];
          const b = floorAgents[j];
          const dx = b.group.position.x - a.group.position.x;
          const dz = b.group.position.z - a.group.position.z;
          const distSq = dx * dx + dz * dz;
          const minDist = getAgentRadius(a) + getAgentRadius(b);
          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq) || 0.001;
            const push = (minDist - dist) * 0.52;
            const nx = distSq > 0.0001 ? dx / dist : 1;
            const nz = distSq > 0.0001 ? dz / dist : 0;
            a.group.position.x -= nx * push;
            a.group.position.z -= nz * push;
            b.group.position.x += nx * push;
            b.group.position.z += nz * push;
            clampOutsideObstacles(a.group.position, a.mode === 'to_bench' ? a.benchSide : 0);
            clampOutsideObstacles(b.group.position, b.mode === 'to_bench' ? b.benchSide : 0);
          }
        }
      }
    }

    function pickSafeFloorPoint() {
      for (let tries = 0; tries < 16; tries++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 2.6 + Math.random() * (R_IN - 4.6);
        const tx = Math.cos(ang) * rad;
        const tz = Math.sin(ang) * rad;
        const hitPedestal = Math.abs(tx) < 1.8 && Math.abs(tz) < 1.4;
        const hitBench = (Math.abs(tx - 3.8) < 1.0 || Math.abs(tx + 3.8) < 1.0) && Math.abs(tz) < 2.0;
        if (!hitPedestal && !hitBench) return new THREE.Vector3(tx, 0, tz);
      }
      return new THREE.Vector3(0, 0, 5.5);
    }

    function spawnWorkCompanion(workId) {
      const found = findWorkById(workId);
      if (!found) return;

      const spawnWalker = (wId, style, color) => {
        if (roamCompanions.some((c) => c.workId === wId)) return;
        if (roamCompanions.length >= 12) {
          const oldest = roamCompanions.shift();
          scene.remove(oldest.group);
        }
        const group = buildWalkerMesh(style, color);
        const startX = (Math.random() - 0.5) * 10;
        const startZ = (Math.random() - 0.5) * 14;
        group.position.set(startX, 0, startZ);
        scene.add(group);
        roamCompanions.push({
          workId: wId,
          kind: 'walker',
          group,
          mode: 'walk',
          walkLeft: 1 + Math.floor(Math.random() * 2),
          timer: 0,
          benchSide: 1,
          seatZ: -0.65,
          target: new THREE.Vector3((Math.random() - 0.5) * 14, 0, (Math.random() - 0.5) * 18),
          speed: style === 'sully' ? 1.25 : style === 'mike' ? 1.65 : 1.45 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2
        });
      };

      // Special multi-character artworks!
      if (workId === 'w6-1') {
        spawnWalker('w6-1-nick', 'nick', 0x0d9488);
        spawnWalker('w6-1-judy', 'judy', 0x1d4ed8);
        return;
      }
      if (workId === 'w6-2') {
        ['w6-2-d1', 'w6-2-d2'].forEach((dId) => {
          if (roamCompanions.some((c) => c.workId === dId)) return;
          if (roamCompanions.length >= 12) {
            const oldest = roamCompanions.shift();
            scene.remove(oldest.group);
          }
          const dg = buildDucklingMesh();
          dg.position.copy(pickSafeFloorPoint());
          scene.add(dg);
          roamCompanions.push({
            workId: dId,
            kind: 'duckling',
            group: dg,
            target: pickSafeFloorPoint(),
            speed: 1.35 + Math.random() * 0.3,
            phase: Math.random() * Math.PI * 2
          });
        });
        playDuckQuack();
        return;
      }
      if (workId === 'w6-3' || workId === 'w6-4' || workId === 'w6-5') {
        if (roamCompanions.some((c) => c.workId === workId)) {
          if (workId === 'w6-3') {
            lastElephantSound = performance.now();
            playElephantTrumpet();
          } else if (workId === 'w6-4') {
            playDeerCall();
          } else if (workId === 'w6-5') {
            lastDogSound = performance.now();
            playBigDogBark();
          }
          return;
        }
        if (roamCompanions.length >= 12) {
          const oldest = roamCompanions.shift();
          scene.remove(oldest.group);
        }
        const grp =
          workId === 'w6-3' ? buildElephantMesh() :
          workId === 'w6-4' ? buildDeerMesh() : buildDogMesh('black');
        grp.position.copy(pickSafeFloorPoint());
        scene.add(grp);
        roamCompanions.push({
          workId,
          kind: workId === 'w6-3' ? 'elephant' : workId === 'w6-4' ? 'deer' : 'dog',
          group: grp,
          target: pickSafeFloorPoint(),
          speed: workId === 'w6-3' ? 1.35 : 1.85,
          phase: Math.random() * Math.PI * 2
        });
        if (workId === 'w6-3') {
          lastElephantSound = performance.now();
          playElephantTrumpet();
        } else if (workId === 'w6-4') {
          playDeerCall();
        } else if (workId === 'w6-5') {
          lastDogSound = performance.now();
          playBigDogBark();
        }
        return;
      }
      if (workId === 'w1-1') {
        spawnWalker('w1-1-sully', 'sully', 0x2dd4bf);
        spawnWalker('w1-1-mike', 'mike', 0x84cc16);
        spawnWalker('w1-1-sonic', 'sonic', 0x2563eb);
        return;
      }
      if (workId === 'w2-4') {
        spawnWalker('w2-4-betty', 'betty', 0xec4899);
        if (!roamCompanions.some((c) => c.workId === 'w2-4-dog')) {
          const dogGroup = buildDogMesh();
          dogGroup.position.set((Math.random() - 0.5) * 8, 0, (Math.random() - 0.5) * 10);
          scene.add(dogGroup);
          roamCompanions.push({
            workId: 'w2-4-dog',
            kind: 'dog',
            group: dogGroup,
            target: new THREE.Vector3((Math.random() - 0.5) * 12, 0, (Math.random() - 0.5) * 16),
            speed: 1.95,
            phase: Math.random() * Math.PI * 2
          });
          lastDogSound = performance.now();
          playDogBark();
        } else {
          lastDogSound = performance.now();
          playDogBark();
        }
        return;
      }

      // Special: Siamese Cat & Goldfish artwork spawns BOTH the Siamese cat and a floating goldfish!
      if (workId === 'w7-3') {
        if (!roamCompanions.some((c) => c.workId === 'w7-3-cat')) {
          if (roamCompanions.length >= 12) {
            const oldest = roamCompanions.shift();
            scene.remove(oldest.group);
          }
          const catGroup = buildCatMesh();
          catGroup.position.set(-2.4, 0, 2.6);
          scene.add(catGroup);
          roamCompanions.push({
            workId: 'w7-3-cat',
            kind: 'cat',
            group: catGroup,
            mode: 'roam',
            roamLeft: 2,
            roamTarget: new THREE.Vector3(2.4, 0, 3.2),
            timer: 0,
            benchSide: 1,
            jumpStart: new THREE.Vector3(),
            jumpEnd: new THREE.Vector3()
          });
          lastCatSound = performance.now();
          playCatMeow();
        } else {
          lastCatSound = performance.now();
          playCatMeow();
        }
      }

      const spec = getCompanionSpec(found.work);
      if (spec.kind === 'hand') {
        if (firstPersonHand) camera.remove(firstPersonHand);
        firstPersonHand = buildFirstPersonHand(spec.item);
        camera.add(firstPersonHand);
        lastEatTrigger = performance.now() - 6800; // Trigger shortly after picking up
        return;
      }

      // Avoid duplicating same work's companion; if animal already exists, play its sound on re-click
      if (roamCompanions.some((c) => c.workId === workId)) {
        if (spec.kind === 'bird') {
          lastBirdSound = performance.now();
          playEagleScreech();
        } else if (spec.kind === 'fish' || spec.kind === 'leviathan' || spec.kind === 'mermaid') {
          lastOceanSound = performance.now();
          playOceanWave();
        }
        return;
      }
      if (roamCompanions.length >= 12) {
        const oldest = roamCompanions.shift();
        scene.remove(oldest.group);
      }

      if (spec.kind === 'bird') {
        const group = buildBirdMesh();
        const phase = Math.random() * Math.PI * 2;
        scene.add(group);
        roamCompanions.push({ workId, kind: 'bird', group, phase, speed: 0.55 });
        lastBirdSound = performance.now();
        playEagleScreech();
      } else if (spec.kind === 'leviathan') {
        const group = buildLeviathanMesh();
        const phase = Math.random() * Math.PI * 2;
        group.position.set(Math.cos(phase) * 7.2, 2.8, Math.sin(phase * 1.1) * 9.5);
        scene.add(group);
        roamCompanions.push({
          workId,
          kind: 'leviathan',
          group,
          phase,
          speed: 0.34,
          baseY: 2.8,
          rx: 7.2,
          rz: 9.5,
          eatCooldown: 2.5,
          chompTimer: 0,
          huntState: 'cruise',
          huntTimer: 0,
          preyTarget: null
        });
        lastOceanSound = performance.now();
        playOceanWave();
      } else if (spec.kind === 'paint_tube') {
        const group = buildPaintTubeMesh();
        const pt = pickSafeFloorPoint();
        group.position.copy(pt);
        scene.add(group);
        roamCompanions.push({
          workId,
          kind: 'paint_tube',
          group,
          target: pickSafeFloorPoint(),
          speed: 1.5,
          phase: Math.random() * Math.PI * 2
        });
      } else if (spec.kind === 'mermaid') {
        const group = buildMermaidMesh();
        const phase = Math.random() * Math.PI * 2;
        group.position.set(Math.cos(phase) * 6.2, 2.65, Math.sin(phase * 1.2) * 8.5);
        scene.add(group);
        roamCompanions.push({
          workId,
          kind: 'fish',
          isMermaid: true,
          group,
          phase,
          speed: 0.36,
          baseY: 2.65,
          rx: 6.2,
          rz: 8.5,
          schoolDelay: 2.5,
          scatterTimer: 0,
          scatterDir: new THREE.Vector3(1, 0, 0)
        });
        lastOceanSound = performance.now();
        playOceanWave();
      } else if (spec.kind === 'fish') {
        const group = buildFishMesh(spec.color, spec.accent);
        const phase = Math.random() * Math.PI * 2;
        const baseY = 2.1 + Math.random() * 1.1;
        const rx = 5.5 + Math.random() * 3.5;
        const rz = 6.5 + Math.random() * 4.5;
        group.position.set(Math.cos(phase) * rx, baseY, Math.sin(phase * 1.2) * rz);
        scene.add(group);
        roamCompanions.push({
          workId,
          kind: 'fish',
          isMermaid: false,
          group,
          phase,
          speed: 0.42 + Math.random() * 0.18,
          baseY,
          rx,
          rz,
          schoolDelay: 3.5 + Math.random() * 1.5,
          scatterTimer: 0,
          scatterDir: new THREE.Vector3(Math.cos(phase), 0, Math.sin(phase))
        });
        lastOceanSound = performance.now();
        playOceanWave();
      } else {
        spawnWalker(workId, spec.style, spec.color);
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
      spawnWorkCompanion(workId);
      const foundWork = findWorkById(workId);
      setGalleryMoodForWork(foundWork ? foundWork.work : null, foundWork ? foundWork.artist : null);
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

    // Zone buttons (Overview + 7 dedicated artist walls around the heptagonal rotunda)
    const ZONES = {
      overview: { pos: new THREE.Vector3(0, 1.72, 8.2), yaw: 0, pitch: -0.02 }
    };
    WALL_META.forEach((wm, idx) => {
      ZONES[`artist-${idx + 1}`] = {
        pos: new THREE.Vector3(wm.outX * (R_IN - 9.8), 1.76, wm.outZ * (R_IN - 9.8)),
        yaw: wm.ry,
        pitch: 0.02
      };
    });

    document.querySelectorAll('.zone-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.zone-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const zoneKey = btn.dataset.zone;
        const z = ZONES[zoneKey];
        if (z) {
          glideTarget = { pos: z.pos.clone(), yaw: z.yaw, pitch: z.pitch };
        }
        if (zoneKey === 'overview') {
          clearAllCompanions();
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

    const rulesOverlay = document.getElementById('gallery-rules-overlay');
    const rules3dBtn = document.getElementById('rules-3d-btn');
    const closeRulesBtn = document.getElementById('close-rules-btn');
    if (rules3dBtn && rulesOverlay) {
      rules3dBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        rulesOverlay.classList.toggle('hidden');
      });
    }
    if (closeRulesBtn && rulesOverlay) {
      closeRulesBtn.addEventListener('click', () => rulesOverlay.classList.add('hidden'));
    }
    if (rulesOverlay) {
      rulesOverlay.addEventListener('click', (e) => {
        if (e.target === rulesOverlay) rulesOverlay.classList.add('hidden');
      });
    }

    const mute3dBtn = document.getElementById('mute-3d-btn');
    if (mute3dBtn) {
      mute3dBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        isGalleryMuted = !isGalleryMuted;
        if (isGalleryMuted) {
          if (audioCtx && audioCtx.state === 'running') {
            audioCtx.suspend().catch(() => {});
          }
          mute3dBtn.textContent = '🔇';
          mute3dBtn.setAttribute('aria-pressed', 'true');
          mute3dBtn.classList.add('is-muted');
        } else {
          if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
          }
          mute3dBtn.textContent = '🔊';
          mute3dBtn.setAttribute('aria-pressed', 'false');
          mute3dBtn.classList.remove('is-muted');
        }
      });
    }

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
      updateSkylight(now);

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

      // Clamp inside 7-sided heptagon walls & avoid central pedestal collision
      clampInsideHeptagon(player.pos, 1.1);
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
        for (let i = 0; i < spotCandidates.length; i++) {
          if (spotCandidates[i].spotLensMat) {
            spotCandidates[i].spotLensMat.color.setHex(0x3b352a);
          }
        }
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
            if (item.node.spotLensMat) {
              item.node.spotLensMat.color.setHex(i === 0 ? 0xfff7dc : 0xd8c398);
            }
          } else {
            sp.visible = false;
          }
        }
      }

      // Animate spawned gallery companions (flying eagles, floating fish, strolling characters) & first-person eating hand
      for (let i = 0; i < roamCompanions.length; i++) {
        const c = roamCompanions[i];
        if (c.kind === 'bird') {
          const t = now * 0.001 * c.speed + c.phase;
          const nx = Math.sin(t) * 7.8;
          const nz = Math.sin(t * 0.7) * 10.5;
          const ny = 4.1 + Math.sin(t * 2.1) * 0.45;
          const dx = Math.cos(t) * 7.8 * c.speed;
          const dz = Math.cos(t * 0.7) * 10.5 * 0.7 * c.speed;
          c.group.position.set(nx, ny, nz);
          c.group.rotation.y = Math.atan2(dx, dz);
          const flap = Math.sin(now * 0.011 + c.phase) * 0.55;
          c.group.userData.leftWing.rotation.z = flap;
          c.group.userData.rightWing.rotation.z = -flap;
        } else if (c.kind === 'leviathan') {
          if (c.eatCooldown > 0) c.eatCooldown = Math.max(0, c.eatCooldown - dt);
          if (c.chompTimer > 0) c.chompTimer = Math.max(0, c.chompTimer - dt);
          if (c.huntTimer > 0) c.huntTimer = Math.max(0, c.huntTimer - dt);

          // Validate current prey is still in the gallery
          if (c.preyTarget && roamCompanions.indexOf(c.preyTarget) === -1) {
            c.preyTarget = null;
            c.huntState = 'cruise';
          }

          if (c.huntState === 'cruise') {
            if (c.eatCooldown <= 0) {
              const mermaid = roamCompanions.find((rc) => rc.kind === 'fish' && rc.isMermaid);
              let chosenPrey = null;
              let bestScore = -Infinity;
              for (let fi = 0; fi < roamCompanions.length; fi++) {
                const cand = roamCompanions[fi];
                if (cand.kind !== 'fish' || cand.isMermaid) continue;
                const dHunter = c.group.position.distanceTo(cand.group.position);
                // If mermaid is present, prefer rear/trailing fish furthest from mermaid
                const score = mermaid
                  ? cand.group.position.distanceTo(mermaid.group.position) * 1.4 - dHunter * 0.25
                  : -dHunter;
                if (score > bestScore) {
                  bestScore = score;
                  chosenPrey = cand;
                }
              }
              if (chosenPrey) {
                c.preyTarget = chosenPrey;
                c.huntState = 'observe';
                c.huntTimer = 2.6 + Math.random() * 1.4;
              }
            }
          }

          if (c.huntState === 'observe' && c.preyTarget) {
            const preyPos = c.preyTarget.group.position;
            const toPrey = preyPos.clone().sub(c.group.position);
            const dist = toPrey.length();
            // Circle/stalk at ~3.8m distance while facing the fish
            if (dist > 4.2) {
              const step = Math.min(dist - 3.6, 1.5 * dt);
              c.group.position.addScaledVector(toPrey.clone().normalize(), step);
            } else if (dist < 3.0 && dist > 0.001) {
              c.group.position.addScaledVector(toPrey.clone().normalize(), -0.8 * dt);
            }
            c.group.position.y = THREE.MathUtils.lerp(c.group.position.y, preyPos.y + 0.35, Math.min(1, dt * 1.8));
            const targetYaw = Math.atan2(toPrey.x, toPrey.z);
            c.group.rotation.y += shortestAngleDiff(c.group.rotation.y, targetYaw) * Math.min(1, dt * 4);
            if (c.huntTimer <= 0) {
              c.huntState = 'chase';
              c.huntTimer = 3.5 + Math.random() * 1.4;
            }
          } else if (c.huntState === 'chase' && c.preyTarget) {
            const prey = c.preyTarget;
            const toPrey = prey.group.position.clone().sub(c.group.position);
            const dist = toPrey.length();

            // Prey senses danger and tries to dart away!
            if (dist < 3.4 && prey.scatterTimer <= 0.2) {
              const fleeDir = toPrey.clone().multiplyScalar(-1);
              fleeDir.x += (Math.random() - 0.5) * 1.4;
              fleeDir.z += (Math.random() - 0.5) * 1.4;
              fleeDir.y = (Math.random() - 0.5) * 0.4;
              prey.scatterDir.copy(fleeDir.normalize());
              prey.scatterTimer = 1.6;
            }

            if (dist < 1.15) {
              const mermaid = roamCompanions.find((rc) => rc.kind === 'fish' && rc.isMermaid);
              let shieldedByMermaid = false;
              if (mermaid) {
                const toMermaid = mermaid.group.position.clone().sub(c.group.position);
                const mDist = toMermaid.length();
                const preyToMermaid = prey.group.position.distanceTo(mermaid.group.position);
                const inBetween =
                  mDist > 0.001 &&
                  dist > 0.001 &&
                  mDist < dist + 0.3 &&
                  toMermaid.clone().normalize().dot(toPrey.clone().normalize()) > 0.45;
                if (mDist < 1.85 && (preyToMermaid < 1.75 || inBetween)) {
                  shieldedByMermaid = true;
                }
              }

              c.chompTimer = 0.45;
              playLeviathanChomp();
              if (shieldedByMermaid) {
                // Mermaid blocks the leviathan in front, protecting the fish!
                const bounceDir = c.group.position.clone().sub(mermaid.group.position);
                bounceDir.y = 0;
                if (bounceDir.lengthSq() > 0.001) {
                  c.group.position.addScaledVector(bounceDir.normalize(), 0.75);
                }
                c.eatCooldown = 2.6;
              } else if (Math.random() < 0.48) {
                // Fish narrowly escapes the bite!
                const dodgeDir = new THREE.Vector3(-toPrey.z, 0.25, toPrey.x).normalize();
                if (Math.random() < 0.5) dodgeDir.multiplyScalar(-1);
                prey.scatterDir.copy(dodgeDir);
                prey.scatterTimer = 2.4;
                c.eatCooldown = 3.0;
              } else {
                // Successful catch (rear/unprotected fish)!
                scene.remove(prey.group);
                const preyIdx = roamCompanions.indexOf(prey);
                if (preyIdx !== -1) {
                  roamCompanions.splice(preyIdx, 1);
                  if (preyIdx <= i) i -= 1;
                }
                c.eatCooldown = 5.5;
              }
              c.preyTarget = null;
              c.huntState = 'cruise';
            } else if (c.huntTimer <= 0) {
              // Fish outran the leviathan
              c.preyTarget = null;
              c.huntState = 'cruise';
              c.eatCooldown = 3.2;
            } else if (dist > 0.001) {
              const step = Math.min(dist, 3.6 * dt);
              c.group.position.addScaledVector(toPrey.divideScalar(dist), step);
              const targetYaw = Math.atan2(toPrey.x, toPrey.z);
              c.group.rotation.y += shortestAngleDiff(c.group.rotation.y, targetYaw) * Math.min(1, dt * 6);
            }
          } else {
            const t = now * 0.001 * c.speed + c.phase;
            const cruisePos = new THREE.Vector3(
              Math.cos(t) * c.rx,
              c.baseY + Math.sin(t * 1.8) * 0.45,
              Math.sin(t * 1.1) * c.rz
            );
            const toCruise = cruisePos.sub(c.group.position);
            const dist = toCruise.length();
            if (dist > 0.001) {
              const step = Math.min(dist, 2.6 * dt);
              c.group.position.addScaledVector(toCruise.divideScalar(dist), step);
            }
            const dx = -Math.sin(t) * c.rx * c.speed;
            const dz = Math.cos(t * 1.1) * c.rz * 1.1 * c.speed;
            const targetYaw = Math.atan2(dx, dz);
            c.group.rotation.y += shortestAngleDiff(c.group.rotation.y, targetYaw) * Math.min(1, dt * 5);
          }

          if (c.group.userData.upperJaw && c.group.userData.lowerJaw) {
            const snap = c.chompTimer > 0 ? Math.sin((c.chompTimer / 0.45) * Math.PI) : 0;
            c.group.userData.upperJaw.rotation.x = -0.35 + snap * 0.32;
            c.group.userData.lowerJaw.rotation.x = 0.38 - snap * 0.34;
          }

          const segs = c.group.userData.segments || [];
          segs.forEach((seg, idx) => {
            seg.position.x = Math.sin(now * 0.006 - idx * 0.7 + c.phase) * 0.16;
            seg.position.y = Math.cos(now * 0.005 - idx * 0.6 + c.phase) * 0.08;
          });
        } else if (c.kind === 'paint_tube') {
          if (c.group.position.distanceTo(c.target) < 0.5) {
            c.target.copy(pickSafeFloorPoint());
          }
          const prev = c.group.position.clone();
          moveFloorAgent(c, c.target, c.speed, dt, 0);
          const moved = c.group.position.clone().sub(prev);
          moved.y = 0;
          if (moved.lengthSq() > 0.00001) {
            c.group.rotation.y += shortestAngleDiff(c.group.rotation.y, Math.atan2(moved.x, moved.z)) * Math.min(1, dt * 6);
          }
          const hop = Math.abs(Math.sin(now * 0.007 + c.phase));
          c.group.position.y = hop * 0.16;
          if (c.group.userData.tubeGroup) {
            c.group.userData.tubeGroup.rotation.z = 0.35 + Math.sin(now * 0.006 + c.phase) * 0.12;
          }
        } else if (c.kind === 'fish') {
          const fishList = roamCompanions.filter((rc) => rc.kind === 'fish');
          const mermaid = fishList.find((rc) => rc.isMermaid);
          const leader = mermaid || fishList[0];
          const isSchoolActive = fishList.length >= 2;

          // Check if any schooling fish encounters another gallery object -> scatter!
          if (isSchoolActive && c === fishList[0] && c.scatterTimer <= 0 && c.schoolDelay <= 0) {
            let hitObstacle = false;
            for (let fi = 0; fi < fishList.length && !hitObstacle; fi++) {
              const fp = fishList[fi].group.position;
              // Central pedestal & floating AART logo obstacle
              if (Math.abs(fp.x) < 1.55 && Math.abs(fp.z) < 1.15 && fp.y < 2.55) {
                hitObstacle = true;
                break;
              }
              // Other non-fish companions (e.g. eagle, leviathan, walkers, animals)
              for (let oi = 0; oi < roamCompanions.length; oi++) {
                const other = roamCompanions[oi];
                if (other.kind === 'fish') continue;
                const op = other.group.position;
                const dx = fp.x - op.x;
                const dz = fp.z - op.z;
                const dy = fp.y - op.y;
                const xzDistSq = dx * dx + dz * dz;
                if (xzDistSq < 1.35 * 1.35 && Math.abs(dy) < 1.45) {
                  hitObstacle = true;
                  break;
                }
              }
            }
            if (hitObstacle) {
              fishList.forEach((fc, idx) => {
                fc.scatterTimer = 3.2;
                const ang = (idx / Math.max(1, fishList.length)) * Math.PI * 2 + Math.random() * 0.9;
                fc.scatterDir.set(Math.cos(ang), (Math.random() - 0.5) * 0.35, Math.sin(ang)).normalize();
              });
            }
          }

          const t = now * 0.001 * c.speed + c.phase;
          const freePos = new THREE.Vector3(
            Math.cos(t) * c.rx,
            c.baseY + Math.sin(t * 2.3) * 0.35,
            Math.sin(t * 1.2) * c.rz
          );
          const freeTangent = new THREE.Vector3(
            -Math.sin(t) * c.rx * c.speed,
            0,
            Math.cos(t * 1.2) * c.rz * 1.2 * c.speed
          ).normalize();

          let targetPos = freePos;
          let moveSpeed = 2.4;
          let guardYaw = null;

          // If mermaid is present while a leviathan hunts, she guards in front of the school
          const activeHunter = c.isMermaid
            ? roamCompanions.find(
                (rc) => rc.kind === 'leviathan' && (rc.huntState === 'observe' || rc.huntState === 'chase')
              )
            : null;
          const smallFish = fishList.filter((rc) => !rc.isMermaid);

          if (c.isMermaid && activeHunter && smallFish.length > 0 && c.scatterTimer <= 0) {
            const frontFish = smallFish[0];
            const toHunter = activeHunter.group.position.clone().sub(frontFish.group.position);
            if (toHunter.lengthSq() > 0.001) {
              toHunter.normalize();
              targetPos = frontFish.group.position.clone().addScaledVector(toHunter, 1.25);
              moveSpeed = 3.4;
              guardYaw = Math.atan2(toHunter.x, toHunter.z);
            }
          } else if (c.scatterTimer > 0) {
            c.scatterTimer = Math.max(0, c.scatterTimer - dt);
            targetPos = c.group.position.clone().addScaledVector(c.scatterDir, 2.2);
            moveSpeed = 3.4;
            if (c.scatterTimer === 0) {
              c.schoolDelay = 3.8 + Math.random() * 1.4;
            }
          } else if (isSchoolActive && c.schoolDelay <= 0) {
            if (c === leader) {
              targetPos = freePos;
              moveSpeed = 2.3;
            } else {
              const followers = fishList.filter((rc) => rc !== leader);
              const fIdx = Math.max(0, followers.indexOf(c));
              const lt = now * 0.001 * leader.speed + leader.phase;
              const lDir = new THREE.Vector3(
                -Math.sin(lt) * leader.rx * leader.speed,
                0,
                Math.cos(lt * 1.2) * leader.rz * 1.2 * leader.speed
              ).normalize();
              const lRight = new THREE.Vector3(-lDir.z, 0, lDir.x);
              const row = Math.floor(fIdx / 2);
              const side = fIdx % 2 === 0 ? 1 : -1;
              const backDist = (leader.isMermaid ? 1.15 : 0.78) + row * 0.58;
              const sideDist = side * (0.42 + row * 0.32);
              targetPos = leader.group.position
                .clone()
                .addScaledVector(lDir, -backDist)
                .addScaledVector(lRight, sideDist);
              targetPos.y = THREE.MathUtils.clamp(
                leader.group.position.y + Math.sin(now * 0.0025 + fIdx * 1.6) * 0.22 - 0.08,
                1.5,
                3.8
              );
              moveSpeed = 3.3;
            }
          } else {
            if (c.schoolDelay > 0) c.schoolDelay = Math.max(0, c.schoolDelay - dt);
            targetPos = freePos;
            moveSpeed = 2.3;
          }

          // Keep fish/mermaid safely inside heptagonal gallery air bounds
          clampInsideHeptagon(targetPos, 1.6);
          targetPos.y = THREE.MathUtils.clamp(targetPos.y, 1.4, 3.9);

          const toTarget = targetPos.clone().sub(c.group.position);
          const dist = toTarget.length();
          if (dist > 0.001) {
            const step = Math.min(dist, moveSpeed * dt);
            c.group.position.addScaledVector(toTarget.divideScalar(dist), step);
          }

          const desiredYaw =
            guardYaw !== null
              ? guardYaw
              : c.scatterTimer > 0
                ? Math.atan2(c.scatterDir.x, c.scatterDir.z)
                : isSchoolActive && c.schoolDelay <= 0 && c !== leader
                  ? leader.group.rotation.y
                  : Math.atan2(freeTangent.x, freeTangent.z);
          c.group.rotation.y += shortestAngleDiff(c.group.rotation.y, desiredYaw) * Math.min(1, dt * 6);
          c.group.userData.tail.rotation.y = Math.sin(now * 0.01 + c.phase) * 0.45;
        } else if (c.kind === 'cat') {
          const ud = c.group.userData;
          c.timer += dt;

          const steerWalk = (dest, speed, ignoreBench) => {
            const dist = c.group.position.distanceTo(dest);
            if (dist < 0.35) return true;
            const prev = c.group.position.clone();
            moveFloorAgent(c, dest, speed, dt, ignoreBench);
            const moved = c.group.position.clone().sub(prev);
            moved.y = 0;
            if (moved.lengthSq() > 0.00001) {
              const ty = Math.atan2(moved.x, moved.z);
              c.group.rotation.y += shortestAngleDiff(c.group.rotation.y, ty) * Math.min(1, dt * 8);
            }
            const trot = Math.sin(now * 0.012);
            ud.bodyGroup.position.y = Math.abs(trot) * 0.03;
            ud.flLeg.rotation.x = trot * 0.5;
            ud.brLeg.rotation.x = trot * 0.5;
            ud.frLeg.rotation.x = -trot * 0.5;
            ud.blLeg.rotation.x = -trot * 0.5;
            ud.tail.rotation.z = Math.sin(now * 0.008) * 0.3;
            ud.eyes.forEach((e) => (e.visible = true));
            return false;
          };

          if (c.mode === 'roam') {
            if (steerWalk(c.roamTarget, 1.85, 0)) {
              c.roamLeft -= 1;
              if (c.roamLeft > 0) {
                c.roamTarget.copy(pickSafeFloorPoint());
              } else {
                c.mode = Math.random() > 0.45 ? 'to_pedestal' : 'to_bench';
              }
            }
          } else if (c.mode === 'to_pedestal' || c.mode === 'to_bench') {
            const dest = c.mode === 'to_pedestal' ? new THREE.Vector3(1.72, 0, 0.45) : new THREE.Vector3(c.benchSide * 2.95, 0, 0.3);
            if (steerWalk(dest, 1.9, c.mode === 'to_bench' ? c.benchSide : 0)) {
              c.jumpStart.copy(c.group.position);
              c.jumpEnd.copy(
                c.mode === 'to_pedestal'
                  ? new THREE.Vector3(0.68, 1.15, 0.28)
                  : new THREE.Vector3(c.benchSide * 3.8, 0.5, 0)
              );
              c.mode = c.mode === 'to_pedestal' ? 'jump_pedestal' : 'jump_bench';
              c.timer = 0;
            }
          } else if (c.mode === 'jump_pedestal' || c.mode === 'jump_logo' || c.mode === 'jump_bench' || c.mode === 'jump_off') {
            const dur = 0.55;
            const p = Math.min(1, c.timer / dur);
            c.group.position.lerpVectors(c.jumpStart, c.jumpEnd, p);
            c.group.position.y += Math.sin(p * Math.PI) * 0.65;
            const d = c.jumpEnd.clone().sub(c.jumpStart);
            if (d.lengthSq() > 0.01) c.group.rotation.y = Math.atan2(d.x, d.z);
            if (p >= 1) {
              c.timer = 0;
              if (c.mode === 'jump_pedestal') c.mode = 'play_pedestal';
              else if (c.mode === 'jump_logo') c.mode = 'play_logo';
              else if (c.mode === 'jump_bench') c.mode = 'sleep_bench';
              else {
                c.benchSide *= -1;
                c.roamLeft = 2 + Math.floor(Math.random() * 2);
                c.roamTarget.copy(pickSafeFloorPoint());
                c.mode = 'roam';
              }
            }
          } else if (c.mode === 'play_pedestal') {
            const lookLogo = Math.atan2(-c.group.position.x, -c.group.position.z);
            c.group.rotation.y += shortestAngleDiff(c.group.rotation.y, lookLogo) * Math.min(1, dt * 8);
            ud.bodyGroup.position.y = 0;
            ud.frLeg.rotation.x = -0.95 + Math.sin(now * 0.011) * 0.55;
            ud.flLeg.rotation.x = 0;
            ud.head.rotation.z = Math.sin(now * 0.006) * 0.14;
            ud.tail.rotation.z = Math.sin(now * 0.012) * 0.45;
            if (c.timer > 3.2) {
              // Hop right up onto the top of the floating AART logo!
              c.jumpStart.copy(c.group.position);
              c.jumpEnd.set(0.25, sculpture.position.y + 0.36, 0);
              c.mode = 'jump_logo';
              c.timer = 0;
              ud.frLeg.rotation.x = 0;
              ud.head.rotation.z = 0;
            }
          } else if (c.mode === 'play_logo') {
            // Ride & play on top of the floating AART logo!
            c.group.position.y = sculpture.position.y + 0.36;
            c.group.rotation.y += dt * 0.6;
            ud.frLeg.rotation.x = -0.7 + Math.sin(now * 0.012) * 0.4;
            ud.tail.rotation.z = Math.sin(now * 0.014) * 0.5;
            if (c.timer > 4.2) {
              ud.frLeg.rotation.x = 0;
              c.jumpStart.copy(c.group.position);
              c.jumpEnd.set(1.55, 0, 0.55);
              c.mode = 'jump_off';
              c.timer = 0;
            }
          } else if (c.mode === 'sleep_bench') {
            c.group.rotation.y = 0;
            ud.bodyGroup.position.y = -0.14 + Math.sin(now * 0.0025) * 0.012;
            ud.flLeg.rotation.x = 1.1;
            ud.frLeg.rotation.x = 1.1;
            ud.blLeg.rotation.x = -1.1;
            ud.brLeg.rotation.x = -1.1;
            ud.head.rotation.x = 0.25;
            ud.tail.rotation.z = 0.65;
            ud.eyes.forEach((e) => (e.visible = false));
            if (c.timer > 6.5) {
              ud.bodyGroup.position.y = 0;
              ud.flLeg.rotation.x = 0;
              ud.frLeg.rotation.x = 0;
              ud.blLeg.rotation.x = 0;
              ud.brLeg.rotation.x = 0;
              ud.head.rotation.x = 0;
              ud.eyes.forEach((e) => (e.visible = true));
              c.jumpStart.copy(c.group.position);
              c.jumpEnd.set(c.benchSide * 2.75, 0, 0.35);
              c.mode = 'jump_off';
              c.timer = 0;
            }
          }
        } else if (c.kind === 'dog' || c.kind === 'elephant' || c.kind === 'deer' || c.kind === 'duckling') {
          const ud = c.group.userData;
          if (c.group.position.distanceTo(c.target) < 0.45) {
            c.target.copy(pickSafeFloorPoint());
          }
          const prev = c.group.position.clone();
          moveFloorAgent(c, c.target, c.speed, dt, 0);
          const moved = c.group.position.clone().sub(prev);
          moved.y = 0;
          if (moved.lengthSq() > 0.00001) {
            c.group.rotation.y += shortestAngleDiff(c.group.rotation.y, Math.atan2(moved.x, moved.z)) * Math.min(1, dt * 8);
          }
          const trot = Math.sin(now * 0.013 + c.phase);
          ud.bodyGroup.position.y = Math.abs(trot) * 0.035;
          if (ud.flLeg) {
            ud.flLeg.rotation.x = trot * 0.5;
            ud.brLeg.rotation.x = trot * 0.5;
            ud.frLeg.rotation.x = -trot * 0.5;
            ud.blLeg.rotation.x = -trot * 0.5;
          }
          if (ud.tail) ud.tail.rotation.z = Math.sin(now * 0.016 + c.phase) * 0.45;
          if (ud.trunk) ud.trunk.rotation.x = -0.35 + Math.sin(now * 0.006 + c.phase) * 0.25;
          if (ud.bulbs) {
            ud.bulbs.forEach((bMat, idx) => {
              bMat.emissiveIntensity = 0.55 + 0.55 * Math.sin(now * 0.005 + idx * 1.4);
            });
          }
        } else if (c.kind === 'walker') {
          const ud = c.group.userData;
          c.timer += dt;

          // Animate falling purple flower petals if this character has them (Purple Flower Maiden)
          if (ud.petals) {
            for (let p = 0; p < ud.petals.length; p++) {
              const pt = ud.petals[p];
              const pu = pt.userData;
              pt.position.y -= pu.speedY * dt;
              if (pt.position.y < 0.05) pt.position.y = 2.55;
              const swirl = now * 0.0014 + pu.phase;
              pt.position.x = Math.cos(pu.ang + swirl * 0.4) * pu.rad + Math.sin(swirl * 2) * 0.08;
              pt.position.z = Math.sin(pu.ang + swirl * 0.4) * pu.rad + Math.cos(swirl * 1.7) * 0.08;
              pt.rotation.set(swirl * 1.8, swirl * 2.2, swirl * 1.3);
            }
          }

          if (c.mode === 'walk' || c.mode === 'to_bench') {
            const dist = c.group.position.distanceTo(c.target);
            if (dist < 0.45) {
              if (c.mode === 'walk') {
                c.walkLeft -= 1;
                if (c.walkLeft > 0) {
                  c.target.copy(pickSafeFloorPoint());
                } else {
                  // Pick an available seat on either central bench
                  const slots = [
                    { side: -1, z: -0.65 },
                    { side: -1, z: 0.65 },
                    { side: 1, z: -0.65 },
                    { side: 1, z: 0.65 }
                  ];
                  const free = slots.filter(
                    (s) =>
                      !roamCompanions.some(
                        (o) =>
                          o !== c &&
                          o.kind === 'walker' &&
                          (o.mode === 'to_bench' || o.mode === 'sit') &&
                          o.benchSide === s.side &&
                          Math.abs(o.seatZ - s.z) < 0.2
                      )
                  );
                  const pick = (free.length > 0 ? free : slots)[Math.floor(Math.random() * (free.length || slots.length))];
                  c.benchSide = pick.side;
                  c.seatZ = pick.z;
                  c.target.set(pick.side * 3.05, 0, pick.z);
                  c.mode = 'to_bench';
                }
              } else {
                // Sit down on the bench!
                c.group.position.set(c.benchSide * 3.8, 0.28, c.seatZ);
                c.mode = 'sit';
                c.timer = 0;
              }
            }

            if (c.mode !== 'sit') {
              const prev = c.group.position.clone();
              moveFloorAgent(c, c.target, c.speed, dt, c.mode === 'to_bench' ? c.benchSide : 0);
              const moved = c.group.position.clone().sub(prev);
              moved.y = 0;
              if (moved.lengthSq() > 0.00001) {
                const targetYaw = Math.atan2(moved.x, moved.z);
                c.group.rotation.y += shortestAngleDiff(c.group.rotation.y, targetYaw) * Math.min(1, dt * 6);
              }
              const stride = Math.sin(now * 0.0085 + c.phase);
              c.group.position.y = Math.abs(stride) * 0.04;
              ud.legL.position.set(-0.12, 0.2, 0);
              ud.legR.position.set(0.12, 0.2, 0);
              ud.legL.rotation.x = stride * 0.45;
              ud.legR.rotation.x = -stride * 0.45;
              ud.armL.rotation.x = -stride * 0.35;
              ud.armR.rotation.x = stride * 0.35;
              if (ud.head) ud.head.rotation.set(0, 0, 0);
            }
          } else if (c.mode === 'sit') {
            // Face inward toward the center aisle (or slightly toward a benchmate to chat!)
            const neighbor = roamCompanions.find(
              (o) => o !== c && o.kind === 'walker' && o.mode === 'sit' && o.benchSide === c.benchSide
            );
            const baseYaw = c.benchSide < 0 ? Math.PI / 2 : -Math.PI / 2;
            const chatYaw = neighbor ? (c.seatZ < neighbor.seatZ ? (c.benchSide < 0 ? -0.35 : 0.35) : (c.benchSide < 0 ? 0.35 : -0.35)) : 0;
            c.group.rotation.y += shortestAngleDiff(c.group.rotation.y, baseYaw + chatYaw * 0.5) * Math.min(1, dt * 6);

            // Sitting leg pose on bench
            ud.legL.position.set(-0.12, 0.24, 0.16);
            ud.legR.position.set(0.12, 0.24, 0.16);
            ud.legL.rotation.x = -Math.PI / 2;
            ud.legR.rotation.x = -Math.PI / 2;

            // Chatting / resting head & arm gestures
            if (neighbor && ud.head) {
              ud.head.rotation.y = chatYaw * 0.9 + Math.sin(now * 0.004 + c.phase) * 0.15;
              ud.head.rotation.x = Math.sin(now * 0.007 + c.phase) * 0.12;
              ud.armL.rotation.x = -0.35 + Math.sin(now * 0.006 + c.phase) * 0.28;
              ud.armR.rotation.x = -0.15;
            } else {
              if (ud.head) ud.head.rotation.set(Math.sin(now * 0.002 + c.phase) * 0.08, Math.sin(now * 0.0015 + c.phase) * 0.2, 0);
              ud.armL.rotation.x = -0.15;
              ud.armR.rotation.x = -0.15;
            }

            if (c.timer > 8.5) {
              c.group.position.set(c.benchSide * 3.05, 0, c.seatZ);
              ud.legL.position.set(-0.12, 0.2, 0);
              ud.legR.position.set(0.12, 0.2, 0);
              ud.legL.rotation.x = 0;
              ud.legR.rotation.x = 0;
              if (ud.head) ud.head.rotation.set(0, 0, 0);
              c.walkLeft = 2 + Math.floor(Math.random() * 2);
              c.target.copy(pickSafeFloorPoint());
              c.mode = 'walk';
              c.timer = 0;
            }
          }
        }
      }

      // Prevent floor characters from walking through one another
      resolveFloorAgentCollisions();

      // Tint objects & characters entering the skylight-illuminated area on the floor
      for (let i = 0; i < roamCompanions.length; i++) {
        const rc = roamCompanions[i];
        const dx = rc.group.position.x - activeSkylightTarget.x;
        const dz = rc.group.position.z - activeSkylightTarget.z;
        const normDist = Math.hypot(dx / 5.4, dz / 3.8);
        const zoneWeight = Math.max(0, 1 - normDist) * activeSkylightStrength;
        applySkylightTint(rc.group, activeSkylightColor, zoneWeight);
      }
      const pedNormDist = Math.hypot(activeSkylightTarget.x / 5.4, activeSkylightTarget.z / 3.8);
      applySkylightTint(pedestal, activeSkylightColor, Math.max(0, 1 - pedNormDist) * activeSkylightStrength * 0.65);

      // Periodic ambient sounds for eagle screech, ocean tide swells, cat meows & dog barks
      let hasBird = false, hasCat = false, hasPuppy = false, hasBigDog = false, hasElephant = false, hasSea = false;
      for (let i = 0; i < roamCompanions.length; i++) {
        const rc = roamCompanions[i];
        const k = rc.kind;
        if (k === 'bird') hasBird = true;
        else if (k === 'cat') hasCat = true;
        else if (k === 'elephant') hasElephant = true;
        else if (k === 'dog') {
          if (rc.workId === 'w6-5') hasBigDog = true;
          else hasPuppy = true;
        }
        else if (k === 'fish' || k === 'leviathan') hasSea = true;
      }
      if (hasBird && now - lastBirdSound > 35000) {
        lastBirdSound = now;
        playEagleScreech();
      }
      if (hasSea && now - lastOceanSound > 6800) {
        lastOceanSound = now;
        playOceanWave();
      }
      if (hasCat && now - lastCatSound > 38000) {
        lastCatSound = now;
        playCatMeow();
      }
      if (hasPuppy && now - lastDogSound > 35000) {
        lastDogSound = now;
        playDogBark();
      }
      if (hasBigDog && now - lastDogSound > 35000) {
        lastDogSound = now;
        playBigDogBark();
      }
      if (hasElephant && now - lastElephantSound > 38000) {
        lastElephantSound = now;
        playElephantTrumpet();
      }

      if (firstPersonHand) {
        const isExtinguisher = firstPersonHand.userData.itemType === 'extinguisher';
        const cycle = (now - lastEatTrigger) % 8500;
        if (isExtinguisher) {
          const sprayMist = firstPersonHand.userData.foodGroup && firstPersonHand.userData.foodGroup.userData.sprayMist;
          if (cycle < 1200) {
            const p = Math.sin((cycle / 1200) * Math.PI);
            firstPersonHand.position.set(-0.28, -0.3 + p * 0.04, -0.52 - p * 0.04);
            if (sprayMist) {
              sprayMist.visible = true;
              sprayMist.scale.setScalar(0.8 + p * 0.45);
            }
          } else {
            if (sprayMist) sprayMist.visible = false;
            const idleBob = Math.sin(now * 0.0025) * 0.006;
            firstPersonHand.position.set(-0.28, -0.3 + idleBob, -0.52);
          }
          firstPersonHand.rotation.set(0, 0, 0);
        } else if (cycle < 1100) {
          const p = Math.sin((cycle / 1100) * Math.PI); // Smooth 0 -> 1 -> 0 eating/sipping arc
          firstPersonHand.position.set(-0.34 + p * 0.25, -0.3 + p * 0.17, -0.54 + p * 0.1);
          firstPersonHand.rotation.set(p * 0.35, -p * 0.24, -p * 0.18);
          if (p > 0.85 && !firstPersonHand.userData.wasEating) {
            firstPersonHand.userData.wasEating = true;
            firstPersonHand.userData.biteCount = (firstPersonHand.userData.biteCount + 1) % 4;
            const stages = firstPersonHand.userData.biteStages || [];
            stages.forEach((st, idx) => {
              st.visible = firstPersonHand.userData.biteCount <= idx;
            });
          }
        } else {
          firstPersonHand.userData.wasEating = false;
          const idleBob = Math.sin(now * 0.0025) * 0.008;
          firstPersonHand.position.set(-0.34, -0.3 + idleBob, -0.54);
          firstPersonHand.rotation.set(0, 0, 0);
        }
      }

      // Smoothly morph ambient light, dynamic fog & floating watercolor wash mist
      const mLerp = Math.min(1, dt * 2.2);
      activeMood.bg.lerp(targetMood.bg, mLerp);
      activeMood.sky.lerp(targetMood.sky, mLerp);
      activeMood.ground.lerp(targetMood.ground, mLerp);
      activeMood.c1.lerp(targetMood.c1, mLerp);
      activeMood.c2.lerp(targetMood.c2, mLerp);
      activeMood.hemiInt += (targetMood.hemiInt - activeMood.hemiInt) * mLerp;
      activeMood.fogNear += (targetMood.fogNear - activeMood.fogNear) * mLerp;
      activeMood.fogFar += (targetMood.fogFar - activeMood.fogFar) * mLerp;
      activeMood.mistOpacity += (targetMood.mistOpacity - activeMood.mistOpacity) * mLerp;

      scene.background.copy(activeMood.bg);
      scene.fog.color.copy(activeMood.bg);
      scene.fog.near = activeMood.fogNear;
      scene.fog.far = activeMood.fogFar;
      hemiLight.color.copy(activeMood.sky);
      hemiLight.groundColor.copy(activeMood.ground);
      hemiLight.intensity = activeMood.hemiInt;

      for (let i = 0; i < mistClouds.length; i++) {
        const mc = mistClouds[i];
        mc.mat.opacity = activeMood.mistOpacity * (0.65 + 0.35 * Math.sin(now * 0.0012 + mc.phase));
        mc.mat.color.copy(i % 2 === 0 ? activeMood.c1 : activeMood.c2);
        mc.sprite.visible = mc.mat.opacity > 0.004;
        if (mc.sprite.visible) {
          mc.sprite.position.x = mc.baseX + Math.sin(now * 0.00035 + mc.phase) * 1.6;
          mc.sprite.position.z = mc.baseZ + Math.cos(now * 0.00028 + mc.phase) * 1.4;
          mc.sprite.position.y = mc.baseY + Math.sin(now * 0.0006 + mc.phase) * 0.28;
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

    // Square magnifying loupe following cursor inside artwork modal
    const modalImgCol = document.getElementById('modal-image-col');
    const modalImg = document.getElementById('modal-art-img');
    const magnifier = document.getElementById('modal-magnifier');
    if (modalImgCol && modalImg && magnifier) {
      const ZOOM = 2.6;
      const updateMagnifier = (e, isTouch) => {
        const natW = modalImg.naturalWidth;
        const natH = modalImg.naturalHeight;
        if (!natW || !natH) {
          magnifier.classList.add('hidden');
          return;
        }
        const colRect = modalImgCol.getBoundingClientRect();
        const imgRect = modalImg.getBoundingClientRect();
        const scale = Math.min(imgRect.width / natW, imgRect.height / natH);
        const drawW = natW * scale;
        const drawH = natH * scale;
        const offsetX = (imgRect.width - drawW) / 2;
        const offsetY = (imgRect.height - drawH) / 2;

        const ix = e.clientX - imgRect.left - offsetX;
        const iy = e.clientY - imgRect.top - offsetY;
        if (ix < 0 || iy < 0 || ix > drawW || iy > drawH) {
          magnifier.classList.add('hidden');
          return;
        }

        const lensW = magnifier.offsetWidth || 176;
        const lensH = magnifier.offsetHeight || 176;
        const cx = e.clientX - colRect.left;
        const cy = e.clientY - colRect.top;
        // On touch devices, lift lens above fingertip so finger doesn't cover the magnified view
        const topOffset = isTouch ? Math.max(4, cy - lensH * 0.88) : cy - lensH / 2;

        magnifier.classList.remove('hidden');
        magnifier.style.left = `${Math.max(4, Math.min(colRect.width - lensW - 4, cx - lensW / 2))}px`;
        magnifier.style.top = `${topOffset}px`;
        magnifier.style.backgroundImage = `url("${modalImg.src}")`;
        magnifier.style.backgroundSize = `${drawW * ZOOM}px ${drawH * ZOOM}px`;
        magnifier.style.backgroundPosition = `${-(ix * ZOOM - lensW / 2)}px ${-(iy * ZOOM - lensH / 2)}px`;
      };

      let touchMagnifying = false;
      modalImgCol.addEventListener('contextmenu', (e) => e.preventDefault());
      modalImgCol.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') {
          touchMagnifying = true;
          updateMagnifier(e, true);
        }
      });
      modalImgCol.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') {
          if (touchMagnifying) updateMagnifier(e, true);
          return;
        }
        updateMagnifier(e, false);
      });
      modalImgCol.addEventListener(
        'touchmove',
        (e) => {
          if (touchMagnifying) e.preventDefault();
        },
        { passive: false }
      );
      const hideMagnifier = () => {
        touchMagnifying = false;
        magnifier.classList.add('hidden');
      };
      modalImgCol.addEventListener('pointerup', hideMagnifier);
      modalImgCol.addEventListener('pointercancel', hideMagnifier);
      modalImgCol.addEventListener('pointerleave', hideMagnifier);
    }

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
    const backToTopBtn = document.getElementById('back-to-top');
    const siteHeader = document.querySelector('.site-header');
    const mainNav = document.querySelector('.main-nav');
    const parallaxEls = document.querySelectorAll('.parallax-orb, .parallax-rings');
    let ticking = false;
    let lastScrollY = window.scrollY || window.pageYOffset || 0;

    if (backToTopBtn) {
      backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    function updateScrollEffects() {
      ticking = false;
      const sy = window.scrollY || window.pageYOffset || 0;
      const delta = sy - lastScrollY;
      if (siteHeader) {
        const menuOpen = mainNav && mainNav.classList.contains('is-open');
        siteHeader.classList.toggle('is-scrolled', sy > 40);
        if (sy <= 80 || menuOpen) {
          siteHeader.classList.remove('is-hidden');
        } else if (delta > 6 && sy > 120) {
          siteHeader.classList.add('is-hidden');
        } else if (delta < -4) {
          siteHeader.classList.remove('is-hidden');
        }
      }
      lastScrollY = sy;
      if (backToTopBtn) {
        backToTopBtn.classList.toggle('is-visible', sy > 300);
      }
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
