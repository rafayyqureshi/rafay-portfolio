# Muhammad Rafay Qureshi — Software Engineering Portfolio

**Full-stack development · AI integrations · Responsive interfaces**

A dark, responsive portfolio that brings website previews, project details and interactive frontend concepts into one clear browsing experience.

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
