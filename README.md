::: {align="center"} <img src="public/assets/aistudio/DeltaShield_Flood_Intelligence_Dashboard_457850d5.png" alt="DeltaShield flood intelligence dashboard" width="100%" />{=html}
DELTASHIELD
Intelligence for a Safer, More Resilient Bangladesh
An integrated flood-intelligence and disaster-response platform
Bringing together geospatial insight, forecasting workflows, community reporting, agricultural support, emergency coordination, and relief transparency.
<br/>{=html}
� � � � �
<br/>{=html}
Preparedness · Intelligence · Coordination · Resilience :::
◈ Project at a Glance
DeltaShield is a Bangladesh-focused flood intelligence and disaster-response application. Its interface brings multiple operational workflows into one platform: viewing flood-related information, exploring district-level intelligence, submitting community reports, coordinating emergency requests, supporting farmers, and tracking relief activities.
The repository contains a React + TypeScript frontend, a Node.js/Express application server, local persistence and domain services, plus an optional Python FastAPI geospatial service designed to connect to Google Earth Engine.
Important data-integrity principle: a screen, map, forecast, or analysis should not be interpreted as verified live intelligence simply because it is displayed in the application. The project distinguishes demo workflows from the optional live Earth Engine processing path. See Data modes & limitations.
◈ Explore the Platform
Operational area                    What it covers
Flood intelligence                  Flood dashboards, district information, statistics, events, and analysis workflows
Early warning                       Alert and preparedness workflows
AI intelligence                     AI-assisted query and intelligence interfaces
Geospatial insight                  Bangladesh map views, satellite observation workflows, and geospatial services
Community reporting                 Public flood reports, report feeds, and verification workflows
Emergency coordination              Emergency assistance requests and operational handling
Farmer support                      Farmer-facing portal, farm records, and claims workflows
Relief operations                   Relief campaigns, applications, distributions, and transparency views
Donations                           Campaigns, contributions, and receipt-related workflows
Volunteer network                   Volunteer registration and administration
Administration                      User/role administration, audit logs, and system management
Reporting                           Report generation and operational summaries
◈ Visual Preview
::: {align="center"} <img src="public/assets/aistudio/DeltaShield_Flood_Intelligence_Dashboard_457850d5.png" alt="DeltaShield dashboard preview" width="100%" />{=html}
<sub>{=html}Dashboard artwork included in the repository. Actual application screens and live data depend on the running configuration.</sub>{=html} :::
◈ System Architecture
flowchart TB
    U["People & Operational Teams"] --> WEB["React 19 + TypeScript UI"]
    WEB --> API["Node.js + Express API<br/>server.ts"]
    API --> AUTH["Authentication & Role Checks"]
    API --> DOMAIN["Flood · Climate · Geo · AI<br/>Relief · Claims · Community · Emergency"]
    DOMAIN --> STORE["Local Application Store"]
    API -. optional cloud persistence .-> DB["Supabase / PostgreSQL + PostGIS"]
    API -. optional live geospatial processing .-> PY["Python FastAPI Service"]
    PY --> GEE["Google Earth Engine"]
    API -. optional AI .-> GEM["Google Gemini API"]
    WEB --> MAP["Leaflet / Turf Geospatial UI"]
Application layers
Presentation: React pages and reusable components, routed through the application shell.
Application API: Express endpoints for authentication, flood workflows, reports, relief, volunteers, alerts, and AI services.
Domain services: dedicated TypeScript modules for climate data, prediction logic, geospatial intelligence, impact analysis, rescue optimization, and telemetry.
Persistence: local application state is available by default; Supabase configuration is optional.
Geospatial microservice: the Python FastAPI reference service provides an optional Sentinel-1 / Earth Engine analysis path.
External intelligence: Gemini and external data feeds are optional integrations and depend on valid configuration and service availability.
◈ Technology Stack
Layer                    Technologies found in this repository
Frontend                 React 19, TypeScript, Vite Styling & interaction    Tailwind CSS 4, Motion Routing & icons          React Router 7, Lucide React Maps & geospatial        Leaflet, Turf.js Charts & reporting       Recharts, jsPDF Main server              Node.js, Express, tsx AI integration           Google GenAI SDK Python service           FastAPI, Pydantic, Earth Engine Python API Optional data platform   Supabase, PostgreSQL, PostGIS Testing                  Node test runner through tsx
◈ Repository Structure
DELTA-SHEILD--main/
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
├── server.ts                       # Express application entry point and API
├── server/
│   ├── climateDataService.ts
│   ├── climateLabEngine.ts
│   ├── communityReports.ts
│   ├── geminiService.ts
│   ├── geoIntelligence.ts
│   ├── impactNetEngine.ts
│   ├── liveTelemetry.ts
│   ├── predictAiEngine.ts
│   ├── predictionMath.ts
│   ├── rescueOptimizerEngine.ts
│   ├── satelliteBackend.ts
│   ├── store.ts
│   └── *test.ts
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
◈ Core API Surface
The Express server defines API groups for the following workflows. This is a high-level index, not a complete API contract; inspect server.ts for request schemas, authorization requirements, and response formats.
API area                            Representative routes
System & telemetry                  GET /api/system/status, GET /api/live/telemetry
Climate & prediction                GET /api/climate/health, GET /api/predict-ai/forecast/:districtId
Geospatial intelligence             GET /api/geo-intelligence/:districtId, GET /api/impactnet/:districtId
Simulation                          POST /api/rescue-optimizer/simulate, POST /api/climatelab/simulate
Authentication                      POST /api/auth/login, POST /api/auth/register, GET /api/auth/me
Flood workflows                     /api/flood/districts, /api/flood/events, /api/flood/analyze
Satellite observations              GET /api/satellite/observations
Community reports                   /api/community-reports
Emergency requests                  /api/emergency/requests
Farms & claims                      /api/farms, /api/claims
Relief operations                   /api/relief/campaigns, /api/relief/apply, /api/relief/distributions
Donations                           /api/donations/campaigns, /api/donations/contribute
Volunteers & alerts                 /api/volunteers, /api/alerts
Reports & audit                     /api/reports, /api/audit-logs
AI                                  POST /api/ai/query, POST /api/ai/assistant, POST /api/ai/crop-vision
The optional Python service exposes GET /api/health and POST /api/flood/analyze. It runs separately from the Node application.
◈ Getting Started
Prerequisites
Node.js compatible with the installed Vite / TypeScript toolchain
npm or Bun
Git
Python 3.10+ only if you intend to run the optional FastAPI service
1. Clone the repository
git clone <YOUR_REPOSITORY_URL>
cd DELTA-SHEILD--main
Replace <YOUR_REPOSITORY_URL> with your repository URL.
2. Install JavaScript dependencies
Using npm:
npm install
Or using Bun:
bun install
3. Configure environment variables
cp .env.example .env
Open .env and add only the credentials for integrations you intend to use. The application includes a local-store path and can run without configuring every optional provider.
Never commit .env, private keys, service-role keys, or API secrets. Keep .env.example limited to placeholder values.
4. Start the application
npm run dev
The dev script starts server.ts through tsx. Check the terminal for the local URL and open it in your browser.
5. Create a production frontend build
npm run build
Preview the generated build with:
npm run preview
Available scripts
Command                      Purpose
npm run dev                Start the Node/Express application through tsx npm start                  Start the same application entry point npm run build              Build the frontend with Vite npm run preview            Preview the Vite production build npm run lint               Run TypeScript checking (tsc --noEmit) npm test                   Run server test files npm run test:predictions   Run prediction reliability tests npm run test:community     Run community-report tests
◈ Optional Python Geospatial Service
The Python service is separate and is not required for the default Node application workflow.
Create and activate a virtual environment:
python -m venv .venv

# macOS / Linux
source .venv/bin/activate

# Windows PowerShell
# .venv\Scripts\Activate.ps1
Install the packages documented by the backend:
pip install fastapi uvicorn earthengine-api pydantic google-genai supabase
Configure the Python service environment with the required credentials:
GEE_SERVICE_ACCOUNT_EMAIL=
GEE_PRIVATE_KEY_JSON=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
Start the service from the repository root:
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
Check its health:
GET http://127.0.0.1:8000/api/health
For the Node service to call this optional backend, configure:
FASTAPI_BACKEND_URL=http://127.0.0.1:8000
Restart the Node application after changing environment variables. For the complete live-analysis requirements and request fields, read backend/README.md.
◈ Data Modes & Limitations
DeltaShield contains both demo-oriented application workflows and an optional live geospatial processing path. These must be treated distinctly.
Capability                          Repository-grounded status
Node application                    Includes local application-store behavior
External AI                         Optional; requires a valid Gemini configuration and service availability
Supabase                            Optional cloud persistence integration
Python Earth Engine service         Optional reference backend
Earth Engine processing             Requires valid service-account credentials and successful initialization
Map layers and exposure estimates   Backend documentation identifies existing map/exposure estimates as DEMO
Live flood analysis                 Requires an authorized admin/verifier workflow, explicit LIVE request, sourced geometry, and a validated backend result
Detection accuracy                  Requires independent reference-mask validation
Do not present demo outputs as official warnings, verified satellite detections, or authoritative exposure measurements. The backend documentation explicitly notes that the current Python response is an area estimate, not a flood-polygon layer. Confidence and permanent-water area remain unknown unless supplied and calibrated by the backend.
A failed live processing request should remain failed; it should not silently become a demo result.
◈ Security & Responsible Deployment
Before exposing this project to real users:
Set a strong, unique SESSION_SECRET.
Store secrets in the deployment platform's secret manager.
Never expose SUPABASE_SERVICE_ROLE_KEY or private Earth Engine credentials to browser code.
Review CORS origins; do not use permissive origins in a production deployment.
Review authentication, role checks, session handling, and authorization for every write endpoint.
Configure HTTPS and secure cookie settings for the deployment environment.
Apply rate limits and request-size limits to public endpoints.
Validate and sanitize user-submitted text, files, and GeoJSON.
Back up persistent data and test restoration procedures.
Establish monitoring, audit retention, incident response, and data-retention policies.
Independently validate geospatial outputs before using them in operational decisions.
This README describes the repository configuration and is not a security certification or production-readiness guarantee.
◈ Testing & Quality Checks
Run the available checks:
npm run lint
npm test
npm run build
The repository includes focused test files for community reports and prediction reliability. Passing these checks does not by itself validate the accuracy of external feeds, AI-generated content, satellite classifications, or disaster-response decisions.
◈ Contribution Workflow
Create a focused branch from the main development branch.
Keep changes scoped to a specific page, service, or workflow.
Preserve the separation between demo data and validated live data.
Add or update tests for domain logic and API behavior.
Run linting, tests, and the production build.
Document new environment variables and integration requirements.
Submit a pull request with screenshots for visual changes and clear test notes.
Suggested branch naming:
feature/<short-description>
fix/<short-description>
docs/<short-description>
◈ Roadmap
Potential next engineering milestones --- not claims that these features are already complete:
[ ]
Publish a versioned API specification (OpenAPI) for the Node service.
[ ]
Add end-to-end tests for critical user journeys.
[ ]
Add observability: structured logs, metrics, traces, and alerting.
[ ]
Add reproducible data provenance for every forecast and geospatial output.
[ ]
Validate flood classifications against independent reference datasets.
[ ]
Add explicit freshness and confidence indicators to every live-data panel.
[ ]
Add deployment profiles for local, staging, and production environments.
[ ]
Add database migration and backup/restore automation.
[ ]
Add accessibility checks and responsive visual regression tests.
[ ]
Publish operational runbooks for warning, verification, and relief workflows.
◈ Project Values
Clarity over false certainty. Distinguish measured data, model output, user reports, and demonstration content.
People before dashboards. Make information understandable and useful to the communities and teams who need it.
Traceability by design. Preserve source, timestamp, processing mode, and verification status wherever possible.
Resilience through coordination. Connect intelligence with preparedness, response, agriculture, and relief workflows.
::: {align="center"}
DELTASHIELD
আগাম সতর্কতা, নিরাপদ বাংলাদেশ।
Early warning. Better coordination. A safer Bangladesh.
<br/>{=html}
<sub>{=html}Built for exploration, engineering, and responsible disaster-resilience innovation.</sub>{=html} :::
