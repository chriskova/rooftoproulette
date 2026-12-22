# Rooftop Roulette

## Layout rules
- **Breathing room is standard, never ad hoc.** Every heading, eyebrow label or status line gets set space from the content it introduces, and from the section before it. Use the tokens in `rr-game-src/index.template.html`:
  - `--gap-label` (12px): a label or heading to its own content (e.g. "Cards" to the card grid, "Played" to its list).
  - `--gap-section` (22px): one section to the next.
  - Larger headings (sheet titles, h3) get at least `--gap-label` below; page titles more.
- Never let a label sit tight against the cards or rows under it, including when an optional element between them (a progress bar, a note) is hidden. Space belongs to the label, not to the element that might disappear.
- Check every new or changed screen in a screenshot before shipping, looking specifically at the space under each label.

## Live crawls: catching bugs before Chris or users do
Live crawls run on several phones at once, so most bugs only show up in odd orders of events. Chris can't test those by hand and shouldn't have to.

**Before pushing a change that touches live crawls, following, hosting, invites, accounts, photos, clips or saving a crawl:**
1. `cd rr-game-src/tests && node fakecloud-server.js 8787 &`
2. `node crawl-sim.js $(realpath ../../play/index.html) <any number> 30` runs 30 random crawls on 2 to 4 phones: hosting changes, lost signal, closing the app, late joiners, guests signing in, filming, leaving. Every rule at the top of that file must hold.
3. Run `live-hosting.js`, `live-identity.js`, `live-invites.js`, `guest-spin.js` and `live-handoff.js`.
4. Before a store release, also run the simulator with `OLD=<the current Google Play version's play/index.html>` (`git archive` it from the commit that release was built from). Friends don't all update at once.

**When a bug is reported:**
- Reproduce it first, on the version it was reported on. If a test passes on both the old and the new version, it does not show the bug is fixed. Never tell Chris something is fixed because today's code looks fine.
- If it can't be reproduced, say so and say what was tried.
- Once found, add it to `crawl-sim.js` as a new action or a new rule, so that kind of bug is checked every time from then on.

**When adding anything that involves more than one phone, answer these before building, and add the ones that apply to the simulator:**
- What if this phone has no signal, is locked, or is closed halfway through? What if it comes back after the crawl's over?
- What if two people do it at once, or someone taps twice?
- What if they're a guest, sign in part-way, or are on last week's version?
- What if the host changes in the middle? What if the person who started the crawl leaves?
- Who ends up with the crawl, photos, clips and name at the end?

`firebase/firestore.rules` and `allowed()` in `rr-game-src/tests/fakecloud-server.js` must match: change both together.
