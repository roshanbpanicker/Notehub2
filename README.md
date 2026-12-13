# Notes Hub

Academic platform for engineering students. Plain HTML, CSS and JavaScript, so there is no build step and no dependencies.
The look follows the "Margin & Marker" theme board.

## Folder structure

```
notes-hub/
├── index.html
├── css/style.css
└── js/
    ├── data.js   <- all content (departments, subjects, modules, calendar, site settings)
    └── app.js    <- router, pages, search, calendar, theme
```

## Run it

Open `index.html` in a browser, or use the VS Code **Live Server** extension (right-click `index.html`, then "Open with Live Server").
Navigation uses `#/` URLs, so it also works when hosted on GitHub Pages or Netlify with no server config.

## Add your own content (js/data.js)

- `SITE.university`: name shown on question-paper cards.
- `SITE.pdfBase`: set it to `'pdfs'` and add files as `pdfs/<dept>/sem<N>/<subject-id>/module-1.pdf`, `syllabus.pdf`, `pyq-2025.pdf`, `model-1.pdf`, `series-1.pdf`. Leave it empty to show a sample PDF.
- `BY_DEPT` / `COMMON`: subjects per department and semester.
- `LIB`: real module and topic lists, plus formulas and definitions. Subjects not listed there get generic placeholder modules.
- `EVENTS`: calendar exam dates and holidays (sample dates).
- `SITE.email`, `SITE.github`, `SITE.linkedin`: footer and contact links.

## Shortcuts

`/` or `Ctrl/Cmd + K` opens search. `Esc` closes it.
