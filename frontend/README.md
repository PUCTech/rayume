# Rayume frontend

Next.js 16 (App Router), React 19, Tailwind 4. Setup for the whole project is in the [root README](../README.md).

```bash
cp .env.example .env.local
npm ci
npm run dev      # http://localhost:3000
npm test         # Vitest unit tests
npm run e2e      # Playwright end-to-end tests: needs Postgres, see e2e/README.md
npm run lint
npm run build    # also type-checks
```

Unit tests sit next to the code they cover (`*.test.ts`); end-to-end tests are in [`e2e/`](e2e/README.md), one spec per flow, and a PR that changes a flow updates its spec. The design system is in [`docs/design/`](../docs/design/README.md).
