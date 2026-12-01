import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const result = await esbuild.build({
  entryPoints: [path.join(dir, 'app.js')],
  bundle: true,
  format: 'esm',
  minify: true,
  write: false,
});

const jsCode = result.outputFiles[0].text;
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Gemini Web Bridge</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 12px;
    background: var(--color-background-primary, #111418);
    color: var(--color-text-primary, #e6edf3);
    font-family: var(--font-sans, system-ui, -apple-system, sans-serif);
    font-size: 13px;
    display: flex;
    flex-direction: column;
    height: 100vh;
    gap: 10px;
  }
  .header {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 10px;
    border-radius: 8px;
    background: var(--color-background-secondary, #1b2028);
    border: 1px solid var(--color-border-primary, #2b323d);
  }
  .header-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .title { font-weight: 600; font-size: 13px; }
  .badge {
    font-size: 11px;
    padding: 2px 8px;
    border-radius: 999px;
    font-weight: 600;
  }
  .badge.ok { background: var(--color-background-success, #163b24); color: var(--color-text-success, #4ade80); }
  .badge.warn { background: var(--color-background-warning, #3b2f13); color: var(--color-text-warning, #facc15); }
  .badge.err { background: var(--color-background-danger, #3b181c); color: var(--color-text-danger, #f87171); }
  .quota {
    font-size: 11px;
    color: var(--color-text-secondary, #9aa4b2);
  }
  .toolbar {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  select, button {
    font: inherit;
    border-radius: 6px;
    border: 1px solid var(--color-border-primary, #2b323d);
    background: var(--color-background-secondary, #1b2028);
    color: var(--color-text-primary, #e6edf3);
    padding: 4px 8px;
    cursor: pointer;
  }
  button:disabled { opacity: 0.55; cursor: not-allowed; }
  .messages {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-right: 2px;
  }
  .msg {
    padding: 8px 10px;
    border-radius: 8px;
    white-space: pre-wrap;
    word-break: break-word;
    line-height: 1.45;
  }
  .msg.user {
    align-self: flex-end;
    max-width: 88%;
    background: var(--color-background-info, #1c3554);
    border: 1px solid var(--color-border-info, #2d5382);
  }
  .msg.assistant {
    align-self: stretch;
    background: var(--color-background-secondary, #1b2028);
    border: 1px solid var(--color-border-primary, #2b323d);
  }
  .msg.system {
    align-self: center;
    font-size: 11px;
    color: var(--color-text-secondary, #9aa4b2);
  }
  .msg-actions {
    margin-top: 6px;
    display: flex;
    justify-content: flex-end;
  }
  .mini-btn {
    font-size: 11px;
    padding: 2px 7px;
  }
  .composer {
    display: flex;
    gap: 6px;
    align-items: flex-end;
  }
  textarea {
    flex: 1;
    min-height: 54px;
    max-height: 140px;
    resize: vertical;
    font: inherit;
    padding: 8px;
    border-radius: 8px;
    border: 1px solid var(--color-border-primary, #2b323d);
    background: var(--color-background-secondary, #1b2028);
    color: var(--color-text-primary, #e6edf3);
  }
  .send-btn {
    height: 36px;
    padding: 0 14px;
    font-weight: 600;
  }
</style>
</head>
<body>
  <div class="header">
    <div class="header-top">
      <span class="title">Gemini Web Bridge (0 Main Quota)</span>
      <span id="status-badge" class="badge warn">Checking...</span>
    </div>
    <div id="quota-text" class="quota">Connecting to 127.0.0.1:18765...</div>
    <div class="toolbar">
      <select id="mode">
        <option value="chat">Chat Mode</option>
        <option value="task">Task Mode</option>
      </select>
      <button id="new-chat-btn" type="button">New Chat</button>
      <button id="refresh-btn" type="button">Refresh</button>
      <button id="browser-btn" type="button">Browser</button>
    </div>
  </div>

  <div id="messages" class="messages">
    <div class="msg system">Ask Gemini Web directly here without spending Antigravity main quota.</div>
  </div>

  <div class="composer">
    <textarea id="prompt" placeholder="Ask Gemini Web... (Enter to send, Shift+Enter for newline)"></textarea>
    <button id="send-btn" class="send-btn" type="button">Send</button>
  </div>

  <script type="module">${jsCode}</script>
</body>
</html>`;

fs.writeFileSync(path.join(dir, 'panel.html'), html, 'utf8');
console.log('Built ui/panel.html:', Buffer.byteLength(html, 'utf8'), 'bytes');
