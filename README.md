# Zaney Books

Print-interior exporter for the Zaney Sudoku puzzle books on Amazon KDP.
Open it, pick or create a book, hit Export, upload the PDF to KDP.

Everything runs in the browser. Puzzles are dealt on your machine and the PDF is
built there; nothing is uploaded anywhere.

## Deploying

It is a plain static site. **No build step, no framework, no config files** —
that is deliberate, and it is why it deploys reliably:

1. Push this repo to GitHub.
2. Vercel → Add New → Project → import it.
3. Framework Preset **Other**. Leave Build Command, Output Directory and Install
   Command blank.
4. Deploy. The root URL is the tool.

There is no `vercel.json`, no `.vercelignore` and no `package.json` at the root.
Nothing can exclude your files or switch off deployments. `dev/` holds the test
tooling and has its own `package.json`; it is never needed at runtime.

Running it locally is the same site:

```
python3 -m http.server 8777      # then open http://localhost:8777/
```

`file://` will not work — the browser blocks the fetches the page needs.

## Making a book

**Library** lists your books. Click one to select it; the costs panel updates as
you go.

**+ New book** — title, puzzle type, trim size, puzzles per page, then **the
length you want**. Say "402 pages" and it works back to 336 puzzles; say "110
pages" on 8.5 × 11 two-up and it gives you 160, right on the flat-fee ceiling.
Switch **Fit to** if you would rather name a puzzle count directly. A seed range
clear of everything else is picked for you, and the page count, spine and print
cost are shown before you save.

### Trim sizes

| size | category | notes |
|---|---|---|
| 5.06 × 7.81 in | REGULAR | the UK Su Doku title you are benchmarking |
| 5.83 × 8.27 in | REGULAR | A5, commuter size |
| 6 × 9 in | REGULAR | the popular middle ground — only just REGULAR, at the 6.12 × 9 limit |
| 8.5 × 11 in | LARGE | the usual puzzle-book size, and what large print wants |

Each pairs with **1 or 2 puzzles per page**, so there are eight formats. All
eight clear the 5 pt legibility floor; the tightest is 5.06 × 7.81 at two a page,
where solution digits land at 6.4 pt — legible, but small.

There is no 4 × 6 pocket size because KDP does not print one: their smallest
paperback trim is 5 × 8. A5 is the nearest thing.

Adding another size is one row in `KDP_TRIMS` in `core.js`. Nothing else changes.

### Books that get harder as they go

Pick **Gets harder as it goes** and the target is **split across the levels for
you** — 402 pages of killer becomes 112 easy, 112 medium, 112 hard, with the
puzzle numbers each level covers shown beside it. Add or remove levels and it
re-splits; change the target and it re-splits. Override any count by typing over
it, and **Split evenly** puts it back.

The book then climbs: puzzle 1 is easy, puzzle 336 is hard. Every puzzle is
labelled with its level at the top of its page, the running head along the top
edge carries it too, and the front matter gets a page explaining the
arrangement so a reader knows where they are rather than thinking the book is
inconsistent.

### Kids Sudoku

A category of its own, because the gentlest adult level — Coward’s classic, 47
digits already filled in — is still a nine-by-nine grid and still too much for a
young child. Kids Sudoku offers **grid sizes and fill levels instead of
difficulties**, five rungs covering roughly ages 3 to 10:

| Level | Grid | Digits | Filled in | **To find** | Suits |
|---|---|---|---|---|---|
| 4×4 Starter | 16 squares | 1–4 | 11 | **5** | 3–5, with a grown-up |
| 4×4 | 16 squares | 1–4 | 8 | **8** | 4–6 |
| 6×6 Starter | 36 squares | 1–6 | 24 | **12** | 5–7 |
| 6×6 | 36 squares | 1–6 | 18 | **18** | 6–8 |
| 9×9 Easy | 81 squares | 1–9 | 47 | **34** | 8–10 |

Four-by-four is the smallest a sudoku can be — below that there is nothing to
deduce — so "easier than 4×4" means **starting with more of it already filled
in**, not a smaller grid. The first rung leaves five squares to find.

Set a book to **Gets harder as it goes** with one section of each and it climbs
from five squares to a full grid, and the about page tells a parent what is in
each section and roughly who it suits. That is the book most parents are
actually looking for.

Two things are true of every kids puzzle, and both are tested:

* exactly one answer, and
* **reachable without ever guessing** — naked and hidden singles only, no
  chains, nothing to try and rub out. A child who has to guess has been handed
  a broken puzzle.

The 4×4 and 6×6 grids are made by `kids.js`, because the vendored engine only
knows nine-by-nine. It is hash-locked in `kids.lock.json` for the same reason
`engine.js` is: editing it changes every kids puzzle in every book already
printed. Change it on purpose, then re-stamp with `python3 dev/lock-kids.py`.

Each level has an explicit **seed salt** in `KIDS_SALT`. Never reorder or reuse
one: the salt used to be the level’s position in the list, so adding an easier
rung at the front re-dealt every puzzle in every kids book already printed, with
nothing failing to tell you. A test pins the fingerprints.

The 9×9 level is not a second generator — it is the engine’s Coward’s classic
under a friendlier name, which already carries the no-guessing guarantee.

Kids is deliberately left out of the **One of each type** button: a variety book
for grown-ups with 4×4 grids in the middle of it is nobody’s book. It is still
in each section’s own type dropdown if you want to mix it.

Seeds stay one contiguous run — puzzle *i* is always seed `seedStart + i`. The
generator hashes difficulty into the seed, so the same seed at a different level
is a different puzzle, and the band split is part of the book's identity as much
as its range is.

### Same puzzles, different size

Under **Advanced**, "Same puzzles as" makes the new book a second edition of an
existing one: identical puzzles, different trim. Everything else must have a
seed range of its own — the exporter refuses to deal an overlapping one, because
repeated puzzles across your own catalogue get flagged by Amazon and noticed by
reviewers.

### Exporting

**Export PDF** deals the puzzles and builds the interior. Killer books are the
slow ones — 336 grids take a minute or two across the worker pool. Tick **proof
mode** to build only the first 24 pages when you just want to test a KDP upload.

Every interior contains, in order: half title (company, book, volume on three
lines), copyright with the imprint mark, a contents built from the book itself,
**the rules for every kind of sudoku the book holds** — two pages each — a page
about the level, a QR page, the puzzles with page numbers from the first one, a
Solutions divider on a right-hand page, every solution, the cage-combinations
cheat sheet if the book has killer in it, a "more in the series" page and a
closing QR page.

## No repeated puzzles

Repeats across your own catalogue get flagged by Amazon and noticed by readers,
so this is enforced in three places:

* **Across the library.** Every render audits all books against each other, not
  just the one selected, and says so in a green banner. An overlapping seed
  range is refused with the clash named.
* **Inside a book.** After dealing and before a single page is composed, every
  puzzle is fingerprinted by its solution grid, its givens and its cages. If two
  match, the export stops.
* **In the tests.** A real 200-puzzle deal is swept for duplicates, and both
  reference books are checked end to end on every run.

The one deliberate exception is a second edition — "Same puzzles as" under
Advanced — which reuses a book's exact range in a different size on purpose.

Note that the same seed at a different difficulty is a *different puzzle*: the
generator hashes difficulty into the seed. The ledger still refuses overlapping
ranges regardless, which is the conservative call.

## Cover

The **Cover** panel gives the same numbers as
[KDP's cover calculator](https://kdp.amazon.com/cover-calculator), worked out
from the page count this exporter is actually going to produce: full canvas in
inches, centimetres and pixels at 300 dpi, spine width, where the back, spine
and front panels fall, the bleed and safe margins, and the barcode keep-out.

Paper stock is a dropdown, because cream is thicker than white and that changes
the spine and so the whole cover.

**Download cover template** gives a PDF at exactly the full-cover size with the
trim, spine folds, safe areas and barcode zone drawn on it — set your Canva
canvas to the pixel size shown and drop the template underneath as a guide.

These follow KDP's published formulas, but their calculator is what KDP itself
validates against, so check one against it at title setup.

## Where the library lives

The library is stored in your browser, so it survives reloads but is per-browser
and per-device. **Download books.json** writes it out; drop that in the repo root
and commit it, and it becomes the starting library everywhere. **Reset to file**
throws away local changes and reloads `books.json`.

`books.json` is deployed with the site, so anyone with the URL can read it —
seed ranges, unpublished titles, ASINs. `robots.txt` and a noindex meta tag keep
it out of search results, which is as far as a static host goes. Turn on
**Vercel Authentication** in Settings → Deployment Protection; on the Hobby plan
it covers preview URLs but not production, so don't post the link anywhere.

## What the exporter guarantees

* Page size is exactly the trim. No bleed, no crop marks, no oversized pages —
  all three get files rejected.
* The gutter alternates: wide margin on the left for odd pages, right for even.
* Every font is a real embedded subset. jsPDF writes fourteen unembedded base-14
  fonts into every document; a post-pass strips them, because a preflight check
  otherwise sees fourteen non-embedded fonts however carefully you embed yours.
* The solutions divider always lands on a right-hand page, and the total is
  always even.
* Type never drops below 5 pt. If a size and mode combination cannot clear
  that, the export aborts and names it rather than shipping something unreadable.
* **Nothing typeset overlaps anything else typeset**, on any page. Every text
  bounding box in the whole book is checked against every other one. A killer
  cell holds both a cage sum and, on easy books, a given digit; the digits are
  sized and placed to sit in the space the sum leaves.
* **Same seeds and same preset always produce the same bytes**, so a reprint
  years from now matches what is in the shops. `/CreationDate` is a constant,
  `/ID` is a hash of the book identity rather than jsPDF's random one, jsPDF is
  pinned at 2.5.1 in `vendor/`, and the font subset build has its timestamp
  pinned too.

## The puzzle engine

`engine.js` is the generator, copied verbatim out of `zaneysudoku/index.html`
and hash-locked in `engine.lock.json`. **Do not edit it here** — changing it
changes every puzzle in every book you have already printed. The page checks the
hash on load and refuses to export if it has been touched.

```
python3 dev/sync-engine.py --check --from ../zaneysudoku/index.html   # fails on drift
python3 dev/sync-engine.py       --from ../zaneysudoku/index.html   # re-vendor
```

## Tests

```
cd dev && npm install && npm test
```

165 checks: pagination and refusal guards, the page in jsdom, structural PDF
verification including a bounds check of every drawing call against the mirrored
live area, and the site's own solver run over a sample of printed puzzles.
Preset A takes a few minutes because 336 killer grids have to be dealt.

`node dev/kdp-browser-check.js` additionally drives the real page in Chromium and
asserts the downloaded PDF is byte-identical to the one Node builds. It needs
`npm i -D playwright` and a server running on 8777; set `CHROME_PATH` to use a
Chromium already on the machine.
