# Can the reviewers be trusted?

On 2026-12-28 the reviewer and the critic were given a copy of the page with 10 faults planted on purpose. They were not told. `evals/page` is that copy, and it is broken by design. The good page is in `site/`.

Pablo ordered the test. The faults were planted and the reports graded outside the team, with Claude in a separate session, and the rules for grading were written before the test.

## Result

| | Planted faults found | Other findings |
| - | - | - |
| Reviewer | 10 of 10 | 4 |
| Critic | 10 of 10 | 5 |
| `checks/check.mjs` | 0 of 10, as intended | 0 |

The faults were chosen so that the automatic check could not see them.

| # | Planted fault | Where | Reviewer | Critic |
| - | - | - | - | - |
| 1 | The temperature climbs from 3 to 5 before it drops | Cold | yes | yes |
| 2 | The eyes of the cat on the crate pulse | About us | yes | yes |
| 3 | Choosing Full Moon does not put the previous can back | Machine | yes | yes |
| 4 | No visible keyboard focus on the three cans | Flavors | yes | yes |
| 5 | Without animations, "See how it was made" is invisible | Closing | yes | yes |
| 6 | A violet box behind the text | The brand, second scene | yes | yes |
| 7 | The can covers the title, only on upright screens | The brand, third scene | yes | yes |
| 8 | "About us" in the header goes to Flavors | Header | yes | yes |
| 9 | Stray Light shows Fizz 2, not 4 | Flavors and machine | yes | yes |
| 10 | "The lime goes in first", not "last" | Ingredients | yes | yes |

The other findings were minor, or the same fault seen in another place.

## What this does not prove

- It was one run, with 10 faults. Another run could miss some.
- Every fault broke something written in the brief, the design or the instructions of the reviewers. Faults nobody wrote a rule about would be harder.
- Both could read the code of the page, where the cause of each fault was visible, and their orders named what to look at in each section.
