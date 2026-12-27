#!/usr/bin/env node
/*
  يبني فهرس شروحات المواد (data/materials-index.json) من قوائم تشغيل يوتيوب.

  ليه: صفحة «فهرس شروحات المواد» في الأدوات بتقرأ الملف ده، فأي حلقة جديدة
  بتدخل القائمة بتظهر في الفهرس أوتوماتيك من غير تعديل يدوي.

  المصدر: صفحة كل قائمة على يوتيوب (من غير مفتاح API)، ولو فيه YOUTUBE_API_KEY
  في البيئة بيستخدم الـ API الرسمي لأنه أثبت.

  التشغيل: node scripts/build-materials-index.mjs
*/
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

const OUT = 'data/materials-index.json';
const TZ = 'Africa/Cairo';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

// القوائم اللي بتدخل الفهرس. ضيف قائمة جديدة بسطر واحد.
const SERIES = [
  {
    key: 'labor-law',
    law: 'labor',
    playlistId: 'PLTwu74TM_OfM',
    titleAr: 'شرح مواد قانون العمل',
    titleEn: 'Labor Law Articles Explained'
  },
  {
    key: 'social-insurance',
    law: 'insurance',
    playlistId: 'PLIkWHdkIV428',
    titleAr: 'شرح قانون التأمينات الاجتماعية 148 لسنة 2019',
    titleEn: 'Social Insurance Law 148/2019 Explained'
  }
];

/*
  قناة حازم على يوتيوب. بنقرأ منها قائمة الرفع (UU…) اللي يوتيوب مرتبها
  الأحدث الأول، فمكان الفيديو فيها هو ترتيب نشره بالنسبة لباقي فيديوهات
  القناة. ده اللي بيحكم إزالة التكرار، لأن صفحة قائمة التشغيل بتعرض تاريخ
  نسبي بس («قبل يومين») وبيبقى زي بعضه للنسخ اللي اتشالت في نفس اليوم.
*/
const CHANNEL_ID = 'UC7VBygGqrmgL7I8598kephA';

/*
  تصحيحات مؤقتة لحلقات عنوانها على يوتيوب لسه مش متظبط (زي الحلقات اللي
  اتنشرت وهي مسودة). بتتطبّق بس لو العنوان مطلّعش رقم مادة، فأول ما العنوان
  يتصلح على يوتيوب التصحيح بيتشال لوحده من غير تدخل.
*/
const OVERRIDES = {
  // الحلقة 2 من سلسلة التأمينات: عنوانها الحالي «شرح قانون التأمينات ١٤٨/٢٠١٩»
  // بدل «الحلقة 2: المادة 1 — التعريفات».
  o06_VmHD2No: {
    article: 'المادة 1',
    articles: [1],
    topic: 'المادة 1 — التعريفات (18 تعريفًا)'
  }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const digitMap = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
const toAsciiDigits = (s) => String(s).replace(/[٠-٩]/g, (d) => digitMap[d]);

/** يلاقي نص «قبل ٣ أيام» / «قبل 8 ساعات» جوه بيانات الفيديو */
function findRelativeText(node) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findRelativeText(item);
      if (found) return found;
    }
    return null;
  }
  for (const value of Object.values(node)) {
    if (typeof value === 'string' && /^(قبل|منذ)\s/.test(value)) return value;
    const found = findRelativeText(value);
    if (found) return found;
  }
  return null;
}

/** يحوّل «قبل 8 ساعات» / «قبل يومين» لعمر تقريبي بالساعات (احتياطي بس) */
const AGE_UNITS = [
  [/ساع|hour/, 1],
  [/يوم|أيام|day/, 24],
  [/أسبوع|أسابيع|week/, 24 * 7],
  [/شهر|أشهر|month/, 24 * 30],
  [/سن|year/, 24 * 365]
];

function relAgeHours(text) {
  if (!text) return null;
  const ascii = toAsciiDigits(String(text));
  const numberMatch = ascii.match(/\d+/);
  let count = numberMatch ? Number(numberMatch[0]) : 1;
  if (/يومين|ساعتين|أسبوعين|شهرين|سنتين/.test(ascii)) count = 2;
  for (const [pattern, hours] of AGE_UNITS) {
    if (pattern.test(ascii)) return count * hours;
  }
  return null;
}

/** يقرأ var ytInitialData من صفحة يوتيوب */
function readInitialData(html) {
  const marker = 'var ytInitialData = ';
  const start = html.indexOf(marker);
  if (start === -1) return null;
  let i = html.indexOf('{', start + marker.length);
  const from = i;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (; i < html.length; i += 1) {
    const ch = html[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return JSON.parse(html.slice(from, i + 1));
    }
  }
  return null;
}

/** يجمع الفيديوهات وأكواد الاستكمال من أي شكل من أشكال ردود يوتيوب */
function collect(node, videos, tokens) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach((item) => collect(item, videos, tokens));
    return;
  }
  if (node.lockupViewModel) {
    const lv = node.lockupViewModel;
    const id = lv.contentId;
    const title = lv?.metadata?.lockupMetadataViewModel?.title?.content || '';
    // ممكن الفيديو ييجي من غير عنوان (زي اللي بيتقرأ من قائمة المشاهدة
    // لاحقًا)، فبنسجله بالـ id والعنوان بيتجاب بعدين من oEmbed.
    if (id && /^[\w-]{11}$/.test(id)) videos.push({ id, title, rel: findRelativeText(lv.metadata) });
  }
  if (node.playlistVideoRenderer) {
    const r = node.playlistVideoRenderer;
    const title = r?.title?.runs?.[0]?.text || r?.title?.simpleText || '';
    const rel = r?.publishedTimeText?.runs?.[0]?.text || r?.publishedTimeText?.simpleText || null;
    if (r.videoId && title) videos.push({ id: r.videoId, title, rel });
  }
  const token = node?.continuationItemViewModel?.continuationCommand?.innertubeCommand?.continuationCommand?.token;
  if (token) tokens.push(token);
  Object.values(node).forEach((value) => collect(value, videos, tokens));
}

async function playlistFromPage(playlistId) {
  const url = 'https://www.youtube.com/playlist?list=' + playlistId + '&hl=ar&gl=EG';
  const res = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'ar-EG,ar;q=0.9,en;q=0.8' } });
  if (!res.ok) throw new Error('YouTube HTTP ' + res.status);
  const html = await res.text();
  const data = readInitialData(html);
  if (!data) throw new Error('مفيش بيانات في صفحة القائمة ' + playlistId);
  const apiKey = (html.match(/"INNERTUBE_API_KEY":"([^"]+)"/) || [])[1];
  const clientVersion = (html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/) || [])[1] || '2.20260101.00.00';

  const videos = [];
  let tokens = [];
  collect(data, videos, tokens);

  let guard = 0;
  while (tokens.length && guard < 20) {
    const token = tokens.shift();
    guard += 1;
    const body = {
      context: { client: { clientName: 'WEB', clientVersion, hl: 'ar', gl: 'EG' } },
      continuation: token
    };
    const next = await fetch('https://www.youtube.com/youtubei/v1/browse' + (apiKey ? '?key=' + apiKey : ''), {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'user-agent': UA, 'accept-language': 'ar-EG,ar;q=0.9' },
      body: JSON.stringify(body)
    });
    if (!next.ok) throw new Error('YouTube continuation HTTP ' + next.status);
    const json = await next.json();
    const before = videos.length;
    const more = [];
    collect(json, more, tokens);
    for (const item of more) {
      if (!videos.some((v) => v.id === item.id)) videos.push(item);
    }
    if (videos.length === before && tokens.length === 0) break;
    await sleep(350);
  }

  const seen = new Set();
  const unique = videos.filter((v) => {
    if (seen.has(v.id)) return false;
    seen.add(v.id);
    return true;
  });
  // تكميل العناوين الناقصة من oEmbed (من غير مفتاح API)، عشان حلقة موجودة
  // في القائمة متضيعش من الفهرس.
  for (const video of unique) {
    if (video.title) continue;
    try {
      const metaRes = await fetch(
        'https://www.youtube.com/oembed?format=json&url=' +
          encodeURIComponent('https://www.youtube.com/watch?v=' + video.id),
        { headers: { 'user-agent': UA } }
      );
      if (metaRes.ok) {
        const meta = await metaRes.json();
        video.title = meta.title || '';
      }
    } catch (err) {
      // سيبها من غير عنوان؛ هتتشال من الفهرس
    }
    await sleep(200);
  }
  return unique;
}

/** يستخرج عبارة المادة وأرقامها من عنوان الحلقة */
const ARTICLE_PHRASE =
 /(?:المادة|المادتان|المادتين|المواد)\s+([0-9\u0660-\u0669][0-9\u0660-\u0669\s،,و\-–إلىحت]*)/u;

function parseArticles(title) {
  // أرقام المواد من عنوان الحلقة قبل النقطتين؛ ولو العنوان ملهوش مادة
  // (زي «الحلقة 1: مواد الإصدار») بنقرأ العنوان كله.
  const full = toAsciiDigits(title);
  const head = full.split(':')[0];
  const text = new RegExp(ARTICLE_PHRASE.source, 'u').test(head) ? head : full;
  const numbers = [];
  const pushRange = (a, b) => {
    for (let n = a; n <= b && numbers.length < 60; n += 1) if (!numbers.includes(n)) numbers.push(n);
  };
  for (const match of text.matchAll(new RegExp(ARTICLE_PHRASE.source, 'gu'))) {
    const segment = match[1] || '';
    const range = segment.match(/(\d{1,3})\s*(?:-|–|إلى|الي|حتى)\s*(\d{1,3})/);
    if (range) {
      const a = Number(range[1]);
      const b = Number(range[2]);
      if (a > 0 && b >= a && b <= 298) pushRange(a, b);
    }
    for (const num of segment.matchAll(/\d{1,3}/g)) {
      const n = Number(num[0]);
      if (n > 0 && n <= 298 && !numbers.includes(n)) numbers.push(n);
    }
  }
  return numbers.sort((a, b) => a - b);
}

function parseEpisode(title) {
  const match = toAsciiDigits(title).match(/الحلقة\s*(\d{1,3})/u);
  return match ? Number(match[1]) : null;
}

/**
 * عناوين الحلقات بتيجي بشكلين: «الحلقة 3: المادة 2 — ... | اسم السلسلة»
 * (اسم السلسلة في الآخر)، و«اسم السلسلة | المادة ٣ و٤ — ...» (المادة في
 * الآخر). بنختار الجزء اللي فيه المادة أو رقم الحلقة؛ ولو مفيش، بنشيل آخر
 * جزء زي الأول (اسم السلسلة أو القناة).
 */
function episodeTitle(title) {
  const parts = title.split('|').map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2) return title.trim();
  const last = parts[parts.length - 1];
  const hasArticle = new RegExp(ARTICLE_PHRASE.source, 'u').test(toAsciiDigits(last));
  const hasEpisode = /الحلقة\s*[0-9\u0660-\u0669]/u.test(last);
  return hasArticle || hasEpisode ? last : parts.slice(0, -1).join(' | ');
}

function parseEntry(title, index, law) {
  const clean = episodeTitle(title);
  const sep = clean.indexOf(':');
  const head = sep === -1 ? clean : clean.slice(0, sep);
  const topic = sep === -1 ? clean : clean.slice(sep + 1).trim();
  const phrase = toAsciiDigits(clean).match(ARTICLE_PHRASE);
  const ep = parseEpisode(title);
  return {
    n: ep ?? index + 1,
    id: '',
    law,
    article: phrase ? phrase[0].replace(/\s+/g, ' ').trim() : head.trim(),
    articles: parseArticles(title),
    topic: topic || head,
    title: clean,
    // للاستخدام الداخلي في إزالة التكرار بس (بيتشال قبل ما الملف يتكتب).
    ep,
    rel: null
  };
}

/**
 * يشيل النسخ المكرّرة: نفس العنوان بيظهر أكتر من مرة لما تتعاد الحلقة
 * بنسخة مصحّحة (زي دفعة التصحيح)، وبنعرض أحدث نسخة نشرًا بدل ما الزائر
 * يشوف الحلقة مرتين.
 *
 * الأحدث مش معناها آخر واحدة في القائمة: ترتيب القوائم مختلف (قائمة
 * التأمينات الأحدث فوق، وقانون العمل الحلقات المصححة اتضافت في الآخر)،
 * فبنعتمد على ترتيب النشر في قائمة رفع القناة. ولو العنوان فيه رقم حلقة
 * مختلف، رقم الحلقة هو اللي يحكم زي الأول.
 */
function dedupe(list, publishRank) {
  const byTitle = new Map();
  list.forEach((item) => {
    const key = toAsciiDigits(item.title).replace(/\s+/g, ' ').trim();
    const group = byTitle.get(key);
    if (group) group.push(item);
    else byTitle.set(key, [item]);
  });
  const kept = [...byTitle.values()].map((group) => {
    const winner = group.reduce((best, item) => (isNewer(item, best, publishRank) ? item : best));
    if (group.length > 1) {
      const dropped = group.filter((item) => item !== winner).map((item) => item.id);
      console.log('مكرر: «' + winner.title + '» — اخترنا ' + winner.id + ' وسيبنا ' + dropped.join(', '));
    }
    return winner;
  });
  const order = (item) => (item.articles.length ? item.articles[0] : item.n);
  kept.sort((a, b) => {
    const diff = order(a) - order(b);
    if (diff !== 0) return diff;
    return a.n - b.n;
  });
  // ترقيم الحلقة = ترتيبها في القائمة بعد شيل المكرر
  kept.forEach((item, index) => {
    item.n = index + 1;
    delete item.ep;
    delete item.rel;
  });
  return kept;
}

/** أي النسختين أحدث نشرًا؟ */
function isNewer(candidate, current, publishRank) {
  // رقم الحلقة في العنوان (لو موجود ومختلف) هو الفاصل زي الأول.
  if (candidate.ep != null && current.ep != null && candidate.ep !== current.ep) {
    return candidate.ep > current.ep;
  }
  const rankA = publishRank.get(candidate.id);
  const rankB = publishRank.get(current.id);
  // قائمة الرفع مرتبة الأحدث الأول، فالرقم الأصغر هو الأحدث.
  if (rankA != null && rankB != null && rankA !== rankB) return rankA < rankB;
  const ageA = relAgeHours(candidate.rel);
  const ageB = relAgeHours(current.rel);
  if (ageA != null && ageB != null && ageA !== ageB) return ageA < ageB;
  // آخر حل: نفس السلوك القديم (اللي رقمه أكبر).
  return candidate.n > current.n;
}

/** ترتيب النشر لفيديوهات القناة: قائمة الرفع مرتبة الأحدث الأول */
async function uploadsOrder() {
  const playlistId = 'UU' + CHANNEL_ID.slice(2);
  const videos = await playlistFromPage(playlistId);
  if (!videos.length) throw new Error('قائمة الرفع فاضية');
  const rank = new Map();
  videos.forEach((video, index) => {
    if (!rank.has(video.id)) rank.set(video.id, index);
  });
  return rank;
}

const loaded = [];
for (const config of SERIES) {
  const videos = await playlistFromPage(config.playlistId);
  if (!videos.length) throw new Error('مفيش فيديوهات مقروءة من القائمة ' + config.playlistId);
  loaded.push({ config, videos });
  await sleep(400);
}

// قائمة الرفع مطلوبة بس لو فيه عناوين مكررة في نفس السلسلة.
const hasDuplicates = loaded.some(({ videos }) => {
  const seen = new Set();
  return videos.some((video) => {
    const key = toAsciiDigits(video.title).replace(/\s+/g, ' ').trim();
    if (seen.has(key)) return true;
    seen.add(key);
    return false;
  });
});
const publishRank = hasDuplicates ? await uploadsOrder().catch((err) => {
  // لو قائمة الرفع مش متاحة، بنكمل بالتاريخ النسبي وبالترتيب القديم.
  console.log('مقدرتش أقرأ قائمة الرفع: ' + err.message + ' — هكمل بالتاريخ النسبي');
  return new Map();
}) : new Map();

const series = [];
for (const { config, videos } of loaded) {
  const parsed = dedupe(
    videos
      .map((v, i) => {
        const entry = { ...parseEntry(v.title, i, config.law), id: v.id, rel: v.rel || null };
        const fix = OVERRIDES[v.id];
        if (fix && entry.articles.length === 0) {
          entry.article = fix.article;
          entry.articles = fix.articles;
          entry.topic = fix.topic;
          entry.corrected = true;
        }
        return entry;
      })
      // الفهرس بتاع شروحات المواد، فالفيديوهات اللي ملهاش مادة (شورتس
      // ونصايح عامة) مبتدخلش معاه.
      .filter((entry) => entry.articles.length > 0)
      .sort((a, b) => a.n - b.n),
    publishRank
  );
  series.push({
    key: config.key,
    law: config.law,
    playlistId: config.playlistId,
    titleAr: config.titleAr,
    titleEn: config.titleEn,
    url: 'https://www.youtube.com/playlist?list=' + config.playlistId,
    count: parsed.length,
    videos: parsed
  });
  console.log(
    config.titleAr + ': ' + parsed.length + ' حلقة (' + videos.length + ' فيديو في القائمة، ' +
      (videos.length - parsed.length) + ' منهم مش حلقة شرح مادة)'
  );
}

const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
}).format(new Date());

const out = { generated: today, source: 'https://www.youtube.com/@hazemmosa/playlists', series };

await mkdir(dirname(OUT), { recursive: true });
const before = await readFile(OUT, 'utf8').catch(() => '');
const next = JSON.stringify(out, null, 1) + '\n';
if (before.trim() === next.trim()) {
  console.log('الفهرس مطابق — مفيش تعديل.');
} else {
  await writeFile(OUT, next, 'utf8');
  const total = series.reduce((sum, s) => sum + s.count, 0);
  console.log('اتكتب ' + OUT + ' — ' + total + ' حلقة، تاريخ ' + today);
}
