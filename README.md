# Sprite & Image Library

[Open the library](https://auraofintelligence.github.io/sprite-and-image-library/) · [Browse projects](https://auraofintelligence.github.io/sprite-and-image-library/?view=sites) · [Find pages](https://auraofintelligence.github.io/sprite-and-image-library/?view=pages) · [Agent protocol](AGENTS.md)

Search for a subject, project, page, collection or intended use. Open [Island ferry](https://auraofintelligence.github.io/sprite-and-image-library/?asset=straddie.island-ferry@1) to get the sprite, see the complete Project tools sheet and visit the Ideas library where the ferry appears. Select a heart to keep a shortlist in this browser.

## Browse the expanded collection

The 18 December 2026 snapshot includes 1,171 assets from 43 repositories across 50 collections. The 597 sprites include 96 animation frames and 173 prototype cutouts. There are also 28 full sheets and 546 GenAI illustrations. The directory covers 198 projects, including projects without artwork in this library. It draws on public links and sitemaps. Some page titles come from URL paths, and individual destinations can change.

- [See the newest batch](https://auraofintelligence.github.io/sprite-and-image-library/?edition=latest) or sort by Latest additions to keep older work in the results. Batches track library intake, independent of creation dates and file versions.
- [Browse frames in sheet order](https://auraofintelligence.github.io/sprite-and-image-library/?type=Animation%20frames&sort=Sheet%20order) or [find transparent sprites by pixel area](https://auraofintelligence.github.io/sprite-and-image-library/?kind=sprite&type=Transparent&sort=Largest).
- [Find pages with the most mapped artwork](https://auraofintelligence.github.io/sprite-and-image-library/?view=pages&coverage=With%20artwork&sort=Most%20assets) or [projects with the most indexed pages](https://auraofintelligence.github.io/sprite-and-image-library/?view=sites&sort=Most%20pages).

Combine Filters with search and sorting, then share the address bar link. Open an asset for its named sheet, individual exports, public uses, source and credit.

## Storage review

[Open the WebP review list](https://auraofintelligence.github.io/sprite-and-image-library/?review=all&sort=WebP%20savings) · [Lossless candidates](https://auraofintelligence.github.io/sprite-and-image-library/?review=lossless&sort=WebP%20savings) · [Review data](storage.json)

The 1 GB budget counts files in the current revision including originals, previews, metadata, tools and the site. Measurements use decimal units. Git history and local caches are separate. A warning appears from 800 MB. Run `python tools/storage.py` for an exact committed size or `python tools/storage.py --audit` to refresh the gallery report from the working tree. Full builds refresh it automatically. The first audit is slower because it tests every original and preview. Subsequent runs cache trial sizes locally by file hash and encoder version.

- PNGs get a lossless WebP trial checked against decoded RGBA pixels. All raster files also get a WebP trial at quality 85 for originals or 80 for previews. Trials use the same dimensions and check alpha, frame count, timing and loop settings. Re-encoding an existing WebP can degrade detail.
- A candidate must save at least 20% and 50 KB for originals or 20 KB for previews. Prefer lossless savings whenever they qualify. Originals of 1 MB or more and previews of 100 KB or more get flagged even without qualifying savings. Trials that fail the structural checks require manual review.
- Estimated savings assume one replacement per qualifying file. The tests run in memory. No replacements are made. Check appearance, licensing, sheet coordinates and downstream compatibility before approving any change. Adding a second encoding while retaining a pinned original increases archive size.

## Shared files

- [catalog.json](catalog.json) gives every asset a versioned ID, dimensions, SHA-256, repository-relative file, source, credit, style guidance and known pages. Resolve paths relative to the library root.
- [network.json](network.json) records project descriptions, relationships and preferred public destinations. Verified custom domains take priority, followed by public Worker URLs and project sites on GitHub Pages.
- [links.json](links.json) collects public navigation links. [usage.json](usage.json) and [placements.json](placements.json) associate assets with pages. A directory entry alone makes no claim of artwork use.
- [packs](packs) holds the reviewed source records. Use [assets](assets) for full size files and [previews](previews) for gallery thumbnails.

The directory is a curated snapshot. Some projects have only a source link. Some sprites have no confirmed public placement. Live HTML matches compare the referenced filename and cell when applicable. Script and exported icon references may depend on a user choice, mode or game. Generated scenes depict concepts. The Aura prototype cutouts are reference material.

## Credits and reuse

Copyright 2026 Luke Nathan Hayes / Strange But True / Aura of Intelligence. The original source terms and third-party rights remain in place. Follow each record’s credit and licence link. This collection grants no additional permissions.

Based on [project-atlas](https://github.com/auraofintelligence/project-atlas) by Luke Nathan Hayes / Strange But True / Aura of Intelligence. Used under the [Strange But True Public Source Licence](https://github.com/auraofintelligence/project-atlas/blob/main/LICENCE.md). Project connections are drawn from the 24 November 2026 snapshot with separately reviewed additions and destination updates. The header uses Hillside campus from [Aura Genesis Geode Atlas](https://github.com/auraofintelligence/aura-genesis-geode-atlas) under the same source licence.

## Local preview

Run `python -m http.server 4197 --bind 127.0.0.1` in this directory. Open [the local gallery](http://127.0.0.1:4197/). The published site serves the committed files directly from main.
