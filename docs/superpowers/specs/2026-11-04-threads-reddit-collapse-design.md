# Threads & Reddit Sections + Collapsible Groups — Design

Date: 2026-11-04
Status: Approved
Size: Small change

## Intent

Two additions to the home page (`User Site/Pages/Home.razor`):

1. Add **Threads** and **Reddit** as new social channel groups, five accounts each, so the
   page covers every platform the channels use.
2. Make the page's top-level sections **collapsible** so the landing page is not one long
   scroll. The chosen behaviour is option C from the discussion: independent toggles,
   everything collapsed on first visit except the first section, and the state remembered
   in `localStorage`.

## Goals

- New `Threads` group (🧵) placed after X (Twitter) and before GitHub.
- New `Reddit` group (👽) placed after Threads and before GitHub.
- Each new group has the same five channels, card layout, descriptions and Vietnamese
  button labels as the existing groups.
- Every top-level section (YouTube, TikTok, Facebook, Instagram, X, Threads, Reddit,
  GitHub, Email) has a clickable header that expands/collapses its content.
- First visit: only YouTube expanded; the rest collapsed.
- Toggle state persists across reloads via `localStorage`.
- Smooth height animation; no layout jump.

## Non-goals

- No change to GitHub repo fetching, sorting or pagination.
- No per-card collapsing; only whole sections.
- No refactor into a data model / reusable component. The page keeps its current static
  markup style so the diff stays small and consistent.
- No new dependencies.

## Approaches Considered

- **A. Accordion** — only one section open at a time. Compact, but loses the current
  ability to compare platforms side by side. Rejected.
- **B. Independent toggles, all expanded by default** — keeps today's first-visit
  experience, but does not shorten the landing page. Rejected.
- **C. Independent toggles, collapsed by default except the first, persisted** — chosen.
  Compact landing, familiar toggle behaviour, and returning visitors keep their view.

## Design

### Sections

Each existing `<div class="container my-5">` gets a stable id and a shared structure:

```razor
<div class="container my-5 page-section" id="threads">
    <button type="button" class="section-toggle" @onclick="() => ToggleSection("threads")"
            aria-expanded="@AriaExpanded("threads")" aria-controls="threads-body">
        <span>🧵 Threads</span>
        <span class="section-chevron @(IsExpanded("threads") ? "open" : "")" aria-hidden="true">▾</span>
    </button>
    <div class="section-body @(IsExpanded("threads") ? "open" : "")" id="threads-body">
        <div class="section-body-inner">
            <!-- existing row g-4 cards -->
        </div>
    </div>
</div>
```

Section ids: `youtube`, `tiktok`, `facebook`, `instagram`, `x`, `threads`, `reddit`,
`github`, `email`.

Started sections live in a `HashSet<string> _expandedSections`, initialised with
`"youtube"`.

### Persistence

- `OnAfterRenderAsync(firstRender: true)` reads `localStorage["hk-expanded-sections"]`.
- Storage format: JSON string array of expanded ids, e.g. `["youtube","reddit"]`.
- Missing key → keep defaults. Empty array → all collapsed (valid state, must not be
  overwritten by defaults).
- `ToggleSection(id)` updates the set, re-renders, and writes the array back through
  `IJSRuntime`.
- Reads/writes are guarded with `try/catch`; if storage is unavailable the page still
  works, just without persistence.

### Animation / CSS

```css
.section-toggle { /* full-width, transparent, white text, bold, text-align:left */ }
.section-chevron { transition: transform .2s ease; display: inline-block; }
.section-chevron.open { transform: rotate(180deg); }

.section-body {
    display: grid;
    grid-template-rows: 0fr;
    visibility: hidden;
    transition: grid-template-rows .25s ease, visibility 0s linear .25s;
}
.section-body.open {
    grid-template-rows: 1fr;
    visibility: visible;
    transition: grid-template-rows .25s ease, visibility 0s;
}
.section-body-inner { overflow: hidden; min-height: 0; }
```

No Bootstrap collapse JS needed; Blazor state drives the class.

### New groups

Both groups reuse the existing card markup and channel copy.

**Threads** (buttons: `btn-outline-dark`, label `🧵 Xem ngay`):

| Channel | URL |
|---|---|
| 💻 HK Studio | `https://www.threads.com/@hkstudio011` |
| 🎵 [HK] Không Biết Làm Nhạc | `https://www.threads.com/@hkkhongbietlamnhac` |
| 🎬 [HK] Không Animation Lắm Đâu | `https://www.threads.com/@hktkhonganimationlamdau` |
| 🎙️ [HK] Mì Gói Cuối Tháng | `https://www.threads.com/@hkmigoicuoithang` |
| 🎮 [HK] Gà Gamer | `https://www.threads.com/@hkgagamer` |

**Reddit** (buttons: `btn-outline-danger`, label `👽 Xem ngay`):

| Channel | URL |
|---|---|
| 💻 HK Studio | `https://www.reddit.com/user/FrequentValue9237/` |
| 🎵 [HK] Không Biết Làm Nhạc | `https://www.reddit.com/user/hkkhongbietlamnhac/` |
| 🎬 [HK] Không Animation Lắm Đâu | `https://www.reddit.com/user/hkkanld/` |
| 🎙️ [HK] Mì Gói Cuối Tháng | `https://www.reddit.com/user/hkmigoicuoithang/` |
| 🎮 [HK] Gà Gamer | `https://www.reddit.com/user/hkgagamer/` |

All links keep `target="_blank" rel="noopener noreferrer"`.

## Constraints

- In Razor markup, every `@` inside a URL must be written `@@`
  (e.g. `https://www.threads.com/@@hkstudio011`), matching the existing YouTube/TikTok links.
- Keep the existing Tailwind `tw:` prefix and Bootstrap 5 card/button styles.
- UI text stays Vietnamese, matching the existing `Xem ngay` pattern.
- No test project exists; verification is `dotnet build` plus a manual browser check of
  toggling and persistence.

## Builder's Calls

- `localStorage` key name `hk-expanded-sections`.
- Section ids as listed above; GitHub and Email are collapsible too for consistency.
- Animation via the CSS grid `0fr → 1fr` technique rather than `max-height`, so content
  height does not need to be known.
- Chevron rotates 180° when open.
