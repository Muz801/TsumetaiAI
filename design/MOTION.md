# Requested changes: motion

Pablo tried the finished page and asked for these changes. The exact values were worked out with Claude. For the main page they win over `DESIGN.md`, the brief and earlier decisions wherever they disagree. The structure stays: same HTML, files and class names. A piece marked *new* does not exist yet.

`checks/expected.json` has the place, size and opacity of every piece at each quarter of a screen of scroll, at 1440 x 820 and 390 x 780, and at each tenth of a second of what plays on a click. `node checks/check.mjs` lists what differs and the value it must have.

GSAP with ScrollTrigger and SplitText, for everything that follows the scroll or a click. `scrub: .5` and `ease: none` unless a line says otherwise. In a scrubbed timeline, *at* and *for* are positions and durations on it. Below, `.art` is the drawing of the section named. Percent moves are of the piece itself. Upright means up to 760 px wide, or up to 1100 px and portrait.

## Places and sizes

`--side` is `clamp(20px, 5vw, 84px)`. Every `.art` is `max(100% of the width, height x 1.7768)` wide and covers its scene; `fx` is the horizontal focus, `fy` the vertical one, .5 when not given: `left = (scene width - art width) * fx`. On upright screens the drawing covers only the first `ph` of the height.

| Piece | Wide | Upright |
| - | - | - |
| Hero | fy .6. h1 `clamp(64px, 11vw, 190px)`, line height .95, spacing -.02em. Line `clamp(19px, 1.9vw, 28px)`, 10px under it. Right, bottom `clamp(28px, 6vh, 64px)`, text to the right | fx .49, ph 74%. h1 19.5vw. Left, bottom 9% |
| Machine | fx .62. Copy centered in height, `min(43%, 640px)` wide. h2 `clamp(34px, 4.3vw, 68px)`. Text `clamp(17px, 1.4vw, 21px)`, max 27em, margins 16px and 24px. Buttons 11px 18px. Choice 30px under them, at least 232px high | fx .86, ph 54%. Copy at 47%. h2 `clamp(31px, 6vw, 54px)`. Text `clamp(16px, 2.3vw, 20px)`. Buttons in three equal columns |
| Brand | fx .5, .53, .52. Can 66% of the height, 7% from the bottom, 9% from its side, turned 7 degrees outward by CSS. Copy `min(40%, 620px)` wide, bottom `clamp(32px, 8vh, 80px)`, on the side away from the can. h2 `clamp(38px, 5.2vw, 84px)`. Text `clamp(17px, 1.4vw, 21px)`, 16px under it | Can 34% of the height, 11% from the top, 7% from the right |
| Ingredients | Padding `clamp(64px, 8vw, 120px)` above and below. h2 `clamp(36px, 5vw, 78px)`, max 14em. Columns 574 : 544 : 554 with no gap, 4vw up under the title. Words 3vw up over the drawing, `--side` from the left of their column. h3 `clamp(24px, 2.2vw, 34px)` | One column, 34px gap. Drawing in a box of 1 : 1.22, aligned to its bottom |
| Cold | fx .35. Copy right, centered in height, `min(38%, 560px)` wide. Degrees `clamp(110px, 15vw, 260px)`, line height .86. h2 `clamp(34px, 3.8vw, 62px)`, 22px under. Text 14px under | fx .15, ph 70%. Copy at 61%. Degrees `min(27vw, 15% of the height)` |
| Sip | One screen, at least 600px: the drawing takes what the words leave, fy .25. Words in a row, 3.2vw up over the drawing, bottom `clamp(28px, 5vh, 52px)`. Name `clamp(60px, 10vw, 180px)`. Text `clamp(18px, 1.5vw, 23px)`, max 34em | One column, 16px gap, 9vw up. Name 19.5vw |
| Flavors | Padding `clamp(64px, 8vw, 120px)` and `--side`. Columns 6 : 5, gap `clamp(28px, 5vw, 90px)`. Cans at `scale: .82` from the bottom, the chosen one 1, .87 on hover, in .35s. Max height 64vh. Name `clamp(38px, 4.4vw, 70px)`. **Cat Eyes is the one chosen at the start** | One column |
| About us | fx .62. Copy centered in height, `min(41%, 600px)` wide. h2 `clamp(34px, 3.9vw, 64px)`. Text `clamp(17px, 1.35vw, 20px)` | fx .84, ph 56%. Copy at 47% |
| Closing | Drawing covers the screen, focus 51% 50%. Copy at the bottom, `clamp(48px, 7vw, 96px)` from it, max 41vw. Text `clamp(18px, 1.5vw, 22px)` | Drawing 66% of the height. Copy from 63% |

## 1. Opening: 3.3 screens, sticky

Hero and machine share one sticky screen. Scrub over the whole section.

| Piece | Change | At | For | Ease |
| - | - | - | - | - |
| Hero title and line | up 70px, gone | .02 | .16 | |
| Hero `.art`, from 66.2% 31.3% | scale 4.2, moving so that the moon ends on the middle of the machine's window | 0 | .42 | power2.in |
| `.flash`, *new*: covers the screen, radial light at 72% 42% (50% 26% upright): #f0dcf5, #c06cf0 26%, #5b1585 62%, #1d0630 | opacity 1 | .29 | .13 | power1.in |
| Hero off, machine on | at once | .42 | | |
| Machine `.art`, from 72.7% 41% | scale 3 to 1 | .42 | .3 | power2.out |
| `.flash` | opacity 0 | .43 | .17 | |
| Machine copy, as one piece | opacity 0 to 1 | .58 | .1 | |
| Rest | | .7 | .3 | |

## 2. Choosing a can

**The can falls inside the window, behind the front of the machine.** `.machine-window` and `.machine-tray` cut what is inside them (`overflow: hidden`). Nothing flies over the drawing. Times in seconds.

| Piece | Change | At | For | Ease |
| - | - | - | - | - |
| Image of the chosen slot | down 125%, turns -9, 6 or 9 degrees (first, second, third), then hidden | 0 | .42 | power2.in |
| Slot of the can before | from opacity 0 and scale .86 to 1 | .1 | .45 | power2.out |
| Can in the tray, 31% of its width, centered | hidden until .5, then from -130% up and 40 degrees to lying at 90 | .5 | .55 | bounce.out |
| Whole machine drawing with its lights | 5px to the side and back, six times .05 | .42 | .3 | none |
| Window glow | scale 1.25 and back | 0 | .24 | |
| Name, use, mix and meters | up from 18px, opacity 0 to 1, one every .07 | .3 | .5 | power3.out |
| Filled parts of the meters | grow from the left, one every .03 | .6 | .25 | power2.out |

A new choice finishes the one before at once.

## 3. The brand: 4.3 screens, sticky

It comes in by plain scroll, with no circle. When its top reaches 45% of the screen, by themselves: the first can comes from 420px below (1s, `back.out(1.2)`), and each word of the title and the text from 60px below, one every .07 (.7s, power3.out).

Scrubbed over the section. Scenes start at 0, .34 and .67 and end at the next one, or at 1. S is the start of the scene and E its end.

| Piece | Change | At | For | Ease |
| - | - | - | - | - |
| First `.art`, from 52% 60% | scale 1 to 1.16 | 0 | .42 | |
| Second and third `.brand-scene` | `clip-path` from `circle(0% at 52% 58%)` to `circle(130% at 52% 58%)`, over the scene before, its can included | S - .06 | .13 | power2.in |
| Their `.art`, from 52% 60% | scale 1.16 to 1 | S - .06 | .16 | power2.out |
| Their `.art` again | to 1.16 | S + .1 | E - S - .02 the second, E - S - .1 the third | |
| Their title, word by word | from 60px below, 6 degrees, hidden; one every .008 | S + .05 | .05 | power3.out |
| Their text | from 30px below, hidden | S + .1 | .05 | |
| Their can | from 135% below and 26 degrees to 0 and 7 (negative for the can on the left) | S + .03 | .11 | power3.out |
| Every can, until the scene ends | up 7%, to 2 degrees (negative on the left) | S + .14, the first at 0 | E - S - .14, the first E | |
| Copy of the first and second | up 60px, gone | E - .13 | .06 | |

The two eyes of the second and third pulse: opacity .7 to 1 and scale 1 to 1.45, 1.1s, back and forth, sine.inOut. Each eye is 2.3% of the drawing wide.

## 4. Ingredients: not pinned

Title from 50px below, .8s, power3.out, when it reaches 70% of the screen. Drawings from opacity .12 to 1, .9s, power2.inOut, one every .45s, when the row reaches 62%; upright each one on its own. Their words from 30px below, .6s, one every .1, .3s after their drawing.

Smoke, one copy, every 6s: from 7% below, 2% left and .94 wide to 9% above, 4% right and 1.12 wide. Opacity 0 to .85 in 2.4s, and to 0 in 2.6s from 3.4s. It fades towards its edges (`radial-gradient(closest-side, #000 40%, transparent)`).

## 5. Cold: 2.3 screens, sticky

Scrub over the section: degrees 3 to -4 at .1 for .7, rounded; `.frost` opacity 0 to 1 at 0 for .8 (from clear at 52% of the way out to `rgb(214 170 245 / .5)`); `.art` from 32% 60%, scale 1.2 to 1, at 0 for .9; rest until 1. The eyes of the can pulse as in the brand. A second copy of the drawing over the water, *new*, blended with `screen`, moves .7% to each side with opacity .15 to .6, 1.7s, sine.inOut, cut to `polygon(62% 66%, 100% 62%, 100% 100%, 16% 100%, 20% 88%, 54% 82%)`.

## 6. The sip: one screen, not pinned

- `.art`, from 55% 35%, scale 1.14 to 1 from the moment the section comes in until it fills the screen, scrubbed.
- When its top reaches 35%: the name, letter by letter from 70% below and 10 degrees, one every .05, .7s, `back.out(1.7)`. The text word by word from 12px below, one every .035, .35s, after .5s.
- `.sip-drop`, .8% of the drawing wide, 1 : 1.7, bone with an ink outline: it grows on the lip from .3 to 1 in .9s, falls **40% of the height of the scene** in .75s (power2.in), fades in the last .1s, and starts again after 1.4s.

## 7. Flavors

- When the picker reaches 78%: the cans from 130px below and -8, 0 and 8 degrees, one every .1, .9s, `back.out(1.4)`.
- On every choice: the chosen can **trembles from side to side**, from -5 degrees to 0 around its foot, .9s, `elastic.out(1.1, .3)`. The parts of the panel come from 22px below, one every .05, .45s, power3.out. The filled meters grow from the left, one every .04, .3s, after .2s.

## 8. About us and closing

- About us: `.art`, from 70% 45%, scale 1.12 to 1 while the section comes in, scrubbed. Its words from 36px below, one every .12, .7s, power3.out, when it reaches 45%. The eyes of the cat do not pulse.
- Closing: the drawing scales 1.15 to 1 from the moment it comes in until its end reaches the bottom, scrubbed.

## The air

Only while their section is on screen. Lanterns, window glow and the light on the ground flicker: opacity to a random .55 to 1 in a random .18 to .8s, over and over. Two layers of mist cross in opposite directions in the machine (9% in 17s, 7% in 23s) and the brand (10% in 15s, 8% in 21s), and one in About us (9% in 18s), back and forth. Leaves fall turning and drifting left: 5 in the machine, 7 in the brand down to 55% of its height; 9s the first and 1.7s more each next one.

With animations turned off none of this runs, and everything can be read and used.
