CloudWise

1. Project Overview

- Project: CloudWise
- Name: Manish Verma
- Roll Number: 2500320100688
- Problem Statement: ABES Engineering College — Cloud Hackathon 2026, Problem 2
- Summary: Cloud service-model, deployment, elasticity, and monthly cost advisor with shareable scenario comparisons.

*(12 words)*

---

2. System Parameters

Every sizing constant, pricing rate, and modelling assumption lives in a single config file: [`src/config/params.ts`](src/config/params.ts). No magic numbers are hardcoded anywhere else in the codebase.

| Parameter | Value |
| --- | --- |
| `TARGET_UTILISATION` | `0.70` (70% headroom target) |
| `MIN_INSTANCES` | `1` |
| `SCALE_UP_DELAY_HOURS` | `1` hour |
| `DAYS_PER_MONTH` / `HOURS_PER_MONTH` | `30` days / `720` hours |
| `SPIKY_PEAK_TO_AVG_THRESHOLD` | `3` (spiky when `peak / avg > 3`) |
| `BREAK_EVEN_MONTHS` | `60` months |
| IaaS VM Small | ₹4/hr, 100 req/s |
| IaaS VM Medium | ₹8/hr, 200 req/s |
| IaaS VM Large | ₹16/hr, 400 req/s |
| Reserved IaaS | 40% discount (`× 0.6`), billed for all 720 hours, same capacities |
| PaaS Instance | ₹6/hr, 150 req/s |
| SaaS Subscription | ₹150/user/month, unlimited capacity |
| On-Premise Server | ₹2,40,000 upfront over 36 months (₹6,666.67/mo) + ₹3,000/mo upkeep, 400 req/s |
| Storage | ₹2 per GB-month |
| Data Transfer Out | ₹5 per GB |

### Assumptions (also rendered on `/how-we-decide`)
- SaaS storage and outbound data transfer are bundled in the subscription (shown as `₹0`).
- Storage and outbound data transfer apply identically to On-demand IaaS, Reserved IaaS, PaaS, and On-premise options.
- Initial hour (hour `0`) assumes instances are already running for hour `0` demand; from hour `1` onward, `active[h] = max(MIN_INSTANCES, needed[h - 1])`.
- On-premise capacity is equivalent to VM Large (400 req/s per server), amortised over 36 months.

---

3. Technical Architecture

| Layer | Technology | Where It Runs | Service Model | Why Chosen |
| --- | --- | --- | --- | --- |
| **Frontend** | Next.js App Router, React, TypeScript, Tailwind CSS, Recharts | Vercel Edge / CDN + Browser | **SaaS** (delivered to end users) | Zero-ops deployment, responsive UI, interactive step and break-even charts. |
| **Backend API** | Next.js Serverless Route Handlers (`/api/*`, `/health`) | Vercel Serverless Functions | **PaaS** | Auto-scaling on demand, stateless pure-compute pricing engine, zero server patching. |
| **Database** | Neon Postgres (`@neondatabase/serverless` HTTP driver) | Neon Serverless Cloud | **Managed Database Service (DBaaS)** | Scales to zero when idle, HTTP queries avoid persistent TCP pool exhaustion in serverless functions. |

![Architecture diagram](docs/architecture.png)

```mermaid
flowchart LR
    U["User Browser"] -->|"HTTPS"| V["Vercel CDN & Next.js App Router (SaaS Delivery)"]
    V -->|"Serverless Invocation"| API["Next.js API Routes (Vercel PaaS)"]
    API -->|"Pure Functions (No I/O)"| ENG["src/lib/engine.ts + src/config/params.ts"]
    API -->|"HTTPS SQL (@neondatabase/serverless)"| N[("Neon Postgres (Managed DBaaS)")]
```

---

## 4. Proof of Zero Cost

Every service used in CloudWise runs strictly on a free tier:

- **Vercel Hobby Plan** — free tier hosting for Next.js frontend and serverless API routes.
- **Neon Free Tier** — free serverless Postgres instance for saved scenarios (`scenarios` table).
- **GitHub Free** — free source control and automatic Vercel Git deployments.
- **Open-source libraries** — Next.js, React, Tailwind CSS, Recharts, Vitest, Lucide Icons (MIT / Apache-2.0).

**No credit card was entered and no paid plan was started on any service.**

---

## 5. Scaling to 800 Users

- **What fails first:**
  1. **Neon Postgres cold starts & connection limits** when idle compute wakes up or many concurrent requests save/list scenarios at once. Mitigated by using `@neondatabase/serverless` over stateless HTTP instead of long-lived TCP connections, keeping queries minimal and indexed (`created_at DESC`).
  2. **Vercel Hobby serverless execution & bandwidth limits** (burst concurrency / function duration limits). Keeping payloads compact and pages statically rendered where possible (`/how-we-decide`) minimises invocations.
- **How serverless elasticity handles spikes:** Vercel automatically spins up additional stateless function instances on incoming traffic spikes and scales back down to zero when idle.
- **Pure-compute isolation:** `POST /api/estimate` is **100% pure compute and stateless** — it does not touch server memory, disk, or Neon Postgres, so estimation scales horizontally without database contention.

---

## 6. Setup and API

### Local Run Steps

```bash
npm install
cp .env.example .env.local
# Edit .env.local to set DATABASE_URL and ROLL_NO
npm test
npm run dev
```

Open `http://localhost:3000`.

### Environment Variables (`.env.example`)

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon Postgres connection string for saving, loading, and comparing scenarios. |
| `ROLL_NO` | Student roll number returned by `GET /health` and `GET /api/health`. |

### API Endpoints

| Method & Path | Description |
| --- | --- |
| `GET /health` | Returns `{ roll_no, problem: 2, commit }`. |
| `GET /api/health` | Same payload as `/health`. |
| `POST /api/estimate` | Validates workload JSON and returns recommendation, costs, elasticity, break-even, and mixed plan. Returns `400` on invalid input. |
| `GET /api/scenarios` | Lists saved scenarios from Neon Postgres (newest first). |
| `POST /api/scenarios` | Validates `{ name, input }`, recomputes result on the server, stores in Neon, returns `201`. |
| `GET /api/scenarios/[id]` | Fetches a single saved scenario by ID (`404` if missing). |

### App Pages

- `/` — Workload form, recommendation, cost table, elasticity simulator, break-even chart, mixed plan card, and save bar.
- `/how-we-decide` — Live recommendation rules, assumptions, and rate card rendered from code.
- `/scenarios` — Saved scenarios list with checkboxes to pick two and compare.
- `/scenario/[id]` — Shareable view of a saved scenario.
- `/scenario/[id]/report` — Print-friendly PDF report page (`window.print()` with print CSS).
- `/compare?a=ID1&b=ID2` — Side-by-side comparison of two saved scenarios.

### Example `POST /api/estimate` Request

```json
{
  "users": 100,
  "rps": [15, 10, 8, 8, 10, 15, 25, 50, 120, 260, 320, 280, 140, 110, 240, 190, 130, 80, 55, 40, 35, 30, 22, 18],
  "storageGb": 100,
  "dataOutGb": 200,
  "needsOsControl": false,
  "dataMustStayOnCampus": false,
  "sharedWithColleges": false,
  "readyMadeSoftwareEnough": false
}
```

### Example `POST /api/estimate` Response (abbreviated arrays)

```json
{
  "trafficStats": {
    "peakRps": 320,
    "minRps": 8,
    "avgRps": 92.13,
    "peakToAvgRatio": 3.47,
    "isSpiky": true
  },
  "recommendation": {
    "serviceModel": "PaaS",
    "deploymentModel": "Public",
    "reasons": [
      "Data does not need to stay on campus and traffic is spiky (peak 320 req/s ÷ avg 92.13 req/s = 3.47x > 3x), making Public cloud best for pay-per-use elasticity.",
      "Custom application without OS-level control fits PaaS: deploy directly onto managed 150 req/s instances (₹6/hr) for 100 users and 100 GB storage."
    ]
  },
  "costs": {
    "cheapestKey": "onDemandIaas",
    "chosenOnDemandVm": "small",
    "chosenReservedVm": "small",
    "onPremiseServers": 2,
    "options": [
      { "key": "onDemandIaas", "compute": 5280, "storage": 200, "transfer": 1000, "total": 6480, "isCheapest": true },
      { "key": "reservedIaas", "compute": 8640, "storage": 200, "transfer": 1000, "total": 9840, "isCheapest": false },
      { "key": "paas", "compute": 6840, "storage": 200, "transfer": 1000, "total": 8040, "isCheapest": false },
      { "key": "saas", "compute": 15000, "storage": 0, "transfer": 0, "total": 15000, "isCheapest": false },
      { "key": "onPremise", "compute": 19333.33, "storage": 200, "transfer": 1000, "total": 20533.33, "isCheapest": false }
    ]
  },
  "elasticity": {
    "fixedInstances": 5,
    "fixedInstanceHours": 120,
    "neededInstanceHours": 44,
    "wastePercent": 63.33,
    "fixedMonthlyCompute": 14400,
    "elasticMonthlyCompute": 5280,
    "moneySavedMonthly": 9120,
    "breachHours": [
      { "hour": 8, "active": 1, "needed": 2, "deficit": 1 },
      { "hour": 9, "active": 2, "needed": 4, "deficit": 2 },
      { "hour": 10, "active": 4, "needed": 5, "deficit": 1 },
      { "hour": 14, "active": 2, "needed": 4, "deficit": 2 }
    ]
  },
  "breakEven": { "breakEvenMonth": null, "onPremUpfront": 480000, "onPremMonthlyOngoing": 7200, "cheapestCloudMonthly": 6480 },
  "mixedPlan": { "vmSize": "small", "bestReservedCount": 1, "bestTotal": 5328, "savingVsOnDemand": 1152 }
}
```

### Database Schema

See [`db/001_init.sql`](db/001_init.sql). The app also runs an idempotent `CREATE TABLE IF NOT EXISTS scenarios (...)` helper (`ensureScenariosTable()` in `src/lib/db.ts`) automatically on database access.

---

## 7. Important Links

- **Live Demo:** https://cloudwise-brown.vercel.app
- **Health Endpoint:** https://cloudwise-brown.vercel.app/health
- **GitHub Repository:** https://github.com/x-manish94/cloudwise
- **Demo Video:** 
https://drive.google.com/file/d/1wftz3pCQ7dMtH-OqsOT_V5-H7pRF-GOK/view?usp=drivesdk

---

## 8. Declaration

This project was designed, verified, and submitted as my own hackathon work for **Problem 2 (ABES Engineering College Cloud Hackathon 2026)**. I reviewed, tested, and understand every module and parameter so I can explain and modify them live.

**AI tools used:** **Antigravity** was used to assist with scaffolding, implementation, unit test authoring, and documentation.