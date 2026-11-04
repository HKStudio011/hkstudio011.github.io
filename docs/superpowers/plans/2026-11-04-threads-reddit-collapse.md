# Threads/Reddit Sections + Collapsible Groups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Threads and Reddit social groups and make every top-level home-page section collapsible with persisted state.

**Architecture:** Blazor component state (`HashSet<string>` of expanded section ids) drives CSS classes. A CSS grid `0fr → 1fr` transition animates height without JavaScript. Expanded ids persist as a JSON array in `localStorage`; no new dependencies.

**Tech Stack:** Blazor WebAssembly (.NET 10), Bootstrap 5 cards/buttons, Tailwind `tw:` utilities, Razor single-file component.

**Spec:** `docs/superpowers/specs/2026-11-04-threads-reddit-collapse-design.md`

**No test project exists in this repo; verification is via `dotnet build` plus manual browser checks.**

## Global Constraints

- In Razor markup every `@` inside a URL must be written `@@` (e.g. `https://www.threads.com/@@hkstudio011`).
- Keep existing Tailwind `tw:` prefix and Bootstrap 5 card/button styles.
- UI text stays Vietnamese, matching the existing `Xem ngay` pattern.
- All changes live in `User Site/Pages/Home.razor` plus the two docs in this repo.
- Section ids: `youtube`, `tiktok`, `facebook`, `instagram`, `x`, `threads`, `reddit`, `github`, `email`.
- `localStorage` key: `hk-expanded-sections`; value is a JSON string array.
- First visit defaults to only `youtube` expanded; a stored empty array means all collapsed.
- No changes to GitHub fetching, sorting or pagination logic.
- No new packages or JS libraries.

## Review Focus

- **Threads URLs contain `@`** — written as `@@` in Razor; rendered `href` must show a single `@`. A missing escape breaks the build or the link.
- **Missing storage key vs stored empty array** — missing key keeps the YouTube default; `[]` must collapse everything and stay collapsed after reload.
- **Malformed or blocked `localStorage`** — JSON parse/JS interop failures must be swallowed so the page still renders and toggles.
- **GitHub content inside the collapsible wrapper** — repos still load while collapsed; sort and pagination still work after expanding.
- **First paint before restore** — the page renders defaults, then applies stored state after first render; after hydration the visible state must match storage.

---

## File Structure

| File | Action | Responsibility |
|------|--------|----------------|
| `User Site/Pages/Home.razor` | Modify | Collapsible state, CSS, section wrappers, Threads/Reddit groups |
| `docs/superpowers/specs/2026-11-04-threads-reddit-collapse-design.md` | Already created | Approved design |
| `docs/superpowers/plans/2026-11-04-threads-reddit-collapse.md` | Create | This plan |

---

### Task 1: Collapsible Infrastructure + YouTube Section

**Files:**
- Modify: `User Site/Pages/Home.razor`

**Interfaces:**
- Produces: `bool IsExpanded(string sectionId)`, `Task ToggleSection(string sectionId)`, `HashSet<string> _expandedSections`, and CSS classes `.section-toggle`, `.section-chevron`, `.section-body`, `.section-body-inner`.
- Produces: section markup contract — header button inside the existing `<h2>`, body wrapped in `<div class="section-body ..." id="{id}-body"><div class="section-body-inner">…</div></div>`.

- [ ] **Step 1: Add collapse styles to the existing `<style>` block**

Append these rules after the `.donate-btn` rule (before `</style>`):

```css
.section-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    width: 100%;
    padding: 0;
    background: transparent;
    border: 0;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
}
.section-toggle:focus-visible {
    outline: 2px solid #7c3aed;
    outline-offset: 4px;
    border-radius: 4px;
}
.section-chevron {
    display: inline-block;
    font-size: 1.25rem;
    transition: transform .2s ease;
}
.section-chevron.open {
    transform: rotate(180deg);
}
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
.section-body-inner {
    min-height: 0;
    overflow: hidden;
}
```

- [ ] **Step 2: Add state and persistence to the `@code` block**

Add these members next to the existing fields:

```csharp
private const string ExpandedSectionsStorageKey = "hk-expanded-sections";

private static readonly HashSet<string> ValidSectionIds = new()
{
    "youtube", "tiktok", "facebook", "instagram", "x", "threads", "reddit", "github", "email"
};

private readonly HashSet<string> _expandedSections = new() { "youtube" };

private bool IsExpanded(string sectionId) => _expandedSections.Contains(sectionId);

private string AriaExpanded(string sectionId) => IsExpanded(sectionId) ? "true" : "false";

private async Task ToggleSection(string sectionId)
{
    if (!_expandedSections.Remove(sectionId))
        _expandedSections.Add(sectionId);

    try
    {
        var json = System.Text.Json.JsonSerializer.Serialize(_expandedSections.ToArray());
        await JS.InvokeVoidAsync("localStorage.setItem", ExpandedSectionsStorageKey, json);
    }
    catch
    {
        // localStorage unavailable — toggling still works for this session.
    }
}

protected override async Task OnAfterRenderAsync(bool firstRender)
{
    if (!firstRender)
        return;

    try
    {
        var stored = await JS.InvokeAsync<string?>("localStorage.getItem", ExpandedSectionsStorageKey);
        if (stored is null)
            return;

        var ids = System.Text.Json.JsonSerializer.Deserialize<string[]>(stored);
        if (ids is null)
            return;

        _expandedSections.Clear();
        foreach (var id in ids.Where(ValidSectionIds.Contains))
            _expandedSections.Add(id);

        await InvokeAsync(StateHasChanged);
    }
    catch
    {
        // localStorage unavailable or malformed — keep defaults.
    }
}
```

- [ ] **Step 3: Convert the YouTube section**

Replace the current YouTube header and grid opening/closing with the structure below, keeping every card unchanged:

```razor
<h2 class="tw:text-2xl tw:!font-bold tw:!text-white tw:!mb-6 d-flex align-items-center">
    <button type="button" class="section-toggle" @onclick='() => ToggleSection("youtube")'
            aria-expanded="@AriaExpanded("youtube")" aria-controls="youtube-body">
        <span>▶️ YouTube</span>
        <span class="section-chevron @(IsExpanded("youtube") ? "open" : "")" aria-hidden="true">▾</span>
    </button>
</h2>
<div class="section-body @(IsExpanded("youtube") ? "open" : "")" id="youtube-body">
    <div class="section-body-inner">
        <div class="row g-4">
            <!-- existing cards stay unchanged -->
        </div>
    </div>
</div>
```

- [ ] **Step 4: Build**

Run: `dotnet build "User Site/User Site.csproj" -nologo`
Expected: `Build succeeded` with `0 Error(s)`.

- [ ] **Step 5: Verify collapse, defaults and storage handling in the browser**

Run: `dotnet run --project "User Site/User Site.csproj" --launch-profile http` and open `http://localhost:5027`.

- Delete `hk-expanded-sections` in DevTools → reload: only YouTube is expanded.
- Collapse YouTube → reload: YouTube stays collapsed.
- Set `localStorage.setItem('hk-expanded-sections', '[]')` → reload: all converted sections collapsed.
- Set `localStorage.setItem('hk-expanded-sections', 'not-json')` → reload: page renders, YouTube expanded, no unhandled error in console.

- [ ] **Step 6: Commit**

```bash
git add "User Site/Pages/Home.razor"
git commit -m "feat: add collapsible section infrastructure and YouTube toggle"
```

---

### Task 2: Convert TikTok, Facebook, Instagram and X Sections

**Files:**
- Modify: `User Site/Pages/Home.razor`

**Interfaces:**
- Consumes: `IsExpanded`, `ToggleSection` and the section markup contract from Task 1.
- Produces: ids `tiktok`, `facebook`, `instagram`, `x` following the same contract.

- [ ] **Step 1: Convert the TikTok section**

Use id `tiktok`, header text `🎵 TikTok`, and wrap the existing `row g-4` in the Task 1 body structure.

- [ ] **Step 2: Convert the Facebook section**

Use id `facebook`, header text `👍 Facebook`.

- [ ] **Step 3: Convert the Instagram section**

Use id `instagram`, header text `📸 Instagram`.

- [ ] **Step 4: Convert the X (Twitter) section**

Use id `x`, header text `🐦 X (Twitter)`.

- [ ] **Step 5: Build**

Run: `dotnet build "User Site/User Site.csproj" -nologo`
Expected: `Build succeeded` with `0 Error(s)`.

- [ ] **Step 6: Spot-check in the browser**

Reload `http://localhost:5027`; each of the four headers expands/collapses its cards, chevron rotates, and the state survives a reload.

- [ ] **Step 7: Commit**

```bash
git add "User Site/Pages/Home.razor"
git commit -m "feat: make TikTok, Facebook, Instagram and X sections collapsible"
```

---

### Task 3: Convert GitHub and Email Sections

**Files:**
- Modify: `User Site/Pages/Home.razor`

**Interfaces:**
- Consumes: `IsExpanded`, `ToggleSection` and the section markup contract from Task 1.
- Produces: ids `github`, `email` following the same contract.

- [ ] **Step 1: Convert the GitHub section**

Use id `github`, header text `💻 GitHub`. Wrap **everything after the header inside the GitHub container** — the static org card row, the error alert branch, sort controls, loading state, repo grid and pagination — in one `.section-body` / `.section-body-inner` pair. Do not move or edit any `@if`/`else`/`foreach` blocks; only add the two wrapper divs around them.

- [ ] **Step 2: Convert the Email section**

Use id `email`, header text `📧 Email`, and wrap the existing single-card `row g-4`.

- [ ] **Step 3: Build**

Run: `dotnet build "User Site/User Site.csproj" -nologo`
Expected: `Build succeeded` with `0 Error(s)`.

- [ ] **Step 4: Verify GitHub still works inside the wrapper**

Reload the page, expand GitHub, then: repos render, `Updated`/`Stars` sorting toggles, and `Next`/`Prev` pagination changes pages. Collapse and re-expand while loading; no console errors.

- [ ] **Step 5: Commit**

```bash
git add "User Site/Pages/Home.razor"
git commit -m "feat: make GitHub and Email sections collapsible"
```

---

### Task 4: Add Threads and Reddit Groups

**Files:**
- Modify: `User Site/Pages/Home.razor`

**Interfaces:**
- Consumes: `IsExpanded`, `ToggleSection` and the section markup contract from Task 1.
- Produces: ids `threads` and `reddit`, inserted after the X section and before the GitHub section.

- [ ] **Step 1: Add the Threads section**

Insert before the GitHub `container my-5`. Header: `🧵 Threads`, id `threads`, buttons use `btn btn-sm btn-outline-dark tw:mt-3 tw:hover:bg-gray-800 tw:hover:text-white` with label `🧵 Xem ngay`.

Card order, titles and descriptions copy the existing YouTube group. URLs:

| Card title | URL |
|---|---|
| 💻 HK Studio | `https://www.threads.com/@@hkstudio011` |
| 🎵 [HK] Không Biết Làm Nhạc | `https://www.threads.com/@@hkkhongbietlamnhac` |
| 🎬 [HK] Không Animation Lắm Đâu | `https://www.threads.com/@@hktkhonganimationlamdau` |
| 🎙️ [HK] Mì Gói Cuối Tháng | `https://www.threads.com/@@hkmigoicuoithang` |
| 🎮 [HK] Gà Gamer | `https://www.threads.com/@@hkgagamer` |

- [ ] **Step 2: Add the Reddit section**

Insert directly after Threads, still before GitHub. Header: `👽 Reddit`, id `reddit`, buttons use `btn btn-sm btn-outline-danger tw:mt-3 tw:hover:bg-red-600 tw:hover:text-white` with label `👽 Xem ngay`.

Card order, titles and descriptions copy the existing YouTube group. URLs (no `@`, so no escaping needed):

| Card title | URL |
|---|---|
| 💻 HK Studio | `https://www.reddit.com/user/FrequentValue9237/` |
| 🎵 [HK] Không Biết Làm Nhạc | `https://www.reddit.com/user/hkkhongbietlamnhac/` |
| 🎬 [HK] Không Animation Lắm Đâu | `https://www.reddit.com/user/hkkanld/` |
| 🎙️ [HK] Mì Gói Cuối Tháng | `https://www.reddit.com/user/hkmigoicuoithang/` |
| 🎮 [HK] Gà Gamer | `https://www.reddit.com/user/hkgagamer/` |

All ten links keep `target="_blank" rel="noopener noreferrer"`.

- [ ] **Step 3: Build**

Run: `dotnet build "User Site/User Site.csproj" -nologo`
Expected: `Build succeeded` with `0 Error(s)`.

- [ ] **Step 4: Verify links and escaping**

Reload the page, expand Threads, and copy each link address: every rendered Threads `href` must contain a single `@` followed by the handle. Click each Threads and Reddit link once.

- [ ] **Step 5: Commit**

```bash
git add "User Site/Pages/Home.razor"
git commit -m "feat: add Threads and Reddit social sections"
```

---

### Task 5: Full Regression Verification

**Files:**
- Verify: `User Site/Pages/Home.razor`

**Interfaces:**
- Consumes: everything from Tasks 1–4.

- [ ] **Step 1: Build Release**

Run: `dotnet build "User Site/User Site.csproj" -c Release -nologo`
Expected: `Build succeeded` with `0 Error(s)`.

- [ ] **Step 2: Run through the full browser checklist**

Run: `dotnet run --project "User Site/User Site.csproj" --launch-profile http` and open `http://localhost:5027`.

- Fresh storage: only YouTube expanded; all nine sections have a working header toggle and rotating chevron.
- Open Threads + Reddit, reload: both remain open.
- Set storage to `[]`, reload: all nine collapsed; reopening one persists.
- Set storage to `not-json`, reload: defaults apply, no console errors.
- `aria-expanded` on every toggle reads exactly `"true"` or `"false"` in both states.
- Collapsed sections: Tab never lands on a link inside them and `visibility` is `hidden` once the collapse animation ends; expanding restores focusability.
- Expand GitHub: static org card, repo cards, sorting and pagination all work.
- Threads `href`s render one `@` each; all ten new links open the correct profile.
- No errors in the browser console.

- [ ] **Step 3: Commit any fixes**

If verification required changes, commit them with a `fix:` message; otherwise no commit.

---

## Self-Review

- **Spec coverage:** Threads/Reddit groups (Task 4), collapsible sections (Tasks 1–3), default state and persistence (Task 1), animation and chevron (Task 1), `@@` escaping (Global Constraints + Task 4), verification (Task 5). All spec sections are covered.
- **Step scan:** Every step names exact ids, classes, URLs, commands or expected output; no TBD or "handle edge cases" lines.
- **Type consistency:** `IsExpanded`/`ToggleSection` names and signatures are identical across all tasks; section ids match the spec list.
- **Review Focus:** Each listed failure mode has a manual check in Task 1, 3, 4 or 5.
- **Proportion:** The plan stays close to the spec's size and omits card bodies the implementer copies from existing markup.
