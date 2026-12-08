# Rayume frontend

Next.js 16 (App Router), React 19, Tailwind 4. Setup for the whole project is in the [root README](../README.md).

```bash
cp .env.example .env.local
npm ci
npm run dev      # http://localhost:3000
npm test         # Vitest unit tests
npm run lint
npm run build    # also type-checks
```

Tests sit next to the code they cover (`*.test.ts`). The design system is in [`docs/design/`](../docs/design/README.md).
