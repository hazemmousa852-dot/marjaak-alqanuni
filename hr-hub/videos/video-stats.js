/*
  أرقام فيديوهات القناة على الموقع — المصدر الوحيد.

  أي رقم فيديو في صفحة «فيديوهات مجانية» أو في صفحات التصنيفات بيتقرأ من هنا،
  فالتحديث بيحصل في مكان واحد بس.

  إزاي تحدّث الأرقام:
  1) افتح قوائم التشغيل: https://www.youtube.com/@hazemmosa/playlists
  2) خد عدد الفيديوهات المكتوب على كل قائمة (مثال: "51 videos").
  3) عدّل count في القائمة اللي اتغيرت، وحدّث تاريخ updated.

  في الصفحات: العنصر اللي عليه data-video-count="PLAYLIST_ID" بيتكتب فيه العدد
  بالعربي والإنجليزي أوتوماتيك، والعنصر اللي عليه data-video-playlist-link="PLAYLIST_ID"
  بياخد رابط القائمة على يوتيوب.
*/
(function () {
  var stats = {
    updated: '2026-12-17',
    source: 'https://www.youtube.com/@hazemmosa/playlists',
    playlists: {
      'PLKQQ2bHv89gQ': { ar: 'شئون عاملين', en: 'Personnel Affairs', count: 2 },
      'PLLleq_5YAFnU': { ar: 'إجراءات HR', en: 'HR Procedures', count: 2 },
      'PLdLhyGr1UGuQ': { ar: 'ادوات ال HR', en: 'HR Tools', count: 4 },
      'PLVXs_jcxkrVU': { ar: 'نصائح HR', en: 'HR Tips', count: 5 },
      'PLAn3-xK8b6yg': { ar: 'قانون العمل ببساطة', en: 'Labor Law Made Simple', count: 51 },
      'PLIWC3g77NU1s': { ar: 'التأمينات الاجتماعية ببساطة', en: 'Social Insurance Made Simple', count: 15 },
      'PLMuBA6OLWhDw': { ar: 'شرح نماذج التأمينات', en: 'Social Insurance Forms Explained', count: 75 },
      'PLcEECbiKwLCM': { ar: 'قانون العمل والتأمينات', en: 'Labor Law and Insurance', count: 11 },
      'PLa1qAswKiIOI': { ar: 'ضريبة المرتبات', en: 'Payroll Tax', count: 3 },
      'PLBd8COSotTi8': { ar: 'Excel For HR', en: 'Excel For HR', count: 136 }
    }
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
