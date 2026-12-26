# NOAH Tools v2.1.2 — security-first cumulative upgrade

A standalone, independently branded, MIT-licensed file utility website. No accounts, no forced watermarks, no ads and no upload backend. This release combines v1.1 hardening, v2.0 workbench improvements and v2.1 Application Document Assistant.

**28 native tools enabled; 15 experimental tool definitions visible but disabled.** This is a release candidate, not a security certification.

## Start on Windows

1. Extract the archive. Open the **NOAH-Tools-v2.1.2** folder.
2. Double-click **START_NOAH.bat**. Python 3 is required. The launcher starts the loopback-only development server and opens the browser.
3. Or open VS Code terminal in that folder and run `python server.py`. Open http://localhost:8000.
4. Keep the server terminal open; Ctrl+C stops the server. If port 8000 is occupied, run `python server.py --port 8001 --open`.
5. Do not double-click index.html: the module worker requires a server. No npm install, database or API key is needed for the native release.

If updating from v1.0, extract into a **new** folder rather than merging files. Close old site tabs. If a stale page persists, clear site data for localhost/the deployed site and reload. The old service worker is retired automatically where supported.

## Guided file actions

From the homepage, choose files. The dialog shows the selected files first, then up to six suggested actions. For example, choosing a PNG offers direct **Convert to JPG**, **Convert to WebP**, **Compress images**, **Resize images**, and PDF/crop options. No processing tool is selected automatically.

- Select an action to open only its settings. Output shortcuts select a real supported output; the user still presses the processing button.
- **For your files** prioritizes compatible native actions. Suggestions shown during inspection are tentative; processing remains gated by the existing format check and worker validation.
- **All tools (43)** opens the complete catalogue, grouped by availability and file compatibility. The search box searches the entire catalogue, with format shortcuts and optional category/availability filters.
- **Change tool** returns to the guided chooser with the current files. **Add files** and **Replace** are visible above the selected file list. Incompatible files are never silently removed.
- **Not available in this release** entries remain discoverable, but cannot execute. General ZIP, hashing and other file tools remain available for unsupported formats.
- The picker uses one normal dialog scroll area, larger tap targets and a single-column layout on smaller screens.

The homepage format buttons immediately filter the full catalogue, even without a file. Main page search supports directional queries like "PNG to JPG", "CSV to Excel" or "PDF to Word". Unsupported conversions return no false matches. No new network requests, runtime dependencies or processing engines were introduced.

## Tools

| Category | Available natively |
| --- | --- |
| Applications | Application photo (exact dimensions, optional target KB), signature format (white canvas, exact dimensions), certificate image bundle (PDF) |
| Images | JPG, PNG, WebP, GIF/BMP input subject to native codec support; convert to JPG/PNG/WebP, compress, resize, crop with preview/drag selection, rotate/flip, re-encode to remove original metadata |
| PDF | Images to PDF, chosen JPEG quality and maximum page image size |
| Documents | DOCX to text, text to DOCX, PPTX to text, basic Markdown to HTML |
| Data | CSV/TSV to JSON, JSON to CSV, JSON formatter, CSV/TSV to XLSX, XLSX to CSV |
| Files | ZIP create/extract, GZIP compress/decompress, batch rename, detected format and file info, SHA-256/SHA-512 checksum, duplicate report |
| Media | Uncompressed PCM WAV trimming (native; compressed audio requires a future audited codec engine) |

Preview, compatible tool selection, drag/drop and keyboard file reordering, batch downloads, live progress, cancellation and bounded failure recovery are included. Conversion is local. File headers are checked before supported image decoding; unknown or mismatched files are directed to generic tools. Photo target KB is best effort; exact output dimensions are retained. These tools are not official government photo certification or signature services.

## Deliberate security changes from v1.0

15 optional PDF, OCR and media tools remain as **disabled** catalogue entries until their external engines are independently validated. Their old code remains under experimental/ for reference only; it is excluded from public builds. Do not install old optional packages or re-enable them on the site. No full-fidelity Office conversion, PDF protection/repair/signing, AI background removal, background removal or video/audio codec workflow is claimed. PWA offline caching has been retired to prevent stale vulnerable assets. Native image output is limited to JPG/PNG/WebP; reject SVG, unrecognized/unsupported input types. Native audio is restricted to PCM WAV.

## Security limits

20 files, 24 MiB per input, 48 MiB input and output total, 200 archive entries, 24 MiB per expanded archive entry, 48 MiB archive expansion, 200:1 expansion ratio (with a small-entry allowance), 2 MiB text/XML parse limit, 12 MP / 6000 px raster dimensions, 100,000 spreadsheet cells, and 120 seconds per conversion job. Smaller real-world files may still fail on low-memory devices. Office extraction preserves data/text, not visual formatting, formulas, macro behavior or external links. CSV exports intentionally neutralize formula-like strings. Encrypted archives, unknown formats, dangerous XML declarations and malformed files fail closed.

See SECURITY.md for controls, residual risks, safe reporting and the pre-launch checklist.

## Tests and release build

Install Node.js 22+ for tests/build only. There are no npm runtime dependencies and no install step.

```powershell
npm test
npm run security:test
npm run build
```

The build contains only allowlisted static website assets and checksums. Source-only files and archived experimental libraries are excluded. See TEST_STATUS.md for exact test results and outstanding browser checks.

For a real browser run, install Python dependencies for the **test environment only**: `pip install playwright pillow pymupdf openpyxl`, then `python -m playwright install chromium`. Start the local server separately, then run `python tests/browser_test.py`. Browser and mobile verification is required before launch.

## Publish to GitHub Pages

- Create a public GitHub repository, e.g. noah-tools; configure project repository URL and public contact email in config.js. Never publish a secret.
- Upload the source folder contents to branch main, including .github. Go to **Settings → Pages → Source → GitHub Actions**. Do not deploy directly from the root branch: the workflow publishes only dist/.
- The deployment workflow runs tests and an allowlisted build, then deploys if successful. Action references are pinned by full commit SHA. A separate pull-request workflow verifies changes.
- Enable HTTPS, private vulnerability reporting, branch protection, require verification, enable two-factor authentication and review dependency-update PRs. Confirm the site link and actual browser behavior.
- GitHub Pages does not allow configuring arbitrary response headers. The page's strict CSP meta policy is included; for worker CSP, frame-ancestors and other headers, deploy dist/ to a header-capable static hosting service that supports _headers, or configure a trusted edge proxy to add the equivalent response headers. Verify the live headers instead of assuming they are applied. The local server sets those headers for development.

The contact form opens an email draft if a verified public project email is set, or opens a public GitHub issue; if neither is configured it copies the message. It never silently uploads user files. Do not put sensitive details in public issues.

## Version summary

- v2.1.2: guided file-first actions, direct output-format shortcuts, separate action/settings stages, visible add and replace controls, grouped full catalogue and mobile-friendly selections.

- v2.1.1: unified full-catalogue finder, status labels, format chips, directional search, output format suggestions, file replacement, and additional security/compatibility tests.

- v1.1: signature checks, archive/XML/CSV guards, fail-closed dispatch, bounded work, no old unverified dependencies, security policy and test suite.
- v2.0: isolated worker jobs, cancellation and watchdog, progress, drag/drop and arrow reordering, safer previews, target size compression, hardening of launch/build and hosting workflow.
- v2.1: photo, signature, certificate preparation, application section and exact dimension/size settings. High-fidelity Office conversion and AI/media features deferred pending security review.
