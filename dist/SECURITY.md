# NOAH Tools v2.1.2 security policy

## Supported release
Version 2.1.2 is the security-focused release candidate. Versions 1.0 and archived experimental engines should not be used in public production.

## Reporting vulnerabilities
Enable **Private vulnerability reporting** in the project's GitHub repository. Use the repository Security tab → Report a vulnerability. If private reporting is not yet available, ask the maintainer for a secure contact channel without sharing exploit details publicly. Do not attach personal documents. Include reproduction steps, expected behavior, affected browser/version and a harmless synthetic input if possible.

## Threat model & controls
- Static, local browser processing; no upload endpoint, database, server-side parser, account system, analytics or remote conversion service. No secrets should be committed. GitHub and network providers still receive normal site-request metadata.
- All enabled conversion jobs run in a dedicated module worker. A cancellation button and 120-second wall-clock watchdog terminate the worker and release references, with failure recovery. This is resource isolation from the UI thread, not a fully independent OS sandbox or a guaranteed memory quota.
- Conservative input/output/entry/expansion limits. ZIP validates directory bounds, local header consistency, compression methods, data descriptors, CRC, overlaps, paths and duplicate names; rejects encrypted/symlink/multi-volume/ZIP64 archives. GZIP output is bounded. Ratio limits deliberately reject some legitimate extremely compressible archives.
- Raster format is checked by magic bytes and dimensions **before** browser decode, with a second dimension check afterwards. SVG and other unrecognized formats are rejected by image tools. Animated images become single-frame output. Browser codecs remain a potential attack surface.
- All native Office extraction uses a bounded XML reader without DTD, custom entity expansion, external relationships or network requests. Native XLSX/DOCX files are generated from escaped data, not external templates.
- Text input is valid UTF-8 only. JSON nesting and structure, spreadsheet sizes and CSV cell counts are bounded. CSV exports neutralize formula-like text by apostrophe-prefixing it; this may alter spreadsheet interpretation of legitimate negative or formula-looking values.
- Downloads use sanitized names, blob URLs and download attributes; arbitrary source/archive files are not rendered inline. Re-encoded image thumbnails only. No antivirus engine or content safety guarantee: a ZIP can contain malicious documents or executables. Do not open untrusted outputs.
- Strict CSP meta policy, no inline script, no dynamic code evaluation, no remote script or analytics, no fetch of user files. Embedded app execution is blocked by JavaScript. The local server and supported header-configurable hosts apply full CSP headers, including the worker script, frame-ancestors, nosniff, referrer and permissions policies.
- GitHub Pages cannot configure custom HTTP response headers directly. The meta CSP protects the page, not independently loaded worker scripts; frame-ancestors is a response-header-only directive. Use a header-capable static host or properly configured edge proxy if full header enforcement is required. References: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy and https://github.com/orgs/community/discussions/54257.
- Public build uses an explicit allowlist; experimental code, tests and package dependencies are excluded. Third-party runtime processing libraries are disabled rather than silently loaded. Official GitHub Actions referenced by verified full commit hashes, limited permissions, no persisted checkout credentials; pinned versions still need maintenance. Dependabot opens update PRs; review each update.
- No persistence of filenames, conversion history or file bytes. Theme preference only. Legacy service worker caching retired to avoid stale vulnerable code. Output files remain on the user's disk if downloaded. Clearing UI releases references and object URLs; it does not securely erase memory or delete downloads.

## Tool finder security

The catalogue finder is a local search of fixed tool definitions, not an interpreter or a processing endpoint. Search is bounded to 120 characters, uses literal token matching, displays names and formats through text nodes, and never loads code from queries. All 43 definitions can be discovered, but engine availability and file compatibility are independent of search rankings. Specialized native conversion is not enabled until the file-header inspection reports a match. Failed, pending, unknown or mismatched inspection blocks that conversion. Generic file operations may handle arbitrary content without executing it. The worker's original validation and engine allowlist remain authoritative even if UI controls are bypassed. This is an additional UI gate, not a substitute for processing-time validation. Guided recommendations and output shortcuts are fixed-catalogue presentation only. The chooser starts without a processing tool selected, and returning to the chooser never grants run permission. The existing worker, size and content checks are unchanged.

## Release checklist
- Run all unit, regression, malformed input and worker lifecycle tests.
- Run browser end-to-end tests in current Chrome, Edge, Firefox and mobile; test cancellation, file signatures, image dimensions, crop, downloads, CSP and real-world inputs.
- Check deployment response headers and HTTPS; verify served files exactly match dist/checksums.json. Checksums are integrity references, not a signature.
- Protect main branch, require passing verification, enable 2FA/passkeys, private reports, secret scanning if available, Dependabot and minimal permissions. Never place credentials in config.js.
- Verify optional libraries separately before any future activation. Do not publish the experimental files in the application artifact.
- Review app and dependency security continuously. No test suite proves absence of exploitable bugs or guarantees always-on availability. Browser memory, browser vulnerabilities, hosting outage and traffic saturation remain residual risks.
