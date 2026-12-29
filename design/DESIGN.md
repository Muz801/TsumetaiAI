# Design

Directed and approved by Pablo Arguedas, who made the drawings with ChatGPT. The reference screens in `screens/` were made with Claude. This is the design the build started from; `MOTION.md` has the changes that came after.

`screens/NN-name-desktop.webp` is 1440 x 820. `-phone.webp` is 390 x 800.

## Look

Ink engraving at night: black, violet and bone. The drawings carry the page, so the interface stays out of the way.

| Name | Value | Use |
| - | - | - |
| ink | `#08040b` | background |
| violet | `#5b1585` | accents on the light section, hover |
| deep | `#35094f` | shadows of the violet |
| glow | `#c46bff` | lights, focus outline |
| bone | `#d3c8c3` | text, and background of Flavors |

- Titles: Reggae One. Text: Zen Kaku Gothic New, 400 and 700. Both from Google Fonts.
- Side margin: `clamp(20px, 5vw, 84px)`. Text around 18 px, never under 14.
- Text sits straight on the drawings, clean, with a soft dark gradient behind it. No cards, no boxes, no small labels above titles, no scrolling word strips.
- Only two things look like buttons: the flavor buttons and the last link. Square corners.

## Drawings and lights

Every full drawing is 1672 x 941 and covers its scene. Put lights and hotspots inside the drawing's own box, in percent, so they stay on the ink when it is cropped. Positions below are centers: left, top.

| Image | Points |
| - | - |
| `moon` | moon 66.2, 31.3 |
| `machine` | window glow 72.7, 41 · window box: left 64.474, top 28.268, width 16.806, height 25.824 · tray box: left 67.8, top 67.4, width 12.6, height 7 |
| `walk-1` | lantern 28.4, 51.1 |
| `walk-2` | lantern 25.6, 47.1 · eyes 52.8, 56.4 and 54.55, 56.5 |
| `walk-3` | lanterns 19.2, 39.4 and 33.1, 56.3 · eyes 51.5, 64.3 and 53.4, 64.5 |
| `stream` | can eyes 32.5, 75 and 37.8, 74.1 · lantern 49, 73.5 |
| `sip` | drop on the lip 54.2, 77.5 |
| `crate` | lantern 86.3, 25.5 and 93, 25 · eyes 65.9, 36.2 and 70.9, 36.1 |

The machine drawing has an empty window. The three cans in it are `slot-0`, `slot-1` and `slot-2`, placed in percent of the window box:

| Can | left | top | width | height |
| - | - | - | - | - |
| slot-0 Full Moon | 8.19 | 23.05 | 27.4 | 73.66 |
| slot-1 Cat Eyes | 38.08 | 21.81 | 28.11 | 74.49 |
| slot-2 Stray Light | 69.04 | 20.99 | 28.47 | 75.31 |

## The page, top to bottom

### Header
`冷たい` on the left, links to Flavors, About us and Making of on the right. Over the first drawing, not fixed.

### 1. Hero (screen 01)
`moon`. Title **Tsumetai**, line *Cold soda for the dark hours.*
Motion: scrolling flies into the moon, the screen fills with its light (02), and that light turns out to be the window of the vending machine.

### 2. The machine (screens 03, 04)
`machine`. **The machine is still on**
*Nobody remembers who plugged it in. It takes no coins and it only works at night. One can puts you to sleep, one keeps you focused and one wakes you up.*
Three buttons: Full Moon, Cat Eyes, Stray Light. The cans in the window can be pressed too.
Choosing one: the can leaves the window for real and lands on its side in the tray; the previous one goes back to its place. Under the buttons, in clean text: name, what it is for, mix and short line, and the three meters. The visitor stays here; nothing sends them down the page.
Motion: the can drops and bounces, the machine shakes a little, mist drifts, some leaves fall, the window flickers.

### 3. The brand (screens 05, 06, 07)
One screen that changes three times as you scroll. Each drawing opens in a circle from the cat, and each has a large can.

| Drawing | Can | Title | Text |
| - | - | - | - |
| `walk-1` | Full Moon, right | Night people get thirsty too | Most soda is made for lunch. Ours is for the late shift, the long drive and the walk home. |
| `walk-2` | Cat Eyes, left | Bubbles you can hear | We pack in more gas than a regular soda. Open one on a quiet street and heads turn, ears included. |
| `walk-3` | Stray Light, right | Barely sweet | Just enough sugar to round off the fruit. It never coats your teeth, so the last sip tastes like the first. |

### 4. Ingredients (screen 08)
**Six ingredients and cold water**. Three drawings side by side on black; one per row on a phone.

| Image | Title | Text |
| - | - | - |
| `mix-full-moon` | Black grape and sea salt | Pressed with the skins on, for the dry edge. The salt makes the fruit taste darker. |
| `mix-cat-eyes` | Blackberry and lime | Whole berries, crushed cold. The lime goes in last so it stays loud. |
| `mix-stray-light` | Plum and smoked tea | Ripe plums over black tea dried above a pine fire. That is where the smoke comes from. |

Motion: they light up one after the other. `smoke` rises from the tea.

### 5. Cold (screens 09, 10)
`stream`. A very large **3°C**, then **Colder is better**
*Serve it at 3 °C. Twenty minutes in ice water gets the can there. Below zero it turns to slush, and we like that too.*
Motion: it rests at 3 and drops to −4 as you scroll. It never goes above 3. Frost closes in from the edges. Draw the minus sign: the one in Reggae One looks like an arrow.

### 6. The sip (screen 11)
`sip`. Drawing, name and text share one screen. **Tsumetai**, as large as it fits.
*冷たい is Japanese for cold to the touch. It is a dark fruit soda with hard bubbles and very little sugar. Open it outside, at night, and don’t bother with a glass.*
Motion: the name arrives letter by letter, a drop falls from the lip.

### 7. Flavors (screen 12)
On bone. **Three cans, three nights**. Pick a can on the left, read it on the right.

| | Full Moon | Cat Eyes | Stray Light |
| - | - | - | - |
| Image | `can-full-moon` | `can-cat-eyes` | `can-stray-light` |
| For | For falling asleep | For staying focused | For more energy |
| Mix | Black grape and a pinch of salt | Blackberry and lime | Plum and smoked black tea |
| Short line | Dark, soft and in no hurry. | Sharp, sour and right on target. | Ripe fruit with a smoky kick. |
| Text | The one that sends you to bed. Black grape, a little salt and the quietest bubbles of the three. Drink it slowly, turn off the lamp and let the moon finish the job. | The one for when it has to get done tonight. Lime cuts through first, with the hardest bubbles of the three. Then the blackberry settles, and so do you. | The one that gets you moving. Ripe plum up front, strong black tea underneath, and a thread of smoke that stays after the can is empty. |
| Sweet, Sour, Fizz (of 5) | 2, 1, 1 | 2, 5, 5 | 3, 3, 4 |
| Best hour | Half an hour before bed | 11 pm, with the work half done | 2 am, when the night is just starting |
| Goes with | A heavy blanket | One open tab | Loud music |

### 8. About us (screen 13)
`crate`. **We are the people still awake**
*Tsumetai began with a vending machine on a forest path that nobody remembered plugging in. It was empty, and it was still cold.*
*So we filled it with the soda we wanted to find there. Dark fruit, hard bubbles, and none of the sweetness that wears you out by the second sip.*
*We make three flavors, and no fourth one is coming. The cat was there before us. He does not work here.*
The cat's eyes glow and stay still: no blinking, no pulsing.

### 9. Closing (screen 14)
`walk-1`. **You can’t buy this soda**
*Tsumetai is a made-up brand. Pablo Arguedas imagined it, gave it its look and directed the small team of AI agents that built this page.*
Link: **See how it was made**, to `making-of.html`.

### Footer (screen 15)
`冷たい` in bone, small. The soda: The machine, Flavors, About us, Making of. Follow the maker: GitHub `https://github.com/Muz801`, LinkedIn `https://www.linkedin.com/in/pabloarguedas08`.
*Tsumetai is a fictional product. Concept and direction by Pablo Arguedas.*

## Making of

`making-of.html`, same look, one page, no animation. It is written last: who directed it, the decisions, who is on the team and what each one may touch, what it took and how the reviewers were tested. The numbers of the work come from `node checks/summary.mjs`. There is no reference screen for it.
