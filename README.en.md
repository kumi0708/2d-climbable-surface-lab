[日本語](README.md) | **English**

# HANDHOLD — That wall wants to be climbed

How does a player tell a climbable wall from a blank one? This is a pixel-art climbing game built on six cues: vines, paint, worn holds, a goat, light and the hero's gaze. You can switch each one off while you play.

### ▶ [Play in your browser](https://kumi0708.github.io/2d-climbable-surface-lab/?lang=en)

[![Title screen](docs/images/hero-en.png)](https://kumi0708.github.io/2d-climbable-surface-lab/?lang=en)

| [Play](https://kumi0708.github.io/2d-climbable-surface-lab/?lang=en) | [Lab](https://kumi0708.github.io/2d-climbable-surface-lab/?lang=en#/lab) |
|---|---|
| Three stages | Contrast measurement, hand and hold alignment, goat logic, head turning |

It is based on SpriteCook's article [Show players what they can climb](https://www.spritecook.ai/blog/show-players-what-they-can-climb). The techniques and starting numbers come from there; the code and art were made from scratch. JavaScript draws every picture and synthesises every sound. There are no image assets, no libraries and no build step.

## Take the cues away and the wall goes silent

![Light, goat and holds disappear in turn](docs/images/toggle.gif)

Same spot, with the light, the goat and then the holds switched off. The wall is still climbable. You just can't tell by looking.

## Stages

| 1 Dawn Slate | 2 Mossy Valley | 3 Storm Ridge |
|---|---|---|
| ![Dawn Slate](docs/images/stage1-en.png) | ![Mossy Valley](docs/images/stage2-en.png) | ![Storm Ridge](docs/images/stage3-en.png) |
| Goat + holds + light | Vines + light | Paint + lanterns + gaze |
| A goat shows the way | Traverse wide vines sideways | A storm climbs after you |

Each stage also hides three flowers off the main route.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Walk | ← → / A D | ◀ ▶ |
| Climb up / down | ↑ ↓ / W S | ▲ ▼ |
| Jump | Space / Z | Jump |
| Toggle a cue | 1–6 | Buttons at the bottom |
| Colour → grey → small | V | View |
| Restart / pause | R / P, Esc | Buttons at the top right |

## How it works

1. [Two jobs for a cue](#1-two-jobs-for-a-cue)
2. [Worn holds: work back from the hands](#2-worn-holds-work-back-from-the-hands)
3. [Vines: the stems are the route](#3-vines-the-stems-are-the-route)
4. [Yellow paint: a promise about colour](#4-yellow-paint-a-promise-about-colour)
5. [Light: darken everything else](#5-light-darken-everything-else)
6. [The goat: distance along the path](#6-the-goat-distance-along-the-path)
7. [Gaze: separate enter and exit distances](#7-gaze-separate-enter-and-exit-distances)
8. [Measuring readability](#8-measuring-readability)
9. [Drawing rock in code](#9-drawing-rock-in-code)
10. [Layers and player states](#10-layers-and-player-states)

### 1. Two jobs for a cue

| None | Vines | Paint | Holds | Goat | Light | Gaze |
|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| ![None](docs/images/cue-none.png) | ![Vines](docs/images/cue-vine.png) | ![Paint](docs/images/cue-paint.png) | ![Holds](docs/images/cue-hold.png) | ![Goat](docs/images/cue-goat.png) | ![Light](docs/images/cue-light.png) | ![Gaze](docs/images/cue-look.png) |
| | climb me | climb me | climb me | look here | look here | look here |

All seven pictures show the same wall. Light draws the eye but never says "climb". Holds say "climb" but are easy to miss from afar. So pair one of each.

A "climb me" cue goes on every climbable wall and never on a blank one. Break that once and players stop trusting all of them. A [test](test/game.test.mjs) checks that every climbable wall in a stage carries the same kind of mark.

### 2. Worn holds: work back from the hands

Scatter holes by eye and the hands will grab bare rock. Settle the climbing motion first, then put holes where the hands land.

| 7.4 px apart: hands meet holes | 9.6 px apart: hands grab rock |
|---|---|
| ![Correct spacing](docs/images/lab-hands-en.png) | ![Wrong spacing](docs/images/lab-hands-bad-en.png) |

The hero is 32 px tall. The first hand lands 35 px above the ground, then left and right alternate every 7.4 px the body rises. Nothing goes within 8 px of the top.

```js
export function holdHeights(wall, first = 35, pull = 7.4, clear = 8) {
  const out = [];
  for (let k = 0; first + pull * k <= wall - clear + 1e-9; k++) out.push(+(first + pull * k).toFixed(3));
  return out;
}
// holdHeights(74) → [35, 42.4, 49.8, 57.2, 64.6]
```

The climbing sprite uses the same formula. `handsAt(b)` returns both hand heights once the body has risen by `b`. A planted hand stays fixed to the wall while the body moves up, then reaches its next hole by the time the body has risen two pulls. The arm angles follow from that, so hands and holes always line up.

Each hold uses three tones: a dark pit, the wall colour and a bright chipped lip. The grass at the top is worn away where climbers have hauled themselves over.

Code: [`cues.mjs`](docs/js/cues.mjs) (`holdHeights`, `handsAt`), [`rock.mjs`](docs/js/rock.mjs) (`drawHolds`)

### 3. Vines: the stems are the route

![Crossing wide vines](docs/images/vines.gif)

The stems say "climbable", not the leaves. They are 5 px thick, about 11 px apart to match the hands, and run unbroken from the ground to the top edge. Gaps between leaves keep them visible. Purely decorative vines get leaves and no stems.

| Green leaves | Green, in grey | Red leaves + light | Red + light, in grey |
|:-:|:-:|:-:|:-:|
| ![Green leaves](docs/images/vine-green.png) | ![Grey](docs/images/vine-green-grey.png) | ![Red leaves and light](docs/images/vine-red-light.png) | ![Grey](docs/images/vine-red-light-grey.png) |

Green leaves dissolve into a mossy wall, so this stage uses red leaves, flowers and light. Every leaf is drawn separately; it sways in the wind and shakes when touched.

Code: [`rock.mjs`](docs/js/rock.mjs) (`stemsOf`, `drawStems`, `leavesOf`)

### 4. Yellow paint: a promise about colour

Yellow doesn't mean "climb" by itself. It earns that meaning by appearing on every climbable wall and nowhere else. Paint goes on the first hold, every third hold after it, and the top edge.

| Slate | Slate, in grey | Sandstone | Sandstone, in grey |
|:-:|:-:|:-:|:-:|
| ![Slate](docs/images/cue-paint.png) | ![Grey](docs/images/paint-slate-grey.png) | ![Sandstone](docs/images/paint-sand.png) | ![Grey](docs/images/paint-sand-grey.png) |

The same yellow (255, 221, 48) fades on pale sandstone. Paint is a separate picture from the wall, so it can be switched off at any time.

Code: [`cues.mjs`](docs/js/cues.mjs) (`paintPicks`), [`rock.mjs`](docs/js/rock.mjs) (`drawPaint`)

### 5. Light: darken everything else

| On the route | 52 px off |
|:-:|:-:|
| ![Aligned light](docs/images/light-on.png) | ![Misaligned light](docs/images/light-off.png) |
| Route is 2.8× brighter | Route is 1.6× darker |

Brightening something already bright gains little. Instead, the surrounding rock drops to about 70% and only the route keeps its original brightness. Misplaced light is worse than none: it shows off blank rock and buries the real holds in shadow.

Two pictures do the work. A multiply pass darkens the surroundings, and an additive pass brings in warmth. The edge is cut into five steps with 4×4 dithering to suit the pixel art. At night the same code draws round pools of lantern light.

```js
// v = 1 on the route, falling to 0 away from it
mul = dark + (255 - dark) * v;   // multiply: darken the surroundings
add = glow * v;                  // add: warm up the route
```

Code: [`rock.mjs`](docs/js/rock.mjs) (`bakeLight`, `shaftLit`, `lampLit`)

### 6. The goat: distance along the path

![The goat hops ahead and waits](docs/images/goat-lead.gif)

The goat hops between stops about 30 px apart on a polyline that follows the route. One number drives it: `gap`, how far ahead of the player it is along that path.

```mermaid
flowchart TD
  A["Measure gap"] --> B{"Player over 64 px<br>from the path?"}
  B -- yes --> N["Do nothing"]
  B -- no --> C{"gap &lt; lead"}
  C -- yes --> F["Hop ahead"]
  C -- no --> D{"gap &gt; come_back"}
  D -- yes --> R["Hop back one"]
  D -- no --> W["Wait"]
```

![Lab: the lead goat](docs/images/lab-goat-en.png)

**The goat that can't stop.** If `come_back` is too small, each hop forward leaves the goat "too far", and each hop back leaves it "too close". It keeps bouncing beside a player who is standing still.

| `come_back` left at 45 | Raised to `lead` + widest stop spacing |
|---|---|
| ![Keeps hopping](docs/images/goat-loop.gif) | ![Stops and waits](docs/images/goat-ok.gif) |

One hop adds at most the widest spacing between stops. Keep `come_back` that much above `lead` and a forward hop can never trigger a hop back.

```js
this.comeBack = Math.max(this.comeBack, this.lead + widest);
```

**Don't measure in a straight line.** When a path doubles back, a goat one ledge up is close as the crow flies but far along the route. The code finds the point on the path nearest the player and compares distances from the start. The lab lets you switch to straight-line distance and see the difference.

The article uses `lead` 40 and `come_back` 72 for a player climbing at 26 px/s, and so does the lab. The hero in the game runs at 84 px/s, so the game uses 74 and 106.

Code: [`cues.mjs`](docs/js/cues.mjs) (`Route`, `stopsOn`, `LeadAnimal`)

### 7. Gaze: separate enter and exit distances

The hero turns to look at nearby walls that haven't been climbed yet. Moving only the eyes would be invisible at this size, so the whole head turns, and the nose and topknot break the outline.

| Enter 72 px / exit 96 px | Both 72 px |
|---|---|
| ![Steady head](docs/images/lab-look-en.png) | ![Head keeps flicking](docs/images/lab-look-bad-en.png) |

With a single threshold, a little movement around it makes the head flick back and forth. With two (hysteresis), the head stays turned until the player is 96 px away. A 0.3 s delay stops it reacting to walls the hero merely runs past. Walls already grabbed are ignored.

Code: [`cues.mjs`](docs/js/cues.mjs) (`LookCue`)

### 8. Measuring readability

![Four rocks by five cues](docs/images/lab-table-en.png)

Compare the picture with and without a cue, keep only the pixels that changed, and compute the WCAG contrast ratio. Light changes the whole picture, so it is measured as the route against its surroundings.

```js
const luminance = 0.2126 * R + 0.7152 * G + 0.0722 * B;   // linearised RGB
const ratio = (bright + 0.05) / (dark + 0.05);
```

| Rock | Vines (green) | Paint | Holds | Goat | Light |
|---|--:|--:|--:|--:|--:|
| Blue slate | 1.3 | **3.4** | 1.6 | 2.5 | 2.3 |
| Mossy rock | 1.1 | **3.5** | 1.4 | 1.9 | 2.5 |
| Sandstone | 1.4 | 2.2 | 1.5 | 1.3 | 2.7 |
| Night rock | 1.4 | 2.7 | 1.2 | **4.2** | 1.7 |

Bold values pass 3:1, a common target for large elements. Most don't. Holds and vines score lower than they look, because their dark and bright parts cancel out in the average. So don't pass or fail a cue on one number: check it in grey, check it small, and pair it with another. These values were measured on this project's art and differ from the article's.

![The same table in grey](docs/images/lab-table-grey-en.png)

In the lab you can change the rock, the cues and the light offset and watch the values. During play, press V to switch to grey or small.

![Lab: readability](docs/images/lab-wall-en.png)

Code: [`cues.mjs`](docs/js/cues.mjs) (`cueContrast`), [`labart.mjs`](docs/js/labart.mjs) (`measure`)

### 9. Drawing rock in code

| 1 Planes | 2 Cracks | 3 Colour and dither | 4 Calm the route |
|:-:|:-:|:-:|:-:|
| ![Planes](docs/images/rock-1.png) | ![Cracks](docs/images/rock-2.png) | ![Colour](docs/images/rock-3.png) | ![Calm](docs/images/rock-4.png) |

1. For each pixel, find the nearest stone (a Voronoi partition). Give each stone its own tilt and shade it with light from the upper left.
2. Where the nearest and second-nearest stones are almost equally far, draw a crack. Brighten the side of the crack facing the light and darken the other.
3. Map brightness to eight colours and bridge the steps with 4×4 dithering.
4. Remove the fine cracks around the route. Holds get lost on rock that is already full of cracks.

Moss, snow, grass edges, trees, clouds and mountains follow the same idea. With every cue switched off, the smoothing from step 4 is the one faint trace left.

![Sprites drawn in code](docs/images/sprites.png)

Code: [`rock.mjs`](docs/js/rock.mjs) (`rockTone`, `bakeRock`), [`sky.mjs`](docs/js/sky.mjs), [`sprites.mjs`](docs/js/sprites.mjs)

### 10. Layers and player states

| 1 Sky and hills | 2 Rock and plants | 3 Cues | 4 Light and characters |
|:-:|:-:|:-:|:-:|
| ![Sky](docs/images/layer-1.png) | ![Rock](docs/images/layer-2.png) | ![Cues](docs/images/layer-3.png) | ![Light](docs/images/layer-4.png) |

Rock and light are baked once when a stage loads. Each kind of cue is its own picture, so one can vanish without touching the rest.

Rock follows one rule: lower terraces are nearer. The top of a terrace is a floor, and the face behind it is a wall. Climbable areas are stored separately as rectangles.

```mermaid
stateDiagram-v2
  Ground --> Climb: ↑ (climbable wall)
  Ground --> Slip: ↑ (blank wall)
  Slip --> Ground: 0.85 s
  Ground --> Air: jump or step off
  Air --> Climb: ↑ (climbable wall)
  Air --> Ground: land
  Climb --> Air: jump
  Climb --> Mantle: hands reach the top
  Mantle --> Ground: 0.42 s
```

![Outrunning the storm](docs/images/storm.gif)

Physics runs in fixed 1/60 s steps, separate from drawing, so the same code can be tested without a browser.

| Dawn Slate | Mossy Valley | Storm Ridge |
|:-:|:-:|:-:|
| ![Map 1](docs/images/map-dawn.png) | ![Map 2](docs/images/map-valley.png) | ![Map 3](docs/images/map-storm.png) |

Yellow dots trace the autopilot used in the tests. It reaches all three summits without slipping, and collects all nine flowers.

Code: [`core.mjs`](docs/js/core.mjs), [`levels.mjs`](docs/js/levels.mjs), [`scene.mjs`](docs/js/scene.mjs), [`bot.mjs`](docs/js/bot.mjs)

## Development

```bash
npm start
```

Open `http://localhost:8000`. The project uses ES modules, so opening `index.html` directly won't work.

```bash
npm test
```

[`tools/capture.mjs`](tools/capture.mjs) regenerates the README images. It needs Chrome, `playwright-core` and Python with Pillow.

| File | Contents |
|---|---|
| [`cues.mjs`](docs/js/cues.mjs) | Logic for the six cues, and the contrast ratio |
| [`core.mjs`](docs/js/core.mjs) / [`levels.mjs`](docs/js/levels.mjs) / [`bot.mjs`](docs/js/bot.mjs) | Physics and states / stages / autopilot |
| [`rock.mjs`](docs/js/rock.mjs) / [`sky.mjs`](docs/js/sky.mjs) / [`sprites.mjs`](docs/js/sprites.mjs) / [`themes.mjs`](docs/js/themes.mjs) | Rock and cues / sky / characters and plants / palettes |
| [`scene.mjs`](docs/js/scene.mjs) / [`game.mjs`](docs/js/game.mjs) / [`audio.mjs`](docs/js/audio.mjs) | Rendering / flow and input / sound |
| [`lab.mjs`](docs/js/lab.mjs) / [`labart.mjs`](docs/js/labart.mjs) | The lab |

## License

[MIT](LICENSE)
