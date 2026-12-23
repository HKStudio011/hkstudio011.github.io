# Home Redesign — "Neon Deck" + Data-Driven Channels

Date: 2026-12-23
Status: Proposed (awaiting approval)
Size: Small change (one page, no new services or routes)

## Intent

Full visual redesign of the home page (`User Site/Pages/Home.razor`) in **Direction A
"Neon Deck"**, approved by the partner from an interactive mockup (three directions were
built and compared; the mockup lives in the gitignored `.superpowers/brainstorm/` session
directory). Along with the redesign:

1. Add two new YouTube channels: **HK Studio EN** (`@HKStudioEN`) and **HK Studio ZH**
   (`@HKStudioZH`). (`@hkstudio011` already exists as the first YouTube card.)
2. Make channel data **data-driven** — one C# list per platform rendered by a single loop,
   replacing ~500 lines of copy-pasted card markup. Adding a channel becomes one entry.

### Verified: the existing links are NOT broken

Two suspicions raised during discussion were checked and dismissed:

- **`@@` in URLs** — Razor escapes `@@` to a literal `@` in rendered HTML, so
  `youtube.com/@@hkstudio011` renders as `youtube.com/@hkstudio011`. Correct all along
  (the 2026-11-04 spec documented this escaping as intentional). Moving URLs into C#
  string data removes the escaping question entirely.
- **Threads handle `hktkhonganimationlamdau`** — looks like a typo of
  `hkkhonganimationlamdau`, but it is the **real, existing account**: its og:title is
  "[HK] Không Animation Lắm Đâu (@hktkhonganimationlamdau)". The `hk…` variant shows a
  Threads login wall (no profile). **Do not "fix" this handle.**

## Goals

- Neon Deck look (per mockup A): dark base, animated gradient background (keep the
  `@firecms/neat` canvas, retuned darker), dark-glass cards with platform-accent border
  and glow on hover, "MỚI" chip on new channels.
- Typography: **Baloo 2** (display) + **Be Vietnam Pro** (body) — full Vietnamese
  diacritics, self-hosted.
- Normal document scroll for the whole page (remove the `h-screen` + inner-scroll lock).
- Data model: channels defined once per platform; render loop emits cards; the YouTube
  section shows 7 channels (5 existing + 2 new).
- Preserve every existing behaviour: section collapse/expand + `localStorage` persistence,
  GitHub repo fetch/sort/pagination + error states, Email section, floating Donate button,
  all current links, names and taglines.
- `<PageTitle>` becomes "HK Studio".

## Non-goals

- No new features (no search, theme toggle, i18n, or analytics).
- No change to `GitHubService`, routing, `MainLayout`, or the deploy workflow.
- No Direction B (Sticker Board) or C (Directory) elements.
- Anti-goal: templated "AI-generated" looks — no all-caps eyebrows, no scattered
  entrance animations, no uniform soft-shadow card kit (per frontend-design guidance).

## Approaches Considered

- **A. Neon Deck** — dark glass cards over the site's existing gradient identity,
  platform accent colours, rounded playful display face. **Chosen by the partner
  (2026-12-23) after viewing the mockup.**
- **B. Sticker Board** — light paper background, tilted neo-brutalist stickers. Rejected:
  fights the site's established dark gradient identity.
- **C. Directory** — minimal editorial list rows with platform tabs. Rejected: too plain
  for an entertainment brand; buries the playful channel copy.

## Design

### Data model (in `Home.razor` `@code`)

```csharp
enum Platform { YouTube, TikTok, Facebook, Instagram, Threads, GitHub, Email }

record ChannelLink(string Name, string Tagline, string Url, bool IsNew = false);
```

Static per-platform lists; names, taglines and URLs carried over verbatim from the current
markup (URLs as single-`@` C# strings). Platform metadata: accent colour + glyph badge
(▶ ♪ f ◎ @ `</>` ✉), matching mockup A.

New YouTube entries:

| Channel | Tagline (proposed — partner may override) | URL |
|---|---|---|
| HK Studio EN | Same chaos, new language. | `https://www.youtube.com/@HKStudioEN` |
| HK Studio ZH | 还是熟悉的味道。 | `https://www.youtube.com/@HKStudioZH` |

Both handles verified reachable (HTTP 200) on 2026-12-23.

### Visual system

- Tokens as CSS custom properties: base `#07070f`, card `rgba(13,13,22,.72)`, border
  `rgba(255,255,255,.1)`, text `#f2f2f8`, muted `#a8a8bc`. Platform accents: YouTube
  `#ff0033`, TikTok `#25f4ee`, Facebook `#1877f2`, Instagram `#e1306c`, Threads `#c9cdd3`,
  GitHub `#d7dde4`, Email `#ffc600` (gradient palette from `main.ts` keeps its colours).
- Card: whole card is an `<a>`; glyph badge + name + tagline + "Xem ngay" pill in the
  platform colour; hover = accent border + glow + 3 px lift; `MỚI` chip when `IsNew`.
- Hero: "HK Studio ✨" gradient text (Baloo 2 800, `clamp()` sizing) + subtitle
  "Mạng xã hội & dự án của tôi".
- Gradient canvas: keep `NeatGradient`, retune toward the mockup (dark `backgroundColor`,
  slower, calmer) so card text stays readable.
- Motion: hover transitions and slow gradient drift only; `prefers-reduced-motion` disables
  both.
- Accessibility: visible focus on every interactive element; keep the existing collapse
  a11y (`aria-expanded`, collapsed content hidden from AT — commit 5e5cc0c).

### Structure

- Single scrolling document: hero → platform sections (collapse headers keep the current
  `ToggleSection` mechanism and `localStorage` key) → footer area.
- GitHub section: same dynamic repo list, sort controls and pagination, restyled to the
  dark skin; error/warning states keep their current messaging.
- Donate floating pill: kept, fixed bottom-right.

### Styling stack

- Replace the Bootstrap + Tailwind mix with **pure Tailwind (`tw:` prefix) + one small
  custom CSS layer** for tokens and glass effects. Remove the `bootstrap` CSS import from
  `style.css` and the `bootstrap.bundle` JS import from `main.ts` **after** grepping to
  confirm no other file uses Bootstrap classes (currently only `Home.razor` does).
- Fonts self-hosted via `@fontsource/baloo-2` + `@fontsource/be-vietnam-pro` (Vietnamese
  subsets) — no runtime Google Fonts dependency.

## Constraints

- Blazor WebAssembly (.NET 9) + Vite + Tailwind v4 (`tw:` prefix); static GitHub Pages host.
- UI text stays Vietnamese (button labels "Xem ngay", section names).
- No test project exists; verification = `dotnet build` + `npm run build` + manual browser
  check (toggling, persistence, every link, mobile widths, reduced motion).

## Builder's Calls

- Font self-hosting via @fontsource rather than the Google Fonts CDN.
- NeatGradient tuning values (starting point: dark `backgroundColor`, lower speed and
  saturation) — iterate until it matches mockup A.
- Data lists stay in `Home.razor` `@code` (single consumer); extract to a separate model
  file only if the page outgrows ~400 lines.
- jQuery import stays as-is (out of scope).
- Existing `@@`-style URLs in untouched code paths are normalised to C# data as a side
  effect of the refactor; rendered output must be byte-identical for old links.
