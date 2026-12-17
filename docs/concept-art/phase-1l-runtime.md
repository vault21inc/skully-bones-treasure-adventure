# Phase 1L • Skelly and the harbor

[Official character guide](phase-1l-skelly.md) · [Implementation plan](../implementation-plan.md#phase-1l--treasure-and-progression)

![Opening patch, completed Museum set, paper ship finale and Captain’s sloop](phase-1l-fleet.webp)

Browser captures at 390 × 844. The first panel uses one campaign clear. The others use completed progress to show a set reward, the [final illustration](../../public/find25.webp) and the sock’s porthole. Tap the sock in My Ship to magnify the same drawing used at the dock.

[Earlier three-clear prototype](phase-1l-playtest.webp) · [Screen designs](phase-1l-prompts.md) · [Ship milestones and item catalogue](ship-progression/README.md)

## Production files

The built-in image generation tool produced the art from the character references and prompts below. ImageMagick prepared transparent frames, packed the sheets and compressed the browser files. The game loads the WebP files in [public](../../public/) directly. Preserve the ordering when replacing artwork.

| File | Contents |
| --- | --- |
| [Crew drawings](../../public/skelly/) | Individual 887 × 887 transparent frames. The e prefix marks early uniforms and f marks the full cape. Numbers follow the original sheets in reading order, starting at zero. The early uniform skips the unused frame 04. |
| [Title](../../public/skelly-title.webp) and [Lookout](../../public/skelly-lookout.webp) | Individual celebration, [chart](../../public/skelly-chart.webp) and spyglass poses. The [dockside Clack](../../public/mapcast.webp) is cropped from the earlier cast. |
| [Guild portraits](../../public/skelly/) | r0 through r4 are 588 × 869 cutouts from Apprentice through Captain. |
| [Welcome](../../public/welcome.webp) and [Graduation](../../public/graduation.webp) | Bootcamp illustrations with the apprentice costume correction. Keep the buttons in the browser. |
| [Sock](../../public/find1.webp), [Plunger](../../public/find2.webp) and [Portrait](../../public/find3.webp) | Campaign chest illustrations. Only one sock appears in the corrected scene. |
| [Finds and set rewards](../../public/finds/) | 1–25 in campaign order. The first three use the original [relic sheet](../../public/relics.webp). Icons set0–set4 follow the order of the five Museum pages. |
| [Ships](../../public/ships/) | Eight milestones and three intermediate drawings, each 1320 × 880. The 4 × 2 fleet sheet contains just the eight milestones. Use [ship coordinates](../../src/ship.ts) to place details, markers and cosmetics. The [original four-ship sheet](../../public/vessels.webp) is retained as an art reference. |
| [Captain and Accountant](../../public/find25.webp) | Clack has folded his transfer form into a paper ship. Map 25 and the optional ship naming form use this scene. |
| [Portrait dock](../../public/dock.webp) and [Landscape dock](../../public/dock-wide.webp) | Empty harbor backgrounds. No buttons, characters or boats painted into the water. |

## Coin toss check

![Both coin toss frames from the build, each with two visible pupils](phase-1l-coin-gaze.webp)

Only the missing pupil from the generated correction was packed into each original frame. Check the final WebP at game size so the gaze reads in both outfits.

## Generation prompts

### chart

Game sprite atlas on fully transparent alpha. Follow the reference EXACTLY for identity, style and colors. Tiny 7-year-old skeleton pirate Skelly, 2.4 heads tall, oversized round skull, ivory cheekbones, black nose hole, big white eyes, red kerchief with big white dots, gold hoop, short blue pirate jacket with gold trim, teal lined cape, huge purple boots. In every single drawing, even frowns, show BOTH a full row of exposed outlined ivory upper teeth with one gold incisor among them AND the distinct curved bony lower jaw under them. No human lips. Bold crisp polished 2D ink, bright Caribbean mobile game quality. No background, lettering, labels, ground, shadow or borders. Leave generous transparent gutters around every pose, no clipping. Landscape 2:1 sprite sheet with EXACTLY TEN full length figures in a precise rectangular grid FIVE equal columns and TWO rows. Center each in its own square, feet on common baseline, same-sized figures, each entirely separate with generous clear padding. Two hand-animated sequences of the same kid, each reads from left to right. Face right three-quarter view. Keep boots, clothing and head position consistent within each sequence, vary eye direction, hand gestures and expression to tell the story. Top row, 5 different moments studying a folded parchment map. 1 look down at map. 2 raise map closer. 3 point a finger at it. 4 look up, Aha! 5 turn chart upside down puzzled. Bottom row, five moments with a tiny gold coin. 1 reaching for it 2 crouched looking at it 3 tossing it 4 biting it 5 holding up and inspecting it.

### boot

Game sprite atlas on fully transparent alpha. Follow the reference EXACTLY for identity, style and colors. Tiny 7-year-old skeleton pirate Skelly, 2.4 heads tall, oversized round skull, ivory cheekbones, black nose hole, big white eyes, red kerchief with big white dots, gold hoop, short blue pirate jacket with gold trim, teal lined cape, huge purple boots. In every single drawing, even frowns, show BOTH a full row of exposed outlined ivory upper teeth with one gold incisor among them AND the distinct curved bony lower jaw under them. No human lips. Bold crisp polished 2D ink, bright Caribbean mobile game quality. No background, lettering, labels, ground, shadow or borders. Leave generous transparent gutters around every pose, no clipping. Landscape 2:1 sprite sheet with EXACTLY TEN full length figures in a precise rectangular grid FIVE equal columns and TWO rows. Center each in its own square, feet on common baseline, same-sized figures, each entirely separate with generous clear padding. Two hand-animated sequences of the same kid, each reads from left to right. Face right three-quarter view. Keep boots, clothing and head position consistent within each sequence, vary eye direction, hand gestures and expression to tell the story. Top row five moments inspecting a muddy old spare boot. 1 hold it forward, curious. 2 peer into boot. 3 recoil from smell with worried grimace. 4 turn it upside down and water drips out. 5 squint at it suspiciously. Bottom row: five moments using her brass telescope. 1 holding at waist 2 raising it up 3 looking through it with one eye shut 4 lifting telescope upwards 5 lowering telescope, intrigued.

### bill

Game sprite atlas on fully transparent alpha. Follow the reference EXACTLY for identity, style and colors. Tiny 7-year-old skeleton pirate Skelly, 2.4 heads tall, oversized round skull, ivory cheekbones, black nose hole, big white eyes, red kerchief with big white dots, gold hoop, short blue pirate jacket with gold trim, teal lined cape, huge purple boots. In every single drawing, even frowns, show BOTH a full row of exposed outlined ivory upper teeth with one gold incisor among them AND the distinct curved bony lower jaw under them. No human lips. Bold crisp polished 2D ink, bright Caribbean mobile game quality. No background, lettering, labels, ground, shadow or borders. Leave generous transparent gutters around every pose, no clipping. Landscape 2:1 sprite sheet with EXACTLY TEN full length figures in a precise rectangular grid FIVE equal columns and TWO rows. Center each in its own square, feet on common baseline, same-sized figures, each entirely separate with generous clear padding. Two hand-animated sequences of the same kid, each reads from left to right. Face right three-quarter view. Keep boots, clothing and head position consistent within each sequence, vary eye direction, hand gestures and expression to tell the story. Top row 5 different moments with a long curling paper invoice. 1 studying short bill 2 unrolling long bill 3 startled by bill 4 overwhelmed with bill pooling around boots 5 sitting tangled in the paper. Bottom row 5 moments celebrating. 1 confident flex 2 polishing gold tooth with cloth 3 eyes shut, proud chin up 4 delighted arms up 5 low theatrical bow, head tipped forward.

### ranks

Game sprite atlas on fully transparent alpha. Follow the reference EXACTLY for identity, style and colors. Tiny 7-year-old skeleton pirate Skelly, 2.4 heads tall, oversized round skull, ivory cheekbones, black nose hole, big white eyes, red kerchief with big white dots, gold hoop, short blue pirate jacket with gold trim, teal lined cape, huge purple boots. In every single drawing, even frowns, show BOTH a full row of exposed outlined ivory upper teeth with one gold incisor among them AND the distinct curved bony lower jaw under them. No human lips. Bold crisp polished 2D ink, bright Caribbean mobile game quality. No background, lettering, labels, ground, shadow or borders. Leave generous transparent gutters around every pose, no clipping. A single wide landscape row FIVE different full-length outfits, side by side, equal spacing. The same girl in every outfit, hands confidently on belt, proud, turning slightly right. 1 Apprentice wears ONLY ragged navy jacket and scuffed boots, no cape or pin. 2 Beachcomber ragged jacket with big shiny brass lapel badge. 3 Treasure Scout short teal shoulder cape with gold cuffs. 4 First Mate, long cape high collar like reference. 5 Captain wears huge plumed black tricorn over bandana, ornate gold epaulettes. Equal sized skeletons unseen separators, all five in one row.

### vessels

Use the painted wooden boat in the ship reference and its little boat thumbnails as style and design guide. Create a TRANSPARENT game sprite atlas of exactly FOUR standalone boats in a 2 column by 2 row grid. Wide landscape canvas 3:2. Evenly spaced equal panels with generous transparent space between. Each silhouette clear, all entirely visible including mast and hull. Saturated polished cartoon mobile pirate game, crisp fat ink contours. Show starboard side facing right, level perspective. No UI, no letters, no people, no water or backgrounds, no socks or decorations. Top left a shattered wreck of a small wooden boat, broken mast, dark hole in side. Top right a tiny improvised raft of tied logs with a tiny tattered sail, wooden crate on it. Bottom left the sturdy teal trimmed fishing boat with patched anchor sail as in reference. Bottom right magnificent blue black and gold pirate sloop with ornate cabin windows, two tall masts, black skull sails and pennants.

### dock

Use the supplied dockside menu as an art reference. Produce ONLY the clean background plate for the same vertical game screen, a beautiful tropical harbor, no UI. Remove absolutely all buttons, logo, text, characters, boat, ships, icons, chests and foreground props. Keep the golden wooden planks extending the entire bottom 49% to bottom edge of image. Waterline and edge of wooden dock set at 51% from top of image. Clear turquoise water with horizon at 26% from top, distant lush islands, tiny dockside houses far left, waterfall, blue sky and palm leaves framing corners. Full bleed polished saturated 2D painted cartoon Caribbean game environment. Tall portrait 9:17.

### fixchart

Transparent cutout. Remove the entire pale paper background and any halos, glow or shadows from this game sprite sheet. Must be real clear alpha transparency, including gaps around every character, no background material. Preserve the exact ten separate illustrations of Skelly the little pirate skeleton in two rows of FIVE each as in the input, same consistent feet on baseline and same clothing, visible full rows of upper teeth and lower jaws. Keep all poses and objects and spacing intact. Second pose, top row: lower the map a fraction to keep teeth visible. No text. Same 2:1 landscape.

### early

Transparent sprite atlas, edit the first input image. Only a costume change for ten drawings. Preserve all ten exact poses and props and expressions, eyes and body positions, two rows of five full figures and identical framing and transparent gutters, no background or ground. The top row is five poses of the APPRENTICE, with the very simple ragged navy blue jacket, frayed sleeves and scuffed boots of the first character in the second reference. No cape, no shoulder pieces, no jewelry except her hoop and gold tooth. Bottom row dress her like the SECOND character from the second reference, the same ragged costume plus the shiny gold brass lapel badge earned by the Beachcomber. Keep all the visible teeth and separate curved lower jaw, red spotted scarf, hoop, short legs and big boots of Skelly, our little skeleton kid. Clean transparent alpha everywhere between cutouts, no captions. Horizontal 2:1.

### pupil

Make an extremely precise tiny eye correction to this existing isolated game sprite. The large white eyeball on the viewer's LEFT is missing its pupil. Put a CLEAR, ROUND black pupil with one pinpoint white highlight INSIDE THAT EMPTY WHITE EYE, in its upper-right quadrant with plenty of white space around it. Both pupils should look up and right at the tossed gold coin. The second pupil must be visible just like the existing one in the other eye. Exactly two pupils, one in each eye. Preserve the existing drawing and colors, facial features, expression, teeth, separate little chin, tiny mismatched eyeballs, shabby jacket, pose, boots, coin, motion lines, proportions, full body, scale, square framing, margins and transparent background. No additional edits. Output one transparent full-body square sprite.

### find1

Edit image 1, the existing mobile game illustration. Keep the exact composition and aspect ratio, Clack the red crab, the scenery, and every word of the original text perfectly spelled. Redraw only Skelly using the small skeleton girl in image 2 as the OFFICIAL replacement model. Use the exact squat proportions of this very short kid, just 2.4 heads tall, big purple boots, tiny legs, short arms, big round ivory skull, black nose hole, hoop earring, red dotted scarf and royal blue jacket. Make her noticeably shorter, around 1.25 times the crab height. Preserve BOTH the continuous exposed row of outlined upper teeth with ONE gold incisor AND small bony curved lower jaw underneath. These must be present and legible, even when frowning. No human lips. Match polished painted colors, cheerful cartoon ink. Wide 16:9. Keep her holding the green striped sock at arm’s length, little disgusted grimace and suspicious side eye like the right pose. Keep WORTHLESS on the paper.

### find2

Edit image 1, the existing mobile game illustration. Keep the exact composition and aspect ratio, Clack the red crab, the scenery, and every word of the original text perfectly spelled. Redraw only Skelly using the small skeleton girl in image 2 as the OFFICIAL replacement model. Use the exact squat proportions of this very short kid, just 2.4 heads tall, big purple boots, tiny legs, short arms, big round ivory skull, black nose hole, hoop earring, red dotted scarf and royal blue jacket. Make her noticeably shorter, around 1.25 times the crab height. Preserve BOTH the continuous exposed row of outlined upper teeth with ONE gold incisor AND small bony curved lower jaw underneath. These must be present and legible, even when frowning. No human lips. Match polished painted colors, cheerful cartoon ink. Wide 16:9. She proudly hoists the golden toilet plunger like a trophy, chin up eyes shut. Keep NOT DEDUCTIBLE.

### find3

Edit image 1, the existing mobile game illustration. Keep the exact composition and aspect ratio, Clack the red crab, the scenery, and every word of the original text perfectly spelled. Redraw only Skelly using the small skeleton girl in image 2 as the OFFICIAL replacement model. Use the exact squat proportions of this very short kid, just 2.4 heads tall, big purple boots, tiny legs, short arms, big round ivory skull, black nose hole, hoop earring, red dotted scarf and royal blue jacket. Make her noticeably shorter, around 1.25 times the crab height. Preserve BOTH the continuous exposed row of outlined upper teeth with ONE gold incisor AND small bony curved lower jaw underneath. These must be present and legible, even when frowning. No human lips. Match polished painted colors, cheerful cartoon ink. Wide 16:9. She winks shyly and holds her portrait up. Her gold framed portrait should also have her new little face with both jaw and teeth. Keep PERSONAL EXPENSE.

### graduation

Edit image 1, the existing mobile game illustration. Keep the exact composition and aspect ratio, Clack the red crab, the scenery, and every word of the original text perfectly spelled. Redraw only Skelly using the small skeleton girl in image 2 as the OFFICIAL replacement model. Use the exact squat proportions of this very short kid, just 2.4 heads tall, big purple boots, tiny legs, short arms, big round ivory skull, black nose hole, hoop earring, red dotted scarf and royal blue jacket. Make her noticeably shorter, around 1.25 times the crab height. Preserve BOTH the continuous exposed row of outlined upper teeth with ONE gold incisor AND small bony curved lower jaw underneath. These must be present and legible, even when frowning. No human lips. Match polished painted colors, cheerful cartoon ink. Wide 16:9. Preserve her graduation cap. Proud shut eyes and toothy grin. Keep feet above bottom 17 percent, remove yellow button, continue the sand there. Retain all certificate text and QUALIFIED TO DIG.

### welcome

Edit image 1, the existing mobile game illustration. Keep the exact composition and aspect ratio, Clack the red crab, the scenery, and every word of the original text perfectly spelled. Redraw only Skelly using the small skeleton girl in image 2 as the OFFICIAL replacement model. Use the exact squat proportions of this very short kid, just 2.4 heads tall, big purple boots, tiny legs, short arms, big round ivory skull, black nose hole, hoop earring, red dotted scarf and royal blue jacket. Make her noticeably shorter, around 1.25 times the crab height. Preserve BOTH the continuous exposed row of outlined upper teeth with ONE gold incisor AND small bony curved lower jaw underneath. These must be present and legible, even when frowning. No human lips. Match polished painted colors, cheerful cartoon ink. Portrait 2:3. Keep her lifting the shovel, fierce determination. Keep all art above bottom 22 percent. Preserve title and ribbon. Remove bottom buttons, leave plain sand there.

### training

Single costume correction. Edit the first illustration only. Change the little girl skeleton pirate into her exact pre-promotion Apprentice outfit from TOP LEFT of reference two. Same red scarf and gold hoop but her simple ragged navy blue jacket has torn cuffs WITHOUT gold trim or cape, no lapel pin, and boots are scuffed. Preserve character identity absolutely, all proportions and specific expression, the full row of exposed teeth, gold incisor and distinct chin of lower jaw, hands and pose, all items and props. Keep Clack, all lettering and framing, composition, colors, titles exactly in place. Erase any painted call-to-action button along the very bottom and fill with sand, this is a background. Same resolution and aspect ratio as image one.

### sock

Make one precise removal from this illustration. Remove the entire second levitating sock above the glowing chest at center and its stink lines and flies. Fill that space with clear blue sea and the sparkling golden sunburst from the open empty chest. The ONE tiny dripping sock held by the girl on the left must remain unchanged, it is the only sock in this scene. No other changes. Preserve the characters, their exact poses including her visible tooth row and curved ivory lower jaw, all eight checkmarks, tropical setting, framing, Clack’s WORTHLESS sign, and existing widescreen 16:9 layout.

### items

Create a transparent horizontal inventory sprite sheet of exactly THREE isolated objects from the three provided game reference images. Same bright saturated hand-inked polished chunky treasure game style with crisp dark brown contours. Single evenly spaced row in 3:1 landscape, all centered in equal thirds with generous transparent gutters. 1. Left, the worn green and ivory striped sock with a couple of dripping drops. 2. Center, shiny all-gold toilet plunger tilted slightly, sparkling highlights. 3. Right, oval gold ornate frame with tiny red ribbon showing the smiling skeleton girl pirate Skelly with hoop earring, red kerchief with white dots and a row of exposed ivory upper teeth with ONE gold tooth plus visible curved ivory lower jaw below, like the framed face in reference 3. No character outside of the portrait. No hands, no backgrounds, no scenery, no text or labels, no interface elements. Only three separate objects. Draw for a small mobile phone button size.

### wide

Create the 16:9 WIDESCREEN landscape companion to this supplied vertical harbor background. Game art, edge-to-edge, no interfaces or text. Picture a wide clean sunny lagoon with glints across cobalt and turquoise sea, distant island volcano peaks and tropical waterfalls, tiny port to the far left, lush green palm leaves framing only the top corners. Horizon at 21 percent from top. Wooden dock covers the entire bottom 48 percent of the frame, clean broad golden brown horizontal planks in perspective. Keep the entire central 80 percent of dock perfectly clear. Dock posts and rope only far left and far right edges. No ships, no characters, no boats, no typography, no props. Crisp saturated polished tropical illustrated 2D pirate game art. Preserve original camera angle but extend field of view horizontally.

## High-resolution Skelly

![Map 01 resting pose and three gestures captured in the browser at 2× pixel density](phase-1l-skelly-motion.webp)

The opening chart (early 00), dock lookout (full 17) and title celebration (full 28) use dedicated 1254 × 1254 transparent WebPs. All screen sizes use the same sharp assets. The Adventure clock preloads only the current map’s gestures. Check both reading poses against their SVG eyelids after art changes. The built-in image generation tool used the original pose from each sheet and the following prompt with its pose detail.

Faithful high resolution restoration of this exact square game character cutout. Redraw clean and razor sharp like the original master illustration before it was downsampled. Use the entire square transparent canvas, preserve EXACT framing, size, action, placement, eye positions, silhouette, colors and proportions including the big boots, childlike skeleton, exposed upper row of individually separated ivory teeth with one gold incisor and small ivory jaw below, dotted scarf and hoop. Strong smooth dark ink outlines, bright shaded dimensional enamel colors, preserve details. Transparent background with clean edges and no halo, no floor shadow, no text. One isolated full body sprite.

- Celebrating with both fists raised and three golden action rays. Both pupils looking to her right.
- Wearing her tattered dark navy jacket, reading her exact parchment map. BOTH eyes open, with two dark pupils looking down at the map.
- Winking and looking through her spyglass.

### Gesture and uniform restoration

Use the matching frames of the legacy sheets as references. Split the result at the midpoint, keeping the transparent padding so boots stay aligned.

Restore the two attached game sprites in high definition as ONE TRANSPARENT wide 2:1 atlas, TWO full body figures side by side, LEFT half is EXACTLY reference image one, RIGHT half EXACTLY reference two. Preserve pose, costume, expression, gestures, props, head tilt, proportions and gaze individually from each. Clean razor sharp smooth dark ink outlines and polished enamel cartoon colors. This is a very short child skeleton girl pirate. Always keep her exposed row of separated ivory teeth with one gold incisor and a bony lower jaw. EVERY open white eyeball must have a dark pupil, one in each eye. Frames centered at 25% and 75% canvas width. Match scale. Leave a generous fully transparent gutter at center. Full height from top of scarf to bottom of boots, no cropping or contact. No scenery, floor, shadow, text or additional elements.

## Ship and collection art

The built-in image generator used the agreed [ship sequence](ship-progression/sock-repair/README.md). The browser keeps art separate from inventory, captions and controls. Coordinates use a 300 × 200 view of the full 3:2 image, including transparent margins. A width on a repair site requests a separate illustrated layer. Sites without a width identify a detail in the painting or an item kept aboard. The rolling item strip can select finds that share a location. When replacing a ship, check the positions on both screens.

### Milestone ship cutouts

Use [00](ship-progression/00.webp) for the wreck and the matching revised [sock repair](ship-progression/sock-repair/) painting for every other milestone. The common extraction prompt was followed by a single stage instruction in each edit.

```text
Remove background from the supplied game illustration. Extract ONE transparent full ship cutout for the game. Trace the exact same ship at the exact same scale, preserve silhouette, colors, shape, equipment, masts, feathers, rigging, deck, high-definition ink and glossy paint, little details, centered in a landscape image. Everything from mast top all the way down to the waterline. Stop at a clean essentially flat base where hull or props meet water. Erase ALL water, splashes, sea, sky, clouds, scenery, reflection, and ground shadow. Genuine transparent alpha background through all gaps. No pedestal or outline halo. Do not zoom, crop off any elements or change the design.
```

- **00** · An empty jagged leak near base of wreck.
- **01** · Keep just a little scrunched green cream striped knitted fabric jammed into the damaged planks flat, no loose ends.
- **03** · Preserve the little plunger on left, tiny portrait and flat green-striped repair held by twine on right. NO mast or sail.
- **05** · Preserve the spoon, measuring stick mast, green striped rectangular patch. Empty mast as drawn, absolutely NO sail.
- **10** · Keep flat striped fabric patch in square metal frame near bow.
- **15** · Keep flat round green striped patch in bronze ring on right and pickle barrel on deck.
- **20** · Keep the green striped patch under glass on right, paperclip grapple, iron weight and pickle barrel.
- **25** · Preserve the hat, book cabin with origami ship, tooth, paperclip and weight, gold plunger, grinning green sock puppet BEHIND glass of the special porthole at lower right, biscuit wheel, barrel crow’s nest.

### Changes between milestones

The edit reference for each change is the previous milestone cutout.

```text
This supplied transparent 3:2 game cutout is the edit target. Give me exactly this ship with just one temporary upgrade. Keep the frame, orientation, ALL other details, colors and hull proportions, inky linework, transparent background. No water or shadow. Include entire vessel.
```

#### 05 to 06

```text
Hoist a single comic sail, in the form of a HUGE pair of bright red baggy boxer shorts with very large white polka dots. The waistband hangs from the wooden yardarm, loose short legs billow in a light breeze. This new silly underwear sail fills the empty space beneath the horizontal ruler spar; the giant ruler mast, plunger, spoon, green and ivory striped rectangular patch, desk and pose of the raft remain fixed.
```

#### 10 to 11

```text
Paint a single cheerful bold black ink skull and crossed bones centered ON THE CREAM SAIL. Keep the sail cream, the red polka dot patch, rectangular green striped patch on right, all other details including the lantern unchanged.
```

#### 20 to 21

```text
Move the wooden pickle barrel from the deck up high to the mast tip to become a crow’s nest. Exactly ONE BARREL of pickles, now in the sky! Add a single thick rope with knots from the barrel down the right edge of the sail allowing Skelly to climb it. Keep the skull on sail visible, iron weight on left, dangling plunger, paperclip grapple, glass covered green repair disk on right, kettle, pink feather and googly-eyed barnacles.
```


### Museum icons

Use the [original finds](../../public/relics.webp) as the color and linework reference. Read each sheet left to right, then top to bottom. Sheet one covers Maps 04–12, sheet two covers 13–21 and sheet three covers 22–25 plus the five rewards.

```text
Produce a SQUARE 1:1 transparent game asset sprite sheet with EXACTLY NINE different isolated items arranged in a clean precise regular 3 columns x 3 rows matrix. Reference image is for illustration art STYLE ONLY. Use the same bold brown cartoon ink, brilliant colors, shiny paint and vivid dimensional enamel highlights as reference. No duplicate objects. Each isolated icon centered within its own invisible 1/3 by 1/3 square tile each at 16.66, 50, 83.33 percent in both directions. Leave generous transparent gutters between all items on both axes and margin around outer edges, each icon fits fully within 25 percent of canvas width and height. No background at all. No floor, frames, grid lines, boxes, captions, letters or numbers. No drop shadows, no sparkles outside items. Draw only these 9 items in the exact stated order left to right.
```

#### Sheet 1

```text
Row 1: (1) oversized polished honey wooden cooking spoon diagonal, (2) long yellow wooden measuring ruler with black tick marks, diagonal, (3) a billowing pair of bright red boxer shorts with big white polka dots, front view with broad waistband like a sail. Row 2: (4) oversized teal toothbrush with ivory bristles, diagonal, (5) an ornate golden hand mirror with a crack in blue reflective glass, (6) a dented tin saucepan with handle seen at an angle. Row 3: (7) a bright brass nautical lantern with yellow fireflies inside, (8) an open round midnight blue ink bottle with a white skull emblem, (9) an ivory bar of bubbly soap covered with cute little barnacles.
```

#### Sheet 2

```text
Row 1: (1) a long hot pink feather boa blowing horizontally in wind, (2) a short brown timber barrel filled with green pickles, (3) a wobbly golden compass with blue face and red needle on one little leg. Row 2: (4) very heavy dull iron cylindrical paperweight on a short length of chain, (5) a well worn porous yellow sea sponge, (6) seashell shaped ivory hair comb with large pearls along top. Row 3: (7) silver steaming whistling kettle with a wooden handle, (8) a large SILVER PAPERCLIP with one end bent into a grappling hook, (9) a knotted climbing rope looped up, one knotted end trailing down.
```

#### Sheet 3

```text
Row 1: (1) ornate silver rectangular belt buckle with large empty center, (2) large round golden biscuit steering wheel with handles and a bite missing, (3) cream transfer form paper with a red wax seal, a folded corner and squiggle signature. Row 2: (4) a single folded white origami paper boat, (5) one turquoise triangular pennant decorated with white glistening soap bubbles waving left from short gold pole on right, (6) ornate gilded oval wall mirror with rich blue glass and rays of sunlight. Row 3: (7) a cherry red wooden arched galley door with a little brass porthole, (8) one bright golden rectangular naval flag with red certification seal checkmark in center flying left from short pole on right, (9) an ornate longish navy blue and gold nameplate plaque with a golden crescent moon and stars on the left, wide blank center.
```


### Map 25 and ship naming

References are [Captain Skelly](../../public/skelly/r4.webp), [Clack](../../public/mapcast.webp) and the [third chest](../../public/find3.webp). The illustration is independent of the Museum icon and the on-ship inspection marker.

```text
Create a single NEW landscape 16:9 full-bleed story illustration for the last illustrated reward of this same colorful mobile game. First reference is Captain Skelly in her exact final costume. Second is Clack the red crab accountant. Third is the illustration style, crisp bold ink outlines, shiny hand-painted cel shading, saturated rich Caribbean colors and the relationship of the characters. A quiet, funny and affectionate final moment in their new pirate ship's cozy polished wood cabin with blue sea waves and a tropical island visible through a wide curved brass-trimmed stern window, golden sunlight. Close medium shot, waist up. At left, the tiny young skeleton pirate captain Skelly with the EXACT black and gold tricorn, red feathers, red spotted kerchief, blue cape, hoop, gold epaulettes in reference one, both big eyes OPEN with visible black pupils looking at the boat, skull cheekbones and nose hole, entire row of exposed teeth and one gold tooth over a distinct curved lower jaw. She rests her chin in her two hands at a wooden desk, grinning tenderly. At right Clack the crab in green accountant visor and dark green vest has just made his choice to stay. He proudly presents his finished little paper boat between his two red pincers on the desk. His usually grumpy expression softens into a tiny lopsided smile. Two stalk eyes, both pupils looking down and to his left at his boat. In the CENTRAL FOREGROUND is our hero object, one UNMISTAKABLE crisp white folded origami paper boat with pale blue ledger lines, large simple triangular paper hat sail, luminous against dark warm wood, directly between the two friends. A closed green leather ledger on the right under one elbow. Bold silhouettes. The paper boat, Skelly's face and Clack's face are all easy to read at thumbnail size, entirely within the central 80 percent. Keep top right corner free from faces for a game overlay. No labels, NO words or letters, no UI, no border, no stamps, no chest, no other characters, no loose papers, no extra boats.
```

## Trading Post

![Clack displaying a duck, a preview on the fishing boat, the purchase order and the equipped duck](phase-1l-market.webp)

These 390 × 844 browser captures use ten clears worth 840 coins. The preview adds the duck to the bow. Clack quotes 350, leaving 490 after confirmation. The shop remembers ownership when the player switches back to the original bow.

![Custom flags, finishes, sails and figureheads on the wreck, raft, cutter and sloop](phase-1l-fittings.webp)

These examples show the ship after Maps 01, 06, 15 and 25. A player can fly a flag on the wreck, paint the raft and keep those purchases through every later rebuild. The sock stays visible even in the Midnight Blue hull.

The built-in image generation tool used the [shop concept](phase-1l-trading-post.png) as the visual reference for the [counter](../../public/trade/counter.webp) and [transparent merchandise sheet](../../public/trade/goods.webp). The counter loads when the player visits the shop. The game draws each item on the cushion and uses live buttons, labels and balances.

| Sheet row | Left | Middle | Right | Each |
| --- | --- | --- | --- | --- |
| Flags | Scarlet Cutlasses | Admiral’s Anchor | Jolly Green Roger | 60 |
| Hull finishes | Lagoon Lacquer | Royal Amethyst | Midnight Blue | 140 |
| Sails | Sunshine Gold | Flying Flamingo | Emerald Breeze | 250 |
| Figureheads | Blue Seahorse | Golden Rubber Duck | Violet Octopus | 350 |

[Ship fittings](../../src/livery.ts) use the same 300 × 200 coordinates as the inspection points. Flags and figureheads use the sheet. Hull and sail colors follow the planks and canvas of each drawing using SVG clipping paths and color filters. The original repair art and Museum rewards stay in place. Before Map 06, the shop uses a clearly labeled sample raft to demonstrate sails.

<details>
<summary>Production prompts</summary>

### Counter

```text
Turn this mobile game's Trading Post concept into the BACKGROUND ART for the live interactive shop. Redraw just the wide illustration of the counter, as a dramatic wide 2:1 landscape banner. The whole image is art. Remove all UI, lettering, tabs, numbers, frame, gold duck, menu, icons, text, and signs. The absolutely EMPTY red velvet cushion with gold fringe must be on the right side of the counter, center at 71% of image width and 83% of image height. Empty space above it is very important for the merchandise that the game will draw there later. Leave an unobstructed area of bright clear simple light cyan ocean and sky above the cushion, a few wispy clouds. Do not put any foreground object above the cushion. On the LEFT big and up close, Clack our grumpy glossy bright scarlet crab with stalk eyes, white collar and dark emerald waistcoat, yellow brass buttons, green accountant's visor gives a withering skeptical squint toward the cushion on the right. Both pupils looking right. Green mechanical adding machine on far left with curly cream paper. Wooden booth posts at the extreme edges, tiny bottles, spools, golden lamp, coral and cream striped scalloped awning across top edge. Colorful little distant palm island in the turquoise harbor in middle background. Warm polished wood countertop across bottom. Gorgeous polished cartoon pirate game illustration, brilliant tropical daylight, saturated jewel tones, glossy cel highlights, razor sharp dark ink outlines. Same exact character design and style. Fill to all edges with scene. NO MERCHANDISE ON THE PILLOW.
```

### Merchandise

```text
Draw ONE transparent sprite atlas for the supplied pirate game. The reference is the game's look, its gold duck, blue seahorse, violet octopus. This is a new PORTRAIT 3:4 atlas consisting of EXACTLY 12 individually isolated square painted item sprites, in a precise REGULAR GRID of THREE columns x FOUR rows. Four equally tall rows. Place the center of each sprite precisely at horizontal 16.67%, 50%, 83.33% and vertical 12.5%, 37.5%, 62.5%, 87.5% of the total canvas height. Invisible square cells. Every object fits entirely within the inner 80% of its cell. Generous clear transparent space separates each item. No backgrounds, no shading on the ground, no labels, no numbers, no borders, no squares, no gridlines, no text or letters, no UI. Each item is an especially crisp big bright richly saturated polished hand-painted cartoon game icon with rounded dark ink outline and shiny dimensional highlights like the supplied reference.
Row one: three different FLUTTERING PIRATE FLAGS. Each flag blows LEFT, on short upright golden flagpole ON THE RIGHT with gold ball finial. (1) crimson red flag with big white crossed cutlasses. (2) deep ocean blue flag with gold anchor. (3) emerald green swallowtail flag with smiling ivory pirate skull.
Row two: three different hull paint samples. Each one is a short swatch of three slightly curved lacquered nautical wood planks joined together in horizontal rows with big shiny gold bolts on both ends and decorative gold trim on top. (1) Bright sea turquoise planks. (2) rich amethyst purple planks. (3) midnight navy blue planks.
Row three: three glossy billowing square cloth ship sails each hanging from a single simple golden horizontal spar across the top edge. Show only sails, no masts, NO BOATS. Each sail has sewn hems and dimensional folds. NO logos, no stripes. (1) golden yellow sail. (2) hot pink magenta sail. (3) emerald turquoise green sail.
Row four: the three exquisite carved figureheads exactly as in the tiles in the supplied reference, each on a gold scroll mounting, isolated. Faces all LOOKING RIGHT in profile. (1) blue carved seahorse. (2) shiny golden yellow ROUND RUBBER BATH DUCK, orange beak, black eye, on gold scroll with tiny anchor. (3) glossy violet grumpy octopus with curly tentacles.
```

</details>
