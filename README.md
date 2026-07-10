# AI Resume Analyzer — Full Stack Application

An elegant, production-ready full-stack **AI Resume Analyzer** that helps students and job seekers evaluate and optimize their resumes for Applicant Tracking Systems (ATS) using state-of-the-art artificial intelligence.

## Features

- **ATS Score Indicator**: Multi-level grading visualizer presenting overall resume matching capability.
- **Sophisticated Dark Theme**: High-contrast, sleek interface with professional modern typography.
- **AI Rewriting Helpers**: Optimized, metrics-driven rewrites for summaries, bullet points, skills, and accomplishments.
- **Missing Skills Identification**: Industry-specific keyword recommendations to bypass automated screening barriers.
- **Target Role Matching**: Real-time evaluation against specific candidate job titles.
- **Secure Authentication**: Built-in authentication suite featuring custom session-token tracking and password hashing.
- **Robust Multi-Engine Database**: Supports live **MySQL** connection pool, automatically falling back to an elegant local JSON file database (`db.json`) if not configured.
- **Flawless PDF Extraction**: Native server-side parsing engine supporting instant, clean text translation of uploaded PDFs.

---

## Technical Stack

- **Frontend**: React.js + Vite + Tailwind CSS + Motion (animations) + Lucide Icons
- **Backend**: Express (Node.js/TypeScript)
- **Database**: Dual Mode (MySQL 5.7+ / Local JSON)
- **AI Engine**: Google Gemini API via `@google/genai` TypeScript SDK (falls back to content-aware heuristics if key is unconfigured)
- **PDF Processing**: `pdf-parse` server-side parser

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- Optional: A running [MySQL](https://www.mysql.com/) server

### 1. Installation

Clone the repository and install all required node dependencies:

```bash
npm install
```

### 2. Configuration (`.env`)

Copy the example configuration to your active environment file:

```bash
cp .env.example .env
```

Open `.env` and configure the following parameters:

```env
# Google Gemini API key (for live AI analysis)
GEMINI_API_KEY="your-gemini-api-key-here"

# Optional: MySQL Credentials (leave empty to fall back to db.json)
DB_HOST="localhost"
DB_USER="root"
DB_PASSWORD="yourpassword"
DB_NAME="resume_analyzer"
DB_PORT=3306
```

### 3. Database Initialization (For MySQL)

If running MySQL, execute the provided SQL script to seed the database tables:

```bash
mysql -u root -p < schema.sql
```

*Note: The backend automatically verifies and creates tables on boot if connection parameters are supplied, making this step completely optional.*

### 4. Running the Application

To start both the Vite development server and the Express backend concurrently:

```bash
npm run dev
```

The application will launch and be available on **[http://localhost:3000](http://localhost:3000)**.

---

## Production Deployment

To build and compile static assets and bundle the server:

```bash
npm run build
```

This generates compiled frontend static assets in `dist/` and compiles the backend into `dist/server.cjs` using esbuild. To launch the server:

```bash
npm run start
```

---

## Architecture Overview

- **`/server.ts`**: Express backend routing endpoints and server setup.
- **`/server-db.ts`**: Unified abstraction layer governing user logs, resume data, and database connections.
- **`/server-pdf.ts`**: Pure-JS PDF text parsing and extraction.
- **`/server-analysis.ts`**: Intelligent evaluator, wrapping both Gemini AI generation and high-precision offline rules.
- **`/schema.sql`**: MySQL setup script.
