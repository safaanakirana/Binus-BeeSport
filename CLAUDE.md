# BeeSport · project guide for Claude Code

BeeSport is the sport facility booking web app for BINUS University (PDM final project, Group 11).
One facility only: the **Multifunction Hall** (badminton, basketball, gym). Three roles: Member
(Student / Lecturer / Staff), Sports Facility Administrator, Facility Manager.

## Stack and how to run

- React 18 + TypeScript + Vite 5, React Router 6, lucide-react icons, qrcode, jsPDF (loaded on demand).
- No server, no database: all data lives in the browser (`localStorage`, key `beesport:db`), seeded
  relative to today by `src/lib/seed.ts`. Profile > Reset demo data restores it.
- `npm install`, then `npm run dev` (opens http://localhost:5173). `npm run build` must pass before you finish.
- Demo accounts (password `beesport`): `dhesaja@binus.ac.id` (member), `admin.sport@binus.edu`, `manager.sc@binus.edu`.

## Where things are

- `src/lib/store.ts`: the store and every business function. Function names follow the class diagram
  (`loginUser`, `validasiStatusUser`, `buatPemesanan`, `validasiPemesanan`, `batalkanPemesanan`,
  `kirimNotifikasi`, `hitungPemakaianFasilitas`, `kelolaCatatanPemesanan`, ...; every function from the IPO chart keeps its exact name). Add logic here, not in pages.
- `src/lib/config.ts`: default rules (max 2 h/day, cancel ≥ 2 h before, 7-day window), opening hours, facility.
- `src/lib/strings.ts`: every UI string, English + Indonesian. TypeScript fails if a key is missing in `id`.
- `src/components/`: `Shell` (sidebar, top bar, bottom nav, `Page`), `ui` (Modal, Toast, Badge, Pager, Seg...), `icons`, `Court`.
- `src/pages/{member,admin,manager,shared}`: one file per screen, matching Figma frames M01–M12 and D01–D13
  (file `h7PI22xChAVvTcCmstnyPb`).
- `src/styles/`: `tokens.css` (the only place for raw colours, sizes, radii), `components.css`, `layout.css`, `pages.css`.

## Design rules (follow these on every change)

1. **Brand**: blue `#0A5DA8` (primary), orange `#F28C1B` (accent, one use per screen), navy `#07314A`,
   cool neutrals from `tokens.css`. Font Open Sans, self-hosted in `public/fonts` and preloaded.
   Buttons are bold UPPERCASE (BINUSMaya style); every other label is sentence case.
2. **No AI slop** (see `.claude/skills/unslop` and `design-taste-frontend`): no gradients, glows, neon,
   dotted or grid backgrounds, glass, emoji in the UI, exclamation marks, hype words or greeting headlines
   with emoji. Flat colour and hairline borders. The one visual signature is the court line drawing (`Court.tsx`).
3. **No layout shift**: `scrollbar-gutter: stable`, fixed heights for rows, slots and controls, same font
   weight for active and inactive tabs, metric-matched fallback font, modals lock scroll without width change.
   Animate only `opacity` and `transform`, 120–220 ms, and respect `prefers-reduced-motion`.
4. **Responsive**: sidebar ≥ 1024 px, bottom nav below. Wide tables become card lists under 900 px.
   Tap targets ≥ 44 px on phones. Check 1440, 1024, 820, 390 and 320 wide.
5. **Accessible**: labels on every field, `aria-*` on icon buttons, focus ring visible, Escape closes modals,
   errors shown under the field that caused them, contrast ≥ 4.5:1.
6. **Copy**: short, plain, specific to the hall. Numbers use tabular figures. Every new string goes in both languages.

## Before you say it's done

Run `npm run build` and open the changed screens at desktop and phone width. Use the
`superpowers-verification-before-completion` skill: no claim without fresh evidence.
