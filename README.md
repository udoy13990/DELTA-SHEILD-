<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0F2027,50:2C5364,100:00B4D8&height=200&section=header&text=DELTASHIELD&fontSize=60&fontColor=ffffff" width="100%" alt="DeltaShield header" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=22&pause=1000&color=00B4D8&center=true&vCenter=true&width=600&lines=Flood+Intelligence+Platform;Community+Reporting;Emergency+Coordination;Relief+Transparency" alt="Platform highlights" />

<img src="public/assets/aistudio/DeltaShield_Flood_Intelligence_Dashboard_457850d5.png" alt="DeltaShield flood intelligence dashboard" width="100%" />

### Intelligence for a Safer, More Resilient Bangladesh

**An integrated flood-intelligence and disaster-response platform**

Geospatial insight · Forecasting workflows · Community reporting<br/>
Agricultural support · Emergency coordination · Relief transparency

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Optional-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Optional-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)

**Preparedness · Intelligence · Coordination · Resilience**

[Overview](#project-at-a-glance) •
[Features](#explore-the-platform) •
[Architecture](#system-architecture) •
[Getting Started](#getting-started) •
[Limitations](#data-modes--limitations) •
[Security](#security--responsible-deployment)

</div>

---

## Project at a Glance

DeltaShield is a Bangladesh-focused **flood intelligence and disaster-response application**. It brings several operational workflows into one platform:

- 🌊 View flood-related information
- 🗺️ Explore district-level intelligence
- 📣 Submit community reports
- 🚑 Coordinate emergency requests
- 🌾 Support farmers
- 📦 Track relief activities

The repository contains a **React + TypeScript** frontend, a **Node.js/Express** application server, local persistence and domain services, and an optional **Python FastAPI** geospatial service designed to connect to **Google Earth Engine**.

> [!IMPORTANT]
> A screen, map, forecast, or analysis is **not** verified live intelligence just because the application displays it. The project separates demo workflows from the optional live Earth Engine path. See [Data Modes & Limitations](#data-modes--limitations).

---

## Platform Map

```mermaid
mindmap
  root((DeltaShield))
    Intelligence
      Flood dashboards
      Satellite views
      AI assistant
    Response
      Early warning
      Emergency requests
      Volunteers
    Support
      Farmer claims
      Relief campaigns
      Donations
    Community
      Public reports
      Verification
```

---

## Explore the Platform

| Operational Area | What It Covers |
|---|---|
| 🌊 **Flood Intelligence** | Dashboards, district information, statistics, events, and analysis |
| ⚠️ **Early Warning** | Alert and preparedness workflows |
| 🤖 **AI Intelligence** | AI-assisted query and intelligence interfaces |
| 🛰️ **Geospatial Insight** | Bangladesh map views, satellite observation, and geospatial services |
| 📣 **Community Reporting** | Public flood reports, report feeds, and verification |
| 🚑 **Emergency Coordination** | Assistance requests and operational handling |
| 🌾 **Farmer Support** | Farmer portal, farm records, and claims |
| 📦 **Relief Operations** | Campaigns, applications, distributions, and transparency views |
| 💝 **Donations** | Campaigns, contributions, and receipts |
| 🙋 **Volunteer Network** | Volunteer registration and administration |
| ⚙️ **Administration** | Users and roles, audit logs, and system management |
| 📊 **Reporting** | Report generation and operational summaries |

---

## System Architecture

```mermaid
flowchart TB
    U([👥 People & Operational Teams]):::user --> WEB["React 19 + TypeScript UI"]:::ui
    WEB --> API["Node.js + Express API<br/>server.ts"]:::api
    API --> AUTH["Authentication & Role Checks"]:::api
    API --> DOMAIN["Flood · Climate · Geo · AI<br/>Relief · Claims · Community · Emergency"]:::api
    DOMAIN --> STORE[("Local Application Store")]:::data
    API -. optional cloud persistence .-> DB[("Supabase / PostgreSQL + PostGIS")]:::data
    API -. optional live geospatial processing .-> PY["Python FastAPI Service"]:::ext
    PY --> GEE["Google Earth Engine"]:::ext
    API -. optional AI .-> GEM["Google Gemini API"]:::ext
    WEB --> MAP["Leaflet / Turf Geospatial UI"]:::ui

    classDef user fill:#023E8A,stroke:#03045E,color:#fff
    classDef ui fill:#0096C7,stroke:#0077B6,color:#fff
    classDef api fill:#2D6A4F,stroke:#1B4332,color:#fff
    classDef data fill:#FFB703,stroke:#FB8500,color:#000
    classDef ext fill:#6C757D,stroke:#343A40,color:#fff
```

### Application Layers

| Layer | Responsibility |
|---|---|
| **Presentation** | React pages and reusable components, routed through the app shell |
| **Application API** | Express endpoints for auth, flood, reports, relief, volunteers, alerts, and AI |
| **Domain Services** | TypeScript modules for climate data, prediction, geospatial intelligence, impact analysis, rescue optimization, and telemetry |
| **Persistence** | Local application state by default; Supabase is optional |
| **Geospatial Microservice** | Optional Python FastAPI path for Sentinel-1 / Earth Engine analysis |
| **External Intelligence** | Optional Gemini and data feeds; need valid configuration and service availability |

### From Report to Response

```mermaid
flowchart LR
    A([📣 Citizen report]):::input --> B{🔎 Verifier review}:::check
    B -->|Verified| C([🗺️ Better situation view]):::good
    B -->|Not verified| D([⏳ Not treated as fact]):::bad
    C --> E([🚑 Coordinated response]):::good

    classDef input fill:#0077B6,stroke:#023E8A,color:#fff
    classDef check fill:#FFB703,stroke:#FB8500,color:#000
    classDef good fill:#2D6A4F,stroke:#1B4332,color:#fff
    classDef bad fill:#6C757D,stroke:#343A40,color:#fff
```

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite |
| **Styling & Interaction** | Tailwind CSS 4, Motion |
| **Routing & Icons** | React Router 7, Lucide React |
| **Maps & Geospatial** | Leaflet, Turf.js |
| **Charts & Reporting** | Recharts, jsPDF |
| **Main Server** | Node.js, Express, tsx |
| **AI Integration** | Google GenAI SDK |
| **Python Service** | FastAPI, Pydantic, Earth Engine Python API |
| **Optional Data Platform** | Supabase, PostgreSQL, PostGIS |
| **Testing** | Node test runner through tsx |

---

## Repository Structure

<details>
<summary><b>Click to expand the folder tree</b></summary>

```text
DELTA-SHEILD-/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI reference service
│   │   └── services/
│   │       └── earth_engine.py     # Earth Engine flood analysis
│   ├── supabase/
│   │   └── schema.sql              # Database schema
│   └── README.md                   # Python backend setup and live-mode notes
│
├── public/
│   └── assets/                     # Public visual assets
│
├── server.ts                       # Express entry point and API
├── server/
│   ├── climateDataService.ts
│   ├── climateLabEngine.ts
│   ├── communityReports.ts
│   ├── geminiService.ts
│   ├── geoIntelligence.ts
│   ├── impactNetEngine.ts
│   ├── liveTelemetry.ts
│   ├── modelMetadata.ts
│   ├── telemetryMath.ts
│   ├── predictAiEngine.ts
│   ├── predictionMath.ts
│   ├── rescueOptimizerEngine.ts
│   ├── satelliteBackend.ts
│   ├── store.ts
│   └── *.test.ts
│
└── src/
    ├── components/                 # Shared interface components
    ├── context/                    # Authentication, language, system state
    ├── data/                       # Bangladesh geography and domain datasets
    ├── i18n/                       # Translation resources
    ├── lib/                        # Frontend API utilities
    ├── pages/                      # Application pages
    ├── App.tsx
    └── main.tsx
```

</details>

---

## Core API Surface

This is a high-level index, not a full API contract. See `server.ts` for request schemas, authorization rules, and response formats.

| API Area | Representative Routes |
|---|---|
| **System & Telemetry** | `GET /api/system/status`<br/>`GET /api/live/telemetry` |
| **Climate & Prediction** | `GET /api/climate/health`<br/>`GET /api/predict-ai/forecast/:districtId` |
| **Geospatial Intelligence** | `GET /api/geo-intelligence/:districtId`<br/>`GET /api/impactnet/:districtId` |
| **Simulation** | `POST /api/rescue-optimizer/simulate`<br/>`POST /api/climatelab/simulate` |
| **Authentication** | `POST /api/auth/login`<br/>`POST /api/auth/register`<br/>`GET /api/auth/me` |
| **Flood Workflows** | `/api/flood/districts`<br/>`/api/flood/events`<br/>`/api/flood/analyze` |
| **Satellite** | `GET /api/satellite/observations` |
| **Community Reports** | `/api/community-reports` |
| **Emergency** | `/api/emergency/requests` |
| **Farms & Claims** | `/api/farms`<br/>`/api/claims` |
| **Relief** | `/api/relief/campaigns`<br/>`/api/relief/apply`<br/>`/api/relief/distributions` |
| **Donations** | `/api/donations/campaigns`<br/>`/api/donations/contribute` |
| **Volunteers & Alerts** | `/api/volunteers`<br/>`/api/alerts` |
| **Reports & Audit** | `/api/reports`<br/>`/api/audit-logs` |
| **AI** | `POST /api/ai/query`<br/>`POST /api/ai/assistant`<br/>`POST /api/ai/crop-vision` |

The optional Python service runs separately and exposes `GET /api/health` and `POST /api/flood/analyze`.

---

## Getting Started

### Prerequisites

- Node.js (compatible with the installed Vite / TypeScript toolchain)
- npm or Bun
- Git
- Python 3.10+ *(only for the optional FastAPI service)*

### 1. Clone the Repository

```bash
git clone https://github.com/udoy13990/DELTA-SHEILD-.git
cd DELTA-SHEILD-
```

### 2. Install Dependencies

```bash
npm install
# or
bun install
```

### 3. Configure Environment Variables

```bash
cp .env.example .env
```

Add only the credentials for the integrations you plan to use. The app has a local-store path, so it can run without every optional provider.

> [!CAUTION]
> Never commit `.env`, private keys, service-role keys, or API secrets. Keep only placeholder values in `.env.example`.

### 4. Start the Application

```bash
npm run dev
```

This starts `server.ts` through `tsx`. Then open http://localhost:3000 (set `PORT` to change it).

### 5. Build for Production

```bash
npm run build
npm run preview
```

### Available Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Node/Express app through tsx |
| `npm start` | Start the same application entry point |
| `npm run build` | Build the frontend with Vite |
| `npm run preview` | Preview the production build |
| `npm run lint` | TypeScript check (`tsc --noEmit`) |
| `npm test` | Run server tests |
| `npm run test:predictions` | Run prediction reliability tests |
| `npm run test:community` | Run community-report tests |

---

## Optional Python Geospatial Service

<details>
<summary><b>Click to expand setup steps</b></summary>

<br/>

This service is **not** required for the default Node application.

**1. Create a virtual environment**

```bash
python -m venv .venv

# macOS / Linux
source .venv/bin/activate

# Windows PowerShell
# .venv\Scripts\Activate.ps1
```

**2. Install packages**

```bash
pip install fastapi uvicorn earthengine-api pydantic google-genai supabase
```

**3. Set the service credentials**

```env
GEE_SERVICE_ACCOUNT_EMAIL=
GEE_PRIVATE_KEY_JSON=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
```

**4. Start the service from the repository root**

```bash
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```

**5. Check its health**

```text
GET http://127.0.0.1:8000/api/health
```

**6. Connect the Node app, then restart it**

```env
FASTAPI_BACKEND_URL=http://127.0.0.1:8000
```

For full live-analysis requirements and request fields, read [`backend/README.md`](backend/README.md).

</details>

---

## Data Modes & Limitations

DeltaShield has **demo workflows** and an **optional live geospatial path**. Treat them differently.

| Capability | Status |
|---|---|
| Node application | Includes local application-store behavior |
| External AI | Optional; needs valid Gemini configuration |
| Supabase | Optional cloud persistence |
| Python Earth Engine service | Optional reference backend |
| Earth Engine processing | Needs valid service-account credentials and successful initialization |
| Map layers and exposure estimates | Existing estimates are marked **DEMO** in backend docs |
| Live flood analysis | Needs an authorized admin/verifier, an explicit LIVE request, sourced geometry, and a validated backend result |
| Detection accuracy | Needs independent reference-mask validation |

> [!WARNING]
> Do not present demo outputs as official warnings, verified satellite detections, or authoritative exposure measurements.

- The current Python response is an **area estimate**, not a flood-polygon layer.
- Confidence and permanent-water area stay **unknown** unless the backend supplies and calibrates them.
- A failed live request must stay failed. It must not silently become a demo result.

---

## Security & Responsible Deployment

Before exposing this project to real users:

- [ ] Set a strong, unique `SESSION_SECRET`
- [ ] Store secrets in your platform's secret manager
- [ ] Never expose `SUPABASE_SERVICE_ROLE_KEY` or Earth Engine credentials to the browser
- [ ] Restrict CORS origins
- [ ] Review authentication, roles, sessions, and authorization on every write endpoint
- [ ] Enable HTTPS and secure cookies
- [ ] Apply rate limits and request-size limits
- [ ] Validate and sanitize user text, files, and GeoJSON
- [ ] Back up data and test restoration
- [ ] Set up monitoring, audit retention, incident response, and data-retention policies
- [ ] Independently validate geospatial outputs before operational use

> [!NOTE]
> This README is not a security certification or a production-readiness guarantee.

---

## Testing & Quality Checks

```bash
npm run lint
npm test
npm run build
```

Passing these checks does not prove the accuracy of external feeds, AI content, satellite classifications, or disaster-response decisions.

---

## Contributing

1. Create a focused branch from the main development branch
2. Keep changes limited to one page, service, or workflow
3. Keep demo data and validated live data separate
4. Add or update tests for domain logic and API behavior
5. Run linting, tests, and the production build
6. Document new environment variables and integrations
7. Open a pull request with test notes and screenshots for visual changes

**Branch naming:** `feature/<name>` · `fix/<name>` · `docs/<name>`

---

## Roadmap

These are future milestones, not completed features.

- [ ] Publish a versioned OpenAPI specification
- [ ] Add end-to-end tests for critical user journeys
- [ ] Add structured logs, metrics, traces, and alerting
- [ ] Add data provenance for every forecast and geospatial output
- [ ] Validate flood classifications against independent datasets
- [ ] Show freshness and confidence on every live-data panel
- [ ] Add local, staging, and production deployment profiles
- [ ] Automate database migration and backup/restore
- [ ] Add accessibility and responsive visual tests
- [ ] Publish runbooks for warning, verification, and relief workflows

---

## Project Values

| Value | Meaning |
|---|---|
| 🔍 **Clarity over false certainty** | Separate measured data, model output, user reports, and demo content |
| 🤝 **People before dashboards** | Make information useful to the communities and teams who need it |
| 🧾 **Traceability by design** | Keep source, timestamp, processing mode, and verification status |
| 🔗 **Resilience through coordination** | Connect intelligence with preparedness, response, agriculture, and relief |

---

<div align="center">

### আগাম সতর্কতা, নিরাপদ বাংলাদেশ।

**Early warning. Better coordination. A safer Bangladesh.**

<sub>Built for exploration, engineering, and responsible disaster-resilience innovation.</sub>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0F2027,50:2C5364,100:00B4D8&height=120&section=footer" width="100%" alt="Footer wave" />

</div>