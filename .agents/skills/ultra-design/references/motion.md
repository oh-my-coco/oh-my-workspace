# Motion: timing, easing, springs, gestures

Load for any animation, transition, gesture or scroll effect. Motion comes last, after the still design is right.

## Four questions before animating anything

1. **How often will someone see it?** Once: it can take time. Many times a day: fast and small. Hundreds of times a day, or triggered from the keyboard: no animation.
2. **What is it for?** Showing where something came from, confirming an action, softening a change, explaining a relationship, or the page's one signature. "It looks nice" is only valid for the signature.
3. **Which easing?** Entering or leaving: ease-out. Moving between two on-screen places: ease-in-out. Color and opacity on hover: plain `ease`. Constant travel (progress, marquee, scroll-linked): linear. Leaving for good: a short ease-in is acceptable.
4. **How long?** See the table.

Removal test: delete the animation. If nothing is lost (no meaning, no authored character), leave it deleted.

## Tokens

```css
:root {
  --ease-out:      cubic-bezier(0.22, 1, 0.36, 1);   /* interface motion under 600ms */
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);    /* reveals, drawers, confident arrivals */
  --ease-in-out:   cubic-bezier(0.65, 0, 0.35, 1);   /* things that stay on screen and move */
  --ease-drawer:   cubic-bezier(0.32, 0.72, 0, 1);   /* iOS-like sheets */
  --ease-exit:     cubic-bezier(0.3, 0, 1, 1);       /* leaving for good */
  --dur-press: 120ms; --dur-hover: 160ms; --dur-pop: 200ms; --dur-sheet: 320ms; --dur-reveal: 700ms;
}
```

Why not ease-in for entrances: it starts at zero velocity, so the first 100ms look like lag.

## Durations

| What | Duration |
|---|---|
| Press, toggle, checkbox | 100 to 160ms |
| Hover color or border | 150 to 200ms in, about 100ms out |
| Tooltip, dropdown, popover, toast | 150 to 250ms |
| Modal, drawer, sheet, view change | 250 to 400ms |
| One authored hero or section reveal | 500 to 900ms |
| Exit of any of the above | 20 to 35% shorter than its entrance |
| List stagger | about 30ms per item, cap the total near 250ms, then the rest arrive together |

Longer travel earns a little more time: under 50px about 150 to 200ms, 50 to 200px about 200 to 300ms, across the viewport 350 to 500ms. Keep everyday interface motion under 300ms.

## The twenty motion rules

From Charles Liu's "20 ways to make beautiful AI animations", each shown there as a before and after. The values are the "after" side.

1. Ease-out for entrances.
2. Dropdowns at 150 to 250ms (not 600ms).
3. Stagger list rows by 30ms (not 200ms).
4. Scale to 0.97 on press, over about 150ms.
5. Stretch moving knobs by about 12% along the direction of travel, preserving area.
6. Stagger as details settle: a badge trails its card by about 50ms.
7. Arcs for object movement: an item flying to a target takes a curve (about 32px of arc), not a straight line.
8. Pulse once to confirm success, in addition to the label change.
9. Ease-in-out for moves that stay on screen.
10. Start popovers at `scale(0.95)`, never `scale(0)`.
11. Enter from the trigger: `transform-origin` at the corner nearest the trigger.
12. Exit to the trigger, not to the center.
13. No bounce on everyday UI.
14. Do not tween while held: a dragged element tracks the pointer 1:1 with no easing.
15. Make exits about 20% shorter than entrances (250ms in, 200ms out).
16. Overlap old and new states: the new state starts arriving while the old one leaves. No blank beat.
17. Use masks for reveals and color changes: clip the content instead of fading it, wipe text color with a mask.
18. Crossfade icons with scale, opacity and blur together.
19. Rubber band past bounds: diminishing resistance, never a hard stop.
20. Reuse the same element across states (a shared `layoutId` or `view-transition-name`) so a card expands into its detail instead of being replaced.

## Feedback under the hand

- Press: `:active { transform: scale(0.97); }` with `transition: transform 120ms var(--ease-out)`. Cards and large tiles 0.985. Small touch targets 0.95 to 0.96.
- Respond on pointer down, not on release. Highlight immediately, commit on up, allow cancel by dragging away.
- Hover styles only inside `@media (hover: hover) and (pointer: fine)`. Hover raises contrast. It does not lift or grow every card.
- Tooltips: 400 to 700ms delay on first hover, instant when moving between neighbors within about 300ms, 100 to 150ms grace before closing, instant close on Escape, click or scroll.
- Success: one pulse or a check that draws. Error: a short horizontal shake (about 200ms) plus a message, never the shake alone.
- A number that changes: tabular digits, optionally rolling digit columns.
- Sound and haptics fire on the same frame as the visual, only for real events (commit, success, error, snap).

## Springs

Use a spring whenever the user can interrupt or throw the thing: drags, sheets, swipes, toggles under a finger. Use a curve for fixed, non-interruptible changes: fades, color, exits.

Two parameters are enough to design with:

- **Damping ratio.** 1.0 is critically damped: no overshoot. Lower is bouncier.
- **Response.** Roughly the time to reach the target, in seconds. Lower is snappier.

| Situation | Damping | Response | Motion library equivalent |
|---|---|---|---|
| Default interface motion | 1.0 | 0.3 to 0.4s | `{ type: "spring", bounce: 0, duration: 0.4 }` or stiffness 400, damping 30 |
| Release that carried momentum (flick, throw, drag release) | about 0.8 | 0.3 to 0.4s | `bounce: 0.2, duration: 0.4` or stiffness 260, damping 20 |
| Crisp micro-interaction | 1.0 | under 0.2s | stiffness 700, damping 35 |

Overshoot on a menu that simply opened feels wrong. On a card the user flicked it feels right. Bounce is earned by momentum.

SwiftUI names for the same idea: `.smooth` (bounce 0), `.snappy` (bounce 0.15), `.bouncy` (bounce 0.3). In CSS a spring can be approximated with a `linear()` easing generated from a spring curve.

## Gestures: the fluid pipeline

Grab, track, release, project, snap, spring. Each step has one rule.

1. **Grab.** Use Pointer Events with `setPointerCapture`. Keep the grab offset: never snap the element's center to the finger. Wait for about 10px of movement before committing to a direction.
2. **Track.** The element follows the pointer 1:1. No easing, no smoothing, no lag while held. Keep the last few positions and timestamps.
3. **Release.** Compute release velocity from that history and pass it to the spring as its initial velocity, so there is no seam between drag and animation.
4. **Project.** Do not snap to the nearest point from where the finger let go. Project where momentum would carry it, then snap to the target nearest that projection:
   `projected = position + (velocity / 1000) * d / (1 - d)` with `d = 0.998` (use 0.99 for a snappier feel), velocity in px per second.
5. **Decide by direction.** Commit or reverse by the sign of the release velocity, not by position alone.
6. **Edges.** Past a boundary, resist progressively:
   `offset = (overshoot * dimension * 0.55) / (dimension + 0.55 * abs(overshoot))`.
7. **Interrupt.** Every animation can be grabbed mid-flight. Animate from the value currently on screen, never from the target, and carry the current velocity into the new motion. Never lock input during a transition.
8. **Two dimensions.** Run separate springs for x and y.

CSS transitions and keyframes cannot be grabbed and redirected smoothly. Gesture-driven things need a spring library or the Web Animations API.

Every drag, swipe or pinch needs a tap or keyboard alternative. Set `touch-action` on drag surfaces and handle `pointercancel`.

## Spatial consistency

- Things leave the way they came. In from the right means out to the right.
- Menus, popovers and sheets originate at their trigger.
- Forward navigation moves one direction, back moves the opposite.
- Dim the background to focus (a modal). Offset without dimming to keep flow (a side panel).
- Stacked sheets push each parent back and dim it a little more.

## Page-level motion (marketing and showcase)

Budget: one signature moment, quiet staggered entrances that differ by content, feedback on every control, at most two or three scroll scenes with a quiet section between them.

- **Load.** Everything is in the HTML and painted on the first frame. The sequence settles within about 1.2s and involves at most four things: headline lines rise from a mask (about 800ms, 100ms apart), the picture opens with a clip-path (about 1000ms) while scaling from 1.08 to 1, the sentence and button arrive.
- **Masked line rise.** Wrap each line in `overflow: hidden` with a little bottom padding so descenders are not clipped. Inner line goes from `translateY(105%)` to 0.
- **Reveals on scroll.** Fire once, when the element's top is about 85 to 90% down the viewport. Rise 12 to 32px or use a line mask. Use IntersectionObserver, not a scroll listener. Nothing that is in view stays hidden longer than about 900ms. Nothing above the fold waits for scroll.
- **Hidden states are opt-in.** Apply them only under a `.js` class on `html` and `prefers-reduced-motion: no-preference`, so a failed script or reduced motion shows the finished page.
- **Scroll-linked.** CSS `animation-timeline: view()` or `scroll()` inside `@supports`, with linear easing because scroll is the easing. Parallax travel under 8% of the element. Scale between 0.94 and 1.15.
- **Stagger** only when a list appears as a list. Do not treat every scrolled section as a list.
- **Dims** go no lower than 40% opacity. Blur-in is 8px or less, gone when settled, never on body text.
- **Never:** preloaders, entry gates, custom cursors, scroll hijacking, typewriter or scramble text, anything moving across text being read, marquees over statements, loops with no off switch.

In product UI there is no entrance choreography at all. Motion there is feedback, state change and continuity.

## Modern CSS worth using

```css
/* enter animation with no JavaScript */
dialog[open] { opacity: 1; transform: scale(1); transition: opacity 200ms var(--ease-out), transform 200ms var(--ease-out), display 200ms allow-discrete, overlay 200ms allow-discrete; }
@starting-style { dialog[open] { opacity: 0; transform: scale(0.95); } }

/* animate to height: auto */
:root { interpolate-size: allow-keywords; }
/* or the grid trick */
.collapsible { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 320ms var(--ease-out); }
.collapsible[data-open] { grid-template-rows: 1fr; }
.collapsible > * { overflow: hidden; }

/* reveal by clipping, no reflow */
.reveal { clip-path: inset(0 0 100% 0); transition: clip-path 600ms var(--ease-out-expo); }
.reveal.in { clip-path: inset(0); }

/* shared element between pages */
@view-transition { navigation: auto; }
.card-cover { view-transition-name: cover; }
```

- View transitions: `document.startViewTransition(() => update())` for same-document changes.
- Icon swap: crossfade with `opacity`, `scale(0.9)` and `blur(4px)` together, about 150ms.
- SVG: put transforms on a `<g>` with `transform-box: fill-box; transform-origin: center`.

## Loading and waiting

| Wait | Show |
|---|---|
| Under 100ms | nothing |
| 100ms to about 1s | a small inline indicator in the control that was pressed, with the layout unchanged |
| Longer than about 1s | a skeleton at the real size of the final layout |

- Respond to every action within 100ms and finish within 400ms, or show progress.
- Once a loader shows, keep it at least 300ms so it does not flash.
- Skeletons hold the final layout. Flat gray bars are enough in product UI. A shimmer, if used, is one slow sweep (about 1.5s) per group.
- Optimistic updates: show the result at once, sync in the background, roll back with a clear message on failure.
- Determinate progress when you know it. Never fake progress.
- Showing the steps of long work ("Read your last 24 runs, 1.2s") builds trust, as long as the steps are true.

## Reduced motion

Fewer and gentler, not none.

```css
@media (prefers-reduced-motion: reduce) {
  .sheet { transition: opacity 200ms ease-out; transform: none !important; }
}
```

- Replace slides, scales, springs and parallax with short opacity crossfades. Keep color and opacity changes that carry meaning.
- Stop autoplay and decorative loops. Any autoplay over 5 seconds needs a pause control regardless.
- The reduced page is the finished page: nothing stays hidden.
- A blanket `transition-duration: 0.01ms` rule is a last resort for legacy code, not the design.
- Avoid for everyone: full-viewport moving backgrounds, slow oscillations near one cycle per 5 seconds, sudden brightness jumps.

## Performance

- Animate `transform` and `opacity`. `clip-path`, `filter` and `backdrop-filter` are fine on small isolated regions when measured smooth.
- Never animate `width`, `height`, `top`, `left`, `margin` or `padding`. Use FLIP, transforms or the grid trick.
- `will-change` just before motion starts, removed after. Not permanently.
- Do not read layout between writes. Batch reads, then writes.
- Pause loops off screen and in hidden tabs. Target 60fps on a mid-range phone.
- Do not rely on `transitionend` or `animationend` for correctness. Set the final state explicitly.

## The classic principles, translated

| Principle | In an interface |
|---|---|
| Squash and stretch | a knob stretches in motion and settles round |
| Anticipation | a tiny pull back before a big move, for rare actions |
| Staging | one thing moves at a time. The eye is directed |
| Pose to pose | define the key states. Let the browser fill between |
| Follow-through and overlap | parts settle a beat after the body. New state arrives as old leaves |
| Slow in and slow out | never constant speed |
| Arcs | objects travel on curves |
| Secondary action | a small flourish that supports the main one (a check, then a sparkle of the product's own) |
| Timing | duration sets the feel. Under 300ms for interface |
| Exaggeration | push feedback slightly past real so it lands (a wrong-password shake) |
| Solid drawing | depth with `perspective` (about 700px) for things that turn |
| Appeal | the sum of every detail done with care |
