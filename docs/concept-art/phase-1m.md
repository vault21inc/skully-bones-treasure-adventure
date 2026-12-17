# Phase 1M • Beyond Captain

[Implementation plan](../implementation-plan.md#phase-1m--the-first-100-maps) · [Phase 1L harbor](phase-1l-runtime.md)

These are independent design studies. Build the labels, balances and actions as accessible browser controls. Keep text legible at 320 px, support keyboard navigation and reduced motion, and return to the previous screen on Back.

## My Fleet

[Full-size fleet concept](phase-1m-fleet.webp)

After 75 clears, the schooner is active and the player is inspecting The Lucky Sock. A border selects a preview. A check identifies the current flagship. Set as flagship updates the dock for free. Customize opens the Trading Post for the selected vessel. Back leaves the current flagship unchanged. Ask a tester to switch twice and locate the original sock.

## Home Island

[Full-size island concept](phase-1m-island.webp)

After Map 100, let the player read the deed before Clack stamps the coconut tax paid. The coin counter is illustrative. The coconut comes from the final chest. Provide Later alongside naming in the working design. Ask what the player thinks they owe and which souvenir they would display.

## Guild Ledger

[Full-size Ledger concept](phase-1m-ledger.webp)

The first version shows My record with an optional share preview. Sharing requires a deliberate action and includes no contact details, save identifier or answers. Family crew is a future connected view. Show an empty crew when nobody has joined. Ask which score the player expects to change after shopping.

The illustrated scores are placeholders. For a consistent test fixture use 47 three-star and 20 two-star clears for Skelly, totaling 67 maps, **181 stars** and 5,900 coins. Replace the illustrated 176 with that computed total in production.

## Art direction

The built-in image generator used a four-panel reference made from the [ship screen](phase-1l-my-ship-jaw.png), [Captain’s sloop](../../public/ships/25.webp), [Captain Skelly](../../public/skelly/r4.webp) and [Clack](../../public/mapcast.webp). The three WebP studies are documentation assets only. Each request combined the shared direction with one screen prompt.

### Shared direction

```text
Design ONE gorgeous portrait 9:16 mobile game screenshot for Skully Bones Treasure Adventure, edge to edge, no phone mockup. Reference collage is guidance only. Match upper left's polished hand painted tropical game interface, glossy teal top bar with back arrow, chunky rounded white lettering with navy shadows, warm ivory parchment with brass trim, large yellow action button with bold dark navy lettering, unusually clear small-screen hierarchy and breathing room. Brilliant saturated storybook art, crisp dark ink lines and sparkling water. Use the exact upper right red Captain's sloop with pink feather tricorn cabin where appropriate. If shown, Skelly is the tiny skeleton captain bottom left with two black pupils, exposed row of teeth, gold tooth and lower jaw, Clack is the red crab accountant bottom right. No extra text, no OS chrome, no grid of screenshots.
```

### fleet

```text
Title "My Fleet", coin icon and "840" right. At golden hour in the bustling tropical port, feature a glorious large side view of the original red sloop facing right with a striped sock peeking through a tiny glass porthole, its hull reflection in turquoise water. A tiny proud Skelly at the helm. Another larger teal schooner at anchor in the distance. White carousel arrows. Teal name plaque "The Lucky Sock" with subtitle "Captain’s Sloop". Below on parchment show exactly four selectable distinct miniature ship portraits in a single row, red sloop selected with gold outline, teal schooner with green active check, purple clipper, and locked grey brigantine with padlock. Caption "Next ship at 100 seals". At bottom large yellow "Set as flagship" and smaller teal "Customize" buttons.
```

### island

```text
Title "Home Island". Show the hilarious FIRST arrival at Map 100. Expansive luminous aquamarine shallow lagoon seen from a high three-quarter angle, coral reef, distant green cliffs and waterfalls. Red sloop anchored at upper left offshore. ONE absurdly tiny golden sandbar with one bent palm, one broken wooden folding chair and a short jetty. In foreground on that island the two large expressive characters, Skelly with quizzical eyebrows looking down at Clack, who is fiercely unrolling a ludicrously long bill which curls across the sand into the ocean. NO buildings yet. A cream parchment card at bottom titled "Island deed" with two clean lines "100 seals earned" and "Property tax: 1 coconut" with a coconut illustration. Large yellow "Name your island" button.
```

### ledger

```text
Title "Guild Ledger". Private family scoreboard on a sunlit dock. Make the large, legible parchment book the hero. Clack in his green visor with stamp presides above it. Behind him turquoise sea, harbor. Header "Family crew" and smaller "Lifetime coins". Three spacious horizontal ranked rows with gold silver bronze medals, different pirate animal portraits, player names left and BIG exact gold coin totals right. First "Redbeard" and "7,940", second "Biscuit" and "7,640", third "Skelly" and "5,900" with Skelly portrait. Highlight Skelly's row teal. Below a distinct cream personal stat panel with "My record", "67 maps" and "176 stars" with icons. Footer "Spending never lowers your score" and large yellow "Share my record" button. No other stats, no wallet, no navigation tabs.
```
