# AGENTS.md — Containers Interactive Guide 開發規範

本 Repo 屬 **Knowledge Atlas（`framework/v1`）** 成員知識庫；全站共通規則（純靜態、統一外殼、Tier 1/2/3、嚴禁硬編碼色碼與 `validate.mjs`／`preview.mjs` 驗證）一律遵循總站 `beexify.github.io/AGENTS.md` 與 `knowledge-atlas-framework` Skill，動手前必先查閱總站 `beexify.github.io/DESIGN.md` 與 `beexify.github.io/framework/v1/COMPONENTS.md`。

## 本 Repo 專屬設定

- **主色與導覽**：`data-ka-accent="blue"`；導覽選單與上下頁由 [`data/topics.js`](./data/topics.js) → [`site.config.js`](./site.config.js) 驅動。
- **Tier 3 舞台與前綴**：容器專屬舞台（VM vs 容器堆疊圖、Namespaces 視角切換器、cgroups 水位模擬、OverlayFS 分層實驗室、生命週期畫布、OCI 生態堆疊）置於 [`shared/containers.css`](./shared/containers.css) 與 `topics/<slug>/styles.css` / `simulator.js`，統一使用 `.cg-*` 前綴，不污染 `.ka-*`、不寫裸元素重設。

## 新增容器主題 SOP（3 步驟）

1. 複製 [`topics/_template/index.html`](./topics/_template/index.html) 至 `topics/<new-slug>/index.html`（引入 `framework.css`、`../../shared/containers.css`、`../../data/topics.js`、`../../site.config.js`、`registry.js`、`ka.js`；設定 `<html lang="zh-Hant" data-ka-accent="blue">` 與 `<body data-ka-base="../.." data-ka-page="<new-slug>">`）。
2. 於 [`data/topics.js`](./data/topics.js) 將目標主題設為 `status: 'live'`（或新增一筆物件），首頁目錄、導覽選單與上下頁即會自動同步。
3. 同步更新總站 `beexify.github.io/framework/v1/registry.js` 的 `topicCount` 與 `updatedAt`，並於 `beexify.github.io` 執行 `node scripts/validate.mjs` 確認全數 `PASS`。
