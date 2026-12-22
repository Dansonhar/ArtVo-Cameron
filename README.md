# Moonlight Garden · ArtVo Cameron

An immersive, responsive garden website concept inspired by the supplied Moonlight Garden map, lighting design film, construction footage and Christmas making-of teaser. React, TypeScript, Vite and Lucide icons.

![Moonlight Garden by night](docs/preview.jpg)

[Daytime preview](docs/day-preview.jpg) · [Mobile preview](docs/mobile-preview.jpg)

## Run locally

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

```sh
npm run build
npm run preview
```

Deploy `dist/` on any static host. Relative asset paths support subdirectory hosting. There is no backend, paid service or API key requirement.

## Experience

- Site-wide day/night theme switch, with preference saved on the current device.
- Eight garden discoveries, category filters, detail dialogues and saved favourites.
- Illustrated journey cards for moonlight, family and art discovery.
- Clickable supplied garden concept map with an accessible attraction list.
- Manually played, silent lighting, construction and Christmas video excerpts.
- Visit-planning FAQs and an enquiry draft builder with manual email handoff.
- Self-hosted fonts, responsive layouts, keyboard support and reduced-motion handling.

## Content boundaries

This is a **website concept**, not a live ticketing service. Descriptive names follow the supplied materials; official naming, opening, prices, facilities, admission arrangements, accessibility and experience availability still require operator confirmation. April 2027 is described only as a proposal target, not a confirmed opening date. No Guinness certification, retail partnership, celebrity attendance or launch benefit is asserted.

The Moonlight Garden name is styled as editable text, with decorative stars, rather than presented as an approved official logo. ArtVo is credited in plain wording.

The map and evening scenes are explicitly labelled as concepts. Construction and Christmas footage demonstrate progress when filmed, not current operational readiness. Excerpts are silent and require user playback. The park enquiry draft addresses the published Armani Cameron township contact, `contact.armanicameron@gmail.com`; it does not claim a dedicated park booking office. Nothing is automatically sent or posted to a server.

Confidential proposals, budgets, stakeholder plans and the separate Lenggong site report are **not included**. See [source and design notes](docs/design-notes.md).

## Edit

- `src/data.ts`: attractions, journey stops, map coordinates and FAQs.
- `src/App.tsx`: content, themes, media, saved journeys and enquiries.
- `src/styles.css`: day/night palettes, layouts, typography and responsive styles.
- `public/images/moonlight/`: supplied-material concept stills and map.
- `public/media/`: compressed silent video excerpts.

Regenerate the map WebP with `npm run assets`. Prepare video/still derivatives with `npm run media -- /path/to/source-videos` (requires FFmpeg and the original supplied MP4s). Original private videos are not required to run or deploy the website.

## Validation

```sh
npx playwright install chromium
npm test
npm run format:check
```

The production build passes 20 desktop/mobile browser checks covering resource loading, filters, focus restoration, persistent favourites, journey cards, map interactions, email drafting, navigation, FAQs, both themes and their persistence, video metadata, and automated WCAG A/AA checks. Automated checks supplement visual inspection; they do not certify all accessibility requirements.

Fonts include their SIL Open Font License notices. Supplied artwork and video remain subject to their owners’ rights. Historical artwork from the initial Starvalley concept is retained in `design-assets/` for provenance and is not used by the current site.
