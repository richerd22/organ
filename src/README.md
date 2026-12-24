# The Organ - source

`build.py` turns `content/` (markdown parts, source tables and JSON data) into the static site at the repo root.

    ORGAN_REPORT=src/content ORGAN_OUT=. STRICT=1 python3 src/build.py
    ORGAN_OUT=. python3 src/og.py <source count>

Needs Python 3.12 or newer, `markdown` and `pillow`.
Footnotes are `[^key]` in the parts; keys map to URLs in `content/frag/*-sources.tsv`.
Datasets (`all-organists.json`, `all-songs.json`, `all-organs.json`) become /organists/, /stadium-songs/ and /stadium-organs/, each also published as JSON.
The front page keyboard is in `app.js`: Web Audio oscillators, one per stop, no samples. Three notes going down by step, played twice, gets you ejected.
`about_note.py` adds the footer note and writes /about/. `meta_pixel.py` adds the Deep Dives pixel and the measurement note.
Fonts: Bowlby One, Zilla Slab and Spline Sans Mono, all SIL Open Font License.
