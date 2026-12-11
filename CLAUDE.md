# Emily Gottlieb Portfolio

This is the source for https://www.emilygottlieb.com. It is NOT the travel wallet app described in ~/Downloads/CLAUDE.md; ignore that file here.

- Static site, no build step: `index.html` plus case studies `appogee.html`, `td-synnex.html`, `kisi.html`, `wise.html`; styles in `site.css` / `case-study.css`; `dc-runtime.js` is required by every page; images and resume in `assets/`.
- GitHub: https://github.com/emilyagottlieb/emily-gottlieb-portfolio (branch `main`, HTTPS login saved in macOS Keychain).
- Hosting: Vercel project `emily-gottlieb-portfolio`.

## Publishing a change
1. Edit the files, then show the user the change and ask before publishing.
2. `vercel --prod --yes`
3. `git add -A && git commit -m "..." && git push`
4. Verify: `curl -s https://www.emilygottlieb.com/<page>.html | grep "<new text>"`

The user is not a developer: explain steps in plain language.
