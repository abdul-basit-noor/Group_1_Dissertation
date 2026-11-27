# The Constitutional Atlas

An interactive, responsive 3D tour of the LL.B. dissertation **"Constitutional Protection of Fundamental Rights in Pakistan: A Critical Evaluation of Judicial Enforcement, Institutional Effectiveness and Emerging Constitutional Developments"** (Group 1, Luqman College of Law, D.I. Khan).

Eleven scroll "slides", each with its own 3D scene (Three.js) and interactive panels: Articles 8–28 as 24 clickable pillars, the court tiers and Articles 175E/175F, a 9-node case-law helix, the institutions-and-treaties network, six contemporary challenges, findings, and all 21 recommendations.

## Publish on GitHub Pages (2 minutes)

1. Create a new GitHub repository (e.g. `constitutional-atlas`) and upload **everything in this folder** (`index.html`, `assets/`, `src/`, `package.json`, `.nojekyll`).
2. Go to **Settings → Pages**.
3. Under *Build and deployment*, choose **Deploy from a branch**, select `main` and `/ (root)`, then **Save**.
4. After a minute your site is live at `https://<your-username>.github.io/constitutional-atlas/`.

No build step or external CDN is needed: Three.js is already bundled into `assets/app.js`.

## Edit the content

- Static text lives in `index.html`; interactive content (articles, cases, treaties, recommendations…) lives in `src/data.js`.
- 3D scenes and interactions live in `src/main.js`; styling in `assets/style.css`.
- After editing `src/`, rebuild the bundle:

```bash
npm install
npm run build
```

Preview locally with `npm run dev` and open http://localhost:8000.

## Controls

Scroll, use the right-hand dots, the **Chapters** menu, or the ← / → keys. **Auto-tour** plays the whole tour and stops as soon as you scroll. Tap pillars, helix nodes and challenge nodes directly in the 3D scene.

## Notes

- Respects `prefers-reduced-motion`; works on touch devices; falls back to the plain readable page if WebGL is unavailable.
- This is an educational summary, not legal advice. Citations and footnotes are in the full dissertation.
- Built with [Three.js](https://threejs.org) (MIT licence).
