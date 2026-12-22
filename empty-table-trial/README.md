# Empty table trial: the brochure on an empty inked table

- `index.html`: the page and the text of all six brochure panels
- `table.css`: the drawing's place and size, and the brochure's place on the table (settings at the top)
- `table.js`: picking the brochure up and putting it back
- `art/table.svg`: the drawing. Every object is a named group, so it can be edited in Figma or Illustrator
- `tools/draw_table.py`: draws `table.svg`. The table colour is at the top. It prints the numbers `table.css` needs to lay the brochure flat. Running it again replaces edits made to the SVG by hand
- `trifold.css`, `trifold.js`: the brochure itself, same as in `../tldr`

After editing a file, raise its `?v=` number in `index.html` so browsers load the new version.

Folding based on [css-trifold](https://github.com/jtepp/css-trifold) by jtepp.

## The brochure on the table

It rests folded, with the cover slightly lifted so the sheets inside show.
Change `--ajar` in `table.css` to lift the cover more or less, and `size` at the bottom of
`tools/draw_table.py` for a bigger or smaller brochure (then copy the printed numbers into `table.css`).
