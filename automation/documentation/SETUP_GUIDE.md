# PureWave AI Instagram Automation Setup (Module 9)

This folder provides a complete, zero-cost **n8n + Docker** daily automation workflow that:
1. Triggers daily at **9:00 AM IST** (`0 9 * * *`).
2. Reads the next `PENDING` product from **Google Sheets**.
3. Generates an engaging caption + hashtags using **Gemini 2.5 Flash**.
4. Generates a matching square product photograph using **Hugging Face Inference (`FLUX.1-schnell`)**.
5. Uploads the image to **Cloudinary** (public HTTPS URL required by Meta).
6. Creates and publishes an **Instagram** post via **Meta Graph API v21.0**.
7. Updates the Google Sheet row to `POSTED` with timestamp, `imageUrl`, `caption`, and `instagramPostId`.

> **Important Honesty Note:** Local Docker n8n workflows execute scheduled triggers **only while your host PC and Docker Desktop are running**. For 24/7 execution while your laptop is off, host n8n on a free cloud VM (e.g., Oracle Cloud Always Free tier).

---

## Step 1 — Create the Google Sheet Product Queue
1. Go to https://sheets.new and create a blank spreadsheet named `PureWave Instagram Queue`.
2. **File → Import → Upload** → select `automation/purewave_products_queue.csv` (all 52 products pre-filled with `status = PENDING`).
3. Ensure the sheet tab is named **`Sheet1`**.
4. Copy the Sheet ID from the browser URL: `https://docs.google.com/spreadsheets/d/<GOOGLE_SHEET_ID>/edit`.

## Step 2 — Gather Free API Credentials
1. **Gemini API Key:** https://aistudio.google.com/ → Get API Key (free tier).
2. **Hugging Face Token:** https://huggingface.co/settings/tokens → Create Read/Inference token (free tier).
3. **Cloudinary:** Same Cloud Name & **Unsigned** Upload Preset used by the mobile app (`purewave/instagram` folder).
4. **Meta Instagram Graph API (Business/Creator account required):**
   - Switch your Instagram account to **Professional (Business or Creator)** and link it to a Facebook Page you own.
   - Go to https://developers.facebook.com/ → create an app → add **Instagram Graph API** permissions: `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`.
   - In **Graph API Explorer**, fetch `/me/accounts` → Page ID → `/{PAGE_ID}?fields=instagram_business_account` → copy **`instagram_business_account.id`** (`META_IG_USER_ID`).
   - Exchange your User token for a **long-lived Page/User access token** (`META_ACCESS_TOKEN`).

## Step 3 — Start n8n via Docker
```powershell
cd c:\Users\SOBAN\califnco\automation
Copy-Item .env.example .env
# Fill in all 7 values inside automation/.env (never commit it!)
docker compose up -d
```
Open **http://localhost:5678** and create your local n8n owner account.

## Step 4 — Import & Activate Workflow
1. In n8n: **Workflows → Add workflow → ⋮ → Import from File**.
2. Select `automation/workflows/purewave-daily-instagram.json`.
3. Click **Read Product Queue** & **Update Sheet as POSTED** nodes → connect your Google account credential (Google Sheets OAuth2).
4. Click **Test workflow** once to verify a real post publishes to your Instagram account and updates the Sheet row to `POSTED`.
5. Toggle the workflow **Active** (top-right switch) so the daily **9:00 AM IST** schedule runs automatically.
6. For the mandatory **2:40 screen recording**, open **Executions** in n8n to show the schedule trigger + past scheduled run, then show the live published Instagram post.

## Optional Bonus (+10 pts) — WhatsApp Status via WAHA
> Use a **secondary WhatsApp number** (avoid personal/primary accounts).
```powershell
docker compose --profile bonus up -d
```
1. Open `http://localhost:3000/dashboard`, start session `default`, and scan the QR code with your secondary WhatsApp phone.
2. Import `automation/workflows/purewave-daily-whatsapp-bonus.json` into n8n, attach your Google Sheets credential, test, and set **Active**.
