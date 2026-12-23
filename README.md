# Moonlight Garden · ArtVo Cameron

An immersive, responsive garden website concept inspired by the supplied Moonlight Garden map, lighting design film, construction footage and Christmas making-of teaser. React, TypeScript, Vite and Lucide icons.

[View the Moonlight Garden website](https://dansonhar.github.io/ArtVo-Cameron/)

## Tickets and business enquiries

Settings that depend on confirmed operator information live in `src/config.ts`:

- `TICKET_URL`: paste the official ticketing page when sales open. Every **Buy Tickets** button then links straight to it. While it is empty, the buttons open a “Ticket sales are coming soon” panel with a working enquiry.
- `LEASING_EMAIL`: paste a verified leasing contact when one is supplied. Until then, business enquiry drafts go to the published township address, and the form says so.

No prices, unit availability, payments or submissions are invented. Both enquiry forms prepare an email draft for the visitor to review and send.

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
- 21 garden discoveries using supplied map names, with eight featured cards, category filters, detail dialogues and saved favourites.
- Original Moon Light Garden logo, three supplied Astrobani poses and a story-inspired discovery trail.
- Illustrated journey cards for moonlight, family, art and Astrobani discovery.
- Clickable supplied day and night garden maps with matching source numbering and an accessible attraction list.
- Manually played, silent lighting, construction and Christmas video excerpts.
- Visit-planning FAQs and an enquiry draft builder with manual email handoff.
- Self-hosted fonts, responsive layouts, keyboard support and reduced-motion handling.

## Content boundaries

This is a **website concept**, not a live ticketing service. Attraction names follow the supplied map and signage references; final operational naming, opening, prices, facilities, admission arrangements, accessibility and experience availability still require operator confirmation. April 2027 is described only as a proposal target, not a confirmed opening date. No Guinness certification, retail partnership, celebrity attendance or launch benefit is asserted.

The supplied original Moon Light Garden logo artwork is used directly as an optimized PNG. Its white artwork is recoloured through CSS for readability by day. Astrobani uses three supplied source poses, retaining their original white backgrounds in illustrated frames. ArtVo is credited in plain wording.

The map and evening scenes are explicitly labelled as concepts. Construction and Christmas footage demonstrate progress when filmed, not current operational readiness. Excerpts are silent and require user playback. The park enquiry draft addresses the published Armani Cameron township contact, `contact.armanicameron@gmail.com`; it does not claim a dedicated park booking office. Nothing is automatically sent or posted to a server.

Confidential proposals, budgets, stakeholder plans and the separate Lenggong site report are **not included**. See [source and design notes](docs/design-notes.md).

## Edit

- `src/data.ts`: attractions, journey stops, map coordinates and FAQs.
- `src/App.tsx`: content, themes, media, saved journeys and enquiries.
- `src/styles.css`: day/night palettes, layouts, typography and responsive styles.
- `public/images/moonlight/`: supplied-material concept stills and map.
- `public/media/`: compressed silent video excerpts.

Regenerate the earlier map WebP with `npm run assets`. Prepare the shared Drive artwork derivatives with `node scripts/prepare-drive-assets.mjs /path/to/extracted-reference-images`. The source directory is local and excluded from Git; optimized public derivatives are committed. Prepare video/still derivatives with `npm run media -- /path/to/source-videos` (requires FFmpeg and the original supplied MP4s). Original private videos are not required to run or deploy the website.

## Validation

```sh
npx playwright install chromium
npm test
npm run format:check
```

The production build passes 54 desktop/mobile browser checks covering resource loading, filters, focus restoration, persistent favourites, journey cards, map interactions, email drafting, navigation, FAQs, both themes and their persistence, video metadata, and automated WCAG A/AA checks. Automated checks supplement visual inspection; they do not certify all accessibility requirements.

Fonts include their SIL Open Font License notices. Supplied artwork and video remain subject to their owners’ rights. Historical artwork from the initial Starvalley concept is retained in `design-assets/` for provenance and is not used by the current site.

## Cinematic motion

The routed design now includes a 2.8-second GSAP sunrise/sunset sequence, queued theme requests, synchronized environmental colour and lighting, layered pointer/scroll depth, Lenis/ScrollTrigger integration on fine-pointer devices, progressive sticky-map highlights, rolling ticket labels and bounded golden shimmer. Existing Motion/React card springs, masked headlines and page transitions remain intact. Touch scrolling stays native. A Pause Motion control and system reduced-motion support keep every feature usable without animation.

The 54 desktop/mobile checks include repeated celestial requests, reduced-motion commercial routes, ticket dialogs, business form validation, map zoom, navigation and automated accessibility checks.
