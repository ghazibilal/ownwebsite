// Click-to-play lightbox. Embeds are created only on click, so nothing loads with the page.
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PLAY = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M232.4 114.5 88.3 26.6a15.9 15.9 0 0 0-16.2-.3A15.9 15.9 0 0 0 64 40.1v175.8a15.9 15.9 0 0 0 8.1 13.8 16.1 16.1 0 0 0 16.2-.3l144.1-87.9a16 16 0 0 0 0-27z"/></svg>';
  var CLOSE = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M205.7 194.3a8.1 8.1 0 0 1-11.4 11.4L128 139.3l-66.3 66.4a8.1 8.1 0 0 1-11.4-11.4l66.4-66.3-66.4-66.3a8.1 8.1 0 0 1 11.4-11.4l66.3 66.4 66.3-66.4a8.1 8.1 0 0 1 11.4 11.4L139.3 128Z"/></svg>';

  function init() {
    var cards = document.querySelectorAll('[data-embed]');
    if (!cards.length) return;

    var back = document.createElement('div');
    back.className = 'vb-back';
    back.hidden = true;
    var dialog = document.createElement('div');
    dialog.className = 'vb-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', 'Video player');
    var close = document.createElement('button');
    close.className = 'vb-close';
    close.type = 'button';
    close.setAttribute('aria-label', 'Close video');
    close.innerHTML = CLOSE;
    var frame = document.createElement('div');
    frame.className = 'vb-frame';
    dialog.appendChild(close);
    dialog.appendChild(frame);
    back.appendChild(dialog);
    document.body.appendChild(back);
    var last = null;

    function hide() {
      back.classList.remove('in');
      document.documentElement.style.overflow = '';
      setTimeout(function () { back.hidden = true; frame.innerHTML = ''; }, reduce ? 0 : 220);
      if (last && last.focus) last.focus();
    }
    function show(src, size, trigger) {
      last = trigger || null;
      dialog.setAttribute('data-size', size || 'post');
      var f = document.createElement('iframe');
      f.src = src;
      f.title = 'Video';
      f.loading = 'lazy';
      f.scrolling = 'no';
      f.setAttribute('frameborder', '0');
      f.setAttribute('allowtransparency', 'true');
      f.setAttribute('allow', 'autoplay; encrypted-media; clipboard-write; picture-in-picture');
      f.setAttribute('allowfullscreen', '');
      frame.innerHTML = '';
      frame.appendChild(f);
      back.hidden = false;
      document.documentElement.style.overflow = 'hidden';
      requestAnimationFrame(function () { back.classList.add('in'); close.focus(); });
    }
    back.addEventListener('click', function (e) { if (e.target === back || e.target.closest('.vb-close')) hide(); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && !back.hidden) hide(); });

    Array.prototype.forEach.call(cards, function (card) {
      card.classList.add('is-playable');
      var fig = card.querySelector('.photo-frame');
      if (fig && !fig.querySelector('.vplay')) {
        var badge = document.createElement('span');
        badge.className = 'vplay';
        badge.innerHTML = PLAY;
        fig.appendChild(badge);
      }
      var icon = card.querySelector('.vname > svg') || (card.classList.contains('vlink') ? card.querySelector(':scope > svg') : null);
      if (icon) {
        var s = document.createElement('span');
        s.className = 'vb-icon';
        s.innerHTML = PLAY;
        icon.replaceWith(s);
      }
      function go(e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault();
        show(card.getAttribute('data-embed'), card.getAttribute('data-embed-size'), card);
      }
      card.addEventListener('click', go);
      card.addEventListener('keydown', function (e) {
        if (card.tagName !== 'A' && (e.key === 'Enter' || e.key === ' ')) go(e);
      });
    });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init); else init();
})();
