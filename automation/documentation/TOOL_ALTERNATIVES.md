# Free-Tier Tool Alternatives & Reasons (Module 9)

Per the assignment's **Tool Flexibility & Free Tiers** guidance, here are the exact tools chosen and verified ₹0 alternatives if any free tier rate-limits or changes:

| Pipeline Stage | Primary Tool Used | Zero-Cost Alternative | Reason / Observation |
| --- | --- | --- | --- |
| Workflow Scheduler | **n8n (Self-hosted Docker)** | Make.com (free tier: 1,000 ops/mo) | Docker `29.9.3` is already installed locally; n8n gives unlimited workflows, full JSON export, and local execution history. |
| Product Queue | **Google Sheets** | Airtable (free tier) or Firestore REST | Matches assignment spec directly; easy visual audit of `PENDING` vs `POSTED` rows and `instagramPostId`. |
| Caption & Hashtags | **Gemini 2.5 Flash (`generativelanguage.googleapis.com`)** | **Groq API (`llama-3.3-70b-versatile`)** | Free tier available via Google AI Studio; swap the HTTP Request URL/body to `https://api.groq.com/openai/v1/chat/completions` if rate-limited. |
| AI Image Generation | **Hugging Face Inference Router (`black-forest-labs/FLUX.1-schnell`)** | **Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`)** | During Module 3 testing, unauthenticated **Pollinations.ai returned `HTTP 402 Payment Required`**, so it is intentionally avoided. HF Router provides a documented free token tier. |
| Public Image Hosting | **Cloudinary (Unsigned Preset)** | **ImgBB API** | Required because Meta Graph API must fetch a public HTTPS image URL (and Firebase Storage is not free on Spark plan). |
| Instagram Publishing | **Meta Instagram Graph API v21.0** | Manual fallback only for testing | Only official, policy-compliant API for automated Business/Creator posting. |
| Bonus WhatsApp Status | **WAHA (Docker open-source)** | — | Runs free locally via `docker compose --profile bonus up -d` using a secondary number. |
