# The LaTeX pack for the resume builder

The writing studio typesets resumes with LaTeX in the student's browser, using
[BusyTeX](https://github.com/busytex/busytex) (pdfTeX compiled to WebAssembly). Its own
`texlive-basic` pack is 105 MB; `build.py` copies out only the files the resume template
(`resumeTex` in `packages/shared/src/writing.ts`) uses, about 12 MB.

The files served are in `apps/web/public/latex/`:

- `busytex.js`, `busytex.wasm`, `busytex_pipeline.js`, `busytex_worker.js`: from the BusyTeX
  release `build_wasm_4499aa69fd3cf77ad86a47287d9a5193cf5ad993_7936974349_1`, unchanged.
- `texlive-resume.js` and `texlive-resume.data`: made by `build.py`.

To rebuild the pack after changing the template's packages or fonts:

1. Download `texlive-basic.js` and `texlive-basic.data` from that release into a folder.
2. Add any new LaTeX package folder to the `latex` or `generic` lists in `build.py`.
3. `python3 scripts/latex-pack/build.py <that folder> apps/web/public/latex`
4. Make a resume in the studio and check the PDF.

Only the LaTeX base packages are in the pack (no enumitem, titlesec or xcolor), and the font is
Latin Modern Sans. Text is escaped by `texEscape`, which drops characters the font lacks.
