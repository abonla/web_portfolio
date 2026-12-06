# 三立新聞網（www.setn.com）Lighthouse 效能與技術 SEO 分析報告

- **檢測網址**：`https://www.setn.com/`
- **檢測裝置**：Mobile（行動裝置模擬）
- **Lighthouse 版本**：`13.5.0`
- **原始報告**：`www.setn.com-20261203T205608.json`

## 📊 整體評分與核心指標總覽

| 檢測類別 | 分數 | 關鍵指標 | 實測數值 | 狀態 |
| :--- | :---: | :--- | :---: | :---: |
| **Performance** | **36** | First Contentful Paint (FCP) | `1.5 s` | 🟢 良好 |
| **Accessibility** | **93** | Largest Contentful Paint (LCP) | **`16.8 s`** | 🔴 嚴重超標 |
| **Best Practices** | **96** | Total Blocking Time (TBT) | **`9,540 ms`** | 🔴 嚴重超標 |
| **SEO** | **100** | Cumulative Layout Shift (CLS) | `0.002` | 🟢 良好 |
| — | — | Speed Index | `8.7 s` | 🔴 過慢 |
| — | — | Time to Interactive (TTI) | `55.3 s` | 🔴 過慢 |
| — | — | Server Response Time (TTFB) | `10 ms` | 🟢 極佳 |
| — | — | Total Byte Weight | `9,350 KiB` | 🔴 過大 |

---

## 1. 【核心瓶頸診斷】：影響 Core Web Vitals 最嚴重的 3 個具體原因

> 註：Lighthouse 實驗室環境以 **TBT（Total Blocking Time）** 作為真實使用者 **INP** 的代理指標。

### 瓶頸 1：主執行緒嚴重阻塞與大量第三方追蹤／廣告腳本（重創 INP / TBT，並間接拖慢 LCP）
- **實際數值**：
  - **TBT**：**`9,540 ms`**（Max Potential FID 達 **`1,220 ms`**、TTI 達 **`55.3 s`**）
  - **主執行緒總工作時間**（`mainthread-work-breakdown`）：**`23.3 s`**（其中 Script Evaluation `11,021 ms`、Style & Layout `6,253 ms`、Script Parsing & Compilation `1,718 ms`）
  - **JS 執行時間**（`bootup-time`）：**`12.4 s`**
- **具體來源**：
  - 首頁內嵌腳本 `https://www.setn.com/`（主執行緒 `5,724 ms`）與 `swiper-bundle.min.js`（`2,249 ms`）
  - **Google Tag Manager**：載入 `1,586 KiB`，佔用主執行緒 `1,543 ms`（內含多組重複或並存的 GA4 / Google Ads：`G-N7ERK8YH08`、`G-54ZJR9ZRH0`、`G-8NJ3QZRCY6`、`AW-16781578666`、`AW-16543221895`）
  - **Google/Doubleclick Ads**：`533 KiB` / `301 ms`
  - **Facebook**：`296 KiB` / `246 ms`
  - **likr.tw**：`209 KiB` / `179 ms`
  - **未使用 JavaScript**（`unused-javascript`）：預估可節省 **`785 KiB`**

### 瓶頸 2：LCP 主圖誤用 `loading="lazy"` 且缺少優先權提示（直接推高 LCP 至 `16.8 s`）
- **實際數值**：
  - **LCP**：**`16.8 s`**（`16,824 ms`）
  - `lcp-breakdown-insight` 明細：TTFB 僅 `16.5 ms`、圖片下載僅 `45.7 ms`，但 **Resource load delay 高達 `839.7 ms`**、**Element render delay 達 `269.9 ms`**。
- **具體原因**：
  - LCP 元素為首屏輪播圖 `https://attach.setn.com/newsimages/2026/12/03/5813432-PH.jpg`。
  - `lcp-discovery-insight` 兩項檢查失敗：`eagerlyLoaded: false`（對首屏 LCP 圖片誤用 `loading="lazy"`）與 `priorityHinted: false`（未加上 `fetchpriority="high"`）。

### 瓶頸 3：Render-blocking 資源與龐大的圖片／網路總負載（拖慢 LCP 與 Speed Index）
- **實際數值**：
  - **網路總傳輸量**（`total-byte-weight`）：**`9,350 KiB`**
  - **Render-blocking 資源**：預估可節省 **`280 ms`**（包含同步載入的 `/scripts/layout_v202608260000` `42.8 KiB` 阻塞 `150 ms`，以及 3 支 CSS）
  - **圖片傳遞優化**（`image-delivery-insight`）：預估可節省 **`795 KiB`**（例如 YouTube 直播縮圖 `maxresdefault.jpg` 達 `169 KiB` 可省 `130 KiB`、`2026elect_748x420-6.jpg` 達 `159 KiB` 可省 `129 KiB`）
- **CLS 潛在風險**：實驗室 CLS 為 `0.002`（滿分），但全頁有 **62 張圖片缺少明確 `width` / `height`**（`unsized-images`）且存在 **Forced reflow**，在真實使用者弱網環境下滑動時仍有版面跳動風險。

---

## 2. 【高 CP 值修復清單】（依實作難度低 → 高、分數提升高排序）

| 優先序 | 修復項目 | 實作難度 | 預期效益 |
| :---: | :--- | :---: | :--- |
| **1** | 移除首屏輪播第 1 張 LCP 圖片的 `loading="lazy"`，改加 `fetchpriority="high"` 與 `<link rel="preload">` | ⭐ 極低 | 消除 `839.7 ms` 資源載入延遲，直接大幅降低 LCP |
| **2** | 將 `<head>` 內的 `/scripts/layout_v202608260000` 加上 `defer` | ⭐ 極低 | 立即解除 `150–280 ms` 關鍵渲染阻塞 |
| **3** | YouTube 縮圖改用 `hqdefault.jpg`／`mqdefault.jpg`，新聞圖轉 WebP/AVIF 並依行動版尺寸裁切 | ⭐⭐ 低 | 省下 **`795 KiB`** 圖片流量，加速 LCP 與 Speed Index |
| **4** | 整併並延後載入 GTM / 多組 GA4 / Ads / `likr.tw` / `fbevents.js` | ⭐⭐⭐ 中 | 大幅削減 **`9,540 ms`** TBT 與 **`785 KiB`** 未使用 JS，對 Performance 36 分提升最顯著 |
| **5** | 為 62 張圖片補上 `width` / `height` 屬性，並排除 Forced Reflow | ⭐⭐ 中 | 降低 `Style & Layout`（`6,253 ms`），預防真實環境 CLS 惡化 |
| **6** | 修正無障礙細節（Accessibility `93` → `100`）與靜態資源長效快取（`Cache-Control`） | ⭐⭐ 低～中 | 省下 **`988 KiB`** 重複造訪快取流量，並修復對比度、觸控目標與標籤錯誤 |

---

## 3. 【程式碼級別建議】

### A. 解除 Render-blocking 並加速 LCP 圖片探索
在 `<head>` 中預載首屏輪播第一張圖片，並將同步載入的 Layout JS 改為 `defer`：

```html
<!-- 1. <head> 中預載 LCP 首圖 -->
<link rel="preload" as="image" href="https://attach.setn.com/newsimages/2026/12/03/5813432-PH.jpg" fetchpriority="high">

<!-- 2. 原本阻塞 150ms 的 layout JS 改為 defer，避免阻塞 HTML 解析 -->
<script defer src="https://www.setn.com/scripts/layout_v202608260000?v=32eu0rDKIyMpKJsRyuyiL8eAh_jV2AKnsPT4K7PcyGE1"></script>
```

首屏輪播**第 1 張**圖片（`div.swiper-slide` 第一筆）移除 `loading="lazy"` 並加上明確尺寸（第 2 張以後可維持 `loading="lazy"`）：

```html
<!-- 原本：<img loading="lazy" src="https://attach.setn.com/newsimages/2026/12/03/5813432-PH.jpg" alt="..."> -->
<img
  src="https://attach.setn.com/newsimages/2026/12/03/5813432-PH.jpg"
  fetchpriority="high"
  decoding="async"
  width="392"
  height="181"
  alt="選後仍攻擊沈伯洋　專家：把「洋流」鬥臭">
```

### B. 圖片格式、尺寸與 `unsized-images`（62 張缺尺寸圖片）修復
1. **YouTube 直播縮圖**：手機版寬度僅約 390px，改用 `hqdefault.jpg`（480×360）取代 `maxresdefault.jpg`（`169 KiB`）：

```html
<!-- 原本：<img src="https://img.youtube.com/vi/7Vk5SBrq1tQ/maxresdefault.jpg" alt="【#直播中LIVE】【20261203】彩券開獎"> -->
<img
  src="https://img.youtube.com/vi/7Vk5SBrq1tQ/hqdefault.jpg"
  width="480"
  height="360"
  loading="lazy"
  decoding="async"
  alt="【#直播中LIVE】【20261203】彩券開獎">
```

2. **首頁新聞圖與活動圖**（如 `2026elect_748x420-6.jpg`）：使用 `<picture>` 提供 WebP 並搭配原生 `loading="lazy"`，逐步取代 JS 驅動的 `class="lazy" data-src="..."`：

```html
<picture>
  <source srcset="https://attach.setn.com/images/2026elect_748x420-6.webp" type="image/webp">
  <img
    src="https://attach.setn.com/images/2026elect_748x420-6.jpg"
    width="748"
    height="420"
    loading="lazy"
    decoding="async"
    alt="選舉專題">
</picture>
```

### C. 延後載入非關鍵第三方腳本（削減 `9,540 ms` TBT）
針對 GTM（`GTM-MKB8VFG`）、`likr.tw`、Facebook Pixel 等非首屏渲染必要腳本，改為在頁面 `load` 完成後或使用者首次互動時才注入：

```html
<script>
  (function () {
    var loaded = false;
    function loadThirdPartyTags() {
      if (loaded) return;
      loaded = true;
      var gtm = document.createElement('script');
      gtm.async = true;
      gtm.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-MKB8VFG';
      document.head.appendChild(gtm);
    }

    ['scroll', 'pointerdown', 'keydown'].forEach(function (evt) {
      window.addEventListener(evt, loadThirdPartyTags, { once: true, passive: true });
    });
    window.addEventListener('load', function () {
      if ('requestIdleCallback' in window) {
        requestIdleCallback(loadThirdPartyTags, { timeout: 3000 });
      } else {
        setTimeout(loadThirdPartyTags, 2500);
      }
    });
  })();
</script>
```

> 建議同步在 GTM 後台盤點並移除重複或已停用的 GA4 / Google Ads 容器（目前頁面同時載入了 5 組以上的 `gtag` 腳本）。

### D. 快取策略優化（`cache-insight` 可省 `988 KiB`）
報告顯示 `player.svc.litv.tv/v3/ppnio.js`（`215 KiB`）與 `video.novtt.min.js`（`145 KiB`）的 TTL 均為 `0s`。
- 自有／可控 CDN 或 Nginx 靜態資源請設定長效快取：

```nginx
location ~* \.(js|css|webp|avif|jpg|png|woff2)$ {
  expires 30d;
  add_header Cache-Control "public, max-age=2592000, immutable";
}
```

- 針對外部無法控制快取的 LiTV 播放器腳本，建議改用「點擊播放（Click-to-Play Facade）」模式，未點擊前不載入 `ppnio.js` 與 `video.novtt.min.js`，可一次省下超過 `360 KiB` 與大量 JS 執行時間。

### E. 無障礙標籤與樣式修復（Accessibility `93` → `100`）
1. **觸控目標過小（`target-size`）**：`div.area-table > div.swiper > div.swiper-pagination > span.swiper-pagination-bullet` 目前僅 `17px × 20px`（未達 `24px × 24px` 規範）：

```css
.area-table .swiper-pagination-bullet {
  width: 12px;
  height: 12px;
  padding: 6px; /* 擴大實際觸控區域至 24x24px */
  background-clip: content-box;
  margin: 0 4px !important;
}
```

2. **可見文字與無障礙名稱不符（`label-content-name-mismatch`）**：`<a href="https://setnsocial.pse.is/9uljwr" target="_self" aria-label="決勝九合一 選後分析">` 內部已包含標題與摘要，應移除覆蓋全文的 `aria-label`：

```html
<!-- 原本：<a href="https://setnsocial.pse.is/9uljwr" target="_self" aria-label="決勝九合一 選後分析"> -->
<a href="https://setnsocial.pse.is/9uljwr" target="_self">
  <h3>決勝九合一 選後分析</h3>
  <p>九合一選舉開票結果與選後分析...</p>
</a>
```

3. **文字對比度不足（`color-contrast`）**：導覽列 `#menuP-item-1083 > a.smart-link`、`#menuP-item-1097 > a.smart-link` 與新聞列表時間 `div.news_list_item ... div.time` 對比度未達 WCAG AA（`4.5:1`），請將淺灰文字調深為 `#595959`（淺色背景）或調亮為 `#d4d4d8`（深色背景）。

