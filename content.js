const selectors = ['div.ZHllM', 'div.ALpC8b.fVVp2c', '.a-U-ye-ha'];

// 半分に割った後、余裕を持たせるために 10ピクセル 足す
const defaultLimitWidth = Math.floor(window.screen.width / 2) + 10;

let autoHideWidth = defaultLimitWidth; 
let enableAutoHide = true; 
let lastWidth = window.innerWidth;

// ▼▼▼ 新しく追加：画面左端に浮遊するボタンを作る ▼▼▼
const floatingBtn = document.createElement('button');
floatingBtn.innerText = '≡'; // ボタンのアイコン代わりのテキスト
floatingBtn.style.position = 'fixed';
floatingBtn.style.left = '0px';        // 画面の左端にピタッとくっつける
floatingBtn.style.top = '50%';         // 画面の縦半分の位置
floatingBtn.style.transform = 'translateY(-50%)'; // ぴったり中央に合わせる調整
floatingBtn.style.zIndex = '9999';     // どんな要素よりも一番手前に表示する
floatingBtn.style.padding = '12px 8px';
floatingBtn.style.backgroundColor = '#1a73e8'; // ドライブのテーマカラーっぽい青色
floatingBtn.style.color = 'white';
floatingBtn.style.border = 'none';
floatingBtn.style.borderTopRightRadius = '6px';    // 右側の角だけ丸くしてタブっぽくする
floatingBtn.style.borderBottomRightRadius = '6px';
floatingBtn.style.cursor = 'pointer';
floatingBtn.style.boxShadow = '2px 2px 5px rgba(0,0,0,0.3)';
floatingBtn.style.opacity = '0.5'; // 普段は少し透けさせて、作業の邪魔にならないようにする

// マウスが乗ったときだけ、くっきり表示させるギミック
floatingBtn.addEventListener('mouseenter', () => { floatingBtn.style.opacity = '1'; });
floatingBtn.addEventListener('mouseleave', () => { floatingBtn.style.opacity = '0.5'; });

// 画面内のボタンが押されたときの動作（右上の拡張機能アイコンを押した時と同じ動き）
floatingBtn.addEventListener('click', () => {
  setMenuVisibility(isMenuHidden());
});

// 作成したボタンを、Googleドライブの画面に追加する
document.body.appendChild(floatingBtn);
// ▲▲▲ 新しく追加するコードはここまで ▲▲▲


// ① 設定画面で保存された値を読み込む
chrome.storage.sync.get({ limitWidth: defaultLimitWidth, enableAutoHide: true }, (items) => {
  autoHideWidth = items.limitWidth;
  enableAutoHide = items.enableAutoHide; 
  setTimeout(initCheck, 1500);
});

// メニューが隠れているかどうかを判定する関数
function isMenuHidden() {
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (el) {
      return el.style.display === 'none';
    }
  }
  return false; 
}

// メニューの表示・非表示を切り替える関数
function setMenuVisibility(show) {
  for (const selector of selectors) {
    const elements = document.querySelectorAll(selector);
    elements.forEach(el => {
      el.style.display = show ? '' : 'none';
    });
  }
}

// 初期読み込み時のチェック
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
  }
  else if (lastWidth <= autoHideWidth && currentWidth > autoHideWidth) {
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


const directDownloadInitialColor = '#5f6368'; // ドライブのアイコンに合わせたグレー
const directDownloadHoverColor = '#0b57d0';   // ホバー時の青色
const downloadSvg = `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" version="1.1">
  <path d="M 100 10 L 100 160" stroke="currentColor" stroke-width="20" fill="transparent" />
  <path d="M 40 100 L 100 160 L 160 100" stroke="currentColor" stroke-width="20" fill="transparent" />
  <path d="M 10 140 L 10 190 L 190 190 L 190 140" stroke="currentColor" stroke-width="20" fill="transparent"/>
</svg>`;

// アイコン用のCSSを流し込む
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
      margin-left: 10px;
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

// ファイル一覧の各行にダウンロードボタンを追加する
function addDriveDownloadButtons() {
  injectDirectDownloadStyle();

  // ログイン中のアカウント番号（/u/0/ や /u/1/ など）を取得
  const pageURL = window.location.href;
  const loginMatch = pageURL.match(/\/u\/(\d+)\//);
  const loginID = loginMatch ? loginMatch[1] : 0;

  // リスト表示の各行（data-id を持っている行）を取得
  const rows = document.querySelectorAll('div[role="row"][data-id], tr[data-id]');

  rows.forEach((row) => {
    // すでにボタンを追加済みの行はスキップ
    if (row.querySelector('.drive-direct-download')) return;

    const fileId = row.getAttribute('data-id');
    if (!fileId) return;

    // フォルダは単独直ダウンロードできないため除外する
    // （行の中のツールチップやラベルに「フォルダ」「Folder」が含まれるかで簡易判定）
    const isFolder = row.querySelector('[aria-label*="フォルダ"], [aria-label*="Folder"], [data-tooltip*="フォルダ"], [data-tooltip*="Folder"]');
    if (isFolder) return;

    // ファイル名が入っている最初のセル（箱）を探す
    const nameCell = row.querySelector('div[role="gridcell"], td');
    if (!nameCell) return;

    // 直ダウンロード用のリンクを作成（export=download をつけると確実にDLが始まります）
    const directURL = `https://drive.google.com/u/${loginID}/uc?export=download&id=${fileId}`;
    const directLink = document.createElement('a');
    directLink.href = directURL;
    directLink.className = 'drive-direct-download';
    directLink.title = 'ワンクリックでダウンロード';

    const downloadIcon = document.createElement('div');
    downloadIcon.innerHTML = downloadSvg;
    downloadIcon.style.width = '18px';
    downloadIcon.style.height = '18px';
    directLink.appendChild(downloadIcon);

    // ドライブ本体の「クリックで選択」「ダブルクリックで開く」が誤爆しないように止める
    const stopEvent = (e) => e.stopPropagation();
    directLink.addEventListener('click', stopEvent);
    directLink.addEventListener('mousedown', stopEvent);
    directLink.addEventListener('dblclick', stopEvent);

    // ファイル名セルの末尾にボタンを差し込む
    nameCell.appendChild(directLink);
  });
}

// フォルダ移動やスクロールで画面が書き換わったときに自動実行する（先輩のコードと同じ仕組み！）
const downloadObserver = new MutationObserver(() => {
  addDriveDownloadButtons();
});

downloadObserver.observe(document.body, { childList: true, subtree: true });
