(function () {
  'use strict';

  var STORAGE_KEY = 'shushmor-book-banner-closed-until';
  var HIDE_FOR = 48 * 60 * 60 * 1000;
  var BOOK_URL = 'https://ridero.ru/books/shushmor_zmeinoe_serdce/';
  var dismissed = false;

  function hiddenByTimer() {
    try {
      var until = Number(localStorage.getItem(STORAGE_KEY) || 0);
      return until > Date.now();
    } catch (_) {
      return false;
    }
  }

  function rememberClose() {
    try {
      localStorage.setItem(STORAGE_KEY, String(Date.now() + HIDE_FOR));
    } catch (_) {}
  }

  function makeBanner() {
    var banner = document.createElement('aside');
    banner.className = 'book-banner';
    banner.setAttribute('aria-label', 'Новая книга');
    banner.innerHTML =
      '<img class="book-banner__cover" src="./art/ui/book-shushmor-cover.webp" alt="Обложка книги «Шушмор. Змеиное сердце»">' +
      '<div class="book-banner__copy">' +
        '<strong>Книга уже вышла!</strong>' +
        '<span>Шушмор. Змеиное сердце</span>' +
      '</div>' +
      '<a class="book-banner__cta" href="' + BOOK_URL + '" target="_blank" rel="noopener noreferrer">Читать</a>' +
      '<button class="book-banner__close" type="button" aria-label="Скрыть баннер">✕</button>';

    banner.querySelector('.book-banner__close').addEventListener('click', function () {
      dismissed = true;
      rememberClose();
      banner.remove();
    });
    return banner;
  }

  function addBanner() {
    if (dismissed || hiddenByTimer()) return;
    var menu = document.querySelector('.menu');
    if (!menu || menu.querySelector('.book-banner')) return;
    var frame = menu.querySelector('.menu__frame');
    if (!frame) return;
    frame.insertAdjacentElement('afterend', makeBanner());
  }

  function boot() {
    addBanner();
    new MutationObserver(addBanner).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
