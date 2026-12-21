// ページが開かれたときに、現在保存されている設定値を表示する
function loadOptions() {
  const defaultLimitWidth = Math.floor(window.screen.width / 2) + 10;

  chrome.storage.sync.get({
    limitWidth: defaultLimitWidth,
    enableAutoHide: true,
    docFormat: 'docx',
    sheetFormat: 'xlsx',
    slideFormat: 'pptx'
  }, (items) => {
    document.getElementById('width-input').value = items.limitWidth;
    document.getElementById('auto-hide-enable').checked = items.enableAutoHide;
    document.getElementById('doc-format').value = items.docFormat;
    document.getElementById('sheet-format').value = items.sheetFormat;
    document.getElementById('slide-format').value = items.slideFormat;
  });
}

// 保存ボタンが押されたときに、設定を保存する
function saveOptions() {
  const widthValue = parseInt(document.getElementById('width-input').value, 10);
  const isEnabled = document.getElementById('auto-hide-enable').checked;
  const docFormat = document.getElementById('doc-format').value;
  const sheetFormat = document.getElementById('sheet-format').value;
  const slideFormat = document.getElementById('slide-format').value;
  
  chrome.storage.sync.set({
    limitWidth: widthValue,
    enableAutoHide: isEnabled,
    docFormat: docFormat,
    sheetFormat: sheetFormat,
    slideFormat: slideFormat
  }, () => {
    const status = document.getElementById('status-message');
    status.style.color = 'green';
    status.textContent = '設定を保存しました！Googleドライブのページを再読み込みすると反映されます。';
    setTimeout(() => { status.textContent = ''; }, 3000);
  });
}

// リセットボタンが押されたときの処理
function resetOptions() {
  const defaultLimitWidth = Math.floor(window.screen.width / 2) + 10;

  document.getElementById('width-input').value = defaultLimitWidth;
  document.getElementById('auto-hide-enable').checked = true;
  document.getElementById('doc-format').value = 'docx';
  document.getElementById('sheet-format').value = 'xlsx';
  document.getElementById('slide-format').value = 'pptx';

  chrome.storage.sync.set({
    limitWidth: defaultLimitWidth,
    enableAutoHide: true,
    docFormat: 'docx',
    sheetFormat: 'xlsx',
    slideFormat: 'pptx'
  }, () => {
    const status = document.getElementById('status-message');
    status.style.color = '#d93025';
    status.textContent = '初期値にリセットしました！';
    setTimeout(() => { status.textContent = ''; }, 3000);
  });
}

document.addEventListener('DOMContentLoaded', loadOptions);
document.getElementById('save-button').addEventListener('click', saveOptions);
document.getElementById('reset-button').addEventListener('click', resetOptions);