# Design and content notes

## Direction

“A mountain full of adventures”: forest green and warm cream, orange and yellow highlights, oversized Bricolage Grotesque headings, Georgia italics, balloon sketches, rainbow slide imagery, field-note postcards and a perforated ticket treatment. Amusement attractions lead; accommodation and dining support the visit.

## Visual assets

- `design-assets/park-overview-original.png`: the aerial park rendering supplied by the user in the conversation.
- `design-assets/park-clean.png`: clean artwork derivative produced using the built-in `image_gen` tool. This remains concept artwork, not a photograph of operational facilities.
- `public/images/park-hero.webp`: optimised 1536-pixel derivative.
- `public/images/park-mobile.webp`: optimised 900-pixel derivative.
- `public/images/park-overview.webp`: optimised original labelled rendering.

Attraction illustrations use CSS crops of the same clean rendering. No unrelated stock rides or invented facilities are depicted. The route diagram and balloon sketches are decorative illustrations, not additional physical park features.

### Exact image editing prompt

> Use case: precise-object-edit. Asset type: clean park concept artwork for a website hero and attraction image crops. Edit the supplied image ONLY to remove all white text labels, white callout lines and white dots, seamlessly reconstructing the small areas behind them. Preserve the original aerial rendering, landscape, hot-air balloons, all park attractions, rainbow slide, glamping, buildings, roads, camera angle, composition, lighting, colors and aspect ratio. Do not add anything, do not redesign any attractions, do not add new text, logos, watermarks or decorative elements. Deliver the same detailed image without any annotations at high resolution.

The tool produces an approximate derivative, so the original is retained and available in the park overview. Generated output was copied from the tool’s generated-images directory into this repository; the website never relies on external temporary files.

## Reference material

- [Official township leisure overview](https://armanicameron.com.my/leisure/)
- [Township website](https://armanicameron.com.my/)
- [Moonlight Garden placeholder](https://armanicameron.com.my/moonlight-garden/)
- [Official township contact](https://armanicameron.com.my/contact-us/)
- [Township residential brochure](https://armanigroup.com.my/wp-content/uploads/2024/01/Armani-Cameron-Residence-Brochure-1.pdf)

The website follows the supplied rendering for the attraction list. It does not represent the township’s sales-gallery hours as park opening hours, quote residential property prices as ticket rates, or invent live booking availability.

## Before an operator launch

Confirm the official name and artwork permissions; supply the park logo, operating status, prices, visitor entrance, weather and accessibility details, participation rules and a dedicated contact. Replace concept content as appropriate and connect ticketing to the operator’s booking service.
