// Smriti Smart Capture — X (Twitter) auto-save + Gmail one-tap memory
// Loaded only on x.com / twitter.com / mail.google.com
(function () {
  'use strict';
  if (window.__smritiCaptureInstalled) return;
  window.__smritiCaptureInstalled = true;

  const API = 'http://127.0.0.1:18473/api/store';
  const LOGO_URL = chrome.runtime.getURL('logo.png');

  // ── Brand toast ────────────────────────────────────────────────
  let toastHost = null;
  function toast(message, ok = true) {
    if (!toastHost || !toastHost.isConnected) {
      toastHost = document.createElement('div');
      toastHost.id = 'smriti-toast-host';
      toastHost.style.cssText =
        'position:fixed;bottom:24px;right:24px;z-index:2147483647;display:flex;flex-direction:column;gap:8px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';
      document.body.appendChild(toastHost);
    }
    const el = document.createElement('div');
    el.className = 'smriti-toast';
    el.style.cssText =
      'display:flex;align-items:center;gap:10px;padding:12px 16px;border-radius:16px;' +
      'background:linear-gradient(180deg,rgba(255,255,255,0.82),rgba(255,255,255,0.52));' +
      'backdrop-filter:blur(32px) saturate(180%);-webkit-backdrop-filter:blur(32px) saturate(180%);' +
      'border:1px solid rgba(255,255,255,0.7);' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,0.86),0 14px 42px rgba(8,40,80,0.16);' +
      'color:' + (ok ? '#0a0a0a' : '#d0392f') + ';font-size:13px;font-weight:500;max-width:320px;' +
      'transform:translateY(8px);opacity:0;transition:all 0.25s cubic-bezier(0.16,1,0.3,1);';
    el.innerHTML =
      '<img src="' + LOGO_URL + '" alt="" style="width:22px;height:22px;border-radius:7px;flex-shrink:0;display:block;" />' +
      '<span>' + message + '</span>';
    toastHost.appendChild(el);
    requestAnimationFrame(() => { el.style.transform = 'translateY(0)'; el.style.opacity = '1'; });
    setTimeout(() => {
      el.style.transform = 'translateY(8px)';
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 2600);
  }

  async function save(payload, label) {
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      toast(label + ' saved to Smriti');
    } catch (err) {
      toast('Could not reach Smriti — is the backend running?', false);
    }
  }

  const clean = (t) => (t || '').replace(/\t/g, ' ').replace(/\n{3,}/g, '\n\n').replace(/ {2,}/g, ' ').trim();

  // ── X / Twitter ────────────────────────────────────────────────
  function isX() { return location.hostname === 'x.com' || location.hostname === 'twitter.com'; }

  function extractTweet(article) {
    const textEl = article.querySelector('[data-testid="tweetText"]');
    const authorEl = article.querySelector('a[href^="/"] span');
    const timeEl = article.querySelector('time');
    return {
      text: clean(textEl ? textEl.innerText : ''),
      author: authorEl ? authorEl.innerText.replace(/^@/, '') : '',
      time: timeEl ? timeEl.getAttribute('datetime') : null,
      href: timeEl ? timeEl.closest('a')?.getAttribute('href') : null,
    };
  }

  function tweetPayload(tw, kind) {
    return {
      url: tw.href ? 'https://x.com' + tw.href : location.href,
      title: (tw.author ? '@' + tw.author + ' — ' : '') + (kind === 'bookmark' ? 'Bookmarked post' : 'Posted'),
      content: tw.text,
      extra: { platform: 'x', kind: kind, author: tw.author, posted_at: tw.time },
    };
  }

  if (isX()) {
    document.addEventListener('click', function (e) {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;

      // Bookmark pressed
      const bookmarkBtn = target.closest('[data-testid="bookmark"]');
      if (bookmarkBtn) {
        const article = bookmarkBtn.closest('article');
        if (article) {
          const tw = extractTweet(article);
          if (tw.text) setTimeout(() => save(tweetPayload(tw, 'bookmark'), 'Bookmark'), 400);
        }
        return;
      }

      // Post published
      const sendBtn = target.closest('[data-testid="tweetButton"], [data-testid="tweetButtonInline"]');
      if (sendBtn && !sendBtn.getAttribute('aria-disabled')) {
        const draft = document.querySelector('[data-testid="tweetTextarea_0"]');
        const text = clean(draft ? draft.innerText : '');
        if (text) {
          setTimeout(() => {
            save({
              url: location.href,
              title: 'Your post',
              content: text,
              extra: { platform: 'x', kind: 'post', posted_at: new Date().toISOString() },
            }, 'Post');
          }, 800);
        }
      }
    }, true);
  }

  // ── Gmail ──────────────────────────────────────────────────────
  function isGmail() { return location.hostname === 'mail.google.com'; }

  function currentEmail() {
    const main = document.querySelector('div[role="main"]');
    if (!main) return null;
    const subjectEl = main.querySelector('h2.hP');
    const bodyEl = main.querySelector('.ii.gt div.a3s, .ii.gt');
    const fromEl = main.querySelector('.gD span[email]');
    if (!subjectEl || !bodyEl) return null;
    const content = clean(bodyEl.innerText || '');
    if (!content) return null;
    return {
      subject: clean(subjectEl.innerText),
      from: fromEl ? fromEl.getAttribute('email') : '',
      content: content.substring(0, 15000),
    };
  }

  function mountGmailButton() {
    if (!isGmail() || document.getElementById('smriti-gmail-fab')) return;

    const fab = document.createElement('button');
    fab.id = 'smriti-gmail-fab';
    fab.setAttribute('aria-label', 'Save to Smriti');
    fab.style.cssText =
      'position:fixed;bottom:28px;right:28px;z-index:2147483646;display:flex;align-items:center;gap:8px;' +
      'padding:10px 18px 10px 12px;border-radius:9999px;cursor:pointer;' +
      'background:linear-gradient(180deg,rgba(255,255,255,0.72),rgba(255,255,255,0.38));' +
      'backdrop-filter:blur(32px) saturate(180%);-webkit-backdrop-filter:blur(32px) saturate(180%);' +
      'border:1px solid rgba(255,255,255,0.7);' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,0.86),0 14px 42px rgba(8,40,80,0.16);' +
      'color:#0a0a0a;font-size:13px;font-weight:600;letter-spacing:-0.01em;' +
      'font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;' +
      'transition:all 0.2s cubic-bezier(0.16,1,0.3,1);opacity:0;pointer-events:none;';
    fab.innerHTML =
      '<img src="' + LOGO_URL + '" alt="" style="width:24px;height:24px;border-radius:8px;display:block;" />' +
      'Remember this';

    fab.addEventListener('mouseenter', () => { fab.style.transform = 'translateY(-2px) scale(1.02)'; });
    fab.addEventListener('mouseleave', () => { fab.style.transform = 'none'; });

    fab.addEventListener('click', () => {
      const mail = currentEmail();
      if (!mail) { toast('Open an email first', false); return; }
      save({
        url: location.href,
        title: mail.subject,
        content: 'From: ' + mail.from + '\n\n' + mail.content,
        extra: { platform: 'gmail', from: mail.from },
      }, 'Email');
    });

    document.body.appendChild(fab);

    // Show FAB only while reading an email
    setInterval(() => {
      const reading = !!currentEmail();
      fab.style.opacity = reading ? '1' : '0';
      fab.style.pointerEvents = reading ? 'auto' : 'none';
    }, 1200);
  }

  if (isGmail()) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mountGmailButton);
    } else {
      mountGmailButton();
    }
  }
})();
