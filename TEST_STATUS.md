# NOAH Tools v2.1.2 — verification record

## Completed
- **368/368 automated Node tests passed**, with zero failed, skipped or cancelled; includes all 352 prior checks plus 16 guided-selection/catalogue checks. The focused security script also passed 358/358 (a subset of the full suite).
- New tests cover direct image output suggestions, CSV/ZIP/JSON recommendations, all-catalogue discovery, mixed files, unknown/mismatched formats, pending/failed inspection, native-only recommendations, legitimate output options, UI stage wiring, and clickable homepage file-format shortcuts.
- Local HTTP server tests passed: 5 allowlisted paths served, 9 non-allowlisted paths blocked, 1 invalid Host rejected.
- Node syntax checks, browser-test Python syntax check, HTML IDs/references, static allowlist build, and ZIP/checksum integrity checks passed.
- Processing/worker/security engines remain unchanged except for versioned module URLs. Existing file-size, signature, archive/XML/CSV/JSON validation, cancellation, timeout, and disabled-engine restrictions remain in force.

## Pending
- Browser integration and visual/mobile testing remain pending: Chromium is not installed/usable in this execution environment. The browser test script was updated for the new guided flow, homepage shortcuts, file retention, full-catalogue search, and mobile selection, but not executed.
- Real browser image decode, previews, downloads, and all production workflows still require testing on Chrome, Edge, Firefox, and mobile.
- No independent penetration test or live GitHub Pages deployment was performed. Automated checks are not a guarantee of security, reliability or availability.
- All 43 catalogue tools are discoverable; 28 native entries are enabled and 15 optional PDF/OCR/media entries intentionally remain disabled.

Run `npm test`, `python tests/server_test.py`, `npm run build`, then the browser-test procedure in README.md before a public launch.
