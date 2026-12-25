# Writes art/IMAGE-LIST-2.md
Q = 'Photorealistic, highly detailed, sharp focus, natural slightly worn everyday look, soft even overcast daylight with no strong highlights or shadows. No text, no letters, no numbers, no logos, no brand badges, no watermark.'
CUT = ' Isolated on a fully transparent background; if transparency is not possible, use a perfectly flat solid magenta background (#FF00FF). The whole subject is visible and centred with a small margin, nothing cropped. No ground, no cast shadow, no reflection on the floor, no other objects.'
FL = "Photographed perfectly straight on like an architect's elevation, all lines vertical and horizontal, no perspective. "
FRONT = FL + 'The building fills the whole width of the image from edge to edge, with the pavement line exactly at the bottom edge and only a thin strip of plain sky at the top. No people, vehicles, trees or cables in front. All sign boards are blank and plain coloured. ' + Q
LMF = FL + 'The whole building is visible, its base exactly at the bottom edge, filling most of the width. Nothing in front of it: no people, vehicles, trees, fences, flags or cables. All sign boards are blank and plain coloured. ' + Q + ' The background around the building is fully transparent; if transparency is not possible, use a perfectly flat solid magenta background (#FF00FF).'
TEX = 'Seamless tileable texture, repeats perfectly on all four sides: {}. Photographed perfectly flat and straight on, filling the whole image, completely even light, no shadows, no perspective, no single feature that stands out when repeated. Photorealistic, highly detailed. No text, no letters, no numbers, no logos, no brand badges, no watermark.'
SQ, LA, PO = '1024 x 1024 (square)', '1536 x 1024 (landscape)', '1024 x 1536 (portrait)'
f = lambda n, t, d, s=LA: (n, t, s, d + ' ' + FRONT)
ROW = 'All units in the row have exactly the same width, and the left and right edges of the image fall exactly on the dividing wall between two units, so that the picture can be repeated side by side. '
g = lambda n, t, d, s=LA: (n, t, s, d + ' ' + ROW + FRONT)
l = lambda n, t, d, s=LA: (n, t, s, d + ' ' + LMF)
c = lambda n, t, d, s=SQ: (n, t, s, d + ' ' + Q + CUT)
x = lambda n, t, d: (n, t, SQ, TEX.format(d))
STEPS = [
('Three test images first', 'Done: all three arrived and work in the game. Continue with step 2.', [
 f('ruko-1', 'The most common building in the game: two-storey shops.', 'A row of four ordinary two-storey Indonesian shophouses (ruko) from the 1990s, each a slightly different faded colour (cream, light blue, pale yellow, white): concrete balconies, aluminium windows, air conditioner units, two shops open with glass doors and goods inside, two closed with roller shutters, wide blank plastic sign boards above the doors.'),
 l('lm-internatio', 'Gedung Internatio, Kota Lama.', 'A large three-storey Dutch colonial trading house from the 1930s at Jembatan Merah in Surabaya, Indonesia: long symmetrical off-white plaster front, a row of wide arches on the ground floor, tall paired windows with white frames on the two upper floors, a raised plain parapet in the middle, low red-brown tiled roof behind.'),
 c('lm-tugu', 'Tugu Pahlawan monument.', 'The Heroes Monument in Surabaya, Indonesia: a single tall slender white column shaped like an upside-down nail, about 41 metres high, with vertical grooves along its whole length, slightly narrower towards the top with a small pointed tip, standing on a low round stepped base. Seen straight from the side at eye height, the whole monument from base to tip.', PO),
]),
('Ordinary buildings', 'Done: all eleven arrived and work in the game. Continue with step 3.', [
 g('ruko-2', 'Older, busier shops.', 'A row of four older two-storey Indonesian shophouses, crowded and well used: stained plaster, rusty window grilles, corrugated metal canopies, faded canvas awnings, laundry poles without laundry, a small eatery with an open front and wooden tables, a phone repair shop with glass counters, blank banners and sign boards in red, yellow and green.'),
 g('ruko-3', 'Newer three-storey shops.', 'A row of three modern three-storey Indonesian shophouses from the 2010s: clean white and grey fronts with aluminium panels, large dark glass windows, one with vertical wooden-look slats, glass shopfronts on the ground floor, large blank illuminated sign boards.'),
 g('warung-1', 'Low one-storey shops.', 'A row of low one-storey Indonesian street shops: a small food stall (warung) with an open wooden front and a glass food display, a tyre repair workshop with an open garage, a small grocery shop with hanging snack packets in plain colours, red clay tile roofs and rusty metal canopies, plain blank banners.'),
 f('house-1', 'Houses behind walls.', 'Two old one-storey Indonesian town houses from the 1950s side by side behind low plastered walls with iron gates: white walls with natural stone at the base, wide windows, steep red clay tile roofs, a small porch.'),
 f('minimarket-1', 'Bright small supermarket.', 'A modern one-storey Indonesian convenience store with a full-width glass front, bright shelves visible inside, a wide blank sign band in plain red, yellow and blue stripes, and beside it a small bank machine booth and a coffee shop with a glass front.'),
 f('office-1', 'Mid-height office, 1980s.', 'A seven-storey Indonesian office building from the 1980s: beige concrete with horizontal bands of brown tinted windows, vertical concrete fins, rain stains, a ground floor lobby with glass doors and a flat entrance canopy.', PO),
 f('office-2', 'Mid-height office, modern.', 'An eight-storey modern Indonesian office building: white aluminium panels and blue-green glass in an irregular grid, a double-height glass lobby on the ground floor.', PO),
 f('hotel-1', 'City hotel.', 'A ten-storey mid-range city hotel in Indonesia: cream and terracotta plaster, a regular grid of small square room windows each with a small ledge, a ground floor with a glass restaurant and a covered entrance.', PO),
 f('apartment-1', 'Flats.', 'A nine-storey Indonesian apartment block: pale grey and yellow concrete, small balconies with railings, air conditioner units in neat rows, small shops with roller shutters on the ground floor.', PO),
 f('tower-2', 'High-rise, second kind.', 'A tall modern high-rise office tower in Surabaya: pale stone vertical ribs with narrow strips of dark blue glass between them, many identical floors, a glass lobby at the bottom.', PO),
 f('gov-1', 'Government building.', 'A two-storey Indonesian government office: long white front with evenly spaced columns and tall windows, wide roof overhang, broad red-brown hipped tile roof, a covered entrance in the middle.'),
]),
('Old town buildings', 'Done: all four arrived and work in the game. Continue with step 4.', [
 g('old-1', 'White colonial offices.', 'A row of three two-storey Dutch colonial office buildings from around 1910 in the old town of Surabaya: white and cream plaster with peeling patches, tall arched windows with louvred green or grey shutters, decorated gables, cornices, heavy wooden doors.'),
 f('old-2', 'Brick colonial building.', 'A two-storey Dutch colonial building from around 1900 in the old town of Surabaya: red brick with white plaster bands, round-arched windows and doors, a small stepped gable in the middle, weathered and partly restored.'),
 g('old-3', 'Old warehouses.', 'A row of old one-storey colonial warehouses in Surabaya: long thick white-washed walls stained by rain, wide wooden double doors, small high barred windows, long low red tile roofs.'),
 g('old-4', 'Old Chinese shophouses.', 'A row of four old two-storey Chinese shophouses near the old town of Surabaya: faded green, red and ochre wooden shutters, wooden folding doors on the ground floor, curved tile roofs, peeling plaster.'),
]),
('Landmarks', 'Done: all sixteen arrived and work in the game. Continue with step 5.', [
 l('lm-majapahit', 'Hotel Majapahit, Jl. Tunjungan.', 'The front of a historic luxury hotel in Surabaya, opened in 1910 with a 1930s art deco entrance building: long, low, two storeys, white plaster, horizontal lines, a raised central entrance with tall windows and a flat canopy, neat rows of windows on both sides.'),
 l('lm-siola', 'Siola, north end of Jl. Tunjungan.', 'A large former department store in Surabaya from the 1920s, four storeys: dusty pink walls with white horizontal bands, evenly spaced windows, a rounded corner section in the middle covered with tall vertical red and white fins, shop windows on the ground floor.'),
 l('lm-grahadi', 'Gedung Grahadi, the governor\'s house.', 'A Dutch colonial state residence in Surabaya from the late 18th century: wide symmetrical white front, two storeys, a central porch with tall white classical columns, tall windows with white shutters, broad red-brown hipped tile roof.'),
 l('lm-balai-pemuda', 'Balai Pemuda.', 'A Dutch colonial club building from 1907 in Surabaya, now a youth and arts centre: white plaster with bands of red brick, round arches, tall decorated gables, a corner tower with a small dome, steep red tile roofs.'),
 c('lm-monkasel', 'Submarine monument.', 'A real old Soviet Whiskey-class submarine displayed on land as a museum in Surabaya: long slender hull painted black below and dark green above, conning tower in the middle, standing on low blue supports. Seen exactly from the side, the whole length from bow to stern.', LA),
 c('lm-bambu-runcing', 'Bambu Runcing monument.', 'The Bamboo Spear monument in Surabaya: five tall golden-brown concrete columns of different heights standing close together, each shaped like a bamboo pole with ring joints and cut off diagonally to a sharp point at the top, on a low round base. Seen straight from the side at eye height.', PO),
 l('lm-tunjungan-plaza', 'Tunjungan Plaza, street side.', 'The street front of a very large modern shopping mall in Surabaya: five storeys, beige and brown stone panels, large curved glass section at the entrance with a wide canopy, tall blank poster panels in plain colours, bright shop windows on the ground floor.'),
 l('lm-plaza-surabaya', 'Plaza Surabaya, Jl. Pemuda.', 'The street front of an older large shopping mall in Surabaya: four storeys, light grey and brown panels, a rounded glass entrance in the middle with a canopy, long rows of blank poster panels in plain colours, shop windows on the ground floor.'),
 l('lm-grand-city', 'Grand City Mall.', 'The front of a large modern shopping mall and convention centre in Surabaya: white and silver metal panels, a tall blue glass corner with a sweeping curved roof edge, a wide entrance with a glass canopy, blank screens.'),
 l('lm-bg-junction', 'BG Junction, Jl. Bubutan.', 'The front of a modern shopping mall in Surabaya: six storeys, white panels, a tall curved blue-green glass corner, blank poster panels, a wide glass entrance on the ground floor.'),
 l('lm-gubeng', 'Stasiun Gubeng.', 'The old hall of Gubeng railway station in Surabaya, a Dutch colonial building from around 1900: long, low, white one-storey front with a higher middle part, dark wooden doors and tall windows in a regular row, wide red-brown tile roof, a covered entrance.'),
 l('lm-cerutu', 'Gedung Cerutu, Kota Lama.', 'A two-storey white Dutch colonial office from 1916 in Surabaya, known as the cigar building: arched windows on the ground floor, a small triangular gable with a round window, red tile roof, and at the right end a slim round white tower topped with a rounded red-brown dome shaped like the tip of a cigar.'),
 l('lm-singa', 'Gedung Singa, Kota Lama.', 'A two-storey Dutch office building from 1901 in Surabaya by a famous early modern architect: white plaster front with large red brick arches on the ground floor, balconies above, a band of golden tiles under the roof edge, steep red tile roof, and two stone lions with wings on pedestals beside the entrance.'),
 l('lm-javasche', 'De Javasche Bank.', 'A former Dutch colonial bank from 1912 in Surabaya: monumental white plaster front in neo-renaissance style, a slightly raised middle part with three arched doorways, tall windows with carved decoration, steep grey mansard roof with small dormer windows.'),
 l('lm-jmp', 'Jembatan Merah Plaza.', 'A six-storey shopping centre from the 1990s in the old town of Surabaya: cream panels, long horizontal ledges on every floor, dark windows, a wide plain red band under the roof, small shops with awnings on the ground floor.'),
 l('lm-museum', 'White wall and gate at Tugu Pahlawan.', 'A long white park wall with a monumental open gateway in the middle in Surabaya: smooth white columns joined by a flat beam, low white plastered walls with grey stone at the base on both sides, seen from the street.'),
]),
('Trees, traffic and street objects', 'Done: all eleven arrived and work in the game. Continue with step 6.', [
 c('tree-tabebuya', 'Pink flowering tree. Surabaya is known for these.', 'A tabebuya tree in full bloom as planted along roads in Surabaya: round crown covered in pink blossom with few leaves, slim grey trunk. The whole tree from the base of the trunk to the top, seen straight from the side.', PO),
 c('tree-shade', 'Big old shade tree.', 'A large old tropical shade tree (angsana) as seen along streets in Surabaya: high spreading airy crown of fine green leaves, thick branching trunk. The whole tree from the base of the trunk to the top, seen straight from the side.', PO),
 c('plants-1', 'Planters and shrubs.', 'A low row of city plants on a pavement in Indonesia: three square concrete planters with dense green shrubs and a few red and yellow leaves, seen straight from the front.', LA),
 c('lamp-road', 'Normal street lamp.', 'A modern grey steel street lamp post, slender and tall with one curved arm to the left and a flat LED head, light off. The whole post, seen straight from the side.', PO),
 c('bikes-parked', 'Row of parked motorbikes.', 'A row of five parked Indonesian scooters and small motorbikes in different colours (black, red, white, blue, grey), standing close together side by side on their stands, no riders. Seen from the front, camera at eye height, number plates blank.', LA),
 c('moto-wrong', 'Rider coming towards you on the wrong side.', 'A man riding a black automatic scooter straight towards the camera, wearing a dark blue jacket and a black open-face helmet, a generic invented face, headlight off. Seen exactly from the front and centred, camera about 2 metres high. The number plate is a blank plain white plate.', PO),
 c('person-vendor', 'Street seller.', 'An Indonesian street seller, a middle-aged man in a faded yellow shirt, dark trousers, sandals and a woven hat, standing and facing the camera, a generic invented face. Full body, camera at eye height.', PO),
 c('person-woman-2', 'Office worker.', 'An Indonesian woman in a light blue blouse and dark skirt with a black shoulder bag, standing and looking at her phone, seen from the side, a generic invented face. Full body, camera at eye height.', PO),
 c('person-cross', 'Crossing the street.', 'An Indonesian man in a white shirt and grey trousers walking from left to right, seen exactly from the side, mid-step, one hand raised slightly to ask traffic to slow down, a generic invented face. Full body, camera at eye height.', PO),
 c('boat', 'Boat on the Kalimas.', 'A small old wooden Indonesian cargo boat, painted blue and red with peeling paint, seen exactly from the side, no people, hull shown down to the waterline.', LA),
 c('train-side', 'Train at Stasiun Gubeng.', 'One modern Indonesian railway passenger carriage, white with plain dark blue and orange stripes, dark tinted windows, doors at both ends, seen exactly from the side, the whole length.', LA),
]),
('Surfaces', 'Done: all six arrived and work in the game. That was the last step.', [
 x('tex-roof-tile', 'Red tile roofs.', 'old red-brown Indonesian clay roof tiles in regular rows, some darker with age and a little moss'),
 x('tex-roof-flat', 'Flat roofs.', 'a flat grey concrete roof surface with water stains and patches of worn waterproof coating'),
 x('tex-grass', 'Lawns and road dividers.', 'short tropical lawn grass seen from directly above, slightly uneven green with a few dry spots'),
 x('tex-concrete', 'The raised road at Gubeng.', 'smooth grey cast concrete of a road bridge, faint panel joints, rain stains'),
 x('tex-water', 'The Kalimas and puddles.', 'calm murky green-brown river water seen from above with fine soft ripples'),
 x('tex-hoarding', 'Fences and walls along the road.', 'a white plastered garden wall made of equal panels with grey natural stone along the lower third'),
]),
]
n = sum(len(s[2]) for s in STEPS); names = [i[0] for s in STEPS for i in s[2]]; assert len(set(names)) == n
o = [f'# Image list for the rest of the city\n\n{n} images in {len(STEPS)} steps. Each grey box is one complete prompt: copy it, paste it into your image tool, and save the result under the name shown.\n',
'''**How to save them**

- Save as PNG with exactly the name shown (for example `ruko-1.png`), and send me a zip like last time.
- The best size is shown with each image. Bigger is fine, I shrink them.
- You can send one step at a time. Each step can be used without the later ones.

**Before you keep an image, check**

- **Buildings:** straight on, no slanted lines, and nothing standing in front.
- **Cut-outs and landmarks:** transparent (or magenta) background, nothing cut off, no shadow on the ground.
- **Everything:** no writing or real logos, lights switched off, and normal daylight. The game adds the dusk, the lit windows and the signs itself.
''', '**The steps**\n\n| Step | What | Images |\n|---|---|---|\n' + '\n'.join(f'| {i} | {s[0]} | {len(s[2])} |' for i, s in enumerate(STEPS, 1)) + '\n']
for i, (t, d, items) in enumerate(STEPS, 1):
    o.append(f'## Step {i}: {t[0].lower() + t[1:]}\n\n{d}\n')
    for a, b, s, p in items: o.append(f'### `{a}.png`\n\n{b} Size: {s}.\n\n```text\n{p}\n```\n')
open('art/IMAGE-LIST-2.md', 'w', encoding='utf8', newline='\n').write('\n'.join(o)); print(n, [len(s[2]) for s in STEPS])
import os; print('clash with first set:', [k for k in names if os.path.exists(f'art/images/{k}.png')])
