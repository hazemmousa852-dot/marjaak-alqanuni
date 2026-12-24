/*
  فهرس شروحات المواد — بيقرأ data/materials-index.json (بيتولّد من يوتيوب
  عن طريق scripts/build-materials-index.mjs) وبيعرض فلتر قانون + بحث + جدول كامل.

  مفيش بيانات ثابتة هنا: أي حلقة جديدة تدخل أي قائمة بتظهر لوحدها بعد التحديث اليومي.
*/
(() => {
  'use strict';

  const DATA_URL = '../../../data/materials-index.json';
  const MAX_CARDS = 30;

  const STRINGS = {
    ar: {
      lawAll: 'الكل',
      lawLabor: 'قانون العمل',
      lawInsurance: 'التأمينات',
      statusAll: '{episodes} حلقة · {articles} مادة في الفهرس',
      statusFound: '{count} نتيجة من {episodes} حلقة',
      article: 'المادة',
      articlesMany: 'المواد',
      episode: 'الحلقة',
      watch: 'شاهد',
      watchShort: 'مشاهدة',
      youtube: 'يوتيوب',
      colArticle: 'المادة',
      colTopic: 'الموضوع',
      colEpisode: 'الحلقة',
      colVideo: 'الفيديو',
      updated: 'آخر تحديث {date}.',
      loadError: 'مقدرتش أحمّل الفهرس دلوقتي. جرّب تحديث الصفحة، أو افتح القائمة على يوتيوب من اللينك تحت.',
      more: 'وفي {count} نتيجة كمان تحت في الجدول.',
      clearAria: 'مسح البحث',
      filterAria: 'تصفية حسب القانون'
    },
    en: {
      lawAll: 'All',
      lawLabor: 'Labor Law',
      lawInsurance: 'Social Insurance',
      statusAll: '{episodes} episodes · {articles} articles indexed',
      statusAllOne: '{episodes} episodes · 1 article indexed',
      statusFound: '{count} results out of {episodes} episodes',
      statusFoundOne: '1 result out of {episodes} episodes',
      article: 'Article',
      articlesMany: 'Articles',
      episode: 'Episode',
      watch: 'Watch',
      watchShort: 'Watch',
      youtube: 'YouTube',
      colArticle: 'Article',
      colTopic: 'Topic',
      colEpisode: 'Episode',
      colVideo: 'Video',
      updated: 'Last updated {date}.',
      loadError: 'The index could not be loaded right now. Reload the page, or open the playlists on YouTube from the link below.',
      more: 'And {count} more results below in the table.',
      clearAria: 'Clear search',
      filterAria: 'Filter by law'
    }
  };

  const el = {
    search: document.getElementById('miSearch'),
    clear: document.getElementById('miClear'),
    chips: document.getElementById('miChips'),
    laws: document.getElementById('miLaws'),
    status: document.getElementById('miStatus'),
    results: document.getElementById('miResults'),
    empty: document.getElementById('miEmpty'),
    loading: document.getElementById('miLoading'),
    player: document.getElementById('miPlayer'),
    playerFrame: document.getElementById('miPlayerFrame'),
    playerTitle: document.getElementById('miPlayerTitle'),
    playerYoutube: document.getElementById('miPlayerYoutube'),
    playerClose: document.getElementById('miPlayerClose'),
    tableBody: document.getElementById('miTableBody'),
    statArticles: document.getElementById('miStatArticles'),
    statEpisodes: document.getElementById('miStatEpisodes'),
    updated: document.getElementById('miUpdated'),
    countAll: document.getElementById('miCountAll'),
    countLabor: document.getElementById('miCountLabor'),
    countInsurance: document.getElementById('miCountInsurance')
  };

  const digitMap = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
  const toAsciiDigits = (value) => String(value).replace(/[٠-٩]/g, (d) => digitMap[d]);

  const normalize = (value = '') =>
    toAsciiDigits(value)
      .toLowerCase()
      .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const escapeHtml = (value = '') =>
    String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  const arabicNumber = (value) => {
    try {
      return Number(value).toLocaleString('ar-EG', { useGrouping: false });
    } catch {
      return String(value);
    }
  };

  const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'ar');
  const fmtNumber = (value) => (lang() === 'ar' ? arabicNumber(value) : String(value));
  const t = (key, vars = {}) => {
    const table = STRINGS[lang()] || STRINGS.ar;
    let text = table[key] || STRINGS.ar[key] || key;
    Object.entries(vars).forEach(([name, value]) => {
      text = text.replace(new RegExp('\\{' + name + '\\}', 'g'), String(value));
    });
    return text;
  };

  const lawLabel = (law) => (law === 'insurance' ? t('lawInsurance') : t('lawLabor'));

  let entries = [];
  let episodes = 0;
  let articlesCount = 0;
  let generated = '';
  let activeVideo = '';
  let activeLaw = 'all';

  /** 1,2,3,4 → "1–4" بدل ما نكتب كل رقم */
  const compressNumbers = (numbers) => {
    if (!numbers || !numbers.length) return '';
    const sorted = [...numbers].sort((a, b) => a - b);
    const parts = [];
    let start = sorted[0];
    let prev = sorted[0];
    for (let i = 1; i <= sorted.length; i += 1) {
      const current = sorted[i];
      if (current === prev + 1) {
        prev = current;
        continue;
      }
      parts.push(start === prev ? String(start) : start + '–' + prev);
      start = current;
      prev = current;
    }
    return parts.join(lang() === 'ar' ? '، ' : ', ');
  };

  const articleLabel = (entry) => {
    const nums = compressNumbers(entry.articles);
    if (!nums) return entry.article || '';
    return (entry.articles.length > 1 ? t('articlesMany') : t('article')) + ' ' + nums;
  };

  const youtubeUrl = (id) => 'https://youtu.be/' + id;

  const matchesQuery = (entry, tokens) => {
    if (!tokens.length) return true;
    return tokens.every((token) => {
      if (/^\d+$/.test(token)) {
        const num = Number(token);
        if (entry.articles.includes(num)) return true;
        return entry.numText.includes(token);
      }
      return entry.haystack.includes(token);
    });
  };

  const renderStatus = (count, filtered) => {
    if (!el.status) return;
    el.status.textContent = filtered
      ? t(count === 1 && lang() === 'en' ? 'statusFoundOne' : 'statusFound', {
          count: fmtNumber(count),
          episodes: fmtNumber(episodes)
        })
      : t(articlesCount === 1 && lang() === 'en' ? 'statusAllOne' : 'statusAll', {
          episodes: fmtNumber(episodes),
          articles: fmtNumber(articlesCount)
        });
  };

  const renderCards = (list) => {
    if (!el.results) return;
    if (!list.length) {
      el.results.innerHTML = '';
      return;
    }
    const shown = list.slice(0, MAX_CARDS);
    const cards = shown.map((entry) => `
      <article class="mi-card">
        <div class="mi-card-main">
          <div class="mi-card-head">
            <span class="mi-article">${escapeHtml(articleLabel(entry))}</span>
            <span class="mi-law-badge">${escapeHtml(lawLabel(entry.law))}</span>
            <span class="mi-episode">${escapeHtml(t('episode'))} ${escapeHtml(String(entry.n))}</span>
          </div>
          <p class="mi-topic">${escapeHtml(entry.topic)}</p>
        </div>
        <div class="mi-card-actions">
          <button class="mi-btn is-primary" type="button" data-play="${escapeHtml(entry.id)}">${escapeHtml(t('watch'))}</button>
          <a class="mi-btn" href="${youtubeUrl(entry.id)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('youtube'))}</a>
        </div>
      </article>`).join('');
    const more = list.length > shown.length
      ? `<p class="mi-note">${escapeHtml(t('more', { count: fmtNumber(list.length - shown.length) }))}</p>`
      : '';
    el.results.innerHTML = cards + more;
  };

  const renderTable = (list) => {
    if (!el.tableBody) return;
    el.tableBody.innerHTML = list.map((entry) => `
      <tr>
        <td class="mi-col-num" data-label="${escapeHtml(t('colArticle'))}">${escapeHtml(compressNumbers(entry.articles) || '—')}</td>
        <td data-label="${escapeHtml(t('colTopic'))}"><span class="mi-law-badge">${escapeHtml(lawLabel(entry.law))}</span> ${escapeHtml(entry.topic)}</td>
        <td class="mi-col-ep" data-label="${escapeHtml(t('colEpisode'))}">${escapeHtml(String(entry.n))}</td>
        <td class="mi-col-link" data-label="${escapeHtml(t('colVideo'))}">
          <button class="mi-watch" type="button" data-play="${escapeHtml(entry.id)}">${escapeHtml(t('watchShort'))}</button>
          <a href="${youtubeUrl(entry.id)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('youtube'))}</a>
        </td>
      </tr>`).join('');
  };

  const syncLawButtons = () => {
    if (!el.laws) return;
    el.laws.querySelectorAll('[data-law]').forEach((button) => {
      const selected = button.dataset.law === activeLaw;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    el.laws.setAttribute('aria-label', t('filterAria'));
  };

  const apply = () => {
    if (!entries.length) return;
    const query = el.search ? el.search.value : '';
    const tokens = normalize(query).split(' ').filter(Boolean);
    const byLaw = activeLaw === 'all' ? entries : entries.filter((entry) => entry.law === activeLaw);
    const list = tokens.length ? byLaw.filter((entry) => matchesQuery(entry, tokens)) : byLaw;
    const filtered = tokens.length > 0 || activeLaw !== 'all';

    if (el.clear) el.clear.hidden = !query;
    renderStatus(list.length, filtered);
    renderCards(filtered ? list : []);
    renderTable(list);
    if (el.empty) el.empty.hidden = !(filtered && list.length === 0);
  };

  const openPlayer = (id, scroll = true) => {
    const entry = entries.find((item) => item.id === id);
    if (!entry || !el.player) return;
    activeVideo = id;
    el.player.hidden = false;
    if (el.playerFrame) el.playerFrame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&playsinline=1&autoplay=1';
    if (el.playerTitle) el.playerTitle.textContent = entry.title;
    if (el.playerYoutube) el.playerYoutube.href = youtubeUrl(id);
    try {
      history.replaceState(null, '', '#v=' + id);
    } catch {
      /* hash is a nice-to-have */
    }
    if (scroll) el.player.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const closePlayer = () => {
    if (!el.player) return;
    el.player.hidden = true;
    if (el.playerFrame) el.playerFrame.src = '';
    activeVideo = '';
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch {
      /* ignore */
    }
  };

  const openFromHash = () => {
    const hash = location.hash || '';
    const fromHash = hash.startsWith('#v=') ? hash.slice(3) : '';
    const fromQuery = new URLSearchParams(location.search).get('v') || '';
    const id = fromHash || fromQuery;
    if (id) openPlayer(id, false);
  };

  const setLanguageTexts = () => {
    if (!el.search) return;
    const isAr = lang() === 'ar';
    el.search.placeholder = isAr
      ? el.search.dataset.copyPlaceholderAr || el.search.placeholder
      : el.search.dataset.copyPlaceholderEn || el.search.placeholder;
    if (el.clear) {
      el.clear.setAttribute('aria-label', t('clearAria'));
    }
    if (el.updated && generated) {
      const [y, m, d] = generated.split('-');
      el.updated.textContent = t('updated', { date: isAr ? `${d}/${m}/${y}` : generated });
    }
    syncLawButtons();
  };

  const renderStats = () => {
    if (el.statArticles) el.statArticles.textContent = fmtNumber(articlesCount);
    if (el.statEpisodes) el.statEpisodes.textContent = fmtNumber(episodes);
    const count = (law) => fmtNumber(entries.filter((entry) => entry.law === law).length);
    if (el.countAll) el.countAll.textContent = fmtNumber(episodes);
    if (el.countLabor) el.countLabor.textContent = count('labor');
    if (el.countInsurance) el.countInsurance.textContent = count('insurance');
  };

  const showError = () => {
    if (el.loading) el.loading.hidden = true;
    if (el.status) el.status.textContent = t('loadError');
    if (el.empty) el.empty.hidden = true;
  };

  const boot = async () => {
    let data = null;
    try {
      const response = await fetch(DATA_URL, { cache: 'no-cache' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      data = await response.json();
    } catch {
      showError();
      return;
    }

    const series = (data.series || []).filter((item) => Array.isArray(item.videos) && item.videos.length);
    if (!series.length) {
      showError();
      return;
    }

    generated = data.generated || '';
    const unique = new Set();
    entries = [];
    series.forEach((item) => {
      item.videos.forEach((video) => {
        const law = video.law || item.law || 'labor';
        video.articles.forEach((num) => unique.add(law + ':' + num));
        const numText = video.articles.join(' ');
        entries.push({
          ...video,
          law,
          numText,
          haystack: normalize([video.article, video.topic, video.title, numText, video.n].join(' '))
        });
      });
    });
    episodes = entries.length;
    articlesCount = unique.size;

    if (el.loading) el.loading.hidden = true;
    renderStats();
    setLanguageTexts();

    // ?q= و ?law= بيفتحوا الصفحة على نتيجة جاهزة (لينك مشارَك)
    try {
      const params = new URLSearchParams(location.search);
      const initial = params.get('q');
      if (initial && el.search) el.search.value = initial;
      const law = params.get('law');
      if (law === 'labor' || law === 'insurance') {
        activeLaw = law;
        syncLawButtons();
      }
    } catch {
      /* ignore */
    }

    apply();
    openFromHash();
  };

  if (el.search) {
    let timer = 0;
    el.search.addEventListener('input', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(apply, 120);
    });
    el.search.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && el.search.value) {
        el.search.value = '';
        apply();
      }
    });
  }

  if (el.clear) {
    el.clear.addEventListener('click', () => {
      if (el.search) el.search.value = '';
      apply();
      el.search?.focus();
    });
  }

  if (el.laws) {
    el.laws.addEventListener('click', (event) => {
      const button = event.target.closest('[data-law]');
      if (!button) return;
      activeLaw = button.dataset.law || 'all';
      syncLawButtons();
      apply();
    });
  }

  if (el.chips) {
    el.chips.addEventListener('click', (event) => {
      const chip = event.target.closest('.mi-chip');
      if (!chip || !el.search) return;
      el.search.value = chip.dataset.q || '';
      apply();
      el.search.focus();
    });
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-play]');
    if (trigger) {
      event.preventDefault();
      openPlayer(trigger.dataset.play);
    }
  });

  el.playerClose?.addEventListener('click', closePlayer);

  new MutationObserver(() => {
    setLanguageTexts();
    apply();
    if (activeVideo) openPlayer(activeVideo, false);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  boot();
})();
