/**
 * Knowledge Atlas Child Site Configuration for Containers Interactive Guide.
 * Bridges `window.CONTAINER_CATALOG.getLiveTopics()` (from `data/topics.js`) into `window.KA_SITE`.
 */
(function () {
  var catalog = window.CONTAINER_CATALOG;
  var liveTopics = catalog && typeof catalog.getLiveTopics === 'function' ? catalog.getLiveTopics() : [];
  var pages = [{ id: 'home', title: '知識總覽', shortTitle: '總覽', path: 'index.html' }].concat(
    liveTopics.map(function (t, idx) {
      var ch = idx + 1;
      return {
        id: t.slug,
        title: '第 ' + ch + ' 章：' + t.title,
        shortTitle: ch + '. ' + (t.shortTitle || t.title),
        path: t.path
      };
    })
  );

  window.KA_SITE = {
    id: 'containers-guide',
    title: 'Containers Interactive Guide',
    zhTitle: '容器化原理與實戰互動圖解',
    accent: 'blue',
    repoUrl: 'https://github.com/beexify/containers-guide',
    navMode: 'auto',
    showPager: true,
    pages: pages
  };
})();
