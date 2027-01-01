/*
  خانة البحث في الفيديوهات.

  بتقرأ hr-hub/videos/videos-index.json (مولّد بـ scripts/build-videos-index.mjs)
  وبتدوّر في كل فيديوهات الموقع — كل قوائم التشغيل — مش في الصفحة اللي
  الزائر واقف عليها بس. بتشتغل على أي صفحة فيها العنصر [data-video-search].

  البحث بيطابق كلمات العنوان بعد تطبيع الحروف العربية (أ/إ/آ = ا، ى = ي،
  ة = ه، من غير تشكيل ولا تطويل)، وكل كلمة في البحث لازم تكون موجودة.
*/
(function () {
  'use strict';

  var band = document.querySelector('[data-video-search]');
  if (!band) return;

  var input = band.querySelector('[data-video-search-input]');
  var statusEl = band.querySelector('[data-video-search-status]');
  var resultsEl = band.querySelector('[data-video-search-results]');
  var hintEl = band.querySelector('[data-video-search-hint]');
  if (!input || !statusEl || !resultsEl) return;

  var script = document.currentScript;
  if (!script || !script.src) {
    script = Array.prototype.slice.call(document.querySelectorAll('script[src]')).filter(function (node) {
      return /videos-search\.js/.test(node.src);
    }).pop();
  }
  var base = script && script.src ? script.src.replace(/[^\/]+$/, '') : '';

  var MAX_RESULTS = 40;
  var data = null;
  var items = [];
  var failed = false;

  var STRINGS = {
    ar: {
      placeholder: 'مثال: بصمة، إجازات، تأمينات…',
      hint: function (n) { return 'بيدوّر في كل فيديوهات الموقع (' + n + ' فيديو)، مش في الصفحة دي بس.'; },
      hintShort: 'بيدوّر في كل فيديوهات الموقع، مش في الصفحة دي بس.',
      short: 'اكتب حرفين على الأقل.',
      none: function (q) { return 'مفيش فيديو فيه «' + q + '».'; },
      error: 'مش قادر أحمّل قائمة الفيديوهات دلوقتي. جرّب تحديث الصفحة.',
      count: function (n) {
        if (n === 1) return 'فيديو واحد';
        if (n === 2) return 'فيديوهان';
        if (n >= 3 && n <= 10) return n + ' فيديوهات';
        return n + ' فيديو';
      },
      more: function (n) { return 'وفيه ' + n + ' نتيجة كمان — كمّل كتابة عشان تضيّق البحث.'; }
    },
    en: {
      placeholder: 'e.g. fingerprint, leave, insurance…',
      hint: function (n) { return 'Searching all ' + n + ' videos on the site, not just this page.'; },
      hintShort: 'Searching every video on the site, not just this page.',
      short: 'Type at least 2 characters.',
      none: function (q) { return 'No video matches “' + q + '”.'; },
      error: 'Could not load the video list right now. Try reloading the page.',
      count: function (n) { return n === 1 ? '1 video' : n + ' videos'; },
      more: function (n) { return n + ' more results — keep typing to narrow it down.'; }
    }
  };

  function lang() {
    return document.documentElement.lang === 'en' ? 'en' : 'ar';
  }

  function strings() {
    return STRINGS[lang()];
  }

  function normalize(value) {
    return String(value == null ? '' : value)
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648')
      .replace(/\u0626/g, '\u064A')
      .replace(/[\u0660-\u0669]/g, function (digit) {
        return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(digit));
      })
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function buildItems() {
    var playlists = (data && data.playlists) || {};
    var rows = (data && data.videos) || [];
    items = [];
    for (var i = 0; i < rows.length; i += 1) {
      var row = rows[i];
      if (!row || !row[0] || !row[1]) continue;
      var playlist = playlists[row[2]] || {};
      items.push({
        id: row[0],
        title: row[1],
        playlistAr: playlist.ar || '',
        playlistEn: playlist.en || '',
        haystack: normalize(row[1] + ' ' + (playlist.ar || '') + ' ' + (playlist.en || ''))
      });
    }
  }

  function search(query) {
    var words = normalize(query).split(' ').filter(Boolean);
    if (!words.length) return null;
    var matches = [];
    for (var i = 0; i < items.length; i += 1) {
      var item = items[i];
      var hit = true;
      for (var w = 0; w < words.length; w += 1) {
        if (item.haystack.indexOf(words[w]) === -1) {
          hit = false;
          break;
        }
      }
      if (hit) matches.push(item);
    }
    return matches;
  }

  function setStatus(text) {
    if (!text) {
      statusEl.hidden = true;
      statusEl.textContent = '';
      return;
    }
    statusEl.textContent = text;
    statusEl.hidden = false;
  }

  function clearResults() {
    resultsEl.hidden = true;
    resultsEl.textContent = '';
  }

  function renderHint() {
    if (!hintEl) return;
    hintEl.textContent = items.length ? strings().hint(items.length) : strings().hintShort;
  }

  function syncPlaceholder() {
    input.setAttribute('placeholder', strings().placeholder);
  }

  function makeResult(item) {
    var link = document.createElement('a');
    link.className = 'video-search-result';
    link.href = 'https://www.youtube.com/watch?v=' + item.id;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    var thumb = document.createElement('span');
    thumb.className = 'video-search-thumb';
    var img = document.createElement('img');
    img.src = 'https://i.ytimg.com/vi/' + item.id + '/mqdefault.jpg';
    img.alt = '';
    img.width = 168;
    img.height = 94;
    img.loading = 'lazy';
    img.decoding = 'async';
    thumb.appendChild(img);

    var text = document.createElement('span');
    text.className = 'video-search-text';
    var title = document.createElement('strong');
    title.textContent = item.title;
    var topic = document.createElement('span');
    topic.className = 'video-search-topic';
    topic.textContent = lang() === 'en' ? (item.playlistEn || item.playlistAr) : (item.playlistAr || item.playlistEn);
    text.appendChild(title);
    if (topic.textContent) text.appendChild(topic);

    var play = document.createElement('span');
    play.className = 'video-search-play';
    play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 7 8 5-8 5Z"></path></svg>';

    link.appendChild(thumb);
    link.appendChild(text);
    link.appendChild(play);
    return link;
  }

  function renderResults(list) {
    var fragment = document.createDocumentFragment();
    for (var i = 0; i < list.length; i += 1) fragment.appendChild(makeResult(list[i]));
    resultsEl.textContent = '';
    resultsEl.appendChild(fragment);
    resultsEl.hidden = false;
  }

  function apply() {
    var query = input.value || '';
    if (failed) {
      setStatus(strings().error);
      clearResults();
      return;
    }
    var matches = search(query);
    if (matches === null) {
      setStatus('');
      clearResults();
      return;
    }
    if (normalize(query).length < 2) {
      setStatus(strings().short);
      clearResults();
      return;
    }
    if (data === null) {
      setStatus('…');
      clearResults();
      return;
    }
    if (!matches.length) {
      setStatus(strings().none(query.trim()));
      clearResults();
      return;
    }
    renderResults(matches.slice(0, MAX_RESULTS));
    var label = strings().count(matches.length);
    if (matches.length > MAX_RESULTS) label += ' — ' + strings().more(matches.length - MAX_RESULTS);
    setStatus(label);
  }

  var timer = null;
  input.addEventListener('input', function () {
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(apply, 120);
  });

  input.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      input.value = '';
      apply();
      return;
    }
    if (event.key === 'Enter') {
      var first = resultsEl.querySelector('.video-search-result');
      if (first && !resultsEl.hidden) {
        event.preventDefault();
        first.click();
      }
    }
  });

  new MutationObserver(function () {
    syncPlaceholder();
    renderHint();
    apply();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  syncPlaceholder();
  renderHint();

  fetch(base + 'videos-index.json', { cache: 'no-cache' })
    .then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(function (json) {
      data = json;
      buildItems();
      renderHint();
      if (input.value) apply();
    })
    .catch(function () {
      failed = true;
      if (input.value) apply();
    });
})();
