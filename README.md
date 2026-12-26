NOAH Tools
Free, open-source file utilities that run directly in your browser.

NOAH Tools makes everyday file conversion, compression, and organization simple. The project is designed around usability, local processing, and security-conscious engineering.

Open NOAH Tools

Features · Available tools · Getting started · Security · Contributing
Features
- Free and open source: No subscriptions, accounts, advertisements, or forced watermarks.
- Local file processing: Files are processed on your device rather than sent to an upload or conversion server.
- Guided tool selection: Choose a file and discover recommended actions for its format.
- Searchable toolkit: Find tools by name, file type, or conversion, such as JPG to PNG or CSV to Excel.
- Batch operations: Work with multiple files, reorder inputs, and download results individually or as a ZIP.
- Application document assistant: Prepare photos, signature images, and certificate image bundles.
- Responsive interface: Designed for desktop and mobile, with light and dark themes.
Available tools
Category	Supported operations
Images	Convert to JPG, PNG, or WebP; compress, resize, crop, rotate, flip, and remove original embedded metadata through re-encoding
PDF	Combine images into a PDF
Application documents	Resize photos to specified dimensions, format signature images, and combine certificate images
Documents	DOCX to text, text to DOCX, PPTX to text, and basic Markdown to HTML
Data	CSV/TSV to JSON, JSON to CSV, JSON formatting, CSV/TSV to XLSX, and XLSX to CSV
Archives	Create and extract ZIP files; GZIP compression and decompression
File utilities	Batch rename, file information, SHA-256/SHA-512 checksums, and duplicate detection
Audio	Trim uncompressed PCM WAV files
The v2.1.2 catalogue has 43 tool entries, including 28 enabled native tools. The remaining 15 experimental PDF, OCR, and media tools are intentionally disabled until their processing engines have been validated. Conversion support depends on the actual file format and browser capabilities.
How it works
1. Open the website and choose or drop your files.
2. Select a recommended action, or search the complete toolkit.
3. Adjust the settings for your chosen tool.
4. Process the files and download your results.
Technology stack
- HTML5, CSS3, and vanilla JavaScript
- Web Workers for isolated background processing
- Browser file, canvas, cryptography, and compression APIs
- Python for the local development server
- Node.js for automated tests and static builds
- GitHub Actions and GitHub Pages for deployment
The native release has no third-party runtime dependencies, database, API keys, or server-side conversion service.
Getting started
Clone this repository and start the local server.
git clone https://github.com/shakthi2510/noah-tools.git
cd noah-tools
python server.py
Open http://localhost:8000 in your browser. On Windows, you can also run START_NOAH.bat after installing Python 3.

Run the website through the local server rather than opening index.html directly, because browser module workers require a supported origin.
Testing and production build
Node.js 22+ is required for testing and building, not for using the published website.
npm test
npm run security:test
python tests/server_test.py
npm run build
The production build is generated in dist/. The included GitHub Actions workflow verifies the code and publishes only the allowlisted static assets when configured for GitHub Pages.
Privacy and security
NOAH Tools follows a privacy-first, security-conscious approach:
- File signature and format validation before specialized processing.
- File size, image dimension, archive expansion, and parsing limits.
- Background workers with cancellation and timeout controls.
- Safe handling of filenames and untrusted file content.
- Restricted content security policy and no runtime third-party libraries.
- Experimental processing engines disabled by default.
File contents are not uploaded or persistently stored by the application. Hosting providers may still receive ordinary website request metadata. No application can guarantee complete protection against every vulnerability or browser failure.

The v2.1.2 source passed 368 automated checks and local server/build verification. Independent penetration testing and complete cross-browser/mobile verification are still pending. GitHub Pages has limitations on custom HTTP response headers.

For the threat model, supported limits, and responsible vulnerability reporting, see [SECURITY.md](SECURITY.md). See [TEST_STATUS.md](TEST_STATUS.md) for the release verification record.
Roadmap
- Expand supported document, PDF, and media conversions after security validation.
- Improve compatibility across browsers and mobile devices.
- Continue improving accessibility, performance, and error handling.
- Add utilities based on community feedback.
Contributing
NOAH Tools welcomes feature suggestions, bug reports, and pull requests.
1. Fork the repository.
2. Create a branch for your changes.
3. Run the tests and check the production build.
4. Submit a pull request describing your changes.
Use GitHub Issues for general feedback and feature requests. Report vulnerabilities privately according to [SECURITY.md](SECURITY.md); do not post sensitive files or exploit details in public issues.
License
This project is released under the MIT License.
Developer
Developed and maintained by Shakthi S.

Live website · GitHub profile
