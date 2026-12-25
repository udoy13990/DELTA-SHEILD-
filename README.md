<div align="center">

<img src="public/assets/aistudio/ds-hero.svg" alt="DeltaShield: flood intelligence platform for Bangladesh" width="100%" />

<br/>

![React](https://img.shields.io/badge/React_19-0a101c?style=flat-square&logo=react&logoColor=2dd4bf)
![TypeScript](https://img.shields.io/badge/TypeScript-0a101c?style=flat-square&logo=typescript&logoColor=2dd4bf)
![Node.js](https://img.shields.io/badge/Node.js-0a101c?style=flat-square&logo=nodedotjs&logoColor=2dd4bf)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-0a101c?style=flat-square&logo=tailwindcss&logoColor=2dd4bf)

[Overview](#overview) · [Modules](#modules) · [Architecture](#architecture) · [Coverage](#coverage) · [Getting Started](#getting-started)

</div>

## Overview

**DeltaShield** is a flood-intelligence and disaster-response platform for Bangladesh. It brings flood information, community reports, emergency requests, farmer support and relief tracking into one workspace.

## Modules

<img src="public/assets/aistudio/ds-modules.svg" alt="Flood intelligence, early warning, community reports, emergency response, farmer support, relief and donations, volunteers, AI assistant" width="100%" />

## Architecture

<img src="public/assets/aistudio/ds-architecture.svg" alt="Interface, application API, domain engines and data layers, with optional Gemini and Earth Engine services" width="100%" />

| Area | Technology |
|:--|:--|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4 |
| Maps and charts | Leaflet, Turf.js, Recharts |
| Backend | Node.js, Express |
| Optional services | FastAPI, Earth Engine, Supabase, Gemini |

## Coverage

<img src="public/assets/aistudio/ds-coverage.svg" alt="64 district locations across 8 divisions of Bangladesh" width="100%" />

<sub>District locations from the project data. Outline: Natural Earth.</sub>

## Data Integrity

| | Demo | Live |
|:--|:--|:--|
| **Purpose** | Exploring the platform | Reviewed analysis |
| **Requires** | Nothing extra | Authorized reviewer, explicit LIVE request, sourced geometry, validated backend result |
| **Official warning** | No | No, needs independent validation |

> [!WARNING]
> Do not treat demo maps, forecasts or estimates as official flood warnings.

## Getting Started

You need **Node.js**, **npm** and **Git**.

```bash
git clone https://github.com/udoy13990/DELTA-SHEILD-.git
cd DELTA-SHEILD-
npm install
cp .env.example .env
npm run dev
```

Then open `http://localhost:3000`.

| Command | Purpose |
|:--|:--|
| `npm run build` | Build the frontend |
| `npm run lint` | Check TypeScript |
| `npm test` | Run server tests |

The optional Python geospatial service is explained in the [backend guide](backend/README.md).

## Security

- Keep `.env` and service keys private
- Set a strong `SESSION_SECRET`
- Review roles, CORS, rate limits and input validation before deployment

## Roadmap

- [ ] API documentation
- [ ] End-to-end tests
- [ ] Monitoring and data provenance
- [ ] Independent accuracy validation

<div align="center">

---

**আগাম সতর্কতা, নিরাপদ বাংলাদেশ।**

<sub>Early warning. Better coordination. A safer Bangladesh.</sub>

</div>
