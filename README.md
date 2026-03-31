# goal-driven-design-review

一个可运行的 **Figma 插件 V1 骨架**，用于“目标驱动设计评审”的前置能力搭建。

> 当前版本只实现：插件工程、页面区块识别、基础 UI、主线程和 UI 通信、手动绑定。
> 暂不包含 AI 评审、图片导出、`exportAsync`。

## 功能范围（V1）

- TypeScript + Figma Plugin API + Custom UI（iframe）
- 扫描当前页面顶层节点，自动识别：
  - `[REQ]` 需求区
  - `[OLD]` 旧版方案区（可选）
  - `[NEW]` 新版方案区
- 主线程将识别结果通过 `postMessage` 发送到 UI
- UI 展示自动识别结果和当前绑定状态
- 支持手动将当前选中节点绑定为 REQ / OLD / NEW
- 支持刷新识别、清空绑定、错误与空状态显示

## 项目结构

```text
goal-driven-design-review/
├─ manifest.json
├─ package.json
├─ tsconfig.json
├─ README.md
├─ src/
│  ├─ code.ts
│  ├─ ui.ts
│  └─ ui.html
├─ scripts/
│  ├─ clean.mjs
│  └─ copy-ui-html.mjs
└─ dist/                  # 构建产物（运行 build 后生成）
```

## 本地安装与构建

```bash
npm install
npm run build
```

构建完成后会产出：

- `dist/code.js`
- `dist/ui.js`
- `dist/ui.html`

## 在 Figma Desktop 中导入插件

1. 打开 Figma Desktop。
2. 进入任意设计文件。
3. 打开菜单：**Plugins → Development → Import plugin from manifest...**
4. 选择项目根目录下的 `manifest.json`。
5. 导入后可在：**Plugins → Development → goal-driven-design-review** 运行。

## 如何验证 V1 是否成功

1. 在当前页面创建顶层 Frame（或 Group），命名为：
   - `[REQ] 需求说明`
   - `[OLD] 历史方案`（可选）
   - `[NEW] 当前方案`
2. 运行插件。
3. 检查 UI：
   - 自动识别是否显示三个区块对应节点（未命中时显示“未识别”）。
4. 修改当前选择并点击按钮：
   - `设为需求区` / `设为旧版区` / `设为新版区`
   - 检查“当前绑定”是否更新。
5. 点击“刷新识别”：
   - 检查自动识别结果是否更新。
6. 不选中节点时点击绑定按钮：
   - 应显示错误提示。

## 说明与假设

- 当前仅扫描“当前页面顶层节点”，不递归子节点。
- 自动识别按顶层节点顺序，命中同类标签时仅取第一个。
- `manifest.json` 中已预留 `networkAccess`，但默认不调用任何外部网络服务。
- `package.json` 的 `dev` 脚本当前等同于 `build --watch` 参数透传，适合后续自行扩展为更完善的 watch 流程。