const selectors = ['div.ZHllM', 'div.ALpC8b.fVVp2c', '.a-U-ye-ha'];

// 半分に割った後、余裕を持たせるために 10ピクセル 足す
const defaultLimitWidth = Math.floor(window.screen.width / 2) + 10;

let autoHideWidth = defaultLimitWidth;
let enableAutoHide = true;
let lastWidth = window.innerWidth;

// ★追加：Google独自形式のダウンロード形式設定（デフォルト値）
let docFormat = 'docx';
let sheetFormat = 'xlsx';
let slideFormat = 'pptx';

// ▼ 画面左端に浮遊するボタンを作る
const floatingBtn = document.createElement('button');
floatingBtn.innerText = '≡';
floatingBtn.style.position = 'fixed';
floatingBtn.style.left = '0px';
floatingBtn.style.top = '50%';
floatingBtn.style.transform = 'translateY(-50%)';
floatingBtn.style.zIndex = '9999';
floatingBtn.style.padding = '12px 8px';
floatingBtn.style.backgroundColor = '#1a73e8';
floatingBtn.style.color = 'white';
floatingBtn.style.border = 'none';
floatingBtn.style.borderTopRightRadius = '6px';
floatingBtn.style.borderBottomRightRadius = '6px';
floatingBtn.style.cursor = 'pointer';
floatingBtn.style.boxShadow = '2px 2px 5px rgba(0,0,0,0.3)';
floatingBtn.style.opacity = '0.5';

floatingBtn.addEventListener('mouseenter', () => { floatingBtn.style.opacity = '1'; });
floatingBtn.addEventListener('mouseleave', () => { floatingBtn.style.opacity = '0.5'; });
floatingBtn.addEventListener('click', () => {
  setMenuVisibility(isMenuHidden());
});

document.body.appendChild(floatingBtn);

// ① 設定画面で保存された値を読み込む
chrome.storage.sync.get({
  limitWidth: defaultLimitWidth,
  enableAutoHide: true,
  docFormat: 'docx',
  sheetFormat: 'xlsx',
  slideFormat: 'pptx'
}, (items) => {
  autoHideWidth = items.limitWidth;
  enableAutoHide = items.enableAutoHide;
  docFormat = items.docFormat;
  sheetFormat = items.sheetFormat;
  slideFormat = items.slideFormat;

  setTimeout(initCheck, 1500);

  // 設定の読み込みが終わってからダウンロードボタンの監視をスタートする
  addDriveDownloadButtons();
  downloadObserver.observe(document.body, { childList: true, subtree: true });
});

function isMenuHidden() {
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (el) {
      return el.style.display === 'none';
    }
  }
  return false;
}

function setMenuVisibility(show) {
  for (const selector of selectors) {
    const elements = document.querySelectorAll(selector);
    elements.forEach(el => {
      el.style.display = show ? '' : 'none';
    });
  }
}

function initCheck() {
  if (enableAutoHide && window.innerWidth <= autoHideWidth) {
    setMenuVisibility(false);
  }
}

// ② ウィンドウサイズが変わったときの処理
window.addEventListener('resize', () => {
  if (!enableAutoHide) return;

  const currentWidth = window.innerWidth;

  if (lastWidth > autoHideWidth && currentWidth <= autoHideWidth) {
    setMenuVisibility(false);
  } else if (lastWidth <= autoHideWidth && currentWidth > autoHideWidth) {
    setMenuVisibility(true);
  }

  lastWidth = currentWidth;
});

// ③ 右上のアイコン（手動クリック）による開閉
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "toggleMenu") {
    setMenuVisibility(isMenuHidden());
  }
});

// ▼▼▼ ワンクリック直ダウンロード機能 ▼▼▼
const directDownloadInitialColor = '#5f6368';
const directDownloadHoverColor = '#0b57d0';
const downloadSvg = `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" version="1.1">
  <path d="M 100 10 L 100 160" stroke="currentColor" stroke-width="20" fill="transparent" />
  <path d="M 40 100 L 100 160 L 160 100" stroke="currentColor" stroke-width="20" fill="transparent" />
  <path d="M 10 140 L 10 190 L 190 190 L 190 140" stroke="currentColor" stroke-width="20" fill="transparent"/>
</svg>`;

function injectDirectDownloadStyle() {
  if (document.getElementById('drive-direct-download-style')) return;

  const style = document.createElement('style');
  style.id = 'drive-direct-download-style';
  style.textContent = `
    .drive-direct-download {
      color: ${directDownloadInitialColor};
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-right: 10px;
      padding: 4px;
      border-radius: 50%;
      text-decoration: none;
      flex-shrink: 0;
      z-index: 10;
    }
    .drive-direct-download:hover {
      color: ${directDownloadHoverColor};
      background-color: rgba(11, 87, 208, 0.1);
    }
  `;
  document.head.appendChild(style);
}

function addDriveDownloadButtons() {
  injectDirectDownloadStyle();

  const pageURL = window.location.href;
  const loginMatch = pageURL.match(/\/u\/(\d+)\//);
  const loginID = loginMatch ? loginMatch[1] : 0;

  const rows = document.querySelectorAll('div[role="row"][data-id], tr[data-id]');

  rows.forEach((row) => {
    if (row.querySelector('.drive-direct-download')) return;

    const fileId = row.getAttribute('data-id');
    if (!fileId) return;

    // 行のラベル情報からファイルの種類を判定する
    const rowLabel = row.textContent + ' ' + Array.from(row.querySelectorAll('[aria-label], [data-tooltip]'))
      .map(el => (el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('data-tooltip') || ''))
      .join(' ');

    // 直ダウンロード非対応のファイル形式をまとめて除外
    const unsupportedPattern = /フォルダ|Folder|Google フォーム|Google Forms|Google サイト|Google Sites|マイマップ|My Maps|Apps Script|Google Vids|図形描画|Drawings|ショートカット|Shortcut/i;
    if (unsupportedPattern.test(rowLabel)) {
      return;
    }

    // ファイル名が入っている最初のセルを探す
    const nameCell = row.querySelector('div[role="gridcell"], td');
    if (!nameCell) return;

    // ファイルの種類とオプション設定に合わせてURLを決定する
    let directURL = `https://drive.google.com/u/${loginID}/uc?export=download&id=${fileId}`;
    let tooltipText = 'ワンクリックでダウンロード';

    if (/Google ドキュメント|Google Docs/i.test(rowLabel)) {
      if (docFormat === 'none') return;
      directURL = `https://docs.google.com/document/u/${loginID}/d/${fileId}/export?format=${docFormat}`;
      tooltipText = `ワンクリックでダウンロード (${docFormat.toUpperCase()})`;
    } else if (/Google スプレッドシート|Google Sheets/i.test(rowLabel)) {
      if (sheetFormat === 'none') return;
      directURL = `https://docs.google.com/spreadsheets/u/${loginID}/d/${fileId}/export?format=${sheetFormat}`;
      tooltipText = `ワンクリックでダウンロード (${sheetFormat.toUpperCase()})`;
    } else if (/Google スライド|Google Slides/i.test(rowLabel)) {
      if (slideFormat === 'none') return;
      directURL = `https://docs.google.com/presentation/u/${loginID}/d/${fileId}/export?format=${slideFormat}`;
      tooltipText = `ワンクリックでダウンロード (${slideFormat.toUpperCase()})`;
    }

    const directLink = document.createElement('a');
    directLink.href = directURL;
    directLink.className = 'drive-direct-download';
    directLink.title = tooltipText;

    const downloadIcon = document.createElement('div');
    downloadIcon.innerHTML = downloadSvg;
    downloadIcon.style.width = '18px';
    downloadIcon.style.height = '18px';
    directLink.appendChild(downloadIcon);

    const stopEvent = (e) => e.stopPropagation();
    directLink.addEventListener('click', stopEvent);
    directLink.addEventListener('mousedown', stopEvent);
    directLink.addEventListener('dblclick', stopEvent);

    nameCell.prepend(directLink);
  });
}

const downloadObserver = new MutationObserver(() => {
  addDriveDownloadButtons();
});