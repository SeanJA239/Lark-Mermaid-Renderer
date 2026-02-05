// ==UserScript==
// @name         Lark Mermaid Renderer
// @namespace    https://github.com/lark-mermaid
// @version      1.0.0
// @description  Render Mermaid diagrams as overlays on Lark/Feishu code blocks
// @author       You
// @match        https://*.feishu.cn/*
// @match        https://*.cn.feishu.cn/*
// @match        https://*.larksuite.com/*
// @match        https://*.jp.larksuite.com/*
// @match        https://*.sg.larksuite.com/*
// @match        https://*.us.larksuite.com/*
// @match        https://*.eu.larksuite.com/*
// @match        https://*.hk.larksuite.com/*
// @match        https://*.in.larksuite.com/*
// @require      https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js
// @grant        GM_addStyle
// @run-at       document-idle
// ==/UserScript==

/* globals mermaid */

(function() {
    'use strict';

    // ============================================================
    // CONFIGURATION - Lark/Feishu code block selector
    // ============================================================
    const CODE_BLOCK_SELECTOR = '.editor-kit-code-block';

    // Mermaid keywords to detect
    const MERMAID_KEYWORDS = [
        'graph ', 'graph\n',
        'flowchart ', 'flowchart\n',
        'sequenceDiagram',
        'classDiagram',
        'stateDiagram',
        'erDiagram',
        'journey',
        'gantt',
        'pie ',
        'quadrantChart',
        'requirementDiagram',
        'gitGraph',
        'mindmap',
        'timeline',
        'zenuml',
        'sankey',
        'xychart',
        'block-beta'
    ];

    // Track processed code blocks
    const processedBlocks = new WeakSet();
    let renderCounter = 0;

    // ============================================================
    // STYLES
    // ============================================================
    try {
    GM_addStyle(`
        .mermaid-overlay-container {
            width: 100%;
            position: relative;
        }

        .mermaid-overlay-container .mermaid-code-hidden {
            display: none !important;
        }

        .mermaid-overlay {
            background: #ffffff;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            padding: 16px;
            padding-top: 40px;
            box-sizing: border-box;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
            margin-bottom: 8px;
            position: relative;
        }

        .mermaid-overlay.hidden {
            display: none;
        }

        .mermaid-overlay svg {
            max-width: 100%;
            height: auto;
        }

        .mermaid-toolbar {
            position: absolute;
            top: 8px;
            right: 8px;
            display: flex;
            align-items: center;
            gap: 2px;
            background: #ffffff;
            border: 1px solid #e5e7eb;
            border-radius: 20px;
            padding: 4px 8px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
            opacity: 1;
            transform: translateY(0);
            transition: opacity 0.3s ease, transform 0.3s ease;
        }

        .mermaid-overlay:not(:hover) .mermaid-toolbar {
            opacity: 0;
            transform: translateY(-8px);
            pointer-events: none;
        }

        .mermaid-toolbar-divider {
            width: 1px;
            height: 16px;
            background: #e5e7eb;
            margin: 0 4px;
        }

        .mermaid-btn {
            padding: 4px 6px;
            font-size: 11px;
            font-weight: 500;
            border: none;
            border-radius: 4px;
            background: transparent;
            color: #6b7280;
            cursor: pointer;
            transition: all 0.15s ease;
            display: flex;
            align-items: center;
            gap: 4px;
        }

        .mermaid-btn:hover {
            background: #f3f4f6;
            color: #374151;
        }

        .mermaid-btn svg {
            width: 14px;
            height: 14px;
            stroke: currentColor;
            stroke-width: 1.5;
            fill: none;
        }

        .mermaid-diagram {
            display: flex;
            justify-content: center;
            align-items: center;
            overflow: auto;
        }

        .mermaid-error {
            background: #fef2f2;
            border: 1px solid #fecaca;
            border-radius: 6px;
            padding: 12px;
            color: #dc2626;
            font-family: monospace;
            font-size: 12px;
            white-space: pre-wrap;
            word-break: break-word;
        }

        .mermaid-error-title {
            font-weight: 600;
            margin-bottom: 8px;
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .mermaid-indicator {
            position: absolute;
            top: 4px;
            right: 4px;
            z-index: 5;
        }

        .mermaid-indicator .mermaid-btn {
            background: #ffffff;
            border: 1px solid #e5e7eb;
            border-radius: 16px;
            padding: 4px 10px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
        }

        .mermaid-indicator .mermaid-btn:hover {
            background: #f3f4f6;
        }

        /* Fullscreen mode */
        .mermaid-overlay.fullscreen {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            z-index: 99999;
            border-radius: 0;
            margin: 0;
            padding: 60px 40px 40px;
            overflow: auto;
        }

        .mermaid-overlay.fullscreen .mermaid-toolbar {
            position: fixed;
            top: 16px;
            right: 16px;
        }

        .mermaid-overlay.fullscreen .mermaid-diagram {
            min-height: calc(100vh - 120px);
        }
    `);
    console.log('[Lark Mermaid] Styles injected');
    } catch (e) {
        console.error('[Lark Mermaid] Failed to inject styles:', e);
    }

    // ============================================================
    // MERMAID INITIALIZATION
    // ============================================================
    function initMermaid() {
        if (typeof mermaid !== 'undefined') {
            mermaid.initialize({
                startOnLoad: false,
                theme: 'default',
                securityLevel: 'loose',
                flowchart: {
                    useMaxWidth: true,
                    htmlLabels: true
                },
                sequence: {
                    useMaxWidth: true
                }
            });
            console.log('[Lark Mermaid] Mermaid initialized');
            return true;
        }
        return false;
    }

    // ============================================================
    // UTILITY FUNCTIONS
    // ============================================================
    function isMermaidCode(text) {
        const trimmed = text.trim();
        return MERMAID_KEYWORDS.some(keyword => trimmed.startsWith(keyword));
    }

    // Convert full-width characters to ASCII and fix common syntax issues
    function normalizeCode(code) {
        let normalized = code
            .replace(/［/g, '[')
            .replace(/］/g, ']')
            .replace(/（/g, '(')
            .replace(/）/g, ')')
            .replace(/｛/g, '{')
            .replace(/｝/g, '}')
            .replace(/＜/g, '<')
            .replace(/＞/g, '>')
            .replace(/：/g, ':')
            .replace(/；/g, ';')
            .replace(/，/g, ',')
            .replace(/｜/g, '|');

        // Fix quotes inside node text: convert "x" or "x" to 'x' or #quot;x#quot;
        // Mermaid uses " for node text wrapping, so inner quotes cause issues
        normalized = normalized.replace(/"/g, '#quot;').replace(/"/g, '#quot;');
        normalized = normalized.replace(/'/g, '#apos;');

        // Also handle regular quotes inside brackets - replace with HTML entities
        // Match content inside [...] and escape quotes within
        normalized = normalized.replace(/\[([^\]]*)\]/g, (match, content) => {
            const escaped = content.replace(/"/g, '#quot;');
            return '[' + escaped + ']';
        });

        return normalized;
    }

    function getCodeBlockText(element) {
        // Lark/Feishu specific: extract text from code-block-zone-container
        const codeZone = element.querySelector('.code-block-zone-container');
        if (codeZone) {
            // Get all code lines
            const lines = codeZone.querySelectorAll('.code-line-wrapper');
            if (lines.length > 0) {
                const codeLines = [];
                lines.forEach(line => {
                    // Get text from spans, excluding the enter marker spans
                    const spans = line.querySelectorAll('span[data-string="true"]:not([data-enter="true"])');
                    let lineText = '';
                    spans.forEach(span => {
                        lineText += span.textContent || '';
                    });
                    codeLines.push(lineText);
                });
                return codeLines.join('\n');
            }
            // Fallback: get all text content from zone
            return codeZone.textContent || '';
        }
        // Generic fallback
        const codeElement = element.querySelector('code') || element;
        return codeElement.textContent || codeElement.innerText || '';
    }

    function generateId() {
        return `mermaid-diagram-${Date.now()}-${++renderCounter}`;
    }

    // ============================================================
    // RENDERING
    // ============================================================
    async function renderMermaid(code, containerId) {
        try {
            // Normalize full-width characters to ASCII
            const normalizedCode = normalizeCode(code.trim());
            const { svg } = await mermaid.render(containerId, normalizedCode);
            return { success: true, svg };
        } catch (error) {
            console.error('[Lark Mermaid] Render error:', error);
            return { success: false, error: error.message || 'Unknown rendering error' };
        }
    }

    function createOverlay(codeBlock) {
        const code = getCodeBlockText(codeBlock);
        if (!isMermaidCode(code)) return;

        // Create container wrapper
        const container = document.createElement('div');
        container.className = 'mermaid-overlay-container';

        // Wrap the original code block
        codeBlock.parentNode.insertBefore(container, codeBlock);
        container.appendChild(codeBlock);

        // Create overlay
        const overlay = document.createElement('div');
        overlay.className = 'mermaid-overlay';

        // SVG Icons (Lucide-style)
        const icons = {
            code: '<svg viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>',
            refresh: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path></svg>',
            expand: '<svg viewBox="0 0 24 24"><path d="M15 3h6v6"></path><path d="M9 21H3v-6"></path><path d="M21 3l-7 7"></path><path d="M3 21l7-7"></path></svg>',
            collapse: '<svg viewBox="0 0 24 24"><path d="M4 14h6v6"></path><path d="M20 10h-6V4"></path><path d="M14 10l7-7"></path><path d="M3 21l7-7"></path></svg>',
            diagram: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>'
        };

        // Create toolbar
        const toolbar = document.createElement('div');
        toolbar.className = 'mermaid-toolbar';

        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'mermaid-btn';
        toggleBtn.innerHTML = icons.code + '<span>Code</span>';
        toggleBtn.title = 'Show source code';

        const rerenderBtn = document.createElement('button');
        rerenderBtn.className = 'mermaid-btn';
        rerenderBtn.innerHTML = icons.refresh + '<span>Refresh</span>';
        rerenderBtn.title = 'Re-render diagram';

        // Divider
        const divider = document.createElement('div');
        divider.className = 'mermaid-toolbar-divider';

        const expandBtn = document.createElement('button');
        expandBtn.className = 'mermaid-btn';
        expandBtn.innerHTML = icons.expand;
        expandBtn.title = 'Fullscreen';

        toolbar.appendChild(toggleBtn);
        toolbar.appendChild(rerenderBtn);
        toolbar.appendChild(divider);
        toolbar.appendChild(expandBtn);

        // Create diagram container
        const diagramContainer = document.createElement('div');
        diagramContainer.className = 'mermaid-diagram';

        overlay.appendChild(toolbar);
        overlay.appendChild(diagramContainer);

        // Insert overlay BEFORE code block so it appears in same position
        container.insertBefore(overlay, codeBlock);

        // State
        let isShowingDiagram = true;
        let isFullscreen = false;

        // Hide code block initially (show diagram)
        codeBlock.classList.add('mermaid-code-hidden');

        // Toggle handler
        toggleBtn.addEventListener('click', () => {
            isShowingDiagram = !isShowingDiagram;
            if (isShowingDiagram) {
                overlay.classList.remove('hidden');
                codeBlock.classList.add('mermaid-code-hidden');
                toggleBtn.innerHTML = icons.code + '<span>Code</span>';
            } else {
                overlay.classList.add('hidden');
                codeBlock.classList.remove('mermaid-code-hidden');
                toggleBtn.innerHTML = icons.diagram + '<span>Diagram</span>';
            }
        });

        // Fullscreen handler
        expandBtn.addEventListener('click', () => {
            isFullscreen = !isFullscreen;
            if (isFullscreen) {
                overlay.classList.add('fullscreen');
                expandBtn.innerHTML = icons.collapse;
                expandBtn.title = 'Exit fullscreen';
                document.body.style.overflow = 'hidden';
            } else {
                overlay.classList.remove('fullscreen');
                expandBtn.innerHTML = icons.expand;
                expandBtn.title = 'Fullscreen';
                document.body.style.overflow = '';
            }
        });

        // ESC key to exit fullscreen
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isFullscreen) {
                isFullscreen = false;
                overlay.classList.remove('fullscreen');
                expandBtn.innerHTML = icons.expand;
                expandBtn.title = 'Fullscreen';
                document.body.style.overflow = '';
            }
        });

        // Re-render handler
        const doRender = async () => {
            const currentCode = getCodeBlockText(codeBlock);
            const id = generateId();
            const result = await renderMermaid(currentCode, id);

            if (result.success) {
                diagramContainer.innerHTML = result.svg;
            } else {
                diagramContainer.innerHTML = `
                    <div class="mermaid-error">
                        <div class="mermaid-error-title">Syntax Error</div>
                        <div>${escapeHtml(result.error)}</div>
                    </div>
                `;
            }

            // Show diagram after render
            if (!isShowingDiagram) {
                isShowingDiagram = true;
                overlay.classList.remove('hidden');
                codeBlock.classList.add('mermaid-code-hidden');
                toggleBtn.innerHTML = icons.code + '<span>Code</span>';
            }
        };

        rerenderBtn.addEventListener('click', doRender);

        // Initial render
        doRender();

        // Create indicator button when code is visible
        const indicator = document.createElement('div');
        indicator.className = 'mermaid-indicator';
        const showDiagramBtn = document.createElement('button');
        showDiagramBtn.className = 'mermaid-btn';
        showDiagramBtn.innerHTML = icons.diagram + '<span>Diagram</span>';
        showDiagramBtn.addEventListener('click', () => {
            isShowingDiagram = true;
            overlay.classList.remove('hidden');
            codeBlock.classList.add('mermaid-code-hidden');
            toggleBtn.innerHTML = icons.code + '<span>Code</span>';
        });
        indicator.appendChild(showDiagramBtn);

        // Update indicator visibility based on overlay state
        const updateIndicator = () => {
            if (overlay.classList.contains('hidden')) {
                codeBlock.classList.remove('mermaid-code-hidden');
                if (!codeBlock.contains(indicator)) {
                    codeBlock.style.position = 'relative';
                    codeBlock.appendChild(indicator);
                }
            } else {
                codeBlock.classList.add('mermaid-code-hidden');
                if (codeBlock.contains(indicator)) {
                    codeBlock.removeChild(indicator);
                }
            }
        };

        // Observe overlay visibility changes
        const observer = new MutationObserver(updateIndicator);
        observer.observe(overlay, { attributes: true, attributeFilter: ['class'] });

        return container;
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ============================================================
    // SCANNER
    // ============================================================
    function scanForCodeBlocks() {
        const codeBlocks = document.querySelectorAll(CODE_BLOCK_SELECTOR);
        console.log(`[Lark Mermaid] Scanning... found ${codeBlocks.length} code block(s)`);

        codeBlocks.forEach((block, index) => {
            // Skip already processed
            if (processedBlocks.has(block)) return;
            if (block.closest('.mermaid-overlay-container')) return;

            const code = getCodeBlockText(block);
            console.log(`[Lark Mermaid] Block ${index + 1} content preview:`, code.substring(0, 50));

            if (isMermaidCode(code)) {
                console.log('[Lark Mermaid] Found Mermaid code block, creating overlay...');
                processedBlocks.add(block);
                createOverlay(block);
            }
        });
    }

    // ============================================================
    // MUTATION OBSERVER
    // ============================================================
    function setupObserver() {
        const observer = new MutationObserver((mutations) => {
            let shouldScan = false;

            for (const mutation of mutations) {
                if (mutation.addedNodes.length > 0) {
                    shouldScan = true;
                    break;
                }
            }

            if (shouldScan) {
                // Debounce scanning
                clearTimeout(setupObserver.timeout);
                setupObserver.timeout = setTimeout(scanForCodeBlocks, 300);
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        console.log('[Lark Mermaid] MutationObserver active');
    }

    // ============================================================
    // INITIALIZATION
    // ============================================================
    function init() {
        console.log('[Lark Mermaid] Initializing...');

        // Wait for mermaid to be available
        let attempts = 0;
        const maxAttempts = 50;

        const tryInit = () => {
            if (initMermaid()) {
                setupObserver();
                scanForCodeBlocks();

                // Also scan after a delay for lazy-loaded content
                setTimeout(scanForCodeBlocks, 1000);
                setTimeout(scanForCodeBlocks, 3000);
            } else if (attempts < maxAttempts) {
                attempts++;
                setTimeout(tryInit, 100);
            } else {
                console.error('[Lark Mermaid] Failed to load Mermaid library');
            }
        };

        tryInit();
    }

    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
