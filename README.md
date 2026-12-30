# S#!ttie Holders and HOSKY Rewards

An unofficial community page. It is not made, hosted or endorsed by HOSKY.

It lists every live S#!ttie NFT, the Cardano wallet that holds it, and that wallet's HOSKY staking rewards from the published rewards sheets. One search box covers S#!ttie name, color, hex, stake address, payment address, ADA Handle and pool. Filters cover the epoch reward range, whether the wallet is on the sheet, wallets holding two S#!tties, and pool. There are By S#!ttie and By wallet views, sortable columns, color swatches, copy buttons, a CSV download of the rows on screen, and a link to the full CSV. The current search and filters are kept in the page address, so a link can be shared.

Rewards belong to the whole stake address, not to the S#!ttie alone. Totals count each wallet once. ADA Handles are on-chain labels only.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The page |
| `styles.css` | Styling |
| `app.js` | Search, filters, sorting, views, copy and CSV |
| `data.js` | All data shown on the page (sets `window.SHITTIE_DATA`) |
| `shittie_holders.csv` | Full data, one row per S#!ttie |
| `build_data.py` | Rebuilds `data.js` and copies the CSV from the holders database |
| `favicon.svg`, `og-image.png` | Icon and social preview image |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

Plain HTML, CSS and JavaScript. No build step, no external requests, no trackers, no CDN. Every path is relative, so the site works at a domain root or under a subpath, and it also opens straight from a folder (`file://`) because the data is loaded as a script rather than fetched.

## Updating for a new epoch

1. Rebuild the holders database and CSV the usual way (tables `shitties`, `wallets` and `meta`; the `wallets` table has two `epoch_<n>_hosky` columns).
2. From this folder run:

   ```
   python3 build_data.py path/to/shittie_holders.db path/to/shittie_holders.csv
   ```

   With no arguments it reads `../shittie-holders/`. It prints the asset, wallet, in-sheet and reward totals so you can check them.
3. Check the wording that is written into `index.html` rather than the data: the sentence about the sheet's "total" column, and "No S#!ttie changed wallets since the Dec 27 index". The epoch numbers, the as-of time, the rank count and the overview counts come from `data.js`.
4. Optionally update the description and social preview text in `index.html`, and `og-image.png`, if the epoch number or totals changed.
5. Commit and push. GitHub Pages updates within a few minutes.

`data.js` format: `meta` (epoch, prevEpoch, holdersAsOf, policy, rankOf, sheetAddresses), `wallets` (one entry per holder wallet: stake, pay, pays, handles, pool fields, status, inSheet, e676, e675, total, rank) and `shitties` (name, color, hex, mint, pay, fingerprint, assetHex, named, and `w`, the index of its wallet).

## Publishing on GitHub Pages

Put these files in the repository (at the root, or in `/docs`), then in the repository settings open Pages and choose the branch and folder. Keep `.nojekyll`.
