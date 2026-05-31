# 🚀 Deployment Guide — Host Telegrim for Free

Goal: a public URL that **anyone** can open, register a username, and chat / call in real time. No credit card required for the free tiers below.

**Architecture:** Frontend (static React) on **Vercel** · Backend (Node + Socket.IO) on **Render** · Database on **MongoDB Atlas** · Media on **Cloudinary**.

```
[Browser] --HTTPS/WSS--> [Vercel: React]  --HTTPS/WSS--> [Render: Express + Socket.IO]
                                                              |            |
                                                       [MongoDB Atlas]  [Cloudinary]
```

---

## Step 0 — Push to GitHub
```bash
cd /path/to/project
git init
git add .
git commit -m "Telegrim chat app"
# create an empty repo on github.com, then:
git remote add origin https://github.com/<you>/telegrim.git
git branch -M main
git push -u origin main
```
> `.gitignore` already excludes `node_modules`, `dist`, and `.env`. **Never commit `.env`.**

---

## Step 1 — MongoDB Atlas (free M0)
1. https://www.mongodb.com/cloud/atlas → sign up → **Build a Database** → **M0 Free**.
2. **Database Access** → **Add New Database User** (note user + password).
3. **Network Access** → **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`). Required because Render IPs are dynamic.
4. **Connect → Drivers** → copy the URI. Replace `<password>` and append a DB name:
   `mongodb+srv://user:pass@cluster0.xxxx.mongodb.net/telegram_clone?retryWrites=true&w=majority`

## Step 2 — Cloudinary (free)
1. https://cloudinary.com/ → sign up.
2. Copy **Cloud name**, **API Key**, **API Secret** from the Dashboard.

---

## Step 3 — Deploy the Backend on Render
1. https://render.com → sign up with GitHub.
2. **New + → Web Service** → connect your repo.
3. Settings:
   - **Root Directory:** `server`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
   - **Health Check Path:** `/api/health`
4. **Environment Variables** (Add from the Environment tab):
   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGO_URI` | *(from Step 1)* |
   | `JWT_SECRET` | *(long random string)* |
   | `JWT_EXPIRES_IN` | `30d` |
   | `CLOUDINARY_CLOUD_NAME` | *(Step 2)* |
   | `CLOUDINARY_API_KEY` | *(Step 2)* |
   | `CLOUDINARY_API_SECRET` | *(Step 2)* |
   | `CLIENT_URL` | *(leave as `*` for now; set to Vercel URL in Step 5)* |
5. **Create Web Service.** When live you'll get `https://telegrim-api.onrender.com`.
   Test it: open `https://telegrim-api.onrender.com/api/health` → should return `{"status":"ok"}`.

> 💡 There is also a `render.yaml` blueprint in the repo root — you can use Render's **Blueprint** flow instead and just fill in the secret values.

---

## Step 4 — Deploy the Frontend on Vercel
1. https://vercel.com → sign up with GitHub.
2. **Add New → Project** → import your repo.
3. Settings:
   - **Root Directory:** `client`
   - **Framework Preset:** Vite (auto-detected)
   - **Build Command:** `npm run build` · **Output Directory:** `dist`
4. **Environment Variables:**
   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://telegrim-api.onrender.com` *(your Render URL, no trailing slash)* |
5. **Deploy.** You'll get `https://telegrim.vercel.app`.

> `client/vercel.json` already handles SPA routing fallback. (`public/_redirects` does the same for Netlify.)

---

## Step 5 — Connect them (CORS)
1. In **Render → your service → Environment**, set:
   `CLIENT_URL = https://telegrim.vercel.app`  *(your real Vercel URL)*
2. **Save** → Render auto-redeploys.
3. Open the Vercel URL, register two usernames in two browsers, and chat. ✅

---

## 🔁 Alternatives (all free)
- **Backend:** Railway (`railway up`, set root to `server`), Fly.io, Cyclic, Koyeb. Same env vars.
- **Frontend:** Netlify (base dir `client`, build `npm run build`, publish `client/dist`), Cloudflare Pages, GitHub Pages.
- **One service:** You can serve the built frontend from Express too — build the client (`npm run build`), copy `client/dist` into the server, and `app.use(express.static(...))`. Splitting (recommended) keeps the static site fast and cache-friendly.

---

## 📞 Reliable Calls (TURN) — important
WebRTC needs a **TURN** server to connect users behind strict/symmetric NATs (mobile networks, many corporate/home routers). The app ships with Google **STUN** which works for many cases but not all.

**Free/cheap TURN options:**
- **Metered.ca** — free tier (https://www.metered.ca/tools/openrelay/) gives ready-to-use credentials.
- **Twilio Network Traversal Service** — pay-as-you-go, generous.
- Self-host **coturn** on any small VPS.

Add it in `client/src/hooks/useWebRTC.js`:
```js
const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    {
      urls: "turn:YOUR_TURN_HOST:3478",
      username: "YOUR_TURN_USER",
      credential: "YOUR_TURN_PASS",
    },
  ],
};
```
> For best practice, fetch TURN credentials from the backend at call time rather than hardcoding.

---

## ⚠️ Free-tier Gotchas & Tips
- **Render free sleeps** after ~15 min idle; first hit takes ~30–50s to wake. Keep it warm with a free cron pinger (e.g. cron-job.org hitting `/api/health` every 10 min) if you need instant responses.
- **WebSockets work on Render free**, but the sleep behavior still applies.
- **MongoDB Atlas M0** = 512MB storage. Fine for a demo/small community.
- **Cloudinary free** = 25 credits/month (storage + transformations + bandwidth). Plenty for a personal app.
- **HTTPS is required** for mic/camera/notifications — both Vercel and Render give HTTPS automatically. ✅
- After changing any backend env var, **redeploy** (Render does this automatically on save).

---

## ✅ Post-deploy checklist
- [ ] `GET /api/health` returns ok on the Render URL
- [ ] Frontend loads on the Vercel URL
- [ ] Register two users → search → send a text message in real time
- [ ] Send an image (confirms Cloudinary) and a voice note
- [ ] Start an audio + video call between two devices (add TURN if it fails across networks)
- [ ] Install as PWA on mobile (browser “Add to Home Screen”)

Enjoy your live chat app! 🎉
