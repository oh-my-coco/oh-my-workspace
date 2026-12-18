# Review: critique, scoring and the look-and-fix loop

Load when reviewing a design, at step 8 of the unslop pass, and before reporting any build as done.

## Rules of looking

- Judge the render, not the code. If it is visible in a screenshot it is real, whatever the source says. If it is not visible, it does not count.
- Look at desktop (1440 wide) and phone (390 wide), the first screen and the full page. Add 768 when layout changes there.
- Before capturing: let entrance motion settle or disable it, start from the top, and open every file to confirm it shows what you think.
- Drive every interactive state at least once: hover, focus by keyboard, open, error, empty, loading.
- Batch the work. Fix everything one look reveals before looking again. Three rounds at most.
- Do not self-certify. Where the tooling allows, hand the final screenshots to a fresh-context reviewer with this file and no build history. A counter-screenshot from the user outranks yours.
- A clean scanner run is the floor. The scanner cannot see any of the tests below.

## The tests

Run these on the screenshots, in this order.

1. **One second.** Glance and look away. What one thing did you see? It should be exactly one answer, and the right one.
2. **Five seconds.** As a stranger: what is this, who is it for, what do I do next? Any blank is a finding.
3. **Squint.** Blur your eyes or the image. Can you still name the first, second and third thing? Are there two or three large masses, or a gray soup?
4. **Cover the logo.** Could a competitor, or a company in another industry, ship this page unchanged? If yes, there is no idea yet. Does the idea reach the pricing, the FAQ and the footer, or stop after the hero?
5. **Skeleton.** Strip the copy mentally. Does the structure alone still say what matters most?
6. **Edges.** Count the distinct x-positions of left edges on one screen. Two or three is composed. Six is assembled. Do the nav and the content share margins?
7. **Space.** Are related things close and unrelated things far? Is each empty area a rest (closed by something) or a hole? Any blank stretch over half a screen?
8. **Type.** Is the jump from body to headline at least 3 times on a marketing page? More than seven sizes? Any orphan word, any heading over two lines, any measure over 75 characters, any centered paragraph over three lines?
9. **Color.** What share of the screen is accent? How many things carry it? Is any text below 4.5:1?
10. **Depth.** Is there one depth method? Any border plus shadow, any glow, any radius that does not nest?
11. **Pictures.** Are they real, specific to the subject, in one treatment and two ratios? Any gray box, stretched image or fake screen?
12. **Sameness.** Name each section's layout in one word. Any word twice in a row?
13. **Phone.** Is it its own composition, or a squeezed desktop? Does the nav eat the first screen? Are targets 44px?
14. **Collisions.** Scroll the whole page. Does anything ever cover a heading, get clipped, or cause sideways scroll?
15. **States.** Tab through with the keyboard. Is focus always visible and never hidden under a sticky bar? Do loading, empty and error states exist and hold the layout?
16. **Truth.** Any invented customer, quote, logo, number or rating? Do numbers shown twice agree? Is sample content labeled in the report?
17. **Motion.** Does anything move that does not need to? Is there one authored moment, or the same fade on everything? Does the page work with reduced motion and with scripts blocked?

For product screens add the seven questions at the end of `product-ui.md`.

## Scoring

Score honestly. Most real interfaces land between 5 and 8.

**Marketing and showcase** (weights in brackets):

| Dimension | 9 to 10 | 7 | 5 or less |
|---|---|---|---|
| Design (40%) | every screen is a poster | clean and professional, little tension | weak hierarchy, reads as a kit |
| Usability (30%) | what, who and what to do are clear without scrolling | clear after a scroll | unclear what it is |
| Creativity (20%) | a concept specific to this subject | a tasteful version of the category page | the category template |
| Content (10%) | every line could only be about this subject | accurate but generic | filler or placeholder |

**Product UI:** score the ten usability heuristics 0 to 4 each (40 total): visibility of status, match to the real world, user control, consistency, error prevention, recognition over recall, flexibility and efficiency, minimal design, error recovery, help. Most real products score 20 to 32. 36 and up is excellent. Under 20 needs structural work.

Then answer one more question before any detail: **was this authored for this product, or is it interchangeable?**

**Caps.** These override the arithmetic.

| Finding | Cap |
|---|---|
| Any scanner FAIL left unexplained | overall 6.0 |
| Visible strong tell: pill badge, gradient text, glow, emoji icon, three-line headline | overall 6.5 |
| Fails "cover the logo" | creativity 6 |
| Any placeholder: gray box, lorem, "Image here" | content 5 |
| Fails the five-second test | usability 6 |
| No real primary action on the first screen (when the page has a goal) | usability 7 |
| Two or more mostly empty desktop screens, or small gray running text | design 6.5 |
| Unequal margins or a half-empty section | design 6.5 |
| Anything covering a heading, or a blank band from a failed reveal | usability 5 |
| Invented proof presented as real | overall 5 |
| Missing focus states or keyboard trap | usability 6 |

If your own score is 9, score it again as the juror who did not build it.

## Severity

| Level | Meaning | Action |
|---|---|---|
| P0 | a task is impossible, data is lost or misrepresented | fix now |
| P1 | a major obstacle, or a WCAG AA failure | fix before release |
| P2 | a workaround exists | fix soon |
| P3 | polish | keep these few |

Rule of thumb: if a user would contact support about it, it is at least P1.

## Personas for a quick walk-through

Pick two or three. Write what broke for them, not a description of them.

| Persona | Checks |
|---|---|
| Impatient expert | shortcuts, bulk actions, skippable onboarding, Escape closes things, core task under a minute |
| First-timer | first action obvious in five seconds, icons labeled, no jargon, back and undo work |
| Keyboard and screen-reader user | focus order, names, contrast, 200% zoom |
| Stress tester | long names, empty data, refresh mid-flow, double submit, emoji and right-to-left input |
| Distracted phone user | thumb reach, state survives interruption, slow network, 44px targets |

Landing page: first-timer, stress tester, phone user. Dashboard: expert, keyboard user. Checkout and forms: phone user, first-timer, keyboard user.

## Fix order

Later steps cannot rescue earlier ones.

1. Broken, blocked or misleading states
2. The idea (change the concept of the first screen, not its details)
3. Hierarchy (one dominant element per screen: make the big thing bigger and the small things fewer)
4. Composition (edges, section spacing, variety, holes)
5. Missing states (loading, empty, error, disabled, success)
6. Typography
7. Imagery
8. Color
9. Detail, responsive and theming drift
10. Motion

When removing something leaves a gap, close it, enlarge what remains, or let a picture or color take it. Never refill with ornament.

Classify each drift before fixing it: a missing token, a one-off implementation, a conceptual mismatch or a local defect. Fix at the narrowest correct level. Do not perfect one corner while the rest is below the bar, and do not repair unrelated things as a side effect.

## Critique format

Write it down each round. Be direct and specific. "Could be more polished" is not a finding. "The supporting paragraph starts 40px left of the headline's edge" is.

```
ROUND n
Seen in one second:
Idea (one sentence):            competitor test: pass | fail
Signature / live thing:
Section layouts, one word each:
Scores:  design _  usability _  creativity _  content _  -> overall _     (or heuristics _/40)
Caps applied:
Working (2 or 3 things to keep):
Top three problems, most visible first:
  1. [P_] what, where (which screenshot), fix
  2.
  3.
Scanner: _ FAIL, _ WARN (was _ / _)
```

Stop when a round finds nothing a stranger would notice. If round three is still under 7.5, say so. Do not round up.

## Review-only jobs

When asked to review and not change anything:

1. One line of provenance: what you looked at (URL or files, widths, states) and what you could not check.
2. The verdict on specificity: authored or interchangeable.
3. Scores with caps.
4. Two or three things that work.
5. Three to five priority issues, each with severity, what, why it matters, and the fix.
6. Systemic patterns ("hard-coded colors in 15 components") rather than a list of every instance.
7. Minor observations, briefly.
8. Questions last, only those that change what you would recommend.

For a code-level audit, output terse `file:line  issue` lines grouped by file, with "pass" for clean files.

## Debugging aids

```js
// find what causes sideways scroll
[...document.querySelectorAll('*')].filter(e => e.scrollWidth > document.documentElement.clientWidth)
```
```css
/* see every box */
* { outline: 1px solid red !important; }
```

- Check the production build, not only the dev server. Minifiers have dropped `backdrop-filter` before.
- Confirm the declared fonts actually loaded. A fallback face invalidates every screenshot.

## Before you say done

- [ ] Scanner: zero FAIL, every WARN defended or fixed
- [ ] Every screenshot opened after the last change, at both widths
- [ ] The five-second test passes for a stranger
- [ ] One primary action, one accent, one depth method, one radius family
- [ ] All states exist and hold the layout
- [ ] Keyboard path works and focus is visible
- [ ] Contrast measured in both themes
- [ ] Reduced motion and no-script both show the finished page
- [ ] No invented proof. Sample content and stand-in images listed
- [ ] The report says what was not verified
