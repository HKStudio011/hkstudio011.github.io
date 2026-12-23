# Neon Deck Home Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the home page as a data-driven "Neon Deck" layout (dark glass cards over a calm animated gradient), add the HKStudioEN / HKStudioZH YouTube channels, and retire Bootstrap.

**Architecture:** Channel data lives in C# records inside `Home.razor`'s `@code`, rendered by one `@foreach` over a static section list; visuals live in a new `neon-deck.css` (design tokens + components) pulled in through the existing Vite/Tailwind pipeline; the `@firecms/neat` canvas becomes a fixed, retuned background.

**Tech Stack:** Blazor WebAssembly (.NET 9), Vite 7 + Tailwind v4 (`tw:` prefix), @firecms/neat, @fontsource (Baloo 2, Be Vietnam Pro).

**Spec:** `docs/superpowers/specs/2026-12-23-home-redesign-neon-deck-design.md`

## Global Constraints

- UI text stays Vietnamese; CTA label `Xem ngay`; section order: YouTube, TikTok, Facebook, Instagram, Threads, GitHub, Email.
- Section ids (`youtube`, `tiktok`, `facebook`, `instagram`, `threads`, `github`, `email`), body ids (`<id>-body`), and the localStorage key `hk-expanded-sections` are UNCHANGED — existing saved state must keep working.
- Every social link keeps `target="_blank" rel="noopener noreferrer"`.
- URLs live in C# string data and use a single `@` (no Razor `@@` escaping — data is not markup).
- The Threads handle for "[HK] Không Animation Lắm Đâu" is `hktkhonganimationlamdau` — the real account (verified via og:title 2026-12-23). Do NOT "fix" it.
- Preserved as-is: `GitHubService` + repo sort/pagination/error logic, Donate button, collapse a11y (`aria-expanded`, collapsed content hidden from AT), the inline module script importing `/js/assets/main.js`, jQuery import.
- No test project exists (spec). Verification per task: `dotnet build "User Site.sln"` (repo root) + `Set-Location "User Site\vite-project"; npm run build` + the manual checks listed in each task.
- One commit per task, conventional style (`feat:` / `chore:` / `fix:`).

## Review Focus

Failure modes the spec implies but no single task's build proves — each is pinned to a check below:

1. **Stale localStorage** — a returning visitor's saved expanded-ids must still map onto the new sections. → Task 2, manual check M4.
2. **Single-`@` regression** — rendered hrefs must be `youtube.com/@hkstudio011`, not `@@`. → Task 2, grep check G2 + devtools spot check.
3. **GitHub API failure** — the error card (incl. the 403 rate-limit hint) must still render, dark-skinned, with a working direct link. → Task 2, manual check M5.
4. **Reduced motion** — the canvas must not animate; static fallback instead. → Task 3.
5. **Mobile scroll/overflow** — after removing the `h-screen` lock, the document scrolls once, no horizontal overflow, Donate reachable. → Task 5.
6. **Collapsed-content a11y** — Tab must skip collapsed sections (commit 5e5cc0c behaviour). → Task 5.

## File Structure

- Create `User Site/vite-project/src/neon-deck.css` — tokens, `nd-*` components, restyled `section-toggle`/`section-chevron`/`section-body`/`section-body-inner`, `nd-donate`, reduced-motion rules. One responsibility: the Neon Deck visual layer.
- Modify `User Site/vite-project/src/style.css` — drop Bootstrap import, add @fontsource imports, import `neon-deck.css`.
- Modify `User Site/vite-project/package.json` — add `@fontsource/baloo-2`, `@fontsource/be-vietnam-pro`; remove `bootstrap` (Task 4).
- Modify `User Site/vite-project/src/main.ts` — drop `bootstrap.bundle` import, retune `NeatConfig`, reduced-motion guard.
- Rewrite `User Site/Pages/Home.razor` — data model + loop markup + preserved GitHub/collapse `@code`.
- Modify `User Site/wwwroot/css/app.css` — font-family swap (Task 1); height/scroll fix (Task 2).
- Untouched: `GitHubService.cs`, `Models/`, `MainLayout.razor`, `wwwroot/index.html`, deploy workflow, `tailwind.config.js`, `vite.config.js`.

---

### Task 1: Fonts + design-token CSS layer (additive; site keeps working)

**Files:**
- Modify: `User Site/vite-project/package.json`
- Modify: `User Site/vite-project/src/style.css`
- Modify: `User Site/vite-project/vite.config.js` (font assets — see Step 3)
- Create: `User Site/vite-project/src/neon-deck.css`
- Modify: `User Site/wwwroot/css/app.css` (font-family line only)

**Interfaces:**
- Consumes: nothing (first task).
- Produces (Task 2's markup depends on these EXACT names):
  - CSS custom properties on `:root`: `--nd-base: #07070f`, `--nd-card: rgba(13,13,22,.72)`, `--nd-border: rgba(255,255,255,.1)`, `--nd-text: #f2f2f8`, `--nd-muted: #a8a8bc`, `--nd-radius: 16px`. Per-element accents are set inline by markup as `--nd-acc` (accent) and `--nd-on` (text on accent).
  - Classes: `.nd-page`, `.nd-wrap`, `.nd-hero`, `.nd-hero-title`, `.nd-hero-sub`, `.nd-section`, `.nd-grid`, `.nd-card`, `.nd-card-badge`, `.nd-card-name`, `.nd-card-tag`, `.nd-card-cta`, `.nd-new`, `.nd-donate`, `.nd-section-title`; plus restyled `.section-toggle`, `.section-chevron`, `.section-chevron.open`, `.section-body`, `.section-body.open`, `.section-body-inner` (same behaviour classes as today).
  - Font families: `'Baloo 2'` (display), `'Be Vietnam Pro'` (body).

- [ ] **Step 1: Install font packages**

Run: `Set-Location "User Site\vite-project"; npm install @fontsource/baloo-2 @fontsource/be-vietnam-pro`
Expected: install succeeds; both appear in `package.json` dependencies.

- [ ] **Step 2: Wire imports in `style.css`**

Final file content (replace existing):

```css
@config "../tailwind.config.js";
@import "@fontsource/baloo-2/600.css";
@import "@fontsource/baloo-2/700.css";
@import "@fontsource/baloo-2/800.css";
@import "@fontsource/be-vietnam-pro/300.css";
@import "@fontsource/be-vietnam-pro/400.css";
@import "@fontsource/be-vietnam-pro/500.css";
@import "@fontsource/be-vietnam-pro/600.css";
@import "@fontsource/be-vietnam-pro/700.css";
@import "tailwindcss" prefix(tw);
@import "./custom-scroll.css";
@import "./neon-deck.css";
```

(The Bootstrap import is removed here already; Task 4 removes the npm package + JS import. If removing the CSS import before the markup rewrite makes the page look broken, that is expected and temporary — the page is rebuilt in Task 2.)

- [ ] **Step 3: Fix `vite.config.js` asset naming (REQUIRED before fonts exist)**

The current `rollupOptions.output.assetFileNames: 'assets/style.css'` has no `[hash]`/`[name]` placeholders — the moment @fontsource adds `.woff2` assets, every asset would be emitted under that one filename and clobber the CSS. Replace it with:

```js
assetFileNames: (assetInfo) =>
  assetInfo.name.endsWith('.css') ? 'assets/style.css' : 'assets/[name]-[hash][extname]'
```

Everything else in `vite.config.js` stays.

- [ ] **Step 4: Create `neon-deck.css`**

Plain CSS (no Tailwind directives). Contents, in order:

1. `:root` tokens exactly as listed in Interfaces.
2. Base: `body { background: var(--nd-base); color: var(--nd-text); font-family: 'Be Vietnam Pro', system-ui, sans-serif; }`; `#gradient { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; }` (canvas positioning lives here so markup stays clean).
3. Layout: `.nd-page { position: relative; min-height: 100vh; }`; `.nd-wrap { position: relative; z-index: 1; max-width: 1060px; margin: 0 auto; padding: 0 20px 140px; }`.
4. Hero: `.nd-hero { text-align: center; padding: 72px 0 44px; }`; `.nd-hero-title { font-family: 'Baloo 2', cursive; font-weight: 800; font-size: clamp(3rem, 9vw, 6rem); line-height: 1.02; margin: 0; background: linear-gradient(92deg, #FF5772 10%, #8B6AE6 45%, #4CB4BB 80%); -webkit-background-clip: text; background-clip: text; color: transparent; }`; `.nd-hero-sub { margin: 10px 0 0; color: var(--nd-muted); font-weight: 300; }`.
5. Sections: `.nd-section { margin: 0 0 14px; border-radius: 18px; background: rgba(255,255,255,.035); border: 1px solid var(--nd-border); }`; `.nd-section-title { font-family: 'Baloo 2', cursive; font-weight: 700; font-size: 1.25rem; }`; `.nd-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 14px; padding: 4px 16px 18px; }`.
6. Cards: `.nd-card { display: block; text-decoration: none; padding: 18px; border-radius: var(--nd-radius); background: var(--nd-card); border: 1px solid var(--nd-border); transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease; }`; hover/focus-visible: `transform: translateY(-3px); border-color: var(--nd-acc); box-shadow: 0 6px 28px -6px color-mix(in srgb, var(--nd-acc) 55%, transparent);`; `.nd-card-badge { flex: none; width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: var(--nd-acc); color: var(--nd-on); font-weight: 700; }`; `.nd-card-name { font-family: 'Baloo 2', cursive; font-weight: 700; font-size: 1.02rem; }`; `.nd-card-tag { margin: 10px 0 14px; color: var(--nd-muted); font-size: .88rem; font-weight: 300; line-height: 1.5; }`; `.nd-card-cta { display: inline-block; font-weight: 600; font-size: .85rem; color: var(--nd-on); background: var(--nd-acc); border-radius: 999px; padding: 7px 16px; }`; `.nd-new { font: 800 9px/1 'Be Vietnam Pro'; letter-spacing: .08em; color: #0a0a12; background: #FFC600; border-radius: 999px; padding: 4px 7px; }`.
7. Collapse behaviour classes — port the current rules from `Home.razor`'s `<style>` block verbatim (`.section-toggle`, `.section-toggle:focus-visible`, `.section-chevron`, `.section-chevron.open`, `.section-body`, `.section-body.open`, `.section-body-inner`, `@keyframes heartbeat`), recoloured for dark (toggle text `var(--nd-text)`, chevron `var(--nd-muted)`).
8. Donate: `.nd-donate` — port the current `.donate-btn` gradient/heartbeat styles; `position: fixed; right: 18px; bottom: 18px; z-index: 500;`.
9. `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }` (canvas guard is Task 3).

- [ ] **Step 5: Swap body font in `app.css`**

Change the `html, body` rule's `font-family` to `'Be Vietnam Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif`. (Leave everything else in app.css alone for now.)

- [ ] **Step 6: Build + verify**

Run: `Set-Location "User Site\vite-project"; npm run build`
Expected: build succeeds; `wwwroot/js/assets/style.css` contains `Baloo+2` / `Be+Vietnam+Pro` font-face rules (grep for `fontsource` or the family names).
Run from repo root: `dotnet build "User Site.sln"` — Expected: build succeeds (razor untouched).

- [ ] **Step 7: Commit**

```bash
git add "User Site/vite-project/package.json" "User Site/vite-project/package-lock.json" "User Site/vite-project/src/style.css" "User Site/vite-project/src/neon-deck.css" "User Site/vite-project/vite.config.js" "User Site/wwwroot/css/app.css"
git commit -m "feat: add Neon Deck design tokens, fonts and CSS layer"
```

---

### Task 2: Rewrite `Home.razor` — data-driven Neon Deck markup + 2 new channels

**Files:**
- Modify (full rewrite of markup + `@code` additions): `User Site/Pages/Home.razor` (927 lines → target ≈ 400)
- Modify: `User Site/wwwroot/css/app.css` (scroll fix)

**Interfaces:**
- Consumes: Task 1 classes/tokens (`nd-*`, `section-*`, `--nd-acc`, `--nd-on`); `GitHubService.GetPageAsync(string sortBy, string direction, int page, int pageSize)` returning `(List<RepoInfo> Repos, int TotalPages)`; `RepoInfo` fields `Name, Description, HtmlUrl, Language, StargazersCount, UpdatedAt`.
- Produces (no later task depends on these names beyond markup already fixed): `record ChannelLink(string Name, string Tagline, string Url, bool IsNew = false)`, `record SocialSection(string Id, string Label, string Glyph, string Accent, string OnAccent, IReadOnlyList<ChannelLink> Channels)`, `static readonly List<SocialSection> Sections`.

- [ ] **Step 1: `@code` — add the data model, keep all existing logic**

Keep VERBATIM (do not rewrite): `ExpandedSectionsStorageKey`, `ValidSectionIds`, `_expandedSections`, `IsExpanded`, `AriaExpanded`, `ToggleSection`, `OnAfterRenderAsync`, `OnInitializedAsync`, `SortBy`, `GoToPage`, `LoadPageAsync`, `_repos/_currentPage/_totalPages/_loading/_gitHubError/_errorCode/_sortBy/_direction`, the `GitHubService` inject.

Add to `@code`:

```csharp
record ChannelLink(string Name, string Tagline, string Url, bool IsNew = false);

record SocialSection(string Id, string Label, string Glyph, string Accent, string OnAccent,
    IReadOnlyList<ChannelLink> Channels);
```

`Sections` static list, in this order — youtube, tiktok, facebook, instagram, threads, email — with the EXACT data below (names carry no leading emoji; the badge glyph carries platform identity; taglines verbatim from the current page):

| Id | Label | Glyph | Accent | OnAccent |
|---|---|---|---|---|
| youtube | YouTube | ▶ | #ff0033 | #ffffff |
| tiktok | TikTok | ♪ | #25f4ee | #07070f |
| facebook | Facebook | f | #1877f2 | #ffffff |
| instagram | Instagram | ◎ | #e1306c | #ffffff |
| threads | Threads | @ | #c9cdd3 | #07070f |
| email | Email | ✉ | #ffc600 | #07070f |

Channels per section (URLs single-`@`, C# strings):

- **youtube** (7): HK Studio / "Thứ bạn cần, tôi không có. Thứ tôi có, bạn không cần" / `https://www.youtube.com/@hkstudio011`; [HK] Không Biết Làm Nhạc / "Không có gì hay ho để xem đâu" / `.../@hkkhongbietlamnhac`; [HK] Không Animation Lắm Đâu / "Animation là gì? Có ăn được không?" / `.../@hkkhonganimationlamdau`; [HK] Mì Gói Cuối Tháng / "Lại mì à?! Ngán lắm rồi!" / `.../@hkmigoicuoithang`; [HK] Gà Gamer / "Kỹ năng có hạn, tự tin có thừa. Chơi mãi vẫn gà." / `.../@hkgagamer`; **HK Studio EN** / "Same chaos, new language." / `https://www.youtube.com/@HKStudioEN` / IsNew; **HK Studio ZH** / "还是熟悉的味道。" / `https://www.youtube.com/@HKStudioZH` / IsNew.
- **tiktok** (5): same five names/taglines as youtube 1–5, hosts `https://www.tiktok.com/@` + `hkstudio011`, `hkkhongbietlamnhac`, `hkkhonganimationlamdau`, `hkmigoicuoithang`, `hkgagamer`.
- **facebook** (5): same five names/taglines; URLs `https://www.facebook.com/profile.php?id=` + `61582073654766`, `61592108753348`, `61591578946070`, `61582660790647`, `61582186600305` (in that channel order).
- **instagram** (5): same five names/taglines; `https://www.instagram.com/` + the five handles above.
- **threads** (5): same five names/taglines; `https://www.threads.com/@` + `hkstudio011`, `hkkhongbietlamnhac`, **`hktkhonganimationlamdau`** (real handle — keep the `t`), `hkmigoicuoithang`, `hkgagamer`.
- **email** (1): name "Liên hệ qua Email"; tagline "Bạn có thể gửi email trực tiếp cho tôi qua địa chỉ: hkstudioentertainment@gmail.com"; url `mailto:hkstudioentertainment@gmail.com`.

GitHub is NOT in `Sections` — it keeps its custom markup (Step 3).

- [ ] **Step 2: Markup — page shell + loop**

Replace the whole markup with this structure (Tailwind `tw:` utilities for one-off spacing; component visuals from `neon-deck.css`; the old `<style>` block is DELETED — its rules now live in neon-deck.css):

```razor
<PageTitle>HK Studio</PageTitle>

<div class="nd-page">
    <canvas id="gradient" aria-hidden="true"></canvas>
    <div class="nd-wrap">
        <header class="nd-hero">
            <h1 class="nd-hero-title">HK Studio ✨</h1>
            <p class="nd-hero-sub">Mạng xã hội &amp; dự án của tôi</p>
        </header>

        @foreach (var section in Sections)
        {
            <div class="nd-section" style="--nd-acc: @section.Accent; --nd-on: @section.OnAccent">
                <h2 class="tw:m-0">
                    <button type="button" class="section-toggle" @onclick='() => ToggleSection(section.Id)'
                            aria-expanded="@AriaExpanded(section.Id)" aria-controls="@($"{section.Id}-body")">
                        <span class="nd-card-badge" aria-hidden="true">@section.Glyph</span>
                        <span class="nd-section-title">@section.Label</span>
                        <span class="nd-count">@section.Channels.Count</span>
                        <span class="section-chevron @(IsExpanded(section.Id) ? "open" : "")" aria-hidden="true">▾</span>
                    </button>
                </h2>
                <div class="section-body @(IsExpanded(section.Id) ? "open" : "")" id="@($"{section.Id}-body")">
                    <div class="section-body-inner">
                        <div class="nd-grid">
                            @foreach (var ch in section.Channels)
                            {
                                <a class="nd-card" href="@ch.Url"
                                   target="@(ch.Url.StartsWith("mailto:") ? null : "_blank")"
                                   rel="@(ch.Url.StartsWith("mailto:") ? null : "noopener noreferrer")">
                                    <div class="tw:flex tw:items-center tw:gap-3">
                                        <span class="nd-card-badge" aria-hidden="true">@section.Glyph</span>
                                        <span class="nd-card-name">@ch.Name</span>
                                        @if (ch.IsNew) { <span class="nd-new">MỚI</span> }
                                    </div>
                                    <p class="nd-card-tag">@ch.Tagline</p>
                                    <span class="nd-card-cta">Xem ngay</span>
                                </a>
                            }
                        </div>
                    </div>
                </div>
            </div>
        }

        <!-- GitHub section: same toggle mechanism, id "github", custom body (Step 3) -->

        <footer class="nd-footer">
            <a href="mailto:hkstudioentertainment@gmail.com">hkstudioentertainment@gmail.com</a>
        </footer>

        <!-- Donate link (Step 4) -->
    </div>
</div>

<script type="module">
    import { $, testViteLibrary, initNeatGradient } from '/js/assets/main.js';
    $(document).ready(function () {
        testViteLibrary();
        initNeatGradient();
    });
</script>
```

Notes for the implementer:
- The email card needs no special markup: the conditional `target`/`rel` attributes above already omit them for `mailto:` (Razor drops an attribute whose value is null).
- `.nd-count` (small muted count chip after the section title): add to neon-deck.css (`margin-left: auto; color: var(--nd-muted); font-size: .85rem; font-weight: 300;`).
- Footer CSS (one muted line, spec's "footer area"): `.nd-footer { margin-top: 40px; text-align: center; font-size: .85rem; } .nd-footer a { color: var(--nd-muted); text-decoration: none; } .nd-footer a:hover { color: var(--nd-text); }`.
- The old root `tw:w-screen tw:h-screen tw:overflow-hidden` wrapper, the old black panel, the old hero and the `🌐 Mạng xã hội & dự án` h1 are REMOVED.
- Keep the inline `<script type="module">` block exactly as shown (same import path, same calls).

- [ ] **Step 3: Markup — GitHub section (custom, logic unchanged)**

Same `.nd-section` + `section-toggle` shell with id `github`, label "GitHub", glyph `</>`, accent `#d7dde4`, on-accent `#07070f`. Body keeps the current structure and behaviour, restyled with `nd-*`/`tw:` classes only:
- Static org card: name "HK Studio", tagline "Tổng hợp Repo của tôi", link `https://github.com/HKStudio011` (`.nd-card` + `.nd-card-cta` "Xem trên GitHub").
- `@if (_gitHubError)` branch: same message texts ("Không thể tải danh sách repo", the `_errorCode` line, the 403 rate-limit hint, direct link button) — dark skin (`.nd-error` class: `border: 1px solid var(--nd-border); border-radius: var(--nd-radius); background: var(--nd-card); padding: 24px; text-align: center;` — add to neon-deck.css).
- Sort controls (Updated/Stars buttons with arrow indicators), `_loading` state ("Đang tải..."), repo card loop (name, description when present, language + stars badges, link), pagination (Prev/Next + "Page x / y") — all kept, all classes swapped to `nd-*`/`tw:` (no Bootstrap `btn`, `badge`, `d-flex`, `text-white`).
- New small CSS needed: `.nd-repo-badge` (pill, `background: rgba(255,255,255,.08)`, `color: var(--nd-text)`, `font-size: .75rem`, `padding: 4px 10px`, `border-radius: 999px`) and `.nd-btn` (small pill button, transparent bg, `1px solid var(--nd-border)`, `color: var(--nd-text)`; `.nd-btn.active` → `background: var(--nd-acc)`, `color: var(--nd-on)`; hover states) — add to neon-deck.css.

- [ ] **Step 4: Markup — Donate**

Port the current donate anchor to `.nd-donate` (fixed bottom-right, same Ko-fi URL `https://ko-fi.com/kishimahayato`, same ☕ + "Donate" content, `target="_blank" rel="noopener noreferrer"`).

- [ ] **Step 5: `app.css` scroll fix**

Replace the sizing rules:

```css
html, body { margin: 0; padding: 0; width: 100%; min-height: 100%; }
#app, .page, .content { width: 100%; min-height: 100vh; }
```

(Drops `height: 100vh` locks that prevent document scrolling. Everything else in app.css stays.)

- [ ] **Step 6: Build + deterministic checks**

Run: `dotnet build "User Site.sln"` → Expected: success, 0 errors.
Run: `Set-Location "User Site\vite-project"; npm run build` → Expected: success.

Grep checks (repo root, PowerShell):
- G1: `Select-String -Path "User Site\Pages\Home.razor" -Pattern '/@@'` → Expected: NO matches (all URLs are single-`@` C# strings).
- G2: `Select-String -Path "User Site\Pages\Home.razor" -Pattern 'youtube\.com/@'` → Expected: exactly 7 matches (5 old + 2 new).
- G3: `Select-String -Path "User Site\Pages\Home.razor" -Pattern 'hktkhonganimationlamdau'` → Expected: exactly 1 match (real Threads handle kept).
- G4: `Select-String -Path "User Site\Pages\Home.razor" -Pattern 'HKStudioEN|HKStudioZH'` → Expected: 2 matches.
- G5: `Select-String -Path "User Site\Pages\Home.razor" -Pattern 'btn|card-body|card-title|card-text|row g-|col-12|col-md|col-lg|badge bg|alert alert|d-flex|text-center|my-5|class="container'` → Expected: NO matches (Bootstrap gone from markup; note `nd-card-badge` deliberately does NOT match because the pattern requires `badge bg`).

- [ ] **Step 7: Manual browser check**

Run both watchers per AGENTS.md (`npm run watch` in vite-project, then `dotnet watch run`), open the site. Verify, in order:
- M1: 7 YouTube cards render in the table order; EN + ZH show the "MỚI" chip; hover glows red; every card is clickable.
- M2: DevTools → inspect one card per platform → rendered `href` has a SINGLE `@` (e.g. `https://www.youtube.com/@hkstudio011`, `https://www.threads.com/@hktkhonganimationlamdau`); email card href is `mailto:hkstudioentertainment@gmail.com` with no target=_blank.
- M3: Collapse/expand every section; chevron rotates; GitHub section still loads repos, sorting (Updated/Stars) and pagination work.
- M4 (stale localStorage): DevTools console → `localStorage.setItem('hk-expanded-sections', '["facebook","github"]')` → reload → only Facebook + GitHub expanded; then reset to defaults via UI.
- M5 (GitHub error): DevTools → block `api.github.com` → reload → dark error card with the Vietnamese message + working "Xem trực tiếp" link; unblock.
- M6: Donate pill visible bottom-right, hover heartbeat works.
- M7: `document.title` is "HK Studio".

- [ ] **Step 8: Commit**

```bash
git add "User Site/Pages/Home.razor" "User Site/wwwroot/css/app.css" "User Site/vite-project/src/neon-deck.css"
git commit -m "feat: rewrite home page as data-driven Neon Deck layout with EN/ZH channels"
```

---

### Task 3: Retune the gradient canvas + reduced-motion guard

**Files:**
- Modify: `User Site/vite-project/src/main.ts`

**Interfaces:**
- Consumes: `initNeatGradient()` called from Home.razor's inline script (signature unchanged); `.nd-page` from Task 1.
- Produces: unchanged exports (`initNeatGradient`, `testViteLibrary`, `$`).

- [ ] **Step 1: Retune `NeatConfig` in `main.ts`**

Starting values (iterate by eye against the mockup until card text is comfortably readable — the spec explicitly allows tuning):

```
colors: keep the five existing (#FF5772, #4CB4BB, #FFC600, #8B6AE6, #2E0EC7)
backgroundColor: "#07070f"   (was "#003FFF")
speed: 2                      (was 4)
colorSaturation: 5            (was 7)
colorBrightness: 0.8          (was 1)
highlights: 3                 (was 5)
shadows: 0                    (was 1)
grainIntensity: 0.2           (was 0.3)
everything else: unchanged
```

- [ ] **Step 2: Reduced-motion guard in `initNeatGradient`**

At the top of `initNeatGradient()`:

```ts
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("nd-static-bg");
  return;
}
```

Add to `neon-deck.css`: `.nd-static-bg #gradient { display: none; }` and `.nd-static-bg body { background: radial-gradient(60% 50% at 20% 15%, #2a1030 0%, transparent 70%), radial-gradient(50% 45% at 85% 25%, #0e2a30 0%, transparent 70%), var(--nd-base); }` — a calm static approximation of the canvas.

- [ ] **Step 3: Build + manual check**

Run: `Set-Location "User Site\vite-project"; npm run build` → success.
Manual: page background is dark and calm (compare mockup A); text readable; DevTools → Rendering → `prefers-reduced-motion: reduce` → reload → canvas hidden, static gradient shown, no animation anywhere.

- [ ] **Step 4: Commit**

```bash
git add "User Site/vite-project/src/main.ts" "User Site/vite-project/src/neon-deck.css"
git commit -m "feat: retune gradient canvas and add reduced-motion fallback"
```

---

### Task 4: Remove Bootstrap

**Files:**
- Modify: `User Site/vite-project/package.json` (via npm)
- Modify: `User Site/vite-project/src/main.ts` (drop bootstrap JS import)
- Modify: `User Site/wwwroot/css/app.css` (optional cleanup — see step 2)

**Interfaces:**
- Consumes: Task 2 proved no markup uses Bootstrap classes (check G5).
- Produces: nothing downstream.

- [ ] **Step 1: Uninstall + drop the JS import**

Run: `Set-Location "User Site\vite-project"; npm uninstall bootstrap`
Then delete the line `import 'bootstrap/dist/js/bootstrap.bundle.min.js';` from `src/main.ts`. (The CSS import was already removed in Task 1 Step 2.) Keep the jQuery import/export.

- [ ] **Step 2: Optional dead-CSS cleanup**

`app.css` still contains `.form-floating` rules referencing `var(--bs-secondary-color)` (Blazor template boilerplate, unused by any page). Deleting them is allowed; leaving them is also fine (inert). If deleted, note it in the commit message.

- [ ] **Step 3: Build + repo-wide greps**

Run: `Set-Location "User Site\vite-project"; npm run build` → success; `dotnet build "User Site.sln"` → success.
Grep: `Get-ChildItem -Recurse -Include *.razor,*.ts,*.css,*.html -Path "User Site" | Where-Object FullName -notmatch 'node_modules|wwwroot\\js' | Select-String -Pattern 'bootstrap'` → Expected: no imports/references (app.css variable names, if kept, are the only allowed residue).

- [ ] **Step 4: Manual check**

Reload the site: pixel-identical to the end of Task 3 (Bootstrap was unused by the new markup). Collapse/expand + hover still work.

- [ ] **Step 5: Commit**

```bash
git add "User Site/vite-project/package.json" "User Site/vite-project/package-lock.json" "User Site/vite-project/src/main.ts" "User Site/wwwroot/css/app.css"
git commit -m "chore: remove Bootstrap dependency"
```

---

### Task 5: Final QA against the spec + deploy sanity

**Files:**
- Modify: any file only if a check fails (fix forward, then re-run the failing check)

**Interfaces:**
- Consumes: Tasks 1–4 complete.
- Produces: the shipped page.

- [ ] **Step 1: Responsive + overflow check**

DevTools at 375×667: page scrolls top-to-bottom in ONE scroll container; no horizontal scrollbar; cards stack single-column; Donate pill reachable and not covering the last section (if it does, add bottom padding to `.nd-wrap`).

- [ ] **Step 2: Keyboard + a11y check**

Tab through the page: focus ring visible on every section toggle and card; with a section collapsed, Tab skips straight past its content (no hidden focusables); `aria-expanded` flips true/false; chevron rotates. Toggle one section, reload — state persists.

- [ ] **Step 3: Motion check**

OS-level or DevTools `prefers-reduced-motion: reduce`: no canvas animation, no hover transitions, no heartbeat.

- [ ] **Step 4: Full link sweep**

Click every link once (29 social links + GitHub repo links + email + donate): all open in a new tab, all land on the right profile/repo. Email opens the mail client (no new tab).

- [ ] **Step 5: Console + deploy sanity**

Console: no errors/warnings on load, on toggle, on GitHub load.
Run from repo root: `dotnet publish -c Release -p:UseAppHost=false` → success (this is what the GitHub Actions deploy runs).

- [ ] **Step 6: Commit (only if fixes were made)**

```bash
git add -A
git commit -m "fix: Neon Deck QA corrections"
```

If no fixes were needed: no commit; report QA pass.

---

## Post-plan

After Task 5 passes, the branch is ready for review/merge per the usual flow. The mockup (`.superpowers/brainstorm/.../design-directions-v2.html`) is the visual reference for "matches Direction A".
