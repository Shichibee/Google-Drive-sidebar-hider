// ① 右上のアイコンがクリックされたときの処理
chrome.action.onClicked.addListener((tab) => {
  if (tab.url && tab.url.includes("drive.google.com")) {
    chrome.tabs.sendMessage(tab.id, { action: "toggleMenu" }, () => {
      if (chrome.runtime.lastError) return; // エラーを無視
    });
  }
});

// URLを確認して、アイコンをカラーかモノクロか決定する関数
function updateIcon(tabId, url) {
  const iconPath = (url && url.includes("drive.google.com")) ? "icon_color.png" : "icon_mono.png";
  
  chrome.action.setIcon({ path: iconPath, tabId: tabId }, () => {
    // タブがすでに閉じられていた場合のエラーを安全に無視する
    if (chrome.runtime.lastError) return;
  });
}

// ② 今見ているタブを切り替えたときの監視
chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    // タブ取得時にすでに消えていたら何もしない
    if (chrome.runtime.lastError || !tab) return;
    updateIcon(activeInfo.tabId, tab.url);
  });
});

// ③ タブの中で違うページに移動したり、再読み込みしたときの監視
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (tab && tab.url) {
    updateIcon(tabId, tab.url);
  }
});