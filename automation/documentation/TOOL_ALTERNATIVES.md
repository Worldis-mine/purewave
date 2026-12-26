# Free-Tier Tool Alternatives & Reasons (Module 9)

Per the assignment's **Tool Flexibility & Free Tiers** guidance, here are the exact tools chosen and verified ₹0 alternatives if any free tier rate-limits or changes:

| Pipeline Stage | Primary Tool Used | Zero-Cost Alternative | Reason / Observation |
| --- | --- | --- | --- |
| Workflow Scheduler | **n8n (Self-hosted Docker)** | Make.com (free tier: 1,000 ops/mo) | Docker `29.9.3` is already installed locally; n8n gives unlimited workflows, full JSON export, and local execution history. |
| Product Queue | **Google Sheets** | Airtable (free tier) or Firestore REST | Matches assignment spec directly; easy visual audit of `PENDING` vs `POSTED` rows and `instagramPostId`. |
| Caption & Hashtags | **Gemini 3.5 Flash Lite (`generativelanguage.googleapis.com`)** | **Groq API (`llama-3.3-70b-versatile`)** | `gemini-2.5-flash` returned `404` for new users; switched to `gemini-3.5-flash-lite` (verified live). |
| AI Image Generation | **Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`)** | **AI Horde (anonymous key)** | Unauthenticated **Pollinations.ai returned `HTTP 402`**. Hugging Face `FLUX.1-schnell` on `hf-inference` returned **`410 Gone`**, and HF Inference Providers (`SD3-medium`, `fal-ai/flux/schnell`) returned **`402`** requiring 3D-Secure card verification. Gemini image models returned **`429`** on free tier. Cloudflare Workers AI offers **10,000 neurons/day free with no credit card**. |
| Public Image Hosting | **Cloudinary (Unsigned Preset)** | **ImgBB API** | Required because Meta Graph API must fetch a public HTTPS image URL (and Firebase Storage is not free on Spark plan). |
| Instagram Publishing | **Meta Instagram Graph API v21.0** | Manual fallback only for testing | Only official, policy-compliant API for automated Business/Creator posting. |
| Bonus WhatsApp Status | **WAHA (Docker open-source)** | — | Runs free locally via `docker compose --profile bonus up -d` using a secondary number. |
