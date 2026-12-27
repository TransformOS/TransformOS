# TransformOS: how the site is built

Live site: **transformos.co.uk** (Netlify project `meek-hotteok-2a447f`, team TransformOS).
Deploys automatically from the `main` branch of this repo. Everything Netlify publishes lives in the `transformos v8` folder.
`_archive/` sits outside that folder, so nothing in it is published.

Last tidied: October 2026.

## Pages (`transformos v8/`)

| Page | Who uses it | What it does |
|---|---|---|
| `index.html` | Public | Homepage: free snapshot button, what each stage gives, five products with their prices |
| `transformos.html` | Public | TransformOS: free snapshot, diagnostic, business case, worked example |
| `enterprise-transformation.html` | Public | Enterprise Transformation (consultancy) |
| `investment-readiness.html` | Public | Investment Readiness |
| `exit-readiness.html` | Public | Exit Readiness |
| `board-simulation.html` | Public | Board Simulation & Sandbox |
| `snapshot.html` | Public | Free Business Snapshot: business details, optional documents and 12 questions |
| `contact.html` | Public | Request a briefing form (enquiries for every product) |
| `privacy.html` | Public | Privacy notice (draft) |
| `gate.html` | Client | Enter access code |
| `intake.html` | Client | Organisation profile + document upload |
| `login.html` | Client | Register (with access code) / log in |
| `portal.html` | Client | Client dashboard of their 8 stages |
| `stage.html` | Client | View / run a single stage |
| `workspace.html` | Kris (operator) | Run stages, run model sets, ask questions, publish portal |
| `clients/index.html` | Client | Enter portal code. `SNAP-` codes open `home.html`; all others open `portal.html` |
| `clients/home.html` | Client | One client's portal: snapshot, journey, start the diagnostic |
| `clients/all.html` | Kris (operator) | Every client A to Z, with stage, next step and private notes |
| `clients/review.html` | Kris (operator) | Read, correct and approve one snapshot before the company sees it |
| `clients/portal.html` | Client | Finished, published client portal |
| `clients/bif/index.html` | Business in Focus | Bespoke client report page |

The public pages share `site.css` (all styles), `site.js` (menu, contact form) and `assets/` (logo). `snapshot-result.js` holds the snapshot questions, scoring and the scores page shown while the report is written, and `snapshot.js` runs the form; `examples.js` holds the made-up worked example. The menu and footer are repeated in each public page, so a menu change must be made in all nine.

## The snapshot report (`transformos v8/report/`)

`report.js` turns one set of data into the report, and `report.css` is its design. The website and any report made by hand use the same two files. `example.js` is the made-up example, and shows the shape of the data. The layout is the one Kris chose on 27 December 2026: the cover, two Snapshot pages (what was found and what is at stake, then the report in brief, where each part links to its page), and a page for each part.

There are two ways to make one:

1. **On the website.** The client fills in `snapshot.html`. `snapshot-background.mjs` looks up what is happening in their sector (told only the sector, and kept for 14 days), then writes the report from their answers and documents. The report then waits in the client list until Kris approves it in `clients/review.html`; until then the server does not send it to the company. A `snapshot-check` form submission tells Kris one is waiting. After approval, the page prepares the email to the company for Kris to send.
2. **By hand, for a listed company.** Put published facts into a data file shaped like `example.js`, with `basis: 'published'`, then run `node report/build.cjs data.cjs output-folder`. It makes a web page and a PDF, and prints how much space is left on each page. A listed company can also have its own charts (`panels`), its own page titles, `[4]` in the text to cite source 4, and `figures.outlook`, which compares two margins on the same sales when the company's guidance says more than its trend. Kris checks every figure before it is sent. It also writes `snapshot.json`: add that in the client list and approve it, and the company has its own portal page, which the links in the PDF open.

**Documents** a company uploads are kept with its record in the client list, as a library that only Kris can open; the company's portal page never shows them. They and the snapshot are deleted after 12 months, unless Kris has moved the client on to a later stage. The period is `KEEP_MONTHS` in `netlify/lib/snapshot-store.mjs`; the same number is in the wording of `snapshot.html` (twice) and the privacy notice. If a company asks for deletion, use Delete on its entry in the client list.

Each website report records what it cost in AI use, shown in the client list.

## Server functions (`transformos v8/netlify/functions/`)

| Function | Called by | Purpose |
|---|---|---|
| `auth.js` | login | Register / log in (Supabase Auth) |
| `save-intake.js` | intake | Creates the company and its 8 stage records |
| `upload-document.js` | intake | Stores a document in Supabase Storage (`company-documents`) |
| `get-stages.js` | portal, stage | Stage list for a logged-in client |
| `check-stage-status.js` | stage | Polls a running stage |
| `reset-stage.js` | stage | Clears a stage to re-run it |
| `run-stage-background.mjs` | stage, workspace | **The engine.** Runs a stage with Claude (prompts live in this file) and builds the summary |
| `get-workspace.js` | workspace | Loads a company, its stages and documents |
| `get-models.js` | workspace, client portal | Model outputs for a company |
| `run-models-background.mjs` | workspace | Runs selected framework models |
| `publish-portal.js` | workspace | Marks a portal live and creates its portal code |
| `get-portal.js` | client portal | Serves a published portal by portal code |
| `snapshot.mjs` | snapshot, clients/home | Takes one uploaded document at a time; returns a saved snapshot by its code |
| `snapshot-background.mjs` | snapshot | Reads the answers and documents with Claude and writes the report, which then waits for approval. Daily limits are at the top of the file |
| `clients.mjs` | clients/all, clients/review | The client list, and checking and approving snapshots, and the uploaded documents, behind `OPERATOR_PASSWORD` |
| `snapshot-tidy.mjs` | Netlify, once a day | Deletes snapshots and documents past the period promised, and documents sent without a snapshot |
| `ask.js` | workspace, client portal, BiF page | Ask-a-question panel (Claude) |

## The 8-stage engine

1 Business Diagnostic · 2 Road to 2030 · 3 Operational Excellence · 4 Strategic Opportunities · 5 Models Master · 6 Roadmap for Growth · 7 Business Case · 8 Financial Models.
Model, length and web-search allowance per stage are set at the top of `run-stage-background.mjs`.

## Services and settings

- **Supabase**: database tables `companies`, `transformation_stages`, `documents`, `company_models`, `access_codes`, `usage_log`. Storage bucket `company-documents`. Auth for client logins.
- **Netlify Blobs**: snapshots and contact details (`snapshot-results`), Kris's notes (`client-notes`), and the documents companies uploaded (`snapshot-uploads`), and sector research (`sector-research`). Stored in Frankfurt.
- **Anthropic (Claude API)**: all analysis.
- **Netlify environment variables** (values are stored in Netlify, never in this repo): `ANTHROPIC_API_KEY`, `ANTHROPIC_BASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `OPERATOR_PASSWORD` (at least 12 characters; the client list stays off until it is set).
- **Netlify Forms**: the `contact` and `snapshot-check` forms. Submissions are kept under Forms in Netlify and emailed to the address set in Forms > Submission notifications (should be `kris@transformos.co.uk`).
- Domain is registered at IONOS.

## How to change the site

Edit a file on GitHub (or upload a replacement) and commit to `main`. Netlify rebuilds in about 20 seconds. Check **Netlify > Builds** for the result.
Do not drag-and-drop to Netlify for this site; that bypasses GitHub.

## Known gaps (as of the October 2026 tidy)

- `workspace.html` calls `extract-docs-background`, which does not exist, so document extraction from the workspace fails.
- `stage.html` and `portal.html` link to `report.html`, which does not exist.
- Payments are off until Kris has Stripe. Priced buttons open the enquiry form. To switch payments on, paste each Stripe payment link into `PAYMENT_LINKS` at the top of `site.js`.
- `privacy.html` is a draft. The highlighted gaps must be filled before the site goes live.
- Security work outstanding: `ask.js` and the operator functions do not check who is calling; access codes are visible in page source; the BiF report content sits inside a public page.

## Archive

`_archive/2026-12-five-products/index.html` is the complete homepage before the December 2026 five-product layout. It holds all the SME Stable text, prices and styles, for reuse if SME Stable becomes its own product.

`_archive/2026-10-tidy/` holds files removed from the live folder in the October 2026 tidy. Nothing in the live site referenced them:
`run-stage.mjs`, `run-stage-bg.mjs`, `build-summary.js`, `build-summary-background.mjs` (older engine versions), `clients_portal.html` (older client portal), `workspace.html` (older operator console; the newer copy that was sitting in the functions folder is now the live one).
Older site versions (April and May 2026) are archived in Google Drive: Claude Library / TransformOS / Archive.
