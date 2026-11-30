# The Kingdom of Anera

A browser-based, third-person 3D open-world game starter built with JavaScript, Three.js, and Vite. Its original, colorful cel-shaded art direction brings a storybook feel to a broad frontier with rolling hills, a cactus-dotted desert, a palm-lined beach village, and a mountain settlement built against carved cliff faces. Five widely spaced towns, four explorable dungeons, and eight remote landmarks—including a climbable mountain and a volcano—are connected by trails. Dungeon entrances are marked on the world map. Discover hidden relics, fight hostile creatures, and explore a world that blocks movement through solid scenery.

## Requirements

- Node.js 18 or newer
- npm
- A modern browser with WebGL support

## Run locally

```sh
npm install
npm run dev -- --host
```

Open the local URL printed by Vite. Click the game view to capture the mouse for unlimited camera movement, even when your mouse reaches the edge of the screen. A custom cursor follows your mouse across the screen while the mouse is captured. Right-click to release it.

## Controls

- **Move:** WASD or the arrow keys
- **Look:** Click the game view to capture the mouse, then move it freely
- **World map:** See the live minimap in the corner; click it or press M for the full map with towns, dungeon entrances, landmarks, shop, inn, placed homes, and your position
- **Return home:** Press T to teleport to your most recently placed house
- **Chat with other players:** Press Enter or click the chat field, then send a message; profanity is blocked by the multiplayer server
- **Release the mouse:** Right-click
- **Use tools:** 1 sword, 2 woodcutter axe, 3 shovel, 4 bow, 5 shears
- **Use the Relic Axe:** Q switches between it and the sword after forging
- **Shear sheep:** Face a nearby sheep and click with the shears to collect wool; sheep regrow their wool
- **Craft a bed:** F at a crafting table (cost: 3 wood and 3 wool)
- **Place a bed:** Press 7; E beside it to sleep
- **Eat food:** H to consume collected food and restore up to 25 health
- **Drink:** G near the shore or in the water; you start with one reusable water filter shown in your item bar
- **Shop:** Press E beside Sana the Merchant in Desert Town to buy spells and tonics with coins
- **Cast magic:** Press C after buying Ember Bolt; it costs 25 mana and mana regenerates over time
- **Shop:** E beside Sana the Merchant in Desert Town; buy Ember Bolt, health and mana tonics, or permanent heart upgrades for 30 coins each (up to 20 hearts)
- **Cast magic:** Press C after learning Ember Bolt; it costs 25 mana and mana slowly regenerates
- **Chop trees:** Face a nearby tree and click with the woodcutter axe
- **Dig:** Equip the shovel and click open land to collect dirt; buried mounds also uncover coins
- **Shoot:** Click with the bow to fire an arrow
- **Talk/open doors/climb:** E when the prompt appears
- **Climb:** Approach the mountain ladder, press E, then use W/S
- **Jump:** Space
- **Attack:** Left-click
- **Forge a Relic Axe:** R with 5 or more relics
- **Swim:** Move into the water and swim east to the islands
- **Build:** Press B to place a house kit; you start with one
- **Craft a house kit:** E at the Starter Village crafting table (cost: 10 wood)
- **Place your crafting table item:** Press 6; you start with one
- **Sleep:** E at the bed inside the first Starter Village house
- **Pick up placed items:** Stand near your crafting table, bed, or house and press X to return it to your inventory; press E at a bed to sleep

Movement is clamped to the expanded map and collides with buildings, trees, rocks, landmarks, and enemies. You can walk up and over the rolling hills, desert dunes, and the large mountain while the character follows the changing ground height. Swim east through the channel to reach Tidewatch Isle, Shellrest Island, Emberfall Reach, and Dawnspire Isle. The two new outer islands have broad beaches, forest groves, villages, and climbable peaks. Townsfolk can be spoken to with E for local guidance. Chop trees for wood, dig open ground for dirt, and uncover buried mounds for coins. House and dungeon gates open when you approach and press E. Each of the four surface dungeon gates transports you to The Deepvault, a vast shared dungeon. Fight its guardians, collect relics, then press E at its return gate to go back to the same entrance. Sleep at the Starter Village inn to restore health. Walk near glowing relics to collect them; spend five with R to forge the stronger Relic Axe. Enemies pursue and attack when approached; defeat them to find additional relics and coins. If defeated, you return to your placed house; if you pick it up, your next home becomes your respawn point.

Co-op players who open the same running game link can see each other's adventurers and chat in the shared chat box. Profanity is blocked on the server, and players cannot damage one another; combat and saved progress remain local to each browser.

You begin with one house kit and one crafting-table item. Place the house with B on clear land or place the table item with 6. Visit a crafting table and press E to craft another house kit for 10 wood.

Town and player-built houses are back to their original size. Your reusable water filter is included in your starting inventory; use G near water to drink.

Shear sheep with tool 5 to collect wool. At a crafting table, press F to make a bed from 3 wood and 3 wool, then press 7 to place it.

Enemies drop food when defeated. Walk over the food to collect it, then press H when injured to heal. Hydration slowly decreases over time; use G near water to drink safely with your starting reusable water filter. Spend enemy coins at Sana's Desert Town shop to learn Ember Bolt and buy health or mana tonics. Cast the spell with C; it spends mana, regenerates over time, and damages enemies at range.

Spend coins at Sana's Desert Town shop to learn the ranged Ember Bolt spell or buy health and mana tonics. Cast Ember Bolt with C; it spends mana, regenerates over time, and damages enemies at range. Spend enemy coins at Sana's Desert Town shop to learn Ember Bolt and buy health or mana tonics. Cast the spell with C; it spends mana, regenerates over time, and damages enemies at range.

Game progress automatically saves in this browser, including your location, inventory, discoveries, and changes to the world. Returning in the same browser restores your saved game. The water filter stays in your inventory and is not your equipped tool.

The live minimap in the corner shows towns, Sana's shop, your home locations, and your current position. Click it or press M to open the full world map; press Escape or M to close it.

Standard monsters are back to their original size. Three Boar Brutes roam the frontier at three times the standard monster size; they hit harder and need more strikes to defeat. Defeated enemies drop gold coins; walk over the coins to add their value to the HUD money counter.

## Towns

- Starter Village
- Forest Town
- Desert Town
- Mountain Town
- Coastal Town
- Tidewatch Isle
- Shellrest Island
- Emberfall Reach
- Dawnspire Isle

## Major dungeons

- Hollowroot Shrine
- Cinderdeep Catacombs
- Crownstone Keep
- Tideglass Archive

## Remote landmarks

- Northwind Lookout
- Whispering Grove
- Fallen Giant
- Starfall Crater
- Emberfall Volcano
- Sunspire Observatory
- Old Stone Bridge
- Mosslight Spring

## Production build

```sh
npm run build
npm run preview -- --host
```
