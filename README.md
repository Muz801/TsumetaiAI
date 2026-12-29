# Tsumetai

The page of a Japanese soda that does not exist. I imagined the brand, directed how it had to look and feel, and led a small team of AI agents to build it.

See it live: [demomzts.netlify.app](https://demomzts.netlify.app/)

![The first screen: a cat on a rock under a tree, looking at a full moon](design/screens/01-hero-desktop.webp)

## My part

I'm Pablo Arguedas. In this project I was in charge of:

- **The concept:** the brand, its night-time world and its drawings, which I made with ChatGPT.
- **The creative direction:** what stayed, what went and when each part was good enough. [DECISIONS.md](DECISIONS.md) has the main calls.
- **The project:** I led the agents stage by stage. Nothing moved on until I approved it.
- **The final changes:** I used the finished page, asked for it to move better and sent it back until it did.

The agents wrote the code, and Claude was my working tool from the plan to the last check. Directing that well is what this project is about.

## The team

| Agent | What it does | What it may write |
| - | - | - |
| Lead | Turns my orders into tasks, delegates, judges the results | The project documents |
| Builder | Structure, styles and behavior | `site/`, except images, libraries and the two motion files |
| Motion | The animation | `site/js/motion.js` and `site/css/motion.css` |
| Reviewer | Tries to break the page in a real browser | Nothing |
| Critic | Compares the page with the brief and the design | Nothing |

The lead, the builder and motion run on Claude Opus 5.6, and the reviewer and the critic on Claude Sonnet 5.6. Their instructions are in `.claude/agents/`.

## How it works

1. I give an order for one stage.
2. The lead splits it into small tasks, each with a way to prove it is done.
3. The builder or motion does the work, and `checks/check.mjs` has to pass.
4. The reviewer tries to break it. Then the critic compares it with the design.
5. What matters goes back to be fixed, three rounds at most.
6. I approve it, or I send it back.

**The limits are code, not advice.** `.claude/hooks/guard.mjs` runs before every action and blocks what is not allowed. It stopped 42 actions during the project.

**The reviewers were tested too.** I ordered a test with a copy of the page that had 10 faults planted on purpose. Both found the 10. [evals/RESULT.md](evals/RESULT.md) has the result and its limits.

## What it took

| Agent | Runs | Minutes | List price |
| - | - | - | - |
| Builder | 22 | 102.7 | $22.65 |
| Motion | 13 | 118.8 | $27.90 |
| Reviewer | 26 | 156.3 | $32.02 |
| Critic | 16 | 41.9 | $7.95 |
| Lead | - | - | $29.89 |
| **Total** | **77** | **419.6** | **$120.41** |

`node checks/summary.mjs` prints it from `log/`. It ran on a subscription, so it was not billed this way. Three reviews that stopped at their limit, about 36 minutes, are in the price and not in the minutes.

## Run it

Plain HTML, CSS and JavaScript, with GSAP for the motion. Nothing to install and no build.

```bash
python3 -m http.server 5230 --bind 127.0.0.1 --directory site
```

Then open `http://127.0.0.1:5230`. To check it, with Node 22 or newer and Chrome, Brave or Edge:

```bash
node checks/check.mjs
```

It opens both pages at six screen sizes, with and without animations, and compares how the main page moves with the values I approved.

## What is in here

- `site/`: the page, and `site/making-of.html` with the story.
- `BRIEF.md` and `DECISIONS.md`: what I asked for and what I decided.
- `design/`: the approved design and the values of the motion.
- `.claude/`: the agents and the code that limits them.
- `checks/`: the automatic check.
- `evals/`: the test of the reviewers. The page in there is **broken on purpose**.
- `log/`: runs, time and tokens of each agent. The working notes and the full reports are not part of this repository.

## Credits

Concept and direction by Pablo Arguedas. Tsumetai is a fictional product.
