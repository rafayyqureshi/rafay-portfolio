# Muhammad Rafay Qureshi — Software Engineering Portfolio

**Full-stack development · AI integrations · Responsive interfaces**

A dark, responsive portfolio that brings website previews, project details and interactive frontend concepts into one clear browsing experience.

## [Live Lab](https://rafay-qureshi-studio.netlify.app/#live-lab)

Ten browser tools with individual public repositories. Run one deterministic example per product in the portfolio, or clone a product and run its full test suite with Node.js 22. The checks run locally and are independent of hosting availability. Embedded demos and card images use the copies deployed under `/live/` on the studio website. Each product also has a separate Netlify address.

| Product | Domain | Source | Tests |
| --- | --- | --- | ---: |
| [Prism Score](https://prism-score-rafay.netlify.app/) | Photo sonification | [GitHub](https://github.com/rafayyqureshi/prism-score) | 15 |
| [TapTrace](https://taptrace-rafay.netlify.app/) | Rhythm retrieval | [GitHub](https://github.com/rafayyqureshi/taptrace) | 11 |
| [Inkshift](https://inkshift-rafay.netlify.app/) | Model explanations | [GitHub](https://github.com/rafayyqureshi/inkshift) | 10 |
| [BolBridge](https://bolbridge-rafay.netlify.app/) | Bilingual triage | [GitHub](https://github.com/rafayyqureshi/bolbridge) | 11 |
| [Rover Rescue](https://rover-rescue-rafay.netlify.app/) | Robot planning | [GitHub](https://github.com/rafayyqureshi/rover-rescue) | 10 |
| [Flipfield](https://flipfield-rafay.netlify.app/) | Counterfactual search | [GitHub](https://github.com/rafayyqureshi/flipfield) | 8 |
| [Parcel Rescue](https://parcel-rescue-rafay.netlify.app/) | Dynamic dispatch | [GitHub](https://github.com/rafayyqureshi/parcel-rescue) | 7 |
| [Clausewake](https://clausewake-rafay.netlify.app/) | Revision alignment | [GitHub](https://github.com/rafayyqureshi/clausewake) | 13 |
| [Bufferline](https://bufferline-rafay.netlify.app/) | Demand simulation | [GitHub](https://github.com/rafayyqureshi/bufferline) | 17 |
| [Shiftglass](https://shiftglass-rafay.netlify.app/) | Cohort attribution | [GitHub](https://github.com/rafayyqureshi/shiftglass) | 8 |

The Inkshift check uses a derived classifier and a single UCI Optical Recognition of Handwritten Digits sample. [Attribution and license](https://github.com/rafayyqureshi/inkshift/blob/main/web/DATA-CREDITS.txt).

### Rebuild the portfolio

Serve the repository directly for a quick preview using the hosted demo frames. For a complete deployment, run `python3 build.py` on Python 3.10 or newer with internet access. This fetches ten pinned public web directories and their cover images into `dist/live`. Serve the resulting `dist` directory from the site root. Set the optional `STUDIO_PUBLIC_EMAIL` environment variable only to an address intended to appear on the published site. With no value, the primary contact uses GitHub.

The Live Lab checks run the bundled core routines against deterministic fixtures. The browser renders a fresh demo when the visitor opens the preview. Direct product URLs open standalone Netlify projects. [Browse the complete collection](https://curious-machines-rafay.netlify.app/).

## Website previews

| Creventa | Kokobeo | BuyCondo.sg |
| --- | --- | --- |
| [![Creventa website capture](assets/projects/creventa.webp)](https://creventa.com/) | [![Kokobeo website capture](assets/projects/kokobeo.webp)](https://kokobeo.com/) | [![BuyCondo.sg website capture](assets/projects/buycondo.webp)](https://buycondo.sg/) |

These are current public-site captures. Live sites may include subsequent changes by other contributors. Their underlying client source code is not included.

## Interactive concepts

| Project | Working interactions | Source |
| --- | --- | --- |
| Aether | Template-based writing, tone controls and clipboard export | [Standalone repository](https://github.com/rafayyqureshi/aether-writing-studio) |
| Kanso | Product filters, bag quantities and totals | [Standalone repository](https://github.com/rafayyqureshi/kanso-storefront) |
| Pulse | Reporting periods, charts and subscription search | [Standalone repository](https://github.com/rafayyqureshi/pulse-analytics) |
| Haven | Property filters and saved sample homes | [Standalone repository](https://github.com/rafayyqureshi/haven-property-search) |
| Flowboard | Create tasks and move work through a Kanban board | [Standalone repository](https://github.com/rafayyqureshi/flowboard-workspace) |
| Context | Browser-local search across sample knowledge sources | Project dialog in this portfolio |
| Forma | Browser-local commerce reporting controls | Project dialog in this portfolio |

All seven are original frontend concepts. They use sample content; they do not process payments or send live AI requests.

## Run locally

~~~bash
python -m http.server 8000
~~~

Open http://localhost:8000. The site has no build step and requires no API key or package installation.

## Interface details

- Clear service descriptions and readable typography.
- Project filters, screenshot previews and keyboard-accessible dialogs.
- Responsive navigation and layouts.
- Reduced-motion support.
- A professional portrait and consistent project imagery.

## Code map

| Path | Purpose |
| --- | --- |
| index.html | Page structure and content |
| styles.css, dark.css, clarity.css | Base styles, dark theme and readability refinements |
| app.js | Navigation, project filtering and dialog behavior |
| projects.js | Project information and preview references |
| site-config.js | Public contact and canonical-URL configuration |
| demos/ | Standalone concept pages and shared interaction assets |
| assets/projects/ | Real website captures and concept screenshots |

Contact details can be configured in site-config.js. Keep private credentials out of client-side code.

[GitHub profile](https://github.com/rafayyqureshi)
