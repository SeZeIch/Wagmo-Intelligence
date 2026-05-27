# Wagmo Intelligence — Setup & Run Guide

## What You're Getting

A standalone web application that runs in your browser at `http://localhost:3000`. It looks and feels like a real SaaS platform — no Claude.ai visible anywhere. Perfect for presenting to an audience.

---

## Prerequisites (One-Time Setup)

You need **Node.js** installed on your computer. If you're not sure whether you have it:

1. Open your **Terminal** (Mac) or **Command Prompt** (Windows)
2. Type `node --version` and press Enter
3. If you see a version number like `v18.x.x` or `v20.x.x`, you're good — skip to the next section
4. If you get an error, install Node.js from **https://nodejs.org** — download the **LTS** version (the big green button), run the installer, and restart your terminal

---

## Step-by-Step: Getting the App Running

### Step 1 — Download the project file

Download the `wagmo-app.tar.gz` file from this conversation. Save it somewhere easy to find (like your Desktop or Downloads folder).

### Step 2 — Extract the project

**On Mac:**
- Double-click `wagmo-app.tar.gz` — it will auto-extract into a `wagmo-app` folder

**On Windows:**
- Right-click the file → "Extract All" (or use 7-Zip if you have it)
- You should see a `wagmo-app` folder

### Step 3 — Open Terminal and navigate to the folder

**On Mac:**
```
cd ~/Desktop/wagmo-app
```
(Adjust the path if you saved it somewhere else)

**On Windows (Command Prompt):**
```
cd C:\Users\YourName\Desktop\wagmo-app
```

**Shortcut (works on both):**
- Type `cd ` (with a space after it)
- Drag the `wagmo-app` folder from Finder/Explorer into the terminal
- Press Enter

### Step 4 — Install dependencies

```
npm install
```

This downloads the libraries the app needs. Takes about 30-60 seconds. You'll see a progress bar. Wait until it finishes.

### Step 5 — Start the app

```
npm run dev
```

You should see something like:

```
  VITE v5.2.x  ready in 300 ms

  ➜  Local:   http://localhost:3000/
  ➜  press h + enter to show help
```

### Step 6 — Open in your browser

Your browser should open automatically. If not, go to:

**http://localhost:3000**

You'll see the Wagmo Intelligence upload screen. You're live!

---

## How to Use It (Demo Flow)

### Part 1 — Upload & Score Contacts

1. **Upload a CSV** of your leads (drag and drop), OR click **"Load Sample Data"** to use 9,958 demo contacts
2. If using your own CSV, **map your columns** to the model's fields on the next screen (it auto-detects most of them)
3. Click **"Run Scoring Model"** and watch it process
4. You land on the **Scoring Dashboard** — all contacts ranked by conversion likelihood

### Part 2 — Explore the Dashboard

Use the tabs at the top:

- **Overview** — KPIs, score distribution chart, feature importance, tier breakdown
- **Ranked Contacts** — Full sortable/searchable table of every contact with their score
- **Insights** — Lead source performance, strategic recommendations
- **Model Comparison** — Current model accuracy, version history

### Part 3 — Submit Meeting Debriefs

1. Switch to **"📞 Meeting Debriefs"** in the header
2. Click **"+ New Debrief (Simulate)"** to open the debrief modal
3. Answer the 4 RANT questions (Budget, Authority, Need, Timing)
4. Optionally add meeting duration, seniority, buying signals
5. Hit **Submit** — get instant qualification assessment + next steps
6. After **5 debriefs**, the model automatically retrains to v2 — watch accuracy jump from 65.7% → 78.2%

### Part 4 — Show the Feedback Loop

After model retraining:
- Go to **Model Comparison** tab to show the accuracy improvement
- Go to **Insights** to show how feature importance shifted (RANT is now #1 at 40%)
- Go to **Ranked Contacts** to show how the rankings changed

---

## Stopping the App

In your terminal, press **Ctrl + C** to stop the server.

## Restarting Later

Just navigate back to the folder and run:

```
npm run dev
```

No need to reinstall anything.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `npm: command not found` | Install Node.js from https://nodejs.org, then restart your terminal |
| `port 3000 is in use` | Another app is using that port. Close it, or edit `vite.config.js` and change the port number |
| Blank white screen | Open browser console (F12) and check for errors. Try a hard refresh (Ctrl+Shift+R) |
| CSV upload not working | Make sure your file is `.csv` format (not `.xlsx`). Export from Excel as CSV first |

---

## Project Structure (For Reference)

```
wagmo-app/
├── package.json        ← Project config & dependencies
├── vite.config.js      ← Dev server settings (port 3000)
├── index.html          ← Entry HTML with fonts loaded
└── src/
    ├── main.jsx        ← React app bootstrap
    ├── theme.js        ← Colors, styles, field definitions
    ├── scoring.js      ← Scoring algorithm & sample data generator
    ├── components.jsx  ← Shared UI components (KPI cards, bars)
    ├── UploadPhase.jsx ← CSV upload, field mapping, processing
    ├── DebriefModal.jsx← Post-meeting RANT qualification modal
    └── App.jsx         ← Main app (dashboard, tabs, all views)
```
