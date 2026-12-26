/* ==========================================================================
   Lesson 01: Container Fundamentals — Interactive Simulators
   1. VM vs Container Layer Inspector
   2. Linux 3 Pillars Lab (Namespaces / cgroups v2 / OverlayFS)
   3. Lifecycle HiDPI Canvas Playback (KA.createPlaybackController + KA.getPalette)
   4. OCI Ecosystem 4-Layer Inspector
   ========================================================================== */
(function () {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ========================================================================
     1. VM vs Container Interactive Layer Stack
     ======================================================================== */
  var STACK_LAYERS = {
    'vm-app': {
      title: 'App + Bins/Libs（VM 內應用程式層）',
      badge: '虛擬機 · 應用層',
      badgeClass: 'ka-tag--accent',
      desc: '應用程式與相依套件打包在一起，跑在各自專屬的 Guest OS 之上。雖然彼此隔離，但下方的整套 Guest OS 必須完整開機並佔用額外記憶體。',
      chips: ['隔離層級：Guest OS 內部', '啟動耗時：依賴下方 Guest OS 開機完成', '適用情境：需要獨立作業系統核心（如 Windows + Linux 混跑）']
    },
    'vm-guest': {
      title: 'Guest OS（獨立作業系統與 Kernel）',
      badge: '主要負擔來源',
      badgeClass: 'ka-tag--warn',
      desc: '每台 VM 都要執行一整套完整的作業系統與獨立 Kernel（動輒數 GB 磁碟與數百 MB～GB 常駐 RAM），開機流程包含 BIOS/UEFI、Kernel 初始化與 systemd 服務啟動。',
      chips: ['磁碟體積：數 GB 起跳', '開機延遲：數十秒～數分鐘', '安全特性：Kernel 獨立，漏洞較不易直接波及宿主機']
    },
    'vm-hypervisor': {
      title: 'Hypervisor（KVM / Xen / Hyper-V）',
      badge: '硬體虛擬化層',
      badgeClass: 'ka-tag--info',
      desc: '透過 CPU 硬體輔助虛擬化指令（Intel VT-x / AMD-V），把實體 CPU、記憶體與網卡切分成多份虛擬硬體裝置交給各台 Guest OS。',
      chips: ['隔離邊界：硬體層級虛擬化', '額外損耗：I/O 模擬與雙層排程負擔', '強項：極強的多租戶安全邊界']
    },
    'vm-hardware': {
      title: '實體硬體（Type-2 架構另含 Host OS）',
      badge: '底層基礎設施',
      badgeClass: 'ka-tag',
      desc: '最底層的實體伺服器硬體資源。在傳統 VM 架構中，這些硬體資源被切分為數份虛擬機，閒置記憶體多以靜態預留為主，較難像容器那樣低負擔地動態共享與收回。',
      chips: ['資源配置：偏靜態預留為主', '密度上限：受限於多份 Guest OS 基礎消耗']
    },
    'ct-app': {
      title: 'App + Bins/Libs（容器打包層）',
      badge: '容器 · 唯讀映像檔 ＋ 可寫層',
      badgeClass: 'ka-tag--ok',
      desc: '只打包應用程式與必要的系統函式庫（通常僅數十 MB），完全不帶作業系統核心。兩個容器共用底層同一份唯讀映像檔層時，磁碟也只需存一份。',
      chips: ['體積範圍：數 MB～數百 MB', '啟動時間：毫秒至數秒', '核心本質：Linux 宿主機上被隔離的普通行程']
    },
    'ct-runtime': {
      title: 'Container Runtime（containerd / runc）',
      badge: '輕量控制與建立層',
      badgeClass: 'ka-tag--accent',
      desc: 'Runtime 本身不模擬硬體，也不執行第二個 Kernel。它只負責拉取映像檔、組裝 OverlayFS 檔案系統，並呼叫 Linux Kernel 為容器行程套上 Namespaces 與 cgroups 限制；容器啟動後常駐負擔極低。',
      chips: ['職責：建立隔離環境後啟動行程', '標準規範：OCI Runtime Spec / CRI', '無 Guest OS：零額外作業系統開機時間']
    },
    'ct-kernel': {
      title: 'Shared Host Linux Kernel（所有容器共享核心）',
      badge: '共享核心關鍵差異',
      badgeClass: 'ka-tag--ok',
      desc: '所有容器都直接向同一顆宿主機 Linux Kernel 發起系統呼叫（Syscall）。這帶來接近原生行程的 I/O 與 CPU 效能，但也意味著所有容器必須與宿主機共享核心安全邊界（因此生產環境會搭配 non-root、Seccomp 或 microVM 加強防護）。',
      chips: ['Syscall：直達宿主機核心', '資源效率：單機可高密度執行數百個容器', '安全提醒：需注意 Kernel 共享面的最小權限控管']
    },
    'ct-hardware': {
      title: '實體硬體（CPU / RAM / Disk / NIC）',
      badge: '共享資源池',
      badgeClass: 'ka-tag',
      desc: '省去多份 Guest OS 佔用後，硬體絕大部分記憶體與運算週期都能真正花在應用程式業務本身，資源彈性由 Linux cgroups 即時調配。',
      chips: ['資源利用率：大幅高於傳統 VM', '密度優勢：同規格主機可承載更多微服務']
    }
  };

  function initStackInspector() {
    var compareEl = document.getElementById('cg-stack-compare');
    var viewGroup = document.getElementById('cg-stack-view-group');
    var inspectorTitle = document.getElementById('cg-ins-title');
    var inspectorBadge = document.getElementById('cg-ins-badge');
    var inspectorDesc = document.getElementById('cg-ins-desc');
    var inspectorChips = document.getElementById('cg-ins-chips');
    if (!compareEl || !inspectorTitle) return;

    var layerBtns = compareEl.querySelectorAll('[data-layer]');

    function selectLayer(key) {
      var info = STACK_LAYERS[key];
      if (!info) return;
      for (var i = 0; i < layerBtns.length; i++) {
        var btn = layerBtns[i];
        var match = btn.getAttribute('data-layer') === key;
        btn.classList.toggle('is-active', match);
        btn.setAttribute('aria-pressed', match ? 'true' : 'false');
      }
      inspectorTitle.textContent = info.title;
      inspectorBadge.className = 'ka-tag ' + info.badgeClass;
      inspectorBadge.textContent = info.badge;
      inspectorDesc.textContent = info.desc;
      inspectorChips.innerHTML = info.chips
        .map(function (c) {
          return '<span class="cg-tag-chip">' + esc(c) + '</span>';
        })
        .join('');
    }

    for (var i = 0; i < layerBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          selectLayer(btn.getAttribute('data-layer'));
        });
      })(layerBtns[i]);
    }

    if (viewGroup) {
      var viewBtns = viewGroup.querySelectorAll('[data-stack-view]');
      for (var j = 0; j < viewBtns.length; j++) {
        (function (btn) {
          btn.addEventListener('click', function () {
            var mode = btn.getAttribute('data-stack-view');
            compareEl.setAttribute('data-view', mode);
            for (var k = 0; k < viewBtns.length; k++) {
              var active = viewBtns[k] === btn;
              viewBtns[k].classList.toggle('is-active', active);
              viewBtns[k].setAttribute('aria-pressed', active ? 'true' : 'false');
            }
            if (mode === 'vm') selectLayer('vm-guest');
            if (mode === 'container') selectLayer('ct-kernel');
          });
        })(viewBtns[j]);
      }
    }

    selectLayer('ct-kernel');
  }

  /* ========================================================================
     2A. Linux Pillar 1: Namespaces Perspective Switcher
     ======================================================================== */
  var NS_VIEWS = {
    host: {
      summary: '在宿主機（Host）眼中，容器沒有神秘外殼：它們就是普通的 Linux 行程（PID 4821 與 PID 4890），只是各自被綁定了不同的 Namespace ID。',
      pids: [
        { pid: 'PID 1', proc: '/sbin/init (systemd)', ns: 'host ns' },
        { pid: 'PID 4821', proc: 'node /app/server.js (Container A)', ns: 'pid:[4026532401]' },
        { pid: 'PID 4890', proc: 'redis-server *:6379 (Container B)', ns: 'pid:[4026532512]' }
      ],
      net: [
        { label: '網卡裝置', val: 'eth0 (192.168.1.10) + docker0 (172.17.0.1)' },
        { label: '對外對應', val: 'Host :8080 → 172.17.0.2:3000（經 vethA）' },
        { label: '視角範圍', val: '可監聽與管理所有虛擬橋接器與容器流量' }
      ],
      mnt: [
        { label: '根目錄（/）', val: '/（宿主機真實 Ubuntu / Debian 檔案系統）' },
        { label: '容器層位置', val: '/var/lib/containerd/io.containerd.snapshotter.v1.overlayfs/...' },
        { label: '視角範圍', val: '看得到整台主機磁碟與所有容器掛載點' }
      ],
      uts: [
        { label: 'Hostname (UTS)', val: 'prod-node-01' },
        { label: '執行身分 / User NS', val: 'uid=0(root) 真實宿主機特權' },
        { label: 'IPC 共享記憶體', val: 'Host 全域 IPC 空間' }
      ]
    },
    containerA: {
      summary: '進入 Container A（web-api）視角後，它看不到宿主機上的 systemd，也看不到旁邊的 Redis：它以為自己是整台主機唯一的 PID 1！',
      pids: [
        { pid: 'PID 1', proc: 'node /app/server.js（就是 Host 上的 4821）', ns: 'pid:[4026532401]' },
        { pid: '隱藏', proc: 'Host systemd 與其他服務', ns: '不可見', muted: true },
        { pid: '隱藏', proc: 'Container B (redis-server)', ns: '不可見', muted: true }
      ],
      net: [
        { label: '獨立網卡', val: 'eth0 (172.17.0.2/16) + lo (127.0.0.1)' },
        { label: '監聽 Port', val: '0.0.0.0:3000（與其他容器不衝突）' },
        { label: '視角範圍', val: '看不到 Container B 的 localhost' }
      ],
      mnt: [
        { label: '根目錄（/）', val: 'OverlayFS merged（精簡基底 ＋ Node 22 與 /app）' },
        { label: '掛載 Volume', val: '/data/uploads（可選 Volume 掛載）' },
        { label: '視角範圍', val: '無法讀取宿主機 /etc 或 /home 檔案' }
      ],
      uts: [
        { label: 'Hostname (UTS)', val: 'web-api-7f9a（獨立主機名稱）' },
        { label: '執行身分 / User NS', val: 'uid=1000(node) 非特權執行（可搭配 User NS 對應）' },
        { label: 'IPC 隔離', val: '無法窺探其他容器的共享記憶體' }
      ]
    },
    containerB: {
      summary: 'Container B（redis）同時在同台主機執行，卻擁有另一套獨立的 PID 1、獨立 127.0.0.1 loopback 介面與專屬根目錄，在各自獨立的網路與檔案系統空間內不會發生 Port 或檔案衝突。',
      pids: [
        { pid: 'PID 1', proc: 'redis-server *:6379（Host 上的 4890）', ns: 'pid:[4026532512]' },
        { pid: '隱藏', proc: 'Container A (node server.js)', ns: '不可見', muted: true },
        { pid: '隱藏', proc: 'Host OS 其他背景行程', ns: '不可見', muted: true }
      ],
      net: [
        { label: '獨立網卡', val: 'eth0 (172.17.0.3/16) + lo (127.0.0.1)' },
        { label: '監聽 Port', val: '0.0.0.0:6379（獨立網路堆疊）' },
        { label: '連通方式', val: '其他容器需透過同個橋接網段（172.17.0.0/16）的 IP 172.17.0.3 連入' }
      ],
      mnt: [
        { label: '根目錄（/）', val: 'OverlayFS merged（精簡基底 ＋ Redis 7 執行環境）' },
        { label: '持久化掛載', val: '/data（掛載自 Volume redis-data）' },
        { label: '視角範圍', val: '無法存取 web-api 的程式碼目錄' }
      ],
      uts: [
        { label: 'Hostname (UTS)', val: 'redis-cache-01' },
        { label: '執行身分 / User NS', val: 'uid=999(redis) 非特權執行（可搭配 User NS 對應）' },
        { label: 'IPC 隔離', val: '獨立 Semaphore（號誌）與訊息佇列空間' }
      ]
    }
  };

  function initNamespacesLab() {
    var group = document.getElementById('cg-ns-view-group');
    var summaryEl = document.getElementById('cg-ns-summary');
    var pidEl = document.getElementById('cg-ns-pid');
    var netEl = document.getElementById('cg-ns-net');
    var mntEl = document.getElementById('cg-ns-mnt');
    var utsEl = document.getElementById('cg-ns-uts');
    if (!group || !summaryEl) return;

    var btns = group.querySelectorAll('[data-ns-view]');

    function renderNs(viewKey) {
      var data = NS_VIEWS[viewKey];
      if (!data) return;
      for (var i = 0; i < btns.length; i++) {
        var active = btns[i].getAttribute('data-ns-view') === viewKey;
        btns[i].classList.toggle('is-active', active);
        btns[i].setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      summaryEl.textContent = data.summary;

      pidEl.innerHTML = data.pids
        .map(function (row) {
          var cls = 'cg-ns-item' + (row.muted ? ' cg-ns-item--muted' : '');
          return (
            '<li class="' + cls + '">' +
              '<span><strong>' + esc(row.pid) + '</strong> · ' + esc(row.proc) + '</span>' +
              '<span>' + esc(row.ns) + '</span>' +
            '</li>'
          );
        })
        .join('');

      function renderPairs(list) {
        return list
          .map(function (row) {
            return (
              '<li class="cg-ns-item">' +
                '<span>' + esc(row.label) + '</span>' +
                '<span>' + esc(row.val) + '</span>' +
              '</li>'
            );
          })
          .join('');
      }

      netEl.innerHTML = renderPairs(data.net);
      mntEl.innerHTML = renderPairs(data.mnt);
      utsEl.innerHTML = renderPairs(data.uts);
    }

    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          renderNs(btn.getAttribute('data-ns-view'));
        });
      })(btns[i]);
    }

    renderNs('host');
  }

  /* ========================================================================
     2B. Linux Pillar 2: cgroups v2 Resource Limit & OOM Simulator
     ======================================================================== */
  function initCgroupsLab() {
    var limitRange = document.getElementById('cg-cgroup-limit');
    var usageRange = document.getElementById('cg-cgroup-usage');
    var limitVal = document.getElementById('cg-cgroup-limit-val');
    var usageVal = document.getElementById('cg-cgroup-usage-val');
    var leakBtn = document.getElementById('cg-cgroup-leak');
    var resetBtn = document.getElementById('cg-cgroup-reset');
    var meterBar = document.getElementById('cg-cgroup-bar');
    var meterText = document.getElementById('cg-cgroup-meter-text');
    var statusBadge = document.getElementById('cg-cgroup-status');
    var logEl = document.getElementById('cg-cgroup-log');
    if (!limitRange || !usageRange || !meterBar) return;

    var logs = ['[init] cgroups v2 已掛載：Container A memory.max = 512 MB'];

    function appendLog(msg) {
      logs.push(msg);
      if (logs.length > 6) logs = logs.slice(logs.length - 6);
      logEl.innerHTML = logs.map(esc).join('<br />');
      logEl.scrollTop = logEl.scrollHeight;
    }

    function updateMeter(triggerSource) {
      var limit = parseInt(limitRange.value, 10) || 512;
      var usage = parseInt(usageRange.value, 10) || 256;
      limitVal.textContent = limit + ' MB';
      usageVal.textContent = usage + ' MB';

      var ratio = usage / limit;
      var pct = Math.min(100, Math.round(ratio * 100));
      meterBar.style.width = pct + '%';
      meterText.textContent = usage + ' / ' + limit + ' MB (' + Math.round(ratio * 100) + '%)';

      meterBar.className = 'cg-meter-fill';
      if (usage > limit) {
        meterBar.classList.add('cg-meter-fill--danger');
        statusBadge.className = 'ka-tag ka-tag--danger';
        statusBadge.textContent = 'OOMKilled · Exit 137';
        if (triggerSource) {
          appendLog(
            '[kernel] Memory cgroup out of memory: Killed process 4821 (node) · usage=' +
              usage +
              ' MB > memory.max=' +
              limit +
              ' MB（Container B 與 Host OS 毫髮無傷）'
          );
        }
      } else if (ratio >= 0.8) {
        meterBar.classList.add('cg-meter-fill--warn');
        statusBadge.className = 'ka-tag ka-tag--warn';
        statusBadge.textContent = '接近上限（觸發記憶體壓力）';
        if (triggerSource === 'leak') {
          appendLog('[warn] Container A 記憶體飆升至 ' + usage + ' MB，逼近 memory.max=' + limit + ' MB');
        }
      } else {
        meterBar.classList.add('cg-meter-fill--ok');
        statusBadge.className = 'ka-tag ka-tag--ok';
        statusBadge.textContent = '健康運作（配額內）';
      }
    }

    limitRange.addEventListener('input', function () {
      updateMeter('slider');
    });
    usageRange.addEventListener('input', function () {
      updateMeter('slider');
    });

    if (leakBtn) {
      leakBtn.addEventListener('click', function () {
        var cur = parseInt(usageRange.value, 10) || 256;
        var next = Math.min(1280, cur + 128);
        usageRange.value = String(next);
        updateMeter('leak');
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        limitRange.value = '512';
        usageRange.value = '256';
        logs = ['[reset] 容器重啟並恢復 cgroups 配額：memory.max = 512 MB, memory.current = 256 MB'];
        logEl.innerHTML = logs.map(esc).join('<br />');
        updateMeter(null);
      });
    }

    if (logEl) {
      logEl.innerHTML = logs.map(esc).join('<br />');
    }

    updateMeter(null);
  }

  /* ========================================================================
     2C. Linux Pillar 3: OverlayFS Copy-on-Write & Volume Lab
     ======================================================================== */
  function initOverlayLab() {
    var upperFilesEl = document.getElementById('cg-ovs-upper-files');
    var mergedFilesEl = document.getElementById('cg-ovs-merged-files');
    var volumeFilesEl = document.getElementById('cg-ovs-volume-files');
    var upperLayerEl = document.getElementById('cg-ovs-layer-upper');
    var volumeLayerEl = document.getElementById('cg-ovs-layer-volume');
    var logEl = document.getElementById('cg-ovs-log');
    if (!upperFilesEl || !mergedFilesEl || !logEl) return;

    var state = {
      copiedConf: false,
      hasCache: false,
      volumeMounted: false,
      volumeRecords: 0,
      containerGen: 1,
      logs: ['[mount] OverlayFS 已掛載：3 層唯讀 lowerdir ＋ 空白可寫 upperdir（Container #' + 1 + '）']
    };

    function flashLayer(el) {
      if (!el) return;
      el.classList.remove('is-flash');
      void el.offsetWidth;
      el.classList.add('is-flash');
      setTimeout(function () {
        el.classList.remove('is-flash');
      }, 650);
    }

    function pushLog(msg) {
      state.logs.push(msg);
      if (state.logs.length > 6) state.logs = state.logs.slice(state.logs.length - 6);
    }

    function render() {
      var upperChips = [];
      if (state.copiedConf) {
        upperChips.push('<span class="cg-file-chip cg-file-chip--copied">/etc/app.conf (Copy-Up v2)</span>');
      }
      if (state.hasCache) {
        upperChips.push('<span class="cg-file-chip cg-file-chip--new">/tmp/cache.log（新增）</span>');
      }
      if (upperChips.length === 0) {
        upperChips.push('<span class="cg-file-chip">（空白可寫層 · 尚未修改任何檔案）</span>');
      }
      upperFilesEl.innerHTML = upperChips.join('');

      var mergedChips = [
        '<span class="cg-file-chip">/bin/sh（來自 Layer 1）</span>',
        '<span class="cg-file-chip">/usr/local/bin/node（來自 Layer 2）</span>',
        '<span class="cg-file-chip">/app/server.js（來自 Layer 3）</span>',
        state.copiedConf
          ? '<span class="cg-file-chip cg-file-chip--copied">/etc/app.conf（upperdir 覆蓋生效）</span>'
          : '<span class="cg-file-chip">/etc/app.conf（唯讀預設值）</span>'
      ];
      if (state.hasCache) {
        mergedChips.push('<span class="cg-file-chip cg-file-chip--new">/tmp/cache.log</span>');
      }
      if (state.volumeMounted) {
        mergedChips.push('<span class="cg-file-chip cg-file-chip--persist">/data/db（' + state.volumeRecords + ' 筆資料）</span>');
      }
      mergedFilesEl.innerHTML = mergedChips.join('');

      if (volumeFilesEl) {
        volumeFilesEl.innerHTML = state.volumeMounted
          ? '<span class="cg-file-chip cg-file-chip--persist">app-data:/data/db（已保存 ' + state.volumeRecords + ' 筆，獨立於容器壽命）</span>'
          : '<span class="cg-file-chip">尚未寫入外部 Volume</span>';
      }

      logEl.innerHTML = state.logs.map(esc).join('<br />');
      logEl.scrollTop = logEl.scrollHeight;
    }

    var btns = document.querySelectorAll('[data-ovs-action]');
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var act = btn.getAttribute('data-ovs-action');
          if (act === 'read') {
            pushLog('[read] 讀取 /app/server.js → 零複製直接讀取 lowerdir（Layer 3），不佔用額外空間');
          } else if (act === 'copyup') {
            state.copiedConf = true;
            flashLayer(upperLayerEl);
            pushLog('[copy-up] 修改 /etc/app.conf → 觸發 Copy-on-Write！複製至 upperdir 修改，底層 Image 完全不變');
          } else if (act === 'write') {
            state.hasCache = true;
            flashLayer(upperLayerEl);
            pushLog('[write] 新增 /tmp/cache.log → 直接寫入可寫層 upperdir（僅此容器可見）');
          } else if (act === 'recreate') {
            state.copiedConf = false;
            state.hasCache = false;
            state.containerGen += 1;
            flashLayer(upperLayerEl);
            if (state.volumeMounted) {
              pushLog('[rm + run] 舊容器銷毀！upperdir 全部清空；新 Container #' + state.containerGen + ' 掛回 Volume，' + state.volumeRecords + ' 筆 /data/db 完整保留');
            } else {
              pushLog('[rm + run] 舊容器銷毀！upperdir 可寫層的修改與暫存檔全部清空；新 Container #' + state.containerGen + ' 乾淨重啟');
            }
          } else if (act === 'volume') {
            state.volumeMounted = true;
            state.volumeRecords += 1;
            flashLayer(volumeLayerEl);
            pushLog('[volume] 掛載 Volume 並寫入 /data/db（第 ' + state.volumeRecords + ' 筆） → 繞過 OverlayFS，刪除容器後依然存在');
          }
          render();
        });
      })(btns[i]);
    }

    render();
  }

  /* ========================================================================
     3. Container Lifecycle HiDPI Canvas Playback Controller
     ======================================================================== */
  var LIFECYCLE_STEPS = [
    {
      title: 'Step 1 · 撰寫 Dockerfile（純文字藍圖）',
      badge: '1 / 5 · 定義食譜',
      narrativeTone: '',
      desc: '工程師以純文字撰寫 Dockerfile，宣告基底映像檔（FROM）、套件安裝（RUN）、程式碼複製（COPY）與啟動指令（CMD）。此時尚未產生任何映像檔或執行中行程。',
      impact: '關鍵心法：把最常變動的程式碼 COPY 放在靠後面的步驟，後續建置才能充分命中前段指令的 Layer Cache。',
      log: '$ vim Dockerfile   # FROM node:22-alpine -> WORKDIR /app -> COPY package*.json -> RUN npm ci --omit=dev -> COPY . .'
    },
    {
      title: 'Step 2 · docker build 打包唯讀 Image（分層快取）',
      badge: '2 / 5 · 不可變產物',
      narrativeTone: '',
      desc: 'BuildKit 依序執行 Dockerfile 各指令，並為變更檔案系統的指令（如 FROM、COPY、RUN）產出對應的唯讀檔案層（Layer）。若基底層與相依套件層沒有更動，直接命中 Layer Cache，數秒內組裝出不可變的 Image。',
      impact: '重要特性：Image 建置完成後所有檔案層皆為唯讀（Read-Only），確保測試與正式環境拿到完全一致的位元組。',
      log: '$ docker build -t ghcr.io/beexify/web-api:v1.0 .   # [CACHED 2/3] -> exporting layers sha256:9f4c... done'
    },
    {
      title: 'Step 3 · docker push 上傳至 Registry（映像檔倉庫）',
      badge: '3 / 5 · 發布與共享',
      narrativeTone: '',
      desc: '將建置好的 Image 推送至 Registry（如 Docker Hub、GHCR、AWS ECR）。Registry 會比對內容雜湊（Digest），遠端已存在的基底層會自動跳過上傳，只傳輸有變更的頂層。',
      impact: '工程效益：一次建置（Build Once），任何有權限的伺服器、CI/CD 或 Kubernetes 節點都能拉取同一份 Digest 對應的映像檔。',
      log: '$ docker push ghcr.io/beexify/web-api:v1.0   # Layer already exists (base) -> pushed app layer sha256:9f4c'
    },
    {
      title: 'Step 4 · docker pull & run 啟動 Container（疊加可寫層）',
      badge: '4 / 5 · 執行中容器',
      narrativeTone: 'ok',
      desc: '目標主機拉取 Image 後，Container Runtime 在唯讀層最上方掛上一層空白的輕量可寫層（Container R/W Layer），並建立 Namespaces 與 cgroups 限制後啟動行程。',
      impact: '類別與執行個體比喻：Image 就像不可變的 Class（設計圖），Container 則是實際執行在記憶體裡的 Instance。',
      log: '$ docker run -d --name api-1 -p 8080:3000 -m 512m ghcr.io/beexify/web-api:v1.0   # Up (PID 1 isolated)'
    },
    {
      title: 'Step 5 · 同主機啟動多個容器執行個體，共享同一份唯讀 Image 層',
      badge: '5 / 5 · 零重複空間',
      narrativeTone: 'ok',
      desc: '當需要水平擴展（例如啟動 api-1、api-2、api-3 三個執行個體）時，OverlayFS 讓三個容器共同讀取同一份唯讀 Image 層，主機磁碟與 Page Cache 不重複佔用三倍空間！',
      impact: '擴展銜接：當執行個體跨越多台伺服器需要自動擴縮與負載平衡時，就交由 Kubernetes（Pod + Deployment）排程管理。',
      log: '$ docker run -d --name api-2 ... && docker run -d --name api-3 ...   # 3 containers sharing 1 read-only base'
    }
  ];

  function drawRoundedRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, label, palette, vertical) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    var angle = Math.atan2(y2 - y1, x2 - x1);
    var headLen = 7;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    if (label) {
      ctx.font = '600 10px "JetBrains Mono", monospace';
      var textW = Math.ceil(ctx.measureText(label).width);
      var pillW = textW + 12;
      var pillH = 18;
      var mx = (x1 + x2) / 2;
      var my = (y1 + y2) / 2;
      var px = vertical ? mx + 12 : mx - pillW / 2;
      var py = vertical ? my - pillH / 2 : my - pillH - 6;

      drawRoundedRect(ctx, px, py, pillW, pillH, 4);
      ctx.fillStyle = palette.surface;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = color;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = palette.ink;
      ctx.fillText(label, px + pillW / 2, py + pillH / 2 + 0.5);
    }
    ctx.restore();
  }

  function initLifecyclePlayer() {
    var playbackEl = document.getElementById('cg-lifecycle-playback');
    var canvas = document.getElementById('cg-lifecycle-canvas');
    var narBox = document.getElementById('cg-nar-box');
    var narStep = document.getElementById('cg-nar-step');
    var narTitle = document.getElementById('cg-nar-title');
    var narBadge = document.getElementById('cg-nar-badge');
    var narDesc = document.getElementById('cg-nar-desc');
    var narImpact = document.getElementById('cg-nar-impact');
    var logEl = document.getElementById('cg-lifecycle-log');
    if (!playbackEl || !canvas || !window.KA) return;

    var currentStep = 0;

    function drawStage(stepIdx) {
      var parentW = (canvas.parentElement && canvas.parentElement.clientWidth) || canvas.clientWidth || 640;
      var isMobile = parentW < 640;
      var logicalH = isMobile ? 368 : 250;
      var setup = window.KA.setupHiDPICanvas(canvas, logicalH);
      if (!setup || !setup.ctx) return;
      var ctx = setup.ctx;
      var w = setup.width;
      var h = setup.height;
      var p = window.KA.getPalette();

      ctx.clearRect(0, 0, w, h);

      // Subtle grid background
      ctx.save();
      ctx.strokeStyle = p.border;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 1;
      for (var gx = 24; gx < w; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      ctx.restore();

      var nodes = [
        {
          id: 'dockerfile',
          title: 'Dockerfile',
          sub: '純文字指令藍圖',
          shortChip: 'FROM · COPY · CMD',
          lines: ['FROM node:22-alpine', 'COPY package*.json → RUN npm ci', 'COPY . . → CMD'],
          activeAt: 0,
          doneFill: p.surface,
          doneStroke: p.borderStrong,
          activeFill: p.accentSoft,
          activeStroke: p.accent
        },
        {
          id: 'image',
          title: 'Image（唯讀）',
          sub: '多層不可變範本',
          shortChip: '3 層 Read-Only',
          lines: ['Layer 3: app v1.0', 'Layer 2: node_modules (deps)', 'Layer 1: node:22-alpine'],
          activeAt: 1,
          doneFill: p.infoSoft,
          doneStroke: p.infoBorder,
          activeFill: p.infoSoft,
          activeStroke: p.info
        },
        {
          id: 'registry',
          title: 'Registry',
          sub: 'Docker Hub / GHCR',
          shortChip: 'Digest 共用倉庫',
          lines: ['repo/web-api:v1.0', 'sha256:9f4c... 不重複儲存'],
          activeAt: 2,
          doneFill: p.warnSoft,
          doneStroke: p.warnBorder,
          activeFill: p.warnSoft,
          activeStroke: p.warn
        },
        {
          id: 'container',
          title: stepIdx >= 4 ? 'Containers × 3' : 'Container',
          sub: stepIdx >= 4 ? '多容器共享唯讀層' : '可寫層 ＋ 隔離行程',
          shortChip: stepIdx >= 4 ? '3× 共享層' : 'Upper R/W',
          lines:
            stepIdx >= 4
              ? ['api-1 / api-2 / api-3', '共享底層唯讀 Image 層', '各自獨立 NS + cgroups']
              : ['Upper: 可寫 R/W 層', 'Lower: 唯讀 Image 層', 'NS + cgroups 隔離執行'],
          activeAt: 3,
          doneFill: p.okSoft,
          doneStroke: p.okBorder,
          activeFill: p.okSoft,
          activeStroke: p.ok
        }
      ];

      if (isMobile) {
        // Mobile Vertical 4-Stage Pipeline
        var mPad = 12;
        var mRowH = 58;
        var mGapY = 26;
        var mTopY = 14;
        var mBoxW = w - mPad * 2;

        var mArrows = [
          { from: 0, to: 1, showAt: 1, label: 'docker build', color: p.accent },
          { from: 1, to: 2, showAt: 2, label: 'docker push', color: p.warn },
          { from: 2, to: 3, showAt: 3, label: 'pull & run', color: p.ok }
        ];

        for (var ma = 0; ma < mArrows.length; ma++) {
          var mar = mArrows[ma];
          var ay1 = mTopY + mar.from * (mRowH + mGapY) + mRowH;
          var ay2 = mTopY + mar.to * (mRowH + mGapY);
          var ax = mPad + 28;
          var mVisible = stepIdx >= mar.showAt;
          ctx.save();
          ctx.globalAlpha = mVisible ? 1 : 0.25;
          drawArrow(ctx, ax, ay1 + 2, ax, ay2 - 2, mVisible ? mar.color : p.muted, mar.label, p, true);
          ctx.restore();
        }

        for (var mi = 0; mi < nodes.length; mi++) {
          var mn = nodes[mi];
          var my = mTopY + mi * (mRowH + mGapY);
          var mReached = stepIdx >= mn.activeAt;
          var mCurrent = stepIdx === mn.activeAt || (mi === 3 && stepIdx === 4);

          ctx.save();
          ctx.globalAlpha = mReached ? 1 : 0.36;

          drawRoundedRect(ctx, mPad, my, mBoxW, mRowH, 8);
          ctx.fillStyle = mCurrent ? mn.activeFill : mReached ? mn.doneFill : p.recessed;
          ctx.fill();
          ctx.lineWidth = mCurrent ? 2 : 1.2;
          ctx.strokeStyle = mCurrent ? mn.activeStroke : mReached ? mn.doneStroke : p.border;
          ctx.stroke();

          // Right badge pill calculated first so left text respects maxWidth
          ctx.font = '600 9.5px "JetBrains Mono", "Noto Sans TC", sans-serif';
          var chipTextW = Math.ceil(ctx.measureText(mn.shortChip).width);
          var chipW = Math.min(mBoxW * 0.42, chipTextW + 14);
          var chipX = mPad + mBoxW - chipW - 10;
          var chipY = my + (mRowH - 24) / 2;
          var textMaxW = Math.max(60, chipX - (mPad + 12) - 8);

          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = p.ink;
          ctx.font = '700 12px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
          ctx.fillText((mi + 1) + '. ' + mn.title, mPad + 12, my + 24, textMaxW);

          ctx.fillStyle = mCurrent ? mn.activeStroke : p.ink2;
          ctx.font = '500 10.5px "Noto Sans TC", sans-serif';
          ctx.fillText(mn.sub, mPad + 12, my + 43, textMaxW);

          drawRoundedRect(ctx, chipX, chipY, chipW, 24, 5);
          ctx.fillStyle = p.surface;
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = mCurrent ? mn.activeStroke : p.border;
          ctx.stroke();

          ctx.fillStyle = p.ink;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '600 9.5px "JetBrains Mono", "Noto Sans TC", sans-serif';
          ctx.fillText(mn.shortChip, chipX + chipW / 2, chipY + 12.5, chipW - 8);

          ctx.restore();
        }

        ctx.fillStyle = p.muted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.font = '600 10px "JetBrains Mono", "Noto Sans TC", sans-serif';
        ctx.fillText(
          stepIdx >= 4
            ? 'OverlayFS：3 個容器共享 1 份唯讀 Image'
            : 'STAGE ' + (stepIdx + 1) + ' / ' + LIFECYCLE_STEPS.length,
          mPad,
          h - 10
        );
        return;
      }

      // Desktop Horizontal 4-Stage Pipeline with wide arrow gaps
      var pad = 18;
      var gap = Math.max(66, Math.round(w * 0.075));
      var boxW = Math.floor((w - pad * 2 - gap * 3) / 4);
      var boxH = 166;
      var topY = 40;

      var arrows = [
        { from: 0, to: 1, showAt: 1, label: 'build', color: p.accent },
        { from: 1, to: 2, showAt: 2, label: 'push', color: p.warn },
        { from: 2, to: 3, showAt: 3, label: 'pull/run', color: p.ok }
      ];

      for (var a = 0; a < arrows.length; a++) {
        var ar = arrows[a];
        var x1 = pad + ar.from * (boxW + gap) + boxW;
        var x2 = pad + ar.to * (boxW + gap);
        var ym = topY + boxH / 2;
        var visible = stepIdx >= ar.showAt;
        ctx.save();
        ctx.globalAlpha = visible ? 1 : 0.24;
        drawArrow(ctx, x1 + 4, ym, x2 - 4, ym, visible ? ar.color : p.muted, ar.label, p, false);
        ctx.restore();
      }

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var x = pad + i * (boxW + gap);
        var isReached = stepIdx >= n.activeAt;
        var isCurrent = stepIdx === n.activeAt || (i === 3 && stepIdx === 4);

        ctx.save();
        ctx.globalAlpha = isReached ? 1 : 0.35;

        drawRoundedRect(ctx, x, topY, boxW, boxH, 8);
        ctx.fillStyle = isCurrent ? n.activeFill : isReached ? n.doneFill : p.recessed;
        ctx.fill();
        ctx.lineWidth = isCurrent ? 2.2 : 1.2;
        ctx.strokeStyle = isCurrent ? n.activeStroke : isReached ? n.doneStroke : p.border;
        ctx.stroke();

        // Title
        ctx.fillStyle = p.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.font = '700 13px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
        ctx.fillText(n.title, x + boxW / 2, topY + 23, boxW - 14);

        // Sub
        ctx.fillStyle = isCurrent ? n.activeStroke : p.muted;
        ctx.font = '600 10.5px "Noto Sans TC", sans-serif';
        ctx.fillText(n.sub, x + boxW / 2, topY + 40, boxW - 14);

        // Inner lines as mini stacked chips
        var chipY = topY + 54;
        var chipH = 24;
        for (var l = 0; l < n.lines.length; l++) {
          drawRoundedRect(ctx, x + 8, chipY + l * (chipH + 5), boxW - 16, chipH, 4);
          ctx.fillStyle = p.surface;
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = isCurrent ? n.activeStroke : p.border;
          ctx.stroke();

          ctx.fillStyle = p.ink2;
          ctx.font = '500 10px "JetBrains Mono", "Noto Sans TC", sans-serif';
          ctx.fillText(n.lines[l], x + boxW / 2, chipY + l * (chipH + 5) + 15.5, boxW - 24);
        }

        ctx.restore();
      }

      // Bottom caption strip inside canvas
      ctx.fillStyle = p.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '600 10.5px "JetBrains Mono", "Noto Sans TC", sans-serif';
      ctx.fillText(
        stepIdx >= 4
          ? 'OverlayFS 效應：3 個容器執行個體只佔用 1 份 Image 空間 ＋ 3 份極小可寫層'
          : 'LIFECYCLE STAGE ' + (stepIdx + 1) + ' / ' + LIFECYCLE_STEPS.length,
        pad,
        h - 14
      );
    }

    function onStep(idx) {
      currentStep = idx;
      var info = LIFECYCLE_STEPS[idx] || LIFECYCLE_STEPS[0];
      narStep.textContent = 'STEP ' + (idx + 1) + ' / ' + LIFECYCLE_STEPS.length;
      narTitle.textContent = info.title;
      narBadge.textContent = info.badge;
      narBadge.className = 'ka-tag ' + (info.narrativeTone === 'ok' ? 'ka-tag--ok' : 'ka-tag--accent');
      narBox.className = 'ka-narrative' + (info.narrativeTone ? ' ka-narrative--' + info.narrativeTone : '');
      narDesc.textContent = info.desc;
      narImpact.textContent = info.impact;
      logEl.textContent = info.log;
      drawStage(idx);
    }

    window.KA.createPlaybackController({
      container: playbackEl,
      stepCount: LIFECYCLE_STEPS.length,
      intervalMs: 3200,
      speeds: [0.75, 1, 1.5],
      onStep: onStep
    });

    window.addEventListener('ka:themechange', function () {
      drawStage(currentStep);
    });

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        drawStage(currentStep);
      }, 120);
    });
  }

  /* ========================================================================
     4. OCI Container Ecosystem 4-Layer Inspector
     ======================================================================== */
  var ECO_LAYERS = {
    orchestration: {
      eyebrow: 'LAYER 4 · 開發體驗與多機編排層',
      title: 'Docker / Podman / Docker Compose / Kubernetes',
      desc: '開發者與維運團隊最常接觸的操作介面。負責解析 Dockerfile 建置映像檔、透過 docker compose 啟動多服務，或在需要數十台機器排程、滾動更新與自動擴縮時，交由 Kubernetes 透過 CRI 下達指令（其中 Podman 採無 Daemon 架構，會直接呼叫底層 crun / runc）。',
      spec: 'Docker API / Compose Spec / K8s CRI',
      role: '開發者入口與叢集排程編排'
    },
    highlevel: {
      eyebrow: 'LAYER 3 · 高階 Container Runtime（High-Level）',
      title: 'containerd / CRI-O',
      desc: '背景常駐程式（Daemon）。負責向 Registry 拉取與解壓縮 Image、管理本機 Image 儲存與協調網路設定，再將「建立／啟動／停止容器」的請求轉交給底層 OCI Runtime。',
      spec: 'CNCF Graduated · CRI 相容標準',
      role: 'Image 拉取、生命週期管理與叢集橋接'
    },
    oci: {
      eyebrow: 'LAYER 2 · 底層 OCI Runtime（Low-Level）',
      title: 'runc / crun（真正的容器製造者）',
      desc: '輕量、短生命週期的執行檔。依照標準化的 OCI Runtime Spec（config.json + rootfs），直接向 Linux Kernel 發起 clone()、unshare() 等系統呼叫並設定 cgroups 限制，建立出容器行程後就會交棒退出。',
      spec: 'OCI Runtime Specification v1',
      role: '呼叫 Kernel 建立隔離環境並執行目標行程'
    },
    kernel: {
      eyebrow: 'LAYER 1 · 作業系統核心（Linux Kernel）',
      title: 'Namespaces + cgroups v2 + OverlayFS + Seccomp',
      desc: '所有容器最終的執行基底。容器並不存在於 Docker 軟體裡面，而是由 Linux Kernel 原生維持的一組帶有隔離面具與資源上限的獨立行程。',
      spec: 'Linux Kernel Syscalls',
      role: '提供視角隔離、資源配額與分層儲存機制'
    }
  };

  function initEcosystemInspector() {
    var stack = document.getElementById('cg-eco-stack');
    var eyebrowEl = document.getElementById('cg-eco-eyebrow');
    var titleEl = document.getElementById('cg-eco-title');
    var descEl = document.getElementById('cg-eco-desc');
    var specEl = document.getElementById('cg-eco-spec');
    var roleEl = document.getElementById('cg-eco-role');
    if (!stack || !titleEl) return;

    var btns = stack.querySelectorAll('[data-eco-layer]');

    function select(key) {
      var info = ECO_LAYERS[key];
      if (!info) return;
      for (var i = 0; i < btns.length; i++) {
        var match = btns[i].getAttribute('data-eco-layer') === key;
        btns[i].classList.toggle('is-active', match);
        btns[i].setAttribute('aria-pressed', match ? 'true' : 'false');
      }
      eyebrowEl.textContent = info.eyebrow;
      titleEl.textContent = info.title;
      descEl.textContent = info.desc;
      specEl.textContent = info.spec;
      roleEl.textContent = info.role;
    }

    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          select(btn.getAttribute('data-eco-layer'));
        });
      })(btns[i]);
    }

    select('highlevel');
  }

  document.addEventListener('DOMContentLoaded', function () {
    initStackInspector();
    initNamespacesLab();
    initCgroupsLab();
    initOverlayLab();
    initLifecyclePlayer();
    initEcosystemInspector();
  });
})();
