type ZoneKey = 'REQ' | 'OLD' | 'NEW';
type NodeSummary = {
  id: string;
  name: string;
  type: string;
};

type DetectionResult = Record<ZoneKey, NodeSummary | null>;

type StatePayload = {
  autoDetected: DetectionResult;
  bound: DetectionResult;
  selectedNode: NodeSummary | null;
  message?: string;
  error?: string;
};

function renderNode(node: NodeSummary | null): string {
  if (!node) return '<span class="empty">未识别</span>';
  return `${escapeHtml(node.name)} <span class="meta">(${node.type} · ${node.id})</span>`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function bindZoneActions(zone: ZoneKey) {
  const bindBtn = document.getElementById(`bind-${zone}`);
  const clearBtn = document.getElementById(`clear-${zone}`);

  bindBtn?.addEventListener('click', () => {
    parent.postMessage({ pluginMessage: { type: 'BIND_SELECTED', zone } }, '*');
  });

  clearBtn?.addEventListener('click', () => {
    parent.postMessage({ pluginMessage: { type: 'UNBIND_ZONE', zone } }, '*');
  });
}

function renderState(state: StatePayload) {
  const selected = document.getElementById('selected-node');
  const message = document.getElementById('message');
  const error = document.getElementById('error');

  if (selected) {
    selected.innerHTML = state.selectedNode
      ? `当前选中：${renderNode(state.selectedNode)}`
      : '<span class="empty">当前没有选中节点</span>';
  }

  for (const zone of ['REQ', 'OLD', 'NEW'] as ZoneKey[]) {
    const autoEl = document.getElementById(`auto-${zone}`);
    const boundEl = document.getElementById(`bound-${zone}`);

    if (autoEl) autoEl.innerHTML = renderNode(state.autoDetected[zone]);
    if (boundEl) boundEl.innerHTML = renderNode(state.bound[zone]);
  }

  if (message) {
    message.textContent = state.message ?? '';
    message.style.display = state.message ? 'block' : 'none';
  }

  if (error) {
    error.textContent = state.error ?? '';
    error.style.display = state.error ? 'block' : 'none';
  }
}

function init() {
  document.getElementById('refresh')?.addEventListener('click', () => {
    parent.postMessage({ pluginMessage: { type: 'REFRESH_DETECTION' } }, '*');
  });

  document.getElementById('close')?.addEventListener('click', () => {
    parent.postMessage({ pluginMessage: { type: 'CLOSE_PLUGIN' } }, '*');
  });

  bindZoneActions('REQ');
  bindZoneActions('OLD');
  bindZoneActions('NEW');

  window.onmessage = (event: MessageEvent) => {
    const msg = event.data.pluginMessage;
    if (!msg || msg.type !== 'STATE_UPDATE') return;

    renderState(msg.payload as StatePayload);
  };

  parent.postMessage({ pluginMessage: { type: 'UI_READY' } }, '*');
}

init();
