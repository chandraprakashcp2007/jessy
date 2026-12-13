# Spized India — Complete Sportswear E-Commerce Platform

A premium sportswear e-commerce platform supporting B2C and B2B with 3D design studio, AI-assisted design, multilingual voice assistant, team/organisation management, and role-based dashboards.

## Architecture

```
spized-india/
├── apps/
│   ├── web/          # Next.js App Router frontend
│   └── api/          # NestJS backend
├── packages/
│   └── shared/       # Shared types, constants, i18n
├── database/         # Prisma schema, migrations, seeds
├── docs/             # Documentation
├── README.md
└── .env.example
```

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript, Tailwind CSS, React Three Fiber (3D), React Hook Form + Zod
- **Backend**: NestJS, Node.js, REST APIs, JWT auth, role-based access control
- **Database**: PostgreSQL + Prisma ORM
- **Storage**: S3-compatible object storage
- **Payments**: Razorpay / Cashfree (backend-integrated, credentials required)
- **AI**: AI API integration (backend proxy, credentials required)
- **Voice**: Speech-to-text / text-to-speech (backend proxy, credentials required)
- **3D**: Three.js, React Three Fiber, Drei, GLB/gltf garment models

## Design System

- Deep navy: #101B2D
- Electric lime: #C8F000
- White: #FFFFFF
- Light grey: #F4F5F7
- Charcoal: #242B35

## Languages

English, Hindi, Tamil, Telugu, Malayalam, Kannada

## Getting Started

See [docs/getting-started.md](docs/getting-started.md) for installation and setup instructions.

## Status

This project is under active development. See individual phase documentation for progress.
