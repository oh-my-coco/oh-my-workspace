# Craft: type, color, space, shape, depth, icons, imagery

Load when setting or checking any visual value. Every number here is a starting point that you confirm by looking at the render at shipped size.

## Starter tokens

Adapt the hue, the faces and the radius family to the decision card. Keep the structure.

```css
:root {
  --hue: 250;                                   /* the brand hue angle */
  /* neutrals are tinted toward the brand hue, never dead gray */
  --ground:  oklch(0.985 0.004 var(--hue));
  --surface: oklch(0.965 0.006 var(--hue));
  --raised:  oklch(1 0 0);
  --ink:     oklch(0.21 0.015 var(--hue));
  --muted:   oklch(0.48 0.015 var(--hue));      /* still 4.5:1 on ground */
  --border:  oklch(0.21 0.015 var(--hue) / 0.09);
  --border-strong: oklch(0.21 0.015 var(--hue) / 0.16);
  --accent:  oklch(0.58 0.19 var(--hue));
  --on-accent: oklch(0.99 0 0);
  --positive: oklch(0.52 0.13 155);  --negative: oklch(0.55 0.2 25);  --warning: oklch(0.72 0.15 75);

  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px;
  --space-8: 32px; --space-12: 48px; --space-16: 64px; --space-24: 96px; --space-32: 128px;

  --radius-outer: 16px; --radius-inner: 8px; --radius-control: 8px; --radius-chip: 4px;

  --shadow-color: 250 30% 20%;                  /* hue matches the surface it falls on */
  --shadow-float: 0 0 0 1px hsl(var(--shadow-color) / 0.06), 0 1px 1px hsl(var(--shadow-color) / 0.04),
                  0 2px 4px hsl(var(--shadow-color) / 0.04), 0 8px 16px hsl(var(--shadow-color) / 0.06);
  --shadow-modal: 0 0 0 1px hsl(var(--shadow-color) / 0.06), 0 4px 8px hsl(var(--shadow-color) / 0.04),
                  0 12px 24px hsl(var(--shadow-color) / 0.08), 0 32px 64px hsl(var(--shadow-color) / 0.14);

  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
}
@media (prefers-color-scheme: dark) {
  :root {
    --ground: oklch(0.16 0.01 var(--hue));  --surface: oklch(0.2 0.012 var(--hue));
    --raised: oklch(0.24 0.012 var(--hue)); --ink: oklch(0.95 0.005 var(--hue));
    --muted:  oklch(0.72 0.01 var(--hue));  --border: oklch(1 0 0 / 0.08);
    --border-strong: oklch(1 0 0 / 0.14);   --accent: oklch(0.68 0.15 var(--hue));
  }
}
html { color-scheme: light dark; background: var(--ground); color: var(--ink); -webkit-font-smoothing: antialiased; }
::selection { background: color-mix(in oklch, var(--accent) 25%, transparent); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
input, textarea { caret-color: var(--accent); }
a { text-underline-offset: 0.18em; text-decoration-thickness: 0.07em; }
h1, h2, h3 { text-wrap: balance; }  p { text-wrap: pretty; max-width: 65ch; }
```

## Typography

**Choosing faces (a procedure, not a list)**

1. Read the decision card's anchor. What does this subject's own printed and screen world look like: its labels, manuals, tickets, signage, instruments?
2. Pick a class from that, then a face in the class: tight grotesque, humanist sans, geometric, condensed, extended, text serif, display serif, slab, rounded.
3. One family is often right, especially in product UI. A second family needs a job only it can do (display against text, or mono for code).
4. Write the reason on the card. "It is clean and modern" is not a reason. "Category association" (serif for books, mono for developers) is not a reason either.
5. A reflex face is acceptable in three cases: it is the brand's existing face, it is a dense product UI where neutrality is the decision, or it is the platform system font on a native-feeling tool. Then tune it (tracking, stylistic sets, weights) so it reads as chosen.

Sources of faces worth browsing instead of the first page of Google Fonts: Fontshare, Google Fonts filtered by classification and sorted by anything but popularity, Pangram Pangram, Klim, Grilli Type, Displaay, Vercel Geist. Do not keep a personal shortlist: any list you reuse becomes your tell.

**Scale**

| Surface | Ratio | Typical steps (px) |
|---|---|---|
| Dense product UI | 1.125 to 1.2, fixed rem | 11, 12, 13, 14, 16, 20, 24 |
| Standard SaaS | 1.2 to 1.25 | 12, 14, 16, 20, 24, 32, 48 |
| Marketing and showcase | few steps, far apart, fluid display | 14, 18, 24, 48, then display at 5 to 12vw |

- Marketing: display at least 4 times body. Strong gallery sites set their largest text near 8vw. Weak ones near 5vw. Several strong sites use only two or three sizes with nothing between.
- Product UI: no fluid type. Fixed steps, and no figure of 48px or more: it reads as a landing page.
- Fluid display: `font-size: clamp(2.5rem, 1rem + 6vw, 7rem)`. Check 390 and 1440 wide.

**Tracking and leading by size**

| Size | Letter-spacing | Line-height |
|---|---|---|
| Display, 48px and up | -0.02 to -0.04em | 0.95 to 1.1 |
| Headings, 28 to 40px | -0.015 to -0.025em | 1.1 to 1.2 |
| Subheads, 18 to 24px | -0.01em | 1.25 to 1.35 |
| Body, 14 to 18px | 0 | 1.45 to 1.6 |
| Small, 11 to 13px | 0 to +0.01em | 1.35 to 1.45 |
| Uppercase labels | +0.04 to +0.08em | 1.2 |

- Never tighter than -0.05em. Check that descenders and ascenders do not collide below 1.0 leading.
- Light text on a dark ground needs a little more leading, a touch more tracking and often one weight step lighter or heavier depending on the face. Look, then adjust.
- Regular and medium weights carry most strong display type. Scale and spacing make a headline confident, not weight 800.

**Details**

- Measure 45 to 75ch for prose, 28 to 36ch in sidebars and tooltips. Tables can run wider.
- Paragraphs are separated by space or by first-line indent, never both.
- More space above a heading than below it (about 2 to 1).
- `font-variant-numeric: tabular-nums` on tables, prices, timers, counters, anything that updates. Check the digits really become equal width. If not, change the face.
- `font-optical-sizing: auto` on variable faces with an optical axis.
- Pull round and diagonal capitals (O, C, A, T, W) left by about 0.04 to 0.06em at display size so the edge looks straight.
- Curly quotes, real apostrophes, the ellipsis character, a non-breaking space between a number and its unit.
- Caps for at most three words, with added tracking. No justified text. No text shadow, stroke or gradient on type.
- Loading: WOFF2, only the weights used (two or three), preload the display face, `font-display: swap` for text, a fallback with `size-adjust` and `ascent-override` so nothing shifts. If the declared face did not load, the screenshots are meaningless: check.

## Color

**Pick a strategy first**

| Strategy | What it is | Use for |
|---|---|---|
| Restrained | tinted neutrals and one accent | most product UI, calm marketing |
| Committed | one saturated color owns 30 to 60% of the surface | brands with a strong color |
| Fields | each section is a flat full-bleed field, hard edges | marketing pages with chapters |

Color commits at the scale of the page or it stays out. Scattered small accents on a gray page is the default without polish.

**Rules**

1. Work in OKLCH. Lightness is perceptually even, so ramps and contrast are predictable. Keep the project's existing color space if it has one.
2. Neutrals carry a little of the brand hue: chroma 0.005 to 0.02. A tinted neutral looks chosen. Dead gray looks default.
3. Proportions for a restrained interface: about 90% neutral, 8% structure (borders, secondary text), 2% accent.
4. The accent goes on the primary action, the current selection and at most one more thing. Headings, icons, bullets, borders and underlines stay ink.
5. Roles, not swatches: ground, surface, raised, ink, muted, border, accent, on-accent, positive, negative, warning, plus data colors. A raw hex inside a component is a second palette.
6. Build ramps by changing lightness and reducing chroma toward both ends. A 12-step ramp covers: two backgrounds, three interactive fills, three borders, two solids, two text tones.
7. Status colors are reserved for state. They are not brand colors and not chart categories.
8. Secondary text on a colored surface is that surface's hue at different lightness, or ink at about 70% opacity if contrast holds. Never gray.
9. Light or dark is chosen from one sentence about where it is used: who, where, under what light. Not from the category.

**Dark mode**

- Tinted deep ground (lightness 0.14 to 0.2), not `#000`, unless true black is the decided style.
- Elevation by lightness: each layer about 0.03 to 0.04 lighter. Ground, surface, raised, popover.
- Lower the chroma of accents and status colors by about a quarter.
- Text near 0.95 lightness, not pure white. Two secondary tones far enough apart to tell.
- Shadows barely show on dark. Use the lighter surface and a top inner highlight: `inset 0 1px 0 oklch(1 0 0 / 0.08)`.
- Test both themes separately. Never infer one from the other.

**Contrast**

- Body and placeholder text 4.5:1. Large text (24px, or 18.5px bold) and interface marks, icons and focus rings 3:1.
- APCA, if you use it: Lc 75 for body, 60 for 16px bold or 20px text, 45 for large headings and non-text.
- Check hover, focus, disabled, text on images and both themes. The lightest gray that still holds 4.5:1 on white is about `#6b6b6b`. Placeholder gray `#9ca3af` fails.
- Explicit colors beat stacked alpha overlays for text: alpha makes contrast depend on what is behind.

**Gradients, when earned**

- Interpolate in OKLCH (`linear-gradient(in oklch, ...)`) to avoid the gray dead zone.
- Add grain at 2 to 4% opacity to stop banding.
- Never on text, buttons or card fills by default.

## Space and layout

- Base 4px. Scale: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. No values between.
- Proximity sets grouping: label to control 4 to 8px, between fields 16px, between groups 24 to 32px, between sections 64 to 128px on product pages and 120 to 240px on marketing pages (72 to 112px on phone).
- A section gap is clearly larger than any gap inside a section.
- One pair of outer margins, 16 to 32px, never under 16px on phone. Nav, content and footer share it.
- Count the left edges on a screen. Two or three vertical lines, reused. Six means nothing was decided.
- Constrain the measure of text, not the whole page. Large things can run full width. Cap very wide layouts around 1760 to 1920px.
- Use `gap` for sibling rhythm, container queries for components that live in several contexts, `min-width: 0` on flex and grid children that hold text.
- Squint test: with the screen blurred, can you still name the first, second and third thing?
- Rest versus hole: empty space is a rest when something closes its far side (a picture, a second column, large type, a corner element). Otherwise it is a hole. A blank stretch over half a screen is a hole.
- Z-index is a small named scale: base 0, raised 10, sticky 100, dropdown 200, sheet 300, modal 400, popover 500, toast 600, tooltip 700.

**Optical corrections (after the math)**

- A play triangle sits 1 to 2px right of center in its circle.
- A button with an icon on one side gets about 2px less padding on that side.
- Circles and round letters need to be slightly larger than squares to look equal.
- Icons beside text align to the text's cap height or x-height center, not the line box.

## Shape

- Choose one radius family on the decision card: square, tight (4 to 8px), soft (12 to 20px). Strong sites are bimodal: square or fully decided round. A lone 12 to 16px on everything is the generated default.
- **Concentric corners:** inner radius = outer radius minus the padding between them. Outer 32 with 8 padding gives inner 24. Outer 16 with 12 padding gives inner 4. If the padding is larger than the outer radius, the inner corner is square or 2px.
- Pills are for small controls: chips, toggles, tags. Not cards.
- For Apple-style continuous corners use `corner-shape: squircle` where supported, with plain `border-radius` as the fallback.

## Depth

Pick one method for resting surfaces and declare it once.

| Method | Recipe | Fits |
|---|---|---|
| Tone step | surface 2 to 6 lightness points from ground, no line | marketing pages, calm product UI |
| Hairline | 1px, ink at 6 to 10% alpha on light, white at 6 to 12% on dark. Hover 12 to 16%, selected 20% | dense product UI |
| Layered shadow | 2 to 5 stacked layers, each doubling offset and blur, each 3 to 8% alpha, tinted to the surface hue | things that float, or one hero surface |

- A crisp edge without a border: make the first shadow layer `0 0 0 1px` at about 6% alpha.
- A lit top edge on dark or colored controls: `inset 0 1px 0 oklch(1 0 0 / 0.1)`.
- Tint the shadow with the environment. A card over a sky gets shadows in sky blues, not gray.
- Elevation scale: resting none or 1px, dropdown medium, modal large. Bigger surfaces get deeper, softer shadows.
- A zero-offset colored halo is decoration, not depth.
- Images get a 1px inner outline at about 8% ink so light pictures do not melt into the ground.

**Materials (translucency), when earned**

- Use on chrome that content scrolls under: nav bars, toolbars, sheets. Example: `background: oklch(1 0 0 / 0.6); backdrop-filter: blur(20px) saturate(180%); border-top: 1px solid oklch(1 0 0 / 0.4);`
- Never stack a light translucent layer on another. Heavier material for structure, lighter for interactive things.
- Where content meets floating chrome, fade with a small gradient mask instead of a hard divider.
- Text on a material: more contrast, slightly heavier weight. Put color on a solid layer.
- Enter by animating blur and scale together, not opacity alone.
- Honor `prefers-reduced-transparency` (solid background, no blur) and `prefers-contrast: more` (solid background and a defined border).

## Icons

- One set, one stroke weight (1.5px at 20 to 24px, 2px at 16px), one corner and cap style, filled or outline but not mixed at one level.
- Sizes from tokens: 16, 20, 24. In dense UI icons stay 16px.
- `currentColor`, aligned to the text beside them, 3:1 contrast when they carry meaning.
- Decorative icons get `aria-hidden`. Icon-only buttons get an accessible name.
- If a list needs an icon per row to look finished, the rows have too little content.

## Imagery

- Preference order: the product's own pictures, real fragments of the real interface, pictures generated or found for this exact subject, drawings of the subject's own objects, type and color alone. Stock stand-ins are last and must be reported as stand-ins.
- A picture either leads its screen (60% or more of it) or stays small (under 10%). The middle is the weak zone. About a third of a marketing page's area in pictures, with some screens holding none.
- Two aspect ratios cover three quarters of the pictures. One treatment for all of them: untouched, grayscale, or multiplied onto a field.
- `object-fit: cover` with a chosen `object-position`. Explicit width and height. Lazy load below the fold. `fetchpriority="high"` on the hero.
- No device frames, no browser chrome, no drop shadows under screenshots. Show software as a real HTML fragment at true size with data that adds up.
- Text over a photo sits on a calm region, or on a neutral scrim (40 to 55% black) under the text only.

## The texture menu

When the decision is that a surface should not be flat, choose one material from the subject's world and commit to it. Catalogued by Charles Liu as "22 backgrounds to make designs less flat":

felt, fluted glass, thermal gradient, water ripples, speckled graphite, single-hue landscape, blueprint grid, halftone, grainy gradient, grass, dithered image, paper, contour lines, cloud sky, pixel mosaic, lens distortion, stippled gradient, square-dot grid, blurred photo, iridescent shapes, impressionist painting, ASCII and pixels.

Rules for using one:

- It must come from the subject: sky for a flight tracker, contour lines for a mapping tool, paper for a letter, graphite for a hardware product.
- One texture per surface, behind the content, never under body text without a solid layer.
- A real raster or shader beats a CSS imitation. Fake material is one of the strongest generated tells.
- Add film grain over any gradient to remove banding.
- Raise the contrast of whatever sits on top after adding it.
