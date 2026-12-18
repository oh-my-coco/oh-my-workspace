# ultra-design

An agent skill for building, redesigning, de-slopping and reviewing interfaces so they read as the work of a product designer instead of a generator.

Slop is not ugliness. It is a design where nothing was decided, so every value is the first one a generator reaches for. The fix is three moves in order: subtract what was not decided, decide the few things that carry this product, and finish every remaining detail to a measurable floor. Then look at the real render and repeat, at most three rounds.

## What it does

- Sorts every job by surface (marketing, product, reading, showcase) and loads only the rules that surface needs, via the reference map in `SKILL.md`.
- Removes the common tells of generated UI in a fixed order, with a catalogue of each tell and its replacement: `references/unslop.md`.
- Sets a craft floor for type, color, space, shape and depth, with starter tokens and a texture menu: `references/craft.md`.
- Covers motion as timing, easing, springs, gestures and reduced motion, applied after the still design is right: `references/motion.md`.
- Gives separate rules for landing pages (argument before layout, one live thing) and for product UI (data truth, tables, charts, density): `references/marketing.md`, `references/product-ui.md`.
- Defines states, forms, keyboard, touch, accessibility and hardening checks: `references/interaction.md`.
- Ships a zero-dependency scanner that flags tells in source files: `scripts/slop-scan.mjs`.
- Runs a look-and-fix review loop with tests, scoring and a report format: `references/review.md`.

## Install

Claude Code, personal skill (available in every project):

```bash
git clone https://github.com/envyxyz/ultra-design ~/.claude/skills/ultra-design
```

```powershell
git clone https://github.com/envyxyz/ultra-design "$HOME\.claude\skills\ultra-design"
```

Claude Code, project skill (committed with one repo):

```bash
git clone https://github.com/envyxyz/ultra-design .claude/skills/ultra-design
```

Other agents (Cursor, Codex and anything the `skills` CLI supports):

```bash
npx skills add envyxyz/ultra-design
```

## Use it

Ask in plain language. The skill description tells the agent when to load it.

```text
Unslop this page. Keep the stack and the content, fix the look.
Build a landing page for a small-batch coffee roaster. One action: buy the sampler.
Review the dashboard in src/app/analytics. Report only, change nothing.
Do a motion pass on the onboarding flow.
Polish this dashboard so it feels like a work tool, not a template.
Make this pricing card match the rest of the page.
```

## The method

1. **Subtract.** Delete pill badges, gradient text, glows, emoji icons, icon chips, filler copy, nested cards, border plus shadow, and animation on everything, in that order.
2. **Decide.** Fill in the decision card below before writing code.
3. **Finish.** Apply the craft floor: type, color, space, depth, interaction, motion, words.
4. **Unslop pass for an existing UI:** look first (screenshots at 1440 and 390 wide, run the scanner), subtract, decide, rebuild hierarchy, finish, add states, add motion last, verify by looking again.

The decision card:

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

The budget of one. Spend each of these once:

- One accent color, on the primary action and at most one other thing.
- One primary action per screen.
- One signature moment. Everything else holds still.
- One depth method for resting surfaces.
- One icon set, one stroke weight.
- One radius family, with nested radii stepping down.
- One or two typefaces.
- One name per concept and per action.

## The scanner

`scripts/slop-scan.mjs` is a zero-dependency Node 18+ script. It reads markup, style and code files, prints `file:line  rule  message`, then a stats block (distinct colors, font sizes, radii, shadow uses) and a result line. It exits 1 when it finds a FAIL.

```bash
node scripts/slop-scan.mjs src
node scripts/slop-scan.mjs src --json
node scripts/slop-scan.mjs src --quiet --allow ai-purple,gradient
```

| Flag | Effect |
|---|---|
| `--json` | Machine-readable summary, findings, project checks and stats |
| `--quiet` | Hide the source excerpt under each finding |
| `--allow rule,rule` | Turn off named rules, for example when purple is the brand color |

A line containing `ultra-design-ignore` is skipped, and a file containing `ultra-design-ignore-file` is skipped whole. Sample output from a small fixture with deliberate tells, trimmed:

```text
Hero.tsx
     1  WARN  reflex-font       Reflex typeface. Keep it only if it was chosen for this product.
     2  WARN  sparkle-icon      Sparkle or wand icon: the stock "AI" mark. Name the feature by what it does.
     5  FAIL  ai-purple         Reflex purple or indigo. Keep only if it is the brand color (then --allow ai-purple).
     5  WARN  gradient          Gradient. Earned only as a subject texture, a scrim under text on a photo, or one chart area fade.
     5  WARN  vh-unit           100vh breaks under mobile browser chrome. Use 100dvh or 100svh.
     6  FAIL  emoji-icon        Emoji used in the interface. Use one icon set, one stroke weight.
     6  WARN  eyebrow           Eyebrow or pill badge above a heading. Fold it into the heading or delete it.
     6  WARN  micro-label       Tiny tracked uppercase label. Keep one where it marks a real category, otherwise use sentence case.
     7  FAIL  gradient-text     Gradient text. Use weight, size or one solid color for emphasis.
     7  WARN  stock-phrase      Stock marketing phrase. Say the specific thing with a real noun or number.
     8  WARN  stock-phrase      Stock marketing phrase. Say the specific thing with a real noun or number.
     9  WARN  ghost-card        Border and shadow on the same surface. Declare depth once.
     9  WARN  hover-scale       Hover scale-up on a card or button. Raise contrast on hover instead, press to 0.97.
     9  FAIL  transition-all    transition: all. List the properties (transform, opacity, color).
     9  FAIL  div-click         Click handler on a non-interactive element. Use <button> for actions, <a> for navigation.

stats   2 files, 0 hex colors, 3 font sizes, 1 shadow uses
        radii: 2xl x2, 8px x1, xl x1
        sizes: xs x1, 6xl x1, lg x1

result  7 FAIL, 14 WARN
```

Rule ids by family:

| Family | Rule ids |
|---|---|
| Visual | `ai-purple`, `gradient-text`, `gradient`, `glow`, `blob`, `emoji-icon`, `sparkle-icon`, `eyebrow`, `micro-label`, `icon-chip`, `ghost-card`, `side-stripe`, `hard-shadow`, `glass`, `hover-scale`, `mono-costume`, `reflex-font` |
| Motion | `transition-all`, `bounce`, `scale-zero`, `ease-in`, `linear-ease`, `slow-ui`, `layout-anim` |
| Code and accessibility | `outline-none`, `div-click`, `zoom-disabled`, `paste-blocked`, `vh-unit`, `z-index-max`, `placeholder-data` |
| Copy | `stock-phrase`, `generic-cta`, `welcome` |
| Project-level | `no-reduced-motion`, `no-focus-visible`, `no-tabular-nums`, `no-text-wrap`, `em-dash-habit`, `color-sprawl`, `size-sprawl`, `one-radius`, `pure-black-white` |

A clean scan is the floor. It cannot judge hierarchy, proportion or whether the design has an idea.

## What is inside

| File | What it holds | Lines |
|---|---|---|
| `SKILL.md` | The method, decision card, budget of one, craft floor, earned devices, reference map | 204 |
| `references/unslop.md` | Catalogue of tells, the twenty unslop moves, scanner rule map | 197 |
| `references/craft.md` | Starter tokens, type, color, space, shape, depth, icons, imagery, textures | 234 |
| `references/motion.md` | Tokens, durations, motion rules, springs, gestures, reduced motion | 221 |
| `references/marketing.md` | Argument before layout, inventory, first screen, sections, copy, pictures | 166 |
| `references/product-ui.md` | Data truth, shell, KPIs, charts, tables, forms, density, states | 259 |
| `references/interaction.md` | States, forms, keyboard, touch, accessibility, copy, hardening | 292 |
| `references/review.md` | Tests, scoring, severity, fix order, critique format | 180 |
| `references/examples.md` | Five worked before-and-after cases and a vocabulary of techniques | 201 |
| `references/sources.md` | Sources and credits with licenses | 86 |
| `scripts/slop-scan.mjs` | The scanner | 190 |

## Where the ideas come from

This skill builds on public design writing, agent skills, talks and short videos. It restates those ideas in its own words and copies no text from them. The authors listed do not endorse this skill. The full list, with links and licenses, is in [references/sources.md](references/sources.md).

- Agent skills: impeccable, taste-skill, ui-ux-pro-max, frontend-design, Web Interface Guidelines
- Videos: nine reels by Charles Liu on removing AI slop and on animation
- Writing: Emil Kowalski, Rauno Freiberg, Jakub Krehel, Josh W. Comeau, Refactoring UI, Laws of UX, Practical Typography
- Guidelines: Apple Human Interface Guidelines and WWDC sessions, Material Design 3 motion, Radix Colors, WCAG 2.2

## What it is not

- It does not generate images. Where a page needs a picture, it tells the agent what to ask for or what to leave empty.
- The scanner is regex-based. It has false positives (a purple that is the brand color) and misses anything that is not on a matching line.
- The review loop needs an agent that can view a rendered page, such as a browser tool or screenshots. Without that, only the source-level checks run.
- Taste still needs a human's last look. A passing scan and a finished report are not a substitute.

## License

MIT. See [LICENSE](LICENSE).
