/* ==========================================================================
   Containers Interactive Guide — Single Source of Truth Topic Registry
   新增主題時只需：
   1. 複製 topics/_template/index.html 至 topics/<new-slug>/index.html
   2. 於下方 topics 陣列將 status 改為 'live'（或新增物件），首頁目錄與導覽自動連動
   ========================================================================== */
(function (root) {
  'use strict';

  var CATEGORIES = [
    { id: 'all', label: '全部主題' },
    { id: 'fundamentals', label: '核心本質與底層原理' },
    { id: 'workflow', label: '建置與日常實戰' },
    { id: 'architecture', label: '網路、儲存與生態系' },
    { id: 'production', label: '資安與生產實務' }
  ];

  var TOPICS = [
    {
      id: 'container-fundamentals',
      slug: 'container-fundamentals',
      order: 10,
      status: 'live',
      category: 'fundamentals',
      categoryLabel: '核心本質與底層原理',
      difficulty: '核心入門必讀',
      readTime: '約 12 分鐘互動圖解',
      shortTitle: '01 容器核心原理',
      title: '容器化核心原理與全景入門',
      enTitle: 'Container Fundamentals',
      zhTitle: '從行程本質、Linux 三大基石到 OCI 生態系',
      subtitle: '破除「迷你虛擬機」迷思：理解共享 Kernel 行程、Namespaces、cgroups 與 OverlayFS 如何協作',
      summary:
        '從「在我電腦明明能跑」痛點出發，透過 VM vs 容器層級互動堆疊、Linux 三大核心實驗室（Namespaces 視角切換、cgroups OOM 模擬、OverlayFS Copy-on-Write）、Dockerfile → Image → Registry → Container 生命週期動畫與 OCI 堆疊解析，一次建立完整底層心智模型。',
      path: 'topics/container-fundamentals/index.html',
      previewKind: 'kernel-pillars',
      previewCaption: '內含 4 組核心原理與生命週期互動實驗',
      tags: ['Namespaces', 'cgroups', 'OverlayFS', 'Dockerfile', 'OCI', 'containerd'],
      highlights: [
        'VM vs 容器架構堆疊互動比較：點擊任意層級拆解 Kernel、Hypervisor 與 Runtime 職責',
        'Linux 三大基石實驗室：切換 Host / 容器 PID 視角、拉動 cgroups 記憶體上限觸發 OOMKilled、實測 Copy-Up 與 Volume',
        '5 階段生命週期播放器：HiDPI Canvas 動畫示範 Dockerfile → Image → Registry → Container 共享層架構',
        'OCI 生態系 4 層分層解析 ＋ 4 大初學常見盲點檢核清單（Ephemeral、macOS / Windows VM、資安與 microVM）'
      ],
      updatedAt: '2026-12-25'
    },
    {
      id: 'linux-kernel-primitives',
      slug: 'linux-kernel-primitives',
      order: 20,
      status: 'planned',
      category: 'fundamentals',
      categoryLabel: '核心本質與底層原理',
      difficulty: '底層原理進階',
      readTime: '規劃中擴充主題',
      shortTitle: '02 手刻陽春容器',
      title: 'Linux 底層手刻容器：unshare、cgroups v2 與 OverlayFS',
      enTitle: 'Containers from Scratch',
      zhTitle: '不用 Docker 指令，只用 Linux 系統指令拼出隔離容器',
      subtitle: '親手用 unshare、chroot / pivot_root、cgroupfs 與 mount -t overlay 建立隔離環境',
      summary:
        '未來擴充預告：一步步拆解沒有 Docker Daemon 時，Linux 如何只靠標準系統呼叫就變出一個容器。',
      path: 'topics/linux-kernel-primitives/index.html',
      previewKind: 'roadmap',
      tags: ['unshare', 'pivot_root', 'cgroups v2', 'chroot'],
      highlights: [],
      updatedAt: '2026-12-09'
    },
    {
      id: 'dockerfile-and-builds',
      slug: 'dockerfile-and-builds',
      order: 30,
      status: 'planned',
      category: 'workflow',
      categoryLabel: '建置與日常實戰',
      difficulty: '日常開發必備',
      readTime: '規劃中擴充主題',
      shortTitle: '03 Dockerfile 實戰',
      title: 'Dockerfile 實戰：Layer Cache、Multi-stage Build 與映像檔瘦身',
      enTitle: 'Dockerfile & BuildKit',
      zhTitle: '指令順序快取命中率、多階段建置與 BuildKit 快取掛載',
      subtitle: '為什麼只改一行程式碼卻重跑 npm install？如何把 1.2 GB 映像檔縮減到 30 MB',
      summary:
        '未來擴充預告：互動比較指令排序對 Layer Cache 的影響，並視覺化 Multi-stage Build 如何只帶走編譯產物。',
      path: 'topics/dockerfile-and-builds/index.html',
      previewKind: 'roadmap',
      tags: ['Dockerfile', 'Multi-stage', 'Layer Cache', 'BuildKit'],
      highlights: [],
      updatedAt: '2026-12-09'
    },
    {
      id: 'networking-and-storage',
      slug: 'networking-and-storage',
      order: 40,
      status: 'planned',
      category: 'architecture',
      categoryLabel: '網路、儲存與生態系',
      difficulty: '核心實務',
      readTime: '規劃中擴充主題',
      shortTitle: '04 網路與 Volume',
      title: '容器網路與資料持久化：Bridge / Host / Volume / Bind Mount',
      enTitle: 'Networking & Storage',
      zhTitle: 'veth pair、虛擬橋接器 NAT 與 Volume 生命週期分離',
      subtitle: '看懂容器在自訂 Bridge 網路中如何以名稱互通，以及資料庫為什麼不能只寫在容器可寫層',
      summary:
        '未來擴充預告：動畫拆解 Bridge 網路封包流向、Port Mapping 與 Volume / Bind Mount / tmpfs 三種掛載模式。',
      path: 'topics/networking-and-storage/index.html',
      previewKind: 'roadmap',
      tags: ['Bridge Network', 'veth', 'Port Mapping', 'Volumes'],
      highlights: [],
      updatedAt: '2026-12-09'
    },
    {
      id: 'docker-compose-dev',
      slug: 'docker-compose-dev',
      order: 50,
      status: 'planned',
      category: 'workflow',
      categoryLabel: '建置與日常實戰',
      difficulty: '工程團隊實務',
      readTime: '規劃中擴充主題',
      shortTitle: '05 Compose 多服務',
      title: '多容器本機開發：Docker Compose 編排與健康檢查',
      enTitle: 'Docker Compose',
      zhTitle: '服務相依順序、depends_on + healthcheck 與 Compose Watch（Hot Reload）',
      subtitle: '用一份 compose.yaml 一鍵啟動 Web API、PostgreSQL 與 Redis 的完整開發拓撲',
      summary:
        '未來擴充預告：模擬容器啟動時序與 healthcheck 門檻，避免 API 在 DB 就緒前 crash loop。',
      path: 'topics/docker-compose-dev/index.html',
      previewKind: 'roadmap',
      tags: ['Compose', 'healthcheck', 'Profiles', 'Dev Workflow'],
      highlights: [],
      updatedAt: '2026-12-09'
    },
    {
      id: 'container-security',
      slug: 'container-security',
      order: 60,
      status: 'planned',
      category: 'production',
      categoryLabel: '資安與生產實務',
      difficulty: '生產環境強化',
      readTime: '規劃中擴充主題',
      shortTitle: '06 容器資安強化',
      title: '容器資安與生產強化：Rootless、Distroless 與權限縮減',
      enTitle: 'Container Security',
      zhTitle: '最小權限原則、Capabilities 裁切、Seccomp 與漏洞掃描',
      subtitle: '預設 root 執行容器有什麼風險？用 non-root、read-only rootfs 與 Distroless 築起防線',
      summary:
        '未來擴充預告：透過資安檢查互動清單與權限模擬，演練如何防止容器逃逸與供應鏈污染。',
      path: 'topics/container-security/index.html',
      previewKind: 'roadmap',
      tags: ['Rootless', 'Distroless', 'Seccomp', 'SBOM'],
      highlights: [],
      updatedAt: '2026-12-09'
    },
    {
      id: 'containers-to-k8s',
      slug: 'containers-to-k8s',
      order: 70,
      status: 'planned',
      category: 'architecture',
      categoryLabel: '網路、儲存與生態系',
      difficulty: '編排銜接橋樑',
      readTime: '規劃中擴充主題',
      shortTitle: '07 容器銜接 K8s',
      title: '從單機容器邁向 Kubernetes：OCI、CRI 與 Pod 銜接',
      enTitle: 'Containers to Kubernetes',
      zhTitle: '為什麼 100 台機器不能只靠 docker run？從容器走進 Pod 排程',
      subtitle: '理解 kubelet 如何透過 CRI 驅動 containerd，以及單機容器與 Pod 的設計哲學差異',
      summary:
        '未來擴充預告：無縫銜接同站 Kubernetes Interactive Guide，串起「單機容器 → 分散式編排」最後一哩路。',
      path: 'topics/containers-to-k8s/index.html',
      previewKind: 'roadmap',
      tags: ['OCI', 'CRI', 'kubelet', 'Pod'],
      highlights: [],
      updatedAt: '2026-12-09'
    }
  ];

  var CONTAINER_CATALOG = {
    categories: CATEGORIES,
    topics: TOPICS,
    getLiveTopics: function () {
      return TOPICS.filter(function (t) {
        return t.status === 'live';
      }).sort(function (a, b) {
        return a.order - b.order;
      });
    },
    getPlannedTopics: function () {
      return TOPICS.filter(function (t) {
        return t.status === 'planned';
      }).sort(function (a, b) {
        return a.order - b.order;
      });
    },
    getById: function (id) {
      for (var i = 0; i < TOPICS.length; i++) {
        if (TOPICS[i].id === id || TOPICS[i].slug === id) {
          return TOPICS[i];
        }
      }
      return null;
    }
  };

  root.CONTAINER_CATEGORIES = CATEGORIES;
  root.CONTAINER_TOPICS = TOPICS;
  root.CONTAINER_CATALOG = CONTAINER_CATALOG;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONTAINER_CATALOG;
  }
})(typeof window !== 'undefined' ? window : globalThis);
