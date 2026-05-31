# 💬 Telegrim — Real-time Chat App (Telegram-style)

A full-stack, real-time messaging web app where users sign up with **only a unique username + secret key** (no email/phone/password). Built with React, Node/Express, MongoDB, Socket.IO, Cloudinary, JWT, and WebRTC for voice/video calls.

> ✅ The backend has been verified with an automated end-to-end test suite (register, login, real-time messaging, delivery/read receipts, reactions, presence, pagination — 16/16 passing). The frontend builds cleanly as a PWA.

---

## ✨ Features

**Auth** — Register/login with username + secret key only · unique alphanumeric usernames (3–20) · JWT in localStorage · live username availability check.

**Profile** — Auto avatar (initials + random color) · upload avatar to Cloudinary · bio · online/offline/away + “last seen” · search users.

**Messaging** — Real-time via Socket.IO (<200ms on a good link) · text, emoji, images, video, audio (voice notes w/ waveform), files, GIFs · reply/quote · edit · delete (for me / everyone) · pin · emoji reactions · copy · in-chat search & global search · typing indicator · ✓ sent / ✓✓ delivered / ✓✓ blue read receipts · infinite scroll history · optimistic send.

**Media** — Inline image/video previews · fullscreen viewer · per-chat media gallery · upload progress bar · size limits (img 10MB / video 100MB / file 50MB) · all stored on Cloudinary.

**Calls (WebRTC)** — 1-to-1 audio & video · mute · camera toggle · screen share · switch camera · PiP · duration timer · ringtone · accept/decline/end · Socket.IO signaling · STUN (TURN-ready).

**Notifications** — In-app sound · browser push · unread badges · per-chat mute · title badge count.

**UI/UX** — Telegram-inspired layout · light/dark mode · 5 accent colors · fully responsive (mobile drawer) · animations · PWA installable + offline message caching.

---

## 🗂 Project Structure

```
/server                 Node + Express + Socket.IO + Mongoose
  /config               db.js, cloudinary.js
  /models               User, Chat, Message, Call
  /controllers          auth, user, chat, message
  /routes               REST endpoints
  /middleware           auth (JWT), upload (multer), error
  /socket               index.js  (all realtime + WebRTC signaling)
  /utils                seed.js
  index.js              server entry

/client                 React + Vite + Tailwind (PWA)
  /src
    /components          Sidebar, ChatWindow, MessageBubble, MessageInput,
                         CallModal, IncomingCall, VoicePlayer, MediaGallery,
                         ImageViewer, ProfilePanel, Avatar, Icons
    /pages              Login, Register, ChatApp
    /context            Auth, Theme, Socket
    /hooks              useWebRTC, useVoiceRecorder, useNotifications
    /utils              api.js, helpers.js
```

---

## 🚀 Quick Start (Local)

### 0. Prerequisites
- Node.js 18+ and npm
- A **MongoDB Atlas** account (free) → connection string
- A **Cloudinary** account (free) → cloud name, API key, API secret

### 1. Backend
```bash
cd server
cp .env.example .env        # then fill in the values (see below)
npm install
npm run dev                 # starts on http://localhost:5000
```

`server/.env`:
```
PORT=5000
MONGO_URI=mongodb+srv://USER:PASS@cluster0.xxxx.mongodb.net/telegram_clone?retryWrites=true&w=majority
JWT_SECRET=<paste a long random string>
JWT_EXPIRES_IN=30d
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
CLIENT_URL=http://localhost:5173
```
> Generate a JWT secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### 2. Frontend
```bash
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # opens http://localhost:5173
```

Open two browsers (or one normal + one incognito), register two usernames, search for each other, and chat / call in real time. 🎉

---

## 🔧 Get Your Free Credentials

### MongoDB Atlas (database)
1. Go to https://www.mongodb.com/cloud/atlas → sign up → **Create a free M0 cluster**.
2. **Database Access** → Add user (username + password).
3. **Network Access** → Add IP → `0.0.0.0/0` (allow from anywhere — needed for cloud hosting).
4. **Connect** → **Drivers** → copy the connection string, replace `<password>`, and add a db name (e.g. `/telegram_clone`).
5. Paste into `MONGO_URI`.

### Cloudinary (media storage)
1. Go to https://cloudinary.com/ → sign up.
2. Dashboard shows **Cloud name**, **API Key**, **API Secret**.
3. Paste into the three `CLOUDINARY_*` vars.

---

## 🌍 Deploy for Free (accessible to everyone)

We deploy **backend → Render** and **frontend → Vercel**. Both have free tiers. (Alternatives: Railway/Fly for backend, Netlify/Cloudflare Pages for frontend.) Full step-by-step is in **[DEPLOYMENT.md](./DEPLOYMENT.md)**.

**TL;DR**
1. Push this repo to GitHub.
2. **Render** → New Web Service → pick repo → Root Dir `server` → Build `npm install` → Start `npm start` → add the env vars (MONGO_URI, JWT_SECRET, CLOUDINARY_*, and `CLIENT_URL` = your Vercel URL). You get `https://your-api.onrender.com`.
3. **Vercel** → New Project → pick repo → Root Dir `client` → add env var `VITE_API_URL=https://your-api.onrender.com` → Deploy. You get `https://your-app.vercel.app`.
4. Back on Render, set `CLIENT_URL` to your Vercel URL and redeploy.
5. Share the Vercel link — anyone can register and chat. ✅

> ⚠️ **Render free tier sleeps after ~15 min idle** (first request after sleep takes ~30s to wake). For calls across strict NATs you should add a free **TURN** server (see DEPLOYMENT.md → “Reliable calls”).

---

## 📡 Socket.IO Events (reference)

| Event | Direction | Purpose |
|---|---|---|
| `presence:update` | server→all | online/offline/away + lastSeen |
| `presence:get` | client→server (ack) | bulk presence lookup |
| `typing:start` / `typing:stop` | both | typing indicator |
| `message:send` | client→server (ack) | send message (text/media) |
| `message:new` | server→clients | deliver new message |
| `message:delivered` | both | mark delivered |
| `message:read` | both | read receipts |
| `message:react` / `:pin` / `:delete` / `:edit` | both | message ops |
| `call:initiate` / `:incoming` / `:accept` / `:accepted` / `:reject` / `:rejected` / `:end` / `:ended` | both | call lifecycle |
| `webrtc:offer` / `:answer` / `:ice-candidate` | both | WebRTC signaling |

All sockets are authenticated with the JWT (`auth.token` on connect).

---

## 🧪 REST API (reference)

```
POST /api/auth/register        { username, secretKey }  -> { token, user }
POST /api/auth/login           { username, secretKey }  -> { token, user }
POST /api/auth/check-username   { username }            -> { available }
GET  /api/auth/me                                       -> { user }

GET  /api/users/search?q=
GET  /api/users/:id
PUT  /api/users/me              { bio }
POST /api/users/me/avatar       (multipart file)
POST /api/users/block/:id
PUT  /api/users/mute/:chatId    { duration }

POST /api/chats                 { userId } -> create/get 1-1 chat
GET  /api/chats
GET  /api/chats/:chatId/media

GET  /api/messages/:chatId?before=&limit=
POST /api/messages/media        (multipart file, chatId, type)
GET  /api/messages/:chatId/search?q=
GET  /api/messages/search/global?q=
```
All except `/auth/*` require `Authorization: Bearer <token>`.

---

## 🛠 Tech Stack
React 18 · Vite · Tailwind CSS · React Router · Socket.IO · Axios · date-fns · emoji-picker-react · vite-plugin-pwa · Node · Express · Mongoose · MongoDB · JWT · bcryptjs · Multer · Cloudinary · WebRTC.

## 📄 License
MIT — use it freely.
