# Unslop: the catalogue of tells and what to do instead

Load when removing tells from an existing interface, or when you need to name precisely why something reads as generated.

## How tells work

A tell is a default that became visible because every generator picks it. Tells arrive in waves, and each wave is the previous wave's fix:

| Wave | The look | What it was fixing |
|---|---|---|
| 2023 to 2024 | violet and indigo gradients, gradient text, glass cards, glowing buttons, three icon cards, emoji bullets, centered headline with two buttons and a screenshot | nothing: the raw average |
| 2025 | eyebrow pills above headings, bento tiles, near-black with one neon accent, floating pill nav, fake dashboards of gray bars, pulsing "available" dot, fade-up on every section | "too colorful" |
| 2025 to 2026 | warm cream ground with terracotta accent, serif display as a shortcut to premium, one italic serif word in the headline, broadsheet hairlines with tiny mono labels, performative labels ("Field notes") | "too techy" |

Two consequences:

1. **Never fix a tell with a swap list.** "Use font X instead of Inter" is how the next wave starts. Replace a tell with a procedure: derive the value from this subject, or decide it on the card and write the reason.
2. **Avoiding the list is also a look.** A page that is only the absence of tells reads as empty. See "What goes in the cleared space" below.

### The four generated looks

If the result could be described by one of these, it was not decided:

1. Warm cream ground, high-contrast serif display, terracotta or clay accent.
2. Near-black ground, one neon or acid accent, glowing edges.
3. Broadsheet layout: hairline rules, zero radius, italic serif display, small tracked mono labels.
4. The SaaS card kit: identical rounded cards, one radius, one soft gray shadow, a gradient wash.

Test: could someone guess the aesthetic from the category alone ("fintech, so navy and gold")? Or from the category plus avoidance ("AI tool but not purple, so cream and serif")? Then rework it from the subject.

## Visual tells

| Tell | Why it reads as generated | Do instead |
|---|---|---|
| Purple or indigo gradient ground | most frequent template default of 2023 | a flat tinted neutral ground, and one accent reserved for the action |
| Gradient headline text | decoration covering a vague headline | solid ink, emphasis through weight and size, and a sharper sentence |
| Pill badge above the hero heading ("New", "Introducing v2") | boilerplate from every landing prompt | delete. If it links to a real release, make it a quiet text link |
| Eyebrow or kicker above every section heading | a label standing in for a heading that says something | write the heading so it carries the label's meaning |
| Glow blobs and blurred color orbs | fills an empty layout with color mud | structure by tone steps and scale, or a real picture |
| Glass cards on a gradient | simulated depth that hurts contrast and frame rate | opaque surfaces one tone step apart with a hairline border |
| Emoji as icons | free for a text model, no icon package needed | one icon set, one stroke weight, `currentColor` |
| Sparkle or wand icon for anything "AI" | signals AI without showing capability | name the feature by what it does and show its output |
| Icon in a tinted rounded square | adds visual footprint to an empty card | a bare icon at text size, or the real thing instead of an icon |
| One radius on everything | no awareness of nested geometry | a radius family with concentric steps |
| One soft gray shadow on every card | the framework default | one depth method, declared once (see `craft.md`) |
| Border plus wide soft shadow (ghost card) | two defaults stacked | choose border or shadow |
| Colored left border on cards and callouts | a 2018 template relic for "important" | tone change, an icon, or a heading |
| Hard offset shadow with thick black border | neobrutalism as a costume | only if the whole direction is neobrutalist and decided |
| Monospace for labels, nav and headings | "technical" costume | text face with tabular figures. Mono for code, IDs and keys |
| Tiny tracked uppercase labels everywhere | found on 57% of weak sites and 16% of strong ones in one gallery study | sentence case at a readable size |
| Numbered markers (01, 02, 03) on things that are not a sequence | borrowed editorial styling | position, scale and words. A real ordered list if order matters |
| Decorative hairlines, crop marks, grid lines, coordinates, local time | agency-site cosplay | space, tone and scale |
| Unstyled component-library look | shipped as installed | override tokens: ground, radius, density, type, icon set |
| Dark mode with pure black and saturated accents | "developer tool" default | tinted dark ground, elevation by lightness, lower chroma |

## Layout tells

| Tell | Why | Do instead |
|---|---|---|
| The stock sequence: centered hero, logo cloud, three features, bento, three pricing tiers, FAQ, footer | sections generated by probability | write the argument first. One claim and its proof per section. Delete sections with no claim |
| Three equal icon cards | 28% of weak sites, 1% of strong ones | one large demonstration with two or three supporting facts, or a typographic list at large size |
| Everything centered | symmetric layout needs no decisions | left-aligned text on a shared edge, with an asymmetric picture or product view |
| Bento grid with arbitrary spans | Apple-style grid copied for looks | size each cell by the weight of its content, or drop the grid |
| Four equal feature tiles | equal size means nothing is the main thing | enlarge the main feature until it is clearly first |
| Cards around everything, cards in cards | the container as a reflex | group with spacing. Keep cards for real objects |
| Same container and padding on every section | wrapper boilerplate | a measure for text, full width for large things, one margin pair |
| Hero number, small label, three stats and a gradient accent | the hero-metric template | lead with the most characteristic thing of this product |
| Split hero with a badge row, or centered headline over equal cards | "the template whatever color it wears" | a first screen composed for this subject (see `marketing.md`) |
| Floating pill navigation | 2025 default | a plain bar: wordmark, three to five links, one action |
| Nav on different margins than the content | assembled, not composed | one margin pair for everything |
| Half of each section empty | text column with nothing beside it | close the void with a picture, a second column, a list or a figure |

## Type tells

| Tell | Do instead |
|---|---|
| The reflex faces chosen without a reason (Inter, Roboto, Poppins, Montserrat, Space Grotesk, Plus Jakarta Sans, DM Sans, Outfit, Playfair Display, Fraunces, Instrument Serif) | choose a face for this subject and write why. A reflex face is fine when it is the product's real brand face |
| One word of the headline in italic serif or accent color | one face, one color. Let the words carry the emphasis |
| Headline running three or more lines | cut words until it fits two lines at every width |
| Nine near-equal font sizes | five to seven steps, far apart |
| Light gray body text for "elegance" | full-contrast ink for running text. Gray only for secondary |
| Lone word on the last line of a heading | `text-wrap: balance`, or cut a word |
| Centered paragraphs longer than three lines | left-align |
| Display face used for body, or body weight for everything | one job per face, visible weight steps |

## Copy tells

| Tell | Do instead |
|---|---|
| Stock verbs and adjectives: unlock, unleash, supercharge, seamless, elevate, empower, streamline, effortless, cutting-edge, next-gen, world-class, all-in-one, blazing fast, reimagine, revolutionize | the specific mechanism or number: "ships in a week", "38 seats", "sub-50ms" |
| Frames: "not just X, it's Y", "the future of", "say goodbye to", "take your X to the next level", "X, reimagined", "Welcome to" | state what it is and who it is for |
| Symmetric pairs and triads: "Built for speed. Designed for precision.", "Fast. Simple. Secure." | one plain asymmetric sentence. Use the number of items the content has, not three |
| Abstract feature titles: "Lightning fast", "Ironclad security" | the actual fact: "SOC 2 Type II", "edge cache in 310 cities" |
| Generic buttons: Learn more, Get started, Submit, Click here | verb plus object: "Start 14-day trial", "Save changes" |
| Invented proof: "Trusted by 10,000+ teams", fake ratings, stock portraits | real proof or none. Show the product working instead |
| Em dashes in every sentence, arrows after every link | one or two per page at most |
| A caption that explains the design | delete it |
| Restated labels: a "Features" label above "Our features" | drop the redundant label |
| "Welcome back" with a wave, "AI Assistant, Online", "Powered by AI" | open with what the person came to do |

## Motion tells

| Tell | Do instead |
|---|---|
| Fade-up on every section and element | nothing above the fold waits for scroll. One authored moment per page, quiet reveals below the fold, once |
| `hover:scale-105` on cards | raise contrast or border on hover. Scale is for press, and it goes down to 0.97 |
| Bounce and elastic easing on menus and modals | no overshoot on everyday UI |
| 100ms or slower stagger across ten items | about 30ms per item, capped near 250ms total |
| Linear or ease-in entrances, 500ms dropdowns | ease-out, 150 to 250ms |
| Popover scaling from 0 at the screen center | from the trigger, starting at 0.95 |
| Confetti on success | one small pulse or check, or a product-specific payoff |
| Spinner for everything, including 50ms waits | nothing under 100ms, reserved-space skeleton for long waits |
| Preloader, custom cursor, scroll hijacking, typewriter text | none of these. They cost usability and add no quality |

## Imagery tells

| Tell | Do instead |
|---|---|
| 3D blobs, glass shapes, isometric clip art, people at laptops | the product itself, or the subject's own objects |
| Mock UI made of gray bars | a real fragment of the product at true size with real data |
| Laptop or phone frame around a screenshot | the interface directly on the page, cropped like a picture |
| Stock photos of handshakes and sticky notes | real photographs of the subject, or none |
| Heavy noise over a rainbow gradient | grain at 2 to 4% opacity over a restrained texture, if texture is the decision |
| CSS or SVG imitating a photo, a material or a hand sketch | a real raster picture, or honest geometry |
| A different treatment on every image | one treatment and two aspect ratios for the whole page |

## Code tells

| Tell | Do instead |
|---|---|
| `transition-all`, `transition: all` | list the properties |
| Arbitrary values: `w-[347px]`, `text-[13.5px]`, `top-[73px]` | the spacing and type scales |
| `outline-none` with no focus replacement, no `:active`, no `:disabled` | all eight states |
| `<div onClick>` | `<button>` and `<a>` |
| Six nested wrapper divs | semantic elements and grid |
| `h-screen`, `100vh` | `100dvh` or `100svh` |
| `z-index: 9999` | a small named scale |
| Raw hex in components, 30 distinct colors | named tokens by role |
| Only the happy path: no loading, empty or error state | every async surface gets all three |
| Lorem ipsum, John Doe, Acme | real or plainly sample content from the subject's world |

Product-specific tells (the four KPI cards, green "+12.5%" pills, sparklines, dark navy sidebar) are in `product-ui.md`.

## The twenty unslop moves

A fast checklist from Charles Liu's "20 ways to unslop AI designs". Run it top to bottom on any generated screen.

1. Delete filler badges.
2. Drop redundant labels.
3. Remove the italic or accent styling from the random headline word.
4. Use mono only where it is needed.
5. Use a design system: consistent tokens and components.
6. Show the actual product.
7. Enlarge the main feature.
8. Group with spacing, not boxes.
9. Make headlines specific.
10. Emphasize one call to action.
11. Add one accent color.
12. Keep icons consistent.
13. Remove embellishments: glows, gradients, glow outlines.
14. Inner radius = outer radius minus padding.
15. Improve text contrast.
16. Wrap headlines properly.
17. Align by eye, not by pixels.
18. Use tabular numbers.
19. Add loading states.
20. Animate useful feedback.

Moves 1 to 4 and 13 subtract. Moves 5 to 12 decide. Moves 14 to 20 finish. That is the whole method in one list.

## What goes in the cleared space

When a tell is removed, the gap must be closed with one of these, never with another ornament:

- **Scale.** Make the main element bigger. A five-word headline at 64px beats nine words at 28px.
- **Complete real content.** The whole menu with prices, every plan with what is included, each real question with its answer. Thin sections are the commonest reason a clean page loses to a busy one.
- **The product doing its job.** A working fragment at true size with data that adds up.
- **A picture made for this subject.** One decisive image, large.
- **A flat field of color** from the subject's palette, used with conviction.
- **A state.** The loading, empty, error or success state that was missing.

If a section still looks empty, the answer is almost never to add something. Enlarge the main element or cut the section.

## Scanner rule map

`scripts/slop-scan.mjs` rule ids and where the fix lives.

| Rule ids | Fix in |
|---|---|
| ai-purple, gradient, gradient-text, glow, blob, glass, ghost-card, side-stripe, hard-shadow, one-radius, pure-black-white, color-sprawl | `craft.md` |
| reflex-font, mono-costume, micro-label, eyebrow, size-sprawl, no-text-wrap, no-tabular-nums | `craft.md` and this file |
| emoji-icon, sparkle-icon, icon-chip | this file |
| transition-all, bounce, scale-zero, ease-in, linear-ease, slow-ui, layout-anim, hover-scale, no-reduced-motion | `motion.md` |
| outline-none, div-click, zoom-disabled, paste-blocked, vh-unit, z-index-max, no-focus-visible | `interaction.md` |
| stock-phrase, generic-cta, welcome, em-dash-habit, placeholder-data | this file and `marketing.md` |

A FAIL is a tell that is almost never a decision. A WARN is wrong unless you can defend it to a designer in one sentence. Use `--allow rule` for a decision the brief really made (a purple brand), and say so in the report.
