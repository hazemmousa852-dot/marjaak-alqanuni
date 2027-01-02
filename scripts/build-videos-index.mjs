#!/usr/bin/env node
/*
  يبني فهرس فيديوهات الموقع (hr-hub/videos/videos-index.json) من قوائم تشغيل يوتيوب.

  ليه: خانة البحث في صفحة الفيديوهات بتقرأ الملف ده، فبتدوّر في كل فيديوهات
  الموقع (كل القوائم) مش في الصفحة اللي الزائر واقف عليها بس. أي فيديو جديد
  في أي قائمة بيدخل الفهرس أوتوماتيك من غير تعديل يدوي.

  المصدر: صفحة كل قائمة على يوتيوب (من غير مفتاح API).

  التشغيل: node scripts/build-videos-index.mjs
*/
import { readFile, writeFile } from 'node:fs/promises';

const OUT = process.argv[2] || 'hr-hub/videos/videos-index.json';
const TZ = 'Africa/Cairo';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

// القوائم اللي بتظهر في صفحة الفيديوهات. ضيف قائمة جديدة بسطر واحد.
const PLAYLISTS = [
  { id: 'PLKQQ2bHv89gQ', ar: 'شئون عاملين', en: 'Personnel Affairs', page: './personnel/' },
  { id: 'PLLleq_5YAFnU', ar: 'إجراءات HR', en: 'HR Procedures', page: './hr-procedures/' },
  { id: 'PLdLhyGr1UGuQ', ar: 'ادوات ال HR', en: 'HR Tools', page: './hr-tools/' },
  { id: 'PLVXs_jcxkrVU', ar: 'نصائح HR', en: 'HR Tips', page: './career-development/' },
  { id: 'PLAn3-xK8b6yg', ar: 'قانون العمل ببساطة', en: 'Labor Law Made Simple', page: './labor-law-simply/' },
  { id: 'PLIWC3g77NU1s', ar: 'التأمينات الاجتماعية ببساطة', en: 'Social Insurance Made Simple', page: './social-insurance-simply/' },
  { id: 'PLMuBA6OLWhDw', ar: 'شرح نماذج التأمينات', en: 'Social Insurance Forms Explained', page: './insurance-forms/' },
  { id: 'PLcEECbiKwLCM', ar: 'قانون العمل والتأمينات', en: 'Labor Law and Insurance', page: './labor-law-insurance/' },
  { id: 'PLa1qAswKiIOI', ar: 'ضريبة المرتبات', en: 'Payroll Tax', page: '' },
  { id: 'PLBd8COSotTi8', ar: 'Excel For HR', en: 'Excel For HR', page: './excel-training/' }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/*
  الفيديو الواحد ممكن يكون في أكتر من قائمة (زي فيديوهات التأمينات اللي
  بتتضاف لقائمة قانون العمل كمان). الفهرس بيعرض كل فيديو مرة واحدة بس،
  باسم القائمة الأقرب له، عشان البحث ما يعرضش نفس الفيديو مرتين.

  القايمة دي مظبوطة بالإيد للفيديوهات المتكررة المعروفة. أي فيديو متكرر
  جديد مش موجود هنا بيتحط بأول قائمة في ترتيب PLAYLISTS فوق، والوركفلو
  بيكتب في اللوج إنه محتاج يتظبط.
*/
const HOME_PLAYLIST = {
  c082dbErH5s: 'PLKQQ2bHv89gQ', // نموذج 111 وأهميته للشركة والموظف → شئون عاملين
  kNjc6NMDzc0: 'PLdLhyGr1UGuQ', // مكتبة نماذج شؤون العاملين (شرح أداة) → ادوات ال HR
  NtMxY04FWNE: 'PLLleq_5YAFnU', // خلاص السنة الجديدة على الأبواب → إجراءات HR
  R8PvqP4ulC8: 'PLIWC3g77NU1s', // زيادة اشتراكات التأمينات → التأمينات الاجتماعية ببساطة
  pyyQB2oekrc: 'PLIWC3g77NU1s', // زيادة اشتراكات التأمينات (النسخة القديمة) → التأمينات
  GbF4yF8JdkM: 'PLAn3-xK8b6yg', // الحد الأدنى للأجور 8500 → قانون العمل ببساطة
  '3KWscOv9zeQ': 'PLAn3-xK8b6yg' // سؤال بيرسونال؟ اختار القانون الصح → قانون العمل ببساطة
};

/** ترتيب أفضلية الصف عند تكرار نفس الفيديو في أكتر من قائمة */
function homeRank(row) {
  const home = HOME_PLAYLIST[row[0]];
  if (home) return row[2] === home ? -1 : 999;
  return PLAYLISTS.findIndex((p) => p.id === row[2]);
}

/** يشيل التكرار بالـid ويسيب صف واحد لكل فيديو */
function dedupeById(rows) {
  const order = [];
  const best = new Map();
  for (const row of rows) {
    const current = best.get(row[0]);
    if (!current) {
      best.set(row[0], row);
      order.push(row[0]);
      continue;
    }
    if (homeRank(row) < homeRank(current)) best.set(row[0], row);
    if (!HOME_PLAYLIST[row[0]]) {
      console.log('مكرر من غير قائمة بيت محددة: ' + row[0] + ' «' + row[1] + '» — ظبطه في HOME_PLAYLIST');
    }
  }
  return order.map((id) => best.get(id));
}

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
    if (id && /^[\w-]{11}$/.test(id)) videos.push({ id, title });
  }
  if (node.shortsLockupViewModel) {
    // بعض القوائم فيها Shorts، وعنوانها في overlayMetadata.primaryText
    const s = node.shortsLockupViewModel;
    const id = s?.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId;
    const title = s?.overlayMetadata?.primaryText?.content || '';
    if (id && title) videos.push({ id, title });
  }
  if (node.playlistVideoRenderer) {
    const r = node.playlistVideoRenderer;
    const title = r?.title?.runs?.[0]?.text || r?.title?.simpleText || '';
    if (r.videoId && title) videos.push({ id: r.videoId, title });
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
  const tokens = [];
  collect(data, videos, tokens);

  let guard = 0;
  while (tokens.length && guard < 30) {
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
    for (const item of more) if (!videos.some((v) => v.id === item.id)) videos.push(item);
    if (videos.length === before && tokens.length === 0) break;
    await sleep(350);
  }

  const seen = new Set();
  const unique = videos.filter((v) => {
    if (seen.has(v.id)) return false;
    seen.add(v.id);
    return true;
  });

  for (const video of unique) {
    if (video.title) continue;
    try {
      const metaRes = await fetch(
        'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + video.id),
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
  return unique.filter((v) => v.title);
}

// الفهرس القديم: لو قائمة فشلت قراءتها بنسيب فيديوهاتها زي ما هي
let previous = null;
try {
  previous = JSON.parse(await readFile(OUT, 'utf8'));
} catch (err) {
  previous = null;
}
const previousByPlaylist = new Map();
if (previous && Array.isArray(previous.videos)) {
  for (const row of previous.videos) {
    const id = row[2];
    if (!previousByPlaylist.has(id)) previousByPlaylist.set(id, []);
    previousByPlaylist.get(id).push(row);
  }
}

const videos = [];
const report = [];
for (const playlist of PLAYLISTS) {
  let rows = null;
  try {
    const found = await playlistFromPage(playlist.id);
    if (!found.length) throw new Error('مفيش فيديوهات مقروءة');
    rows = found.map((v) => [v.id, v.title, playlist.id]);
    report.push(playlist.ar + ': ' + rows.length);
  } catch (err) {
    const kept = previousByPlaylist.get(playlist.id) || [];
    rows = kept;
    report.push(playlist.ar + ': فشل (' + err.message + ') — سيبنا ' + kept.length + ' من النسخة القديمة');
  }
  videos.push(...rows);
  await sleep(400);
}

if (!videos.length) {
  console.error('مفيش أي فيديو مقروء — مفيش تعديل.');
  process.exit(1);
}

const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
}).format(new Date());

const uniqueVideos = dedupeById(videos);
const duplicates = videos.length - uniqueVideos.length;

const payload = {
  updated: today,
  source: 'https://www.youtube.com/@hazemmosa/playlists',
  note: 'مولّد بـ scripts/build-videos-index.mjs — متعدّلوش بإيدك.',
  playlists: Object.fromEntries(PLAYLISTS.map((p) => [p.id, { ar: p.ar, en: p.en, page: p.page }])),
  videos: uniqueVideos
};

await writeFile(OUT, JSON.stringify(payload) + '\n', 'utf8');
console.log(report.join('\n'));
console.log('إجمالي الفيديوهات: ' + uniqueVideos.length + (duplicates ? ' (اتشال ' + duplicates + ' صف مكرر)' : ''));
