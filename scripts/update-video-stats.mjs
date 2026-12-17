#!/usr/bin/env node
/*
  بيحدّث أرقام فيديوهات القناة في hr-hub/videos/video-stats.js أوتوماتيك.

  المصدر:
  - لو فيه متغير بيئة YOUTUBE_API_KEY (سر في المستودع) بيستخدم YouTube Data API الرسمي.
  - لو مفيش مفتاح، بيقرأ عدد الفيديوهات من صفحة كل قائمة تشغيل على يوتيوب.
  في الحالتين، اللي مش بيتقرأ بيسيب قيمته القديمة زي ما هي (مش بيتحول لصفر).

  التشغيل: node scripts/update-video-stats.mjs
*/
import { readFile, writeFile } from 'node:fs/promises';

const FILE = 'hr-hub/videos/video-stats.js';
const CHANNEL_ID = 'UC7VBygGqrmgL7I8598kephA'; // https://www.youtube.com/@hazemmosa
const TZ = 'Africa/Cairo';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const COUNT_IN_PAGE = /"stats":\[\{"runs":\[\{"text":"([\d,]+)"\},\{"text":"\s*videos?"\}/;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const src = await readFile(FILE, 'utf8');
const ids = [...src.matchAll(/'([A-Za-z0-9_-]{10,})':\s*\{[^}]*?count:/g)].map((m) => m[1]);
if (ids.length === 0) {
  console.error('مفيش قوائم تشغيل في ' + FILE);
  process.exit(1);
}

async function fromApi(list, key) {
  const found = new Map();
  for (let i = 0; i < list.length; i += 50) {
    const chunk = list.slice(i, i + 50);
    const url =
      'https://www.googleapis.com/youtube/v3/playlists?part=id,contentDetails&maxResults=50&id=' +
      chunk.join(',') +
      '&key=' +
      encodeURIComponent(key);
    const res = await fetch(url);
    if (!res.ok) throw new Error('YouTube API HTTP ' + res.status);
    const json = await res.json();
    for (const item of json.items || []) {
      const n = item?.contentDetails?.itemCount;
      if (typeof n === 'number') found.set(item.id, n);
    }
  }
  return found;
}

async function fromPage(id) {
  const res = await fetch('https://www.youtube.com/playlist?list=' + id + '&hl=en&gl=US', {
    headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' }
  });
  if (!res.ok) return null;
  const html = await res.text();
  const m = html.match(COUNT_IN_PAGE);
  return m ? Number(m[1].replace(/,/g, '')) : null;
}

let counts = new Map();
let mode = 'صفحة يوتيوب';
const key = (process.env.YOUTUBE_API_KEY || '').trim();
if (key) {
  try {
    counts = await fromApi(ids, key);
    mode = 'YouTube Data API';
  } catch (err) {
    console.log('::warning::فشل YouTube API (' + err.message + ') — هنقرأ من صفحات يوتيوب.');
  }
}
const missing = ids.filter((id) => !counts.has(id));
for (const id of missing) {
  const n = await fromPage(id);
  if (n !== null) counts.set(id, n);
  await sleep(300);
}

if (counts.size === 0) {
  console.error('مقدرتش أقرأ أي رقم من يوتيوب — مفيش تعديل.');
  process.exit(1);
}

let out = src;
const changes = [];
for (const [id, count] of counts) {
  const re = new RegExp("('" + id + "':\\s*\\{[^}]*?count:\\s*)(\\d+)");
  const m = out.match(re);
  if (!m) continue;
  const before = Number(m[2]);
  if (before !== count) {
    out = out.replace(re, (_all, head) => head + count);
    changes.push(id + ': ' + before + ' → ' + count);
  }
}

if (changes.length > 0) {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
  out = out.replace(/updated:\s*'\d{4}-\d{2}-\d{2}'/, "updated: '" + today + "'");
  await writeFile(FILE, out, 'utf8');
}

console.log('المصدر: ' + mode + ' | قوائم مقروءة: ' + counts.size + '/' + ids.length);
if (changes.length === 0) console.log('الأرقام مطابقة — مفيش تعديل.');
else console.log('اتغير:\n' + changes.join('\n'));

// تنبيه (من غير تعديل) لو أحدث فيديو على القناة مش هو اللي مكتوب في الملف
try {
  const res = await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=' + CHANNEL_ID);
  if (res.ok) {
    const xml = await res.text();
    const newest = (xml.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
    const newestTitle = (xml.match(/<entry>[\s\S]*?<title>([^<]*)<\/title>/) || [])[1] || '';
    const current = (src.match(/var latest = \{[\s\S]*?id:\s*'([^']+)'/) || [])[1];
    if (newest && current && newest !== current) {
      console.log(
        '::warning::أحدث فيديو على القناة (' + newest + ' — ' + newestTitle + ') مش هو المكتوب في video-stats.js (' + current + '). محتاج تحديث يدوي لعنوان/وصف الفيديو.'
      );
    }
  }
} catch {
  /* التنبيه مش أساسي */
}
