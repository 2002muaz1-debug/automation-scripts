// 1. میموری سے پچھلی سیٹنگز لوڈ کرنا
document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.local.get(['engFont', 'urduFont', 'arabicFont', 'fontColor', 'fontSize', 'lineSpacing'], function(result) {
    if (result.engFont) document.getElementById("engFont").value = result.engFont;
    if (result.urduFont) document.getElementById("urduFont").value = result.urduFont;
    if (result.arabicFont) document.getElementById("arabicFont").value = result.arabicFont;
    if (result.fontColor) document.getElementById("fontColor").value = result.fontColor;
    if (result.fontSize) document.getElementById("fontSize").value = result.fontSize;
    if (result.lineSpacing) document.getElementById("lineSpacing").value = result.lineSpacing;
  });
});

// 2. اپلائی بٹن کلک کرنے پر سیٹنگز محفوظ کرنا اور ویب پیج پر لاگو کرنا
document.getElementById("applyBtn").addEventListener("click", async () => {
  let settings = {
    engFont: document.getElementById("engFont").value,
    urduFont: document.getElementById("urduFont").value,
    arabicFont: document.getElementById("arabicFont").value,
    fontColor: document.getElementById("fontColor").value,
    fontSize: document.getElementById("fontSize").value,
    lineSpacing: document.getElementById("lineSpacing").value,
  };

  chrome.storage.local.set(settings);
  let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: applyProStyles,
    args: [settings]
  });
});

// 3. ویب پیج پر چلنے والا مین فنکشن (جو تبدیلیاں کرے گا)
function applyProStyles(settings) {
  
  // ڈبل کلک ہائی لائٹر
  if (!window.hasHighlighter) {
    document.addEventListener('dblclick', function() {
      let selection = window.getSelection();
      if(selection.toString().trim().length > 0) {
        let range = selection.getRangeAt(0);
        let span = document.createElement('span');
        span.style.backgroundColor = '#ffeb3b';
        span.style.color = '#000';
        span.style.borderRadius = '3px';
        span.style.padding = '2px';
        span.title = "محفوظ کردہ لفظ"; 
        range.surroundContents(span);
      }
    });
    window.hasHighlighter = true;
  }

  // کسی بھی ایک ایلیمنٹ پر اسٹائل لاگو کرنے کا فنکشن (زبان کی پہچان کے ساتھ)
  function styleSingleElement(el) {
    let urduRegex = /[\u067E\u0686\u0698\u06AF\u0688\u0691\u06D2\u06CC]/; 
    let arabicRegex = /[\u0600-\u06FF]/; 
    let englishRegex = /[a-zA-Z]/;

    let text = el.innerText || el.textContent;
    if(!text) return;

    if (urduRegex.test(text)) {
      el.style.fontFamily = settings.urduFont;
      el.dir = "rtl";
      el.style.textAlign = "right";
    } else if (arabicRegex.test(text)) {
      el.style.fontFamily = settings.arabicFont;
      el.dir = "rtl";
      el.style.textAlign = "right";
    } else if (englishRegex.test(text)) {
      el.style.fontFamily = settings.engFont;
      el.dir = "ltr";
      el.style.textAlign = "left";
    }
    
    el.style.fontSize = settings.fontSize + "px";
    el.style.lineHeight = settings.lineSpacing;
    el.style.color = settings.fontColor;
  }

  // سکرین پر موجود پرانے تمام ایلیمنٹس کو اسٹائل کریں
  let elements = document.querySelectorAll('p, span, h1, h2, h3, h4, h5, h6, a, div, li');
  elements.forEach(el => styleSingleElement(el));

  // نئے آنے والے ٹیکسٹ (جیسے جمنائی کے جوابات) کے لیے MutationObserver
  if (window.myTextObserver) {
    window.myTextObserver.disconnect();
  }

  window.myTextObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === 1) { 
          let tagNames = ['P', 'SPAN', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'A', 'DIV', 'LI'];
          if (tagNames.includes(node.tagName)) {
            styleSingleElement(node);
          }
          let childElements = node.querySelectorAll('p, span, h1, h2, h3, h4, h5, h6, a, div, li');
          childElements.forEach(el => styleSingleElement(el));
        }
      });
    });
  });

  window.myTextObserver.observe(document.body, { childList: true, subtree: true });
}

// 4. ری سیٹ بٹن کی فنکشنلٹی
document.getElementById("resetBtn").addEventListener("click", async () => {
  chrome.storage.local.clear();
  let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.reload(tab.id); // پیج ریفریش کر کے اصلی حالت میں لائیں
});