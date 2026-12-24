# 輔大應美網頁設計專案成果與技術架構說明書

> **學號**：`414440642`  
> **姓名**：`程正邦`（Tony Cheng）  
> **系所**：輔仁大學 應用美術學系  
> **公開展示站點（Live Demo）**：
> - 🏠 **作品集主站**：[https://abonla.github.io/web_portfolio/](https://abonla.github.io/web_portfolio/)
> - 🏛️ **《閉館之後…》3D 線上聯展**：[https://abonla.github.io/web_portfolio/exhibition/](https://abonla.github.io/web_portfolio/exhibition/)
> - 🐻 **《熊出沒：果園驚魂》3D 遊戲**：[https://abonla.github.io/web_portfolio/bear-game/](https://abonla.github.io/web_portfolio/bear-game/)
> - 🌀 **颱風動態 3D 工作台**：[https://abonla.github.io/web_portfolio/typhoon-workbench/](https://abonla.github.io/web_portfolio/typhoon-workbench/)

---

## 一、專案總覽（三大核心開發模組）

本倉庫整合個人設計作品集、3D 互動網頁遊戲與多人聯展虛擬美術館，全面採用 **純靜態前端託管（GitHub Pages）** 結合 **原生 WebGL（Three.js）/ Web Audio API / 響應式 CSS**，確保在無伺服器後端依賴下仍具備流暢的跨裝置互動體驗：

1. **個人作品集主站與雙語優化（`index.html`、`css/index.css`、`js/index.js`、`js/lang.js`）**
   - **頁首單一專案焦點輪播**：支援桌機雙欄圖文展示、手機單欄滑動、左右切換箭頭與自動輪播，首張整合《閉館之後…》3D 虛擬展廳實景入口。
   - **384 件作品完整中英雙語化**：逐件核對影像內容補齊 `data-title-zh`、`data-title-en`、`data-caption` 與 `data-caption-en`；修正 Fancybox 3.5.7 預設覆寫與自動隱藏行為，確保點開作品常駐顯示雙語標題與說明。
   - **效能與載入優化**：結合 Isotope + Masonry 響應式瀑布流、圖片延遲載入（`loading="lazy"`）、YouTube Facade 延遲嵌入與原生回頁首按鈕。
   - **後台 3D 模型展台擴充（`admin/`）**：支援 **Blender 匯出 `.glb` / `.gltf` 單檔直傳**（自動產生支援 PBR 材質、Draco 壓縮與動畫播放的 Three.js 展台）、`.obj/.mtl` ZIP 上傳，以及 **Sketchfab 網址一鍵解析嵌入**。
2. **《熊出沒：果園驚魂》3D 遊戲優化（`bear-game-src/` → `bear-game/`）**
   - 以 **React 19 + TypeScript + Three.js + Vite 6** 開發 3D 浮空島生存桌遊，支援 12 回合日夜交替、撲克抽牌機制與響應式全螢幕嵌入。
   - 透過 `vite.config.ts` 設定 `base: './'` 與 `outDir: '../bear-game'`，打包為完全獨立的靜態資源，無需 Node 伺服器即可於 GitHub Pages 與作品集 `<iframe>` 內無縫運作。
3. **《閉館之後…》七人線上聯展 3D 虛擬展廳（`exhibition/`）**
   - **正七邊形美術館空間（Heptagonal Rotunda）**：依 7 位創作者規劃 7 面等寬展牆（內切圓半徑 `17.5m`），每面牆以主視覺放大置中搭配高低錯落沙龍排版，並以純中文投影字呈現各牆「閉館之後…」主題句。
   - **建築光影與動態天窗**：中空立體凹陷畫框（`ExtrudeGeometry`）、天花板軌道投影燈、5 分鐘日夜循環與隨機天氣（雨／雪／日間彩虹）天窗系統，投射聚光燈陰影、地面光斑與進入光區物件染色，並於白天加入屋頂剪影行人（下雨撐傘、蹲下窺看）。
   - **博物館驚魂夜角色與音效**：點擊畫作喚醒對應 3D 角色／動物（如魚群結隊與人魚領游、深海巨獸觀察與追捕、花神藤蔓繞身與落花瓣、第一人稱手部進食／滅火器噴霧），搭配 Web Audio 合成與 `.wav` 音效及靜音切換按鈕。
   - **手機版專屬手勢與介面**：長按 `260ms` 啟動鏡頭控制（視窗金框提示＋震動回饋）、一般滑動順暢捲頁、觸控指尖上方閃避式放大鏡、彈窗內文捲動鎖定、上滑自動彈出導覽列與右下角回頁首按鈕。

---

## 二、系統拓撲圖（System Topology）

```mermaid
flowchart TB
  subgraph Client["使用者端瀏覽器 (Desktop / Mobile)"]
    UI["響應式 DOM / CSS3 / 手勢偵測<br/>(長按控鏡・觸控放大鏡・輪播)"]
    GL["Three.js WebGL 引擎<br/>(七邊形展廳・3D 角色・遊戲)"]
    Audio["Web Audio API<br/>(程式合成音效 + WAV 解碼)"]
    UI --> GL
    UI --> Audio
  end

  subgraph Hosting["GitHub Pages 靜態 CDN (abonla.github.io/web_portfolio)"]
    Root["/index.html<br/>作品集主站 (384 件雙語作品)"]
    Exh["/exhibition/index.html<br/>《閉館之後…》3D 線上聯展"]
    Bear["/bear-game/index.html<br/>《熊出沒》Vite 編譯靜態產物"]
    Other["/typhoon-workbench/・/lucky-charm/・/tcg-card/"]
  end

  subgraph Dev["本地開發與建置環境 (Node.js)"]
    BearSrc["bear-game-src/<br/>(React 19 + TS + Vite 6)"] -->|"npm run build:bear-game"| Bear
    Admin["admin/ (Express + Sharp)<br/>資料管理與縮圖壓縮"] -->|"靜態輸出"| Root
    ExhDev["exhibition/app.js + data.js<br/>原生 JS 模組"] -->|"git push"| Exh
  end

  Hosting -->|"HTTPS 靜態資源派送"| Client
```

---

## 三、儲存目錄結構

```text
web_portfolio/
├── README.md                      ← 本專案架構與部署說明文件
├── index.html                     ← 作品集主站頁面（含 384 件雙語作品與單一專案輪播）
├── css/index.css                  ← 主站響應式樣式、輪播與 Fancybox 說明樣式
├── js/
│   ├── index.js                   ← 輪播控制、Isotope 篩選、Fancybox 雙語標題說明引擎
│   └── lang.js                    ← 全站繁中 / 英文即時切換控制
├── images/3d-thumbs/              ← 精選 3D 專案與聯展實景縮圖
│
├── bear-game-src/                 ← 《熊出沒：果園驚魂》React + TS + Three.js 原始碼
│   ├── vite.config.ts             ← 相對路徑 base:'./' 與輸出至 ../bear-game/ 設定
│   └── package.json
├── bear-game/                     ← 《熊出沒》Vite 建置後之靜態部署目錄
│
├── exhibition/                    ← 《閉館之後…》七人設計繪畫線上聯展
│   ├── index.html                 ← 聯展主頁、觀展守則與 3D HUD 介面
│   ├── style.css                  ← 夜博館視覺、金邊鏡頭提示、放大鏡與行動端樣式
│   ├── exhibition-data.js         ← 七位創作者簡介、35 件作品資料與色票
│   ├── app.js                     ← Three.js 七邊形展廳、天窗氣候、角色 AI 與 Web Audio
│   └── assets/                    ← 作品高畫質圖檔、音效檔 (.wav) 與 A3 宣傳海報
│
├── typhoon-workbench/             ← 颱風動態 3D 工作台
├── lucky-charm/                   ← 幸運物 3D 互動網頁
├── tcg-card/                      ← 3D 全息雷射閃卡
├── admin/                         ← 本地端 Node.js + Express 管理與圖檔壓縮工具
├── docs/                          ← 專案說明書與開發文件
└── package.json                   ← 專案腳本與相依套件定義
```

---

## 四、部署流程與常用指令

### 1. 本機開發與預覽指令

```powershell
# 1. 安裝根目錄與遊戲子專案相依套件
npm install
npm --prefix bear-game-src install

# 2. 啟動《熊出沒》Vite 開發伺服器（即時熱重載）
npm run dev:bear-game

# 3. 建置《熊出沒》靜態檔案至 bear-game/
npm run build:bear-game

# 4. 啟動無快取本地靜態預覽伺服器（測試作品集與 3D 展廳）
node -e "const http=require('http'),fs=require('fs'),path=require('path');const mime={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.wav':'audio/wav'};http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';let fp=path.join(process.cwd(),p);fs.readFile(fp,(err,data)=>{if(err){res.writeHead(404);res.end('Not found');return;}res.writeHead(200,{'Content-Type':mime[path.extname(fp).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);});}).listen(8080,()=>console.log('http://localhost:8080'));"
```

### 2. 語法驗證與 GitHub Pages 部署流程

1. **語法檢查**：於推送前執行 `node --check js/index.js`、`node --check exhibition/app.js` 與 `node --check exhibition/exhibition-data.js`，確保無語法錯誤。
2. **建置靜態產物**：若有修改 `bear-game-src/`，先執行 `npm run build:bear-game` 更新 `bear-game/`。
3. **推送部署**：
   ```powershell
   git status -s
   git add .
   git commit -m "Update portfolio, bear-game build, and exhibition"
   git push origin main
   ```
4. **線上查驗**：GitHub Pages 自動從 `main` 分支根目錄發布，約 1～2 分鐘後可於公開網址查驗最新畫面。

---

## 五、常見排錯 FAQ

| 問題現象 | 可能原因 | 排除與解決方式 |
| :--- | :--- | :--- |
| **推送後線上網頁仍顯示舊版畫面** | GitHub Pages CDN 快取或瀏覽器強快取 | 稍候 1～2 分鐘，於瀏覽器按 `Ctrl + Shift + R`（手機開無痕視窗）重新載入；本地測試請使用無快取伺服器（`Cache-Control: no-store`）。 |
| **`bear-game/` 在子路徑開啟出現白畫面或資源 404** | Vite 預設 `base: '/'` 會指向網域根目錄 | 確認 `bear-game-src/vite.config.ts` 已設定 `base: './'` 並重新執行 `npm run build:bear-game`。 |
| **本地直接雙擊 `index.html` 開啟時 3D 展廳材質或 `.wav` 音效載入失敗** | `file://` 協定受瀏覽器 CORS 安全策略限制，`fetch()` 無法讀取本地資源 | 請透過本地 HTTP 伺服器（如 `http://localhost:8080/exhibition/`）或 GitHub Pages `https://` 網址開啟。 |
| **點擊展廳作品沒有聲音** | 瀏覽器阻擋未經互動的自動音訊，或上方 HUD 處於靜音狀態 | 先點擊頁面任意處解鎖 `AudioContext`，並確認右上角音效按鈕顯示為 `🔊`（非 `🔇`）。 |
| **手機版在 3D 展廳區域滑不動網頁，或不知如何轉動視角** | 畫布觸控衝突 | 設計為**直接滑動可上下捲動網頁**；**長按畫布約 0.26 秒**出現金色外框與震動提醒後，即可自由拖曳環視 360° 鏡頭。 |
| **作品集點開燈箱看不到雙語說明** | Fancybox 3 原生 `data-caption` 覆寫自訂函式或閒置自動隱藏 | 已於 `js/index.js` 透過 `beforeLoad.fb` 強制組裝雙語標題與說明，並設定 `idleTime: false` 常駐顯示。 |
