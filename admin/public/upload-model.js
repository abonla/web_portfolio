const app = window.adminApp;

app.pages['upload-model'] = function(container) {
  container.innerHTML =
    '<h2 style="margin-bottom:20px;color:#f1f5f9;">上傳 3D 模型 / 嵌入 Sketchfab</h2>' +
    '<div style="max-width:600px;display:flex;flex-direction:column;gap:20px;">' +
      '<div class="section-box">' +
        '<h3>方式 A：上傳 Blender 3D 模型（推薦 .glb）或 .zip（OBJ + MTL）</h3>' +
        '<p class="text-muted" style="margin-bottom:14px;">' +
          '<strong>Blender 匯出建議：</strong>檔案 → 匯出 → <code>glTF 2.0 (.glb)</code>（單檔即含模型、PBR 貼圖與動畫），拖入下方即可自動產生 Three.js 互動展台。亦相容內含同名 <code>.obj/.mtl</code> 與貼圖的 <code>.zip</code>。' +
        '</p>' +
        '<div class="upload-zone" id="model-drop-zone"><div class="upload-icon">🧊</div>拖拉 .glb / .gltf / .zip 到這裡，或點擊選擇</div>' +
        '<input type="file" id="model-file-input" accept=".glb,.gltf,.zip" style="display:none">' +
        '<p id="file-name" class="text-muted" style="margin-top:8px;"></p>' +
        '<div class="form-field" style="margin-top:14px;"><label class="form-label">中文作品名稱</label><input class="form-input" id="model-label" placeholder="例：Blender 角色公仔"></div>' +
        '<div class="form-field"><label class="form-label">英文作品名稱（選填）</label><input class="form-input" id="model-label-en" placeholder="e.g. Blender Character Figurine"></div>' +
        '<div class="btn-row"><button class="btn-primary" id="save-model-btn" disabled>上傳並產生 3D 展台</button><button class="btn-secondary" onclick="location.hash=\'#works\'">取消</button></div>' +
        '<p id="model-status" class="text-muted" style="margin-top:8px;"></p>' +
      '</div>' +

      '<div class="section-box">' +
        '<h3>方式 B：嵌入 Sketchfab 線上 3D 模型</h3>' +
        '<p class="text-muted" style="margin-bottom:14px;">貼上 Sketchfab 作品網址（例如 <code>https://sketchfab.com/3d-models/...</code> 或 32 碼模型 ID），免佔用本機空間即可在作品集 3D 區展示。</p>' +
        '<div class="form-field"><label class="form-label">Sketchfab 模型網址或 ID</label><input class="form-input" id="sketchfab-url" placeholder="https://sketchfab.com/3d-models/..."></div>' +
        '<div class="form-field"><label class="form-label">中文作品名稱</label><input class="form-input" id="sketchfab-label" placeholder="例：Blender 角色建模（Sketchfab）"></div>' +
        '<div class="form-field"><label class="form-label">英文作品名稱（選填）</label><input class="form-input" id="sketchfab-label-en" placeholder="e.g. Blender 3D Model (Sketchfab)"></div>' +
        '<div class="btn-row"><button class="btn-primary" id="save-sketchfab-btn">加入 Sketchfab 3D 作品</button></div>' +
        '<p id="sketchfab-status" class="text-muted" style="margin-top:8px;"></p>' +
      '</div>' +
    '</div>';

  let selectedFile = null;
  const dropZone  = document.getElementById('model-drop-zone');
  const fileInput = document.getElementById('model-file-input');
  const saveBtn   = document.getElementById('save-model-btn');

  function isValidModelFile(name) {
    return /\.(glb|gltf|zip)$/i.test(name || '');
  }

  function setFile(file) {
    selectedFile = file;
    document.getElementById('file-name').textContent = '選擇：' + file.name;
    document.getElementById('model-label').value = file.name.replace(/\.(glb|gltf|zip)$/i, '').replace(/_/g, ' ');
    saveBtn.disabled = false;
  }

  dropZone.addEventListener('click', function() { fileInput.click(); });
  fileInput.addEventListener('change', function() { if (fileInput.files[0]) setFile(fileInput.files[0]); });
  dropZone.addEventListener('dragover', function(e) { e.preventDefault(); dropZone.classList.add('dragover'); });
  dropZone.addEventListener('dragleave', function() { dropZone.classList.remove('dragover'); });
  dropZone.addEventListener('drop', function(e) {
    e.preventDefault(); dropZone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && isValidModelFile(file.name)) setFile(file);
    else document.getElementById('model-status').textContent = '請選擇 .glb、.gltf 或 .zip 檔案';
  });

  saveBtn.addEventListener('click', async function() {
    if (!selectedFile) return;
    saveBtn.disabled = true;
    const statusEl = document.getElementById('model-status');
    statusEl.textContent = '上傳與產生 Viewer 中，請稍候…';
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('label', document.getElementById('model-label').value);
      formData.append('titleEn', document.getElementById('model-label-en').value);
      const uploadRes = await fetch('/api/upload/model', { method: 'POST', body: formData });
      if (!uploadRes.ok) throw new Error((await uploadRes.json()).error);
      const data = await uploadRes.json();
      await fetch('/api/works', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data.work) });
      await app.refreshPendingCount();
      statusEl.textContent = '✓ 模型上傳成功！';
      setTimeout(function() { location.hash = '#works'; }, 800);
    } catch(err) {
      statusEl.textContent = '✗ ' + err.message;
      saveBtn.disabled = false;
    }
  });

  document.getElementById('save-sketchfab-btn').addEventListener('click', async function() {
    const btn = this;
    const statusEl = document.getElementById('sketchfab-status');
    btn.disabled = true;
    statusEl.textContent = '解析 Sketchfab 網址中…';
    try {
      const res = await fetch('/api/upload/sketchfab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: document.getElementById('sketchfab-url').value,
          label: document.getElementById('sketchfab-label').value,
          labelEn: document.getElementById('sketchfab-label-en').value,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const data = await res.json();
      await fetch('/api/works', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data.work) });
      await app.refreshPendingCount();
      statusEl.textContent = '✓ 已加入 Sketchfab 3D 作品！';
      setTimeout(function() { location.hash = '#works'; }, 800);
    } catch (err) {
      statusEl.textContent = '✗ ' + err.message;
      btn.disabled = false;
    }
  });
};
