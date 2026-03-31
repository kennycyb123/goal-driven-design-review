/// <reference types="@figma/plugin-typings" />

type ZoneKey = 'REQ' | 'OLD' | 'NEW';

type NodeSummary = {
  id: string;
  name: string;
  type: string;
};

type DetectionResult = {
  REQ: NodeSummary | null;
  OLD: NodeSummary | null;
  NEW: NodeSummary | null;
};

type BindingState = {
  REQ: string | null;
  OLD: string | null;
  NEW: string | null;
};

type StatePayload = {
  autoDetected: DetectionResult;
  bound: DetectionResult;
  selectedNode: NodeSummary | null;
  message?: string;
  error?: string;
};

const PLUGIN_WINDOW = { width: 420, height: 560 };

let autoDetected: DetectionResult = {
  REQ: null,
  OLD: null,
  NEW: null,
};

const bindings: BindingState = {
  REQ: null,
  OLD: null,
  NEW: null,
};

figma.showUI(__html__, {
  width: PLUGIN_WINDOW.width,
  height: PLUGIN_WINDOW.height,
  themeColors: true,
});

function summarizeNode(node: SceneNode): NodeSummary {
  return {
    id: node.id,
    name: node.name,
    type: node.type,
  };
}

function toSummaryById(nodeId: string | null): NodeSummary | null {
  if (!nodeId) return null;

  const node = figma.getNodeById(nodeId);
  if (!node || node.removed || node.type === 'PAGE' || node.type === 'DOCUMENT') {
    return null;
  }

  return summarizeNode(node as SceneNode);
}

function hasLiveNode(nodeId: string | null): boolean {
  if (!nodeId) return false;
  const node = figma.getNodeById(nodeId);
  return Boolean(node && !node.removed && node.type !== 'PAGE' && node.type !== 'DOCUMENT');
}

function matchZoneByName(node: SceneNode): ZoneKey | null {
  const name = node.name.toUpperCase();
  if (name.includes('[REQ]')) return 'REQ';
  if (name.includes('[OLD]')) return 'OLD';
  if (name.includes('[NEW]')) return 'NEW';
  return null;
}

async function detectZones(): Promise<DetectionResult> {
  await figma.currentPage.loadAsync();

  const result: DetectionResult = {
    REQ: null,
    OLD: null,
    NEW: null,
  };

  const topLevelNodes = figma.currentPage.children;
  for (const node of topLevelNodes) {
    const zone = matchZoneByName(node);
    if (!zone) continue;

    if (!result[zone]) {
      result[zone] = summarizeNode(node);
    }
  }

  return result;
}

function getCurrentSelectionSummary(): NodeSummary | null {
  const selected = figma.currentPage.selection[0];
  if (!selected) return null;
  return summarizeNode(selected);
}

function getBoundSummaries(): DetectionResult {
  return {
    REQ: toSummaryById(bindings.REQ),
    OLD: toSummaryById(bindings.OLD),
    NEW: toSummaryById(bindings.NEW),
  };
}

function syncBindingFallbacksFromDetection() {
  for (const zone of ['REQ', 'OLD', 'NEW'] as ZoneKey[]) {
    if (hasLiveNode(bindings[zone])) continue;
    const autoNode = autoDetected[zone];
    bindings[zone] = autoNode ? autoNode.id : null;
  }
}

function pushState(payload: Partial<StatePayload> = {}) {
  const state: StatePayload = {
    autoDetected,
    bound: getBoundSummaries(),
    selectedNode: getCurrentSelectionSummary(),
    ...payload,
  };

  figma.ui.postMessage({ type: 'STATE_UPDATE', payload: state });
}

async function refreshDetection(notifyMessage?: string) {
  try {
    autoDetected = await detectZones();
    syncBindingFallbacksFromDetection();

    pushState({
      message: notifyMessage,
      error: undefined,
    });
  } catch (error) {
    pushState({
      error: error instanceof Error ? error.message : '识别失败，请重试。',
    });
  }
}

figma.on('selectionchange', () => {
  pushState();
});

figma.on('currentpagechange', () => {
  refreshDetection('已切换页面并刷新识别结果。');
});

figma.ui.onmessage = async (msg: { type: string; zone?: ZoneKey }) => {
  switch (msg.type) {
    case 'UI_READY':
      await refreshDetection();
      break;

    case 'REFRESH_DETECTION':
      await refreshDetection('已刷新自动识别结果。');
      break;

    case 'BIND_SELECTED': {
      const zone = msg.zone;
      if (!zone) {
        pushState({ error: '缺少绑定目标区块。' });
        return;
      }

      const selected = figma.currentPage.selection[0];
      if (!selected) {
        pushState({ error: `请先选择一个节点，再绑定到 [${zone}]。` });
        return;
      }

      bindings[zone] = selected.id;
      pushState({
        message: `已将当前选中节点绑定为 [${zone}]。`,
        error: undefined,
      });
      break;
    }

    case 'UNBIND_ZONE': {
      const zone = msg.zone;
      if (!zone) {
        pushState({ error: '缺少解绑目标区块。' });
        return;
      }

      bindings[zone] = null;
      pushState({
        message: `已清空 [${zone}] 绑定。`,
        error: undefined,
      });
      break;
    }

    case 'CLOSE_PLUGIN':
      figma.closePlugin();
      break;

    default:
      pushState({ error: `未知消息类型：${msg.type}` });
  }
};
