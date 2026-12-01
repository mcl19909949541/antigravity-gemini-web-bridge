import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

const app = new App({ name: 'Gemini Web Bridge', version: '1.0.0' }, {});

const statusBadge = document.getElementById('status-badge');
const quotaText = document.getElementById('quota-text');
const messagesEl = document.getElementById('messages');
const promptEl = document.getElementById('prompt');
const modeEl = document.getElementById('mode');
const sendBtn = document.getElementById('send-btn');
const newChatBtn = document.getElementById('new-chat-btn');
const refreshBtn = document.getElementById('refresh-btn');
const browserBtn = document.getElementById('browser-btn');

let busy = false;
let refreshInFlight = false;
let autoRefreshTimer = null;
let canMessageHost = false;
let lastRenderedChatId = null;

function applyTheme(ctx) {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
}

function renderHistoryIfReady(state) {
  if (state?.chatId && state.chatId !== lastRenderedChatId && Array.isArray(state.history)) {
    lastRenderedChatId = state.chatId;
    if (state.history.length > 0) {
      messagesEl.innerHTML = '';
      for (const item of state.history) {
        if (item && item.role && item.text) {
          appendMessage(item.role, item.text);
        }
      }
    }
  }
}

function updateStatusUI(state) {
  if (autoRefreshTimer) {
    clearTimeout(autoRefreshTimer);
    autoRefreshTimer = null;
  }
  renderHistoryIfReady(state);
  if (!state || !state.online) {
    if (state?.starting) {
      statusBadge.textContent = 'Starting...';
      statusBadge.className = 'badge warn';
      quotaText.textContent = state.error || 'Starting built-in engine...';
      autoRefreshTimer = setTimeout(refreshStatus, 3000);
      return;
    }
    statusBadge.textContent = 'Bridge Offline';
    statusBadge.className = 'badge err';
    quotaText.textContent = state?.error || 'Click Refresh to start built-in engine.';
    return;
  }
  const extConnected = Boolean(state.extensionConnected);
  statusBadge.textContent = extConnected ? 'Connected' : 'Extension Waiting';
  statusBadge.className = extConnected ? 'badge ok' : 'badge warn';
  const model = state.activeModel || 'Gemini Web';
  const mode = state.chatMode || 'Task';
  const cur = state.currentPct != null ? `${state.currentPct}%` : '--';
  const wk = state.weeklyPct != null ? `${state.weeklyPct}%` : '--';
  quotaText.textContent = `${model} · ${mode} · Session ${cur} · Week ${wk}`;
}

function appendMessage(role, text) {
  const wrap = document.createElement('div');
  wrap.className = `msg ${role}`;

  const body = document.createElement('div');
  body.className = 'msg-body';
  body.textContent = text;
  wrap.appendChild(body);

  if (role === 'assistant' && canMessageHost && text) {
    const actions = document.createElement('div');
    actions.className = 'msg-actions';
    const insertBtn = document.createElement('button');
    insertBtn.type = 'button';
    insertBtn.className = 'mini-btn';
    insertBtn.textContent = 'Send to Antigravity';
    insertBtn.onclick = async () => {
      insertBtn.disabled = true;
      try {
        await app.sendMessage({
          role: 'user',
          content: [{ type: 'text', text: `[From Gemini Web]\n${text}` }],
        });
        insertBtn.textContent = 'Sent';
      } catch {
        insertBtn.textContent = 'Failed';
      }
    };
    actions.appendChild(insertBtn);
    wrap.appendChild(actions);
  }

  messagesEl.appendChild(wrap);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return body;
}

async function refreshStatus() {
  if (refreshInFlight) return;
  refreshInFlight = true;
  try {
    const res = await app.callServerTool({ name: 'app_web_status', arguments: {} });
    updateStatusUI(res?.structuredContent);
  } catch (err) {
    updateStatusUI({ online: false, error: err?.message || String(err) });
  } finally {
    refreshInFlight = false;
  }
}

async function sendPrompt() {
  const prompt = promptEl.value.trim();
  if (!prompt || busy) return;

  busy = true;
  sendBtn.disabled = true;
  promptEl.value = '';
  appendMessage('user', prompt);
  const replyEl = appendMessage('assistant', 'Thinking on Gemini Web...');

  try {
    const res = await app.callServerTool({
      name: 'app_web_ask',
      arguments: { prompt, mode: modeEl.value },
    });
    const text = res?.structuredContent?.reply || res?.content?.[0]?.text || '(Empty response)';
    replyEl.textContent = text;
    if (res?.structuredContent?.state) {
      updateStatusUI(res.structuredContent.state);
    } else {
      refreshStatus();
    }
  } catch (err) {
    replyEl.textContent = `Error: ${err?.message || String(err)}`;
  } finally {
    busy = false;
    sendBtn.disabled = false;
    promptEl.focus();
  }
}

sendBtn.addEventListener('click', sendPrompt);
promptEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendPrompt();
  }
});

newChatBtn.addEventListener('click', async () => {
  if (busy) return;
  try {
    await app.callServerTool({ name: 'app_web_new_chat', arguments: {} });
    messagesEl.innerHTML = '';
    appendMessage('system', 'Started a fresh Gemini Web conversation.');
    refreshStatus();
  } catch (err) {
    appendMessage('system', `New chat failed: ${err?.message || String(err)}`);
  }
});

refreshBtn.addEventListener('click', refreshStatus);

browserBtn.addEventListener('click', async () => {
  browserBtn.disabled = true;
  try {
    await app.callServerTool({ name: 'app_web_toggle_browser', arguments: { action: 'toggle' } });
  } catch (err) {
    appendMessage('system', `Browser toggle failed: ${err?.message || String(err)}`);
  } finally {
    browserBtn.disabled = false;
  }
});

app.ontoolresult = (result) => {
  if (result?.structuredContent?.state) {
    updateStatusUI(result.structuredContent.state);
  }
};

app.onhostcontextchanged = (ctx) => applyTheme(ctx);

await app.connect();
applyTheme(app.getHostContext());
canMessageHost = Boolean(app.getHostCapabilities()?.message);
await refreshStatus();
