# AGENTS.md — Containers Interactive Guide 局部設定

- **主色與導覽**：`data-ka-accent="blue"`；首頁目錄、導覽選單與上下頁由 [`data/topics.js`](./data/topics.js) → [`site.config.js`](./site.config.js) 驅動。
- **頁面與註冊**：複製 [`topics/_template/index.html`](./topics/_template/index.html) 至 `topics/<slug>/index.html`（必載 `../../shared/containers.css`、`../../data/topics.js`、`../../site.config.js`，設 `data-ka-base="../.."` 與 `data-ka-page="<slug>"`），於 [`data/topics.js`](./data/topics.js) 將主題設為 `status: 'live'`（或新增項目）。
- **Tier 3 樣式與前綴**：容器專屬舞台樣式與互動腳本置於 [`shared/containers.css`](./shared/containers.css) 與 `topics/<slug>/styles.css` / `simulator.js`，統一使用 `.cg-*` 前綴。
