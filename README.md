# Containers Interactive Guide · 容器化原理與實戰互動圖解

本專案為 **Knowledge Atlas（個人知識圖譜）** 成員知識庫，採用純靜態 HTML/CSS/Vanilla JS 與中央框架 [`framework/v1`](https://beexify.github.io/showcase/) 建置，透過 GitHub Pages 發布。

- **線上閱讀**：[https://beexify.github.io/containers-guide/](https://beexify.github.io/containers-guide/)
- **中央知識首頁**：[https://beexify.github.io/](https://beexify.github.io/)
- **共通元件展間**：[https://beexify.github.io/showcase/](https://beexify.github.io/showcase/)

## 本機預覽

```bash
python3 -m http.server 8765
```

若需要連同未發布的中央框架與跨站導覽一併同源整合預覽，請於 `beexify/beexify.github.io` 目錄執行：

```bash
node scripts/preview.mjs --port 8780
```

然後開啟 `http://localhost:8780/containers-guide/`。

## 擴充新容器主題（3 步驟）

1. 複製 `topics/_template/index.html` 至 `topics/<new-slug>/index.html`。
2. 於 `data/topics.js` 將對應路線圖項目的 `status` 改為 `'live'`（或新增一筆主題物件）；首頁目錄、頂部導覽與上下頁切換即會自動同步。
3. 同步更新總站 `beexify/beexify.github.io` 的 `framework/v1/registry.js`（`topicCount` 與 `updatedAt`），並於 `beexify/beexify.github.io` 目錄執行 `node scripts/validate.mjs`。
