# Sprite & Image Library

[Open the library](https://auraofintelligence.github.io/sprite-and-image-library/) · [Browse projects](https://auraofintelligence.github.io/sprite-and-image-library/?view=sites) · [Find pages](https://auraofintelligence.github.io/sprite-and-image-library/?view=pages) · [Agent protocol](AGENTS.md)

Search for a subject, project, page, collection or intended use. Open [Island ferry](https://auraofintelligence.github.io/sprite-and-image-library/?asset=straddie.island-ferry@1) to get the sprite, see the complete Project tools sheet and visit the Ideas library where the ferry appears. Select a heart to keep a shortlist in this browser.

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
