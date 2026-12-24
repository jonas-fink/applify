# Docket — Brand Guidelines

Derived directly from the Docket codebase (`app/ui/globals.css`, `app/layout.tsx`, `app/ui/brand-mark.tsx`, `app/ui/auth-shell.tsx`, `app/ui/button.tsx`, `app/ui/due.ts`, and `app/mcp/`).

---

## 1. Identity & Positioning

**Docket** is a shared project board for a small team and its AI agents. Tasks, checklists, files, invites, and an archive live on one calm surface where humans and agents (Cursor, Claude, ChatGPT) read and write through the same membership boundary.

- **Name:** `Docket` (always title-cased in UI copy and prose; never all-caps or stylized).
- **One-line description:** `Shared project boards for small teams and their agents.`
- **Editorial tagline:** `One board. The whole team.`
- **Design posture:** Warm, dark-first, tactile, and understated — built around hairline borders, warm charcoal surfaces, kiln-fired terracotta accents, and crisp monospace metadata. No Jira-style chrome, no marketing hype.

### Canonical Identifiers

| Surface | Value | Source |
| :--- | :--- | :--- |
| Product name | `Docket` | `app/layout.tsx`, `app/manifest.ts` |
| Page title pattern | `Docket` / `%s · Docket` | `app/layout.tsx` |
| Package & repo slug | `docket` | `package.json`, `github.com/jonas-fink/docket` |
| Container image | `ghcr.io/jonas-fink/docket` | `.github/workflows/deploy.yml`, `docker-compose.yml` |
| Compose project & service | `docket` | `.github/workflows/deploy.yml`, `docker-compose.yml` |
| Tailscale hostname & URL | `docket` / `https://docket.tail2593e2.ts.net` | `docker-compose.yml`, `tailscale/serve.json` |
| Server config directory | `/opt/docket/` | `docker-compose.yml`, `README.md` |
| MCP server name | `docket-mcp-server` (`mcpServers.docket`) | `app/mcp/handler.ts`, `app/ui/dashboard/agent-access.tsx` |
| MCP tool prefix | `docket_*` | `app/mcp/register.ts` |
| Agent bearer key prefix | `dkt_` (`apl_` kept accepted for legacy keys) | `app/lib/api-keys.ts` |

---

## 2. Brand Mark & Icons

### Monogram Geometry

The Docket mark (`app/icon.svg` and `app/ui/brand-mark.tsx`) is a geometric split-spine **D** on a terracotta tile:

- **Grid:** `32 × 32` viewBox.
- **Tile:** Rounded square (`rx="7.5"`) filled with `--primary` (`#b5532f`) for SVG/ICO favicons and in-app marks; **full-bleed square** (`#b5532f`, no corner radius) for `apple-icon.png` and maskable PWA icons so OS masks clip cleanly with no dark corner gaps.
- **Glyph (`#ffffff` / `--primary-foreground`):**
  - Left vertical register spine: `x="8.25" y="7.5" width="3.5" height="17" rx="0.75"`
  - Breathing channel: `1.75` units (`x="11.75"` to `x="13.5"`)
  - Arched right bowl spanning `x="13.5"` to `x="24.5"`, `y="7.5"` to `y="24.5"`, with matching `0.75` corner radii at the open terminals.

The split spine references both a bound register/docket and a board column separating status from work. It stays legible down to `16 × 16` pixels on both dark and light browser chrome.

### Wordmark Lockup

Pair `<BrandMark />` with `Docket` set in **Manrope Semibold** (`font-semibold tracking-tight`) with `gap-2.5` (`10px`):

| Placement | Mark size | Wordmark size | File |
| :--- | :--- | :--- | :--- |
| Auth pages (desktop & mobile) | `size-6.5` (`26px`) | `text-base` (`16px`) | `app/ui/auth-shell.tsx` |
| Invite page card | `size-7` (`28px`, `rounded-lg`) | `text-base` (`16px`) | `app/invite/[token]/page.tsx` |
| Dashboard sidebar | `size-6` (`24px`) | `text-[0.9375rem]` (`15px`) | `app/ui/dashboard/nav.tsx` |
| Dashboard mobile top bar | `size-5.5` (`22px`) | `text-[0.9375rem]` (`15px`) | `app/ui/dashboard/shell.tsx` |

### Icon & Manifest Assets

| Asset | Purpose | Specs |
| :--- | :--- | :--- |
| `app/icon.svg` | Modern browser favicon | Vector `32×32`, rounded `#b5532f` tile |
| `app/favicon.ico` | Legacy & desktop browser favicon | Multi-resolution ICO (`16×16`, `32×32`, `48×48`) |
| `app/apple-icon.png` | iOS / macOS touch icon | `180×180` PNG, full-bleed `#b5532f` |
| `public/icon-192.png` | Web manifest / Android icon | `192×192` PNG, full-bleed `#b5532f` |
| `public/icon-512.png` | Web manifest / maskable icon | `512×512` PNG, full-bleed `#b5532f` |
| `app/manifest.ts` | Web App Manifest | `display: 'standalone'`, `#0c0b0a` background & theme |

### UI Icons

All in-app interface icons use `lucide-react` (`size-3.5` to `size-4.5`, consistent stroke weight). Do not mix icon libraries or use emoji in navigation, buttons, or headings.

---

## 3. Color System

Docket renders in dark mode by default (`<html className="dark">` in `app/layout.tsx`). Warm stone-tinted neutrals replace cold blue-grays so surfaces feel like charcoal paper rather than stark black.

### Surfaces & Borders (`.dark` in `app/ui/globals.css`)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--sidebar` | `#0a0908` | Recessed sidebar & auth proof rail |
| `--background` | `#0c0b0a` | Primary page canvas |
| `--card` / `--popover` | `#141312` | Project cards, task cards, inputs, dialogs, popovers (`bg-card/60` for quiet stat/done containers) |
| `--secondary` / `--muted` / `--accent` | `#1c1a19` | Secondary buttons, hover fills, neutral chips, avatar fills |
| `--sidebar-accent` | `#1c1a19` | Active & hovered sidebar links |
| `--sidebar-border` | `#211e1c` | Subtle structural dividers (sidebar edge, header rule, card footers, done cards) |
| `--border` / `--input` | `#2b2825` | Interactive card borders, inputs, dashed drop/empty states |

### Ink (Text)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--foreground` | `#edeae5` | Primary ink (warm bone) |
| `--muted-foreground` | `#8a857e` | Secondary copy, metadata, inactive nav items, placeholders |
| `--primary-foreground` | `#ffffff` | Text and glyphs on `--primary` terracotta fills |

### Brand Accent & Focus

| Token | Value | Role |
| :--- | :--- | :--- |
| `--primary` / `--sidebar-primary` | `#b5532f` | Brand tile, primary buttons, active tab underline, inline links, focus border, owner badge tint (`bg-primary/15 text-primary`) |
| `--ring` / `--sidebar-ring` | `#d97757` | Focus ring highlight (`outline-ring/50`, `ring-ring/50`) |

### Semantic Status & Accents

| Token | Value | Role |
| :--- | :--- | :--- |
| `--status-open` / `--chart-1` | `#6f6a64` | **Open** column dot & neutral progress |
| `--status-progress` / `--chart-2` | `#6e9fd8` | **In progress** column dot, Priority `B` (`bg-status-progress/15`) |
| `--status-done` / `--chart-3` | `#5fae7e` | **Done** column dot, completed checkbox fill, Done stat counter |
| `--chart-4` | `#b08cc8` | 4th project identity accent (lavender) |
| `--destructive` / `--chart-5` | `#e5644e` | **Overdue** dates, Priority `A`, destructive actions, error banners |

### Strict Color Rules

1. **Red means overdue, Priority A, or destructive — nothing else.** Regular due dates are always `text-muted-foreground` (see `app/ui/due.ts`).
2. **Project identity cycle:** Projects cycle stably through `bg-primary`, `bg-status-progress`, `bg-status-done`, `bg-chart-4` for sidebar dots and progress bars (`app/ui/dashboard/nav.tsx`, `app/ui/dashboard/project-list.tsx`).
3. **Priority badges** (`app/ui/project/statusColumn.tsx`):
   - `A`: `bg-destructive/12 text-destructive`
   - `B`: `bg-status-progress/15 text-status-progress`
   - `C`: `bg-primary/15 text-primary`
   - `D`: `bg-muted text-muted-foreground`
4. **Role badges** (`app/ui/dashboard/project-list.tsx`):
   - Owner: `bg-primary/15 text-primary`
   - Member: `bg-muted text-muted-foreground`

---

## 4. Typography

Three fonts are loaded via `next/font/google` in `app/layout.tsx` and mapped in `app/ui/globals.css`:

| Role | Font | CSS Variable | Usage |
| :--- | :--- | :--- | :--- |
| **UI Sans** | **Manrope** | `--font-sans` | Default everywhere: headings, navigation, labels, body copy, buttons, forms |
| **Monospace** | **JetBrains Mono** | `--font-mono` (`--font-jetbrains-mono`) | Numbers, stat KPIs, counters, due dates, checklist fractions (`3/5`), priority chips, file/code blocks, MCP URLs, keys |
| **Editorial Display** | **Instrument Serif** (400) | `--font-serif` (`--font-instrument-serif`) | **Auth split-screen headlines only** (`AuthShell`). Never use inside the dashboard. |

### Type Scale in Use

| Element | Classes |
| :--- | :--- |
| Auth display headline | `font-serif text-[2.75rem] leading-[1.12] tracking-tight` |
| Auth form heading (`h1`) | `text-[1.75rem] font-semibold tracking-tight` |
| Dashboard page heading (`h1`) | `text-[1.625rem] font-semibold tracking-tight` |
| Project header title (`h1`) | `text-[1.3125rem] font-semibold tracking-tight` |
| Card / section heading (`h2`) | `text-base font-semibold tracking-tight` |
| Navigation item / task title | `text-[0.84375rem] font-medium` |
| Form label / card description | `text-[0.8125rem] leading-relaxed` |
| Sidebar section label | `text-[0.6875rem] font-semibold tracking-[0.07em] uppercase text-muted-foreground` |
| Mono stat figure | `font-mono text-2xl` |
| Mono metadata (due, count, priority) | `font-mono text-[0.71875rem]` / `text-[0.6875rem]` / `text-[0.65625rem]` |

---

## 5. Layout, Radii & Component Grammar

- **Base radius:** `--radius: 0.5rem` (`8px`).
  - `rounded-xl` (`12px`): project cards, task cards, stat cards, invite card, drop zones, empty dashed states, popovers, code blocks.
  - `rounded-lg` (`8px`): buttons, form inputs (`fieldClass`), nav links.
  - `rounded-md` (`6px`): brand mark tile, role pills, priority badges, overdue date chips.
  - `rounded-full`: status dots, member initial avatars, notification badges, progress bar tracks.
- **Elevation:** Flat hierarchy built on hairline `1px` borders (`border-border`, `border-sidebar-border`) and translucent surfaces (`bg-card/60`, `bg-primary/5`, `bg-destructive/10`). Reserve `shadow-lg` for floating overlays (`InviteControl`).
- **Inputs (`fieldClass` in `app/ui/due.ts`):** Single consistent style across every form — `rounded-lg border border-border bg-card px-3 py-2 text-sm`, terracotta focus ring (`focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20`).
- **Buttons (`app/ui/button.tsx`):** Built on `@base-ui/react/button` + CVA with six variants (`default`, `outline`, `secondary`, `ghost`, `destructive`, `link`), sizes `xs`/`sm`/`default`/`lg` plus icon sizes, subtle tactile press (`active:not-aria-[haspopup]:translate-y-px`), and accessible focus ring (`focus-visible:ring-[3px] focus-visible:ring-ring/50`).
- **Shells:**
  - **Public / Auth (`AuthShell`):** `44%` (`max-w-xl`) dark `--sidebar` proof rail on `lg+` screens with wordmark, `Instrument Serif` headline, lede, and contextual proof card; centered `max-w-96` form column with compact mobile brand lockup on `<lg`.
  - **App (`DashboardShell`):** Fixed `w-64` left `--sidebar` on `md+`, slide-over drawer with `h-12` top bar on mobile, scrollable `main` canvas (`max-w-7xl` on overview/calendar, `max-w-3xl` on settings/lists, full-width columns on project boards).

---

## 6. Voice & Copy Guidelines

Docket sounds like a capable teammate who respects your time:

- **Direct and concrete.** State what happens in plain words:
  - *Good:* `Shared project boards with invite links, checklists and an archive that actually keeps things.`
  - *Good:* `Docket stores only a hash of the key, so this is the only time it is shown.`
  - *Good:* `Takes about twenty seconds.`
  - *Avoid:* `Supercharge your team's productivity with AI-powered workflows!`
- **Honest about boundaries and permanence.** Explain permissions, expiry, and side effects right where the action lives (e.g., 7-day invite expiry, owner transfer consequences, clearing assignments on member removal).
- **Short headlines, sentence case.** Use sentence case for headings, buttons, and labels (`All projects`, `In progress`, `Due for you`, `Create account`). No exclamation marks.
- **Dates & numbers:** Compact `en-GB` format via `formatDue` (`14 Oct`, adding year only when not the current year) rendered in `JetBrains Mono`.
