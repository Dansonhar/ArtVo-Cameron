# Moonlight Garden: design and source notes

## Direction

“Follow the moon. Find your magic.” A garden of immersive art and larger-than-life installations, with playful illustrated discovery by day and atmospheric illuminated scenes by night. The whole site switches between warm cream/purple and midnight violet/moonlight gold. Rainbow colours remain a shared visual thread.

The site replaces the previous Starvalley slide/balloon/luge positioning. Those experiences have not been assumed to belong to Moonlight Garden or share its admission.

## Supplied materials used

- **MoonLightGarden Map.jpeg:** displayed as the garden concept overview, used in the daytime hero, and cropped through CSS for attraction previews. An unchanged source copy is retained as `design-assets/moonlight-map-original.jpeg` and an encoded WebP lives in `public/images/moonlight/map.webp`. Hotspots follow its approximate illustrated positions. The drawing is not a surveyed navigation or access map. Pictured retail branding is not represented as a confirmed operating tenant.
- **Moonlight Garden Lighting Design Concept Proposal-20260620.mp4:** supplied concept stills at approximately 12.52s (museum), 25s (whale plaza), 37.52s (rainbow arches), 62.52s (storybook/carriage), and 87.52s (pavilion). A silent 25-second excerpt from 25s supports the evening chapter. These are proposed scenes, not visitor photographs or operating-show announcements.
- **ARMANI CAMERON - VIDEO 4 (Artvo Agropark)- 26.09.02.mp4:** construction poster and silent 14-second excerpt starting at 25s. The on-screen date is 02 September 2026. These images establish progress at filming, not current opening status.
- **Christmas finallllll.mp4:** compressed silent portrait teaser and opening-frame poster. Shows physical fabrication, the pink bear, whale, storybook and landscaping. It supports the human making-of story.
- **GO Communications proposal:** informs fairytale storytelling, illustrated journeys, daytime/nighttime positioning and the craftsmanship narrative. Its April 2027 date remains explicitly a proposal target. Agency fees, stakeholder strategy, campaign entitlements, proposed partnerships and speculative record claims are not published.
- **Lenggong site visit report:** reviewed as separate Perak eco-tourism/site-development context. Its acreage, roads, accommodation plans and destinations are not imported into Cameron visitor information. The source document is not published.

## Shared Drive refinement

The original **Moon Light Garden Logo (Develop)\_Ori Colour.png** is used directly, resized for delivery as `moonlight-logo.png`. The crescent, star, lettering, spacing and proportions are retained. CSS gives the supplied white artwork a dark-purple treatment by day; the source artwork is not redrawn.

Three supplied Astrobani PNG poses are encoded as WebP with their original white backgrounds intact. Deliberate white picture frames integrate them into both palettes. The mascot introduction and optional journey use the supplied 87-page story: Astrobani, the greeting “Dal-Bit!”, the maze, Wal the pink whale and a return toward the moon. This is a short editorial adaptation, not a claim that a new on-site activity is operating. No full story PDF, lyrics or personal name cards are published.

The archive’s **Daytime theme park map\_.jpg** and **Night_Final-2_Park-Map.jpg** supply the day/night map pair. Their matching legends support 21 discoveries: map numbers 1–20 and 22. Number 21 is Habu Exit and is not presented as an attraction. Day/night hotspot coordinates are separate and follow the printed badges. The adjacent button list is the accessible alternative; full-size local map links support closer viewing. Map facility icons are part of source artwork, not verified visitor-service announcements.

Each landmark has its own supplied illustration for the daytime card and a related proposed night scene from **Moonlight Garden Lighting Design Concept Proposal (EN)-261030.pptx**. The main night hero uses its Starlight Rainbow scene (slide 31); the giant moon uses the giant-moon concept from slide 30, not the stage’s smaller crescent. Key scenes include the maze (slide 4), whale plaza (6), Secret Garden (7), Candy Land’s birthday installation (10), Fairytale carriage (12), Hobbit House (13), SugarCloud (16), Butterfly Garden (17), The Pavilion (19), Teddy Swing (20), Starway (21), Cameron Path (25), Galaxy Walk (26), Starlight Forest (27), Blossom Trail (29), ArtVo Stage (32), mirror frames (34), rocket playground (36) and museum facade (41). These are proposed composites, not photographs of completed night operation. The daytime experience panel uses the supplied rainbow render rather than a construction photo.

The site initially shows eight featured discoveries, with a control to reveal all 21. Category filters show their matching attractions. Old saved IDs are retained through the name updates. Four optional journeys include a new Astrobani selection, with maze → whale → moon stops inspired by the story rather than advertised as a navigational route.

## Naming and image accuracy

Attraction names and numbers follow the matching supplied map pair and are cross-checked against signboard-folder names. Individual signage files and the full Drive collection were not all readable; no claim of complete Drive review is made. “SugarCloud” and “Rock-it! Playground” use the signboard naming style. Final operator approval and operating availability still need confirmation.

No AI-generated replacement logo, mascot or park imagery was created. The old Starvalley image is historical source material only. The initial broad development render’s balloon, glamping and luge experiences are not represented as Moonlight Garden attractions.

## Public asset preparation

Video derivatives remove the soundtrack, resize for delivery and use fast-start MP4 encoding. They require explicit playback, do not autoplay, and preload only posters until requested. Image stills are direct frame extracts; the map is encoded without content changes. Reproduction commands are in `scripts/prepare-media.mjs`. Confidential PDFs and original large video files are not part of the repository.

## Behaviour

Day/night preference and saved attraction IDs persist locally. Enquiry name/email/message values stay in memory while the dialogue is open. Submitting the form prepares a reviewable draft; only the visitor’s own email application can send it. No analytics, tracking, reservation system or server data storage is introduced.

## Operator confirmation needed

Final operator approval of brand asset variants and attraction naming; final opening; rates and booking system; museum content; day/evening admission; weather and accessibility policies; parking and entrance; moon dimensions and any independently awarded record status. Public retail and partnership references need approval before being promoted as confirmed offers.

## Celestial and scroll motion enhancement

The existing routed redesign, Fredoka typography, portal spring tilt, headline masks, source imagery, attraction content, ticket dialog, map zoom and business enquiry flow are retained. Motion/React continues to own those component animations. `Celestial.tsx` adds a decorative responsive SVG environment driven by one GSAP timeline: the outgoing body sets toward the right-hand western horizon, the incoming body rises from the left-hand eastern horizon, and the sky passes through warm/twilight colours over 2.8 seconds. Incoming bodies are repositioned only while hidden behind the horizon. Toggle requests are serialised and coalesced to the latest desired theme. No timer-based sun/moon swaps are used.

`useParkMotion.ts` integrates Lenis with GSAP's ticker and ScrollTrigger on fine-pointer devices, with one animation clock and cleanup on route changes. Touch devices retain native scrolling. Existing hash routes, focus management and section navigation remain in place. Dialog scrolling and inner lists are excluded from smoothing. The desktop garden map sticks during its discovery sequence and progressively highlights its hotspots; accessible list controls and zoom stay available throughout.

Additional pointer depth, portal border highlights, directional button fills, rolling ticket labels, arrow feedback, golden ticket shimmer and landmark-specific moon/maze/lagoon responses supplement the existing motion language. Decorative button layers are bounded and never capture pointer events. The Pause Motion control disables ambient/interpolated motion; system reduced-motion preferences remove smoothing and replace celestial travel with immediate final states. No images or branding were generated or replaced by this enhancement.

## Scroll-driven day in the garden

The home page's Day & Night section is a pinned scene (`DayNight.tsx`, `Sky.tsx`) whose time of day follows scroll: the sun rises at the left (east), crosses a steep equatorial arc and sets behind the highland ridges at the right (west) while the full moon rises in the east. Sky colour, landscape light and shade, clouds, mist, stars, garden lamps and the Hobbit House photo all follow the same time value, and scrolling up runs it backwards. Each chapter declares its time (`data-time`), so copy and sky agree at every viewport size. The opening sky's sun/moon sequence remains `Celestial.tsx`; the scene honours the Pause Motion control and reduced motion by holding each chapter's time, and scrubbing uses Lenis when it is active. Magnetic pull is reserved for the main ticket calls to action.
