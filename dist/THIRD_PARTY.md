# Third-party usage
The enabled public build has no third-party runtime JavaScript or WebAssembly processing dependencies. It uses web platform features, browser codecs and original MIT-licensed application code.

The source archive preserves earlier experimental code under experimental/. Its prior dependencies (PDF-lib, PDF.js, Tesseract, FFmpeg and language model) are not installed, loaded or copied to dist. Their license, vulnerability, memory and compatibility status must be rechecked before any future use. FFmpeg core and codec redistribution obligations must be satisfied separately.

CI uses pinned official GitHub Actions and GitHub-hosted runners; these are build/deploy dependencies with separate licenses and ongoing patch requirements. Review Dependabot updates. Browser test dependencies are local test-only tools, not runtime distribution.
