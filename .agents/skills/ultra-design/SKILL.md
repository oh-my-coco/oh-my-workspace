---
name: ultra-design
description: One design skill for building, redesigning, de-slopping, polishing and reviewing any interface (landing pages, SaaS apps, dashboards, components, forms, mobile screens) so it reads as the work of a senior product designer instead of a generator. Use it whenever the user asks to design or build UI, says a page looks generic, templated, "AI-made" or sloppy, asks to "unslop", polish, make it premium, Apple-like, Linear-like or SaaS-grade, or wants a design review, a motion pass or a design-system cleanup. Covers slop detection (with a scanner script), art direction, typography, color, layout, depth, Apple-style motion and materials, product-UI and data rules, accessibility, UX copy and a look-and-fix review loop.
---

# Ultra Design

Slop is not ugliness. Slop is a design where nothing was decided: every value is the first one a generator reaches for, so the result is the average of every page ever made. Purple gradient, pill badge, three icon cards, fade-up on scroll.

Swapping the purple for beige and the sans for a serif does not fix it. That only produces the next recognisable default. The fix is always the same three moves, in this order:

1. **Subtract** everything that was not decided.
2. **Decide** the few things that carry this product, and write them down.
3. **Finish** every remaining detail to a measurable craft floor.

Then look at the real render and repeat, at most three rounds.

## Step 0. Read the situation

Do this before touching anything.

**What kind of surface is it?** The surface, not the company, sets how much expression is allowed.

| Surface | Examples | The design's job | Expression | Load |
|---|---|---|---|---|
| Marketing | landing, pricing, launch page | make one claim and prove it | high: one idea carried through | `references/marketing.md` |
| Product | app UI, dashboard, settings, inbox, editor | let people work fast and trust the data | low: precision is the brand | `references/product-ui.md` |
| Reading | docs, blog, changelog | comprehension | frame may have character, the text column stays calm | `references/craft.md` |
| Showcase | portfolio, gallery, case study | the work leads, interface recedes | high but quiet chrome | `references/marketing.md` |

A developer tool's landing page is Marketing. A fashion brand's order history is Product.

**What is the job?**

| Job | Do |
|---|---|
| Unslop or polish an existing UI | The unslop pass below. Keep stack, content and behavior. |
| New build | The new-build run below. |
| Review only | `references/review.md`. Report, change nothing. |
| Motion pass | `references/motion.md`. Motion comes last, after the still design is right. |
| One component | Match its surroundings. Skip the decision card, still run the craft floor. |

**What is already true?** Find the brand, the real content, the real assets and any existing design system before inventing anything.

- The brief wins. If the user pins a font, color, style or era, honor it even where this skill warns against it.
- Polish is not a concealed redesign. Inherit the incumbent identity unless a redesign was asked for.
- Never invent proof: customers, quotes, logos, prices, benchmarks, ratings. Sample content (menu items, plan names, demo data) is fine when labeled in your report.

## The unslop pass (existing UI, one go)

1. **Look first.** Run the page. Screenshot desktop (1440 wide) and phone (390 wide). Run the scanner and read every line:
   `node <skill-dir>/scripts/slop-scan.mjs <src-dir>`
   Write down in one sentence what a stranger understands in five seconds. If the answer is "a SaaS page", that is the finding.
2. **Subtract.** Delete in this order, checking the page still makes sense after each. Details and fixes in `references/unslop.md`.
   1. Pill badges, eyebrows and kickers above headings
   2. Gradient text, glows, gradient blobs, decorative blur
   3. Emoji and sparkle icons used as icons
   4. Icons sitting in tinted rounded squares
   5. Redundant labels, restated headings, filler sentences, fake proof
   6. Accent styling on one random headline word
   7. Decorative monospace and tiny tracked uppercase labels
   8. Cards around things that spacing could group, and cards inside cards
   9. Borders plus shadows on the same surface
   10. Animation that plays on everything
3. **Decide.** Fill in the decision card below. Five decisions and one signature.
4. **Rebuild hierarchy.** One dominant element per screen. One primary action per screen. Enlarge the main thing instead of adding things. Show the actual product, not an illustration of it.
5. **Finish.** Apply the craft floor below, top to bottom.
6. **States and feedback.** Every control gets hover, focus, active, disabled, loading, error and success. Every async surface gets loading, empty and error. See `references/interaction.md`.
7. **Motion last.** Feedback under the hand first, then one authored moment. See `references/motion.md`.
8. **Verify by looking.** Screenshot again at both widths, run the scanner again, run the tests in `references/review.md`. Fix the three most visible problems. Stop after three rounds or when a round finds nothing a stranger would notice.

**The avoidance trap.** A page with every tell removed and nothing put in its place is an empty page with good manners, and in blind tests it loses to a busy page full of tells. Fill the space you cleared with scale, complete real content, the real product, a picture made for this subject, or a flat field of color. Never with a new ornament.

## New build

1. **Brief.** Subject, audience, the one action, stack, brand, and which assets truly exist. If something blocking is missing, ask once. Otherwise decide and state your reading in one line.
2. **Inventory.** List 8 to 12 things only this subject has: its name and what it means, its output, its numbers, its constraint, its materials, its rituals, its printed artifacts, its place. This list is where the idea, the palette and the pictures come from.
3. **Baseline, then beat it.** Write down the page this category always ships, and its obvious opposite. Both are the rut. Your first idea is the category average, so sketch three directions that differ on a different axis each (hierarchy, layout shape, type system, color strategy, density) and choose by fit to the inventory.
4. **Decision card.** Below.
5. **Words before markup.** Write the copy deck as plain text. One claim per section, with its proof. Delete sections that have no claim.
6. **Build still.** Tokens first, then the first screen at desktop and phone, then each section. No motion yet.
7. **States, then motion, then verify** as in the unslop pass.

## The decision card

Write this before code, in your reply or in a `DESIGN.md`. If a line could be pasted into a competitor's card unchanged, it is not decided yet.

```
Surface:    marketing | product | reading | showcase
Anchor:     the one thing only this product has that the design is built from
            (competitor test: swap in the nearest rival. Still true? Then it is a category, not an anchor.)
Type:       1 or 2 families with roles, and the scale steps
Color:      strategy (restrained | committed | fields), ground, ink, one accent, in OKLCH
            light or dark chosen from where and how it is used, not from the category
Shape:      radius family (square | tight 4 to 8 | soft 12 to 20 | pill for small controls only)
Depth:      ONE method for resting surfaces (tone step | hairline border | layered shadow)
Density:    spacing base, row and control heights
Motion:     duration and easing tokens, spring or curve
Signature:  the single bold thing. Marketing: one live, interactive or moving element made from the anchor.
            Product: one element only this product could have (its own chart, its own unit, its own flow).
```

## The budget of one

Polish is mostly a budget. Spend each of these once.

- One accent color, on the primary action and at most one other thing. Under 10% of any screen. Under 5% in product UI.
- One primary action per screen. Everything else is a quiet button or a text link.
- One signature moment. Everything else holds still.
- One depth method for resting surfaces. Shadows are for things that float.
- One icon set, one stroke weight, sizes from tokens.
- One radius family, with nested radii stepping down.
- One or two typefaces. A third needs a job nothing else can do.
- One name per concept and per action through the whole flow.

## The craft floor

These apply to every surface. Full values and rationale are in `references/craft.md`.

**Type**
1. Body 16 to 18px on marketing and reading pages, 13 to 14px in dense product UI. Nothing below 11px.
2. Line height falls as size rises: about 1.5 for body, 1.2 to 1.3 for headings, 1.0 to 1.1 for display.
3. Tracking is set per size: display (48px and up) -0.02 to -0.04em, headings -0.01 to -0.02em, body 0, small uppercase +0.04 to +0.08em. Never tighter than -0.05em.
4. Measure 45 to 75 characters. Set it with `max-width` in `ch`.
5. `text-wrap: balance` on headings, `text-wrap: pretty` on paragraphs. No one-word last line.
6. `font-variant-numeric: tabular-nums` on every number that sits in a column, updates live or is compared.
7. Hierarchy comes from size, weight, tone and space together. Few sizes, far apart.
8. Real typography: curly quotes, the ellipsis character, non-breaking space between number and unit.

**Color**
9. No pure `#000` or `#fff` for large areas. Tint neutrals toward the brand hue (OKLCH chroma 0.005 to 0.02).
10. Body text at least 4.5:1, large text and interface marks at least 3:1, in both themes, measured.
11. Secondary text is the same hue at lower contrast, never gray on a colored surface.
12. Dark mode is designed, not inverted: elevation by lighter surface, lower chroma, slightly lighter weight.
13. Color carries meaning (state, data, the one action). It is never the only carrier.

**Space and shape**
14. A 4px base. Space inside a group is smaller than space between groups. More space above a heading than below it.
15. Concentric corners: inner radius = outer radius minus the padding between them.
16. Align by eye after aligning by number: play icons, text against icons, round letters at a left edge.
17. One pair of outer margins shared by the nav and all content. Edges line up on 2 or 3 vertical lines, not 6.
18. Hit targets at least 44 by 44px on touch (24 by 24 is the hard minimum). Extend the hit area past the visual with padding or a pseudo-element.

**Depth**
19. Borders are hairlines at low alpha (black at 6 to 10% on light, white at 6 to 12% on dark), not solid gray.
20. Shadows are layered (2 to 5 stacked, each doubling offset and blur), low alpha, and tinted with the surface's hue. No single `0 4px 6px rgba(0,0,0,.1)`.
21. Border or shadow on a resting surface, never both. A 1px border under a wide soft shadow is a ghost card.

**Interaction**
22. Respond within 100ms, on pointer down where possible. Anything slower than 400ms needs visible progress.
23. Press feedback on every pressable: `scale(0.97)` for about 100 to 150ms.
24. Visible `:focus-visible` ring, 2px, offset 2px, in the accent. Never `outline: none` without a replacement.
25. Reserve space for everything that loads. Skeletons at real size. Nothing jumps.
26. Style the surfaces nobody draws: selection color, caret, scrollbar, focus ring, underline offset.

**Motion**
27. Enter with ease-out, move with ease-in-out, never linear, almost never ease-in. Routine UI motion is 150 to 250ms. Exits are 20 to 35% shorter than entrances.
28. Popovers and menus grow from their trigger (`transform-origin` at the trigger) starting at `scale(0.95)`, never from 0 and never from the center.
29. The more often something is used, the less it animates. No bounce on everyday UI.
30. Animate `transform` and `opacity`. Never `transition: all`. Honor `prefers-reduced-motion` with a gentler version, not with nothing.

**Words**
31. Headlines are specific claims a competitor could not sign. Buttons are verb plus object. Sentence case.
32. Errors say what happened and how to fix it. Empty states say what will be here and offer the first action.

## Earned devices

Nothing here is banned. Each is slop when it is a default and fine when it is a decision.

| Device | Slop when | Earned when |
|---|---|---|
| Gradient | purple-to-blue wash, on text, on buttons | a texture with grain from the subject's world, or one area fade under a line chart |
| Shadow | one gray soft shadow on every card | layered and tinted, on things that float, or one hero surface |
| Blur and glass | decorative frosted cards | chrome that content scrolls under, with a bright top edge |
| Monospace | "technical" costume on labels and headings | code, IDs, keys, aligned figures |
| Cards | the page structure, nested, identical trios | a real object: a plan, a file, a message |
| Uppercase small label | above every heading | one real category marker, or table headers in a data-dense tool |
| Bounce and spring overshoot | menus, modals, everyday toggles | a release that carried momentum, or one rare celebratory moment |
| Serif display | a shortcut to "premium" | the subject has an editorial or literary voice |
| Dark mode | "developer tool, so dark" | it is used at night, on big screens, or for media |
| Illustration and 3D | generic blobs, isometric clip art | drawn from this subject's own objects |
| Background texture | noise on everything | one material from the subject (see the texture menu in `references/craft.md`) |

## Reference map

Load only what the job needs.

| File | Load when |
|---|---|
| `references/unslop.md` | removing tells, or you need the catalogue of tells and their fixes |
| `references/craft.md` | setting type, color, spacing, radius, depth, icons, imagery, backgrounds |
| `references/motion.md` | any animation, gesture, spring, transition or scroll effect |
| `references/marketing.md` | landing pages, heroes, sections, page copy, imagery, art direction |
| `references/product-ui.md` | dashboards, tables, charts, KPIs, settings, forms inside apps, data honesty |
| `references/interaction.md` | states, forms, accessibility, touch, keyboard, edge cases, hardening |
| `references/review.md` | critiquing, scoring, the look-and-fix loop, the report format |
| `references/examples.md` | worked before-and-after cases and the vocabulary of named techniques |
| `references/sources.md` | where each idea came from |

`scripts/slop-scan.mjs` is a zero-dependency Node scanner for source files. It prints `file:line  rule  message`, a stats block (distinct colors, font sizes, radii, shadows) and exits 1 when it finds a FAIL. Flags: `--json`, `--allow rule,rule`, `--quiet`. A line containing `ultra-design-ignore` is skipped. Treat a clean scan as the floor, not the result: it cannot see hierarchy, proportion or whether an idea exists.

## Report

End every job with a short report: the decision card as built, what was removed, what was added in its place, the scanner result before and after, what you looked at (which widths, which states), any sample content or stand-in imagery the user must replace, and anything you did not verify. Do not claim a check you did not run.
