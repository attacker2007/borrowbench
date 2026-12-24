# BorrowBench

A private, local-first lending desk for shared gear. Keep an inventory, check items out, track due dates, record returns and condition changes, and export receipts or calendar reminders.

## Use it

Open the GitHub Pages site for this repository. The first visit includes clearly marked sample records. Remove them from Overview or Settings when you are ready to start.

- **Overview** shows active loans, overdue items and upcoming returns.
- **Inventory** lets you add and edit items and start a checkout.
- **Loans** supports searching and filtering. Select an item name to view its record, change a due date or download a receipt.
- **Activity** contains completed returns and their condition notes.
- **Settings** exports and imports JSON backups and downloads an ICS calendar of active due dates.

Data is stored in the current browser's local storage. There is no account, server sync, or automatic email. Calendar files can be imported into a calendar app; subsequent changes require a fresh export. Export a backup before clearing browser data or switching devices. Avoid storing sensitive personal information in notes.

## Run locally

Install Node.js 20 or newer, then run from this directory:

```powershell
npm start
```

Visit http://127.0.0.1:4173. Set the `PORT` environment variable to use a different port. No dependencies or build step are required.

## Tests

```powershell
npm test
```

Tests cover date handling, loan status, backup validation, sample removal and calendar exports.

## Publish on GitHub Pages

The included workflow deploys the static files on pushes to `main`. In the repository, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**. Run the **Deploy BorrowBench** workflow from the Actions tab if it has not already run. Alternatively, publish the repository root from the `main` branch using the Pages branch source.

## Structure

- `index.html`, `styles.css`, `app.js` — responsive interface and browser interactions
- `core.js` — date, validation, sample data and export utilities
- `gear.svg`, `mark.svg` — original vector illustrations
- `server.js` — dependency-free local development server
- `tests/` — Node.js tests

## License

MIT. See [LICENSE](LICENSE).
