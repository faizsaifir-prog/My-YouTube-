const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend
app.use(express.static(path.join(__dirname, 'public')));

// ── Uploads directory ─────────────────────────────────────────────────────────
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// In-memory file registry (replace with DB in production)
const fileRegistry = new Map();

// ── Multer config ─────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const fileId = uuidv4().replace(/-/g, '').substring(0, 16).toUpperCase();
    const ext = path.extname(file.originalname);
    cb(null, `${fileId}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB
  fileFilter: (_req, file, cb) => {
    // Allow common file types
    const allowed = [
      'text/', 'application/pdf', 'application/zip',
      'application/json', 'video/mp4', 'image/',
      'application/octet-stream', 'audio/',
      'application/msword', 'application/vnd.',
      'application/x-zip'
    ];
    const ok = allowed.some(t => file.mimetype.startsWith(t));
    if (ok) cb(null, true);
    else cb(new Error('File type not permitted'), false);
  }
});

// ── Routes ────────────────────────────────────────────────────────────────────

// Upload endpoint
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const fileId = path.basename(req.file.filename, path.extname(req.file.filename));
  const meta = {
    fileId,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    storedName: req.file.filename,
    uploadedAt: new Date().toISOString(),
    downloadCount: 0,
    checksum: generateFakeHash(),
    sessionToken: uuidv4().toUpperCase().replace(/-/g, '').substring(0, 32)
  };

  fileRegistry.set(fileId, meta);

  res.json({
    success: true,
    fileId,
    downloadUrl: `/d/${fileId}`,
    meta: {
      name: meta.originalName,
      size: meta.size,
      type: meta.mimeType,
      uploadedAt: meta.uploadedAt,
      checksum: meta.checksum,
      sessionToken: meta.sessionToken
    }
  });
});

// File info endpoint
app.get('/api/file/:fileId', (req, res) => {
  const meta = fileRegistry.get(req.params.fileId.toUpperCase());
  if (!meta) return res.status(404).json({ error: 'File not found' });
  res.json({ success: true, meta });
});

// Download page route (returns HTML)
app.get('/d/:fileId', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Actual file download
app.get('/api/download/:fileId', (req, res) => {
  const meta = fileRegistry.get(req.params.fileId.toUpperCase());
  if (!meta) return res.status(404).json({ error: 'File not found or expired' });

  const filePath = path.join(UPLOADS_DIR, meta.storedName);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File data missing' });

  meta.downloadCount++;
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(meta.originalName)}"`);
  res.setHeader('Content-Type', meta.mimeType);
  res.setHeader('Content-Length', meta.size);
  res.sendFile(filePath);
});

// List files (admin — protect in production)
app.get('/api/files', (_req, res) => {
  const files = Array.from(fileRegistry.values()).map(f => ({
    fileId: f.fileId,
    name: f.originalName,
    size: f.size,
    uploadedAt: f.uploadedAt,
    downloads: f.downloadCount
  }));
  res.json({ files });
});

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

// ── Helpers ───────────────────────────────────────────────────────────────────
function generateFakeHash() {
  const chars = '0123456789abcdef';
  return Array.from({ length: 64 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

// ── Error handler ─────────────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🔐 VaultDrop running → http://localhost:${PORT}\n`);
});
const express = require("express");
const path = require("path");

const app = express();

const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static(__dirname));

// Main route
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
