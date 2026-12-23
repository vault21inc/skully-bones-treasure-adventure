# Phase 3A • Guild Ledger

[Implementation plan](../implementation-plan.md#guild-ledger) · [Original Phase 1M study](phase-1m.md#guild-ledger)

**Approved phone concepts.** Both screens use the same harbor, open book and navigation. Skelly presents her own record. Clack stamps the crew standings. The gold tab identifies the current view. Both [My Record](#my-record-in-the-browser) and [My Crew](#my-crew-in-the-browser) are live in [app-006](../implementation-plan.md#app-006-verification). The captures below use fictional scores.

| [My Record](phase-3a-my-record.webp) | [My Crew](phase-3a-my-crew.webp) |
| --- | --- |
| ![Skelly shows 3,220 lifetime coins, 35 of 50 maps cleared, 98 stars, 28 perfect solves and 29 Unassisted seals](phase-3a-my-record.webp) | ![Clack shows a private crew led by Redbeard, followed by Biscuit and Skelly. The third row is marked You.](phase-3a-my-crew.webp) |

## Phone review

At 320 px wide the totals stand out, but the “You” tag and the spending reminder run small. Give both more room in the working layout. Allow the reminder to wrap to two lines.

- **My Record** — Ask which number changes when Skelly buys a sail. Check whether players can explain how a hint can preserve three stars while costing an Unassisted seal. Try opening and cancelling the share preview.
- **My Crew** — Ask players to find their own place, change the comparison from Lifetime coins to Unassisted and find the invitation action. Check that they understand who can see their score.
- **Both screens** — Build the labels, values and controls as accessible browser elements. Keep the selected tab and the player's row recognizable without color. Allow long names and larger text to wrap. Back returns to the previous screen.

## Example scores

These are fictional records for the 50-map campaign. All three players have two or three stars on every cleared map. A three-star best earns 100 coins and a two-star best earns 60.

| Pirate | Maps cleared | Three stars | Two stars | Total stars | Lifetime coins |
| --- | ---: | ---: | ---: | ---: | ---: |
| Redbeard | 42 | 35 | 7 | 119 | 3,920 |
| Biscuit | 39 | 35 | 4 | 113 | 3,740 |
| Skelly | 35 | 28 | 7 | 98 | 3,220 |

Skelly earned 29 Unassisted seals. The [trial XP formula](../design-history.md#three-numbers-players-can-explain) gives her 705 XP for Maps 01–35, 315 for stars and 145 for seals. That puts her at Level 8 with 1,165 XP. Level thresholds remain open for playtesting.

## My Crew in the browser

[![My Crew with Clack and the three example pirates in the 390-pixel browser layout](phase-3a-my-crew-browser.webp)](phase-3a-my-crew-browser.webp)

The [browser test](../../tests/crew-browser.mjs) gives three separate accounts the example map results above. Each pirate creates or joins the crew through the game. The screen reads the resulting standings from the API. New crews begin with just their creator.

| Tap the wooden sign | Switch crews | Accept an invitation |
| --- | --- | --- |
| ![Family Crew with a gold arrow beside Private](phase-3a-crew-sign-browser.webp) | ![Family Crew and Work Fleet with different pirate profiles](phase-3a-crew-switch-browser.webp) | ![Confirm Work Fleet, choose a nickname and select a portrait](phase-3a-crew-accept-browser.webp) |

These captures show app-006 with simulated players. The check marks the current crew. The invited player sees the crew name before choosing to join or cancel.

The built-in image generator adapted the approved My Crew reference into [Clack and the blank ledger](../../public/my-crew.webp) and [portrait, medal and coin sprites](../../public/crew-badges.webp). The [game](../../src/myCrew.ts) supplies names, scores, ranks, row highlighting and controls. Tap the small gear on the wooden sign to manage your pirate. A fourth member makes the list scroll.

## My Record in the browser

[Open the browser capture](phase-3a-my-record-browser.webp). This is a local Chromium run at 390 × 844 CSS pixels with the 35-map example above. The controls, text and scores are live HTML. Short landscape screens put the book to the right of Skelly. Earlier ranks use their existing portraits. The Captain gets a new pose with her hands resting on the book.

Open **Best times** under Maps cleared for the [personal bests list](phase-3a-best-times-browser.webp). This browser capture uses sample times. Map 06 shows how an earlier clear looks before its first timed replay.

The built-in image generator adapted the approved My Record concept into the [empty ledger](../../public/my-record.webp) and [Captain portrait](../../public/skelly/ledger.webp). Both prompts used the same My Record concept as input.

<details>
<summary>Ledger background prompt</summary>

```text
Edit the supplied portrait pirate game screen into the finished TEXT-FREE painted background layer for the working game. The developer will overlay all text, values and the player character separately. Do precision clean-up on this image. PRESERVE THE EXACT LAYOUT, aspect ratio, colors, detailed illustration and position of every other element to enable pixel-perfect alignment with the interface.

Erase ALL LETTERS AND ALL NUMBERS from the entire image. No text, numbers, strokes of writing or substitute scribbles anywhere. Completely REMOVE the skeleton pirate girl including hat, yellow rays, hands and clothes in the upper left. Reconstruct the bright blue spacious tropical harbor, sparkling sea, sky and the top rim of the book behind her. Leave this space open for adding her back later. Keep the tiny distant ship at the right. Keep the wood sign with blank brown wood, empty cream ribbon without any curls on the ribbon, and the tiny blank teal level plaque attached, in the same place to the right.

Keep ALL empty artwork for the buttons and iconography exactly in position. Keep the empty teal top banner WITH the white back chevron, then the two blank gold and teal tabs underneath, no labels whatsoever. Keep the open leather book, the gold coin counter with skull coin and EMPTY shiny yellow space for digits. Leave clear space below the gold counter for its label. Keep FOUR large blank lined rows of the exact same size with original thin horizontal rules, vertical separators and hand painted icons at left in order (map, gold star, three gold stars, medal with blue ribbon). No labels and NO DATA inside. Keep a blank dark wooden plank at bottom without text, keep big yellow share button with its blue arrow icon at bottom but no words. No watermarks. Deliver a single full-bleed 9:16 portrait game artwork with all edges intact.
```

</details>

<details>
<summary>Captain sprite prompt</summary>

```text
Make a transparent sprite cutout of ONLY Captain Skelly from this supplied game illustration, keeping the exact pose, scale relationships, recognizable pirate skeleton girl with plume, features, comic yellow emphasis rays, paint, colors, tooth and accessories. Keep her two small ivory hands curled OVER an invisible horizontal edge exactly as in the source. ONLY the bust of the character resting her hands on the rim of an open book, on completely transparent background. Crop tightly from the top of her red feather at the top of the image down to the bottom of her fingers. She should look delighted, looking up to our right with a big smile and a single gold tooth. Keep the red plume fully inside the canvas. The horizontal edge of her cropped sleeves and chest and the two hands curled in front should be the exact BOTTOM of the cutout. The book itself should be completely invisible. Retain the short yellow excitement lines by her hat on the right. NO letters, NO labels or type, NO harbor or book or furniture, no shadows under the character. No legs or lower body. Single near-square game sprite, clean transparent edges.
```

</details>

## Artwork and prompts

Created with the built-in image generator. These illustrations are design references. The [Phase 1M Ledger](phase-1m-ledger.webp) and [Captain Skelly portrait](../../public/skelly/r4.webp) are the source artwork.

<details>
<summary>My Record prompt</summary>

Inputs in order were the Phase 1M Ledger and Captain Skelly portrait.

```text
Use case: ui-mockup. Edit the supplied Guild Ledger portrait game screen (image 1) into the personal MY RECORD tab of this same pirate game. Image 2 is the exact Captain Skelly character model to use in place of Clack. Output ONE edge-to-edge tall 9:16 mobile game screen, no device frame, no collage, no browser chrome. Match the original gorgeous hand-painted, crisp outlined characters, warm light, turquoise Caribbean dock, little distant red ship, gold-trimmed teal enamel, wooden deck, luminous rolled parchment, chunky rounded dark navy lettering and tactile buttons. Clear large type, generous space, no clutter. Keep the full UI and all margins visible.

Top to bottom:
1. Keep the original wide glossy deep teal header with gold rim, white back chevron and exact white centered title "Guild Ledger". Directly beneath it add a two-tab horizontal strip the same width. LEFT tab "My Record" is SELECTED, bright sun-yellow with navy text. RIGHT tab "My Crew" is unselected deep teal with white text. Equal widths. One of each.
2. Under the tabs, picture the sunny dock. Feature a BIG, delightful waist-up Captain Skelly on the left, with her red plume, navy tricorn, single gold tooth, big expressive eyes, red dotted bandanna and blue-and-gold captain coat just like image 2. She is grinning proudly at her name on a little wooden sign on the right. The sign reads "Skelly" in large cream letters and underneath "Captain" then a centered small teal badge "Level 8". Make the harbor, mast and water visible in the gaps.
3. Below, a single oversized open cream parchment ledger with red leather binding and brass corners fills the entire middle and lower width. Replace ALL medal rankings and avatar rows with this player's own record. At the top of this page a polished gold skull coin and big bold exact "3,220" together, with the clear heading "Lifetime coins". This is the main number. Beneath, set exactly FOUR horizontal ledger lines like a neatly ruled illustrated inventory. On each line one distinctive icon at left, large navy label left aligned and its big dark value aligned right. In order: folded treasure map icon "Maps cleared" and "35 / 50"; one gold star "Stars" and "98"; gleaming three-star cluster "Perfect solves" and "28"; blue ribbon gold seal "Unassisted" and "29". Let the hand-drawn icons and typography be bold and readable at phone size. No extra numbers, text or stats.
4. On dark wood below the page, one line "Spending never lowers your score" in white. At the bottom keep the original large yellow action button with share icon labeled "Share my record". Leave clear bottom padding. No other text, no leaderboard, no wallet balance, no extra panels or badges.
```

</details>

<details>
<summary>My Crew prompt</summary>

Inputs in order were the new My Record concept and the Phase 1M Ledger.

```text
Use case: ui-mockup. Edit image 1, the My Record game screen, into its exact matching MY CREW tab. Image 2 is the older Guild Ledger design. Use image 2 ONLY as the model for Clack the red crab accountant, the three player portraits and the medal designs. Use the precise updated text and totals below. Output ONE edge-to-edge portrait 9:16 mobile game screenshot, same dimensions, style, composition and lighting as image 1. Crisp original hand-painted outlines, glossy enamel, warm wood and parchment, bold rounded game lettering.

Preserve image 1's top "Guild Ledger" header and white back chevron, dock, water, distant ship, sunset clouds, lantern, palm leaves, open book with red leather and brass corners, bottom strip of wood, flowers, and big button positions. Reverse just the selection on the two tabs. The LEFT tab "My Record" is now deep teal with white type. The RIGHT tab "My Crew" is SELECTED, bright yellow with navy type. Keep labels and positions identical to image 1.

Replace the large upper character with the expressive red crab Clack from image 2 in a green visor holding his rubber stamp aloft in one claw, the other claw on his little accounts book. Keep him on the left. On the wooden sign to the right, remove all previous player details. Show just "Family Crew" as big friendly cream letters on two lines with a small brass padlock icon and the word "Private" in the bottom teal plaque.

Redesign the central book page as a private standings list with exactly three large horizontal rows. The heading on the page is a large teal gold-rimmed dropdown control reading "Lifetime coins" in white with a down chevron, the only sort selector. Below it, include exactly these rows with left rank medal, portrait, name and right aligned coin totals, using art like the older reference but with NEW numbers:
Gold medal numeral "1", pirate parrot avatar, "Redbeard", gold skull coin icon and "3,920".
Silver medal numeral "2", pirate puppy avatar, "Biscuit", gold skull coin icon and "3,740".
Bronze medal numeral "3", Captain Skelly avatar from image 1, "Skelly", gold skull coin icon and "3,220". Highlight this entire third row in rich teal, white name, with a small legible "You" tag under the name. Keep all three yellow-gold coin counters the same width with crisp dark navy numerals. Show the three rows only once.

Keep the single white footer line "Spending never lowers your score". Change the big yellow action button text to "Invite a pirate" with a small envelope and plus icon. Leave clear bottom padding. No further text or buttons, no personal stats panel, no wallet, no phone frame.
```

</details>
