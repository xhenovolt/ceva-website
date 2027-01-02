# Adding a block

Staff can rearrange and restyle existing blocks. A new kind of block needs a developer: one file and two lines.

1. In `src/components/blocks/`, export an object with a `label`, a `category` (a key of `CATEGORIES`), `fields` and a `render` function.
2. Add it to `BLOCKS` in `src/components/blocks/index.js`. The key is stored in page data, so never rename it later.
3. Describe it in `ABOUT` in `src/lib/blocks/about.js`: a line that says what it is for, and the shapes of its small drawing. To let staff type a setting straight on the page, name it in `TYPED` there too.

```jsx
export const Notice = {
  label: "Notice",
  category: "main",
  fields: { words: text("Words", { required: true, max: 200 }) },
  render: ({ words, puck }) => <p className="b-notice">{words || <Hint puck={puck}>Write the notice</Hint>}</p>,
};
```

Field kinds are in `src/lib/blocks/fields.js`: `text`, `longText`, `richText`, `link`, `when`, `image`, `file`, `video`, `frame`, `choice`, `toggle`, `percent`, `place`, `map`, `colour`, `free`, `list`, `group`, `slot`, `shared`, `form`. The editor form, server checks, starting values and publishing checks all come from them.

- `render` runs on the server and in the editor, so it cannot use hooks. Put interactive parts in a separate `"use client"` file, as `carousel.jsx` does.
- Leave text settings empty at first and use `Hint` for prompts. Hints never reach visitors.
- For a picture or video, use the ready sets in the same file (`moving`, `shading`) and draw it with `Visual`. Staff then get the same fit, shade and position controls as elsewhere. `lists.jsx` shows how.
- Put styles in `blocks.css` and use only the theme variables (`--c-…`, `--f-…`, `--radius`, `--space`).
- If you change the shape of a block already in use, raise `SCHEMA_VERSION` in `src/lib/blocks/data.js` and add an entry to `UPGRADES`.

`npm test` checks that every block draws with nothing filled in, and that the editor has a description and drawing for it.

## Adding a kind of entry

Add it to `COLLECTIONS` in `src/lib/collections.js`. The admin screens, checks, list block and public page follow from there. The extra field kind `when` holds a date, or a date and time. To show facts such as a place under the title, add a line to `FACTS` in `src/components/blocks/entry-view.jsx`.
