# Interaction, states and accessibility

Load when: running step 6 of the unslop pass (states and feedback), building any form, or checking accessibility, touch, copy or edge cases.

This is the correctness layer. A page that looks designed but breaks on a long name, a slow network or a keyboard is still slop. Priority when rules collide: accessibility, then touch and response, then performance, then everything else.

## 1. States

### The eight states of every control

| State | Must show |
|---|---|
| Default | Looks pressable: fill, border or underline. Inputs look like inputs. |
| Hover | Cursor plus a small tone shift. More prominent than rest, never layout-moving. Enhancement only. |
| Focus | `:focus-visible` ring, 2px, offset 2px, 3:1 against its neighbors. `:focus-within` for compound controls. |
| Active | Pressed feedback on pointer down: `transform: scale(.97)`, 100 to 150ms, ease-out. Color, opacity or tone for tight layouts. |
| Disabled | Opacity 0.38 to 0.5, `cursor: not-allowed`, a real `disabled` or `aria-disabled`, inert to keys and taps. Read-only looks different from disabled. |
| Loading | Label stays, spinner joins it, width does not change, control stays focusable via `aria-busy`. |
| Error | Border plus icon plus message, not color alone. Message tied by `aria-describedby`. |
| Success | Brief, near the control, then gone. Checkmark plus text, 1.5 to 3s. |

Add selected, pressed, expanded and checked where the control has them, and expose them with `aria-selected`, `aria-pressed`, `aria-expanded`, `aria-checked`. Selected must not rely on color alone.

### The states of every async surface

| State | Must show |
|---|---|
| Loading | Skeleton at the real final size and shape. No mid-content spinners. Spinner only for waits under 1s inside a button. |
| Empty | What will live here, why it matters, one primary action. See section 8. |
| Error | What failed, one retry button, the rest of the page still works. Keep the user's input. |
| Partial | Show what arrived, mark what did not ("3 of 5 sources loaded"), offer retry for the missing part. |
| Stale | Keep old data visible, dim it or show "Updated 4 min ago", refresh in place. Never blank a screen to refetch. |

Also offline (banner plus queued actions), permission denied (who can grant it) and rate limited (when to retry). One failing component never takes the whole UI down.

## 2. Response and feedback

| Wait | Treatment |
|---|---|
| Under 100ms | Feels instant. No indicator. |
| 100 to 400ms | Acknowledge with a pressed or "Saving" state. Doherty threshold: keep the whole loop under 400ms. |
| 400ms to 1s | Visible progress on the control. |
| Over 1s | Skeleton or determinate progress. Name the real operation. Never fake progress. |
| Over 10s | Progress plus cancel, or move it to a background job with a notification. |

- Respond on `pointerdown` for press feedback and for drag starts. Commit destructive or navigational actions on `click`/`pointerup` so a press can be cancelled by sliding off.
- Audit the input path: no artificial timers, no transition waits before work starts, no 300ms tap delay (`touch-action: manipulation`).
- Optimistic updates for reversible, likely-to-succeed actions (like, rename, reorder, add to list). Apply at once, send in the background, on failure roll back and say why. Never optimistic for payments or irreversible sends.
- Undo over confirm. A toast with Undo for 5 to 8s beats a modal. Confirm only for the truly irreversible, and name the object and consequence ("Delete 'Q3 report'? This also removes 4 comments.").
- Prevent double submit: disable or ignore the control from the first click until the request settles, send an idempotency key for payments and creates, and re-enable on error. Test by clicking 10 times.
- Debounce search input 250 to 300ms, throttle scroll and resize about 100ms, never debounce a press. Cancel the stale request (`AbortController`) when a newer one starts.
- Toasts: 3 to 5s, `aria-live="polite"`, never steal focus, never carry the only copy of an error that needs action.
- Four kinds of feedback, each with its own weight: status (quiet, inline), completion (brief, near the action), warning (before the act, specific), error (after, with the fix).
- Visual, sound and haptic feedback fire on the same frame. Use sound and haptics for success, error and commit only.

## 3. Forms

**Labels and structure**
- Every field has a visible label above it, tied with `for`/`id` or by wrapping. A placeholder is an example, never the label. Clicking the label focuses the field. Checkbox and radio: label and control are one hit target with no dead gap.
- Group related fields in `fieldset` with `legend`. One column. Mark the minority: write "(optional)" if most are required.
- Inputs at least 44px tall on touch. Body text in inputs 16px or larger, or iOS zooms on focus.

**Types and autofill**

| Field | Attributes |
|---|---|
| Email | `type="email" autocomplete="email" inputmode="email" spellcheck="false"` |
| Phone | `type="tel" autocomplete="tel" inputmode="tel"` |
| Name, address | `autocomplete="name"`, `given-name`, `family-name`, `street-address`, `postal-code` |
| Card | `autocomplete="cc-number"`, `cc-exp`, `cc-csc`, `inputmode="numeric"` |
| Integer | `inputmode="numeric" pattern="[0-9]*"`. Use `type="number"` only for true quantities, not IDs, zips or OTPs. |
| One-time code | `autocomplete="one-time-code" inputmode="numeric"` |
| Password | `autocomplete="current-password"` or `new-password`, show/hide toggle |
| Non-auth fields | meaningful `name`; `autocomplete="off"` only where a password manager would misfire |

Never set `maxlength` that rejects pasted spaces or dashes. Accept messy input and normalize it (Postel): strip spaces from card and phone numbers, trim emails, accept `+1 (415) 555-0132`.

**Validation**
- Validate on blur, then live once a field has been marked invalid. Never on every keystroke from the first character, never only on submit.
- Submit stays enabled until the request starts. Do not disable it to "prevent errors": the user cannot learn what is wrong.
- Error goes below its field, not in a tooltip, tied with `aria-describedby`, with `aria-invalid="true"`. Text 4.5:1 plus an icon.
- Wording: say what is wrong and how to fix it, no blame, no codes. "Enter a date like 03/14/2026", not "Invalid input". Keep what the user typed.
- On submit with errors: one error shows, focus that field. Several errors: render a summary at the top (`role="alert"` or focus it), each item a link to its field, keep the inline errors too, move focus to the summary.
- Never block paste (`onpaste` with `preventDefault` is a bug). Allow password managers. Offer passkeys or magic link next to passwords. Autofill previously entered data instead of asking twice.
- Autosave long forms. Guard unsaved changes: `beforeunload` plus a router guard, and confirm before dismissing a dirty sheet. Remove the guard after save.
- Multi-step: show "Step 2 of 4" and the step names, a Back button that keeps entries, the URL per step, review before commit. Progressive disclosure: show optional fields behind a link.
- OTP: one input with `autocomplete="one-time-code"` (or N boxes that accept a pasted full code), numeric keypad, auto-submit on the last digit, show the error and clear the field on failure, a Resend link with a countdown. Never auto-submit text the user could still be typing.
- Placeholders show an example pattern and end with an ellipsis character when open-ended ("name@company.com", "Search projects…"). Contrast 4.5:1 so it passes.
- `autoFocus` only on desktop and only on the single primary input. Never on mobile, it opens the keyboard over the page.

## 4. Keyboard and focus

- Every action works without a pointer. Use `<button>` for actions, `<a href>` for navigation, `<input>`, `<select>`, `<details>` for what they are. A `div` with `onClick` is a bug.
- Ring: `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`. Never `outline: none` without this. Use `:focus-visible`, not `:focus`, so mouse clicks stay quiet.
- Tab order equals visual order. Never use positive `tabindex`. Use `tabindex="-1"` only for programmatic focus targets.
- No traps. Modals and drawers: move focus in on open, trap Tab inside (or set `inert` on the page behind), close on Escape, return focus to the opener. Use `<dialog>` with `showModal()` where you can.
- Sticky headers, footers and chat widgets must not cover the focused element (WCAG 2.2 focus not obscured): `html { scroll-padding-top: var(--header-h); scroll-padding-bottom: var(--footer-h); }` and `scroll-margin-top` on heading anchors.
- Skip link first in the DOM on any page with repeated navigation: `<a class="skip" href="#main">Skip to content</a>`, visible on focus.
- Route change in a single page app: move focus to the new `h1` or the main landmark (`tabindex="-1"`), update `document.title`, announce the change in a polite live region, restore scroll on Back.
- Shortcuts: never single-letter shortcuts that fire while typing in a field. Offer a way to turn them off or remap. Show them in menus and tooltips. Do not override browser or OS shortcuts. Use `⌘K` with a non-breaking space.
- Arrow keys move inside composite widgets (tabs, menus, listboxes, radio groups) with a roving `tabindex`. Tab enters and leaves the widget once.
- During a drag: disable text selection, set `inert` on the dragged element, support Escape to cancel.

## 5. Touch and pointer

| Platform | Minimum | Comfortable |
|---|---|---|
| Web (WCAG 2.2 AA) | 24 by 24 CSS px, or 24px of spacing around it | 44 by 44 CSS px |
| iOS | 44 by 44 pt | 44 pt |
| Android | 48 by 48 dp | 48 dp |

Do not mix units across rules. 8px or more between adjacent targets. Inline text links in a sentence are exempt but still need line-height for tapping.

- Extend the hit area past the visual without changing layout: `.icon-btn::after { content: ""; position: absolute; inset: -10px; }` on a `position: relative` parent, or padding with a negative margin. A 20px icon gets a 44px target (Fitts).
- Hover is an enhancement, never the only path. Wrap hover styles: `@media (hover: hover) and (pointer: fine) { .row:hover { … } }`. Anything revealed by hover must also appear on focus and on tap. Branch on `(pointer: coarse)` for larger controls.
- `touch-action: manipulation` on controls (kills double-tap zoom delay). `touch-action: pan-y` (or `none`) on horizontal drag surfaces such as sliders. Set `-webkit-tap-highlight-color` on purpose.
- `overscroll-behavior: contain` in modals, drawers, sheets and inner scrollers. For apps that want no page rubber-band: `@media (pointer: fine) { html { overscroll-behavior: none; } }`, and leave coarse pointers on default so pull-to-refresh and swipe-back survive. Test hybrid laptops.
- Drag surfaces: Pointer Events, `setPointerCapture`, handle `pointercancel`, `lostpointercapture`, release outside the element and a second finger. Keep the grab offset. A drag needs a movement threshold of about 4 to 8px before it starts.
- Every swipe, drag, pinch or path gesture has a tap or button alternative and a keyboard path. Swipe actions on rows need a visible affordance and a menu equivalent. Do not override edge-swipe back.
- Safe areas: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, then `padding-bottom: max(1rem, env(safe-area-inset-bottom))` on bottom bars, and the same for left, right and top in landscape. Use `100dvh`, never `100vh`, for full-height shells.
- Never set `user-scalable=no` or `maximum-scale=1`.

## 6. Accessibility checklist

**Contrast (measured, both themes)**

| Item | Ratio |
|---|---|
| Body text | 4.5:1 |
| Large text (24px, or 19px bold) | 3:1 |
| Icons, input borders, focus rings, chart marks | 3:1 |
| Error and success text | 4.5:1 |
| Placeholder, disabled hints you want read | 4.5:1 |

**Semantics and names**
- Landmarks: one `header`, `nav`, `main`, `footer`. One `h1`, then heading levels in order. Never pick a heading level for its size.
- Every control has an accessible name that contains its visible label. Icon-only buttons get `aria-label`. Decorative icons beside text get `aria-hidden="true"`.
- Lists are `ul`/`ol`, data is `table` with `th scope`, form groups are `fieldset`. Semantic HTML before ARIA. No ARIA is better than wrong ARIA.
- Links say where they go, not "click here". Links are real `<a>` so Cmd, Ctrl and middle click work. URL reflects state: filters, tabs, pagination, open panels.

**Dynamic content**
- Toasts and validation: `aria-live="polite"`. Blocking errors: `role="alert"`. Not every badge is a live region. Announce the full phrase once ("3 items in cart"), not a bare number.
- Loading regions: `aria-busy="true"` while updating. Progress: `role="progressbar"` with `aria-valuenow`.

**Media and images**
- Alt text states what the image means in context. Decorative: `alt=""`. Charts need a text summary or a data table. Video has captions, audio has a transcript, controls are keyboard operable.
- Autoplay motion over 5s needs pause or stop. Carousels need previous, next and pause, and stop on focus and under reduced motion. No flashing over 3 times per second.

**User preferences**

```css
@media (prefers-reduced-motion: reduce) {
  .sheet { transition: opacity 200ms; transform: none !important; }
}
@media (prefers-reduced-transparency: reduce) {
  .glass { background: var(--surface); backdrop-filter: none; }
}
@media (prefers-contrast: more) {
  .card { background: var(--surface); border: 1px solid CanvasText; }
}
```

- Reduced motion means gentler, not nothing: swap slides, springs and parallax for short opacity fades, drop overshoot, keep color and opacity changes that explain state. Stop decorative video loops.
- Windows high contrast: `@media (forced-colors: active)`, keep borders and focus outlines, do not rely on background images or box shadows for meaning.
- Zoom to 200% and text-only scaling to 200%: no clipping, no horizontal scroll at 320 CSS px, no fixed-height text boxes, spacing in `rem`. Unitless `line-height`.
- Color never alone: pair with an icon, text, pattern or position. Status chips carry a word. Chart series carry direct labels or distinct marks.
- Accessible authentication (WCAG 2.2): no cognitive test as the only way in, no blocked paste, password managers work, offer passkey or email link.
- Dragging alternatives: reorder with "Move up" and "Move down" buttons or a menu. Sliders also take arrow keys and a number input.
- Consistent help: same place on every page. Redundant entry: do not ask for the same data twice in one flow.
- `color-scheme: dark` on `<html>` for dark themes, `<meta name="theme-color">` matching the page, explicit `background-color` and `color` on native `select`.

## 7. Laws that change decisions

| Law | Consequence |
|---|---|
| Fitts | Make frequent targets large and near the pointer or thumb. Put primary actions in reach. Extend hit areas. Screen edges and corners are effectively infinite targets. |
| Hick | More choices, slower decisions. One primary action per screen, 5 to 7 nav items, put the rare options one level deeper. |
| Miller | People hold about 4 chunks well, 7 at the edge. Chunk long values: `4532 0151 1283 0366`, `(415) 555-0132`. Group a long list in sets of 3 to 5 under headings. Do not make anyone remember across screens. |
| Doherty | Under 400ms between action and response keeps people in flow. 100ms feels direct. Show progress past that. |
| Postel | Be liberal in what you accept (spaces, case, formats, pasted junk), strict in what you output and store. |
| Jakob | People spend their time in other products. Cart top right, logo top left goes home, search is a magnifier. Break a convention only for a measured gain. |
| Peak-end | People remember the high point and the last moment. Spend craft on the success screen, the empty-to-first-item moment and the end of onboarding, and never end on an error. |
| Recognition over recall | Show options instead of asking people to type them: suggested prompts, recent items, autocomplete, visible menus, labeled icons. |
| Progressive disclosure | Common path first, advanced settings one level deeper. Do not bury essentials. |
| Frequency | The more often something is used, the less it animates and the closer it sits. |

## 8. Interface copy

- Buttons: verb plus object, sentence case, naming the outcome ("Save changes", "Send invoice", "Delete project"). Never Yes, No, OK, Submit or Continue when a specific label exists. Primary button on one side consistently.
- Errors answer three questions: what failed, why if known, how to recover. No internal codes, no "Oops", no blame, no jokes near money, privacy, deletion or blocked work. Do not promise a cause you cannot know. "Card declined. Try another card or contact your bank."
- Empty states, five kinds, each different:

| Kind | Say |
|---|---|
| First use | What will be here, why it matters, the first action. Optionally an example. |
| Cleared | Confirm it is done ("Inbox zero"), no action needed. |
| No results | Echo the query, suggest a change, offer to clear filters. |
| No permission | Why, who can grant access, a request button. |
| Error | What failed and a retry. |

- Loading text names the real operation and ends with an ellipsis character: "Loading invoices…", "Saving…". Determinate progress when you have it ("Uploading 3 of 12").
- Success is brief and states the result ("Invoice sent to Dana"). Add the next step only if it changes what the user does.
- Destructive confirmation: title names the object, body names the consequence and whether it can be undone, buttons are "Delete project" and "Keep project", the danger button is not the default focus.
- One name per concept and per action across the whole flow. Pick Delete or Remove, Workspace or Project, and keep it. Keep a glossary.
- Active voice, second person, no first person ("Your changes are saved"). Numerals for counts ("8 deployments"). Say each idea once: the heading states it, the intro adds something new or goes.
- Localization-safe strings: whole sentences as translatable units, no concatenation, named variables that can reorder (`"{user} invited you to {project}"`), plural rules through `Intl.PluralRules` or the i18n library (not `count === 1 ? "" : "s"`), budget 30 to 40% extra length, no baked-in abbreviations, no text in images, `translate="no"` on brand names, code and identifiers.
- Use real typography: curly quotes, the ellipsis character, non-breaking space in `10&nbsp;MB`.

## 9. AI interfaces

- Empty chat shows 3 tappable suggested prompts tied to the user's context. Tapping beats inventing text.
- Show the work: a collapsed trace ("Thought for 4s", "Read your last 24 runs", "Checked your calendar") that expands on demand. Real steps and real durations only.
- Citations are numbered chips inside the text. Clicking one opens a popover that grows from that chip (`transform-origin` at the chip) with the source, a snippet and a link. Every factual claim gets one.
- Stream tokens, never a 10s spinner. Reserve layout first: fixed-height blocks or `min-height` per paragraph, `content-visibility`, and scroll anchoring so text fills in without jumping. Do not auto-scroll if the user scrolled up, show a "Jump to latest" button.
- Ask before changing the user's things. Propose ("Add 36 runs to your calendar? Tue, Thu, Sat 6:30"), buttons "Not now" and "Add", then confirm with a result and Undo. Show a preview or diff for edits.
- Offer Stop while generating, Regenerate, Edit message, copy, and thumbs up and down. Keep the draft on error with a retry.
- Label generated content clearly and persistently. Mark uncertainty and missing sources honestly. Never present a guess as a record.

## 10. Hardening

**Test every screen with**
- Text: 1 character, 100+ characters, 40-character unbroken token, empty string, whitespace only, emoji (including ZWJ sequences and flags), RTL (Arabic, Hebrew), CJK, combining marks, German-length strings.
- Numbers: 0, negative, 1,234,567,890, 0.1 + 0.2, very small decimals, NaN from missing data.
- Data: empty list, 1 item, 1000+ items, missing image, missing optional field, deleted parent, concurrent edit.
- Network: slow 3G, offline, timeout, aborted request, double click 10 times, interrupted gestures.
- HTTP classes: 400 (show field errors), 401 (re-auth, keep work), 403 (explain access), 404 (not found with a way back), 409 (conflict, show both), 422 (validation), 429 (retry after), 500 and 503 (retry, status link). A per-status message each, never one generic toast.

**CSS that prevents breakage**
```css
.flex-child, .grid-child { min-width: 0; }            /* let text shrink */
.text { overflow-wrap: anywhere; hyphens: auto; }     /* long tokens, URLs */
.title-clamp { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.card { padding-inline: clamp(1rem, 3vw, 2rem); }     /* no fixed widths on text */
img { max-width: 100%; height: auto; }
```
- Wrap before truncating. Truncate only with a full-text path (expand, title, or detail view) that works on keyboard and touch, not hover only. Never clamp meaning to equalize card heights. Never `word-break: break-all` on prose.
- Tables scroll in their own container or become cards with `data-label`. Chip rows wrap or use an operable "+3" disclosure.
- z-index scale 0, 10, 20, 40, 100, 1000, never 9999. Do not blanket `overflow: hidden`.

**Internationalization**
- Logical properties: `margin-inline-start`, `padding-inline`, `border-inline-end`, `inset-inline-start`, `text-align: start`. Set `dir` and `lang` on `<html>`. Mirror arrows, chevrons, progress direction and slide-in sides under `[dir="rtl"]`. Do not mirror logos, media controls, clocks or numerals' order.
- Format with `Intl`, never hardcoded patterns:
```js
new Intl.NumberFormat(locale, { style: "currency", currency }).format(n)
new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(d)
new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-3, "day")
new Intl.ListFormat(locale).format(items)
```
- Pick locale from `Accept-Language` or `navigator.languages`, not IP. Show currency and units explicitly.
- Arabic-script specifics: preserve ZWNJ (U+200C) in Persian text, do not strip it as whitespace. In search, treat Persian ی/ک (U+06CC, U+06A9) and Arabic ي/ك (U+064A, U+0643) as equivalent while storing the original form. Use locale digits where users expect them (`fa-IR`, `ar-SA`), and `font-variant-numeric` still applies. Offer Jalali or Hijri calendars where relevant (`calendar: "persian"`, `"islamic"`). Do not apply letter-spacing or uppercase to Arabic, it breaks letter joining. Give Arabic more line height (1.7 to 2) and a font built for the script. Keep Latin brand names and numbers inline with `<bdi>` or `dir="auto"`.

## 11. Performance users feel

- Every `<img>` has `width` and `height` (or `aspect-ratio`). Below the fold: `loading="lazy" decoding="async"`. The LCP image: no lazy, `fetchpriority="high"`, preloaded. Serve AVIF or WebP with `srcset` and `sizes`.
- Fonts: self-host, subset, WOFF2, `font-display: swap` (or `optional` for body), preload the one or two critical files with `as="font" crossorigin`, match fallback metrics with `size-adjust`. `<link rel="preconnect">` for asset and API origins.
- Virtualize lists past about 50 rows (or `content-visibility: auto` with `contain-intrinsic-size`). Paginate or infinite-scroll with a stable footer.
- Core Web Vitals at the 75th percentile: LCP 2.5s or less, INP 200ms or less, CLS 0.1 or less. Reserve space for ads, embeds, banners and late fonts.
- No layout reads in render or in scroll handlers (`getBoundingClientRect`, `offsetHeight`, `scrollTop`). Batch reads, then writes. Prefer `IntersectionObserver`, `ResizeObserver` and CSS.
- Prefer uncontrolled inputs or cheap controlled ones. Keystroke work stays under about 16ms frame budget. Clean up listeners, timers and in-flight requests on unmount.
- Muted `<video autoplay loop playsinline>` with a poster instead of GIF. Code-split by route. Defer third-party scripts.

## 12. Flag these on sight

1. `outline: none` or `outline: 0` with no `:focus-visible` replacement.
2. `<div onClick>` or `<span onClick>` standing in for a button or link.
3. `<input>` with no label, or a placeholder doing the label's job.
4. An icon-only button with no `aria-label`.
5. `onPaste` with `preventDefault`, or a password field that blocks managers.
6. `transition: all`.
7. `user-scalable=no` or `maximum-scale=1` in the viewport meta.
8. Hover as the only way to reveal a control, menu or tooltip.
9. A gesture (swipe, drag, pinch) with no button or keyboard alternative.
10. An `<img>` without `width` and `height`, or a hero image with `loading="lazy"`.
11. A `.map()` over hundreds of rows with no virtualization.
12. Hardcoded date, number or currency formats, or `toFixed(2)` with a `$` prefix.
13. Spinner-only loading with no reserved layout, or content that jumps on arrival.
14. A confirm dialog for a reversible action, or an immediate delete with no undo.
15. Color as the only signal for error, status, selection or chart series.

## Small details that separate built from assembled

- Close dead zones between list rows and menu items: grow each item's padding instead of adding margin between them, so the pointer never falls in a gap.
- Never change `font-weight` on hover or selection: the text reflows. Change color or background instead.
- `user-select: none` on controls and drag handles, `pointer-events: none` on purely decorative layers.
- Suppress transitions during a theme switch so the page does not fade through mixed colors.
- Inputs on touch devices are 16px or larger, or iOS Safari zooms the page on focus.
- Autoplaying video needs `muted` and `playsinline`.
- A focus ring that must follow a rounded shape can be a `box-shadow` ring instead of `outline` in older browsers.
- Floating layers (menus, popovers, dialogs) render in the top layer or a portal so no ancestor's `overflow: hidden` clips them.
- A button that changes label ("Copy" to "Copied") crossfades over about 150ms and keeps its width.
- Keyboard shortcuts for frequent actions are shown where the action lives, as small keycaps, and a command menu covers the rest in tools people live in.
