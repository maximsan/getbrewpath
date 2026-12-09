# BrewPath site glossary

The words the site's copy, code and docs share. Terms the app also uses keep
the app's meaning; the app's own glossary is `GLOSSARY.md` in the
[brewpath repo](https://github.com/maximsan/brewpath).

**Foundations** — the paid course: every module past the free lessons, the
full dictionary, unlimited saved terms and visual guides, and the Studio.
_Avoid_: Plus, BrewPath Plus, Premium

**Free lessons** — the lessons at the start of Beans that anyone can take
without Foundations, and replay forever. The app sets which ones (ADR-0007 in
the app repo).
_Avoid_: free module, preview lessons (the app's internal name), in site copy

**Daily limit** — how many learning or practice activities a day the app allows
without Foundations, including lessons, games and flashcard reviews. The app
sets it.
_Avoid_: daily activity allowance (the app's name), in site copy

**Coffee Card** — a collectible card. A lesson's card is earned by finishing
that lesson with a perfect score. Each module also awards one card, its
Module Reward. Example: _The Coffee Cherry_.

**Coffee Challenge** — a short real-world task with coffee, such as brewing one
coffee at two ratios and comparing the cups. A module is complete only when its
challenges are done. A challenge done within its time window counts as
complete. If time runs out, it can be started again.
_Avoid_: brew challenge

**Module Reward** — the Coffee Card a whole module awards, earned when every
lesson in the module has a perfect score and its Coffee Challenges are
complete. Its title can contain "Field Guide", e.g. _Beans Field Guide_.
_Avoid_: Field Guide, as the name for the kind of card

**Card collection** — the app screen listing every Coffee Card a learner has
earned.
_Avoid_: deck, in copy

**Coming-soon page** — the page a browser shows when a shared Coffee Card link
can't open the app, before BrewPath is on the App Store. Each card has
its own address, such as `/coming-soon/c1` for the card with id `c1`.
`/coming-soon` alone shows the page without a card.

**Practice game** — a short game in the app that quizzes what one lesson
taught. Example: _Fix the cup_.
_Avoid_: mini-game (the app's internal name), in site copy

**Lesson demo** — the interactive sample lesson on the home page, shown in a
phone frame.

**Mood** — one of the two colour themes. Cupping is light; Dark Roast is dark.
Every colour has a value for each.
_Avoid_: theme, in copy

**Roasty** — the coffee-bean mascot.

**Roasty moment** — one of Roasty's short animations, such as the cheer for a
right answer or dozing off. On the home page, visitors play one by tapping
him or a moment's button.

**Selling model** — how Foundations is sold: once for good (one-time), as a
monthly or yearly subscription, or both, the learner's choice (hybrid). The
app picks it per learner, so the site never names one.
_Avoid_: pricing arm, monetization model (the app's code names)

**Share image** — the picture a link to the site shows when it is shared in a
chat or social app. A Coffee Card page has its own, showing that card.
_Avoid_: share preview, OG image

**Language prefix** — the language code at the start of an address, such as
`/en` in `/en/terms`. Addresses in the default language, English, carry none:
`/en/terms` redirects to `/terms`.

**Website privacy page** — the site's own privacy notice, covering visit
counting. The app's notice is the Privacy Policy.
_Avoid_: privacy policy, when the website page is meant
