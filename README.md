# Scope Sheet Builder

A single-page tool for buyers who need to describe a repetitive data task to
freelancers or vendors. You pick the inputs (CSV, spreadsheet, email attachment,
folder of files), the transformation (rename, merge, dedupe, reformat, split),
and the output, and the tool generates a structured scope sheet:

- numbered requirements
- edge cases to confirm
- a data-handling checklist
- acceptance criteria

The sheet can be copied as Markdown, downloaded as a `.md` file, or printed to
PDF, so it can be attached to a job post and compared across bids.

## How to run

Open `index.html` directly in a browser. No server, build step, or network
access is required; everything runs locally from the file system.

## How to test

```
node tests/logic.test.js
```

The test file uses only Node's built-in `assert` module. It prints
`ok - N checks passed` on success and exits non-zero on failure.

## Structure

- `index.html` - page markup
- `assets/styles.css` - styles, including print rules
- `assets/logic.js` - pure functions for validation, requirement generation,
  edge cases, checklists, acceptance criteria, and Markdown export. Exported
  for Node via `module.exports` and attached to `window.ScopeLogic` in the
  browser.
- `assets/app.js` - DOM wiring only; all generation is delegated to `logic.js`
- `tests/logic.test.js` - Node tests for `logic.js`

## Limits

- The generated text is a starting template, not legal or contractual advice.
- Edge cases and checklists are generic; they are not tailored to a specific
  industry, file schema, or compliance regime.
- The tool does not read, validate, or process any actual data files.
- Copy-to-clipboard depends on browser clipboard permissions; the download
  button is a fallback.
- No persistence: refreshing the page clears the form and the generated sheet.
