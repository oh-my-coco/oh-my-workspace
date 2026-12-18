# Worked examples and vocabulary

Load when: you need a before-and-after case to pattern-match against, or a named technique to ask for (or to name in your report) instead of describing it in prose.

These cases come from Charles Liu's "removing AI slop" series (charles.unemployed), restated in this skill's terms: each one is subtract, decide, finish, with the avoidance trap checked at the end. Values are the ones shown in his demos. Treat them as starting points, not constants.

## Case 1. OTP verification screen

**Before: the tells**
- Purple gradient background
- A padlock emoji above the title
- Title Case heading restating the screen: "Verify Your Phone Number"
- A "Verify Code" button, although the code is the only input
- Six purple bordered boxes
- A spinner labeled "Verifying..."
- A countdown ("Code expires in 04:40") and a Resend link competing with the code

**Subtract**
1. Delete the gradient, the emoji and the countdown.
2. Delete the button: submit automatically on the sixth digit.
3. Cut the words: heading "Enter the code", one line "Sent to +1 (415) 555-0132", status text "Checking...".
4. Delete the box borders: digits sit on soft gray tiles.

**Decide**
- Anchor: the six digits and the text message they came from. Nothing else on the screen is the product.
- Ground: warm off-white, with white digit tiles for contrast. A pastel iridescent ring shape behind the card is the one background, kept out of the way of the tiles.

**Finish**
1. Focused tile gets an outline and a caret. Typed digits animate in.
2. Design five states: idle, typing, checking (digits grayed), wrong code (red-tinted tiles), verified (large checkmark, "Verified").
3. Support SMS autofill so the tiles fill themselves and the screen reaches Verified with no typing.

**Why it works:** the screen shrank to the one thing the user must do, then the cleared space was filled with state design instead of decoration. Every state has its own look, so the user always knows what the system is doing. The best interface step was removing a step.

**Steal this:** if the system can do the step, delete the control and spend the effort on the states.

## Case 2. Login screen for a flight tracker ("Window Seat")

**Before: the tells**
- Pink and purple gradient
- "Welcome Back!" followed by a waving-hand emoji
- Three social buttons stacked at the same weight as the form
- A remember-me checkbox
- A gradient "Sign in" button

**Subtract**
1. One title: "Log in to Window Seat". Email, password, one dark "Log in" button.
2. Social logins become three quiet icon buttons (Google, Microsoft, Apple) under "Or log in with".
3. Delete the gradient, the emoji and the checkbox row.

**Decide**
- Anchor: the view from an airplane window, and the boarding pass at the end of the trip.
- Ground: a sky with clouds and sun behind a single card.
- Logo: a plain plane-window mark showing sky (skeuomorphism, used once).

**Finish**
1. Concentric corners: card outer radius 32, inner elements radius 24, padding 8. Nested buttons follow the same rule.
2. Layered shadows tinted with the sky colors, not one gray shadow (elevation).
3. The password dots animate as they appear (microinteraction).
4. On success the card morphs into the next screen (shared element transition), landing on a boarding pass: SFO to JFK, seat 23A, UA 1532, gate B12.

**Why it works:** hierarchy first (one title, one action), then the subject supplies the ground, the logo and the destination. Logging in ends on a boarding pass, so the end of the flow is the memorable moment (peak-end rule). The sky fills the space the gradient left, and it is made from the product's subject.

**Steal this:** theme the ground from the product's world, and make the last frame of a flow the most rewarding one.

## Case 3. AI chat for a running coach

**Before: the tells**
- Purple header reading "AI Assistant, Online"
- An emoji in the greeting bubble
- Purple suggestion chips
- A generic "Send" button
- A "Powered by AI" footer

**Subtract**
1. Delete the purple, the status header, the emoji and the footer.
2. Replace the empty chat box with a serif headline "What are we training for?" and three tappable prompts: a first half marathon plan, how fast easy runs should be, a recovery week.

**Decide**
- Anchor: the runner's own data (last 24 runs, 18 km a week, longest run 11 km) and the 12-week plan chart that ends at 21.1 km.
- Ground: an orange and lavender shader with film grain, behind the conversation frame.

**Finish**
1. Show the work: "Thinking 1.8s", then steps such as "Read your last 24 runs 1.2s" and "Checking your calendar" (labor illusion).
2. Number every claim with a citation chip. The popover grows from the chip that was tapped and shows the source (origin-aware).
3. Reserve each paragraph's space before the text streams in, so nothing jumps (layout stability). Settle on "Thought for 4s".
4. Hovering a phrase ("a long Saturday that grows from 11 to 19 km") lights the matching chart point and row (brushing and linking).
5. End with a proposal, not an action: "Add 36 runs to your calendar? Tue, Thu, Sat 6:30" with Not now and Add, then a confirmation with Undo (human in the loop, optimistic update).

**Why it works:** trust is the product of a coach, so the design shows evidence, sources and consent instead of personality. After the chat chrome was removed, the space went to the user's real numbers and a chart tied to the text. Nothing in the result is decoration.

**Steal this:** for any AI feature, show the work, cite the claims, link text to data, and ask before changing the user's things.

## Case 4. Order thank-you screen for a pottery shop ("Little Kiln")

**Before: the tells**
- Purple gradient
- Confetti and emoji
- Generic headline: "Thank You For Your Purchase!"
- An order summary box and a "Continue Shopping" button as the whole content

**Subtract**
1. Delete confetti, emoji, gradient and the generic headline.
2. Write the words yourself, not with a model: they are the design (specificity).

**Decide**
- Anchor: the maker's hand. The screen is a letter from the potter to this buyer.
- Copy: it names the buyer ("Dear Charles"), says they were the very first order, and describes this mug on the wheel and out of the kiln a little bluer than planned.
- Ground: cream paper card, serif type, warm background.

**Finish**
1. Put the letter in an envelope marked "For Charles". The flap opens and the letter rises before the envelope finishes moving (anticipation, overlapping action).
2. The letter overshoots slightly and settles (follow-through).
3. Add a perforated tear-off coupon: "A mug for a friend, on me. Order no. 002". It resists, then releases (stick-slip).
4. Dappled window-light shadows over the warm cream page (color temperature). The signature "Ines" draws itself stroke by stroke (line drawing).
5. The letter tilts slightly with the cursor (compound motion).

**Why it works:** the copy carries it. Only this shop could say these sentences, so nothing needed to be added on top. The motion is the physical behavior of a real envelope and paper, which makes it feel handmade rather than animated.

**Steal this:** the most specific true sentence you have beats any ornament; build the interaction from the object the moment would use in real life.

## Case 5. Pricing section and landing hero (the compact moves)

Twelve small moves, each a before and after. Run them as a checklist after the larger decisions are made.

| Move | Before | After |
|---|---|---|
| Delete the filler badge | Pill chip above the headline | Headline alone: "Agents that survive production." |
| Un-italicize the accent word | One italic serif word in the headline | "Small studio. Wide-open thinking." set in one style |
| Show the real product | Three gray feature cards with tiny icons | Actual product UI in the hero |
| Enlarge the main feature | Four equal tiles, uniform padding | One dominant tile, others smaller |
| Emphasize one CTA | Two plan cards with equal buttons | Pro $19 dark card with solid "Start 14-day trial", Business $49 with an outline button |
| Remove the glow | Purple glow and gradient around "MOST POPULAR" | Flat dark card, badge kept, glow stripped |
| Fix contrast | Second sentence of the paragraph in light gray | Same hue, darkened to 4.5:1 or better |
| Rebalance the wrap | "Simple pricing that scales with you" with "you" alone | Balanced two-line wrap |
| Align the play icon by eye | Play triangle centered by math in "See it in action" | Nudged right until it looks centered |
| Tabular numbers | Transaction amounts of uneven digit width | Every digit the same width, columns align |
| Loading states | Empty holdings and transactions tables | Skeleton rows at real size |
| Useful feedback animation | "Add to cart" swaps text instantly | Pill morphs to "ADDED" with a blur crossfade next to $29.99 |

## Pattern across the cases

1. Every case ends with one product-specific object: a boarding pass, a letter, a training chart, a code field with live states. The decision card's signature is that object.
2. The cleared space is filled with scale, real content, the real product or a ground made from the subject. No case adds a new ornament, which is the avoidance trap handled correctly.
3. Controls disappear when the system can do the work (auto-submit, autofill, proposals with Undo). Fewer things to decide means fewer things to design badly.
4. Every state is designed: idle, focused, loading, error, success, undo. The slop version only has the happy path.
5. Motion follows from the subject's physics: a card morphing into a pass, a letter that tears, a popover from its chip. Motion is the last layer and it explains something.
6. Specific copy does structural work. "Dear Charles" and "Read your last 24 runs" replace banners, badges and emoji.
7. The craft floor still applies underneath: concentric radii, tinted layered shadows, tabular numbers, balanced wraps. Finish is invisible when done and obvious when missing.

## Vocabulary

Ask for these by name. "Use it when" tells you the trigger.

| Term | Plain definition | Use it when |
|---|---|---|
| Visual hierarchy | The order in which the eye reads a screen, set by size, weight, tone and space | A screen has several equal-looking things; pick one to dominate |
| Kerning | Spacing between one specific pair of letters | A display headline has an awkward gap, such as around a capital A or T |
| Tracking | Even letter spacing applied across a whole run of text | Setting display text tighter and small uppercase labels looser |
| Leading | Space between lines of text | Body feels cramped or loose; tighten as size grows |
| x-height | How tall lowercase letters are relative to capitals | Choosing or pairing typefaces so sizes look matched |
| Line length | Characters per line, the measure | A paragraph runs wider than 75 characters |
| Widow | One word alone on a paragraph's last line | A headline or paragraph ends on a single short word |
| Orphan | A paragraph's lone line stranded at the top of the next column or page | Long text flows across columns or pages |
| Tabular numbers | Digits all the same width | Numbers sit in columns, tick live or are compared |
| Optical center | Centered by eye, not by math | A play triangle, a glyph in a circle or text next to an icon looks off |
| OKLCH | A color space where equal steps look equal to the eye | Building palettes, tints and dark-mode steps |
| Tinted neutral | A gray with a hint of the brand hue | Any neutral that looks default instead of chosen |
| Concentric corners | Inner radius equals outer radius minus the padding between | Any rounded element nested in another (32 outer, 8 padding, 24 inner) |
| Elevation | How high a surface sits, shown by tone or layered tinted shadow | Separating floating things from resting ones |
| Skeuomorphism | An interface cue borrowed from a real object | A single logo or surface can carry the product's physical subject |
| Touch target | The tappable area of a control | Anything pressed on a phone; 44 by 44 pixels |
| Safe area | Space reserved for notches, home indicator and system bars | Full-bleed layouts on phones |
| Affordance | A visual cue that tells you how to use something | A control looks decorative or you cannot tell it is pressable |
| Combobox | A text input joined to a dropdown list of options | Searchable selects with many options |
| Progressive disclosure | Show more only when it is needed | A form or panel has secondary options most people skip |
| Recognition over recall | Let people pick instead of remembering or inventing | An empty text box; offer tappable prompts |
| Empty state | What a screen shows before there is content | A first-run list, inbox or chart |
| Skeleton screen | Gray placeholder shapes holding the layout while content loads | Async content that otherwise appears blank |
| Layout shift | Content jumping as things load | An image, font or ad arrives late |
| Layout stability | The goal that nothing moves after first paint | Streaming text and async cards; reserve their space first |
| Optimistic update | Show the result at once and sync in the background | Likes, toggles, adds, any action that almost always succeeds |
| Human in the loop | The AI proposes; the user approves anything that changes their data | An agent wants to edit a calendar, file or setting; add Undo |
| Labor illusion | Visible work behind a result raises trust in it | A wait that is real; show the steps and their timing |
| Specificity | Concrete details only this subject could state | Copy sounds like any competitor's |
| Film grain | Fine noise over a gradient that prevents banding | A gradient looks digital or shows stripes |
| Color temperature | Warm or cool cast across a whole scene | A screen should feel like morning light, paper or night |
| Ease-out | Starts fast and slows to a stop | Anything entering the screen |
| Stagger | Items animate one after another by a small offset | Lists, swatches and rows; about 30ms apart |
| Anticipation | A small pull back before the main move | A big action needs to be seen coming |
| Overlapping action | Each move begins before the last one ends | Opening an envelope or a multi-part reveal; avoid a robotic sequence |
| Follow-through | Parts keep moving after the body stops, then settle | A released card, badge or letter |
| Stick-slip | A thing resists, then lets go | A tear-off, a drag handle or a latch that should feel physical |
| Line drawing | A stroke that draws itself | A signature, checkmark or underline that should feel handmade |
| Compound motion | Two motions layered, such as a tilt that follows the cursor on top of an entrance | A hero object that should feel alive once, not constantly |
| Microinteraction | A small response to one action | Password dots, toggles, copy buttons |
| Origin-aware animation | A popover or menu grows from what was clicked | Menus, citations, "+" buttons |
| Shared element transition | One element grows into the next view | A card opens into a detail, a login into a dashboard |
| Interruptible animation | Can change course mid-motion | Segmented controls, sheets, anything a user may reverse |
| Brushing and linking | Hovering one thing highlights its counterpart elsewhere | Text beside a chart, or a table beside a map |
| Peak-end rule | People remember the peak and the end of an experience | Design the last frame of a flow: the boarding pass, the letter |
