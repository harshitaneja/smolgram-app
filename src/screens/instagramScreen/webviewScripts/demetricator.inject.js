(function () {
  'use strict';

  // Bail out if demetrication is not enabled for this participant
  if (!window.SMOLGRAM_DEMETRICATE) return;

  // ─── Demetricator for Instagram Mobile Web ─────────────────────
  // Hides numeric metrics (likes, comments, followers, views, etc.)
  // Uses text-content matching via MutationObserver.

  let observer;

  // Regex patterns that match metric text
  const metricPatterns = [
    /^[\d,.\s]+likes?$/i,
    /^[\d,.\s]+like$/i,
    /^View all [\d,.\s]+ comments?$/i,
    /^View all [\d,.\s]+ replies$/i,
    /^[\d,.\s]+views?$/i,
    /^[\d,.\s]+shares?$/i,
    /and [\d,.\s]+ others?$/i,
    /^[\d,.]+[kKmM]?\s*(followers?|following|posts?)$/i,
    /^[\d,.\s]+people liked this$/i,
    /^[\d,.]+[kKmM]?\s*(plays?|views?)$/i,
    /^[\d,.]+[kKmM]?\s*$/, // Pure numbers like "1,234" or "12K"
    /^Liked by .+ and [\d,.]+ others?$/i,
  ];

  // Patterns for replacing text (keep the text but remove the number)
  const replacePatterns = [
    { pattern: /^(View all )[\d,.\s]+ (comments?)$/i, replacement: '$1$2' },
    { pattern: /^(View all )[\d,.\s]+ (replies)$/i, replacement: '$1$2' },
    { pattern: /^[\d,.\s]+ (likes?)$/i, replacement: 'Likes' },
    { pattern: /^(Liked by .+) and [\d,.]+ (others?)$/i, replacement: '$1' },
  ];

  function shouldHide(text) {
    return metricPatterns.some(p => p.test(text));
  }

  function tryReplace(element) {
    const text = element.textContent.trim();
    for (const { pattern, replacement } of replacePatterns) {
      if (pattern.test(text)) {
        const newText = text.replace(pattern, replacement);
        element.textContent = newText;
        return true;
      }
    }
    return false;
  }

  function processElement(el) {
    if (el.dataset && el.dataset.smolgramProcessed) return;
    const text = (el.textContent || '').trim();
    if (!text || text.length > 100) return;

    if (tryReplace(el)) {
      if (el.dataset) el.dataset.smolgramProcessed = 'replaced';
      return;
    }

    if (shouldHide(text)) {
      el.style.display = 'none';
      if (el.dataset) el.dataset.smolgramProcessed = 'hidden';
      return;
    }
  }

  function scanAndProcess() {
    const candidates = document.querySelectorAll('span, a[role="link"]');
    candidates.forEach(el => {
      if (el.children.length > 3) return;
      processElement(el);
    });
  }

  function startObserver() {
    if (observer) return;
    const MO = window.MutationObserver || window.WebKitMutationObserver;
    if (!MO) return;

    observer = new MO(() => { scanAndProcess(); });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  function main() {
    scanAndProcess();
    startObserver();
    setInterval(scanAndProcess, 2000);
  }

  if (!window.SMOLGRAM_DEMETRICATOR_SCRIPT_LOADED) {
    window.SMOLGRAM_DEMETRICATOR_SCRIPT_LOADED = true;

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', main);
    } else {
      main();
    }
  }
})();
