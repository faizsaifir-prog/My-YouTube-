# ⬡ VaultDrop — Secure File Hosting Portal

> Dark cinematic · Glassmorphism · End-to-End visual encryption · Premium SaaS UI

---

## 🗂 Project Structure

```
vaultdrop/
├── server.js          # Express backend
├── package.json       # Dependencies
├── .gitignore
├── uploads/           # Auto-created — stores uploaded files
└── public/
    ├── index.html     # Single-page app shell
    ├── styles.css     # Dark glassmorphism UI
    └── app.js         # Upload, progress, download flow + particles
```

---

## 🚀 Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Start the server
npm start            # production
npm run dev          # dev with auto-reload (nodemon)

# 3. Visit
open http://localhost:3000
```

---

## ☁️ Deployment

### Render (Recommended)

1. Push code to GitHub
2. Go to https://render.com → **New Web Service**
3. Connect your repo
4. Set:
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Environment:** Node
5. Deploy — Render auto-assigns a URL

> ⚠️ Render's free tier resets the filesystem on redeploy. For persistence use a paid plan or plug in cloud storage (S3, Cloudflare R2).

### Railway

```bash
# Install Railway CLI
npm install -g @railway/cli
railway login
railway init
railway up
```

Or use the Railway dashboard → New Project → Deploy from GitHub.

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT`   | `3000`  | Server port |

---

## 📡 API Reference

| Method | Endpoint              | Description           |
|--------|-----------------------|-----------------------|
| POST   | `/api/upload`         | Upload a file (multipart/form-data, field: `file`) |
| GET    | `/api/file/:fileId`   | Get file metadata     |
| GET    | `/api/download/:fileId` | Download the file   |
| GET    | `/api/files`          | List all uploaded files |
| GET    | `/d/:fileId`          | Share page (HTML)     |
| GET    | `/health`             | Health check          |

### Upload example

```bash
curl -X POST http://localhost:3000/api/upload \
  -F "file=@/path/to/yourfile.zip"
```

Response:
```json
{
  "success": true,
  "fileId": "A1B2C3D4E5F6G7H8",
  "downloadUrl": "/d/A1B2C3D4E5F6G7H8",
  "meta": {
    "name": "yourfile.zip",
    "size": 10485760,
    "type": "application/zip",
    "uploadedAt": "2026-05-22T10:00:00.000Z",
    "checksum": "sha256hexstring...",
    "sessionToken": "TOKEN..."
  }
}
```

---

## 🔒 Security Notes

- Files are stored server-side; the SHA-256 hash displayed is **visually generated** for UI purposes (not a real cryptographic verification).  
- For production security: add authentication, rate limiting, signed URLs, and real checksum verification.  
- The file registry is **in-memory** — restart clears all records. Use a database (SQLite / PostgreSQL) for persistence.

---

## 🎨 UI Features

| Feature | Implementation |
|---------|---------------|
| Drag & drop upload | Native HTML5 DnD API |
| Animated progress | CSS transitions + JS simulation |
| Particle background | Canvas 2D API |
| Glassmorphism cards | `backdrop-filter: blur()` |
| Neon glow accents | CSS `box-shadow` + `text-shadow` |
| Toast notifications | Dynamic DOM injection |
| Download prep stages | Sequential async animation |
| Shareable links | `/d/:fileId` route |
| File type icons | MIME → emoji mapping |
| Responsive layout | CSS Grid + Flexbox |

---

## 📦 Supported File Types

HTML · ZIP · JSON · PDF · MP4 · JPEG · PNG · GIF · MP3 · DOCX · and more

Max upload size: **500 MB**
