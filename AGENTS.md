# AGENTS.md – AI Agent Guidelines for `antoni.cv`

> This document describes how to navigate, build, and contribute effectively to this Turborepo monorepo, optimized for AI coding agents.

## 📋 Project Overview

This is a **pnpm + Turborepo** monorepo containing:

| Package           | Path            | Description                                                            |
| ----------------- | --------------- | ---------------------------------------------------------------------- |
| `@apps/web`       | `apps/web/`     | Next.js 16 personal portfolio/CV website                               |

### Tech Stack

- **Package Manager**: pnpm (v10.18+)
- **Build System**: Turborepo
- **Runtime**: Node.js with ES Modules (`"type": "module"`)
- **Language**: TypeScript (strict mode)
- **Frontend**: React 19, Next.js 16, Tailwind CSS v4

---

## 🚀 Quick Commands

All commands should be run from the **repository root** unless otherwise specified.

### Development

```bash
# Install dependencies
pnpm install

# Start all packages in dev mode
pnpm dev

# Start only the web app
pnpm dev:web
```

### Building

```bash
# Build all packages (respects dependency order)
pnpm build
```

### Production

```bash
# Start the production Next.js server
pnpm start
```

### Linting

```bash
# Run linting across all packages
pnpm lint
```

---

## 📁 Project Structure

```
antoni.cv/
├── apps/
│   └── web/                    # Next.js portfolio website
│       ├── app/                # App Router pages and API routes
│       │   ├── api/            # API routes
│       │   ├── layout.tsx      # Root layout
│       │   └── page.tsx        # Home page
│       ├── components/         # React components
│       │   └── ui/             # shadcn/ui components
│       ├── content/            # Static content (profileData.json)
│       ├── lib/                # Utilities and helpers
│       └── public/             # Static assets
│
├── package.json                # Root package.json with turbo scripts
├── turbo.json                  # Turborepo pipeline configuration
├── pnpm-workspace.yaml         # pnpm workspace definition
└── tsconfig.json               # Root TypeScript config
```

---

## 🔧 Configuration Files

### TypeScript Path Aliases

In `apps/web/`, the `@/*` alias maps to the app root:

```typescript
import { loadCV } from "@/lib/loadCV";
import { cn } from "@/lib/utils";
```

---

## 📦 Package Details

### `@apps/web` (Next.js Portfolio)

- **Framework**: Next.js 16 (App Router)
- **Styling**: Tailwind CSS v4 with PostCSS
- **Fonts**: Lexend (Google Fonts)
- **Key Components**:
  - `Profile.tsx` – Main profile/CV display
  - `CVRenderer.tsx` – Renders CV sections
  - `ProjectsRenderer.tsx` – Renders projects
  - UI components in `components/ui/` (shadcn/ui style)

**CV Data Location**: `apps/web/content/profileData.json`

---

## 🧪 Development Workflow

### 1. Making Changes to the Web App

```bash
# Start dev server
pnpm dev:web

# The app runs at http://localhost:3000
```

---

## ⚡ Turborepo Pipeline

The `turbo.json` defines task dependencies:

```json
{
  "build": {
    "dependsOn": ["^build"], // Build deps first
    "outputs": ["dist/**", ".next/**"]
  },
  "dev": {
    "cache": false,
    "persistent": true // Long-running
  }
}
```

**Key behaviors**:

- Dev tasks run persistently (watch mode)

---

## 🎯 Common Tasks for AI Agents

### Adding a New Component to Web App

1. Create component in `apps/web/components/`
2. Use existing UI primitives from `components/ui/`
3. Follow existing patterns (functional components, TypeScript)
4. Use `cn()` utility for conditional classes

### Modifying CV Content

Edit `apps/web/content/profileData.json` – the structure includes:

- `general` – Name, byline, avatar
- `contact` – Contact information
- `workExperience` – Work history
- `education` – Education history
- `projects` – Featured projects
- `certifications` – Certificates
- `volunteering` – Volunteer work

### Adding a New API Route

Create in `apps/web/app/api/<name>/route.ts`:

```typescript
export async function GET(request: Request) {
  return Response.json({ data: "..." });
}
```

---

## 🚨 Important Notes

1. **ES Modules**: All packages use `"type": "module"`. Use `.js` extensions in imports where needed.

2. **React 19**: This project uses React 19. Be aware of new features and potential breaking changes from React 18.

3. **Tailwind CSS v4**: Uses the new Tailwind v4 syntax and configuration style.

4. **Environment Variables**: The web app uses `dotenv-cli` to load `.env` files. The `with-env` script wraps commands:

   ```bash
   pnpm with-env next dev
   ```

5. **Workspace Protocol**: Internal dependencies use `workspace:*`:
   ```json
   "@scope/package": "workspace:*"
   ```

---

## 📚 Additional Resources

- [Turborepo Docs](https://turbo.build/repo/docs)
- [pnpm Workspaces](https://pnpm.io/workspaces)
- [Drizzle ORM Docs](https://orm.drizzle.team/)
- [tRPC Docs](https://trpc.io/docs)
- [better-auth Docs](https://www.better-auth.com/)

## Build Cleanup

After running any build command (e.g. `pnpm build`), clean up orphaned Next.js compiler worker processes that may have been left behind if the build was interrupted:

```bash
pkill -9 -f "jest-worker/processChild" || true
```

This prevents zombie build workers from accumulating and consuming CPU in the background.
