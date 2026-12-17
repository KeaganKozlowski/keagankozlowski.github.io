# koz.ski

Keagan Kozlowski's personal site: portfolio, terminal, ski game and about 19 hidden achievements.

It's a static site with no frameworks and no build step. It runs on GitHub Pages and works on phones, tablets and desktops.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page structure |
| `styles.css` | All styling, including light and dark themes and accent colours |
| `data.js` | **All the content.** Projects, skills, bio, links, email, CV |
| `theme.js` | Light/dark mode and accent colours |
| `main.js` | Achievements, toasts, projects list, filters, About section, command palette, Konami code |
| `terminal.js` | The `kzsh` terminal and all of its commands |
| `game.js` | The Arcade: Slope (ski game) and Commit clicker |
| `effects.js` | Snow and confetti |
| `404.html` | Custom "page not found" page (GitHub Pages uses it automatically) |
| `favicon.svg`, `icon-512.png`, `og-image.png`, `site.webmanifest` | Icons and the image shown when the link is shared |
| `robots.txt`, `sitemap.xml` | Help search engines find the site |

## Common changes

- **Add a project:** add an object to `projects` in `data.js`. Add `links` to show "Source code" or "Live demo" buttons.
- **Add your CV:** put the PDF in the repo and set `cv: 'Keagan-Kozlowski-CV.pdf'` in `data.js`. The download buttons appear automatically.
- **Add experience:** fill in `experience` in `data.js` and an Experience row appears in About.
- **Add a terminal command:** add an entry to `COMMANDS` in `terminal.js`. Set `hidden: true` to keep it out of `help`.
- **Add an achievement:** add it to `ACHIEVEMENTS` in `main.js`, then call `KOZ.achievements.unlock('your-id')` wherever it should trigger.

## Run it locally

Any static server works:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Shortcuts and secrets

- `Ctrl K` / `⌘ K` opens the command palette.
- Type `help` in the terminal. Some commands aren't listed.
- There's a Konami code. On a phone, the logo is ticklish.