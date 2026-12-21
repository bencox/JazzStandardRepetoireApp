# Repertoire (web app version)

A jazz repertoire app that runs in the phone's browser and installs to the home screen. There's no server,
no accounts and no app store: each person's lists stay on their own phone, and you share them by sending a
link on WhatsApp.

## What it does

- Three lists, swipe between them:
  - **Known**: from memory, classic keys, no hesitation.
  - **Half known**: studied and practised, still needs a lead sheet.
  - **Aspirational**: in the works, studied but not yet gig-ready.
- **Explore**: search 1,489 tunes by title, composer, key or style. Add **custom tunes** for anything missing.
- Keys are transposed for your instrument (B♭, E♭ and F instruments).
- **Share my lists** sends a link with your Known list and, if you allow it, your Half known list.
  Your Aspirational list is never shared.
- **Friends**: tap a bandmate's link, or paste it in, to save their lists. Each person has a fixed ID, so the
  same friend can't be added twice; a newer link just updates their lists. Each friend shows how old their lists are.
- **Groups**: an admin makes a group (a band) from their friends and posts its link in the WhatsApp
  group. One tap gives each member everyone's Known and Half known lists. Members post their own link in
  the group when their lists change; older links never overwrite newer lists.
- **Joining is by consent**: invited members' lists are only shared once they join (they tap the group
  link, join, and post their own link in the WhatsApp group).
- **My key**: set your own key for any tune; your band sees it in comparisons.
- **Set lists**: from a group or the gig planner, build an ordered set and share it as text or PDF.
- **Learn next**: tunes everyone else in the group knows that you don't yet.
- **Gig planner**: pick who's playing to see the tunes everyone knows well, and the workable ones.
- **Print or save as PDF**: an A4 list with name, composer, key and a tick box. Works for your own lists,
  a friend's lists or a gig list.
- **Back up and restore**: saves everything (all lists, friends and settings) to one small file, and
  restores it on any phone. The menu reminds you when the last backup is over a month old.
- Works offline once loaded, and updates itself when you publish a new version.

## Put it online (free, about 5 minutes)

The page needs a web address so people can open it and install it. Choose one of these.

**Option A: Netlify Drop (easiest, no account needed to start)**
1. Go to https://app.netlify.com/drop.
2. Drag this whole folder onto the page.
3. You get an address like `https://something.netlify.app`. Claim the site with a free account so it doesn't expire,
   and rename it in Site settings if you like.

**Option B: GitHub Pages**
1. Create a new public repository, e.g. `repertoire`, and upload every file in this folder.
2. Go to Settings › Pages, choose "Deploy from a branch", pick `main` and `/ (root)`, then Save.
3. After a minute it's live at `https://bencox.github.io/JazzStandardRepetoireApp/`.

Then send the address to your bandmates. Each person opens it on their phone and adds it to the home screen:
- **iPhone (Safari)**: Share › Add to Home Screen.
- **Android (Chrome)**: ⋮ › Install app.

## Updating the app

1. Change whatever you need.
2. In `sw.js`, change `VERSION` (e.g. `repertoire-1.0.0` → `repertoire-1.0.1`). This is what tells phones there's a new version.
3. Upload the files again: drag the folder onto Netlify again, or commit to GitHub.

Phones pick up the new version the next time the app is opened online. An **Update** button appears at the
top, and people's lists are kept.

Don't re-sort or delete tunes in `tunes.js`. Share links refer to tunes by their position in that list, so
add new tunes **at the end** only.

## Good to know

- **Where lists live.** Lists are stored in the browser on each phone. Clearing Safari or Chrome website data
  deletes them, so back up now and then. On iPhone, Safari can clear data for sites that haven't been
  used for a few weeks. Using the home-screen app avoids this, and the app asks the phone to keep its storage.
- **iPhone, links and the home-screen app.** On iPhone the home-screen app keeps its data separately from
  Safari. If tapping a friend's link opens Safari, use the "Copy this link" button there, open Repertoire from the
  home screen, and paste the link into Friends › Add friend. Android doesn't have this issue.
- **Friends' lists don't update automatically.** There's no server, so a friend sends a fresh link when they've
  learned new tunes. Re-adding it updates the same friend.
- **Privacy.** Nothing is uploaded. Information leaves a phone only when its owner sends a share link,
  a backup file or a PDF.
- **Tune library.** Titles, composers, keys and styles come from the iReal Pro "Jazz 1460" playlist, plus a few
  extra standards. No chord charts are included.
- **Licences.** PDFs are made with jsPDF (MIT licence, see `jspdf-LICENSE.txt`).

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page and its styles |
| `app.js` | All the app's logic |
| `tunes.js` | The tune library (add new tunes at the end only) |
| `sw.js` | Offline support and updates (change `VERSION` each time you update) |
| `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png` | Home-screen name and icons |
| `jspdf.umd.min.js` | PDF maker, included so it works offline |
