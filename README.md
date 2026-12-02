# Air UI Kit

A component library for Air concepts: Int UI (IntelliJ New UI) look, behavior from [Vercel UI SDK](https://ui-sdk.dev) (beta). A personal concept, not affiliated with JetBrains.

```bash
npm run dev       # catalog at http://localhost:5173
npm run tokens    # rebuild src/ui/tokens.css from design/themes
npm run deploy    # build and publish to Cloudflare Workers
```

- `design/themes/expUI_*.json`: Int UI theme files from [JetBrains/intellij-community](https://github.com/JetBrains/intellij-community/tree/master/platform/platform-resources/src/themes/expUI), Apache-2.0 (license text in `design/themes/LICENSE`).
- `src/ui/`: the components. Each wraps a UI SDK part and styles it with tokens.
- `src/routes/`: one catalog page per component.

Checks: `npm run lint`, `npm test`, `npm run build`, `npm run budget`, `npm run test:e2e`.

Budget (Brotli): cold JS 160 kB, route JS 65 kB, CSS 20 kB. Raised from the stack default of 150/50 because pages with popups (Select, Menu) load the UI SDK popup engine, about 20 kB.
