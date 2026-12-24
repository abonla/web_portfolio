const fs = require('fs');
const path = require('path');
const unzipper = require('unzipper');

function extractModelName(filenames) {
  const obj = filenames.find(function(f) { return f.toLowerCase().endsWith('.obj'); });
  return obj ? path.basename(obj, '.obj') : null;
}

function generateViewerHTML(modelName, label, template) {
  return template
    .replace(/\{\{MODEL_NAME\}\}/g, modelName)
    .replace(/\{\{MODEL_LABEL\}\}/g, label);
}

function sanitizeSlug(raw) {
  return String(raw || 'model')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || ('model_' + Date.now());
}

async function processModelUpload(opts) {
  const zipPath = opts.zipPath;
  const modelDir = opts.modelDir;
  const label = opts.label;
  const viewerTemplate = opts.viewerTemplate;

  const filenames = [];
  await fs.createReadStream(zipPath)
    .pipe(unzipper.Parse())
    .on('entry', function(entry) {
      const fileName = path.basename(entry.path);
      if (entry.type === 'File') {
        filenames.push(fileName);
        entry.pipe(fs.createWriteStream(path.join(modelDir, fileName)));
      } else {
        entry.autodrain();
      }
    })
    .promise();

  const modelName = extractModelName(filenames);
  if (!modelName) throw new Error('No .obj file found in zip');

  const viewerHTML = generateViewerHTML(modelName, label, viewerTemplate);
  const viewerPath = path.join(modelDir, modelName + '.html');
  fs.writeFileSync(viewerPath, viewerHTML, 'utf8');

  return {
    modelName: modelName,
    viewerPath: viewerPath,
    viewerSrc: 'model/' + modelName + '.html',
    label: label,
  };
}

function processGlbUpload(opts) {
  const filePath = opts.filePath;
  const originalName = opts.originalName || 'model.glb';
  const modelDir = opts.modelDir;
  const label = opts.label || 'Blender 3D Model';
  const glbTemplate = opts.glbTemplate;

  if (!fs.existsSync(modelDir)) fs.mkdirSync(modelDir, { recursive: true });

  const ext = path.extname(originalName).toLowerCase() === '.gltf' ? '.gltf' : '.glb';
  const baseSlug = sanitizeSlug(path.basename(originalName, path.extname(originalName)));
  const modelFileName = baseSlug + ext;
  const destModelPath = path.join(modelDir, modelFileName);
  fs.copyFileSync(filePath, destModelPath);

  const viewerHTML = glbTemplate
    .replace(/\{\{MODEL_FILE\}\}/g, modelFileName)
    .replace(/\{\{MODEL_LABEL\}\}/g, label);

  const viewerPath = path.join(modelDir, baseSlug + '.html');
  fs.writeFileSync(viewerPath, viewerHTML, 'utf8');

  return {
    modelName: baseSlug,
    modelFile: modelFileName,
    viewerPath: viewerPath,
    viewerSrc: 'model/' + baseSlug + '.html',
    label: label,
  };
}

function parseSketchfabUrl(input) {
  const raw = String(input || '').trim();
  if (!raw) throw new Error('請輸入 Sketchfab 模型網址或 ID');

  // Match /models/<32-hex>/embed or /3d-models/...-<32-hex> or raw 32-hex ID
  const embedMatch = raw.match(/sketchfab\.com\/models\/([a-f0-9]{32})/i);
  const pageMatch = raw.match(/sketchfab\.com\/3d-models\/[^/?#]*-([a-f0-9]{32})/i);
  const rawIdMatch = raw.match(/^([a-f0-9]{32})$/i);

  const modelId = (embedMatch && embedMatch[1])
    || (pageMatch && pageMatch[1])
    || (rawIdMatch && rawIdMatch[1]);

  if (!modelId) {
    throw new Error('無法辨識 Sketchfab 模型 ID，請貼上完整 Sketchfab 網址或 32 碼模型 ID');
  }

  return {
    modelId: modelId,
    embedUrl: 'https://sketchfab.com/models/' + modelId + '/embed?autospin=0.2&ui_theme=dark',
  };
}

module.exports = {
  extractModelName,
  generateViewerHTML,
  processModelUpload,
  processGlbUpload,
  parseSketchfabUrl,
};
