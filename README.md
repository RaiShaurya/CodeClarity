# CodeClarity — Learn while you debug

Hackathon prototype: a local debugging coach, not an autonomous coding agent. It finds selected errors and suspicious patterns, identifies the location, explains the cause, and proposes a reviewed edit where available. It rescans after changes.

## Chrome / Edge
1. Extract `codeclarity-browser.zip` (or open the `browser/` directory in the source archive).
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge. Enable Developer mode.
3. Click **Load unpacked**, select the folder containing `manifest.json`, then pin CodeClarity from the extensions menu.
4. Open an ordinary coding website, click the CodeClarity toolbar icon, then click the code editor. Choose the language if auto-detection fails. Use **Paste code** when the site hides its editor API. **Try demo** supplies a broken JavaScript snippet.
5. Review the explanation and proposed diff, then click **Apply fix**. Clicking the toolbar icon again or the panel close button hides the panel.

For a reliable presentation without extension permissions, open `demo.html` from the extracted browser directory in a normal browser. The demo has a sample text editor and the same diagnostic engine, adapter, and panel. It does not require internet access.

Browser adapter targets: ordinary textareas, Monaco when its public editor/model APIs are exposed, CodeMirror 5, and Ace when its editor instance is exposed. Cross-origin frames, restricted browser pages, CodeMirror 6, hidden editor APIs and other native IDEs are not supported by the browser version. Live mode reads the selected supported field in the active tab only after the user opens the panel; avoid selecting sensitive non-code fields. Paste mode is a separate working copy, not a write into the website.

## VS Code
Install the supplied `codeclarity-0.1.0.vsix` using **Extensions > … > Install from VSIX**, or run `code --install-extension codeclarity-0.1.0.vsix`. Reload if prompted. Alternatively open the `vscode/` source directory in VS Code and launch an Extension Development Host with F5 (select VS Code Extension Development if prompted). No npm install is needed.

Open a JS, TS, Python, C or C++ file. CodeClarity diagnostics appear in Problems and in the editor. Hover for the explanation; use Quick Fix (Ctrl+.) to apply an available edit. The Command Palette command **CodeClarity: Explain current file's findings** lists the local findings and any native language-service errors already reported by VS Code. Native findings are displayed as-is; detailed explanations/fixes are only available for implemented CodeClarity rules. **CodeClarity: Toggle live diagnostics** toggles local checks.

## Demo walkthrough (about 60 seconds)
Open demo.html or use Try demo. The JavaScript snippet contains `if (score = 10)`, `cosnole.log`, and `names.lenght`. Explain why assignment is different from comparison; review and apply `===`, correct the spelling of `console` and `length`, and show the finding count drop to zero. Then select the Python sample to show the missing colon. Emphasise that zero findings is not proof of program correctness.

## Architecture
Browser action → active-tab editor adapter → local diagnostic engine → explanation and diff → explicit user approval → compare source snapshot → editor edit → rescan. Browser engine and VS Code extension share the same engine. JavaScript/TypeScript parsing uses the bundled TypeScript 5.8.3 parser (Apache-2.0); see vendor license and notices. C/C++ and Python use narrow heuristic rules. No API keys, telemetry, remote inference, or code execution.

## Boundaries / next steps
This is an MVP, not a universal debugger or generative AI. It does not do full semantic analysis, type checking, runtime debugging, test-case reasoning, or arbitrary logic correction. The JavaScript parser checks syntax; Python/C++ rules cover only specific common patterns. Warnings can be false positives, so fixes require user approval. The browser uses a snapshot check to reject stale edits. VS Code uses document versions before applying changes. Files over 100,000 characters are not analysed by the UI. JSX/TSX are not supported. Production plans: add real language-server diagnostics (Pyright/clangd), additional editor adapters, test-case feedback and an opt-in AI explanation layer with secret redaction.

## Tests
`node tests/engine.test.js` — 12 passing rule/parser tests.
`python tests/demo_smoke.py` — passed Chromium page-DOM smoke test for live textarea reading, applying edits, rescanning and paste mode; scripts injected into a test document because local navigation is restricted in the test environment. Requires Playwright and Chromium.
`python tests/browser_smoke.py` — optional full extension smoke test; not completed here because Chromium policy blocks extension loading. The VSIX has been packaged and its JavaScript syntax checked, but VS Code runtime installation/activation has not been tested here. Test browser and IDE on your own machine before presenting.
