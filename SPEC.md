# SPEC.md — Project Specification

> **Purpose:** Agent-agnostic, single-source-of-truth specification for the personal portfolio site of **Tracie Ling Yan Ying** (Software Engineer), live at https://tracielyy.com and hosted on Vercel.
>
> **Goal:** Describe *what* the site does, its UI/design system, architecture, data schemas, API contracts, and verification criteria so any AI coding agent can **generate** or maintain the implementation cleanly — without embedding verbatim source code in this file. The Git repository itself is the source of truth for actual code and JSON content (`src/data/{en,zh}/*.json` and `src/dictionaries/{en,zh}.json`).
>
> Reference snapshot: repo `portfolio-nextjs`, base commit `9b0672b` (branch `main`), with updated `README.md`.

## 1. Constraints (Approval Required)

- **No action without approval.** Do not edit or create files, run commands, install packages, commit, or push until the user has explicitly approved the action. Propose first, then wait.
- **Never delete files without approval.** This includes `rm`, `git rm`, `git clean`, overwriting a file with empty content, and removing directories.
- **Deletions need double confirmation.** List exactly what will be deleted, ask for approval, then ask a second separate confirmation after the first is given. Proceed only after both are explicit "yes" answers.
- Approval for one action does not carry over to other actions. Ask again each time.
- Show the proposed commit message before committing. Do not push unless asked.
- Generating or regenerating the whole site is itself an action: get approval for the plan in §2 before writing any file.

## 2. How to Generate the Site from This Spec

Run only after the user approves.

1. **Target directory.** Confirm an empty (or user-designated) target directory. Never overwrite existing files without double confirmation (§1).
2. **Generate project files** matching the architecture, module specs, API contracts, and data schemas in §4–§9. Keep implementation clean, minimal, and faithful to the specified behavior. Populate `src/data/{en,zh}/*.json` and `src/dictionaries/{en,zh}.json` from the user's real content (or ask the user to supply them).
3. **Binary assets (§8).** These cannot be generated as text. Ask the user to supply them at the exact paths listed, then verify each SHA-256. If any is missing or mismatched, stop and ask; never substitute placeholders.
4. **Install dependencies.** Reference environment: Node `26.8.1` / npm `11.19.0` (any Node ≥ 20.9 supported by Next 16 works, but report if different). Install the packages in §7 and report any version mismatch before pinning.
5. **Environment variables.** Ask the user for `.env.local` values (§7). Never invent, commit, or print secrets.
6. **Verify** using §10. Report every pass/fail result; do not silently fix failures.

## 3. Rules & Conventions

1. **Spec describes behavior; Git holds code.** Do not paste full source files back into this spec when updating it.
2. **Server components by default.** Use `'use client'` only where React state, hooks, or browser APIs are required (`Navbar`, `HeroSection`, `ContactSection`).
3. **Data-driven content.** Portfolio content lives in `src/data/{en,zh}/*.json` and UI strings in `src/dictionaries/{en,zh}.json`. Avoid hardcoding content inside components.
4. **Minimal scope.** Do not add extra dependencies, pages, components, or refactors beyond what this spec asks for.
5. **Keep locales in sync.** When updating English content or UI strings, update Chinese (`zh`) as well (missing `zh` data files fall back to `en` via `getData`).
6. **If anything is ambiguous or missing, stop and ask.** Do not guess.
7. Note on `AGENTS.md`: `next dev` automatically creates/maintains `AGENTS.md` in the repo root. It is not part of the app source and should not be flagged as an unexpected file after running `npm run dev`.

## 4. Product Spec

### Purpose
Showcase projects, experience, skills, and education of Tracie Ling Yan Ying (Software Engineer) to recruiters and engineers, and let them contact the owner.

### Functional requirements
| ID | Requirement | Implemented in |
| --- | --- | --- |
| F1 | Bilingual site `/en` and `/zh`; `/` permanently redirects to `/en`; unknown locale → 404. | `src/app/page.js`, `src/app/[locale]/layout.js` |
| F2 | Navbar language pill switches locale while keeping the current path and `#hash`. | `src/components/layout/Navbar.js` |
| F3 | Home sections in order: Hero, About, Skills & Tools, Experience, Projects, Contact. | `src/app/[locale]/page.js` |
| F4 | Navbar links scroll to `#about`, `#skills`, `#experience`, `#projects`, `#contact`; mobile dropdown below `lg`. | `src/components/layout/Navbar.js` |
| F5 | Project cards link to `/[locale]/projects/[slug]`; detail page has Back, external-link icons, and Prev/Next navigation that wraps around (disabled when there is only one project). | `src/components/ProjectCard.js`, `src/app/[locale]/projects/[slug]/page.js` |
| F6 | Hero has "Let's Talk" (`#contact`) and "Download Resume" (`/Resume.pdf`, new tab) buttons plus social icons. | `src/components/sections/HeroSection.js`, `src/components/ui/Socials.js` |
| F7 | Contact form POSTs `{name, email, subject, message, referralCode, turnstileToken}` to `/api/contact`; all visible fields required; submit button disabled until Turnstile completes and while submitting; spinner while sending; green/red status banner; resets Turnstile widget after every submit attempt. | `src/components/sections/ContactSection.js`, `src/app/api/contact/route.js` |
| F8 | SEO: metadata, Open Graph, canonical URL, `sitemap.xml`, favicons. | `src/app/[locale]/layout.js`, `src/app/sitemap.js` |
| F9 | Security hardening & bot protection (details below). | `next.config.mjs`, `src/app/api/contact/route.js`, `src/components/sections/ContactSection.js`, `package.json` |

**F9. Security hardening & bot protection**
- **Input validation:** `/api/contact` accepts only non-empty strings within limits: `name` ≤ 100 chars, `email` ≤ 254 chars matching a single plain email regex (no whitespace/newlines/display names/lists), `subject` ≤ 200 chars, `message` ≤ 5000 chars. Otherwise returns `400`.
- **HTML escaping:** User input is HTML-escaped (`&`, `<`, `>`, `"`, `'`) before insertion into the outgoing email HTML.
- **Honeypot:** Hidden `referralCode` input (visually hidden off-screen, `tabIndex=-1`, `autoComplete="off"`, `aria-hidden="true"`). If non-empty, `/api/contact` returns `200` success and sends nothing.
- **Cloudflare Turnstile:** Client loads `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` via `next/script` (`afterInteractive`), renders a dark-theme widget with locale (`zh-cn` for `zh`, `en` otherwise), disables submit until a token is received, and resets the widget after each submission. Server verifies `turnstileToken` against `https://challenges.cloudflare.com/turnstile/v0/siteverify` using `TURNSTILE_SECRET_KEY` (plus `remoteip` from the first `x-forwarded-for` entry when present). Missing token → `400`, missing secret key → `500`, failed verification → `400`.
- **SMTP hardening:** `requireTLS: true`, `secure: false` (STARTTLS on port 587), and no debug/logger output leaking credentials.
- **HTTP security headers** (in `next.config.mjs` for `/:path*`): `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`.
- **Patched dependencies:** `next` and `nodemailer` kept on patched versions listed in §7.

### Non-functional requirements
- Mobile-first responsive from 320px width and up.
- No secrets in the repo; SMTP and Turnstile config via `.env.local` (and Vercel env vars in production).
- Server errors never leak stack traces or environment details to the client.

## 5. UI Spec

### 5.1 Look and feel
Dark, modern, developer-portfolio aesthetic: deep slate backgrounds, rounded bordered cards, violet accents used sparingly for headings, links, hover states, and primary actions. Dark theme only (no light mode).

### 5.2 Design tokens (`src/app/[locale]/globals.css` under `@theme`)
| Role | Token | Value |
| --- | --- | --- |
| Page background | `slate-page` | `#161A22` |
| Navbar background | `.theme-bg-color` | `#161828` |
| Card surface | `slate-card` | `#1D2130` |
| Border | `slate-border` | `#2A2F42` |
| Primary accent | `accent-primary` | `#7C3AED` |
| Secondary accent (titles, links, hover) | `accent-secondary` | `#A78BFA` |
| Heading text | `heading` | `#E2DEFF` |
| Body text | — | `text-gray-200`; muted `text-gray-400/500`; disabled `text-gray-600` |

Other palette tokens in `@theme` (teal, burgundy, etc.) are legacy and unused.

### 5.3 Typography
- English: `--font-en` (`Space Grotesk` fallback Arial/Helvetica).
- Chinese: `--font-zh` (`ZCOOL QingKe HuangYou`). Applied via the `en` / `zh` class on `<body>`.
- Monospace accents (hero role and bio): Fira Code via `next/font/google`, weight `400`, variable `--font-fira-code`.
- Section titles: 36px bold centered (25px below `sm`), `accent-secondary`. Card titles: ~20px bold, `heading`. Body: `text-sm`, muted.

### 5.4 Layout
- `main.main-container` wraps all sections; horizontal padding `px-5 → sm:px-15 → md:px-25 → lg:px-35`.
- Each section: `.section-container` (`py-20`, full width) with a centered `.section-title`.
- Navbar fixed top (`z-50`, 64px tall): logo (`/favicon/icon.svg`, 40px) + gradient `"racie"` (`gap-0.5`, forming "Tracie") + EN/ZH pill on the left; section links on the right at `≥ lg`; hamburger dropdown below `lg`.
- Hero: circular photo (`hero-personal-dp.jpg`, thick `border-gray-800` ring) on the right on desktop (`lg:flex-row-reverse`), stacked and centered on mobile.
- Skills: two bordered cards side by side at `lg` (Tools, Skills), each a list of label + gradient progress bar.
- Experience: vertical stack of cards separated by an up-arrow icon (reversed flex column so newest renders at top).
- Projects: grid `md:grid-cols-2 lg:grid-cols-3`, `gap-8`, equal-height cards.
- Contact: 2-column name/email grid at `md`, then subject, message, hidden honeypot field, Turnstile widget, and submit button.
- Footer: top border `border-gray-800`, centered gray text.

### 5.5 Component patterns
- **Card** (`.sub-section-bordered`, `.experience-card`, `ProjectCard`): `bg-slate-card border border-slate-border rounded-xl/2xl p-4 (lg:p-6)`.
- **Badge**: `bg-slate-card border-slate-border text-accent-secondary text-xs font-bold rounded-md px-3 py-2`.
- **Primary button**: gradient `from-accent-primary to-violet-400`, reverse on hover, `rounded-lg px-6 py-3`.
- **Border button**: `border-2 border-slate-border text-gray-200`, hover → `accent-secondary`.
- **Disabled button**: `text-gray-600 cursor-not-allowed`.
- **Hero pill**: `bg-accent-primary/20 text-accent-secondary rounded-full text-sm font-semibold`.
- **Hero name**: gradient text `accent-primary → accent-secondary → heading`.
- **Language pill**: rounded-full on `slate-card`; active `bg-accent-primary text-white`.
- **Form fields** (`.contact-form-fields`): `slate-card` bg, `slate-border` border, violet focus ring.
- **Tooltip**: absolute above trigger, `bg-slate-card border-accent-primary text-accent-secondary text-xs`, fades in on `group-hover`.
- **Progress bar**: `bg-slate-border` track, 8px high, gradient fill `accent-primary → accent-secondary`, width = `rating / 10`.
- **Bullets** (`.ul-point-container`): `›` marker in `accent-secondary`.
- **Icons**: `react-icons` (`fa`, `fa6`, `md`, `pi`, `tb`).

### 5.6 Interaction
- Transitions of 200–300ms on color/border; smooth anchor scrolling; no heavy animation.
- Spinner on contact form submit.

### 5.7 Page and section behavior
| Area | Behavior |
| --- | --- |
| Hero | Greeting built from `dict.section.hero.greetings` with `$displayname`, `$lastname`, `$firstname`, `$space` replaced (`$space` is a single space for `en`, empty for `zh`). English uses `"Hi! I'm $displayname"` → `"Hi! I'm Tracie Ling"`. Role and bio in Fira Code. |
| About | Description paragraph, then "Basic Details": Name (`en`: `${last_name} ${first_name}` → `Ling Yan Ying Tracie`; `zh`: `${last_name}${first_name}`), Alias, Location, Email (`tracielyy@outlook.sg`) in left column; Interest badges in right column. |
| Skills & Tools | `skills-and-tools.json`: `type === 'tool'` → Tools card; `type` neither `tool` nor `soft` → Skills card; `soft` items are not rendered. |
| Experience | Cards rendered bottom-to-top (`flex-col-reverse`); duration `YYYY Mon - YYYY Mon` or `- Present` when `end.year` is `null`; up-arrow icon shown between cards when `id !== 0`. |
| Projects | One card per project; shows image or "No image available" placeholder. |
| Project detail | Back to `/#projects`; image; title with Visit-Site and Repo icon links (disabled with "Not Available" tooltip if missing); description; tags; Prev/Next with wrap-around and title tooltips. |
| Contact | Fields name/email/subject/message; hidden honeypot `referralCode`; Cloudflare Turnstile widget (`theme: 'dark'`, `language: locale === 'zh' ? 'zh-cn' : 'en'`); submit disabled until verified or while submitting; green banner on success, red banner on error. |
| 404 | `src/app/not-found.js`; invalid locale or missing project slug. |

## 6. Known Quirks (Current Reference)

These exist in the current snapshot. Do not silently "fix" them during unrelated changes; track any approved fixes in §11. When generating from scratch, prefer avoiding new bugs and ask the user whether to match or fix these:

1. `--font-en` (Space Grotesk) is declared in CSS but not loaded via `next/font`; `--font-family` used in `body` is undefined.
2. `BadgesDisplay` has a plain string className containing `${className ?? ''}` instead of a template literal, so the prop has no effect.
3. Project detail card uses `bg-card`, which is not a defined token (no background applied).
4. `Socials.js` link class contains the typo `iinline-block`.
5. `Navbar.js` EN button class list contains the stray `w-z`.
6. `[locale]/layout.js` references `/favicon/favicon-192x192.png`, which does not exist (the file is `android-chrome-192x192.png`); `site.webmanifest` icon paths point to the site root.
7. `src/components/ui/ExperienceCard.js` is an empty stub and is unused.
8. `HeroSection` image `alt` is `"Your Name"`.
9. `AboutSection` Location value uses `w-3/5` instead of `about-field-value`.
10. `ProgressBarWithLabel` destructures `key` as a prop (React does not pass it).
11. `not-found.js` uses `text-white-900`/`dark:bg-black`.
12. `src/app/icon.svg` and `public/favicon/icon.svg` are identical; `favicon.ico` also exists at the repo root and in `public/images/`.
13. `src/data/en/sample.jsonc` is stale documentation and does not match the real data shapes.
14. `src/app/layout.js` is a pass-through root layout required by Next.js for `src/app/page.js` (not a bug).
15. `ExperienceSection.js` link `target="_blank"` omits `rel="noopener noreferrer"`.

## 7. Environment, Tooling & Config

- Reference machine: Node `26.8.1`, npm `11.19.0`. Dev server runs on port **3001** (`npm run dev` → `next dev -p 3001`).
- Scripts: `dev`, `build`, `start`, `lint`.
- Installed package versions at snapshot:

| Package | Version |
| --- | --- |
| `next` | `16.5.3` |
| `react / react-dom` | `19.2.1` |
| `react-icons` | `5.5.0` |
| `nodemailer` | `11.4.1` |
| `tailwindcss / @tailwindcss/postcss` | `4.1.17` |
| `babel-plugin-react-compiler` | `1.0.0` |
| `eslint` | `9.39.1` |
| `eslint-config-next` | `16.5.3` |

- **Config files to generate:**
  - `next.config.mjs`: `reactCompiler: true`, `images: { unoptimized: true }`, keep `output: 'export'` commented out (requires the `/api/contact` route handler), and set the three HTTP security headers from F9 on `source: '/:path*'`.
  - `postcss.config.mjs`: enable `@tailwindcss/postcss`.
  - `eslint.config.mjs`: flat config using `eslint-config-next/core-web-vitals`, ignoring `.next/**`, `out/**`, `build/**`, `next-env.d.ts`.
  - `jsconfig.json`: path alias `@/*` → `./src/*`.
  - `.gitignore`: ignore `node_modules`, `.next`, `out`, `build`, `.env*`, `.vercel`, `*.pem`, `*.tsbuildinfo`, `next-env.d.ts`, `.DS_Store`, debug logs.
- `.env.local` (gitignored, never committed or printed):
  - `SMTP_HOST`
  - `SMTP_PORT` (defaults to `587`)
  - `SMTP_USER`
  - `SMTP_PASS`
  - `TO_EMAIL`
  - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (public site key, Vercel type **Config**)
  - `TURNSTILE_SECRET_KEY` (server-only secret key, Vercel type **Secret**)

## 8. Binary Asset Manifest

Binary files cannot be generated as text. They must exist at these exact paths with matching SHA-256 hashes.

| Path | Used by | SHA-256 |
| --- | --- | --- |
| `public/Resume.pdf` | Hero "Download Resume" | `a93a31cc6c970d4498b09aff82e324ab55b58fc31c11c2143691ba4bc8ee386f` |
| `public/images/personal/hero-personal-dp.jpg` | Hero photo | `6ed7118d26f946a94164830ade9c2e661c8294c58e736b47fabc2231a93ed664` |
| `public/images/projects/project-01.png` | Project `personal-site` | `576639daa6f9df5b3c7a657647cb1a65afc494c3a069f4bd6e5f66b81afbd8ec` |
| `public/images/projects/project-02.png` | Project `api-playground` | `edfa021705498ee5ae67519edd7a0bf74ba0fbee862f3ffd0edf2d88fe6f8742` |
| `public/favicon/favicon.ico` | `layout.js` icon | `8b01d9bd3791a12005a5c48cf4a0e31c30ba9b129d915e090f59e08fa8c8125b` |
| `public/favicon/apple-touch-icon.png` | `layout.js` apple icon | `d0c046344901d7f44a34c1e21fb3362a6b36e191dad009c95178812fe31e728b` |
| `public/favicon/android-chrome-192x192.png` | web manifest | `0c3677e94454183197e06adcd22957df299dcf652a4435008108daa6d70b0f52` |
| `public/favicon/android-chrome-512x512.png` | web manifest | `bf46b29e57d4df160c71cedec418b2e300a59e8d9f6bc48a539927a53e40bc31` |
| `public/images/favicon.ico` | unused | `8b01d9bd3791a12005a5c48cf4a0e31c30ba9b129d915e090f59e08fa8c8125b` |
| `favicon.ico` | unused (repo root) | `2b8ad2d33455a8f736fc3a8ebf8f0bdea8848ad4c0db48a2833bd0f9cd775932` |
| `public/images/icons/linkedin-black.png` | unused | `b80ab65537aad1b5013da98fe82d1c36c1bb4ca896fe7829a880cc5f307693ca` |
| `public/images/icons/linkedin-white.png` | unused | `ed22a5ab46c171e3449708ff34923de7298da00ac204c7f85444db05bf888791` |
| `public/images/personal/hero-bg.jpg` | unused | `471c5babe63315d22eb60558f880129af80f9b83352c8f9fbc8bf9d519ecd53e` |
| `public/images/personal/hero-bg-2.jpg` | unused | `39a5cc327662953d587ee7983de014407c9a11abbebb0b5f445d1990e314d993` |
| `public/images/personal/hero-dp.jpg` | unused | `849ea8ae9bf7f76e7ab5a78bac7203f99a496f9928dcbafb24b9fc23456b7893` |

SVG assets:
- `public/favicon/icon.svg` and `src/app/icon.svg`: rounded square outline (`#7C3AED` → `#E2DEFF` diagonal linear gradient) containing a stylized letter **T** with the same gradient.
- `public/images/icons/github-mark.svg`, `public/images/icons/github-mark-white.svg`, `public/images/icons/gitlab.svg`: standard brand marks (currently unused in components, which use `react-icons`).

## 9. Architecture, Module Specs & Contracts

### 9.1 Directory Structure & File Responsibilities
| Path | Responsibility |
| --- | --- |
| `src/app/layout.js` | Pass-through root layout returning `children` (required for `src/app/page.js`). |
| `src/app/page.js` | `permanentRedirect('/en')`. |
| `src/app/not-found.js` | 404 page shown for unknown locales or missing project slugs. |
| `src/app/sitemap.js` | Generates `sitemap.xml` with base URL `https://tracielyy.com`. |
| `src/app/api/contact/route.js` | `POST` handler for contact form (see §9.2). |
| `src/app/[locale]/layout.js` | Validates `locale` in `['en', 'zh']` (`notFound()` otherwise), loads `Fira_Code`, defines metadata/OG/canonical/icons, wraps `<Header />`, `{children}`, `<Footer />` in `<html lang={locale}><body className={...}>`. |
| `src/app/[locale]/globals.css` | Tailwind v4 `@import "tailwindcss"`, `@theme` tokens, base styles, reusable utility classes (`.main-container`, `.section-container`, `.section-title`, `.sub-section-bordered`, `.contact-form-fields`, `.ul-point-container`, etc.). |
| `src/app/[locale]/page.js` | Home page rendering Hero, About, SkillsTools, Experience, Project, Contact sections in order. |
| `src/app/[locale]/projects/[slug]/page.js` | Project detail page with Back, image or placeholder, Visit Site & Repo links, description, tags, Prev/Next navigation. |
| `src/components/layout/Header.js` | Header wrapper rendering `Navbar`. |
| `src/components/layout/Navbar.js` | Client component: logo, EN/ZH toggle pill, desktop nav links, mobile hamburger menu. |
| `src/components/layout/Footer.js` | Footer displaying localized description and copyright. |
| `src/components/sections/HeroSection.js` | Client component: circular profile photo, welcome pill, localized greeting, role, bio, CTA buttons, `Socials`. |
| `src/components/sections/AboutSection.js` | Bio paragraph, basic details (full name, alias, location, email), and interest badges. |
| `src/components/sections/SkillsToolsSection.js` | Two cards (`Tools` and `Skills`) populated from `skills-and-tools.json` with `ProgressBarWithLabel`. |
| `src/components/sections/ExperienceSection.js` | Experience timeline cards with duration, org website link, description bullets, tags, and arrow separators. |
| `src/components/sections/ProjectSection.js` | Responsive grid of `ProjectCard` items. |
| `src/components/sections/ContactSection.js` | Client component: contact form with honeypot, Cloudflare Turnstile widget (`next/script`, explicit render, dark theme, reset on submit), submit spinner, and status banner. |
| `src/components/ProjectCard.js` | Linked card previewing project image (or placeholder), title, clamped description, and tag badges. |
| `src/components/ui/Badge.js` | Single badge and `BadgesDisplay` list. |
| `src/components/ui/Buttons/Button.js` | `BaseButton`, `DisabledButton`, `BorderOnlyButton`, `ButtonWithIcon`. |
| `src/components/ui/ProgressBar.js` | `ProgressBar` and `ProgressBarWithLabel` (`rating / 10` width). |
| `src/components/ui/Socials.js` | Dynamically maps `socials.json` icon names to `react-icons/fa` and `react-icons/md` components. |
| `src/components/ui/Tooltip/Tooltip.js` | Hover tooltip positioned above its trigger. |
| `src/components/ui/ExperienceCard.js` | Empty unused stub (see §6). |
| `src/lib/data.js` | `getData(locale, filename)` loading JSON from `@/data/${locale}/${filename}.json` with fallback to `en`. |
| `src/lib/dictionary.js` | `getDictionary(locale)` returning `en` or `zh` dictionary (fallback to `en`). |
| `src/lib/enums/Language.enum.js` | Frozen `Language` enum (`EN = 'en'`, `ZH = 'zh'`) with `getLabel()`, `toString()`, `values()`, `isValid()`. |
| `src/lib/models/Basic.class.js` | `Basic` model wrapping `basic.json`, with `getBasic(locale)` and `getFullName(locale)`. |
| `src/lib/models/Experience.class.js` | `Experience` model wrapping `experiences.json`, with `displayExperienceDuration()`, `getAllExperiences(locale)`, `findById(locale, id)`. |
| `src/lib/models/Project.class.js` | `Project` model wrapping `projects.json`, with `getAllProjects(locale)`, `findById(locale, id)`, `findBySlug(locale, slug)`, `findPreviousById(locale, id)`, `findNextById(locale, id)`. |
| `src/lib/utils/dateUtil.js` | `DateUtil` class formatting `{ year, month, day }` via `displayYearMonth()` and `getMonthShortName(monthNum)` (`en-SG` locale). |
| `src/lib/utils/localehelper.js` | `LocaleHelper(pathname)` with `getCurrentLocale()` and `localizedUrl(path)`. |

### 9.2 API Contract: `POST /api/contact`
- **Request body (JSON):**
  - `name`: string (required, trimmed non-empty, max `100` chars)
  - `email`: string (required, max `254` chars, single plain email matching `/^[^\s@<>()\[\]\\,;:"]+@[^\s@<>()\[\]\\,;:"]+\.[^\s@<>()\[\]\\,;:"]+$/`)
  - `subject`: string (required, trimmed non-empty, max `200` chars)
  - `message`: string (required, trimmed non-empty, max `5000` chars)
  - `referralCode`: optional string (honeypot; if truthy, return `200` `{ message: 'Email sent successfully!' }` immediately without verifying Turnstile or sending mail)
  - `turnstileToken`: string (required non-empty; verified server-side against `https://challenges.cloudflare.com/turnstile/v0/siteverify`)
- **Processing order:**
  1. Parse JSON safely (invalid JSON → `null`).
  2. Honeypot check → `200` no-op.
  3. Field & email validation → `400` `{ error: 'Invalid or missing fields' }`.
  4. Turnstile token presence check → `400` `{ error: 'Please complete the verification check' }`.
  5. `TURNSTILE_SECRET_KEY` check → `500` `{ error: 'Server verification is not configured' }`.
  6. `POST` form-urlencoded `{ secret, response, remoteip? }` to Cloudflare `siteverify`; if `!res.ok || !data?.success` → `400` `{ error: 'Verification failed. Please try again.' }`.
  7. Create Nodemailer transporter (`host: SMTP_HOST`, `port: parseInt(SMTP_PORT) || 587`, `secure: false`, `requireTLS: true`, `auth: { user: SMTP_USER, pass: SMTP_PASS }`).
  8. Send email from `"Tracie Web Contact Form" <SMTP_USER>` to `TO_EMAIL`, `replyTo: email`, subject `New Contact Form: ${subject}`, with both HTML-escaped HTML body and plain-text body.
- **Success:** `200` `{ message: 'Email sent successfully!' }`.
- **Unexpected error:** log server-side only; return `500` `{ error: 'Failed to send email' }`.

### 9.3 Data Schemas (`src/data/{en,zh}/*.json`)
All `zh` files mirror `en`; if a `zh` file is absent, `getData` falls back to `en`. The JSON files in the repository are the single source of truth for content.

- **`basic.json`** (object): `display_name`, `first_name`, `last_name`, `alias`, `occupation`, `location`, `bio`, `email` (strings), `interest` (`string[]`).
- **`projects.json`** (array): `{ id: number, slug: string, title: string, description: string, tags: string[], repo: string, image: string, live: string }`.
- **`experiences.json`** (array): `{ id: number, job_title: string, employment_type: string, location: string, start: DateObj, end: DateObj, organisation: string, summary: string, description_points: string[], website: string, tags: string[], is_current_role: boolean }`, where `DateObj = { year: number | null, month: number | null, day: number | null }`.
- **`educations.json`** (array, currently not rendered): `{ id: number, course: string, institution: string, education_level: string, start: DateObj, end: DateObj, description_points: string[], website: string }`.
- **`skills-and-tools.json`** (array, `en` only): `{ name: string, type: 'language' | 'framework' | 'tool' | 'soft' | string, rating: number }` (`rating` on a 0–10 scale).
- **`socials.json`** (array, `en` only): `{ id: number, icon: { component: string, library: 'fa' | 'md' }, platform_name: string, username: string, url: string }`.
- **`languages.json`** (array, currently not rendered): `{ name: string, spoken: number, written: number }`.

### 9.4 Dictionary Schema (`src/dictionaries/{en,zh}.json`)
The dictionary JSON files in the repository are the single source of truth for UI strings. Top-level keys:
- `nav`: `{ about, skills, experience, projects, contact }`
- `section.hero`: `{ welcome, greetings, descriptions, role, contact, resume }` (`greetings` supports `$displayname`, `$lastname`, `$firstname`, `$space`)
- `section.about`: `{ title, descriptions, basic: { title, content: { alias, email, interest, location, name } } }`
- `section.skills`: `{ title, tools: { title }, skills: { title } }`
- `section.experience`: `{ title }`
- `section.projects`: `{ title }`
- `section.contact`: `{ title, instructions, fields: { name, email, subject, message }, sendbutton }`
- `footer`: `{ descriptions, copyright }`

### 9.5 Content & SEO Constants
- Canonical / base URL: `https://tracielyy.com` (`canonical` and `openGraph.url` set to `https://tracielyy.com/en`).
- Locales: `['en', 'zh']` (`en` default).
- Resume file: `/Resume.pdf` (opened in a new tab with `rel="noopener noreferrer"`).
- External social links: LinkedIn, GitHub, GitLab (all opened in new tab with `rel="noopener noreferrer"`).

## 10. Verification Checklist

After generating or modifying the project, report each item as pass/fail. Do not silently fix failures.

1. **Structure:** files match §9.1 with no unintended extra files under `src/`.
2. **Assets:** every file in §8 exists and its SHA-256 matches.
3. **Install:** `npm ls` matches §7 versions.
4. **Lint:** `npm run lint` passes (report any warnings/errors as-is).
5. **Build:** `npm run build` succeeds.
6. **Routes:** `/` permanently redirects to `/en`; `/en`, `/zh`, `/en/projects/personal-site`, `/zh/projects/api-playground`, `/sitemap.xml` render `200`; `/fr` and `/en/projects/nope` return `404`.
7. **Security headers:** responses include `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: DENY`.
8. **Visual (mobile ~375px and desktop ≥1280px):** compare Navbar (`racie` gradient logo + EN/ZH toggle), Hero, About, Skills & Tools, Experience, Projects, Contact (including dark Turnstile widget), Footer, and project detail pages against §5.
9. **Language toggle:** preserves path and `#hash`; Chinese copy matches `zh` data and dictionary; Turnstile widget switches to `zh-cn`.
10. **Contact form & API:**
    - `POST /api/contact` with invalid/missing fields → `400`.
    - `POST /api/contact` without `turnstileToken` → `400`.
    - `POST /api/contact` with invalid `turnstileToken` → `400`.
    - `POST /api/contact` with non-empty `referralCode` (honeypot) → `200` without sending mail.
    - In a browser with valid SMTP + Turnstile keys, submit stays disabled until verified, sends email, shows green banner, and resets widget afterward.

## 11. Change Protocol (Spec-Driven)

1. **Spec:** describe the change in this file (requirement ID, UI behavior, API contract, data schema, affected files). Get approval.
2. **Update spec:** update the matching prose/tables in §§4–9 of `SPEC.md` (do not paste full source files). Update `src/data/{en,zh}/*.json` and `src/dictionaries/{en,zh}.json` directly when changing portfolio data or UI strings.
3. **Implement:** apply the change to the project files (keep `en` and `zh` in sync where relevant).
4. **Verify:** re-run §10.
5. **Record commit:** update the reference commit SHA in the header when committing.
6. **Commit:** use a short prefixed message (`Update: ...`, `Fix: ...`); show it for approval first.

Approved fixes recorded:

- Commit `2658f71`: fixed unescaped HTML interpolation and disabled SMTP `debug`/`logger` in `src/app/api/contact/route.js` (also added input validation, honeypot, security headers, and dependency upgrades).
- Commit `9b0672b`: added Cloudflare Turnstile verification to `src/components/sections/ContactSection.js` and `src/app/api/contact/route.js`.
