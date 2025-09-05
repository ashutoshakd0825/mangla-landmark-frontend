# Mangla Landmark — Society Maintenance Portal

Static HTML/CSS/JS app for **free deployment** on GitHub Pages, Vercel, or Render (static).  
No server/database required — data is stored in the browser's **localStorage**. Use **Export/Import** to back up.

## Features
- Tabs: **About**, **Flat Owners**, **Expenses** (Salary, Fuel, Miscellaneous), **Maintenance Receipts** (printable), **Announcements**
- **Admin** role (username: `admin`, password: `admin`) can add/edit/delete + import/export/reset data
- Residents (Guests) can **view only**
- Printable receipt with society header and details
- Filters, search, and totals
- Clean, responsive UI

## Files
- `index.html` — single-page app
- `styles.css` — styling
- `script.js` — logic, uses `localStorage`
- `README.md` — deployment notes

## Deploy (Free)
### GitHub Pages
1. Create a repo (e.g., `mangla-landmark-site`) and upload these files.
2. In repo settings → Pages → **Deploy from branch**, select default branch root (`/`) and save.
3. Open the Pages URL shown in the settings.

### Vercel
1. Import the GitHub repo in Vercel.
2. Framework preset: **Other** (or **Static**). Output directory: `/`.
3. Deploy.

### Render (Static Site)
1. Create **Static Site** → Connect GitHub repo.
2. Build Command: (leave blank). Publish Directory: `/`.
3. Deploy.

## Notes
- LocalStorage is browser-specific. Use **Export/Import** to move between devices or after clearing cache.
- Default credentials are for demo only. For real auth, add a backend later.
- To reset with sample data: About → **Load Demo Data**.
