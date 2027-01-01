(() => {
  'use strict';

  let hlsLibPromise = null;

  function loadHlsLib() {
    if (window.Hls) return Promise.resolve(window.Hls);
    if (hlsLibPromise) return hlsLibPromise;
    hlsLibPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = '/assets/vendor/hls.min.js';
      s.async = true;
      s.onload = () => resolve(window.Hls);
      s.onerror = () => reject(new Error('Failed to load hls.js'));
      document.head.appendChild(s);
    });
    return hlsLibPromise;
  }

  function isLocalHost() {
    return location.hostname === '127.0.0.1' || location.hostname === 'localhost';
  }

  function resolveUrl(primary, local, queryParam) {
    if (queryParam) {
      const qs = new URLSearchParams(location.search);
      if (qs.get(queryParam)) return qs.get(queryParam);
    }
    return (isLocalHost() && local) ? local : (primary || local || '');
  }

  function codecLabel(codecStr) {
    if (!codecStr) return '';
    if (codecStr.includes('av01')) return 'AV1';
    if (codecStr.includes('hvc1') || codecStr.includes('hev1')) return 'HEVC';
    if (codecStr.includes('avc1')) return 'H.264';
    return '';
  }

  function tierLabel(height) {
    if (height >= 2000) return '4K';
    if (height >= 1000) return '1080p';
    if (height >= 680) return '720p';
    return `${height}p`;
  }

  function isAppleSafariOrIOS() {
    const ua = navigator.userAgent || '';
    return (
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
      (/^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(ua))
    );
  }

  function createAdaptivePlayer(opts) {
    const {
      video,
      hlsUrl,
      hlsLocalUrl,
      mp4Url,
      mp4LocalUrl,
      mp4FallbackUrl,
      poster,
      statusEl,
      qualityBar,
      english = false
    } = opts;

    let hlsInstance = null;
    let attached = false;

    function unlockAudioSync() {
      video.defaultMuted = false;
      video.muted = false;
      video.volume = 1;
    }

    function updateStatusBadge(level) {
      if (!statusEl) return;
      if (!level) {
        statusEl.textContent = english ? '4K Adaptive Stream' : '4K 自适应流媒体';
        return;
      }
      const tier = tierLabel(level.height || 0);
      const codec = codecLabel(level.videoCodec || (level.attrs && level.attrs.CODECS) || '');
      const suffix = codec ? ` · ${codec}` : '';
      statusEl.textContent = english ? `${tier}${suffix} · HLS` : `${tier} 超清${suffix}`;
    }

    function renderQualityControls(hls) {
      if (!qualityBar) return;
      const byTier = new Map();
      hls.levels.forEach((lvl, idx) => {
        const key = tierLabel(lvl.height || 0);
        const existing = byTier.get(key);
        if (!existing || lvl.bitrate < existing.lvl.bitrate) {
          byTier.set(key, { idx, lvl, key });
        }
      });
      const order = ['4K', '1080p', '720p'];
      const items = order.filter(k => byTier.has(k)).map(k => byTier.get(k));
      if (items.length <= 1) {
        qualityBar.hidden = true;
        return;
      }
      qualityBar.hidden = false;
      qualityBar.innerHTML = '';

      const makeBtn = (label, levelIdx, active) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = active ? 'qbtn active' : 'qbtn';
        b.dataset.qlevel = String(levelIdx);
        b.textContent = label;
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!hlsInstance) return;
          hlsInstance.nextLevel = levelIdx;
          hlsInstance.currentLevel = levelIdx;
          for (const btn of qualityBar.querySelectorAll('.qbtn')) {
            btn.classList.toggle('active', btn === b);
          }
          if (levelIdx >= 0 && hlsInstance.levels[levelIdx]) {
            updateStatusBadge(hlsInstance.levels[levelIdx]);
          } else {
            updateStatusBadge(null);
          }
        });
        return b;
      };

      qualityBar.appendChild(makeBtn(english ? 'Auto' : '自动', -1, true));
      for (const it of items) {
        qualityBar.appendChild(makeBtn(it.key, it.idx, false));
      }
    }

    function fallbackToMp4() {
      if (hlsInstance) {
        hlsInstance.destroy();
        hlsInstance = null;
      }
      const primary = resolveUrl(mp4Url, mp4LocalUrl);
      const legacy = mp4FallbackUrl || '';
      if (!primary && !legacy) return;
      unlockAudioSync();
      video.src = primary || legacy;
      if (legacy && legacy !== video.src) {
        video.addEventListener('error', () => {
          video.src = legacy;
          video.play().catch(() => { video.controls = true; });
        }, { once: true });
      }
      if (statusEl) statusEl.textContent = english ? '1080p HD Stream' : '1080p 高清直连';
      if (qualityBar) qualityBar.hidden = true;
      video.play().catch(() => { video.controls = true; });
    }

    async function start() {
      unlockAudioSync();
      if (attached) {
        video.play().catch(() => { video.controls = true; });
        return;
      }
      attached = true;
      if (poster && !video.poster) video.poster = poster;

      const resolvedHls = resolveUrl(hlsUrl, hlsLocalUrl, 'hls');
      if (!resolvedHls) {
        fallbackToMp4();
        return;
      }

      if (isAppleSafariOrIOS() && video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = resolvedHls;
        if (statusEl) statusEl.textContent = english ? '4K Adaptive · Native HLS' : '4K 自适应 · 原生硬解';
        video.addEventListener('error', fallbackToMp4, { once: true });
        video.play().catch(() => { video.controls = true; });
        return;
      }

      try {
        const Hls = await loadHlsLib();
        if (Hls && Hls.isSupported()) {
          const hls = new Hls({
            startLevel: -1,
            capLevelToPlayerSize: false,
            abrEwmaDefaultEstimate: 9000000,
            maxBufferLength: 18,
            maxMaxBufferLength: 36,
            backBufferLength: 12,
            enableWorker: true
          });
          hlsInstance = hls;
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            renderQualityControls(hls);
            unlockAudioSync();
            video.play().catch(() => { video.controls = true; });
          });
          hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
            updateStatusBadge(hls.levels[data.level]);
          });
          hls.on(Hls.Events.ERROR, (_, data) => {
            if (data.fatal) {
              if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
                hls.recoverMediaError();
              } else {
                fallbackToMp4();
              }
            }
          });
          hls.loadSource(resolvedHls);
          hls.attachMedia(video);
          return;
        }
      } catch (_) {
        // Fallback to direct MP4
      }

      fallbackToMp4();
    }

    function pause() {
      if (!video.paused) video.pause();
    }

    function reset() {
      video.pause();
      if (video.readyState) video.currentTime = 0;
    }

    return { start, pause, reset, resolveUrl };
  }

  window.YoyantHlsPlayer = { createAdaptivePlayer, resolveUrl, isLocalHost };
})();
