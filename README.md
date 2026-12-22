# Starvalley Amusement Park

A colourful, responsive amusement park website concept for the leisure development at Armani Cameron Township, Cameron Highlands. Built with React, TypeScript, Vite and Lucide icons.

![Starvalley website desktop preview](docs/preview.jpg)

[View the mobile design](docs/mobile-preview.jpg)

## Run locally

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

The terminal prints the local URL. For a production build:

```sh
npm run build
npm run preview
```

Deploy the generated `dist/` directory on a static host. The Vite base is relative so the build also supports a subdirectory. There is no server or paid service requirement.

## Included

- Responsive homepage using the supplied park rendering.
- Attraction filters, detail dialogues, and keyboard focus management.
- Adventure styles and suggested trails; saved attractions persist on the current device.
- Interactive park concept overview and accessible attraction list, including the original labelled artwork.
- Glamping and dining features, ticket enquiry, visit information and FAQ disclosures.
- Enquiry draft builder with manual email handoff. No message is automatically sent and no personal information is posted to a server.
- Local fonts, WebP artwork, reduced-motion support and browser tests.

## Content and launch readiness

“Starvalley Amusement Park” is an editable working name. The header uses plain wording, not an official logo. The supplied image is concept artwork, not a visitor navigation map. Attraction availability, opening date, rates, access requirements and booking arrangements remain unverified and are represented accordingly. Do not enable live ticket purchasing until the operator provides authoritative details and a real booking service.

Edit attraction descriptions and FAQs in `src/data.ts`; enquiry contact and page content in `src/App.tsx`; design styles in `src/styles.css`.

The email handoff currently addresses the published **Armani Cameron township enquiry contact**, not a verified dedicated park ticketing office: `contact.armanicameron@gmail.com`. The map link searches the township area and does not claim an exact visitor entrance.

## Validation

```sh
npx playwright install chromium
npm test
```

Tests cover desktop and mobile rendering, filters, keyboard dismissal and focus restoration, persistent saved attractions, suggested trails, map controls, enquiry drafting, navigation, FAQs, and automated WCAG A/AA accessibility checks. Automated checks supplement manual visual review; they do not certify every aspect of accessibility.

The initial production build passed all 16 browser checks. Layout was also inspected at 320px, 390px, 768px and 1440px widths.

## Artwork and fonts

The original user-supplied rendering is retained in `design-assets/park-overview-original.png`. The clean hero derivative was prepared with the built-in image generation tool to remove labels and callouts. See `docs/design-notes.md` for the exact prompt and reference URLs. Supplied artwork and any associated branding remain subject to their respective owners’ rights; this repository does not grant a separate artwork licence.

Production images are pre-generated in `public/images/`. Regenerate WebP delivery assets with `npm run assets`. Source PNGs are deliberately retained for provenance and do not ship in `dist/`. Fonts are self-hosted under their included SIL Open Font License notices.
