const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const {
  processModelUpload,
  processGlbUpload,
  parseSketchfabUrl,
} = require('../lib/model-generator');

const router = express.Router();
let readData, writeData, ROOT;
function init(deps) { readData = deps.readData; writeData = deps.writeData; ROOT = deps.ROOT; }

const upload = multer({ dest: require('os').tmpdir() });

router.post('/model', upload.single('file'), async function(req, res) {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const originalName = req.file.originalname || '';
    const ext = path.extname(originalName).toLowerCase();
    const label = (req.body.label || 'Untitled').trim();
    const titleEn = (req.body.titleEn || label).trim();
    const modelDir = path.join(ROOT, 'model');

    let result;
    let tech = '3D Model Viewer';

    if (ext === '.glb' || ext === '.gltf') {
      const glbTemplate = fs.readFileSync(
        path.join(__dirname, '..', 'glb-viewer-template.html'), 'utf8'
      );
      result = processGlbUpload({
        filePath: req.file.path,
        originalName: originalName,
        modelDir: modelDir,
        label: label,
        glbTemplate: glbTemplate,
      });
      tech = 'Blender · glTF / Three.js';
    } else if (ext === '.zip') {
      const viewerTemplate = fs.readFileSync(
        path.join(__dirname, '..', 'model-viewer-template.html'), 'utf8'
      );
      result = await processModelUpload({
        zipPath: req.file.path,
        modelDir: modelDir,
        label: label,
        viewerTemplate: viewerTemplate,
      });
      tech = 'Three.js · OBJ / MTL';
    } else {
      return res.status(400).json({ error: '僅支援 .glb / .gltf（Blender 推薦）或 .zip（OBJ + MTL）' });
    }

    const work = {
      type: 'three',
      src: result.viewerSrc,
      label: result.label,
      title: result.label,
      titleEn: titleEn,
      tech: tech,
      categories: ['three'],
    };

    res.json({ work });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/sketchfab', function(req, res) {
  try {
    const { url, label, labelEn } = req.body || {};
    const parsed = parseSketchfabUrl(url);
    const title = (label || 'Sketchfab 3D 模型').trim();
    const titleEn = (labelEn || title).trim();

    const work = {
      type: 'three',
      src: parsed.embedUrl,
      label: title,
      title: title,
      titleEn: titleEn,
      tech: 'Sketchfab 3D Embed',
      categories: ['three'],
    };

    res.json({ work });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = { router, init };
