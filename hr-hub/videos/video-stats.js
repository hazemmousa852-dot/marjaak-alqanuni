/*
  أرقام فيديوهات القناة على الموقع — المصدر الوحيد.

  أي رقم فيديو في صفحة «فيديوهات مجانية» أو في صفحات التصنيفات بيتقرأ من هنا،
  فالتحديث بيحصل في مكان واحد بس.

  الأرقام بتتحدّث أوتوماتيك كل يوم عن طريق GitHub Actions:
  .github/workflows/update-video-stats.yml بيشغّل scripts/update-video-stats.mjs،
  واللي بيقرأ عدد فيديوهات كل قائمة تشغيل من يوتيوب وبيعدّل count وتاريخ updated.
  التعديل اليدوي لسه شغال لو احتجت (نفس الخطوات: https://www.youtube.com/@hazemmosa/playlists).
  ملحوظة: بلوك latest (أحدث فيديو) لسه بيتحدّث يدوي لأن فيه عنوان ووصف بالإنجليزي.

  في الصفحات: العنصر اللي عليه data-video-count="PLAYLIST_ID" بيتكتب فيه العدد
  بالعربي والإنجليزي أوتوماتيك، والعنصر اللي عليه data-video-playlist-link="PLAYLIST_ID"
  بياخد رابط القائمة على يوتيوب.
*/
(function () {
  var stats = {
    updated: '2026-12-30',
    source: 'https://www.youtube.com/@hazemmosa/playlists',
    playlists: {
      'PLKQQ2bHv89gQ': { ar: 'شئون عاملين', en: 'Personnel Affairs', count: 5 },
      'PLLleq_5YAFnU': { ar: 'إجراءات HR', en: 'HR Procedures', count: 3 },
      'PLdLhyGr1UGuQ': { ar: 'ادوات ال HR', en: 'HR Tools', count: 22 },
      'PLVXs_jcxkrVU': { ar: 'نصائح HR', en: 'HR Tips', count: 5 },
      'PLAn3-xK8b6yg': { ar: 'قانون العمل ببساطة', en: 'Labor Law Made Simple', count: 55 },
      'PLIWC3g77NU1s': { ar: 'التأمينات الاجتماعية ببساطة', en: 'Social Insurance Made Simple', count: 145 },
      'PLMuBA6OLWhDw': { ar: 'شرح نماذج التأمينات', en: 'Social Insurance Forms Explained', count: 75 },
      'PLcEECbiKwLCM': { ar: 'قانون العمل والتأمينات', en: 'Labor Law and Insurance', count: 11 },
      'PLa1qAswKiIOI': { ar: 'ضريبة المرتبات', en: 'Payroll Tax', count: 3 },
      'PLBd8COSotTi8': { ar: 'Excel For HR', en: 'Excel For HR', count: 166 }
    }
  };


  // أحدث فيديو على القناة: حدّثه من https://www.youtube.com/@hazemmosa/videos (أول فيديو)
  var latest = {
    id: 'nfZC4jypuXY',
    arTitle: 'مراجعة الملف قبل التفتيش: checklist | Excel For HR - الحلقة 130',
    enTitle: 'Auditing an Employee File Before an Inspection: a checklist | Excel For HR - Episode 130',
    arDesc: 'الحلقة 130 من سلسلة Excel For HR: تشيك ليست لمراجعة ملف العامل قبل التفتيش، بنودها وموادها القانونية، وإزاي تطلع نسبة اكتمال لكل ملف وقايمة نواقص مرتبة بالأثر.',
    enDesc: 'Episode 130 of Excel For HR: a checklist for auditing an employee file before an inspection, with its legal articles and a completion score per file.',
    page: './excel-training/',
    arPageLabel: 'كل فيديوهات Excel للـHR',
    enPageLabel: 'All Excel For HR videos'
  };

  var formatCount = function (count, language) {
    if (language === 'en') return count === 1 ? '1 video' : count + ' videos';
    if (count === 1) return 'فيديو واحد';
    if (count === 2) return 'فيديوهان';
    if (count >= 3 && count <= 10) return count + ' فيديوهات';
    return count + ' فيديو';
  };

  var apply = function () {
    var language = document.documentElement.lang === 'en' ? 'en' : 'ar';
    var nodes = document.querySelectorAll('[data-video-count]');
    for (var i = 0; i < nodes.length; i += 1) {
      var entry = stats.playlists[nodes[i].getAttribute('data-video-count')];
      if (!entry || typeof entry.count !== 'number') continue;
      nodes[i].textContent = formatCount(entry.count, language);
    }
    var frame = document.querySelector('[data-latest-video-frame]');
    if (frame && latest.id) {
      frame.src = 'https://www.youtube-nocookie.com/embed/' + latest.id + '?rel=0&playsinline=1';
      frame.setAttribute('title', language === 'en' ? latest.enTitle : latest.arTitle);
    }
    var title = document.querySelector('[data-latest-video-title]');
    if (title) title.textContent = language === 'en' ? latest.enTitle : latest.arTitle;
    var desc = document.querySelector('[data-latest-video-desc]');
    if (desc) desc.textContent = language === 'en' ? latest.enDesc : latest.arDesc;
    var watch = document.querySelector('[data-latest-video-link]');
    if (watch) watch.href = 'https://youtu.be/' + latest.id;
    var share = document.querySelector('[data-latest-video-share]');
    if (share) share.setAttribute('data-share-url', 'https://hazem-moussa.eu.cc/hr-hub/videos/#video' + latest.id);
    var page = document.querySelector('[data-latest-video-page]');
    if (page) {
      page.href = latest.page;
      page.textContent = language === 'en' ? latest.enPageLabel : latest.arPageLabel;
    }
    var links = document.querySelectorAll('[data-video-playlist-link]');
    for (var j = 0; j < links.length; j += 1) {
      var id = links[j].getAttribute('data-video-playlist-link');
      if (stats.playlists[id]) links[j].href = 'https://www.youtube.com/playlist?list=' + id;
    }
  };

  apply();

  // زر اللغة بيغيّر lang على عنصر html، فنعيد كتابة الأرقام باللغة الجديدة.
  if (window.MutationObserver) {
    new MutationObserver(apply).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang']
    });
  }
})();
