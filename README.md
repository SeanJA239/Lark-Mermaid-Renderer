# Lark Mermaid Renderer

A Tampermonkey userscript that automatically detects and renders Mermaid diagrams directly inside Lark (Feishu) code blocks — no copy-paste to an external tool needed.

---

## Features

- ✅ Auto-detects Mermaid code blocks and renders diagrams in-place
- ✅ Toggle between rendered diagram and source code view
- ✅ Fullscreen mode for complex diagrams (press `Esc` to exit)
- ✅ One-click refresh to re-render after edits
- ✅ Automatic full-width character conversion (e.g. `（` → `(`, `：` → `:`)
- ✅ Clear syntax error messages when a diagram fails to render
- ✅ Lightweight — no backend, no login, no extra apps

---

## Supported Diagram Types

| Type | Keyword |
|---|---|
| Flowchart | `flowchart` / `graph` |
| Sequence Diagram | `sequenceDiagram` |
| Class Diagram | `classDiagram` |
| State Diagram | `stateDiagram` |
| ER Diagram | `erDiagram` |
| User Journey | `journey` |
| Gantt Chart | `gantt` |
| Pie Chart | `pie` |
| Quadrant Chart | `quadrantChart` |
| Requirement Diagram | `requirementDiagram` |
| Git Graph | `gitGraph` |
| Mindmap | `mindmap` |
| Timeline | `timeline` |
| ZenUML | `zenuml` |
| Sankey Diagram | `sankey` |
| XY Chart | `xychart` |
| Block Diagram | `block-beta` |

---

## Supported Platforms

| Platform | Domains |
|---|---|
| Feishu (China) | `*.feishu.cn` |
| Lark Global | `*.larksuite.com` |
| Lark Regional | `*.jp / *.sg / *.us / *.eu / *.hk / *.in.larksuite.com` |

---

## Prerequisites

- A modern browser (Chrome, Firefox, Edge, Safari)
- [Tampermonkey](https://www.tampermonkey.net/) browser extension installed

> **Note:** Violentmonkey or Greasemonkey also work, but Tampermonkey is recommended.

---

## Installation

1. Install **Tampermonkey** from your browser's extension store
   - [Chrome Web Store](https://chrome.google.com/webstore/detail/tampermonkey/dnjadj7olgswduoohyyfpdyveh61oaf)
   - [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/)
2. Click the Tampermonkey icon in your toolbar → **Create a new script**
3. Replace all content with the code from `lark-mermaid-renderer.user.js`
4. Save (`Ctrl + S`)
5. Make sure the script is **enabled** in Tampermonkey's dashboard

> **That's it.** The Mermaid library is loaded automatically from a CDN — no manual downloads needed.

---

## Usage

1. Open any document in Lark / Feishu
2. Paste or type Mermaid code inside a code block, for example:

    flowchart TD A[Start] --> B[Process] B --> C{Decision} C -->|Yes| D[Done] C -->|No| B

3. The diagram will render automatically below the code block

### Toolbar Controls

| Button | Action |
|---|---|
| **Code** | Hide diagram, show source code |
| **Diagram** | Show diagram again (appears on code block when hidden) |
| **Refresh** | Re-render the diagram (useful after editing) |
| **Expand** | Enter fullscreen mode |
| **Esc** | Exit fullscreen mode |

> The toolbar appears on hover in the top-right corner of the rendered diagram.

---

## Troubleshooting

### The diagram is not rendering

- Make sure the code block starts with a valid Mermaid keyword (e.g. `flowchart`, `graph TD`, `sequenceDiagram`)
- Check the browser console (`F12` → Console) for `[Lark Mermaid]` log messages

### "Failed to load Mermaid library"

The script loads Mermaid from `cdn.jsdelivr.net`. If you are on a corporate or restricted network that blocks this CDN:

- Ask your IT team to whitelist `cdn.jsdelivr.net`
- Or see [Configuration](#configuration) below to self-host

### Diagram renders but looks wrong

- Try clicking **Refresh** after editing
- Check for full-width characters in your code — the script converts most common ones automatically, but unusual characters may still cause issues

### The code block is not detected

The script targets code blocks matching the selector `.editor-kit-code-block`. If Lark updates its UI and this selector changes, the script will need to be updated.

---

## Configuration

The following values can be adjusted at the top of the script if needed:

| Variable | Default | Description |
|---|---|---|
| `CODE_BLOCK_SELECTOR` | `.editor-kit-code-block` | CSS selector for Lark code blocks |
| `MERMAID_KEYWORDS` | *(see list above)* | Keywords used to detect Mermaid code |

To self-host the Mermaid library, replace the `@require` URL in the script header:

```javascript
// @require      https://your-own-server.com/mermaid.min.js
