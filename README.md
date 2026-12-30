# CloudWise — Service-Model and Cost Advisor

## 1. Project Overview

- **Project Name:** CloudWise
- **Student Name:** Dev Verma
- **Roll No:** `2500320100431`
- **Problem Chosen:** Problem 2 — Service-Model and Cost Advisor (Cloud Hackathon 2026, ABES Engineering College, Ghaziabad)
- **Summary:** Rule-based advisor comparing cloud models, INR costs, elasticity delay, mixed plans, and break-even.

---

## 2. System Parameters

All system parameters, pricing rates, presets, and recommendation thresholds live in a **single source of truth**:

**File path:** `src/config/cloudwise.js`

| Parameter | Value | Description |
| --- | --- | --- |
| Target Utilisation | `70%` (`0.70`) | Maximum steady utilisation target per instance |
| Minimum Instances | `1` | Instance floor even when hourly traffic is `0` RPS |
| Scale-Up Delay | `1 hour` | New instances requested at hour `h` serve traffic from `h + 1` (hour `0` wraps from hour `23`) |
| Hours per Day | `24` | Hourly traffic curve indices `0..23` |
| Days per Month | `30` (`720` hrs) | Monthly billing window |
| Reserved Discount | `40%` (`0.40`) | Discount applied across all `720` hrs/month |
| Storage Rate | `₹2 / GB / month` | Applied identically to every option |
| Data Transfer Out | `₹5 / GB` | Outbound egress applied identically to every option |
| Break-Even Horizon | `48 months` | On-premise vs Cloud cumulative spend window |

**Core sizing formula:**

```text
instancesNeeded(rps, capacity) = Math.max(minInstances, Math.ceil(rps / (capacity * targetUtilisation)))
```

All recommendation rules live in `src/lib/rules.js` (`RECOMMENDATION_RULES`) and are dynamically rendered on the `/how-we-decide` page so documentation and live logic never diverge.

---

## 3. Technical Architecture

```mermaid
flowchart LR
    U["Student / Evaluator Browser<br/>(Client UI & Recharts)"] -->|"HTTPS (JSON / HTML)"| V["Vercel Hobby Free<br/>Next.js 16 App Router<br/>(PaaS — Serverless Functions & Edge CDN)"]
    subgraph V_ROUTES["Vercel Serverless Runtime (Node.js)"]
      UI["App Router Pages<br/>/ · /how-we-decide · /scenario/[id]"]
      HEALTH["GET /health"]
      EST["POST /api/estimate<br/>(Pure calculator.js)"]
      SCN["/api/scenarios & /api/scenarios/[id]"]
    end
    V --- V_ROUTES
    SCN -->|"TLS Pooled SQL (pg)"| N["Neon Serverless Postgres<br/>(SaaS / Managed DBaaS)<br/>scenarios table"]
```

| Layer | Technology | Cloud Service Model | Why Chosen |
| --- | --- | --- | --- |
| **Client UI** | React 19 + Recharts + Tailwind CSS | Delivered via **PaaS** CDN | Zero-config static/asset delivery with instant interactive charts and `@media print` PDF export |
| **Application & API** | Next.js 16 App Router on Vercel Hobby Free | **PaaS** (Serverless Functions) | Stateless auto-scaling functions, automatic Git deploys, zero server patching or OS management |
| **Database** | Neon Serverless PostgreSQL (`pg`) | **SaaS** (Managed Serverless DB) | Persistent JSONB storage for scenarios with built-in PgBouncer pooling and scale-to-zero free tier |
| **Source Control & CI** | GitHub | **SaaS** | Version control, commit SHA injection (`VERCEL_GIT_COMMIT_SHA`), and automated preview deployments |

> **Diagram placeholder:** Replace this note with your exported PNG/PDF architecture diagram before final submission, e.g. `![CloudWise Architecture](docs/architecture.png)`.

---

## 4. Proof of Zero Cost

This project is architected to run **100% within permanently free tiers** without paid add-ons:

- **Vercel Hobby Free Plan:**
  - Free global CDN & automatic HTTPS
  - 100 GB fast data transfer / month
  - Serverless function invocations well within Hobby free limits (stateless calculator + lightweight JSONB CRUD)
  - Automatic deployments directly from GitHub
- **Neon Serverless Postgres Free Plan:**
  - Free serverless PostgreSQL project with automatic scale-to-zero when idle
  - 0.5 GB storage (each saved scenario JSON is ~5–8 KB, supporting tens of thousands of saved reports)
  - Built-in connection pooling (`-pooler` endpoint) included at no charge
  - 100 compute-unit hours / month on the free tier

**Confirmation:** No credit or debit card was entered and no paid plan was started for Vercel, Neon, or GitHub.

---

## 5. Scaling to 800 Users

If **800 ABES Engineering College students** open CloudWise simultaneously during a campus event or viva:

1. **Static pages & `/api/estimate` (No bottlenecks):** Next.js UI bundles are cached on Vercel's CDN, and `POST /api/estimate` is a pure, stateless in-memory calculation (~1–3 ms CPU) with zero database calls. Vercel automatically spawns concurrent serverless instances to absorb the burst.
2. **What fails first (`GET/POST /api/scenarios`):** **PostgreSQL connection exhaustion and Neon compute cold-start latency** fail first. If 800 students simultaneously trigger DB reads/writes, unpooled direct connections can hit Postgres `max_connections` limits, and a suspended Neon free-tier compute takes ~500 ms–1.5 s to wake.
3. **How CloudWise handles it:**
   - Reuses a singleton `pg.Pool` (`max: 5`) on `globalThis` per warm Node.js container to avoid connection leaks across requests.
   - Uses Neon's **pooled connection string** (PgBouncer transaction pooling) so thousands of short serverless queries multiplex over a small number of backend Postgres connections.
   - Keeps `/`, `/how-we-decide`, `/health`, and `POST /api/estimate` **fully decoupled from Postgres**, so even if the database hits transient limits or is unconfigured, cost estimation, elasticity simulation, and PDF reporting stay 100% available.
   - Idempotent `initDb()` caches a single `CREATE TABLE IF NOT EXISTS` promise per instance so schema checks do not stampede on every request.

---

## 6. Setup and API

### Local Setup

```bash
npm install
cp .env.example .env.local
# Add your Neon / PostgreSQL connection string to .env.local (DATABASE_URL=...)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The estimator, charts, and `/health` work immediately even before setting `DATABASE_URL`; saving/loading scenarios activates once `DATABASE_URL` is configured.

### Environment Variables (`.env.example`)

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | For saving/loading scenarios | PostgreSQL connection string (Neon pooled URL recommended for serverless) |

*(No secrets or API keys are hardcoded anywhere in this repository.)*

### API Reference

#### `GET /health`
Returns verification metadata and the short commit SHA.

```json
{
  "roll_no": "2500320100431",
  "problem": 2,
  "commit": "a1b2c3d"
}
```

#### `POST /api/estimate`
Validates workload JSON strictly and returns full cost, recommendation, elasticity, mixed-plan, and 48-month break-even analysis.

**Sample Request:**
```json
{
  "name": "College ERP",
  "users": 1200,
  "storageGb": 500,
  "dataOutGb": 200,
  "osControl": false,
  "dataOnCampus": true,
  "sharedCampusCommunity": false,
  "trafficCurve": [18, 12, 10, 10, 14, 24, 52, 110, 220, 310, 340, 290, 180, 260, 325, 295, 210, 130, 85, 68, 55, 42, 30, 22]
}
```

**Sample Response (`200 OK`, abbreviated):**
```json
{
  "parametersUsed": { "targetUtilisation": 0.7, "minInstances": 1, "scaleUpDelayHours": 1, "daysInMonth": 30, "hoursInMonth": 720 },
  "recommendation": {
    "serviceModel": "PaaS",
    "deploymentModel": "Hybrid",
    "matchedRuleIds": ["SVC-03", "DEP-01"],
    "reasons": ["..."]
  },
  "cheapestOption": { "id": "iaasSmall_ondemand", "shortLabel": "VM Small (OD)", "total": 8840 },
  "mixedPlan": { "vmKey": "iaasSmall", "reservedCount": 1, "monthlyTotal": 7688 },
  "breakEven": { "breakEvenMonth": null, "explanation": "Does not break even within 48 months" }
}
```
Returns `400 Bad Request` with `{ "error": "...", "details": [...] }` for negative values, non-finite numbers, missing fields, or curves where `trafficCurve.length !== 24`.

#### `GET /api/scenarios`
Lists saved scenarios from PostgreSQL (newest first) with summary KPIs.

```json
{
  "scenarios": [
    {
      "id": "9f3c2a1b",
      "name": "College ERP",
      "created_at": "2026-12-30T10:15:00.000Z",
      "shareUrl": "/scenario/9f3c2a1b",
      "summary": { "serviceModel": "PaaS", "deploymentModel": "Hybrid", "cheapestTotal": 8840, "breachCount": 5 }
    }
  ]
}
```

#### `POST /api/scenarios`
Validates the workload, **recomputes all pricing server-side** via `calculator.js` (never trusting client totals), persists to PostgreSQL, and returns `201 Created`:

```json
{
  "id": "9f3c2a1b",
  "shareUrl": "/scenario/9f3c2a1b",
  "scenario": { "id": "9f3c2a1b", "name": "College ERP", "workload_json": {}, "result_json": {} }
}
```

#### `GET /api/scenarios/[id]` & `DELETE /api/scenarios/[id]`
Fetches or deletes a saved scenario by ID (`404 Not Found` if missing, `503 Service Unavailable` if `DATABASE_URL` is not configured).

---

## 7. Important Links

*(Fill in these placeholders after deploying to Vercel and uploading your demo video)*

- **Live Demo URL:** `https://<your-cloudwise-app>.vercel.app` *(to be filled after deployment)*
- **Health Check URL:** `https://<your-cloudwise-app>.vercel.app/health` *(to be filled after deployment)*
- **GitHub Repository URL:** `https://github.com/<your-username>/<your-repo>` *(to be filled after push)*
- **Demo Video URL (2–3 min, unlisted YouTube / Drive):** `https://<your-video-link>` *(to be filled after recording)*

---

## 8. Declaration

I declare that this project (**CloudWise**) is my individual and original submission for Cloud Hackathon 2026 at ABES Engineering College, Ghaziabad.

**AI Tools Declaration:** I used **Google Antigravity** (powered by Gemini) as a coding assistant to accelerate scaffolding, UI component development, calculation engine structuring, and documentation drafting. All system assumptions, formulas, rule logic, environment configuration, and final verification were reviewed and validated by me (**Dev Verma**, Roll No `2500320100431`).
