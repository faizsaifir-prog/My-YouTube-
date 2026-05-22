/* ══════════════════════════════════════════════════════════
   VaultDrop — Frontend Application
   Handles upload, progress, download flow + particles
══════════════════════════════════════════════════════════ */

'use strict';

// ── State ─────────────────────────────────────────────────
const state = {
  currentFile: null,
  uploadedMeta: null,
  downloadUrl: null,
  fileId: null
};

// ── DOM refs ──────────────────────────────────────────────
const $ = id => document.getElementById(id);

const views = {
  upload:   $('view-upload'),
  progress: $('view-progress'),
  download: $('view-download'),
  dlprog:   $('view-dlprog')
};

// ── View switcher ─────────────────────────────────────────
function showView(name) {
  Object.entries(views).forEach(([k, el]) => {
    el.classList.toggle('hidden', k !== name);
  });
  // Re-trigger animation
  const el = views[name];
  el.style.animation = 'none';
  el.offsetHeight; // reflow
  el.style.animation = '';
}

// ── File type emoji map ───────────────────────────────────
function fileEmoji(mime = '', name = '') {
  const ext = name.split('.').pop().toLowerCase();
  if (mime.startsWith('video') || ext === 'mp4' || ext === 'mov') return '🎬';
  if (mime.startsWith('image'))  return '🖼️';
  if (mime.startsWith('audio'))  return '🎵';
  if (mime.includes('pdf') || ext === 'pdf') return '📋';
  if (mime.includes('zip') || ['zip','rar','7z','tar','gz'].includes(ext)) return '🗜️';
  if (mime.includes('json') || ext === 'json') return '📊';
  if (ext === 'html' || ext === 'htm') return '🌐';
  if (['doc','docx'].includes(ext)) return '📝';
  return '📄';
}

// ── Human-readable file size ──────────────────────────────
function fmtSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes/1024).toFixed(1)} KB`;
  if (bytes < 1073741824) return `${(bytes/1048576).toFixed(1)} MB`;
  return `${(bytes/1073741824).toFixed(2)} GB`;
}

// ── Format date ───────────────────────────────────────────
function fmtDate(iso) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

// ── MIME label ────────────────────────────────────────────
function mimeLabel(mime = '') {
  const map = {
    'application/pdf': 'PDF',
    'application/zip': 'ZIP',
    'application/json': 'JSON',
    'video/mp4': 'MP4',
    'text/html': 'HTML',
    'image/jpeg': 'JPEG',
    'image/png': 'PNG',
    'image/gif': 'GIF',
    'audio/mpeg': 'MP3',
  };
  return map[mime] || mime.split('/')[1]?.toUpperCase() || 'FILE';
}

// ── Toast Notifications ───────────────────────────────────
function toast(msg, type = 'info', duration = 3500) {
  const icons = { success: '✓', error: '✕', info: '⬡' };
  const container = $('toasts');
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.innerHTML = `<span class="toast-icon">${icons[type] || icons.info}</span><span class="toast-msg">${msg}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.classList.add('removing');
    el.addEventListener('animationend', () => el.remove());
  }, duration);
}

// ── Upload Progress Simulation + Actual Upload ────────────
async function uploadFile(file) {
  state.currentFile = file;
  showView('progress');

  // Fill header info
  $('prog-filename').textContent = file.name;
  $('prog-size').textContent     = fmtSize(file.size);
  $('prog-icon').textContent     = fileEmoji(file.type, file.name);

  const fill  = $('progress-fill');
  const glow  = $('progress-glow');
  const pct   = $('prog-percent');
  const speed = $('prog-speed');
  const stage = $('prog-stage');
  const eta   = $('prog-eta');

  const checks = {
    encrypt: $('chk-encrypt'),
    hash:    $('chk-hash'),
    cdn:     $('chk-cdn'),
    verify:  $('chk-verify')
  };

  const stages = [
    'Initializing secure channel...',
    'Encrypting payload...',
    'Transferring data...',
    'Computing integrity hash...',
    'Routing via CDN...',
    'Finalizing upload...'
  ];

  let simulatedPct = 0;
  let realDone     = false;
  let realResult   = null;

  // Simulate visual progress
  const startTime = Date.now();
  const simulateInterval = setInterval(() => {
    if (simulatedPct >= 98 && !realDone) return;
    if (simulatedPct >= 100) { clearInterval(simulateInterval); return; }

    const elapsed = (Date.now() - startTime) / 1000;
    const increment = realDone
      ? Math.min(4, 100 - simulatedPct)
      : Math.random() * 2.5 + 0.5;

    simulatedPct = Math.min(100, simulatedPct + increment);

    fill.style.width  = simulatedPct + '%';
    glow.style.width  = simulatedPct + '%';
    pct.textContent   = Math.floor(simulatedPct) + '%';

    // Fake transfer speed (KB/s oscillates)
    const kbps = (Math.random() * 3000 + 800).toFixed(0);
    const mbps  = (kbps / 1024).toFixed(2);
    speed.textContent = mbps > 1 ? `${mbps} MB/s` : `${kbps} KB/s`;

    // Stage labels
    const si = Math.floor(simulatedPct / (100 / stages.length));
    stage.textContent = stages[Math.min(si, stages.length - 1)];

    // ETA
    if (elapsed > 0 && simulatedPct < 100) {
      const remaining = ((100 - simulatedPct) / (simulatedPct / elapsed)).toFixed(0);
      eta.textContent = `~${remaining}s remaining`;
    } else {
      eta.textContent = 'complete';
    }

    // Reveal security checks at thresholds
    if (simulatedPct >= 25) markCheck(checks.encrypt);
    if (simulatedPct >= 50) markCheck(checks.hash);
    if (simulatedPct >= 75) markCheck(checks.cdn);
    if (simulatedPct >= 95) markCheck(checks.verify);
  }, 120);

  // Actual upload
  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    });

    if (!response.ok) throw new Error(`Upload failed: ${response.status}`);

    realResult = await response.json();
    realDone   = true;
    toast('Upload successful — secure link generated!', 'success');

  } catch (err) {
    clearInterval(simulateInterval);
    toast(`Upload error: ${err.message}`, 'error');
    setTimeout(() => showView('upload'), 2000);
    return;
  }

  // Wait for simulation to complete
  await waitFor(() => simulatedPct >= 100, 8000);
  clearInterval(simulateInterval);

  // Short delay for polish
  await sleep(400);

  // Show download card
  populateDownloadCard(realResult);
  showView('download');
  toast('File ready — share your secure link!', 'info', 4000);
}

function markCheck(el) {
  if (el.classList.contains('done')) return;
  el.classList.add('done');
  el.querySelector('.chk-icon').textContent = '✓';
}

function waitFor(condition, timeout = 5000) {
  return new Promise(resolve => {
    const t = Date.now();
    const interval = setInterval(() => {
      if (condition() || Date.now() - t > timeout) {
        clearInterval(interval);
        resolve();
      }
    }, 100);
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ── Populate Download Card ────────────────────────────────
function populateDownloadCard(result) {
  state.fileId     = result.fileId;
  state.uploadedMeta = result.meta;
  state.downloadUrl  = result.downloadUrl;

  $('dl-file-icon').textContent  = fileEmoji(result.meta.type, result.meta.name);
  $('dl-filename').textContent   = result.meta.name;
  $('dl-fileid').textContent     = result.fileId;
  $('dl-size').textContent       = fmtSize(result.meta.size);
  $('dl-type').textContent       = mimeLabel(result.meta.type);
  $('dl-date').textContent       = fmtDate(result.meta.uploadedAt);
  $('dl-checksum').textContent   = result.meta.checksum.substring(0, 32) + '...';
  $('dl-token').textContent      = result.meta.sessionToken;

  const link = `${location.origin}/d/${result.fileId}`;
  $('share-link').value = link;
}

// ── Copy Link ─────────────────────────────────────────────
async function copyLink() {
  const input = $('share-link');
  try {
    await navigator.clipboard.writeText(input.value);
    const btn = $('btn-copy');
    btn.textContent = '✓ Copied!';
    btn.classList.add('copied');
    toast('Link copied to clipboard!', 'success', 2000);
    setTimeout(() => {
      btn.textContent = 'Copy';
      btn.classList.remove('copied');
    }, 2500);
  } catch {
    input.select();
    toast('Press Ctrl+C to copy', 'info', 2000);
  }
}

// ── Download Preparation Flow ─────────────────────────────
async function startDownload() {
  if (!state.fileId) return;
  showView('dlprog');

  const stageEls   = [0,1,2,3,4].map(i => $(`stage-${i}`));
  const dlFill     = $('dlprog-fill');
  const dlStageTexts = [
    'Initializing secure transfer...',
    'Encrypting package...',
    'Verifying integrity...',
    'Routing through CDN...',
    'Download ready ✓'
  ];

  // Animate through stages
  for (let i = 0; i < stageEls.length; i++) {
    stageEls[i].classList.add('active');
    dlFill.style.width = `${((i + 1) / stageEls.length) * 100}%`;
    await sleep(650);
    stageEls[i].classList.remove('active');
    stageEls[i].classList.add('done');
    stageEls[i].querySelector('.stage-dot').textContent = '✓';
  }

  await sleep(400);

  // Trigger actual download
  const a = document.createElement('a');
  a.href     = `/api/download/${state.fileId}`;
  a.download = state.uploadedMeta?.name || 'download';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  toast('Download started!', 'success');
  await sleep(1000);
  showView('download');
}

// ── Reset to Upload View ──────────────────────────────────
function resetToUpload() {
  state.currentFile = null;
  state.uploadedMeta = null;
  state.downloadUrl  = null;
  state.fileId       = null;

  // Reset checks
  ['chk-encrypt','chk-hash','chk-cdn','chk-verify'].forEach(id => {
    const el = $(id);
    el.classList.remove('done');
    el.querySelector('.chk-icon').textContent = '⟳';
  });

  // Reset progress bar
  $('progress-fill').style.width = '0%';
  $('progress-glow').style.width = '0%';
  $('prog-percent').textContent  = '0%';

  showView('upload');
  $('fileInput').value = '';
}

// ── Drop Zone Setup ───────────────────────────────────────
function setupDropZone() {
  const dz      = $('dropzone');
  const input   = $('fileInput');

  dz.addEventListener('click', () => input.click());
  dz.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
  });

  input.addEventListener('change', () => {
    if (input.files[0]) uploadFile(input.files[0]);
  });

  dz.addEventListener('dragover', e => {
    e.preventDefault();
    dz.classList.add('drag-over');
  });

  dz.addEventListener('dragleave', e => {
    if (!dz.contains(e.relatedTarget)) dz.classList.remove('drag-over');
  });

  dz.addEventListener('drop', e => {
    e.preventDefault();
    dz.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
    else toast('No file detected in drop', 'error');
  });
}

// ── Check if landing on download page /d/:id ─────────────
async function checkDownloadPage() {
  const match = location.pathname.match(/^\/d\/([A-Z0-9]{16})$/i);
  if (!match) return;

  const fileId = match[1].toUpperCase();

  try {
    const res  = await fetch(`/api/file/${fileId}`);
    if (!res.ok) throw new Error('Not found');
    const data = await res.json();
    const meta = data.meta;

    // Build fake result for download card
    const result = {
      fileId,
      downloadUrl: `/d/${fileId}`,
      meta: {
        name:        meta.originalName,
        size:        meta.size,
        type:        meta.mimeType,
        uploadedAt:  meta.uploadedAt,
        checksum:    meta.checksum,
        sessionToken: meta.sessionToken
      }
    };

    populateDownloadCard(result);
    showView('download');
    toast('File found — ready to download!', 'success');
  } catch {
    toast('File not found or expired', 'error');
    showView('upload');
  }
}

// ── Particles Canvas ──────────────────────────────────────
function initParticles() {
  const canvas = $('particles');
  const ctx    = canvas.getContext('2d');

  const resize = () => {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  const PARTICLE_COUNT = Math.min(80, Math.floor(window.innerWidth / 18));
  const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
    x:   Math.random() * canvas.width,
    y:   Math.random() * canvas.height,
    r:   Math.random() * 1.5 + 0.3,
    dx:  (Math.random() - 0.5) * 0.3,
    dy:  (Math.random() - 0.5) * 0.3,
    alpha: Math.random() * 0.5 + 0.1,
    color: Math.random() < 0.5 ? '0,245,255' : Math.random() < 0.5 ? '177,79,255' : '0,255,136',
    twinkleSpeed: Math.random() * 0.01 + 0.003,
    twinklePhase: Math.random() * Math.PI * 2
  }));

  let frame = 0;

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    frame++;

    particles.forEach(p => {
      p.twinklePhase += p.twinkleSpeed;
      const a = p.alpha * (0.6 + 0.4 * Math.sin(p.twinklePhase));

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color},${a})`;
      ctx.fill();

      // Draw connections
      particles.forEach(q => {
        if (q === p) return;
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 100) {
          const lineAlpha = (1 - dist / 100) * 0.06;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(0,245,255,${lineAlpha})`;
          ctx.lineWidth   = 0.5;
          ctx.stroke();
        }
      });

      // Move
      p.x += p.dx;
      p.y += p.dy;
      if (p.x < 0 || p.x > canvas.width)  p.dx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
    });

    requestAnimationFrame(draw);
  }

  draw();
}

// ── Init ──────────────────────────────────────────────────
(function init() {
  initParticles();
  setupDropZone();
  checkDownloadPage();

  // Expose to HTML onclick handlers
  window.copyLink      = copyLink;
  window.startDownload = startDownload;
  window.resetToUpload = resetToUpload;

  toast('VaultDrop ready — drop your file to upload', 'info', 3000);
})();
