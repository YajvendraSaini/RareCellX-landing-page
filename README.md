# RareCellX — landing page

A static, dependency-free landing page for RareCellX. Dark editorial design with a
lime accent, an animated single-cell embedding, scroll reveals, animated metrics and
a light "Vision" panel for contrast.

## Run it

Open `index.html` directly in a browser, or serve the folder:

```powershell
# from this folder
python -m http.server 5173
# then visit http://localhost:5173
```

No build step, no npm install. Files:

```
index.html    markup + SEO meta + JSON-LD
styles.css    design system, layout, responsive rules
main.js       nav, reveals, counters, ROC animation, canvas cell plot
favicon.svg   favicon
robots.txt    crawler rules + sitemap reference
sitemap.xml   single-page sitemap
```

## Before publishing

These items are intentionally left for the team to confirm:

1. **Team role** — the role in `index.html` is a placeholder:
   - Yajvendra (Nikky) · AI & Product

   Confirm the role and get consent before publishing. Add more people as
   additional `.team-card` articles if the team grows.

2. **Contact email** — the site uses `founder@rarecellx.app` in the CTA.
   Confirm the inbox is monitored before launch.

3. **Demo booking** — every "Request a demo" button is a `<button>` that opens the
   Cal.com element-click popup for `yajvendra-saini-fxwbkx/15min`; it does not
   navigate or open a new tab. To use a different event type, update the
   `data-cal-link` / `data-cal-namespace` attributes on all three buttons. The
   embed script is inline near the end of `index.html`.

4. **Results** — the metrics are shown as the epoch 1 internal evaluation, with a
   "not clinically validated" caveat in the section and footnote. Confirm the test
   donors were fully held out from training. If not, remove the `#results` section
   (and its nav/footer links) until the numbers are re-run.

5. **Explanations and gene highlighting** — confirm the attention-weight highlighting
   and MedGemma summaries work end to end. The copy says attention "surfaces genes
   that drew the model's focus" — avoid implying causation.

6. **Market figures** — 9.5M / 990K / 300M are shown with "rounded public estimates."
   Verify them and replace that line with real source citations.

7. **Model and data terms** — check the usage/licensing terms for Geneformer,
   MedGemma and the HPAP data before a public launch.

8. **Social preview** — `og:image` / `twitter:image` are not set. Add a 1200×630
   image and absolute URLs once the domain is live. Also update `canonical`,
   `og:url`, the JSON-LD URL, `robots.txt` and `sitemap.xml` if the domain
   differs from `rarecellx.com`.

## Notes

- The hero plot is a stylised UMAP-like illustration, not real patient data. It is
  marked as a sample in the gene-attention card.
- Motion respects `prefers-reduced-motion`; the canvas draws a static frame in that
  mode.
- The site is fully responsive and keyboard accessible (skip link, focus states,
  Escape closes the mobile menu).
