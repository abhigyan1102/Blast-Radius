# Additive workspace design

> Current cleanup: Engineering and Integrations screens were removed as redundant. Infrastructure owns graph exploration; Workspace owns repository connection; Dataset owns workbook validation. One sidebar replaces duplicate tabs and the top utility bar. Recent analyses remain in the report selector. The account-only dialog, planned connector UI, dataset marketing sections and duplicate simulator owner-action list were removed. The audit below records the earlier milestone; backend gaps remain unchanged.

The supplied master brief is compared against actual backend code in `docs/FRONTEND_FEATURE_MATRIX.md`. Existing BlastRadius identity, routing, authentication and benchmark rules remain authoritative. This is an additive frontend milestone, not a backend replacement or a claim of enterprise RBAC completeness.

## Image-first references

Read gpt-taste and image-to-code. Fresh image generation succeeded during this milestone. Analyzed three separately generated references in `/Users/abhigyansingh/.codex/generated_images/01a22089-3b61-7333-83cb-1100f8c69594/`:

- Engineering: `exec-56777953-4593-4b62-b947-3c3a6f9f48ed.png`. Wide heading, live topology as primary content, narrower action column, session analyses beneath. Implementation uses a flush metric strip instead of four repetitive bordered cards.
- Integrations: `exec-3f3d603d-8639-4547-b648-5112d4bc0687.png`. Broad connector rows with icon, description and action; unsupported integrations presented separately without fake connection controls.
- Impact report: `exec-fa2b11ec-7eb9-49cb-917f-5c4c6b77d62e.png`. Change metadata alongside ownership; evidence below. Generated reference text is illustrative, not a source of metrics or findings. All implementation values come from existing API results. Actual workbook owners are Team A–F.

Typography remains locally bundled Geist. The seed 2413 selection favored asymmetric composition; marketing-only carousel/marquee/scroll-pinning directives were adapted to an interactive engineering application and the user's instruction to preserve the codebase. No artificial testimonials or scroll-locked controls were added. Existing simulator GSAP motion and reduced-motion behavior remain.

## Shared configuration

- `src/workspace/navigation.ts`: page catalog, benchmark routes, integration registry.
- `src/workspace/workspace.css`: shell tokens, light/dark palettes, dialogs, new view layouts, graph controls and print presentation.
- `src/workspace/WorkspaceTools.tsx`: command dialog, current-account details, theme control.
- `src/workspace/BenchmarkSession.tsx`: up to 20 responses in memory, one shared result and scenario; reset by account identity or page reload. No new durable report storage.

Light remains the default to preserve the existing experience. Optional Emerald Obsidian dark mode uses the supplied charcoal/mint palette and persists only the visual preference in browser storage. Theme changes do not change risk meanings. Existing legacy chart and graph colors remain where needed to preserve semantics; this does not claim every legacy style has been centralized.

## Scope and interaction details

Engineering, integrations and impact review are purpose-specific views, not permissions or administrator/manager identities. There is no frontend role selector granting privileges. Missing role claims, permission APIs, organization resources, versioned proposals, reviews, notifications and business-operation mappings are documented.

Graph expansion uses a native modal dialog with Escape dismissal and focus return. Edge selection uses either the graph or a labeled dropdown. Minimap can be toggled. Graph edges continue to mean provider to consumer; all risk classifications originate in the backend. Mitigation graph panels use the original and variant affected edges returned by the engine.

The command palette opens through its button or Ctrl/Command K. Keyboard Tab/Enter navigates results; Escape closes. It searches page names and the currently loaded participant components. No claims of cross-repository indexing.
