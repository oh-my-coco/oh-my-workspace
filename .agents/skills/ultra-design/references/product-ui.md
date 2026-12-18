# Product UI

Load when the surface is Product: dashboards, analytics, admin, settings, inboxes, tables, charts, KPIs, forms inside apps.

On this surface precision is the brand. Expression is low, trust in the numbers is the job. Every figure below is a measured default from real product screens, so treat a number as a starting point and move it with a reason.

## 1. The thesis
Color goes on data, not on chrome. Real product screens spend their color on the lines, bars, statuses and the one action, and leave the shell neutral.

Measured on 23 real product screens at 1440 to 1512px wide (17 light, 6 dark):
- Median share of colored pixels is about 3%. 17 of 23 sit at 5% or less. 12 have no filled primary button.
- KPIs are type, not tiles. Zero of 23 put a sparkline on a KPI. None put an icon in a colored circle.
- Surfaces are flat. 17 of 23 have no card shadow. Separation is a 1px line or a tone step, never both a border and a shadow.
- Navigation recedes: a neutral gray pill or a text-color change. A saturated or dark sidebar against a light canvas appears 0 times in 17 light screens.
- Tables are rules and alignment: no zebra, no header band, numbers right-aligned.

Quiet is the starting point, not the goal. In blind comparison, clean quiet screens lost to richer ones when they were thin (one big flat chart), anonymous (no product name), or meaningless (a rise in latency drawn in the same gray as visits). Give the product a face, in these steps:
1. Name the product and its scope at the top of the shell: a mark drawn from its name or object (a monogram in the accent, not a black square with a letter), plus the workspace or account.
2. Pick one signature element only this product has: its own chart, its own unit, its own flow (a power-flow diagram, a sell-out strip, cover versus minimum staffing, a deploy that doubled the error rate). Competitor test: swap in the nearest rival, and if it is still true it is a category, not a signature.
3. Put the one chart hue on the main data element: today's line, the booked bars, the current period, the margin that breaks.
4. Tint the ground from the product's world instead of default `#f8f8f8`, and use a typeface with some character for figures if the brief allows. Make sure the font is really loaded, not silently falling back.
5. Show people and objects as themselves: a stable initial on a pale tint of their own hue (people at least 60 degrees apart on the hue wheel, tints kept pale and out of chart legends), thumbnails, cover art.
6. Use the trade's words in labels and empty states ("Waiting on the customer", "Off sick", "Due on the 28th"), not "Items", "Records", "Status".

The most common critique after quiet rounds is "a well-applied kit": Inter or Geist on `#f8f8f8` with white 12px cards and a lime accent on black. Avoid that by deciding, not by inverting it.

## 2. Before building
- **Name the screen's one question** ("Did today's sales come in?", "Which deploy broke?"). It decides what is biggest, what comes first and what is left out. The largest block and the largest figure must both answer it. An 88% ratio set at 32px beat a 24px charging window and buried the real answer.
- **Name the one finding** ("9 no-shows while 8 waited", "the 23:28 deploy doubled the error rate"). Put it under the title, next to the action it drives. Not in a 14px caption at the bottom of a card.
- **Inventory the data and the jobs.** List the objects with their fields and units, realistic magnitudes (including how small a new account really is), who uses it, how often, on what device, and the jobs ranked by frequency. Write a small dataset file and compute every total from its rows. Add assertions so the numbers cannot drift.
- **Every block is the answer to a next question.** A block with no question is deleted. Do not copy a famous product's screen: take structure from this product's own things (a couple's budget is three columns: Mia, Joint, Tom).
- **Everything the brief names appears on the first screen** at 1440 by 900: each named block shows its header and first rows. Headline block 200 to 360px tall, lists capped at 4 to 6 rows plus "View all", time-sensitive blocks before long tables, a mostly flat chart given two thirds width.
- **The most frequent job is one click from the first screen.** Primary action in the title row, per-row action on the row that needs it.
- Evidence sits beside the answer: annotate the spike ("peaked at 3.9% after the 23:28 deploy, reverted").

## 3. Data truth rules
- **A fact shown twice is one variable.** Two cards disagreeing by 30 minutes did more damage than a missing card. Derive both from one source value, and show a figure in one place only (not again in a legend).
- **Totals and deltas come from the parts as displayed.** If rows show 21.68, 8.34 and 3.81 the total reads 26.21 (sum the rounded values on screen), not 26.22. A change is the difference of the two values visible on the page.
- **Every relative figure names its baseline.** "+5 on the usual Monday", "45 min earlier than last Sunday", "vs prior 30 days". One name per time period, used everywhere.
- **Color says good or bad, not up or down.** Rising latency, errors, cost or churn is negative. Color only the delta number, not the whole tile.
- **Sign lives in text** ("+4", "-2.1%"), color is secondary.
- **Zero and missing are different.** A real zero prints as a normal "0" (it may dim to gray if a next step follows). A missing value is a small gray dash, not "--" at 24px, which reads as loading.
- **Change from zero or undefined** is gray: "+4 (new)" or a dash. Never green "up 100%" from nothing, never ">999%", never a bold red "0.00%".
- **Counts and tabs recompute from the current filter.** A badge that no longer matches the list is a lie.
- Sample data is fine if labeled in your report. No lorem, Acme, John Doe, "User 1", vanity totals ("10,000+ teams"), or growth claims on an account that is a week old.

## 4. Shell and navigation

| Shell | Use when | Numbers |
|---|---|---|
| Open plane | team tool, many areas | labeled sidebar on the ground, no top bar, fluid canvas |
| Tinted frame and white sheet | most common (8 of 23) | tinted L-frame, page on a sheet inset 8px, 1px edge, radius about 16, no shadow |
| Ruled T-frame | dense, often dark | 210 to 240px sidebar plus 64px top bar, 1px rules |
| Icon rail | few destinations, wide work area | 50 to 60px rail, 15 to 18px icons on 34 to 49px pitch, with product mark, tooltip and accessible name |
| No sidebar | one-object tools | 46 to 48px top bar, centered 1088 to 1208px column |

Sidebar:
- Width 210 to 292px (median 230). Rows 32px hit on 34px pitch (roomy 40 to 52). Icons 14 to 20px (16), outline, about 1.5px stroke. Labels 14px, weight 400.
- Active item is a neutral gray pill (radius 4 to 16, median 8, inset 8 to 14px, fill about `#e9e9e9` to `#ededed`) on light, or brightness change (`#bbb` to `#fff`) on dark. Default away from a tinted row plus a colored left bar (once in 23). Question a dark or saturated sidebar on a light canvas: it was used 0 times in 17.
- Group labels in sentence case, 12 to 13px, not caps. Workspace switcher at the top, user row or upgrade note at the bottom.
- Items are other screens, never anchors on the current page. Counts only on queues that need action, with a clear noun ("Requests 5"). Keep top-level items to 5 to 7, show at most 4 siblings per group before grouping.

Top bar: default none (14 of 23 had one, 44 to 51px light or 64px ruled). If present it holds something real: search (about 548 by 32, centered, with a shortcut hint), a switcher, or the object name. Not search plus bell plus avatar by reflex.


Canvas:
- Fluid side padding 17 to 64px (median 29, 24 or 36 to 40 common). Content width 1120 to 1312px (median about 1204), or a centered 1100 to 1250px. Top offset 20 to 88px (tools 20 to 36, greeting homes 50 to 88).
- One gutter value everywhere. One left edge from the header to the last row.
- Grid arithmetic must close: 3 x 372 + 2 x 17 = 2 x 568 + 16 = 1152, and 12 x 77 + 11 x 16 = 1100. Write the sum before building.
- Choose the column count from the item count: 4 KPIs in 3 columns orphan the fourth. A lone card spans.
- Cards sharing a row share a bottom edge. Balance by content, equal row counts, or let the shorter card fill with its action pinned at the foot (only an action or a total may pin to a stretched foot, a legend stays under its chart). Use `align-items: start` for short cards.
- Narrow blocks (5 columns or fewer, or 6 rows or fewer) run about 760px and pair with the next block. Dead space from a grid that does not fit the data is the most common failure.

## 5. Titles and KPIs
Title row:
- Exactly one `h1`, 18 to 48px (median 24), weight 600 to 700. A noun ("Analytics", the object's name), not a greeting. Optional 14 to 16px gray second line about the data (finding, period, scope), never about the interface.
- Right side holds real actions, or a freshness stamp ("Updated Jul 27, 4:09 PM" plus refresh). One primary action at most (12 of 23 had none; 5 used near-black `#1d1f20`; 4 used the brand hue).
- Date range at page level or per card, never both. Underline tabs sit on a full-width 1px rule with a 1 to 4px indicator (median 2). Controls are 28 to 40px tall (32 and 36 cluster). Filters: scope on the left, utilities on the right, a compound filter reads as one sentence. A segmented control is as wide as its options (full width only under 480px).

KPIs:
- Default is bare text, or one container split by 1px hairlines (11 of 20 had no tile of their own). One to six per row, matching the grid.
- Label 12 to 16px (median 14), sentence case, gray, above the value. Value 16 to 40px (median 26, mode 24), never 48px or larger, about 1.7 times the label. Weight 400 on 8 screens, 600 on 6, 700 on 6, bold mostly for money. Units as a smaller gray suffix.
- The answer figure is 30 to 36px, at least 1.3 times its siblings (18 to 24px), and the only largest figure on the screen.
- Delta is optional (9 of 20): 10 to 15px, never larger than the label, window stated in words, only the number colored.
- A KPI strip whose every cell names a panel below it is duplicate wayfinding: drop it. KPIs may double as chart series tabs: selected gets a 2px rule or an ink label, unselected keep ink values (gray values read as disabled).

## 6. Charts

| Question | Form | Rules and thresholds |
|---|---|---|
| How does it change over time | one line | 4 or more points (fewer is a stat); at most 3 series, one is better |
| Same, with magnitude | area | fill at most 15% opacity, under one line only |
| Compare categories | columns, or sorted horizontal bar list when labels are long | columns square, under 20 vertical, 20 to 50 horizontal, over 15 use a table |
| Part of a whole | thin ring or 100% stacked bar | 5 parts or fewer, 2px seams, total in the center |
| Progress | progress bar | both ends labeled, fill is the true ratio, 4 to 24px (median 8), no stub at zero |
| Plan versus actual | plan track or bullet | committed segment lighter, overrun in the negative color, 1px target tick |
| Who and when | timeline, people by days | see calendars below |

Size and frame:
- One series per chart (3 at most). Plot 112 to 264px tall (median about 195), 316 to 1136px wide.
- A series that is flat except one event gets at most two thirds width at about 140px tall, or a capped range with the off-scale peak labeled.
- What the brief asks over time is drawn on the first screen. A short history is drawn honestly (flat zero line plus the spike). Never give one data point the biggest plot.

Axes:
- 3 to 5 horizontal gridlines, 1px, faint (`#e5e5e5` on light, `#2b2b2b` on `#111`). Dashed is fine inside chart grids only. No y-axis line, baseline slightly heavier.
- 4 to 7 y ticks, 11 to 16px gray (`#5f5f5f` to `#6c6c6c`), round even steps, top tick above the maximum. Bars and counts start at zero. Never a chart without a visible scale (hover-only magnitude fails). Axis text never larger than the data.
- 4 to 8 x labels, flat, never rotated, one step all the way to the end. Time uses a time scale.

Marks:
- Lines 1 to 3px (2), straight segments (smoothing invents values), no point markers except the hover dot. Fill none, or a flat tint near 14%.
- One hue per chart. One subject keeps one hue across the whole screen. More than 4 hues is a smell, more than 6 is a failure. Never a hue per bar.
- Encode state in the mark (hatching, outline, dash), not color alone. Marks at least 3:1 against the surface, labels 4.5:1.

Legends and labels:
- None for a single series. Up to 5 items as a 5 to 8px dot plus 12 to 14px gray label in the card header. Each swatch is the mark scaled down (hatched bar gets a hatched swatch). Prefer direct labels on small datasets.
- Rings only for 3 to 5 parts not already listed beside them, 3 to 5px stroke on a 90 to 154px ring, no slice labels.

Annotation:
- Annotate any event larger than about 3 times the usual change with a 1px marker and a 12px cause label. Reference lines 1px dashed.

Calendars and timelines: people column 160 to 220px grouped under team subheaders, faint 1px day lines, weekends one tone darker, today a 1px line in the data hue with its date in ink, bars 20 to 24px tall with radius 4, row pitch 32 (40 to 44 with a subline). Every booking kind has its own mark: holiday pale fill, sick a 1px diagonal hatch, long leave darker gray, working away an outline, pending dashed.

## 7. Tables and lists
- Data rows 36 to 53px (median 45). Two-line rows with media 56 to 92px (pitch is media plus 24 to 32). Line 2 sits about 21px below line 1, 12 to 14px gray, and needs at least a 40 to 44px pitch.
- Header: 36 to 40px, 11 to 14px (12), regular weight, gray, sentence case, no fill band. A rule under it is the strongest line (`#e5e7eb` over `#f3f4f6` row rules). Uppercase table headers are an earned device for a data-dense tool, not a default. No zebra.
- Row dividers: 1px, 3 to 7% darker than the surface, one extent per screen.
- Numbers right-aligned in tabular figures, headers over numbers right-aligned flush. Check that `tabular-nums` actually changes digit widths in the chosen face, and change the face if it does not. Fixed decimals per metric (money 2, percent 1 to 2, counts 0), thousands separators, a sign on every change, no space after the currency sign. Left-aligned numbers are the commonest table failure.
- Identity column gets a third to half the width and is never the truncated one: shorten names editorially first. One right edge per row and per card. Two measures in one cell: count over a 12px gray percent.
- Dates: ISO and right-aligned when compared, words when recency matters. IDs in mono, about 8 characters plus a copy icon. Truncate with an ellipsis, never mid-word, with the full text reachable by keyboard.
- Ink only on the identity and the key number, the rest gray. Link color on the name cell only, no underline. Sign in text, not color.
- Status pills: 15 to 28px tall (20), text at least 11px, pale tint with dark text of the same hue (`#dcfae5` on `#04250e`, `#ffedea` on `#831c1e`). A saturated fill is for the one call to action, and only when under a fifth of rows. One status mark per row. Chips are `flex: none; white-space: nowrap`.
- Media slot fixed and one size: 16px logos, 24 to 32px avatars, 48 to 50px in two-line rows (circles for people, 2 to 3px radius for art, 8px for photos).
- Overviews do not paginate: cap rows, add "View all" and the total. A full list screen shows the total above the table, a sticky header and "1 to 50 of 1,284".
- Row actions: none, or one kebab at the far right. Rows that need doing get a visible ghost button or ink text action in one fixed trailing column. A selected row in a list and detail pane takes the nav active fill. Inbox list column is fixed (306 to 384px).

## 8. Forms and settings
Fields:
- Label above the field, 14px weight 500, 8 to 10px gap. Inputs 38 to 40px tall, radius 8 to 10, white with a 1px `#e5e7eb` to `#e8e8e8` border, even on gray panels. Placeholder is never the label. Placeholder color must still reach 4.5:1 (`#9ca3af` fails).
- Validate on blur. Error below the field, naming the cause and the fix. Right input type, `inputmode` and `autocomplete`.
- Toggles 28 by 16 up to 33 by 20, on-state semantic green or near-black, not the brand accent. Disabled stays legible and says why (a `#cecece` Save on `#f4f4f4` at about 1.4:1 is a failure).
- Buttons 27 to 40px (32), radius 6 to 8 tight or pill soft. One filled primary (near-black by default), secondary white with a 1px border, tertiary text. Labels are verb plus object, never Yes, No or Submit.

Settings layout:
- Each row is a label column of about 450px (16px weight 500 title plus a 14px gray description) beside a panel of about 700px (`#fafafa`, radius 16, padding 16, no border or shadow).
- Sections split by a full-width 1px rule with 32px above and below. No empty label column beside a tall panel: put help or a summary of current values there.
- One view per area (a route), with the area name as `h1`. One long anchor-scrolling page loses to it.
- One save model per view: autosave with a quiet "Saved", or one Save per panel, never mixed. Dismissing unsaved changes asks first.
- Show what the setting produces (a preview of the invite email, the notification, the next invoice).
- Destructive actions go last in their own section: negative-color text or outline button, the consequence in words, a confirmation that names the object. Prefer undo over a confirm when it is safe.

## 9. Type, color and surface tokens
Type:
- One neo-grotesk carries the screen (14 of 23 use only one family). A second face has one job: mono for IDs and figures, a serif for one greeting, a brand face for the wordmark. Mono for every figure is a style decision, not a costume. Never a third face.
- Sizes: page title 14 to 48 (24), KPI 16 to 40 (24), card title 14 to 24 (16, weight 500 to 600), body, nav and cells 13 to 16 (14), labels and meta 11 to 14 (12), axis 11 to 16 (12), pills 9 to 14 (floor 11). Use 4 to 9 sizes (median 6). Clean scales: 12/14/18/24 or 12/14/16/30.
- Weights: median 3, and 700 does one job. Sentence case. Tracking 0 (negative only on large type). Line height 20px for 14px, 24px for 16px. Dark UI body of 13px is common.

Color rules:
- Lines in three steps: card edges about `#eaeaea`, row rules `#efefef` to `#f4f4f4`, control borders about `#d1d5db`.
- Text in three tiers (`#111`, about `#606060`, faint) that each hold 4.5:1. `#6b6b6b` is the lightest gray that holds on white and `#f9fafb`.
- Status text greens are darker than their fills (`#247b50` is 5.2:1). Notice: `#fffbeb` fill, `#fde68a` border, `#92400e` text. Count badge `#c4242a` to `#dc3532`.
- Dark: ground `#000`, `#111` or `#171719`, lines 22 to 31 levels above the ground, interactive outlines brighter (`#373737` to `#4c4c4c`), text white plus two grays far apart (`#b4b4b4`, `#949494`; `#4c4c4f` at about 2:1 fails). Status is a hue on a dark tint of itself (`#3fc07a` on `#172a1d`). If the accent is green, `--positive` is the accent, or sign carries the meaning. Navy and slate dark themes are a default to question: the studied dark screens used neutral blacks.
- Surfaces: white cards on `#f9f9f9` to `#f9fafb` ground (10 screens), gray panels on white (6), framed sheet (7). Border or shadow, never both. Shadows only for what floats (menus, popovers, dialogs). Radius is bimodal: tight 4 to 8 or soft 16 to 24, rarely 11 to 12; nested radii step down; more than 3 panel radii is a smell.
- Icons: outline, 14 to 20px (16), about 1.5px, gray, in a neutral container only. A saturated circle behind an icon, or the same boxed icon down a list, is the tell.
- A violet or indigo ban is one author's taste (10 of 23 studied screens use it). Treat violet, cream and terracotta as a default to question: fine as a decision rooted in the product, slop as a reflex.


Default light tokens:
```css
:root {
  --ground: #f9fafb;  --surface: #fff;     --raised: #f9f9f9;  --active: #eee;
  --border: #e8e8e8;  --rule: #f2f2f2;     --control: #d1d5db; --grid: #e5e5e5;
  --text: #111;       --muted: #5f6368;    --faint: #6b6b6b;
  --primary: #1d1f20; --positive: #247b50; --negative: #c4242a;
  --radius-card: 8px; --radius-control: 6px; --radius-chip: 4px;
  --gap: 16px; --card-pad: 20px; --pad: 24px;
  --nav-row: 34px; --control-height: 32px; --row-height: 48px;
  --fs-title: 24px; --fs-kpi: 24px; --fs-card: 16px; --fs-body: 14px; --fs-meta: 12px;
}
```

Dark tokens (same names, swap these):

```css
:root[data-theme="dark"] {
  --ground: #000;     --surface: #111;     --raised: #222;     --active: #1f1f1f;
  --border: #1a1a1a;  --rule: #1a1a1a;     --control: #373737; --grid: #2b2b2b;
  --text: #fff;       --muted: #b4b4b4;    --faint: #949494;
  --primary: #fff;    --positive: #3fc07a; --negative: #e5566f;
}
```


## 10. Density

| Setting | Points on screen | Rows | Padding | Body |
|---|---|---|---|---|
| Sparse (homes, settings) | 6 to 25 | 56 to 92px | 20 to 24px | 14 to 16px |
| Medium | 25 to 50 | 44 to 56px | 20px | 14px |
| Dense (heavy tools) | about 120 | 28px list rows, 42px table rows | 32px card padding inside 100px gutters, 64px between bands | 13px |


## 11. States

- **Zero:** a real zero prints normally. Add one next-step sentence when a next step exists.
- **Missing:** gray dash, 12 to 14px, not a loading-looking "--" at 24px.
- **Empty section:** keep frame and header, then one sentence spanning the width (`grid-column: 1 / -1`) in a 1px dashed box with radius 8, about 38px tall. An empty side card shows reference data (last Sunday's times) instead of 400px of white. An empty chart draws its zero line. No illustration plus "No data yet".
- **First run:** keep the frame and title, put the first action where the data will appear, show setup progress at its true percent.
- **Loading:** the final layout with flat gray bars at real size, labels already shown, no shimmer gradient, no layout shift. Anything over 400ms needs visible progress. Refresh keeps old values and updates the stamp.
- **Error:** inside the failing block only: one sentence, the last good time, a Retry text button ("Couldn't load deployments. Last updated 09:14."). Negative color on a small icon or pill only. Red is a signal: one red mark per object, never 13 red strings.
- **Limits:** a true-ratio bar with both ends labeled ("12.7k of 20.0k"). Name what happens at the limit.
- **Every control:** hover, focus, active, disabled, loading, error. Selected and focused rows are visibly different. Motion on this surface is feedback and continuity only: nothing performs an entrance, nothing animates on page load. Keep 100 to 150ms for press feedback and 150 to 250ms for state changes.

## 12. Phone behavior
- Sidebar folds into a 48px top bar plus a menu sheet, or a bottom bar of 4 to 5 destinations (a rail becomes the bottom bar). A sidebar wider than 30% of the phone is a failure. Margins 16 to 20px. Targets at least 44px. Data 14px, sublines 12px or more, title 20 to 24px.
- Header actions go into a kebab except the one primary. Filters collapse to chips or a sheet. Tabs scroll inside their own row. The first list row starts in the top 60% of the screen.
- KPIs: a 2-column grid (an even count after a full-width lead, an odd last cell spans full width), or a label-left, value-right list. Never 4 squeezed columns. Collapsing strips drop the item least relevant to the main action.
- At most one control row above a chart. Charts go full width at 160 to 200px tall, 3 or 4 x labels, a dot legend (2 columns or a "Key" disclosure), y ticks keep their own lane.
- Tables under about 640px become two-line rows: identity plus key number on line one, other fields in 13px gray on line two, action on the right. Fields move, never get dropped. A true wide table scrolls inside its own frame with a fixed first column.
- Row actions: text or one compact button, plus one filled bulk action. Rails that carry actions become one-line summary rows above the list ("5 items low, Review").

## 13. Generated-dashboard tells and what to do instead
A tell is slop as a default. Each fix is a decision, and the device stays available when the product earns it.

| Tell | Do instead |
|---|---|
| Dark navy sidebar with a colored active pill | Neutral shell, gray pill or text-tone change on the active row |
| "Welcome back, Alex" plus a wave | Noun title plus a one-line finding about the data |
| 4 KPI cards, each with a tinted-circle icon | Bare typeset figures or one hairline-split strip, answer figure largest |
| Green "+12.5%" pill on everything | Delta only where it matters, window named, color only the number, good or bad not up or down |
| Sparkline on every KPI | A real chart under the one question, or nothing |
| 36 to 48px bold brand-color KPI values | 24 to 30px ink, one figure 30 to 36px for the answer |
| Rainbow palette across series | One hue on the main data element, gray for the rest, at most 4 hues |
| Fat donut with slice labels | Sorted bar list, or a thin ring of 5 parts or fewer with the total centered |
| 16 to 24px radius plus border plus big soft shadow | Pick one: hairline or tone step, radius 8, shadow only on what floats |
| Zebra table under uppercase headers | Rules and alignment, sentence-case gray header, no band |
| Checkbox plus avatar plus chip plus kebab on every row | Identity, key number, one trailing action in a fixed column |
| Left-aligned, proportional-digit numbers | Right-aligned tabular figures, fixed decimals, thousands separators |
| Saturated status chips with white text | Pale tint with dark text of the same hue, one mark per row |
| Accent color on every button, tab and link | One filled primary, ink tabs with a 2px rule, link color on names only |
| Export, Share and a date picker clustered by the title | One primary in the title row, the date range once, utilities on the right |
| Placeholder people and companies (Acme, John Doe) | Realistic labeled sample data in the trade's words |
| Pagination under a 5-row list | Cap rows, "View all" plus the total |
| Equal 4-up grid with an orphan | Column count from the item count, a lone card spans, edges close |
| Neon on black with glowing borders | Neutral black ground, elevation by lightness, color only on data |
| Kit face: Geist or Inter on `#f8f8f8` with white 12px cards | A product face: tinted ground, its own signature element, its own mark |
| Illustration plus "No data yet" in an empty chart | Zero line drawn, one sentence, first action where the data will appear |

Removing the tells is not the finish. A screen with every tell gone and nothing in their place is a tidy template. What fills the space is the product: its data at real size, one question answered by the biggest block, and a grid whose sums close.

## 14. Seven-question self-check before shipping
1. Does the biggest block, and the biggest figure, answer the screen's one question, and is the finding stated next to its action?
2. Does every block share the same edges and gutter, with grid sums that close and shared bottom edges in a row?
3. Is color only on data, status and the one action, and can you still see a face: product name and mark, a signature element, one hue on the main data?
4. Do the numbers add up as displayed, does every relative figure name its baseline, and does a fact appear in one place only, right-aligned in tabular figures?
5. Are zeros, dashes and count badges honest, and does color mean good or bad rather than up or down?
6. Do legend swatches match their marks, do labels avoid collisions, and does the chart show a scale?
7. On a 390px phone, does the first screen show the title, the answer and the primary action, with blocks that each answer a question? Do loading, empty, error and first-run states keep the frame?

Run `node <skill-dir>/scripts/slop-scan.mjs <src-dir>` after the last edit, screenshot at 1440 and 390, and fix the three most visible problems before the next round. Stop after three rounds.
