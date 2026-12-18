# Shared artwork protocol

1. Search catalog.json by subject, intended use, project and SHA-256 before creating another asset. Inspect its collection, neighbouring sprites, source, licence, credit and style. Prototype prompts describe possible redraws. Preserve the difference between a source prompt and a suggested prompt.
2. Pin the full ID such as `straddie.island-ferry@1`. Copy the full file into the consuming project, verify its SHA-256 and keep attribution with it. Use a descriptive alt text in context. Give decorative icons empty alt text. Label imagined scenes as illustrations.
3. Record a confirmed public use in placements.json. Include project key, pack (e.g. straddie-v1), title, public URL, keys and evidence. For a rendered sheet cell include its key and the sheet key. For a standalone export include only the sprite. Never infer placement of every sprite from a single sheet download.
4. Prefer confirmed project domains and Cloudflare deployments. Retain GitHub as provenance. Keep private, preview, admin and sign-in URLs out of public records. Verify a page before claiming use. Directory links and thematic relationships are separate from placements.
5. Add a reviewed pack under packs/<collection>-v<integer>.json using an existing pack as a template. Use lower-case kebab-case keys and descriptive names for sheets and every sprite. Store full originals in assets/<collection>/v<integer>/<key>.<extension>. Pin a public source commit, exact source path, licence, credit, evidence, SHA-256, style, tags and suggested uses. Keep sensitive references out of prompts. Publish changed pixels as a new version, keeping old file paths and IDs intact.
6. List sheet cells left to right, then down. Cell numbers start at one. Pixel rectangles [x,y,width,height] start at the top left, zero based. Override a cell rect when the original grid is irregular. Check every crop at full size. The build exports individual PNGs, thumbnails and the catalogue.
7. Use Python 3.10+ and Pillow 11.3.0 for `python tools/build.py`. Review the diff, run `node --check app.js` and check the site before publishing. Avoid committing machine paths or local inventories. The site is public on push to main.

## Agent commands

From any sibling checkout, point Python at this repo. The commands below use only the standard library. Use UTF-8 mode on Windows for artwork names.

```sh
python -X utf8 ../sprite-and-image-library/tools/library.py search ferry --kind sprite
python -X utf8 ../sprite-and-image-library/tools/library.py search --latest --kind sheet --sort pages
python -X utf8 ../sprite-and-image-library/tools/library.py search finnius --kind sprite --sort sheet --json
python -X utf8 ../sprite-and-image-library/tools/library.py show straddie.island-ferry@1
python -X utf8 ../sprite-and-image-library/tools/library.py where straddie.island-ferry@1
python -X utf8 ../sprite-and-image-library/tools/library.py copy straddie.island-ferry@1 assets/shared
python -X utf8 ../sprite-and-image-library/tools/library.py scan . ../meet-me-on-straddie
python -X utf8 ../sprite-and-image-library/tools/library.py verify
```

The copy command writes a versioned file and a matching credit receipt beside it. It refuses to replace changed files. For structured search output add --json. The scan command lists tracked images using the current working files, flags exact duplicates and shows catalogue matches. Keep its output local until reviewed. A matching file alone does not establish public use.

## Batches and sheets

Use one new integer `edition` per intake batch on each new pack. Original packs default to 1. Retain earlier editions and increment `version` separately when pixels change. Latest additions sorts by intake batch. On a sheet with `exports: true` each cell key points to a separately licensed and credited sprite entry in that pack. Its exported dimensions can differ from the sheet rectangle. Use `fps` on sequential animation sheets. Run `python tools/library.py verify` after rebuilding.

## Size and WebP review

Keep the archive below 1,000,000,000 bytes. Run `python tools/storage.py --audit` after final file edits and include storage.json with the batch. Check staged files and report a warning to the user at 800 MB, 900 MB and 1 GB. Run `python tools/storage.py` to confirm committed size. Inspect flagged originals and previews separately. Never replace a pinned asset or add a second encoding just because a trial is smaller. See the storage review in README.md for thresholds and limitations.

## Refresh sources

Run tools/network.py with a reviewed sibling project-atlas checkout. Review tools/directory-additions.json and domain overrides. Merge reviewed navigation changes into links.json while preserving still-current sitemap entries. tools/links.py prints candidate public page links for review. tools/usage.py --live reads pinned sibling Git sources for the five HTML adapters and refreshes usage.json. Keep manually reviewed script, CSS and export mappings in placements.json. Run tools/check_links.py --all to find failed public destinations. Review changes before committing any refresh.
