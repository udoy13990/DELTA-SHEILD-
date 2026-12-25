<div align="center">

<img src="public/assets/aistudio/hero.svg" alt="DeltaShield animated flood-monitoring scene" width="100%" />

**An integrated flood-intelligence and disaster-response platform**

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Optional-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Optional-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)

[Overview](#project-at-a-glance) •
[3D Shield](#3d-shield) •
[Map](#district-map) •
[Architecture](#system-architecture) •
[Getting Started](#getting-started) •
[Limitations](#data-modes--limitations)

<img src="public/assets/aistudio/wave.svg" alt="" width="100%" />

</div>

## Project at a Glance

DeltaShield is a Bangladesh-focused **flood intelligence and disaster-response application**. It combines flood information, district intelligence, community reports, emergency requests, farmer support and relief tracking in one platform.

It has a **React + TypeScript** frontend, a **Node.js/Express** server, and an optional **Python FastAPI** service designed to connect to **Google Earth Engine**.

> [!IMPORTANT]
> A screen, map, forecast, or analysis is **not** verified live intelligence just because the application displays it. See [Data Modes & Limitations](#data-modes--limitations).

<div align="center">
<img src="public/assets/aistudio/DeltaShield_Flood_Intelligence_Dashboard_457850d5.png" alt="DeltaShield dashboard artwork" width="100%" />
<sub>Dashboard artwork. Actual screens and data depend on the running configuration.</sub>
</div>

## 3D Shield

**Drag to rotate. Scroll to zoom.**

```stl
solid shield
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -10 5.667
vertex 0 -10 -50
vertex 22 -10 -36
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 0 5.667
vertex 22 0 -36
vertex 0 0 -50
endloop
endfacet
facet normal 0.537 0.000 -0.844
outer loop
vertex 0 0 -50
vertex 22 0 -36
vertex 22 -10 -36
endloop
endfacet
facet normal 0.537 0.000 -0.844
outer loop
vertex 0 0 -50
vertex 22 -10 -36
vertex 0 -10 -50
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -10 5.667
vertex 22 -10 -36
vertex 36 -10 -16
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 0 5.667
vertex 36 0 -16
vertex 22 0 -36
endloop
endfacet
facet normal 0.819 0.000 -0.573
outer loop
vertex 22 0 -36
vertex 36 0 -16
vertex 36 -10 -16
endloop
endfacet
facet normal 0.819 0.000 -0.573
outer loop
vertex 22 0 -36
vertex 36 -10 -16
vertex 22 -10 -36
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -10 5.667
vertex 36 -10 -16
vertex 42 -10 8
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex 0 0 5.667
vertex 42 0 8
vertex 36 0 -16
endloop
endfacet
facet normal 0.970 0.000 -0.243
outer loop
vertex 36 0 -16
vertex 42 0 8
vertex 42 -10 8
endloop
endfacet
facet normal 0.970 0.000 -0.243
outer loop
vertex 36 0 -16
vertex 42 -10 8
vertex 36 -10 -16
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -10 5.667
vertex 42 -10 8
vertex 42 -10 36
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 0 5.667
vertex 42 0 36
vertex 42 0 8
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex 42 0 8
vertex 42 0 36
vertex 42 -10 36
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex 42 0 8
vertex 42 -10 36
vertex 42 -10 8
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -10 5.667
vertex 42 -10 36
vertex 20 -10 42
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 0 5.667
vertex 20 0 42
vertex 42 0 36
endloop
endfacet
facet normal 0.263 0.000 0.965
outer loop
vertex 42 0 36
vertex 20 0 42
vertex 20 -10 42
endloop
endfacet
facet normal 0.263 0.000 0.965
outer loop
vertex 42 0 36
vertex 20 -10 42
vertex 42 -10 36
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -10 5.667
vertex 20 -10 42
vertex 0 -10 50
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 0 5.667
vertex 0 0 50
vertex 20 0 42
endloop
endfacet
facet normal 0.371 0.000 0.928
outer loop
vertex 20 0 42
vertex 0 0 50
vertex 0 -10 50
endloop
endfacet
facet normal 0.371 0.000 0.928
outer loop
vertex 20 0 42
vertex 0 -10 50
vertex 20 -10 42
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -10 5.667
vertex 0 -10 50
vertex -20 -10 42
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex 0 0 5.667
vertex -20 0 42
vertex 0 0 50
endloop
endfacet
facet normal -0.371 0.000 0.928
outer loop
vertex 0 0 50
vertex -20 0 42
vertex -20 -10 42
endloop
endfacet
facet normal -0.371 0.000 0.928
outer loop
vertex 0 0 50
vertex -20 -10 42
vertex 0 -10 50
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -10 5.667
vertex -20 -10 42
vertex -42 -10 36
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 0 5.667
vertex -42 0 36
vertex -20 0 42
endloop
endfacet
facet normal -0.263 0.000 0.965
outer loop
vertex -20 0 42
vertex -42 0 36
vertex -42 -10 36
endloop
endfacet
facet normal -0.263 0.000 0.965
outer loop
vertex -20 0 42
vertex -42 -10 36
vertex -20 -10 42
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -10 5.667
vertex -42 -10 36
vertex -42 -10 8
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 0 5.667
vertex -42 0 8
vertex -42 0 36
endloop
endfacet
facet normal -1.000 0.000 0.000
outer loop
vertex -42 0 36
vertex -42 0 8
vertex -42 -10 8
endloop
endfacet
facet normal -1.000 0.000 0.000
outer loop
vertex -42 0 36
vertex -42 -10 8
vertex -42 -10 36
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex 0 -10 5.667
vertex -42 -10 8
vertex -36 -10 -16
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 0 5.667
vertex -36 0 -16
vertex -42 0 8
endloop
endfacet
facet normal -0.970 0.000 -0.243
outer loop
vertex -42 0 8
vertex -36 0 -16
vertex -36 -10 -16
endloop
endfacet
facet normal -0.970 0.000 -0.243
outer loop
vertex -42 0 8
vertex -36 -10 -16
vertex -42 -10 8
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -10 5.667
vertex -36 -10 -16
vertex -22 -10 -36
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 0 5.667
vertex -22 0 -36
vertex -36 0 -16
endloop
endfacet
facet normal -0.819 0.000 -0.573
outer loop
vertex -36 0 -16
vertex -22 0 -36
vertex -22 -10 -36
endloop
endfacet
facet normal -0.819 0.000 -0.573
outer loop
vertex -36 0 -16
vertex -22 -10 -36
vertex -36 -10 -16
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex 0 -10 5.667
vertex -22 -10 -36
vertex 0 -10 -50
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 0 5.667
vertex 0 0 -50
vertex -22 0 -36
endloop
endfacet
facet normal -0.537 0.000 -0.844
outer loop
vertex -22 0 -36
vertex 0 0 -50
vertex 0 -10 -50
endloop
endfacet
facet normal -0.537 0.000 -0.844
outer loop
vertex -22 0 -36
vertex 0 -10 -50
vertex -22 -10 -36
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -18 9.6
vertex -7 -18 21
vertex -13 -18 11
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 -10 9.6
vertex -13 -10 11
vertex -7 -10 21
endloop
endfacet
facet normal -0.857 0.000 0.514
outer loop
vertex -7 -10 21
vertex -13 -10 11
vertex -13 -18 11
endloop
endfacet
facet normal -0.857 0.000 0.514
outer loop
vertex -7 -10 21
vertex -13 -18 11
vertex -7 -18 21
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex 0 -18 9.6
vertex -13 -18 11
vertex -12 -18 3
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 -10 9.6
vertex -12 -10 3
vertex -13 -10 11
endloop
endfacet
facet normal -0.992 0.000 -0.124
outer loop
vertex -13 -10 11
vertex -12 -10 3
vertex -12 -18 3
endloop
endfacet
facet normal -0.992 0.000 -0.124
outer loop
vertex -13 -10 11
vertex -12 -18 3
vertex -13 -18 11
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -18 9.6
vertex -12 -18 3
vertex -7 -18 -2
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 -10 9.6
vertex -7 -10 -2
vertex -12 -10 3
endloop
endfacet
facet normal -0.707 0.000 -0.707
outer loop
vertex -12 -10 3
vertex -7 -10 -2
vertex -7 -18 -2
endloop
endfacet
facet normal -0.707 0.000 -0.707
outer loop
vertex -12 -10 3
vertex -7 -18 -2
vertex -12 -18 3
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex 0 -18 9.6
vertex -7 -18 -2
vertex 0 -18 -4
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 -10 9.6
vertex 0 -10 -4
vertex -7 -10 -2
endloop
endfacet
facet normal -0.275 0.000 -0.962
outer loop
vertex -7 -10 -2
vertex 0 -10 -4
vertex 0 -18 -4
endloop
endfacet
facet normal -0.275 0.000 -0.962
outer loop
vertex -7 -10 -2
vertex 0 -18 -4
vertex -7 -18 -2
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -18 9.6
vertex 0 -18 -4
vertex 7 -18 -2
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 -10 9.6
vertex 7 -10 -2
vertex 0 -10 -4
endloop
endfacet
facet normal 0.275 0.000 -0.962
outer loop
vertex 0 -10 -4
vertex 7 -10 -2
vertex 7 -18 -2
endloop
endfacet
facet normal 0.275 0.000 -0.962
outer loop
vertex 0 -10 -4
vertex 7 -18 -2
vertex 0 -18 -4
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -18 9.6
vertex 7 -18 -2
vertex 12 -18 3
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 -10 9.6
vertex 12 -10 3
vertex 7 -10 -2
endloop
endfacet
facet normal 0.707 0.000 -0.707
outer loop
vertex 7 -10 -2
vertex 12 -10 3
vertex 12 -18 3
endloop
endfacet
facet normal 0.707 0.000 -0.707
outer loop
vertex 7 -10 -2
vertex 12 -18 3
vertex 7 -18 -2
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -18 9.6
vertex 12 -18 3
vertex 13 -18 11
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex 0 -10 9.6
vertex 13 -10 11
vertex 12 -10 3
endloop
endfacet
facet normal 0.992 0.000 -0.124
outer loop
vertex 12 -10 3
vertex 13 -10 11
vertex 13 -18 11
endloop
endfacet
facet normal 0.992 0.000 -0.124
outer loop
vertex 12 -10 3
vertex 13 -18 11
vertex 12 -18 3
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -18 9.6
vertex 13 -18 11
vertex 7 -18 21
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 -10 9.6
vertex 7 -10 21
vertex 13 -10 11
endloop
endfacet
facet normal 0.857 0.000 0.514
outer loop
vertex 13 -10 11
vertex 7 -10 21
vertex 7 -18 21
endloop
endfacet
facet normal 0.857 0.000 0.514
outer loop
vertex 13 -10 11
vertex 7 -18 21
vertex 13 -18 11
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -18 9.6
vertex 7 -18 21
vertex 0 -18 34
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 -10 9.6
vertex 0 -10 34
vertex 7 -10 21
endloop
endfacet
facet normal 0.880 0.000 0.474
outer loop
vertex 7 -10 21
vertex 0 -10 34
vertex 0 -18 34
endloop
endfacet
facet normal 0.880 0.000 0.474
outer loop
vertex 7 -10 21
vertex 0 -18 34
vertex 7 -18 21
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -18 9.6
vertex 0 -18 34
vertex -7 -18 21
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex 0 -10 9.6
vertex -7 -10 21
vertex 0 -10 34
endloop
endfacet
facet normal -0.880 0.000 0.474
outer loop
vertex 0 -10 34
vertex -7 -10 21
vertex -7 -18 21
endloop
endfacet
facet normal -0.880 0.000 0.474
outer loop
vertex 0 -10 34
vertex -7 -18 21
vertex 0 -18 34
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex -24 -15 -8.622
vertex -27 -15 -11.3
vertex -21 -15 -10.95
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -24 -10 -8.622
vertex -21 -10 -10.95
vertex -27 -10 -11.3
endloop
endfacet
facet normal 0.058 0.000 -0.998
outer loop
vertex -27 -10 -11.3
vertex -21 -10 -10.95
vertex -21 -15 -10.95
endloop
endfacet
facet normal 0.058 0.000 -0.998
outer loop
vertex -27 -10 -11.3
vertex -21 -15 -10.95
vertex -27 -15 -11.3
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -24 -15 -8.622
vertex -21 -15 -10.95
vertex -21 -15 -5.949
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex -24 -10 -8.622
vertex -21 -10 -5.949
vertex -21 -10 -10.95
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex -21 -10 -10.95
vertex -21 -10 -5.949
vertex -21 -15 -5.949
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex -21 -10 -10.95
vertex -21 -15 -5.949
vertex -21 -15 -10.95
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -24 -15 -8.622
vertex -21 -15 -5.949
vertex -27 -15 -6.295
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex -24 -10 -8.622
vertex -27 -10 -6.295
vertex -21 -10 -5.949
endloop
endfacet
facet normal -0.058 0.000 0.998
outer loop
vertex -21 -10 -5.949
vertex -27 -10 -6.295
vertex -27 -15 -6.295
endloop
endfacet
facet normal -0.058 0.000 0.998
outer loop
vertex -21 -10 -5.949
vertex -27 -15 -6.295
vertex -21 -15 -5.949
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex -24 -15 -8.622
vertex -27 -15 -6.295
vertex -27 -15 -11.3
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -24 -10 -8.622
vertex -27 -10 -11.3
vertex -27 -10 -6.295
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex -27 -10 -6.295
vertex -27 -10 -11.3
vertex -27 -15 -11.3
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex -27 -10 -6.295
vertex -27 -15 -11.3
vertex -27 -15 -6.295
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex -18 -15 -10.22
vertex -21 -15 -10.95
vertex -15 -15 -14.49
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -18 -10 -10.22
vertex -15 -10 -14.49
vertex -21 -10 -10.95
endloop
endfacet
facet normal -0.509 0.000 -0.861
outer loop
vertex -21 -10 -10.95
vertex -15 -10 -14.49
vertex -15 -15 -14.49
endloop
endfacet
facet normal -0.509 -0.000 -0.861
outer loop
vertex -21 -10 -10.95
vertex -15 -15 -14.49
vertex -21 -15 -10.95
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -18 -15 -10.22
vertex -15 -15 -14.49
vertex -15 -15 -9.494
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex -18 -10 -10.22
vertex -15 -10 -9.494
vertex -15 -10 -14.49
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex -15 -10 -14.49
vertex -15 -10 -9.494
vertex -15 -15 -9.494
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex -15 -10 -14.49
vertex -15 -15 -9.494
vertex -15 -15 -14.49
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -18 -15 -10.22
vertex -15 -15 -9.494
vertex -21 -15 -5.949
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex -18 -10 -10.22
vertex -21 -10 -5.949
vertex -15 -10 -9.494
endloop
endfacet
facet normal 0.509 0.000 0.861
outer loop
vertex -15 -10 -9.494
vertex -21 -10 -5.949
vertex -21 -15 -5.949
endloop
endfacet
facet normal 0.509 0.000 0.861
outer loop
vertex -15 -10 -9.494
vertex -21 -15 -5.949
vertex -15 -15 -9.494
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex -18 -15 -10.22
vertex -21 -15 -5.949
vertex -21 -15 -10.95
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -18 -10 -10.22
vertex -21 -10 -10.95
vertex -21 -10 -5.949
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex -21 -10 -5.949
vertex -21 -10 -10.95
vertex -21 -15 -10.95
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex -21 -10 -5.949
vertex -21 -15 -10.95
vertex -21 -15 -5.949
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex -12 -15 -13.45
vertex -15 -15 -14.49
vertex -9 -15 -17.41
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -12 -10 -13.45
vertex -9 -10 -17.41
vertex -15 -10 -14.49
endloop
endfacet
facet normal -0.437 0.000 -0.899
outer loop
vertex -15 -10 -14.49
vertex -9 -10 -17.41
vertex -9 -15 -17.41
endloop
endfacet
facet normal -0.437 -0.000 -0.899
outer loop
vertex -15 -10 -14.49
vertex -9 -15 -17.41
vertex -15 -15 -14.49
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -12 -15 -13.45
vertex -9 -15 -17.41
vertex -9 -15 -12.41
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex -12 -10 -13.45
vertex -9 -10 -12.41
vertex -9 -10 -17.41
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex -9 -10 -17.41
vertex -9 -10 -12.41
vertex -9 -15 -12.41
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex -9 -10 -17.41
vertex -9 -15 -12.41
vertex -9 -15 -17.41
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -12 -15 -13.45
vertex -9 -15 -12.41
vertex -15 -15 -9.494
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex -12 -10 -13.45
vertex -15 -10 -9.494
vertex -9 -10 -12.41
endloop
endfacet
facet normal 0.437 0.000 0.899
outer loop
vertex -9 -10 -12.41
vertex -15 -10 -9.494
vertex -15 -15 -9.494
endloop
endfacet
facet normal 0.437 0.000 0.899
outer loop
vertex -9 -10 -12.41
vertex -15 -15 -9.494
vertex -9 -15 -12.41
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex -12 -15 -13.45
vertex -15 -15 -9.494
vertex -15 -15 -14.49
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -12 -10 -13.45
vertex -15 -10 -14.49
vertex -15 -10 -9.494
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex -15 -10 -9.494
vertex -15 -10 -14.49
vertex -15 -15 -14.49
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex -15 -10 -9.494
vertex -15 -15 -14.49
vertex -15 -15 -9.494
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex -6 -15 -14.19
vertex -9 -15 -17.41
vertex -3 -15 -15.98
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -6 -10 -14.19
vertex -3 -10 -15.98
vertex -9 -10 -17.41
endloop
endfacet
facet normal 0.232 0.000 -0.973
outer loop
vertex -9 -10 -17.41
vertex -3 -10 -15.98
vertex -3 -15 -15.98
endloop
endfacet
facet normal 0.232 0.000 -0.973
outer loop
vertex -9 -10 -17.41
vertex -3 -15 -15.98
vertex -9 -15 -17.41
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -6 -15 -14.19
vertex -3 -15 -15.98
vertex -3 -15 -10.98
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex -6 -10 -14.19
vertex -3 -10 -10.98
vertex -3 -10 -15.98
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex -3 -10 -15.98
vertex -3 -10 -10.98
vertex -3 -15 -10.98
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex -3 -10 -15.98
vertex -3 -15 -10.98
vertex -3 -15 -15.98
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -6 -15 -14.19
vertex -3 -15 -10.98
vertex -9 -15 -12.41
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex -6 -10 -14.19
vertex -9 -10 -12.41
vertex -3 -10 -10.98
endloop
endfacet
facet normal -0.232 0.000 0.973
outer loop
vertex -3 -10 -10.98
vertex -9 -10 -12.41
vertex -9 -15 -12.41
endloop
endfacet
facet normal -0.232 0.000 0.973
outer loop
vertex -3 -10 -10.98
vertex -9 -15 -12.41
vertex -3 -15 -10.98
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex -6 -15 -14.19
vertex -9 -15 -12.41
vertex -9 -15 -17.41
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -6 -10 -14.19
vertex -9 -10 -17.41
vertex -9 -10 -12.41
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex -9 -10 -12.41
vertex -9 -10 -17.41
vertex -9 -15 -17.41
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex -9 -10 -12.41
vertex -9 -15 -17.41
vertex -9 -15 -12.41
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex 0 -15 -11.5
vertex -3 -15 -15.98
vertex 3 -15 -12.02
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 -10 -11.5
vertex 3 -10 -12.02
vertex -3 -10 -15.98
endloop
endfacet
facet normal 0.550 0.000 -0.835
outer loop
vertex -3 -10 -15.98
vertex 3 -10 -12.02
vertex 3 -15 -12.02
endloop
endfacet
facet normal 0.550 0.000 -0.835
outer loop
vertex -3 -10 -15.98
vertex 3 -15 -12.02
vertex -3 -15 -15.98
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -15 -11.5
vertex 3 -15 -12.02
vertex 3 -15 -7.024
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex 0 -10 -11.5
vertex 3 -10 -7.024
vertex 3 -10 -12.02
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex 3 -10 -12.02
vertex 3 -10 -7.024
vertex 3 -15 -7.024
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex 3 -10 -12.02
vertex 3 -15 -7.024
vertex 3 -15 -12.02
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 0 -15 -11.5
vertex 3 -15 -7.024
vertex -3 -15 -10.98
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex 0 -10 -11.5
vertex -3 -10 -10.98
vertex 3 -10 -7.024
endloop
endfacet
facet normal -0.550 0.000 0.835
outer loop
vertex 3 -10 -7.024
vertex -3 -10 -10.98
vertex -3 -15 -10.98
endloop
endfacet
facet normal -0.550 0.000 0.835
outer loop
vertex 3 -10 -7.024
vertex -3 -15 -10.98
vertex 3 -15 -7.024
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex 0 -15 -11.5
vertex -3 -15 -10.98
vertex -3 -15 -15.98
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 0 -10 -11.5
vertex -3 -10 -15.98
vertex -3 -10 -10.98
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex -3 -10 -10.98
vertex -3 -10 -15.98
vertex -3 -15 -15.98
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex -3 -10 -10.98
vertex -3 -15 -15.98
vertex -3 -15 -10.98
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex 6 -15 -8.808
vertex 3 -15 -12.02
vertex 9 -15 -10.59
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 6 -10 -8.808
vertex 9 -10 -10.59
vertex 3 -10 -12.02
endloop
endfacet
facet normal 0.232 0.000 -0.973
outer loop
vertex 3 -10 -12.02
vertex 9 -10 -10.59
vertex 9 -15 -10.59
endloop
endfacet
facet normal 0.232 0.000 -0.973
outer loop
vertex 3 -10 -12.02
vertex 9 -15 -10.59
vertex 3 -15 -12.02
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 6 -15 -8.808
vertex 9 -15 -10.59
vertex 9 -15 -5.592
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex 6 -10 -8.808
vertex 9 -10 -5.592
vertex 9 -10 -10.59
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex 9 -10 -10.59
vertex 9 -10 -5.592
vertex 9 -15 -5.592
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex 9 -10 -10.59
vertex 9 -15 -5.592
vertex 9 -15 -10.59
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 6 -15 -8.808
vertex 9 -15 -5.592
vertex 3 -15 -7.024
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex 6 -10 -8.808
vertex 3 -10 -7.024
vertex 9 -10 -5.592
endloop
endfacet
facet normal -0.232 0.000 0.973
outer loop
vertex 9 -10 -5.592
vertex 3 -10 -7.024
vertex 3 -15 -7.024
endloop
endfacet
facet normal -0.232 0.000 0.973
outer loop
vertex 9 -10 -5.592
vertex 3 -15 -7.024
vertex 9 -15 -5.592
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex 6 -15 -8.808
vertex 3 -15 -7.024
vertex 3 -15 -12.02
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 6 -10 -8.808
vertex 3 -10 -12.02
vertex 3 -10 -7.024
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex 3 -10 -7.024
vertex 3 -10 -12.02
vertex 3 -15 -12.02
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex 3 -10 -7.024
vertex 3 -15 -12.02
vertex 3 -15 -7.024
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex 12 -15 -9.549
vertex 9 -15 -10.59
vertex 15 -15 -13.51
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 12 -10 -9.549
vertex 15 -10 -13.51
vertex 9 -10 -10.59
endloop
endfacet
facet normal -0.437 0.000 -0.899
outer loop
vertex 9 -10 -10.59
vertex 15 -10 -13.51
vertex 15 -15 -13.51
endloop
endfacet
facet normal -0.437 -0.000 -0.899
outer loop
vertex 9 -10 -10.59
vertex 15 -15 -13.51
vertex 9 -15 -10.59
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 12 -15 -9.549
vertex 15 -15 -13.51
vertex 15 -15 -8.506
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex 12 -10 -9.549
vertex 15 -10 -8.506
vertex 15 -10 -13.51
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex 15 -10 -13.51
vertex 15 -10 -8.506
vertex 15 -15 -8.506
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex 15 -10 -13.51
vertex 15 -15 -8.506
vertex 15 -15 -13.51
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 12 -15 -9.549
vertex 15 -15 -8.506
vertex 9 -15 -5.592
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex 12 -10 -9.549
vertex 9 -10 -5.592
vertex 15 -10 -8.506
endloop
endfacet
facet normal 0.437 0.000 0.899
outer loop
vertex 15 -10 -8.506
vertex 9 -10 -5.592
vertex 9 -15 -5.592
endloop
endfacet
facet normal 0.437 0.000 0.899
outer loop
vertex 15 -10 -8.506
vertex 9 -15 -5.592
vertex 15 -15 -8.506
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex 12 -15 -9.549
vertex 9 -15 -5.592
vertex 9 -15 -10.59
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 12 -10 -9.549
vertex 9 -10 -10.59
vertex 9 -10 -5.592
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex 9 -10 -5.592
vertex 9 -10 -10.59
vertex 9 -15 -10.59
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex 9 -10 -5.592
vertex 9 -15 -10.59
vertex 9 -15 -5.592
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex 18 -15 -12.78
vertex 15 -15 -13.51
vertex 21 -15 -17.05
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 18 -10 -12.78
vertex 21 -10 -17.05
vertex 15 -10 -13.51
endloop
endfacet
facet normal -0.509 0.000 -0.861
outer loop
vertex 15 -10 -13.51
vertex 21 -10 -17.05
vertex 21 -15 -17.05
endloop
endfacet
facet normal -0.509 -0.000 -0.861
outer loop
vertex 15 -10 -13.51
vertex 21 -15 -17.05
vertex 15 -15 -13.51
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 18 -15 -12.78
vertex 21 -15 -17.05
vertex 21 -15 -12.05
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex 18 -10 -12.78
vertex 21 -10 -12.05
vertex 21 -10 -17.05
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex 21 -10 -17.05
vertex 21 -10 -12.05
vertex 21 -15 -12.05
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex 21 -10 -17.05
vertex 21 -15 -12.05
vertex 21 -15 -17.05
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 18 -15 -12.78
vertex 21 -15 -12.05
vertex 15 -15 -8.506
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex 18 -10 -12.78
vertex 15 -10 -8.506
vertex 21 -10 -12.05
endloop
endfacet
facet normal 0.509 0.000 0.861
outer loop
vertex 21 -10 -12.05
vertex 15 -10 -8.506
vertex 15 -15 -8.506
endloop
endfacet
facet normal 0.509 0.000 0.861
outer loop
vertex 21 -10 -12.05
vertex 15 -15 -8.506
vertex 21 -15 -12.05
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex 18 -15 -12.78
vertex 15 -15 -8.506
vertex 15 -15 -13.51
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 18 -10 -12.78
vertex 15 -10 -13.51
vertex 15 -10 -8.506
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex 15 -10 -8.506
vertex 15 -10 -13.51
vertex 15 -15 -13.51
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex 15 -10 -8.506
vertex 15 -15 -13.51
vertex 15 -15 -8.506
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex 24 -15 -14.38
vertex 21 -15 -17.05
vertex 27 -15 -16.7
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 24 -10 -14.38
vertex 27 -10 -16.7
vertex 21 -10 -17.05
endloop
endfacet
facet normal 0.058 0.000 -0.998
outer loop
vertex 21 -10 -17.05
vertex 27 -10 -16.7
vertex 27 -15 -16.7
endloop
endfacet
facet normal 0.058 0.000 -0.998
outer loop
vertex 21 -10 -17.05
vertex 27 -15 -16.7
vertex 21 -15 -17.05
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 24 -15 -14.38
vertex 27 -15 -16.7
vertex 27 -15 -11.7
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex 24 -10 -14.38
vertex 27 -10 -11.7
vertex 27 -10 -16.7
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex 27 -10 -16.7
vertex 27 -10 -11.7
vertex 27 -15 -11.7
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex 27 -10 -16.7
vertex 27 -15 -11.7
vertex 27 -15 -16.7
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 24 -15 -14.38
vertex 27 -15 -11.7
vertex 21 -15 -12.05
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex 24 -10 -14.38
vertex 21 -10 -12.05
vertex 27 -10 -11.7
endloop
endfacet
facet normal -0.058 0.000 0.998
outer loop
vertex 27 -10 -11.7
vertex 21 -10 -12.05
vertex 21 -15 -12.05
endloop
endfacet
facet normal -0.058 0.000 0.998
outer loop
vertex 27 -10 -11.7
vertex 21 -15 -12.05
vertex 27 -15 -11.7
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex 24 -15 -14.38
vertex 21 -15 -12.05
vertex 21 -15 -17.05
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 24 -10 -14.38
vertex 21 -10 -17.05
vertex 21 -10 -12.05
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex 21 -10 -12.05
vertex 21 -10 -17.05
vertex 21 -15 -17.05
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex 21 -10 -12.05
vertex 21 -15 -17.05
vertex 21 -15 -12.05
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex -14.17 -15 -25.4
vertex -17 -15 -26.11
vertex -11.33 -15 -29.69
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -14.17 -10 -25.4
vertex -11.33 -10 -29.69
vertex -17 -10 -26.11
endloop
endfacet
facet normal -0.534 0.000 -0.845
outer loop
vertex -17 -10 -26.11
vertex -11.33 -10 -29.69
vertex -11.33 -15 -29.69
endloop
endfacet
facet normal -0.534 -0.000 -0.845
outer loop
vertex -17 -10 -26.11
vertex -11.33 -15 -29.69
vertex -17 -15 -26.11
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -14.17 -15 -25.4
vertex -11.33 -15 -29.69
vertex -11.33 -15 -24.69
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex -14.17 -10 -25.4
vertex -11.33 -10 -24.69
vertex -11.33 -10 -29.69
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex -11.33 -10 -29.69
vertex -11.33 -10 -24.69
vertex -11.33 -15 -24.69
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex -11.33 -10 -29.69
vertex -11.33 -15 -24.69
vertex -11.33 -15 -29.69
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -14.17 -15 -25.4
vertex -11.33 -15 -24.69
vertex -17 -15 -21.11
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex -14.17 -10 -25.4
vertex -17 -10 -21.11
vertex -11.33 -10 -24.69
endloop
endfacet
facet normal 0.534 0.000 0.845
outer loop
vertex -11.33 -10 -24.69
vertex -17 -10 -21.11
vertex -17 -15 -21.11
endloop
endfacet
facet normal 0.534 0.000 0.845
outer loop
vertex -11.33 -10 -24.69
vertex -17 -15 -21.11
vertex -11.33 -15 -24.69
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex -14.17 -15 -25.4
vertex -17 -15 -21.11
vertex -17 -15 -26.11
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -14.17 -10 -25.4
vertex -17 -10 -26.11
vertex -17 -10 -21.11
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex -17 -10 -21.11
vertex -17 -10 -26.11
vertex -17 -15 -26.11
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex -17 -10 -21.11
vertex -17 -15 -26.11
vertex -17 -15 -21.11
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex -8.5 -15 -27.43
vertex -11.33 -15 -29.69
vertex -5.667 -15 -30.17
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -8.5 -10 -27.43
vertex -5.667 -10 -30.17
vertex -11.33 -10 -29.69
endloop
endfacet
facet normal -0.085 0.000 -0.996
outer loop
vertex -11.33 -10 -29.69
vertex -5.667 -10 -30.17
vertex -5.667 -15 -30.17
endloop
endfacet
facet normal -0.085 -0.000 -0.996
outer loop
vertex -11.33 -10 -29.69
vertex -5.667 -15 -30.17
vertex -11.33 -15 -29.69
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -8.5 -15 -27.43
vertex -5.667 -15 -30.17
vertex -5.667 -15 -25.17
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex -8.5 -10 -27.43
vertex -5.667 -10 -25.17
vertex -5.667 -10 -30.17
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex -5.667 -10 -30.17
vertex -5.667 -10 -25.17
vertex -5.667 -15 -25.17
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex -5.667 -10 -30.17
vertex -5.667 -15 -25.17
vertex -5.667 -15 -30.17
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -8.5 -15 -27.43
vertex -5.667 -15 -25.17
vertex -11.33 -15 -24.69
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex -8.5 -10 -27.43
vertex -11.33 -10 -24.69
vertex -5.667 -10 -25.17
endloop
endfacet
facet normal 0.085 0.000 0.996
outer loop
vertex -5.667 -10 -25.17
vertex -11.33 -10 -24.69
vertex -11.33 -15 -24.69
endloop
endfacet
facet normal 0.085 0.000 0.996
outer loop
vertex -5.667 -10 -25.17
vertex -11.33 -15 -24.69
vertex -5.667 -15 -25.17
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex -8.5 -15 -27.43
vertex -11.33 -15 -24.69
vertex -11.33 -15 -29.69
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -8.5 -10 -27.43
vertex -11.33 -10 -29.69
vertex -11.33 -10 -24.69
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex -11.33 -10 -24.69
vertex -11.33 -10 -29.69
vertex -11.33 -15 -29.69
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex -11.33 -10 -24.69
vertex -11.33 -15 -29.69
vertex -11.33 -15 -24.69
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex -2.833 -15 -26.09
vertex -5.667 -15 -30.17
vertex 0 -15 -27
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -2.833 -10 -26.09
vertex 0 -10 -27
vertex -5.667 -10 -30.17
endloop
endfacet
facet normal 0.488 0.000 -0.873
outer loop
vertex -5.667 -10 -30.17
vertex 0 -10 -27
vertex 0 -15 -27
endloop
endfacet
facet normal 0.488 0.000 -0.873
outer loop
vertex -5.667 -10 -30.17
vertex 0 -15 -27
vertex -5.667 -15 -30.17
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -2.833 -15 -26.09
vertex 0 -15 -27
vertex 0 -15 -22
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex -2.833 -10 -26.09
vertex 0 -10 -22
vertex 0 -10 -27
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex 0 -10 -27
vertex 0 -10 -22
vertex 0 -15 -22
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex 0 -10 -27
vertex 0 -15 -22
vertex 0 -15 -27
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex -2.833 -15 -26.09
vertex 0 -15 -22
vertex -5.667 -15 -25.17
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex -2.833 -10 -26.09
vertex -5.667 -10 -25.17
vertex 0 -10 -22
endloop
endfacet
facet normal -0.488 0.000 0.873
outer loop
vertex 0 -10 -22
vertex -5.667 -10 -25.17
vertex -5.667 -15 -25.17
endloop
endfacet
facet normal -0.488 0.000 0.873
outer loop
vertex 0 -10 -22
vertex -5.667 -15 -25.17
vertex 0 -15 -22
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex -2.833 -15 -26.09
vertex -5.667 -15 -25.17
vertex -5.667 -15 -30.17
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex -2.833 -10 -26.09
vertex -5.667 -10 -30.17
vertex -5.667 -10 -25.17
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex -5.667 -10 -25.17
vertex -5.667 -10 -30.17
vertex -5.667 -15 -30.17
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex -5.667 -10 -25.17
vertex -5.667 -15 -30.17
vertex -5.667 -15 -25.17
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex 2.833 -15 -22.91
vertex 0 -15 -27
vertex 5.667 -15 -23.83
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 2.833 -10 -22.91
vertex 5.667 -10 -23.83
vertex 0 -10 -27
endloop
endfacet
facet normal 0.488 0.000 -0.873
outer loop
vertex 0 -10 -27
vertex 5.667 -10 -23.83
vertex 5.667 -15 -23.83
endloop
endfacet
facet normal 0.488 0.000 -0.873
outer loop
vertex 0 -10 -27
vertex 5.667 -15 -23.83
vertex 0 -15 -27
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 2.833 -15 -22.91
vertex 5.667 -15 -23.83
vertex 5.667 -15 -18.83
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex 2.833 -10 -22.91
vertex 5.667 -10 -18.83
vertex 5.667 -10 -23.83
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex 5.667 -10 -23.83
vertex 5.667 -10 -18.83
vertex 5.667 -15 -18.83
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex 5.667 -10 -23.83
vertex 5.667 -15 -18.83
vertex 5.667 -15 -23.83
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 2.833 -15 -22.91
vertex 5.667 -15 -18.83
vertex 0 -15 -22
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex 2.833 -10 -22.91
vertex 0 -10 -22
vertex 5.667 -10 -18.83
endloop
endfacet
facet normal -0.488 0.000 0.873
outer loop
vertex 5.667 -10 -18.83
vertex 0 -10 -22
vertex 0 -15 -22
endloop
endfacet
facet normal -0.488 0.000 0.873
outer loop
vertex 5.667 -10 -18.83
vertex 0 -15 -22
vertex 5.667 -15 -18.83
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex 2.833 -15 -22.91
vertex 0 -15 -22
vertex 0 -15 -27
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 2.833 -10 -22.91
vertex 0 -10 -27
vertex 0 -10 -22
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex 0 -10 -22
vertex 0 -10 -27
vertex 0 -15 -27
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex 0 -10 -22
vertex 0 -15 -27
vertex 0 -15 -22
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex 8.5 -15 -21.57
vertex 5.667 -15 -23.83
vertex 11.33 -15 -24.31
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 8.5 -10 -21.57
vertex 11.33 -10 -24.31
vertex 5.667 -10 -23.83
endloop
endfacet
facet normal -0.085 0.000 -0.996
outer loop
vertex 5.667 -10 -23.83
vertex 11.33 -10 -24.31
vertex 11.33 -15 -24.31
endloop
endfacet
facet normal -0.085 -0.000 -0.996
outer loop
vertex 5.667 -10 -23.83
vertex 11.33 -15 -24.31
vertex 5.667 -15 -23.83
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 8.5 -15 -21.57
vertex 11.33 -15 -24.31
vertex 11.33 -15 -19.31
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex 8.5 -10 -21.57
vertex 11.33 -10 -19.31
vertex 11.33 -10 -24.31
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex 11.33 -10 -24.31
vertex 11.33 -10 -19.31
vertex 11.33 -15 -19.31
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex 11.33 -10 -24.31
vertex 11.33 -15 -19.31
vertex 11.33 -15 -24.31
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 8.5 -15 -21.57
vertex 11.33 -15 -19.31
vertex 5.667 -15 -18.83
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex 8.5 -10 -21.57
vertex 5.667 -10 -18.83
vertex 11.33 -10 -19.31
endloop
endfacet
facet normal 0.085 0.000 0.996
outer loop
vertex 11.33 -10 -19.31
vertex 5.667 -10 -18.83
vertex 5.667 -15 -18.83
endloop
endfacet
facet normal 0.085 0.000 0.996
outer loop
vertex 11.33 -10 -19.31
vertex 5.667 -15 -18.83
vertex 11.33 -15 -19.31
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex 8.5 -15 -21.57
vertex 5.667 -15 -18.83
vertex 5.667 -15 -23.83
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 8.5 -10 -21.57
vertex 5.667 -10 -23.83
vertex 5.667 -10 -18.83
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex 5.667 -10 -18.83
vertex 5.667 -10 -23.83
vertex 5.667 -15 -23.83
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex 5.667 -10 -18.83
vertex 5.667 -15 -23.83
vertex 5.667 -15 -18.83
endloop
endfacet
facet normal 0.000 -1.000 -0.000
outer loop
vertex 14.17 -15 -23.6
vertex 11.33 -15 -24.31
vertex 17 -15 -27.89
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 14.17 -10 -23.6
vertex 17 -10 -27.89
vertex 11.33 -10 -24.31
endloop
endfacet
facet normal -0.534 0.000 -0.845
outer loop
vertex 11.33 -10 -24.31
vertex 17 -10 -27.89
vertex 17 -15 -27.89
endloop
endfacet
facet normal -0.534 -0.000 -0.845
outer loop
vertex 11.33 -10 -24.31
vertex 17 -15 -27.89
vertex 11.33 -15 -24.31
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 14.17 -15 -23.6
vertex 17 -15 -27.89
vertex 17 -15 -22.89
endloop
endfacet
facet normal -0.000 1.000 0.000
outer loop
vertex 14.17 -10 -23.6
vertex 17 -10 -22.89
vertex 17 -10 -27.89
endloop
endfacet
facet normal 1.000 0.000 -0.000
outer loop
vertex 17 -10 -27.89
vertex 17 -10 -22.89
vertex 17 -15 -22.89
endloop
endfacet
facet normal 1.000 0.000 0.000
outer loop
vertex 17 -10 -27.89
vertex 17 -15 -22.89
vertex 17 -15 -27.89
endloop
endfacet
facet normal 0.000 -1.000 0.000
outer loop
vertex 14.17 -15 -23.6
vertex 17 -15 -22.89
vertex 11.33 -15 -19.31
endloop
endfacet
facet normal 0.000 1.000 -0.000
outer loop
vertex 14.17 -10 -23.6
vertex 11.33 -10 -19.31
vertex 17 -10 -22.89
endloop
endfacet
facet normal 0.534 0.000 0.845
outer loop
vertex 17 -10 -22.89
vertex 11.33 -10 -19.31
vertex 11.33 -15 -19.31
endloop
endfacet
facet normal 0.534 0.000 0.845
outer loop
vertex 17 -10 -22.89
vertex 11.33 -15 -19.31
vertex 17 -15 -22.89
endloop
endfacet
facet normal -0.000 -1.000 0.000
outer loop
vertex 14.17 -15 -23.6
vertex 11.33 -15 -19.31
vertex 11.33 -15 -24.31
endloop
endfacet
facet normal 0.000 1.000 0.000
outer loop
vertex 14.17 -10 -23.6
vertex 11.33 -10 -24.31
vertex 11.33 -10 -19.31
endloop
endfacet
facet normal -1.000 0.000 -0.000
outer loop
vertex 11.33 -10 -19.31
vertex 11.33 -10 -24.31
vertex 11.33 -15 -24.31
endloop
endfacet
facet normal -1.000 -0.000 0.000
outer loop
vertex 11.33 -10 -19.31
vertex 11.33 -15 -24.31
vertex 11.33 -15 -19.31
endloop
endfacet
endsolid shield
```

## Live Flow

<img src="public/assets/aistudio/pipeline.svg" alt="Animated flow: inputs, API, engines, action" width="100%" />

<sub>Simplified, animated concept of the platform.</sub>

## District Map

**Explore the 64 districts. Click a marker for its name.**

```geojson
{"type":"FeatureCollection","features":[
{"type": "Feature", "properties": {"District": "Sylhet", "জেলা": "সিলেট", "Division": "Sylhet", "marker-color": "#e63946", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [91.8687, 24.8949]}},
{"type": "Feature", "properties": {"District": "Sunamganj", "জেলা": "সুনামগঞ্জ", "Division": "Sylhet", "marker-color": "#e63946", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [91.395, 25.0658]}},
{"type": "Feature", "properties": {"District": "Habiganj", "জেলা": "হবিগঞ্জ", "Division": "Sylhet", "marker-color": "#e63946", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [91.4155, 24.3749]}},
{"type": "Feature", "properties": {"District": "Moulvibazar", "জেলা": "মৌলভীবাজার", "Division": "Sylhet", "marker-color": "#e63946", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [91.7774, 24.4829]}},
{"type": "Feature", "properties": {"District": "Dhaka", "জেলা": "ঢাকা", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.4125, 23.8103]}},
{"type": "Feature", "properties": {"District": "Gazipur", "জেলা": "গাজীপুর", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.4264, 24.0023]}},
{"type": "Feature", "properties": {"District": "Narayanganj", "জেলা": "নারায়ণগঞ্জ", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.5, 23.6238]}},
{"type": "Feature", "properties": {"District": "Narsingdi", "জেলা": "নরসিংদী", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.7151, 23.9322]}},
{"type": "Feature", "properties": {"District": "Munshiganj", "জেলা": "মুন্সিগঞ্জ", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.5305, 23.5422]}},
{"type": "Feature", "properties": {"District": "Manikganj", "জেলা": "মানিকগঞ্জ", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.0003, 23.8617]}},
{"type": "Feature", "properties": {"District": "Tangail", "জেলা": "টাঙ্গাইল", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.9167, 24.2513]}},
{"type": "Feature", "properties": {"District": "Kishoreganj", "জেলা": "কিশোরগঞ্জ", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.7766, 24.4449]}},
{"type": "Feature", "properties": {"District": "Faridpur", "জেলা": "ফরিদপুর", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.8429, 23.6071]}},
{"type": "Feature", "properties": {"District": "Rajbari", "জেলা": "রাজবাড়ী", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.6445, 23.7574]}},
{"type": "Feature", "properties": {"District": "Gopalganj", "জেলা": "গোপালগঞ্জ", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.8266, 23.0051]}},
{"type": "Feature", "properties": {"District": "Madaripur", "জেলা": "মাদারীপুর", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.1897, 23.1641]}},
{"type": "Feature", "properties": {"District": "Shariatpur", "জেলা": "শরীয়তপুর", "Division": "Dhaka", "marker-color": "#f77f00", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.4348, 23.2423]}},
{"type": "Feature", "properties": {"District": "Mymensingh", "জেলা": "ময়মনসিংহ", "Division": "Mymensingh", "marker-color": "#fcbf49", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.4203, 24.7471]}},
{"type": "Feature", "properties": {"District": "Jamalpur", "জেলা": "জামালপুর", "Division": "Mymensingh", "marker-color": "#fcbf49", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.9378, 24.9375]}},
{"type": "Feature", "properties": {"District": "Sherpur", "জেলা": "শেরপুর", "Division": "Mymensingh", "marker-color": "#fcbf49", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.0153, 25.0205]}},
{"type": "Feature", "properties": {"District": "Netrokona", "জেলা": "নেত্রকোণা", "Division": "Mymensingh", "marker-color": "#fcbf49", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.7279, 24.881]}},
{"type": "Feature", "properties": {"District": "Rangpur", "জেলা": "রংপুর", "Division": "Rangpur", "marker-color": "#2a9d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.2752, 25.7439]}},
{"type": "Feature", "properties": {"District": "Kurigram", "জেলা": "কুড়িগ্রাম", "Division": "Rangpur", "marker-color": "#2a9d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.6362, 25.8054]}},
{"type": "Feature", "properties": {"District": "Gaibandha", "জেলা": "গাইবান্ধা", "Division": "Rangpur", "marker-color": "#2a9d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.5281, 25.3288]}},
{"type": "Feature", "properties": {"District": "Lalmonirhat", "জেলা": "লালমনিরহাট", "Division": "Rangpur", "marker-color": "#2a9d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.2847, 25.9923]}},
{"type": "Feature", "properties": {"District": "Nilphamari", "জেলা": "নীলফামারী", "Division": "Rangpur", "marker-color": "#2a9d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [88.856, 25.9318]}},
{"type": "Feature", "properties": {"District": "Dinajpur", "জেলা": "দিনাজপুর", "Division": "Rangpur", "marker-color": "#2a9d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [88.6355, 25.6217]}},
{"type": "Feature", "properties": {"District": "Thakurgaon", "জেলা": "ঠাকুরগাঁও", "Division": "Rangpur", "marker-color": "#2a9d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [88.4617, 26.0337]}},
{"type": "Feature", "properties": {"District": "Panchagarh", "জেলা": "পঞ্চগড়", "Division": "Rangpur", "marker-color": "#2a9d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [88.5542, 26.3411]}},
{"type": "Feature", "properties": {"District": "Rajshahi", "জেলা": "রাজশাহী", "Division": "Rajshahi", "marker-color": "#0077b6", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [88.6042, 24.3745]}},
{"type": "Feature", "properties": {"District": "Bogura", "জেলা": "বগুড়া", "Division": "Rajshahi", "marker-color": "#0077b6", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.3773, 24.8465]}},
{"type": "Feature", "properties": {"District": "Sirajganj", "জেলা": "সিরাজগঞ্জ", "Division": "Rajshahi", "marker-color": "#0077b6", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.7007, 24.4534]}},
{"type": "Feature", "properties": {"District": "Pabna", "জেলা": "পাবনা", "Division": "Rajshahi", "marker-color": "#0077b6", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.2372, 24.0063]}},
{"type": "Feature", "properties": {"District": "Natore", "জেলা": "নাটোর", "Division": "Rajshahi", "marker-color": "#0077b6", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.0003, 24.4206]}},
{"type": "Feature", "properties": {"District": "Naogaon", "জেলা": "নওগাঁ", "Division": "Rajshahi", "marker-color": "#0077b6", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [88.9318, 24.7936]}},
{"type": "Feature", "properties": {"District": "Chapainawabganj", "জেলা": "চাঁপাইনবাবগঞ্জ", "Division": "Rajshahi", "marker-color": "#0077b6", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [88.2775, 24.5965]}},
{"type": "Feature", "properties": {"District": "Joypurhat", "জেলা": "জয়পুরহাট", "Division": "Rajshahi", "marker-color": "#0077b6", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.0227, 25.0968]}},
{"type": "Feature", "properties": {"District": "Khulna", "জেলা": "খুলনা", "Division": "Khulna", "marker-color": "#6a4c93", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.5403, 22.8456]}},
{"type": "Feature", "properties": {"District": "Satkhira", "জেলা": "সাতক্ষীরা", "Division": "Khulna", "marker-color": "#6a4c93", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.0705, 22.7185]}},
{"type": "Feature", "properties": {"District": "Bagerhat", "জেলা": "বাগেরহাট", "Division": "Khulna", "marker-color": "#6a4c93", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.7859, 22.6516]}},
{"type": "Feature", "properties": {"District": "Jashore", "জেলা": "যশোর", "Division": "Khulna", "marker-color": "#6a4c93", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.2182, 23.1634]}},
{"type": "Feature", "properties": {"District": "Narail", "জেলা": "নড়াইল", "Division": "Khulna", "marker-color": "#6a4c93", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.5127, 23.1725]}},
{"type": "Feature", "properties": {"District": "Magura", "জেলা": "মাগুরা", "Division": "Khulna", "marker-color": "#6a4c93", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.4199, 23.4873]}},
{"type": "Feature", "properties": {"District": "Jhenaidah", "জেলা": "ঝিনাইদহ", "Division": "Khulna", "marker-color": "#6a4c93", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.1539, 23.5449]}},
{"type": "Feature", "properties": {"District": "Kushtia", "জেলা": "কুষ্টিয়া", "Division": "Khulna", "marker-color": "#6a4c93", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.1205, 23.9013]}},
{"type": "Feature", "properties": {"District": "Chuadanga", "জেলা": "চুয়াডাঙ্গা", "Division": "Khulna", "marker-color": "#6a4c93", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [88.8418, 23.6402]}},
{"type": "Feature", "properties": {"District": "Meherpur", "জেলা": "মেহেরপুর", "Division": "Khulna", "marker-color": "#6a4c93", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [88.6318, 23.7622]}},
{"type": "Feature", "properties": {"District": "Barishal", "জেলা": "বরিশাল", "Division": "Barishal", "marker-color": "#ff5d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.3535, 22.701]}},
{"type": "Feature", "properties": {"District": "Bhola", "জেলা": "ভোলা", "Division": "Barishal", "marker-color": "#ff5d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.6482, 22.6859]}},
{"type": "Feature", "properties": {"District": "Patuakhali", "জেলা": "পটুয়াখালী", "Division": "Barishal", "marker-color": "#ff5d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.3299, 22.3596]}},
{"type": "Feature", "properties": {"District": "Barguna", "জেলা": "বরগুনা", "Division": "Barishal", "marker-color": "#ff5d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.1121, 22.0953]}},
{"type": "Feature", "properties": {"District": "Pirojpur", "জেলা": "পিরোজপুর", "Division": "Barishal", "marker-color": "#ff5d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [89.972, 22.5841]}},
{"type": "Feature", "properties": {"District": "Jhalokati", "জেলা": "ঝালকাঠি", "Division": "Barishal", "marker-color": "#ff5d8f", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.1987, 22.6406]}},
{"type": "Feature", "properties": {"District": "Chattogram", "জেলা": "চট্টগ্রাম", "Division": "Chattogram", "marker-color": "#588157", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [91.7832, 22.3569]}},
{"type": "Feature", "properties": {"District": "Cox's Bazar", "জেলা": "কক্সবাজার", "Division": "Chattogram", "marker-color": "#588157", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [92.0058, 21.4272]}},
{"type": "Feature", "properties": {"District": "Cumilla", "জেলা": "কুমিল্লা", "Division": "Chattogram", "marker-color": "#588157", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [91.1809, 23.4607]}},
{"type": "Feature", "properties": {"District": "Brahmanbaria", "জেলা": "ব্রাহ্মণবাড়িয়া", "Division": "Chattogram", "marker-color": "#588157", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [91.1119, 23.9571]}},
{"type": "Feature", "properties": {"District": "Chandpur", "জেলা": "চাঁদপুর", "Division": "Chattogram", "marker-color": "#588157", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.6713, 23.2333]}},
{"type": "Feature", "properties": {"District": "Lakshmipur", "জেলা": "লক্ষ্মীপুর", "Division": "Chattogram", "marker-color": "#588157", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [90.8412, 22.9425]}},
{"type": "Feature", "properties": {"District": "Noakhali", "জেলা": "নোয়াখালী", "Division": "Chattogram", "marker-color": "#588157", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [91.0994, 22.8696]}},
{"type": "Feature", "properties": {"District": "Feni", "জেলা": "ফেনী", "Division": "Chattogram", "marker-color": "#588157", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [91.3976, 23.0159]}},
{"type": "Feature", "properties": {"District": "Khagrachhari", "জেলা": "খাগড়াছড়ি", "Division": "Chattogram", "marker-color": "#588157", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [91.9847, 23.1193]}},
{"type": "Feature", "properties": {"District": "Rangamati", "জেলা": "রাঙ্গামাটি", "Division": "Chattogram", "marker-color": "#588157", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [92.2985, 22.7324]}},
{"type": "Feature", "properties": {"District": "Bandarban", "জেলা": "বান্দরবান", "Division": "Chattogram", "marker-color": "#588157", "marker-size": "small"}, "geometry": {"type": "Point", "coordinates": [92.2184, 22.1953]}}
]}
```

## Explore the Platform

| Operational Area | What It Covers |
|---|---|
| 🌊 **Flood Intelligence** | Dashboards, district information, statistics, events, analysis |
| ⚠️ **Early Warning** | Alerts and preparedness |
| 🤖 **AI Intelligence** | AI-assisted queries |
| 🛰️ **Geospatial Insight** | Map views and satellite observation |
| 📣 **Community Reporting** | Public reports, feeds, verification |
| 🚑 **Emergency Coordination** | Assistance requests and handling |
| 🌾 **Farmer Support** | Farm records and claims |
| 📦 **Relief Operations** | Campaigns, applications, distributions |
| 💝 **Donations** | Campaigns, contributions, receipts |
| 🙋 **Volunteer Network** | Registration and administration |
| ⚙️ **Administration** | Users, roles, audit logs |
| 📊 **Reporting** | Reports and summaries |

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

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite |
| **Styling** | Tailwind CSS 4, Motion |
| **Routing & Icons** | React Router 7, Lucide React |
| **Maps** | Leaflet, Turf.js |
| **Charts & Reports** | Recharts, jsPDF |
| **Server** | Node.js, Express, tsx |
| **AI** | Google GenAI SDK |
| **Python Service** | FastAPI, Pydantic, Earth Engine API |
| **Optional Data** | Supabase, PostgreSQL, PostGIS |
| **Testing** | Node test runner through tsx |

## Repository Structure

<details>
<summary><b>Click to expand</b></summary>

```text
DELTA-SHEILD-/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI reference service
│   │   └── services/earth_engine.py
│   ├── supabase/schema.sql         # Database schema
│   └── README.md                   # Python backend notes
├── public/assets/                  # Public visual assets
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
│   ├── predictAiEngine.ts
│   ├── predictionMath.ts
│   ├── rescueOptimizerEngine.ts
│   ├── satelliteBackend.ts
│   ├── store.ts
│   ├── telemetryMath.ts
│   └── *.test.ts
└── src/
    ├── components/
    ├── context/
    ├── data/
    ├── i18n/
    ├── lib/
    ├── pages/
    ├── App.tsx
    └── main.tsx
```

</details>

## Core API Surface

A high-level index. See `server.ts` for schemas and authorization rules.

<details>
<summary><b>Click to expand the routes</b></summary>

| API Area | Representative Routes |
|---|---|
| **System** | `GET /api/system/status`<br/>`GET /api/live/telemetry` |
| **Climate** | `GET /api/climate/health`<br/>`GET /api/predict-ai/forecast/:districtId` |
| **Geospatial** | `GET /api/geo-intelligence/:districtId`<br/>`GET /api/impactnet/:districtId` |
| **Simulation** | `POST /api/rescue-optimizer/simulate`<br/>`POST /api/climatelab/simulate` |
| **Auth** | `POST /api/auth/login`<br/>`POST /api/auth/register`<br/>`GET /api/auth/me` |
| **Flood** | `/api/flood/districts`<br/>`/api/flood/events`<br/>`/api/flood/analyze` |
| **Satellite** | `GET /api/satellite/observations` |
| **Community** | `/api/community-reports` |
| **Emergency** | `/api/emergency/requests` |
| **Farms** | `/api/farms`<br/>`/api/claims` |
| **Relief** | `/api/relief/campaigns`<br/>`/api/relief/apply`<br/>`/api/relief/distributions` |
| **Donations** | `/api/donations/campaigns`<br/>`/api/donations/contribute` |
| **Volunteers & Alerts** | `/api/volunteers`<br/>`/api/alerts` |
| **Reports & Audit** | `/api/reports`<br/>`/api/audit-logs` |
| **AI** | `POST /api/ai/query`<br/>`POST /api/ai/assistant`<br/>`POST /api/ai/crop-vision` |

</details>

## Getting Started

**You need:** Node.js, npm or Bun, and Git. Python 3.10+ only for the optional service.

```bash
git clone https://github.com/udoy13990/DELTA-SHEILD-.git
cd DELTA-SHEILD-
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:3000 (set `PORT` to change it).

> [!CAUTION]
> Never commit `.env`, private keys, service-role keys, or API secrets.

| Command | Purpose |
|---|---|
| `npm run dev` / `npm start` | Start the app |
| `npm run build` | Build the frontend |
| `npm run preview` | Preview the build |
| `npm run lint` | TypeScript check |
| `npm test` | Run server tests |
| `npm run test:predictions` | Prediction reliability tests |
| `npm run test:community` | Community-report tests |

## Optional Python Geospatial Service

<details>
<summary><b>Click to expand setup steps</b></summary>

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\Activate.ps1
pip install fastapi uvicorn earthengine-api pydantic google-genai supabase
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```

Service credentials:

```env
GEE_SERVICE_ACCOUNT_EMAIL=
GEE_PRIVATE_KEY_JSON=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
```

Health check: `GET http://127.0.0.1:8000/api/health`

Connect the Node app with `FASTAPI_BACKEND_URL=http://127.0.0.1:8000`, then restart it. See [`backend/README.md`](backend/README.md).

</details>

## Data Modes & Limitations

| Capability | Status |
|---|---|
| Node application | Includes local store behavior |
| External AI | Optional; needs valid Gemini configuration |
| Supabase | Optional cloud persistence |
| Python Earth Engine service | Optional reference backend |
| Earth Engine processing | Needs valid service-account credentials and successful initialization |
| Map layers and exposure estimates | Existing estimates are marked **DEMO** in backend docs |
| Live flood analysis | Needs an authorized admin/verifier, explicit LIVE request, sourced geometry, and validated backend result |
| Detection accuracy | Needs independent reference-mask validation |

> [!WARNING]
> Do not present demo outputs as official warnings, verified satellite detections, or authoritative exposure measurements.

- The current Python response is an **area estimate**, not a flood-polygon layer.
- Confidence and permanent-water area stay **unknown** unless supplied and calibrated by the backend.
- A failed live request must stay failed, not silently become a demo result.

## Security & Responsible Deployment

- [ ] Set a strong, unique `SESSION_SECRET`
- [ ] Store secrets in a secret manager
- [ ] Never expose service-role or Earth Engine credentials to the browser
- [ ] Restrict CORS origins
- [ ] Review authentication and authorization on every write endpoint
- [ ] Enable HTTPS and secure cookies
- [ ] Apply rate limits and request-size limits
- [ ] Validate user text, files, and GeoJSON
- [ ] Back up data and test restoration
- [ ] Set up monitoring, audit retention, incident response, and data-retention policies
- [ ] Independently validate geospatial outputs before operational use

> [!NOTE]
> This README is not a security certification or a production-readiness guarantee.

## Testing & Contributing

```bash
npm run lint && npm test && npm run build
```

Passing checks does not prove the accuracy of external feeds, AI content, satellite classifications, or response decisions.

1. Create a focused branch: `feature/<name>`, `fix/<name>` or `docs/<name>`
2. Keep demo data and validated live data separate
3. Add or update tests
4. Document new environment variables
5. Open a pull request with test notes and screenshots

## Roadmap

Future milestones, not completed features.

- [ ] Versioned OpenAPI specification
- [ ] End-to-end tests
- [ ] Structured logs, metrics, traces, and alerting
- [ ] Data provenance for every forecast and output
- [ ] Validation against independent datasets
- [ ] Freshness and confidence indicators
- [ ] Deployment profiles
- [ ] Database migration and backup automation
- [ ] Accessibility and visual tests
- [ ] Operational runbooks

## Project Values

| Value | Meaning |
|---|---|
| 🔍 **Clarity over false certainty** | Separate measured data, model output, user reports, and demo content |
| 🤝 **People before dashboards** | Make information useful to communities and teams |
| 🧾 **Traceability by design** | Keep source, timestamp, mode, and verification status |
| 🔗 **Resilience through coordination** | Connect preparedness, response, agriculture, and relief |

<div align="center">

<img src="public/assets/aistudio/wave.svg" alt="" width="100%" />

### আগাম সতর্কতা, নিরাপদ বাংলাদেশ।

**Early warning. Better coordination. A safer Bangladesh.**

</div>
