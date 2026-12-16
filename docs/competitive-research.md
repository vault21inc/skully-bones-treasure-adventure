# Skully Bones competitive research · December 2026

## What the comparison tells us

A clean solving surface is common across the examples. Store screenshots and rating counts cannot tell us whether minimalism caused adoption, whether players keep coming back or whether they would pay for our game. Search results mix several variants. Compare our one-token rules with other one-token games when judging difficulty.

| Source | Observed offer | Implication for Skully Bones |
| --- | --- | --- |
| [Star Battle Puzzles by Egghead Games](https://apps.apple.com/us/app/star-battle-puzzles/id6739070759) | Ad-free, explanatory hints, verified puzzles, one to three tokens per line and region, up to 14×14. The listing credits Puzzle Baron as its puzzle supplier. | Logic-only puzzles and useful hints are expected. The app and Puzzle Baron share content, so their catalogs provide related evidence. |
| [Puzzle Baron](https://starbattle.puzzlebaron.com/) | Advertises over 30,000 puzzles, guest access, monthly competitions and solve records. | Ten maps can test a first session. They cannot establish long-term depth. Competing on quantity alone looks unpromising. |
| [KrazyDad](https://krazydad.com/play/starbattle/) | Direct access to a grid, puzzle search by volume and book, coloring, automatic clearing, undo, redo and dark mode. | Experienced players can get straight to solving and choose how much visual help to use. |
| [Meowdoku: Cozy Cats](https://apps.apple.com/us/app/meowdoku-cozy-cats/id6827225505) | A separate themed example with one token per group, deduction help, daily puzzles, achievements and outfits. | A theme can coexist with simple controls. Characters and collectibles alone are easy to match. |

These are publisher descriptions and visible controls. The similarly named apps in the supplied search screenshot should be treated separately. No download, revenue or retention estimates were available from these examples.

## What we learned from this prototype

- A tester barely noticed the replacement Master board. Larger boards were requested, then the 12×12 proved cramped on a phone. The custom board zoom felt awkward and was removed. Test tap accuracy separately from reasoning difficulty. Keep native page zoom.
- Players needed a way to locate named islands and understand why an elimination hint did not reveal the token. Advanced Bootcamp also needed clearer skip instructions. Check whether a player can apply the same deduction on a fresh board without Clack.
- Constant motion competed for attention and raised rendering costs. Keep the voyage recognizable around a quieter board. Save big reactions for meaningful events.

## A reason to choose this game

Our strongest hypothesis is that players will return to become better solvers while building a pirate career. Test whether Bootcamp, Clack’s explanations and the Guild tools help beginners progress toward unaided solves. Experienced players should be able to get straight to a demanding puzzle. Keep visual tools limited to information the player can already see.

A possible reward experiment is a worthless-looking chest item that repairs part of Skelly’s ship. Compare interest in the next chest with the current joke alone. Daily maps, ship upgrades and technique mastery are ideas to validate. They do not require a store or an account for an early test.

## How to decide

Use the [Phase 1K protocol](implementation-plan.md#phase-1k--validate-the-game). If players pick Focus for hard boards and Adventure for easier ones, keep the switch. If both groups mis-tap, revisit input and density. If they solve comfortably and stop, investigate progression and puzzle variety before producing hundreds of maps. Record findings by device and experience level, including evidence against our assumptions.
