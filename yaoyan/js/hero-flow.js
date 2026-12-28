/**
 * 曜演 AI ｜ Yoyant — Triple-Engine Hero Generative Canvas Controller
 * "曜是光，代表洞见；演是演算与进化。曜演，就是让算法的推演发出光来。"
 *
 * Three live-switchable pure-monochrome (#000000 + silver-white optical platinum) engines:
 *   1. 'manifold' (曜演光流 3D · Main-site default):
 *      - Foreground (#hero-wire-canvas): Pure, uncluttered 54-strand (54×162) translucent silk
 *        3D parametric Möbius-Y sculpture + 1 single 0.55px (0.08 alpha) outer contour ring +
 *        180 gliding geodesic micro-photons (exact user-selected sculpture geometry, zero central
 *        bullseye/crosshair clutter).
 *      - Background (#hero-flow-canvas): High-density surging sheet of ~1,800 diagonal (-28°)
 *        3-tier meteors (~1,150 fine micro-meteors 16–36px, ~530 mid-field gradient-tail meteors
 *        36–78px, ~120 blazing long-tail bolide meteors 80–155px) gracefully parting around the
 *        3D manifold with subtle 0.58x left-headline contrast protection.
 *   2. 'split' (悬停裂光 Y · Zero clock ticks, playful 45° spring cleavage + luminous aperture beam).
 *   3. 'chrono' (时计指针 Y · Retained horological clockwise 360° sweep edition).
 *
 * Public API:
 *   window.YoyantHero = {
 *     setVisualMode('manifold' | 'split' | 'chrono'),
 *     getVisualMode(),
 *     setSplitAmount(v | null),
 *     getSplitAmount(),
 *     setChronoAngleDeg(deg | null)
 *   }
 */
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const HALF_PI = Math.PI * 0.5;
  const INV_SQRT2 = Math.SQRT1_2;

  const ANG_1030_ANCHOR = -Math.PI * 0.75;
  const ANG_130_HOME = -Math.PI * 0.25;

  const DOMAIN_PRESETS = {
    vision: {
      key: 'vision',
      code: '01',
      telemetryTag: '3D·VISION // PLY·MTD',
      baseAngle: -0.4887, // -28 deg
      speed: 1.0,
      swirl: 0.42,
      curlAmp: 0.16,
      laneOrder: 0.0,
      meridianCurve: 0.0,
      twistSpeed: 0.58,
      pleatScale: 1.0,
      tiltBiasX: -0.24,
      tiltBiasY: 0.20,
      chronoPeriod: 12.0
    },
    erp: {
      key: 'erp',
      code: '02',
      telemetryTag: 'ERP·V16 // 3-GATE·SYNC',
      baseAngle: -0.47,
      speed: 1.08,
      swirl: 0.32,
      curlAmp: 0.10,
      laneOrder: 0.52,
      meridianCurve: 0.0,
      twistSpeed: 0.50,
      pleatScale: 0.92,
      tiltBiasX: -0.21,
      tiltBiasY: 0.14,
      chronoPeriod: 11.0
    },
    b2b: {
      key: 'b2b',
      code: '03',
      telemetryTag: 'B2B·FLOW // 46-SCREEN·BUS',
      baseAngle: -0.455,
      speed: 1.28,
      swirl: 0.28,
      curlAmp: 0.09,
      laneOrder: 0.82,
      meridianCurve: 0.0,
      twistSpeed: 0.64,
      pleatScale: 0.98,
      tiltBiasX: -0.22,
      tiltBiasY: 0.25,
      chronoPeriod: 9.5
    },
    app: {
      key: 'app',
      code: '04',
      telemetryTag: 'AI·APP // HARMONIC·CORE',
      baseAngle: -0.50,
      speed: 0.96,
      swirl: 0.46,
      curlAmp: 0.22,
      laneOrder: 0.0,
      meridianCurve: 0.10,
      twistSpeed: 0.68,
      pleatScale: 1.28,
      tiltBiasX: -0.26,
      tiltBiasY: 0.22,
      chronoPeriod: 12.5
    },
    global: {
      key: 'global',
      code: '05',
      telemetryTag: 'GLOBAL·SSR // MERIDIAN·ARC',
      baseAngle: -0.515,
      speed: 1.14,
      swirl: 0.62,
      curlAmp: 0.18,
      laneOrder: 0.0,
      meridianCurve: 0.72,
      twistSpeed: 0.55,
      pleatScale: 1.06,
      tiltBiasX: -0.28,
      tiltBiasY: 0.30,
      chronoPeriod: 11.5
    }
  };

  const DOMAIN_ALIASES = {
    industrial: 'vision',
    admin: 'erp'
  };

  const DOMAIN_KEYS = Object.keys(DOMAIN_PRESETS);

  function resolveDomainKey(rawKey) {
    if (!rawKey) return 'vision';
    if (DOMAIN_PRESETS[rawKey]) return rawKey;
    if (DOMAIN_ALIASES[rawKey]) return DOMAIN_ALIASES[rawKey];
    return 'vision';
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function sdSegment(px, py, ax, ay, bx, by) {
    const pax = px - ax;
    const pay = py - ay;
    const bax = bx - ax;
    const bay = by - ay;
    const denom = bax * bax + bay * bay;
    const h = denom > 1e-6 ? clamp((pax * bax + pay * bay) / denom, 0, 1) : 0;
    return Math.hypot(pax - bax * h, pay - bay * h);
  }

  function initHeroFlow() {
    const heroEl = document.getElementById('top');
    const flowCanvas = document.getElementById('hero-flow-canvas');
    const wireCanvas = document.getElementById('hero-wire-canvas');

    if (!heroEl || !flowCanvas || !wireCanvas) {
      return;
    }

    const flowCtx = flowCanvas.getContext('2d');
    const wireCtx = wireCanvas.getContext('2d');
    if (!flowCtx || !wireCtx) {
      return;
    }

    const domainBtns = Array.from(document.querySelectorAll('.hero-domain-btn'));
    const captionEl = document.getElementById('hero-domain-caption');
    const bottomBarEl = heroEl.querySelector('.hero-bottom');
    const headerEl = document.getElementById('site-header');
    const navBrandEl = document.getElementById('nav-brand');

    let visualMode = 'manifold';
    try {
      const params = new URLSearchParams(window.location.search || '');
      const qHero = params.get('hero');
      if (qHero === 'split' || qHero === 'chrono' || qHero === 'manifold') {
        visualMode = qHero;
      } else {
        const preActiveBtn = document.querySelector('[data-hero-visual].is-active');
        if (
          preActiveBtn &&
          (preActiveBtn.dataset.heroVisual === 'split' ||
            preActiveBtn.dataset.heroVisual === 'chrono')
        ) {
          visualMode = preActiveBtn.dataset.heroVisual;
        }
      }
    } catch (_) {}

    function syncVisualSwitchButtons() {
      const btns = document.querySelectorAll('[data-hero-visual]');
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        const active = b.dataset.heroVisual === visualMode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      if (visualMode !== 'split' && heroEl.style.cursor === 'pointer') {
        heroEl.style.cursor = '';
      }
    }
    syncVisualSwitchButtons();

    let width = 1280;
    let height = 800;
    let dpr = 1;
    let isDesktop = true;
    let isMobile = false;
    let headerInset = 68;
    let bottomInset = 104;

    let cx = 900;
    let cy = 384;
    let R = 210;

    let activeDomain = 'vision';
    for (let i = 0; i < domainBtns.length; i++) {
      const btn = domainBtns[i];
      if (btn.classList.contains('is-active') && btn.dataset.domain) {
        activeDomain = resolveDomainKey(btn.dataset.domain);
        break;
      }
    }
    if (
      domainBtns.length > 0 &&
      !domainBtns.some(function (b) {
        return b.classList.contains('is-active');
      })
    ) {
      activeDomain = resolveDomainKey(domainBtns[0].dataset.domain);
    }

    let targetPreset = DOMAIN_PRESETS[activeDomain];
    const cur = {
      baseAngle: targetPreset.baseAngle,
      speed: targetPreset.speed,
      swirl: targetPreset.swirl,
      curlAmp: targetPreset.curlAmp,
      laneOrder: targetPreset.laneOrder,
      meridianCurve: targetPreset.meridianCurve,
      twistSpeed: targetPreset.twistSpeed,
      pleatScale: targetPreset.pleatScale,
      tiltBiasX: targetPreset.tiltBiasX,
      tiltBiasY: targetPreset.tiltBiasY,
      chronoPeriod: targetPreset.chronoPeriod
    };

    const domainWeights = {
      vision: activeDomain === 'vision' ? 1 : 0,
      erp: activeDomain === 'erp' ? 1 : 0,
      b2b: activeDomain === 'b2b' ? 1 : 0,
      app: activeDomain === 'app' ? 1 : 0,
      global: activeDomain === 'global' ? 1 : 0
    };

    const pointer = {
      x: 0,
      y: 0,
      sx: 0,
      sy: 0,
      vx: 0,
      vy: 0,
      nx: 0,
      ny: 0,
      energy: 0,
      swirlDir: 1,
      inside: false,
      inEmblemZone: false,
      initialized: false
    };

    // 45° Spring-Cleaving ('split') & Restrained Brand Resonance State
    let navBrandHovered = false;
    let brandGlow = 0;
    let splitClickPinned = false;
    let manualSplitOverride = null;
    let splitProgress = 0;
    let splitVelocity = 0;

    if (navBrandEl) {
      const onBrandEnter = function () {
        navBrandHovered = true;
        if (reducedMotion) {
          if (visualMode === 'split') splitProgress = 1;
          brandGlow = 1;
          renderActiveWireframe(1 / 60, getChronoSweepRad());
        }
      };
      const onBrandLeave = function () {
        navBrandHovered = false;
        if (reducedMotion) {
          if (visualMode === 'split' && manualSplitOverride === null && !splitClickPinned) {
            splitProgress = 0;
          }
          brandGlow = 0;
          renderActiveWireframe(1 / 60, getChronoSweepRad());
        }
      };
      navBrandEl.addEventListener('pointerenter', onBrandEnter);
      navBrandEl.addEventListener('mouseenter', onBrandEnter);
      navBrandEl.addEventListener('focusin', onBrandEnter);
      navBrandEl.addEventListener('pointerleave', onBrandLeave);
      navBrandEl.addEventListener('mouseleave', onBrandLeave);
      navBrandEl.addEventListener('focusout', onBrandLeave);
    }

    const motionQuery = window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : { matches: false };
    let reducedMotion = Boolean(motionQuery.matches);
    let isHeroVisible = true;
    let rafId = 0;
    let lastTimeMs = 0;
    let simTime = 0;
    let twistPhase = 0;

    let chronoCycle = 0;
    let manualChronoDeg = null;

    // 3-Tier High-Density Meteor Pool (~1,800 desktop / ~860 mobile)
    // Tier 0 (~64% = 1,150): Fine distant micro-meteors (0.48-0.70px, length 18-38px)
    // Tier 1 (~29.5% = 530): Mid-field gradient-tail meteors (0.78-1.15px, length 38-80px)
    // Tier 2 (~6.5% = 120): Blazing near-field long-tail bolide meteors (1.12-1.52px, length 82-155px)
    // 3-Tier Softened Background Meteor Pool (~2,100 at 1280x800, ~2,400 at 1440p, ~780 mobile)
    let meteors = [];
    let targetMeteorCount = 2100;

    // 240 smooth tangent micro-photons gliding across the 3D Gemini prism manifold
    const PHOTON_COUNT = 240;
    const manifoldPhotons = [];
    for (let i = 0; i < PHOTON_COUNT; i++) {
      manifoldPhotons.push({
        u: Math.random() * TAU,
        v: (Math.random() * 2 - 1) * 0.94,
        spd: (0.30 + Math.random() * 0.52) * (Math.random() < 0.82 ? 1 : -1),
        len: 0.024 + Math.random() * 0.030
      });
    }

    let rotXSmooth = -0.24;
    let rotYSmooth = 0.20;

    /* ========================================================================
       GOOGLE GEMINI DICHROIC OPTICAL PRISM COLOR FIELD (FOR 'manifold' ONLY)
       ~70% Luminous Sky/Ice Blue (#8AC8FF <-> #4E98FF <-> #D8EEFF)
       ~24% Lavender-Bridged (#A490FF) Coral-Red (#FF5E54) -> Warm Amber (#FFA648)
       ~6% Subtle Ice-Cyan Rim (#72EDE0)
       ======================================================================== */
    function wrapAnglePi(a) {
      let x = (a + Math.PI) % TAU;
      if (x < 0) x += TAU;
      return x - Math.PI;
    }

    function sampleGeminiPrismRGB(u, vNorm, depthNorm, isRim) {
      // ~70% Base airy Gemini Sky / Ice Blue (never dark/muddy navy!)
      let r = lerp(78, 152, depthNorm);
      let g = lerp(154, 214, depthNorm);
      let b = lerp(250, 255, depthNorm);

      // ~6% Subtle opposite-wing Ice-Cyan / Mint dispersion (around u ≈ 1.82)
      const dCyan = Math.abs(
        wrapAnglePi(u - vNorm * 0.20 - (1.82 + Math.cos(simTime * 0.18) * 0.22))
      );
      if (dCyan < 0.72) {
        const cw = (1 - smoothstep(0.0, 0.72, dCyan)) * (0.24 + 0.24 * Math.abs(vNorm));
        r = lerp(r, 108, cw);
        g = lerp(g, 238, cw);
        b = lerp(b, 226, cw);
      }

      // ~24% Warm Coral-Red & Amber-Gold refraction across upper-right curved wing & caustic fold
      const warmCenter = 4.42 + Math.sin(simTime * 0.20) * 0.26;
      const uSlant = u + vNorm * 0.28;
      const dWarm = Math.abs(wrapAnglePi(uSlant - warmCenter));
      const warmRadius = 1.24;

      if (dWarm < warmRadius) {
        const w = 1 - smoothstep(0.04, warmRadius, dWarm);
        let wr;
        let wg;
        let wb;

        if (w < 0.28) {
          // Sky Blue -> Soft Gemini Periwinkle-Lavender optical bridge (#A692FF)
          const k = w / 0.28;
          wr = lerp(r, 168, k);
          wg = lerp(g, 146, k);
          wb = lerp(b, 255, k);
        } else if (w < 0.68) {
          // Periwinkle -> Luminous Coral-Rose Red (#FF5C52)
          const k = (w - 0.28) / 0.40;
          wr = lerp(168, 255, k);
          wg = lerp(146, 92, k);
          wb = lerp(255, 84, k);
        } else {
          // Coral-Rose Red -> Warm Sunset Amber-Orange (#FFA644)
          const k = (w - 0.68) / 0.32;
          wr = 255;
          wg = lerp(92, 170, k);
          wb = lerp(84, 68, k);
        }

        r = wr;
        g = wg;
        b = wb;
      }

      // Specular white-light lift on front-facing 3D caustic fold crests
      const spec = Math.pow(depthNorm, 2.1) * (isRim ? 0.28 : 0.15);
      r = Math.round(clamp(lerp(r, 255, spec), 0, 255));
      g = Math.round(clamp(lerp(g, 255, spec), 0, 255));
      b = Math.round(clamp(lerp(b, 255, spec), 0, 255));

      return r + ', ' + g + ', ' + b;
    }

    /* ========================================================================
       SPRING & CHRONO KINEMATICS HELPERS
       ======================================================================== */
    function stepSplitSpring(dtSec) {
      brandGlow = lerp(brandGlow, navBrandHovered ? 1 : 0, 1 - Math.exp(-dtSec * 8));

      let target = 0;
      if (manualSplitOverride !== null) {
        target = manualSplitOverride;
      } else if (visualMode === 'split') {
        if (navBrandHovered || pointer.inEmblemZone || splitClickPinned) {
          target = 1;
        }
      }

      if (reducedMotion || manualSplitOverride !== null) {
        splitProgress = target;
        splitVelocity = 0;
      } else {
        const stiffness = 175;
        const damping = 18.5;
        const force = stiffness * (target - splitProgress) - damping * splitVelocity;
        splitVelocity += force * dtSec;
        splitProgress += splitVelocity * dtSec;
        if (Math.abs(target - splitProgress) < 0.0008 && Math.abs(splitVelocity) < 0.002) {
          splitProgress = target;
          splitVelocity = 0;
        }
      }

      if (navBrandEl && visualMode === 'split' && !navBrandHovered) {
        navBrandEl.style.setProperty('--split', clamp(splitProgress, 0, 1).toFixed(3));
      }
    }

    function getChronoSweepRad() {
      if (manualChronoDeg !== null) {
        return ((manualChronoDeg - 90) * Math.PI) / 180;
      }
      if (reducedMotion) {
        return ANG_130_HOME;
      }
      const p = ((chronoCycle % 1) + 1) % 1;
      return ANG_130_HOME + p * TAU;
    }

    function radToClockDeg(rad) {
      const deg = (((rad + HALF_PI) * 180) / Math.PI) % 360;
      return deg < 0 ? deg + 360 : deg;
    }

    function getChronoLockGlow(clockDeg) {
      let diff = Math.abs(clockDeg - 45);
      if (diff > 180) diff = 360 - diff;
      if (diff >= 8.5) return 0;
      const c = Math.cos((diff / 8.5) * HALF_PI);
      return c * c;
    }

    /* ========================================================================
       3-TIER SERENE BACKGROUND METEOR DRIFT (~2,100 DESKTOP METEORS)
       Delicate, non-distracting cosmic star-stream ~48% softer than v4 so the
       Gemini 3D Möbius prism sculpture shines as the undisputed hero jewel!
       ======================================================================== */
    function assignMeteorTierProps(m, idx) {
      const mod = idx % 100;
      if (mod < 66) {
        // Tier 0 (~66%): Fine distant cosmic star-dust filaments (0.42-0.62px, head alpha 0.07-0.19)
        m.tier = 0;
        m.spd = 3.0 + Math.random() * 2.2;
        m.len = 20 + Math.random() * 24;
        m.lw = 0.42 + Math.random() * 0.20;
        m.baseA = 0.075 + Math.random() * 0.115;
        m.maxAge = 95 + Math.floor(Math.random() * 140);
      } else if (mod < 95) {
        // Tier 1 (~29%): Soft mid-field tapered meteors (0.62-0.92px, head alpha 0.13-0.32)
        m.tier = 1;
        m.spd = 4.8 + Math.random() * 3.0;
        m.len = 44 + Math.random() * 48;
        m.lw = 0.62 + Math.random() * 0.30;
        m.baseA = 0.14 + Math.random() * 0.18;
        m.maxAge = 75 + Math.floor(Math.random() * 110);
      } else {
        // Tier 2 (~5%): Refined long-tail shooting stars (0.90-1.20px, head alpha strictly 0.26-0.46)
        m.tier = 2;
        m.spd = 7.4 + Math.random() * 4.2;
        m.len = 92 + Math.random() * 78;
        m.lw = 0.90 + Math.random() * 0.30;
        m.baseA = 0.28 + Math.random() * 0.18;
        m.maxAge = 55 + Math.floor(Math.random() * 80);
      }
    }

    function createMeteor(idx, scatter) {
      const m = {
        x: 0,
        y: 0,
        ux: Math.cos(cur.baseAngle),
        uy: Math.sin(cur.baseAngle),
        mx: 0,
        my: 0,
        tx: 0,
        ty: 0,
        tier: 0,
        spd: 4.0,
        len: 32,
        lw: 0.6,
        baseA: 0.18,
        curA: 0.18,
        age: 0,
        maxAge: 120,
        wakeBoost: 0
      };
      assignMeteorTierProps(m, idx);
      respawnMeteor(m, scatter);
      return m;
    }

    function respawnMeteor(m, scatter) {
      const cosS = Math.cos(cur.baseAngle);
      const sinS = Math.sin(cur.baseAngle);
      const margin = m.len + 34;

      if (scatter) {
        m.x = -50 + Math.random() * (width + 100);
        m.y = -50 + Math.random() * (height + 100);
        m.age = Math.floor(Math.random() * m.maxAge);
      } else {
        const leftSpan = height;
        const botSpan = width * 0.94;
        const pick = Math.random() * (leftSpan + botSpan);
        if (pick < leftSpan) {
          m.x = -margin * (0.15 + Math.random() * 0.85);
          m.y = Math.random() * (height + 70);
        } else {
          m.x = -40 + Math.random() * (width + 30);
          m.y = height + margin * (0.15 + Math.random() * 0.85);
        }
        m.age = 0;
      }

      if (visualMode === 'manifold' && m.tier !== 2) {
        const dx = m.x - cx;
        const dy = m.y - cy;
        const d = Math.hypot(dx, dy);
        if (d < R * 0.88) {
          const ang = d > 1e-3 ? Math.atan2(dy, dx) : Math.random() * TAU;
          m.x = cx + Math.cos(ang) * (R * 0.92 + Math.random() * 38);
          m.y = cy + Math.sin(ang) * (R * 0.92 + Math.random() * 38);
        }
      }

      m.ux = cosS;
      m.uy = sinS;
      const scaleLen = isMobile ? 0.68 : 1.0;
      const L = m.len * scaleLen;
      m.mx = m.x - cosS * L * 0.44;
      m.my = m.y - sinS * L * 0.44;
      m.tx = m.x - cosS * L;
      m.ty = m.y - sinS * L;
      m.wakeBoost = 0;
    }

    function syncMeteors(reseedAll) {
      if (width < 768) {
        targetMeteorCount = 780;
      } else if (width < 1024) {
        targetMeteorCount = 1380;
      } else {
        targetMeteorCount = Math.round(clamp((width * height) / 485, 2050, 2450));
      }
      if (reseedAll) {
        meteors = [];
      }
      while (meteors.length < targetMeteorCount) {
        meteors.push(createMeteor(meteors.length, true));
      }
      if (meteors.length > targetMeteorCount) {
        meteors.length = targetMeteorCount;
      }
    }

    function interpolateDomain(dtSec, snapImmediate) {
      if (snapImmediate) {
        cur.baseAngle = targetPreset.baseAngle;
        cur.speed = targetPreset.speed;
        cur.swirl = targetPreset.swirl;
        cur.curlAmp = targetPreset.curlAmp;
        cur.laneOrder = targetPreset.laneOrder;
        cur.meridianCurve = targetPreset.meridianCurve;
        cur.twistSpeed = targetPreset.twistSpeed;
        cur.pleatScale = targetPreset.pleatScale;
        cur.tiltBiasX = targetPreset.tiltBiasX;
        cur.tiltBiasY = targetPreset.tiltBiasY;
        cur.chronoPeriod = targetPreset.chronoPeriod;

        for (let i = 0; i < DOMAIN_KEYS.length; i++) {
          const k = DOMAIN_KEYS[i];
          domainWeights[k] = k === activeDomain ? 1 : 0;
        }
        return;
      }

      const kL = 1 - Math.exp(-dtSec * 4.6);
      cur.baseAngle = lerp(cur.baseAngle, targetPreset.baseAngle, kL);
      cur.speed = lerp(cur.speed, targetPreset.speed, kL);
      cur.swirl = lerp(cur.swirl, targetPreset.swirl, kL);
      cur.curlAmp = lerp(cur.curlAmp, targetPreset.curlAmp, kL);
      cur.laneOrder = lerp(cur.laneOrder, targetPreset.laneOrder, kL);
      cur.meridianCurve = lerp(cur.meridianCurve, targetPreset.meridianCurve, kL);
      cur.twistSpeed = lerp(cur.twistSpeed, targetPreset.twistSpeed, kL);
      cur.pleatScale = lerp(cur.pleatScale, targetPreset.pleatScale, kL);
      cur.tiltBiasX = lerp(cur.tiltBiasX, targetPreset.tiltBiasX, kL);
      cur.tiltBiasY = lerp(cur.tiltBiasY, targetPreset.tiltBiasY, kL);
      cur.chronoPeriod = lerp(cur.chronoPeriod, targetPreset.chronoPeriod, kL);

      const wL = 1 - Math.exp(-dtSec * 5.4);
      for (let i = 0; i < DOMAIN_KEYS.length; i++) {
        const k = DOMAIN_KEYS[i];
        domainWeights[k] = lerp(domainWeights[k], k === activeDomain ? 1 : 0, wL);
      }
    }

    function updatePointerKinematics() {
      if (!pointer.initialized) return;
      const psx = pointer.sx;
      const psy = pointer.sy;
      pointer.sx = lerp(pointer.sx, pointer.x, 0.18);
      pointer.sy = lerp(pointer.sy, pointer.y, 0.18);
      pointer.vx = lerp(pointer.vx, pointer.sx - psx, 0.30);
      pointer.vy = lerp(pointer.vy, pointer.sy - psy, 0.30);

      const tnx = pointer.inside ? clamp((pointer.sx - cx) / Math.max(90, R * 1.85), -1, 1) : 0;
      const tny = pointer.inside ? clamp((pointer.sy - cy) / Math.max(90, R * 1.85), -1, 1) : 0;
      pointer.nx = lerp(pointer.nx, tnx, 0.08);
      pointer.ny = lerp(pointer.ny, tny, 0.08);
      pointer.energy *= pointer.inside ? 0.958 : 0.89;
      if (pointer.energy < 0.002) pointer.energy = 0;
    }

    /* ========================================================================
       LAYER 1 (#hero-flow-canvas): SERENE COSMIC METEOR DRIFT (~2,100 METEORS)
       Uses cool silver-mist rgb(210, 226, 255) in 'manifold' Gemini mode and
       strict grayscale rgb(255, 255, 255) in 'split' / 'chrono' monochrome modes!
       ======================================================================== */
    function stepMeteorShower(dtScale, sweepRad) {
      flowCtx.fillStyle = '#000000';
      flowCtx.fillRect(0, 0, width, height);

      const isManifold = visualMode === 'manifold';
      const isChrono = visualMode === 'chrono';
      const isSplit = visualMode === 'split';
      const activeSplit = isSplit ? clamp(splitProgress, 0, 1.18) : 0;

      const envR = R * (!isManifold ? 1.01 : 0.96);
      const envR2 = envR * envR;
      const spdMult = cur.speed * clamp(width / 1180, 0.86, 1.24);
      const lenScale = (isMobile ? 0.68 : clamp(width / 1180, 0.92, 1.18)) * (0.94 + cur.speed * 0.10);
      const cosBase = Math.cos(cur.baseAngle);
      const sinBase = Math.sin(cur.baseAngle);

      const handTipX = cx + Math.cos(sweepRad) * (R * 0.95);
      const handTipY = cy + Math.sin(sweepRad) * (R * 0.95);
      const cwTanX = -Math.sin(sweepRad);
      const cwTanY = Math.cos(sweepRad);
      const canyonHalfW = Math.max(16, R * (0.08 + activeSplit * 0.145));

      const ptrR = isMobile ? 105 : 160;
      const ptrRSq = ptrR * ptrR;

      const t0Buckets = [[], [], [], []];
      const t1Buckets = [[], [], [], []];
      const t2Bolides = [];

      for (let i = 0; i < meteors.length; i++) {
        const m = meteors[i];
        m.age++;

        const outMargin = m.len + 50;
        if (
          m.age > m.maxAge ||
          m.x < -outMargin ||
          m.x > width + outMargin ||
          m.y < -outMargin ||
          m.y > height + outMargin
        ) {
          respawnMeteor(m, false);
          continue;
        }

        let localAngle = cur.baseAngle;
        if (cur.meridianCurve > 0.01) {
          const uNorm = m.x / Math.max(1, width) - 0.5;
          const vNorm = m.y / Math.max(1, height);
          localAngle += cur.meridianCurve * (uNorm * 0.36 + Math.sin(vNorm * Math.PI) * 0.09);
        }

        const cosS = Math.cos(localAngle);
        const sinS = Math.sin(localAngle);

        const dx = m.x - cx;
        const dy = m.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const u = dx * cosS + dy * sinS;
        const v = -dx * sinS + dy * cosS;
        const rRaw = Math.sqrt(u * u + v * v);
        const r2 = Math.max(envR2, u * u + v * v);
        const invR4 = 1 / (r2 * r2);

        let spdLocal = m.spd * spdMult;
        if (cur.laneOrder > 0.02) {
          const perp = -m.x * sinBase + m.y * cosBase;
          const lanePhase = (perp / 26) * TAU;
          spdLocal *= lerp(1.0, 0.88 + 0.26 * Math.cos(lanePhase), cur.laneOrder);
        }

        const windwardMask = 1 - smoothstep(-envR * 0.15, envR * 0.75, u);
        const tierDeflect = (m.tier === 2 ? 0.35 : 0.85) * windwardMask;
        const deflectGain = !isManifold
          ? clamp((rRaw - envR * 0.65) / (envR * 0.40), 0, 1) *
            0.72 *
            windwardMask *
            (1 - activeSplit * 0.22)
          : tierDeflect;

        let vu = spdLocal * (1 - envR2 * (u * u - v * v) * invR4 * deflectGain);
        let vv = spdLocal * (-2 * envR2 * u * v * invR4 * deflectGain);

        const curl =
          Math.sin(m.x * 0.0065 + simTime * 0.75) * Math.cos(m.y * 0.0075 - simTime * 0.58);
        vv += curl * spdLocal * cur.curlAmp * (m.tier === 2 ? 0.25 : 0.55);

        let vx = vu * cosS - vv * sinS;
        let vy = vu * sinS + vv * cosS;

        if (dist < R * 1.55 && dist > R * 0.82 && m.tier !== 2) {
          const bandW = 1 - Math.abs(dist - R * 1.15) / (R * 0.44);
          if (bandW > 0) {
            let otx = -dy / dist;
            let oty = dx / dist;
            if (otx * cosBase + oty * sinBase < 0) {
              otx = -otx;
              oty = -oty;
            }
            const swirlGain = cur.swirl * bandW * (!isManifold ? 0.55 : 0.90);
            vx += otx * swirlGain;
            vy += oty * swirlGain;
          }
        }

        m.wakeBoost *= 0.90;

        if (activeSplit > 0.04 && dist < R * 1.35) {
          const perpSlash = (dx + dy) * INV_SQRT2;
          const absPerp = Math.abs(perpSlash);
          if (absPerp < canyonHalfW) {
            const cw = (1 - absPerp / canyonHalfW) * clamp(activeSplit, 0, 1);
            const jetSpd = spdLocal * (1.35 + 0.65 * cw);
            const pullIn = -perpSlash * 0.065 * cw;
            vx = lerp(vx, INV_SQRT2 * jetSpd + INV_SQRT2 * pullIn, cw * 0.80);
            vy = lerp(vy, -INV_SQRT2 * jetSpd + INV_SQRT2 * pullIn, cw * 0.80);
            m.wakeBoost = Math.max(m.wakeBoost, cw * 0.95);
          }
        }

        if (isChrono && dist < R * 1.06) {
          const dHand = sdSegment(m.x, m.y, cx, cy, handTipX, handTipY);
          const brushR = Math.max(18, R * 0.18);
          if (dHand < brushR) {
            const hw = Math.pow(1 - dHand / brushR, 2);
            const radialFactor = clamp(dist / R, 0.25, 1.0);
            vx += (cwTanX * 1.45 + (dx / dist) * 0.4) * hw * radialFactor;
            vy += (cwTanY * 1.45 + (dy / dist) * 0.4) * hw * radialFactor;
            m.wakeBoost = Math.max(m.wakeBoost, hw * 0.85);
          }
        }

        if (isManifold && m.tier !== 2 && dist < R * 0.88) {
          const push = (R * 0.88 - dist) * 0.36;
          vx += (dx / dist) * push;
          vy += (dy / dist) * push;
        }

        if (pointer.energy > 0.012) {
          const mdx = m.x - pointer.sx;
          const mdy = m.y - pointer.sy;
          const mSq = mdx * mdx + mdy * mdy;
          if (mSq < ptrRSq && mSq > 1) {
            const md = Math.sqrt(mSq);
            const w = Math.pow(1 - md / ptrR, 2) * pointer.energy;
            vx += (-mdy / md) * pointer.swirlDir * 2.2 * w + pointer.vx * 0.18 * w;
            vy += (mdx / md) * pointer.swirlDir * 2.2 * w + pointer.vy * 0.18 * w;
            m.wakeBoost = Math.max(m.wakeBoost, w * 0.45);
          }
        }

        m.x += vx * dtScale;
        m.y += vy * dtScale;

        const vMag = Math.hypot(vx, vy) || 1;
        const nux = vx / vMag;
        const nuy = vy / vMag;
        const L = m.len * lenScale * clamp(vMag / Math.max(1.5, m.spd), 0.38, 1.25);

        const prevUx = m.ux;
        const prevUy = m.uy;
        m.ux = lerp(prevUx, nux, 0.38);
        m.uy = lerp(prevUy, nuy, 0.38);
        const uNormLen = Math.hypot(m.ux, m.uy) || 1;
        m.ux /= uNormLen;
        m.uy /= uNormLen;

        m.mx = m.x - nux * (L * 0.42);
        m.my = m.y - nuy * (L * 0.42);
        m.tx = m.mx - m.ux * (L * 0.58);
        m.ty = m.my - m.uy * (L * 0.58);

        let lifeEnv = 1;
        if (m.age < 10) lifeEnv = m.age / 10;
        else if (m.age > m.maxAge - 14) lifeEnv = (m.maxAge - m.age) / 14;

        // Soft attenuation behind left headline & bottom bar so UI & Gemini prism command 100% focus
        let spatialMod = isDesktop
          ? lerp(0.52, 1.0, smoothstep(width * 0.18, width * 0.48, m.x))
          : 0.68;
        if (m.y > height - bottomInset - 16) {
          spatialMod *= lerp(
            1.0,
            0.35,
            smoothstep(height - bottomInset - 16, height - bottomInset + 28, m.y)
          );
        }

        // Deep velvety pocket behind the Gemini 3D Möbius prism sculpture so its colors glow cleanly!
        if (isManifold && dist < R * 1.24) {
          const pocketFade = smoothstep(R * 0.58, R * 1.24, dist);
          spatialMod *= lerp(0.10, 0.88, pocketFade);
        }

        const rimBoost =
          dist > R * 1.02 && dist < R * 1.56
            ? (1 - Math.abs(dist - R * 1.26) / (R * 0.30)) * 0.08
            : 0;

        const maxCap = isManifold ? 0.48 : 0.72;
        const finalA = clamp(
          (m.baseA + rimBoost + m.wakeBoost * (isManifold ? 0.24 : 0.48)) * lifeEnv * spatialMod,
          0,
          maxCap
        );
        if (finalA < 0.018) continue;

        m.curA = finalA;

        if (m.tier === 0) {
          const b = Math.min(3, Math.floor((finalA / 0.20) * 3.99));
          t0Buckets[b].push(m);
        } else if (m.tier === 1) {
          const b = Math.min(3, Math.floor((finalA / 0.34) * 3.99));
          t1Buckets[b].push(m);
        } else {
          t2Bolides.push(m);
        }
      }

      // Cool silver-mist rgb(210, 226, 255) in Gemini 'manifold' mode; pure neutral 255,255,255 in 'split'/'chrono'!
      const starRGB = isManifold ? '210, 226, 255' : '255, 255, 255';
      flowCtx.lineCap = 'round';

      // Render Tier 0 (~66%): 0.42-0.62px, head alpha 0.07-0.19
      const t0Alphas = [0.07, 0.11, 0.15, 0.19];
      for (let b = 0; b < 4; b++) {
        const list = t0Buckets[b];
        if (!list.length) continue;
        const aHead = t0Alphas[b];

        flowCtx.lineWidth = 0.42 + b * 0.05;
        flowCtx.strokeStyle = 'rgba(' + starRGB + ', ' + (aHead * 0.42).toFixed(3) + ')';
        flowCtx.beginPath();
        for (let j = 0; j < list.length; j++) {
          const m = list[j];
          flowCtx.moveTo(m.tx, m.ty);
          flowCtx.lineTo(m.mx, m.my);
          flowCtx.lineTo(m.x, m.y);
        }
        flowCtx.stroke();

        flowCtx.lineWidth = 0.48 + b * 0.05;
        flowCtx.strokeStyle = 'rgba(' + starRGB + ', ' + aHead.toFixed(3) + ')';
        flowCtx.beginPath();
        for (let j = 0; j < list.length; j++) {
          const m = list[j];
          flowCtx.moveTo(m.mx, m.my);
          flowCtx.lineTo(m.x, m.y);
        }
        flowCtx.stroke();
      }

      // Render Tier 1 (~29%): 0.62-0.92px, head alpha 0.13-0.32
      const t1Alphas = [0.13, 0.19, 0.25, 0.32];
      for (let b = 0; b < 4; b++) {
        const list = t1Buckets[b];
        if (!list.length) continue;
        const aHead = t1Alphas[b];

        flowCtx.lineWidth = 0.48 + b * 0.06;
        flowCtx.strokeStyle = 'rgba(' + starRGB + ', ' + (aHead * 0.24).toFixed(3) + ')';
        flowCtx.beginPath();
        for (let j = 0; j < list.length; j++) {
          const m = list[j];
          flowCtx.moveTo(m.tx, m.ty);
          flowCtx.lineTo(m.mx, m.my);
        }
        flowCtx.stroke();

        flowCtx.lineWidth = 0.64 + b * 0.07;
        flowCtx.strokeStyle = 'rgba(' + starRGB + ', ' + (aHead * 0.56).toFixed(3) + ')';
        flowCtx.beginPath();
        for (let j = 0; j < list.length; j++) {
          const m = list[j];
          flowCtx.moveTo(m.mx, m.my);
          flowCtx.lineTo(m.x, m.y);
        }
        flowCtx.stroke();

        flowCtx.lineWidth = 0.76 + b * 0.06;
        flowCtx.strokeStyle = 'rgba(' + starRGB + ', ' + aHead.toFixed(3) + ')';
        flowCtx.beginPath();
        for (let j = 0; j < list.length; j++) {
          const m = list[j];
          const hx = lerp(m.mx, m.x, 0.60);
          const hy = lerp(m.my, m.y, 0.60);
          flowCtx.moveTo(hx, hy);
          flowCtx.lineTo(m.x, m.y);
        }
        flowCtx.stroke();
      }

      // Render Tier 2 (~5%): 0.90-1.20px, head alpha strictly 0.26-0.48 (zero harsh white bars!)
      for (let k = 0; k < t2Bolides.length; k++) {
        const m = t2Bolides[k];
        const a = m.curA;
        const grad = flowCtx.createLinearGradient(m.tx, m.ty, m.x, m.y);
        grad.addColorStop(0, 'rgba(' + starRGB + ', 0)');
        grad.addColorStop(0.55, 'rgba(' + starRGB + ', ' + (a * 0.26).toFixed(3) + ')');
        grad.addColorStop(0.88, 'rgba(' + starRGB + ', ' + (a * 0.72).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(' + starRGB + ', ' + a.toFixed(3) + ')');

        flowCtx.strokeStyle = grad;
        flowCtx.lineWidth = m.lw;
        flowCtx.beginPath();
        flowCtx.moveTo(m.tx, m.ty);
        flowCtx.quadraticCurveTo(m.mx, m.my, m.x, m.y);
        flowCtx.stroke();
      }
    }

    /* ========================================================================
       SHARED CORNER CROSSHAIRS & TELEMETRY
       ======================================================================== */
    function drawCrosshair(ctx, x, y, arm) {
      const sx = Math.floor(x) + 0.5;
      const sy = Math.floor(y) + 0.5;
      ctx.moveTo(sx - arm, sy);
      ctx.lineTo(sx + arm, sy);
      ctx.moveTo(sx, sy - arm);
      ctx.lineTo(sx, sy + arm);
    }

    function drawNodeSquare(ctx, x, y, size) {
      const h = size * 0.5;
      ctx.strokeRect(x - h, y - h, size, size);
    }

    function drawCornerRegistrationAndTelemetry(clockDeg, lockGlow) {
      const insetX = clamp(Math.round(width * 0.036), 20, 48);
      const topY = Math.max(82, headerInset + 18);
      const bottomY = Math.max(topY + 120, height - Math.max(96, bottomInset + 20));
      const leftX = insetX;
      const rightX = width - insetX;

      wireCtx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      wireCtx.lineWidth = 1;
      wireCtx.lineCap = 'butt';
      wireCtx.beginPath();
      drawCrosshair(wireCtx, leftX, topY, 9);
      drawCrosshair(wireCtx, rightX, topY, 9);
      drawCrosshair(wireCtx, leftX, bottomY, 9);
      drawCrosshair(wireCtx, rightX, bottomY, 9);
      wireCtx.stroke();

      if (isDesktop) {
        const presetInfo = DOMAIN_PRESETS[activeDomain] || DOMAIN_PRESETS.vision;
        wireCtx.font =
          '10px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
        wireCtx.textAlign = 'right';
        wireCtx.textBaseline = 'middle';
        wireCtx.fillStyle = 'rgba(255, 255, 255, 0.36)';

        if (visualMode === 'split') {
          wireCtx.fillText(
            '23.1291°N 113.2644°E // YAOYAN.AI · LUMEN·SPLIT',
            rightX - 18,
            Math.floor(topY) + 0.5
          );
          const spVal = clamp(splitProgress, 0, 1).toFixed(2);
          const stateTag = splitProgress > 0.5 ? 'LUMEN·OPEN' : 'SEALED';
          wireCtx.fillStyle =
            splitProgress > 0.35 ? 'rgba(255, 255, 255, 0.76)' : 'rgba(255, 255, 255, 0.38)';
          wireCtx.fillText(
            presetInfo.telemetryTag + ' · 45° BEAM · SPLIT ' + spVal + ' · ' + stateTag,
            rightX - 18,
            Math.floor(bottomY) + 0.5
          );
        } else if (visualMode === 'chrono') {
          wireCtx.fillText(
            '23.1291°N 113.2644°E // YAOYAN.AI · CHRONO',
            rightX - 18,
            Math.floor(topY) + 0.5
          );
          const degStr = clockDeg.toFixed(1).padStart(5, '0');
          const lockLabel = lockGlow > 0.55 ? 'LOCKED' : 'SCAN';
          wireCtx.fillStyle =
            lockGlow > 0.55 ? 'rgba(255, 255, 255, 0.76)' : 'rgba(255, 255, 255, 0.38)';
          wireCtx.fillText(
            presetInfo.telemetryTag + ' · 6:00 FIXED · CW ' + degStr + '° · ' + lockLabel,
            rightX - 18,
            Math.floor(bottomY) + 0.5
          );
        } else {
          wireCtx.fillText(
            'YAOYAN.AI // PRISM·OPTICS · 23.1291°N 113.2644°E',
            rightX - 18,
            Math.floor(topY) + 0.5
          );
          wireCtx.fillText(
            presetInfo.telemetryTag + ' · ' + meteors.length + ' STAR STREAMLINES',
            rightX - 18,
            Math.floor(bottomY) + 0.5
          );
        }
      }
    }

    /* ========================================================================
       ENGINE 1 ('manifold'): GOOGLE GEMINI OPTICAL PRISM 3D MÖBIUS MANIFOLD
       ~70% Luminous Sky/Ice Blue + ~24% Coral-Red & Warm Amber + ~6% Ice-Cyan
       ======================================================================== */
    function evalManifold3D(u, v, scaleR, cosX, sinX, cosY, sinY) {
      const lobeCos = Math.cos(3 * u);
      const lobeSin = Math.sin(3 * u);
      const rad = scaleR * (0.64 + 0.34 * lobeCos);
      const phi = u + HALF_PI;
      const cPhi = Math.cos(phi);
      const sPhi = Math.sin(phi);

      const x0 = rad * cPhi;
      const y0 = rad * sPhi;
      const z0 = scaleR * (0.28 * lobeSin + 0.11 * Math.cos(2 * u - simTime * 0.75));

      const twist = 1.5 * u - twistPhase;
      const halfW = scaleR * (0.26 + 0.08 * lobeCos);
      const cTw = Math.cos(twist);
      const sTw = Math.sin(twist);
      const pleat = Math.sin(v * Math.PI * 1.5 + u * 3) * scaleR * 0.022 * cur.pleatScale;

      const px = x0 + v * halfW * (cPhi * cTw - sPhi * 0.18 * sTw);
      const py = y0 + v * halfW * (sPhi * cTw + cPhi * 0.18 * sTw);
      const pz = z0 + v * halfW * sTw + pleat;

      const x1 = px * cosY + pz * sinY;
      const z1 = -px * sinY + pz * cosY;
      const y2 = py * cosX - z1 * sinX;
      const z2 = py * sinX + z1 * cosX;

      const fov = scaleR * 3.7;
      const persp = fov / Math.max(40, fov + z2);
      return { x: cx + x1 * persp, y: cy + y2 * persp, z: z2 };
    }

    function renderManifoldOverlay(dtSec) {
      wireCtx.clearRect(0, 0, width, height);

      const alphaMod = (isDesktop ? 1.0 : 0.82) * (1 + brandGlow * 0.14);
      const scaleR = R * 1.02;
      const rScale = clamp(scaleR / 130, 1.0, 1.85);

      const tRotY = cur.tiltBiasY + Math.sin(simTime * 0.40) * 0.30 + pointer.nx * 0.52;
      const tRotX = cur.tiltBiasX + Math.cos(simTime * 0.30) * 0.14 - pointer.ny * 0.42;
      rotYSmooth = lerp(rotYSmooth, tRotY, 0.08);
      rotXSmooth = lerp(rotXSmooth, tRotX, 0.08);

      const cosX = Math.cos(rotXSmooth);
      const sinX = Math.sin(rotXSmooth);
      const cosY = Math.cos(rotYSmooth);
      const sinY = Math.sin(rotYSmooth);

      // Whisper-soft atmospheric Gemini prism aura (sky-blue main aura + subtle warm coral-amber lobe glow)
      const blueAura = wireCtx.createRadialGradient(
        cx - scaleR * 0.12,
        cy + scaleR * 0.08,
        0,
        cx,
        cy,
        scaleR * 1.48
      );
      blueAura.addColorStop(0, 'rgba(110, 180, 255, ' + (0.068 * alphaMod).toFixed(3) + ')');
      blueAura.addColorStop(0.55, 'rgba(90, 160, 255, ' + (0.024 * alphaMod).toFixed(3) + ')');
      blueAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      wireCtx.fillStyle = blueAura;
      wireCtx.fillRect(0, 0, width, height);

      const warmAura = wireCtx.createRadialGradient(
        cx + scaleR * 0.44,
        cy - scaleR * 0.36,
        0,
        cx + scaleR * 0.38,
        cy - scaleR * 0.30,
        scaleR * 0.95
      );
      warmAura.addColorStop(0, 'rgba(255, 118, 82, ' + (0.052 * alphaMod).toFixed(3) + ')');
      warmAura.addColorStop(0.55, 'rgba(180, 130, 255, ' + (0.018 * alphaMod).toFixed(3) + ')');
      warmAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      wireCtx.fillStyle = warmAura;
      wireCtx.fillRect(0, 0, width, height);

      // Single whisper-thin outer contour ring (delicate ice-blue tint, zero central crosshair!)
      wireCtx.strokeStyle = 'rgba(168, 212, 255, ' + (0.10 * alphaMod).toFixed(3) + ')';
      wireCtx.lineWidth = isDesktop ? 0.68 : 0.55;
      wireCtx.beginPath();
      wireCtx.arc(cx, cy, scaleR * 1.15, 0, TAU);
      wireCtx.stroke();

      const STRANDS = 68;
      const U_STEPS = 168;
      const grid = new Array(STRANDS);
      for (let j = 0; j < STRANDS; j++) {
        const v = (j / (STRANDS - 1)) * 2 - 1;
        const row = new Array(U_STEPS + 1);
        for (let i = 0; i <= U_STEPS; i++) {
          row[i] = evalManifold3D((i / U_STEPS) * TAU, v, scaleR, cosX, sinX, cosY, sinY);
        }
        grid[j] = row;
      }

      wireCtx.save();
      wireCtx.globalCompositeOperation = 'lighter';

      // Cross-geodesic prism silk ribs
      wireCtx.lineWidth = isDesktop ? 0.66 : 0.52;
      for (let i = 0; i < U_STEPS; i += 4) {
        const uMid = (i / U_STEPS) * TAU;
        const midPt = grid[STRANDS >> 1][i];
        const dn = clamp((scaleR * 0.7 - midPt.z) / (scaleR * 1.4), 0, 1);
        const rgb = sampleGeminiPrismRGB(uMid, 0, dn, false);
        wireCtx.strokeStyle =
          'rgba(' + rgb + ', ' + (lerp(0.042, 0.18, dn) * alphaMod).toFixed(3) + ')';
        wireCtx.beginPath();
        for (let j = 0; j < STRANDS; j += 2) {
          const pt = grid[j][i];
          if (j === 0) wireCtx.moveTo(pt.x, pt.y);
          else wireCtx.lineTo(pt.x, pt.y);
        }
        wireCtx.stroke();
      }

      // 68 Gemini Dichroic Prism Silk Longitudinal Splines
      const SEG_LEN = 5;
      const wMult = Math.sqrt(rScale) * (isDesktop ? 1.0 : 0.85);
      for (let j = 0; j < STRANDS; j++) {
        const vNorm = (j / (STRANDS - 1)) * 2 - 1;
        const vAbs = Math.abs(vNorm);
        const isRim = j === 0 || j === STRANDS - 1;
        const eb = Math.pow(vAbs, 1.85);
        wireCtx.lineWidth = isRim
          ? isDesktop
            ? 1.46
            : 1.15
          : lerp(0.72, 1.15, eb) * clamp(wMult, 0.85, 1.18);
        const row = grid[j];
        for (let i = 0; i < U_STEPS; i += SEG_LEN) {
          const end = Math.min(U_STEPS, i + SEG_LEN);
          const midIdx = (i + end) >> 1;
          const mid = row[midIdx];
          const uMid = (midIdx / U_STEPS) * TAU;
          const dn = clamp((scaleR * 0.72 - mid.z) / (scaleR * 1.44), 0, 1);
          const rgb = sampleGeminiPrismRGB(uMid, vNorm, dn, isRim);
          const a =
            (isRim
              ? lerp(0.19, 0.74, dn)
              : lerp(0.056, 0.25 + eb * 0.19, Math.pow(dn, 1.3))) * alphaMod;
          wireCtx.strokeStyle = 'rgba(' + rgb + ', ' + clamp(a, 0, 0.94).toFixed(3) + ')';
          wireCtx.beginPath();
          wireCtx.moveTo(row[i].x, row[i].y);
          for (let s = i + 1; s <= end; s++) wireCtx.lineTo(row[s].x, row[s].y);
          wireCtx.stroke();
        }
      }

      // 240 Prism-Refracted Gliding Micro-Photons
      wireCtx.lineCap = 'round';
      wireCtx.lineWidth = isDesktop ? 1.12 : 0.92;
      for (let k = 0; k < manifoldPhotons.length; k++) {
        const ph = manifoldPhotons[k];
        ph.u = (ph.u + ph.spd * dtSec + TAU) % TAU;
        const p0 = evalManifold3D(ph.u, ph.v, scaleR, cosX, sinX, cosY, sinY);
        const p1 = evalManifold3D(ph.u + ph.len, ph.v, scaleR, cosX, sinX, cosY, sinY);
        const dn = clamp((scaleR * 0.72 - p0.z) / (scaleR * 1.44), 0, 1);
        const rgb = sampleGeminiPrismRGB(ph.u, ph.v, clamp(dn + 0.18, 0, 1), true);
        wireCtx.strokeStyle =
          'rgba(' +
          rgb +
          ', ' +
          clamp(lerp(0.08, 0.84, dn * dn) * alphaMod, 0, 0.96).toFixed(3) +
          ')';
        wireCtx.beginPath();
        wireCtx.moveTo(p0.x, p0.y);
        wireCtx.lineTo(p1.x, p1.y);
        wireCtx.stroke();
      }

      wireCtx.restore();
      drawCornerRegistrationAndTelemetry(0, 0);
    }

    /* ========================================================================
       ENGINE 2 ('split'): 悬停裂光 Y (45° CLEAVAGE + LUMINOUS APERTURE BEAM)
       ======================================================================== */
    function traceChamferedBlade(ctx, ax, ay, bx, by, halfW, innerBevel) {
      const ux = bx - ax;
      const uy = by - ay;
      const len = Math.hypot(ux, uy) || 1;
      const dx = ux / len;
      const dy = uy / len;
      const nx = -dy;
      const ny = dx;

      const skew = halfW * innerBevel;
      const tipW = halfW * 0.70;

      ctx.moveTo(ax + nx * halfW + dx * skew, ay + ny * halfW + dy * skew);
      ctx.lineTo(bx + nx * tipW - dx * halfW * 0.42, by + ny * tipW - dy * halfW * 0.42);
      ctx.lineTo(bx + dx * halfW * 0.48, by + dy * halfW * 0.48);
      ctx.lineTo(bx - nx * tipW - dx * halfW * 0.42, by - ny * tipW - dy * halfW * 0.42);
      ctx.lineTo(ax - nx * halfW - dx * skew, ay - ny * halfW - dy * skew);
      ctx.closePath();
    }

    function traceMiteredChevron(ctx, urX, urY, jx, jy, stX, stY, halfW) {
      const u1xRaw = urX - jx;
      const u1yRaw = urY - jy;
      const l1 = Math.hypot(u1xRaw, u1yRaw) || 1;
      const u1x = u1xRaw / l1;
      const u1y = u1yRaw / l1;
      const n1Lx = u1y;
      const n1Ly = -u1x;
      const n1Rx = -u1y;
      const n1Ry = u1x;

      const u2xRaw = stX - jx;
      const u2yRaw = stY - jy;
      const l2 = Math.hypot(u2xRaw, u2yRaw) || 1;
      const u2x = u2xRaw / l2;
      const u2y = u2yRaw / l2;
      const n2Lx = -u2y;
      const n2Ly = u2x;
      const n2Rx = u2y;
      const n2Ry = -u2x;

      let mLx = n1Lx + n2Lx;
      let mLy = n1Ly + n2Ly;
      const mLLen = Math.hypot(mLx, mLy) || 1;
      mLx /= mLLen;
      mLy /= mLLen;
      const miterScaleL = halfW / Math.max(0.35, mLx * n2Lx + mLy * n2Ly);

      let mRx = n1Rx + n2Rx;
      let mRy = n1Ry + n2Ry;
      const mRLen = Math.hypot(mRx, mRy) || 1;
      mRx /= mRLen;
      mRy /= mRLen;
      const miterScaleR = halfW / Math.max(0.35, mRx * n2Rx + mRy * n2Ry);

      const tipW = halfW * 0.72;

      ctx.moveTo(urX + u1x * halfW * 0.45, urY + u1y * halfW * 0.45);
      ctx.lineTo(urX + n1Lx * tipW - u1x * halfW * 0.4, urY + n1Ly * tipW - u1y * halfW * 0.4);
      ctx.lineTo(jx + mLx * miterScaleL, jy + mLy * miterScaleL);
      ctx.lineTo(stX + n2Lx * tipW - u2x * halfW * 0.4, stY + n2Ly * tipW - u2y * halfW * 0.4);
      ctx.lineTo(stX + u2x * halfW * 0.45, stY + u2y * halfW * 0.45);
      ctx.lineTo(stX + n2Rx * tipW - u2x * halfW * 0.4, stY + n2Ry * tipW - u2y * halfW * 0.4);
      ctx.lineTo(jx + mRx * miterScaleR, jy + mRy * miterScaleR);
      ctx.lineTo(urX + n1Rx * tipW - u1x * halfW * 0.4, urY + n1Ry * tipW - u1y * halfW * 0.4);
      ctx.closePath();
    }

    const canyonPhotons = [];
    for (let i = 0; i < 14; i++) {
      canyonPhotons.push({
        phase: i / 14,
        lane: (Math.random() * 2 - 1) * 0.62,
        spd: 0.55 + (i % 4) * 0.16
      });
    }

    function renderSplitOverlay() {
      wireCtx.clearRect(0, 0, width, height);

      const alphaMod = isDesktop ? 1.0 : 0.72;
      const ox = cx + pointer.nx * 3.0;
      const oy = cy + pointer.ny * 3.0;

      const breath = reducedMotion ? 0 : Math.sin(simTime * 1.15) * 1.4;
      const maxCleavePx = Math.max(15, R * 0.12);
      const shiftPx = breath + splitProgress * maxCleavePx;
      const spVis = clamp(splitProgress, 0, 1.15);

      const cxA = ox - INV_SQRT2 * shiftPx;
      const cyA = oy - INV_SQRT2 * shiftPx;
      const cxB = ox + INV_SQRT2 * shiftPx;
      const cyB = oy + INV_SQRT2 * shiftPx;

      const ringR = R;
      const innerR = Math.max(20, ringR - Math.max(8, ringR * 0.046));
      const gapHalf = 0.135;
      const halfSpan = HALF_PI - gapHalf;

      const startA = -Math.PI * 0.75 - halfSpan;
      const endA = -Math.PI * 0.75 + halfSpan;
      const startB = Math.PI * 0.25 - halfSpan;
      const endB = Math.PI * 0.25 + halfSpan;

      const angUL = (-130 * Math.PI) / 180;
      const angUR = (-49 * Math.PI) / 180;
      const bladeW = Math.max(4.2, ringR * 0.042);

      const ulAx = cxA + Math.cos(angUL) * (ringR * 0.135);
      const ulAy = cyA + Math.sin(angUL) * (ringR * 0.135);
      const ulBx = cxA + Math.cos(angUL) * (ringR * 0.76);
      const ulBy = cyA + Math.sin(angUL) * (ringR * 0.76);

      const jx = cxB + ringR * 0.016;
      const jy = cyB + ringR * 0.036;
      const urBx = jx + Math.cos(angUR) * (ringR * 0.78);
      const urBy = jy + Math.sin(angUR) * (ringR * 0.78);
      const stBx = jx;
      const stBy = jy + ringR * 0.76;

      wireCtx.lineCap = 'butt';
      wireCtx.lineJoin = 'miter';
      wireCtx.lineWidth = 1;

      if (spVis > 0.03) {
        const revA = clamp(spVis, 0, 1) * alphaMod;
        wireCtx.save();
        wireCtx.globalCompositeOperation = 'lighter';
        wireCtx.translate(ox, oy);
        wireCtx.rotate(-Math.PI * 0.25);

        const beamHalfLen = ringR * 1.24;
        const beamHalfW = Math.max(6, shiftPx * 1.05);

        const slitGrad = wireCtx.createLinearGradient(0, -beamHalfW, 0, beamHalfW);
        slitGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        slitGrad.addColorStop(0.32, 'rgba(255, 255, 255, ' + (0.075 * revA).toFixed(3) + ')');
        slitGrad.addColorStop(0.5, 'rgba(255, 255, 255, ' + (0.22 * revA).toFixed(3) + ')');
        slitGrad.addColorStop(0.68, 'rgba(255, 255, 255, ' + (0.075 * revA).toFixed(3) + ')');
        slitGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        wireCtx.fillStyle = slitGrad;
        wireCtx.fillRect(-ringR * 1.02, -beamHalfW, ringR * 2.04, beamHalfW * 2);

        const singFlare = wireCtx.createRadialGradient(0, 0, 0, 0, 0, ringR * 0.55);
        singFlare.addColorStop(0, 'rgba(255, 255, 255, ' + (0.24 * revA).toFixed(3) + ')');
        singFlare.addColorStop(0.45, 'rgba(255, 255, 255, ' + (0.07 * revA).toFixed(3) + ')');
        singFlare.addColorStop(1, 'rgba(255, 255, 255, 0)');
        wireCtx.fillStyle = singFlare;
        wireCtx.beginPath();
        wireCtx.arc(0, 0, ringR * 0.55, 0, TAU);
        wireCtx.fill();

        for (let m = 0; m < canyonPhotons.length; m++) {
          const cp = canyonPhotons[m];
          const prog = (cp.phase + simTime * cp.spd) % 1;
          const px = lerp(-beamHalfLen * 0.92, beamHalfLen * 0.96, prog);
          const py = cp.lane * Math.max(3, shiftPx * 0.68);
          const env = Math.sin(prog * Math.PI);
          const pa = env * 0.88 * revA;

          const tailLen = 14 + cp.spd * 12;
          const pGrad = wireCtx.createLinearGradient(px - tailLen, py, px, py);
          pGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
          pGrad.addColorStop(1, 'rgba(255, 255, 255, ' + pa.toFixed(3) + ')');
          wireCtx.strokeStyle = pGrad;
          wireCtx.lineWidth = 1.1;
          wireCtx.beginPath();
          wireCtx.moveTo(px - tailLen, py);
          wireCtx.lineTo(px, py);
          wireCtx.stroke();

          wireCtx.fillStyle = 'rgba(255, 255, 255, ' + clamp(pa * 1.15, 0, 0.98).toFixed(3) + ')';
          wireCtx.fillRect(px - 1.4, py - 1.4, 2.8, 2.8);
        }

        wireCtx.restore();
      }

      const baseSpacing = Math.max(5.5, ringR * 0.056);
      for (let i = 0; i < 7; i++) {
        const wave = Math.sin(simTime * 0.95 - i * 0.42) * 1.3;
        const arcR = ringR + (i + 1) * baseSpacing + wave;
        const centerAng = -Math.PI * 0.76 + Math.sin(simTime * 0.52 + i * 0.35) * 0.02;
        const halfSweep = Math.max(0.42, 1.24 - i * 0.105);
        const arcAlpha = (lerp(0.30, 0.065, i / 6) + spVis * 0.07 * (1 - i / 7)) * alphaMod;

        wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + arcAlpha.toFixed(3) + ')';
        wireCtx.beginPath();
        wireCtx.arc(cxA, cyA, arcR, centerAng - halfSweep, centerAng + halfSweep);
        wireCtx.stroke();
      }

      const primaryA = clamp((0.46 + spVis * 0.34) * alphaMod, 0, 0.96);
      const innerA = clamp((0.18 + spVis * 0.16) * alphaMod, 0, 0.86);

      wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + primaryA.toFixed(3) + ')';
      wireCtx.beginPath();
      wireCtx.arc(cxA, cyA, ringR, startA, endA);
      wireCtx.moveTo(cxB + Math.cos(startB) * ringR, cyB + Math.sin(startB) * ringR);
      wireCtx.arc(cxB, cyB, ringR, startB, endB);

      traceChamferedBlade(wireCtx, ulAx, ulAy, ulBx, ulBy, bladeW, 0.088);
      traceMiteredChevron(wireCtx, urBx, urBy, jx, jy, stBx, stBy, bladeW);
      wireCtx.stroke();

      wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + innerA.toFixed(3) + ')';
      wireCtx.beginPath();
      wireCtx.arc(cxA, cyA, innerR, startA + 0.03, endA - 0.03);
      wireCtx.moveTo(cxB + Math.cos(startB + 0.03) * innerR, cyB + Math.sin(startB + 0.03) * innerR);
      wireCtx.arc(cxB, cyB, innerR, startB + 0.03, endB - 0.03);

      wireCtx.moveTo(cxA + Math.cos(startA) * innerR, cyA + Math.sin(startA) * innerR);
      wireCtx.lineTo(cxA + Math.cos(startA) * ringR, cyA + Math.sin(startA) * ringR);
      wireCtx.moveTo(cxA + Math.cos(endA) * innerR, cyA + Math.sin(endA) * innerR);
      wireCtx.lineTo(cxA + Math.cos(endA) * ringR, cyA + Math.sin(endA) * ringR);

      wireCtx.moveTo(cxB + Math.cos(startB) * innerR, cyB + Math.sin(startB) * innerR);
      wireCtx.lineTo(cxB + Math.cos(startB) * ringR, cyB + Math.sin(startB) * ringR);
      wireCtx.moveTo(cxB + Math.cos(endB) * innerR, cyB + Math.sin(endB) * innerR);
      wireCtx.lineTo(cxB + Math.cos(endB) * ringR, cyB + Math.sin(endB) * ringR);

      wireCtx.moveTo(ulAx, ulAy);
      wireCtx.lineTo(cxA + Math.cos(angUL) * (ringR * 0.88), cyA + Math.sin(angUL) * (ringR * 0.88));
      wireCtx.moveTo(jx, jy);
      wireCtx.lineTo(jx + Math.cos(angUR) * (ringR * 0.89), jy + Math.sin(angUR) * (ringR * 0.89));
      wireCtx.moveTo(jx, jy);
      wireCtx.lineTo(jx, jy + ringR * 0.88);
      wireCtx.stroke();

      wireCtx.strokeStyle =
        'rgba(255, 255, 255, ' + clamp((0.34 + spVis * 0.30) * alphaMod, 0, 0.92).toFixed(3) + ')';
      drawNodeSquare(wireCtx, ulBx, ulBy, 4);
      drawNodeSquare(wireCtx, urBx, urBy, 4);
      drawNodeSquare(wireCtx, stBx, stBy, 4);
      drawNodeSquare(wireCtx, jx, jy, 5);

      const slashReach = ringR * 1.22;
      const lx0 = ox - INV_SQRT2 * slashReach;
      const ly0 = oy + INV_SQRT2 * slashReach;
      const lx1 = ox + INV_SQRT2 * slashReach;
      const ly1 = oy - INV_SQRT2 * slashReach;

      const laserGrad = wireCtx.createLinearGradient(lx0, ly0, lx1, ly1);
      const baseLaserA = (0.16 + spVis * 0.78) * alphaMod;
      laserGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      laserGrad.addColorStop(0.16, 'rgba(255, 255, 255, ' + (baseLaserA * 0.45).toFixed(3) + ')');
      laserGrad.addColorStop(0.5, 'rgba(255, 255, 255, ' + clamp(baseLaserA, 0, 0.96).toFixed(3) + ')');
      laserGrad.addColorStop(0.84, 'rgba(255, 255, 255, ' + (baseLaserA * 0.45).toFixed(3) + ')');
      laserGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      wireCtx.strokeStyle = laserGrad;
      wireCtx.lineWidth = spVis > 0.25 ? 1.25 : 1.0;
      wireCtx.beginPath();
      wireCtx.moveTo(lx0, ly0);
      wireCtx.lineTo(lx1, ly1);
      wireCtx.stroke();
      wireCtx.lineWidth = 1;

      if (spVis > 0.04) {
        const revA = clamp(spVis, 0, 1) * alphaMod;
        const rulerRange = ringR * 0.92;
        const rulerStep = Math.max(12, Math.round(ringR * 0.085));
        wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + (0.46 * revA).toFixed(3) + ')';
        wireCtx.beginPath();
        let tickIdx = 0;
        for (let s = -rulerRange; s <= rulerRange; s += rulerStep) {
          tickIdx++;
          if (Math.abs(s) < rulerStep * 0.8) continue;
          const px = ox + INV_SQRT2 * s;
          const py = oy - INV_SQRT2 * s;
          const tHalf =
            tickIdx % 2 === 0 ? 5.4 * clamp(spVis, 0.3, 1) : 2.7 * clamp(spVis, 0.3, 1);
          wireCtx.moveTo(px - INV_SQRT2 * tHalf, py - INV_SQRT2 * tHalf);
          wireCtx.lineTo(px + INV_SQRT2 * tHalf, py + INV_SQRT2 * tHalf);
        }
        wireCtx.stroke();

        const sightR = 6 + 7 * clamp(spVis, 0, 1);
        wireCtx.save();
        wireCtx.translate(ox, oy);

        wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + (0.82 * revA).toFixed(3) + ')';
        wireCtx.beginPath();
        wireCtx.arc(0, 0, sightR, 0, TAU);
        wireCtx.stroke();

        wireCtx.rotate(-Math.PI * 0.25);
        const dBox = sightR * 0.62;
        wireCtx.strokeRect(-dBox, -dBox, dBox * 2, dBox * 2);

        const calSpan = Math.max(sightR + 3, shiftPx * 0.92);
        wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + (0.56 * revA).toFixed(3) + ')';
        wireCtx.beginPath();
        wireCtx.moveTo(0, -sightR - 2);
        wireCtx.lineTo(0, -calSpan);
        wireCtx.moveTo(-4, -calSpan);
        wireCtx.lineTo(4, -calSpan);

        wireCtx.moveTo(0, sightR + 2);
        wireCtx.lineTo(0, calSpan);
        wireCtx.moveTo(-4, calSpan);
        wireCtx.lineTo(4, calSpan);
        wireCtx.stroke();

        wireCtx.fillStyle = 'rgba(255, 255, 255, ' + (0.96 * revA).toFixed(3) + ')';
        wireCtx.fillRect(-1.7, -1.7, 3.4, 3.4);
        wireCtx.restore();

        if (ringR >= 95 && spVis > 0.45) {
          wireCtx.font =
            '9px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
          wireCtx.textAlign = 'right';
          wireCtx.textBaseline = 'middle';
          wireCtx.fillStyle = 'rgba(255, 255, 255, ' + (0.62 * revA).toFixed(3) + ')';
          const gapMm = (shiftPx * 2).toFixed(1);
          wireCtx.fillText(
            'LUMEN Δ ' + gapMm + 'px // 45.0°',
            ox + INV_SQRT2 * (ringR * 0.38) - Math.max(18, shiftPx * 0.95),
            oy - INV_SQRT2 * (ringR * 0.38) - Math.max(14, shiftPx * 0.85)
          );
        }
      }

      drawCornerRegistrationAndTelemetry(0, 0);
    }

    /* ========================================================================
       ENGINE 3 ('chrono'): 时计指针 Y (RETAINED HOROLOGICAL ARCHIVE)
       ======================================================================== */
    function renderChronoOverlay(sweepRad, clockDeg, lockGlow) {
      wireCtx.clearRect(0, 0, width, height);

      const alphaMod = isDesktop ? 1.0 : 0.72;
      const ox = cx + pointer.nx * 3.0;
      const oy = cy + pointer.ny * 3.0;
      const dialR = R;
      const innerR = Math.max(20, dialR - Math.max(7, dialR * 0.046));
      const gapHalf = 0.132;
      const halfSpan = HALF_PI - gapHalf;

      const startA = -Math.PI * 0.75 - halfSpan;
      const endA = -Math.PI * 0.75 + halfSpan;
      const startB = Math.PI * 0.25 - halfSpan;
      const endB = Math.PI * 0.25 + halfSpan;

      wireCtx.lineCap = 'butt';
      wireCtx.lineJoin = 'miter';
      wireCtx.lineWidth = 1;

      const baseSpacing = Math.max(5.5, dialR * 0.056);
      for (let i = 0; i < 7; i++) {
        const wave = Math.sin(simTime * 0.92 - i * 0.40) * 1.3;
        const arcR = dialR + (i + 1) * baseSpacing + wave;
        const midA = -Math.PI * 0.76 + Math.sin(simTime * 0.50 + i * 0.35) * 0.018;
        const sweep = Math.max(0.42, 1.22 - i * 0.105);
        const aVal = (lerp(0.30, 0.065, i / 6) + lockGlow * 0.06 * (1 - i / 7)) * alphaMod;

        wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + aVal.toFixed(3) + ')';
        wireCtx.beginPath();
        wireCtx.arc(ox, oy, arcR, midA - sweep, midA + sweep);
        wireCtx.stroke();
      }

      const ringAlpha = (0.42 + lockGlow * 0.26) * alphaMod;
      const hairAlpha = (0.16 + lockGlow * 0.16) * alphaMod;

      wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + ringAlpha.toFixed(3) + ')';
      wireCtx.beginPath();
      wireCtx.arc(ox, oy, dialR, startA, endA);
      wireCtx.moveTo(ox + Math.cos(startB) * dialR, oy + Math.sin(startB) * dialR);
      wireCtx.arc(ox, oy, dialR, startB, endB);
      wireCtx.stroke();

      wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + hairAlpha.toFixed(3) + ')';
      wireCtx.beginPath();
      wireCtx.arc(ox, oy, innerR, startA + 0.025, endA - 0.025);
      wireCtx.moveTo(ox + Math.cos(startB + 0.025) * innerR, oy + Math.sin(startB + 0.025) * innerR);
      wireCtx.arc(ox, oy, innerR, startB + 0.025, endB - 0.025);

      const terms = [startA, endA, startB, endB];
      for (let t = 0; t < 4; t++) {
        const a = terms[t];
        wireCtx.moveTo(ox + Math.cos(a) * innerR, oy + Math.sin(a) * innerR);
        wireCtx.lineTo(ox + Math.cos(a) * dialR, oy + Math.sin(a) * dialR);
      }

      const slashR = dialR * 1.12;
      wireCtx.moveTo(ox - INV_SQRT2 * slashR, oy + INV_SQRT2 * slashR);
      wireCtx.lineTo(ox + INV_SQRT2 * slashR, oy - INV_SQRT2 * slashR);
      wireCtx.stroke();

      for (let k = 0; k < 60; k++) {
        const tickRad = (k / 60) * TAU - HALF_PI;
        const isMajor = k % 5 === 0;
        const tickLen = isMajor ? Math.max(5.5, dialR * 0.046) : Math.max(2.5, dialR * 0.023);
        const rOut = innerR - 1.5;
        const rIn = rOut - tickLen;

        const delta = ((sweepRad - tickRad) % TAU + TAU) % TAU;
        const passHighlight = delta < 0.42 ? (1 - delta / 0.42) * 0.34 : 0;
        const baseTickA = isMajor ? 0.30 : 0.14;
        const tAlpha = clamp(
          (baseTickA + passHighlight + lockGlow * (isMajor ? 0.24 : 0.12)) * alphaMod,
          0,
          0.90
        );

        wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + tAlpha.toFixed(3) + ')';
        wireCtx.beginPath();
        wireCtx.moveTo(ox + Math.cos(tickRad) * rIn, oy + Math.sin(tickRad) * rIn);
        wireCtx.lineTo(ox + Math.cos(tickRad) * rOut, oy + Math.sin(tickRad) * rOut);
        wireCtx.stroke();
      }

      const vernierSpan = 0.52;
      const vernierSegs = 18;
      const vRadiusOuter = innerR - 0.5;
      const vRadiusInner = dialR * 0.58;
      for (let s = 0; s < vernierSegs; s++) {
        const f0 = s / vernierSegs;
        const f1 = (s + 1) / vernierSegs;
        const a0 = sweepRad - vernierSpan * (1 - f0);
        const a1 = sweepRad - vernierSpan * (1 - f1);
        const segAlpha = f1 * f1 * 0.36 * alphaMod;

        wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + segAlpha.toFixed(3) + ')';
        wireCtx.beginPath();
        wireCtx.arc(ox, oy, vRadiusOuter, a0, a1);
        wireCtx.stroke();

        if (s > 6) {
          wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + (segAlpha * 0.42).toFixed(3) + ')';
          wireCtx.beginPath();
          wireCtx.arc(ox, oy, vRadiusInner, a0, a1);
          wireCtx.stroke();
        }
      }

      wireCtx.strokeStyle =
        'rgba(255, 255, 255, ' + ((0.20 + lockGlow * 0.45) * alphaMod).toFixed(3) + ')';
      wireCtx.beginPath();
      wireCtx.arc(ox, oy, dialR * 0.83, ANG_130_HOME - 0.055, ANG_130_HOME + 0.055);
      wireCtx.stroke();

      const halfWFixed = Math.max(4.0, dialR * 0.039);
      const halfWSweep = Math.max(3.5, dialR * 0.034);

      const stAx = ox;
      const stAy = oy + dialR * 0.085;
      const stBx = ox;
      const stBy = oy + dialR * 0.75;

      const c1030 = Math.cos(ANG_1030_ANCHOR);
      const s1030 = Math.sin(ANG_1030_ANCHOR);
      const ulAx = ox + c1030 * (dialR * 0.125);
      const ulAy = oy + s1030 * (dialR * 0.125);
      const ulBx = ox + c1030 * (dialR * 0.68);
      const ulBy = oy + s1030 * (dialR * 0.68);

      const cSw = Math.cos(sweepRad);
      const sSw = Math.sin(sweepRad);
      const swAx = ox + cSw * (dialR * 0.085);
      const swAy = oy + sSw * (dialR * 0.085);
      const swBx = ox + cSw * (dialR * 0.81);
      const swBy = oy + sSw * (dialR * 0.81);

      const fixedAlpha = (0.44 + lockGlow * 0.40) * alphaMod;
      const anchorAlpha = clamp(
        (0.44 + Math.sin(simTime * 1.8) * 0.04 + lockGlow * 0.40) * alphaMod,
        0.25,
        0.92
      );
      const sweepAlpha = (0.62 + lockGlow * 0.28) * alphaMod;

      wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + fixedAlpha.toFixed(3) + ')';
      wireCtx.beginPath();
      traceChamferedBlade(wireCtx, stAx, stAy, stBx, stBy, halfWFixed, 0.0);
      wireCtx.stroke();

      wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + anchorAlpha.toFixed(3) + ')';
      wireCtx.beginPath();
      traceChamferedBlade(wireCtx, ulAx, ulAy, ulBx, ulBy, halfWFixed, 0.12);
      wireCtx.stroke();

      wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + sweepAlpha.toFixed(3) + ')';
      wireCtx.beginPath();
      traceChamferedBlade(wireCtx, swAx, swAy, swBx, swBy, halfWSweep, 0.0);
      wireCtx.stroke();

      wireCtx.strokeStyle =
        'rgba(255, 255, 255, ' + ((0.18 + lockGlow * 0.22) * alphaMod).toFixed(3) + ')';
      wireCtx.beginPath();
      wireCtx.moveTo(ox, stAy);
      wireCtx.lineTo(ox, oy + dialR * 0.88);
      wireCtx.moveTo(ulAx, ulAy);
      wireCtx.lineTo(ox + c1030 * (dialR * 0.80), oy + s1030 * (dialR * 0.80));
      wireCtx.stroke();

      wireCtx.strokeStyle =
        'rgba(255, 255, 255, ' + ((0.44 + lockGlow * 0.38) * alphaMod).toFixed(3) + ')';
      wireCtx.beginPath();
      wireCtx.moveTo(ox + cSw * (dialR * 0.04), oy + sSw * (dialR * 0.04));
      wireCtx.lineTo(ox + cSw * (innerR - 1.5), oy + sSw * (innerR - 1.5));
      wireCtx.stroke();

      wireCtx.strokeStyle =
        'rgba(255, 255, 255, ' + ((0.32 + lockGlow * 0.36) * alphaMod).toFixed(3) + ')';
      drawNodeSquare(wireCtx, stBx, stBy, 4);
      drawNodeSquare(wireCtx, ulBx, ulBy, 4);
      wireCtx.strokeStyle =
        'rgba(255, 255, 255, ' + ((0.56 + lockGlow * 0.34) * alphaMod).toFixed(3) + ')';
      drawNodeSquare(wireCtx, swBx, swBy, 4);

      const outerHub = Math.max(9, Math.round(dialR * 0.082));
      const innerHub = Math.max(4, Math.round(outerHub * 0.44));
      wireCtx.fillStyle = '#000000';
      wireCtx.fillRect(ox - outerHub * 0.5, oy - outerHub * 0.5, outerHub, outerHub);

      wireCtx.strokeStyle =
        'rgba(255, 255, 255, ' + ((0.46 + lockGlow * 0.48) * alphaMod).toFixed(3) + ')';
      drawNodeSquare(wireCtx, ox, oy, outerHub);

      wireCtx.fillStyle =
        'rgba(255, 255, 255, ' + ((0.68 + lockGlow * 0.32) * alphaMod).toFixed(3) + ')';
      wireCtx.fillRect(ox - innerHub * 0.5, oy - innerHub * 0.5, innerHub, innerHub);

      if (lockGlow > 0.04) {
        const pulseR = outerHub * 0.8 + (1 - lockGlow) * dialR * 0.22;
        wireCtx.strokeStyle = 'rgba(255, 255, 255, ' + (lockGlow * 0.34 * alphaMod).toFixed(3) + ')';
        wireCtx.beginPath();
        wireCtx.arc(ox, oy, pulseR, 0, TAU);
        wireCtx.stroke();
      }

      drawCornerRegistrationAndTelemetry(clockDeg, lockGlow);
    }

    /* ========================================================================
       DISPATCH, LIFECYCLE & PUBLIC API (window.YoyantHero)
       ======================================================================== */
    function renderActiveWireframe(dtSec, sweepRad) {
      if (visualMode === 'split') {
        renderSplitOverlay();
      } else if (visualMode === 'chrono') {
        const clockDeg = radToClockDeg(sweepRad);
        const lockGlow = getChronoLockGlow(clockDeg);
        renderChronoOverlay(sweepRad, clockDeg, lockGlow);
      } else {
        renderManifoldOverlay(dtSec);
      }
    }

    function prestepSimulation(frameCount, snapToTarget) {
      if (snapToTarget) {
        interpolateDomain(1, true);
        rotXSmooth = cur.tiltBiasX;
        rotYSmooth = cur.tiltBiasY;
      }
      stepSplitSpring(1 / 60);
      syncMeteors(true);

      const sweepRad = getChronoSweepRad();
      for (let step = 0; step < frameCount; step++) {
        simTime += 1 / 60;
        twistPhase += (1 / 60) * cur.twistSpeed;
        stepMeteorShower(1.0, sweepRad);
      }
      renderActiveWireframe(1 / 60, sweepRad);
    }

    function handleResize() {
      const rect = heroEl.getBoundingClientRect();
      const nextW = Math.max(
        1,
        Math.round(rect.width || heroEl.clientWidth || window.innerWidth || 1280)
      );
      const nextH = Math.max(
        1,
        Math.round(rect.height || heroEl.clientHeight || window.innerHeight || 800)
      );
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

      const sizeChanged =
        Math.abs(nextW - width) > 1 ||
        Math.abs(nextH - height) > 1 ||
        Math.abs(nextDpr - dpr) > 0.01;

      width = nextW;
      height = nextH;
      dpr = nextDpr;
      isDesktop = width >= 900;
      isMobile = width < 768;

      if (headerEl) {
        headerInset = Math.max(56, Math.round(headerEl.getBoundingClientRect().height || 68));
      } else {
        headerInset = 68;
      }

      if (bottomBarEl) {
        const bRect = bottomBarEl.getBoundingClientRect();
        const relBottom = rect.bottom - bRect.top;
        bottomInset = clamp(
          Math.round(relBottom || bRect.height + 24),
          72,
          Math.round(height * 0.36)
        );
      } else {
        bottomInset = 104;
      }

      if (isDesktop) {
        const usableH = Math.max(320, height - headerInset - bottomInset);
        cx = width * 0.71;
        cy = headerInset + usableH * 0.49;
        R = Math.min(width * 0.205, usableH * 0.365);
      } else {
        cx = width * 0.63;
        cy = height * 0.36;
        R = Math.min(width, height) * 0.255;
      }

      if (sizeChanged || flowCanvas.width === 0) {
        flowCanvas.width = Math.round(width * dpr);
        flowCanvas.height = Math.round(height * dpr);
        wireCanvas.width = Math.round(width * dpr);
        wireCanvas.height = Math.round(height * dpr);

        flowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        wireCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        prestepSimulation(reducedMotion ? 20 : 12, reducedMotion);
      }
    }

    function tick(nowMs) {
      rafId = 0;
      if (reducedMotion || !isHeroVisible || document.hidden) {
        return;
      }

      if (!lastTimeMs) {
        lastTimeMs = nowMs;
      }
      const rawDtMs = nowMs - lastTimeMs;
      lastTimeMs = nowMs;

      const dtSec = clamp(rawDtMs / 1000, 0.004, 0.05);
      const dtScale = clamp(dtSec * 60, 0.25, 2.2);
      simTime += dtSec;

      interpolateDomain(dtSec, false);
      twistPhase += dtSec * cur.twistSpeed;
      stepSplitSpring(dtSec);

      if (manualChronoDeg === null) {
        chronoCycle = (chronoCycle + dtSec / Math.max(4, cur.chronoPeriod)) % 1;
      }

      const sweepRad = getChronoSweepRad();
      updatePointerKinematics();
      stepMeteorShower(dtScale, sweepRad);
      renderActiveWireframe(dtSec, sweepRad);

      rafId = window.requestAnimationFrame(tick);
    }

    function startLoop() {
      if (reducedMotion || !isHeroVisible || document.hidden || rafId) {
        return;
      }
      lastTimeMs = 0;
      rafId = window.requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTimeMs = 0;
    }

    function setVisualMode(nextMode) {
      if (nextMode !== 'manifold' && nextMode !== 'split' && nextMode !== 'chrono') {
        return visualMode;
      }
      const changed = visualMode !== nextMode;
      visualMode = nextMode;
      syncVisualSwitchButtons();

      if (changed && nextMode === 'chrono' && manualChronoDeg === null) {
        chronoCycle = 0;
      }
      if (changed && nextMode !== 'split') {
        splitClickPinned = false;
        if (navBrandEl && !navBrandHovered) {
          navBrandEl.style.setProperty('--split', '0');
        }
      }

      if (reducedMotion) {
        prestepSimulation(20, true);
      } else {
        const sweepRad = getChronoSweepRad();
        stepMeteorShower(1.0, sweepRad);
        renderActiveWireframe(1 / 60, sweepRad);
        startLoop();
      }
      return visualMode;
    }

    document.addEventListener('click', function (ev) {
      const btn =
        ev.target && typeof ev.target.closest === 'function'
          ? ev.target.closest('[data-hero-visual]')
          : null;
      if (btn && btn.dataset.heroVisual) {
        setVisualMode(btn.dataset.heroVisual);
        return;
      }

      if (visualMode === 'split' && heroEl.contains(ev.target)) {
        const interactiveHit =
          ev.target &&
          typeof ev.target.closest === 'function' &&
          ev.target.closest('a, button, input, select, textarea, .hero-bottom');
        if (!interactiveHit) {
          const rect = heroEl.getBoundingClientRect();
          const lx = ev.clientX - rect.left;
          const ly = ev.clientY - rect.top;
          if (Math.hypot(lx - cx, ly - cy) <= R * 1.18) {
            splitClickPinned = !splitClickPinned;
            manualSplitOverride = null;
            if (reducedMotion) {
              stepSplitSpring(1 / 60);
              renderActiveWireframe(1 / 60, getChronoSweepRad());
            }
          }
        }
      }
    });

    window.YoyantHero = {
      setVisualMode: setVisualMode,
      getVisualMode: function () {
        return visualMode;
      },
      setSplitAmount: function (v) {
        if (v === null || v === undefined) {
          manualSplitOverride = null;
        } else {
          manualSplitOverride = clamp(Number(v), 0, 1);
          splitProgress = manualSplitOverride;
          splitVelocity = 0;
        }
        const sweepRad = getChronoSweepRad();
        if (reducedMotion) {
          prestepSimulation(18, true);
        } else {
          for (let s = 0; s < 10; s++) {
            simTime += 1 / 60;
            stepMeteorShower(1.0, sweepRad);
          }
          renderActiveWireframe(1 / 60, sweepRad);
        }
        return Number(splitProgress.toFixed(3));
      },
      getSplitAmount: function () {
        return Number(splitProgress.toFixed(3));
      },
      setChronoAngleDeg: function (deg) {
        if (deg === null || deg === undefined) {
          manualChronoDeg = null;
        } else {
          manualChronoDeg = ((Number(deg) % 360) + 360) % 360;
        }
        const sweepRad = getChronoSweepRad();
        renderActiveWireframe(1 / 60, sweepRad);
        return radToClockDeg(sweepRad);
      }
    };

    function activateDomain(btn) {
      if (!btn) return;
      const validKey = resolveDomainKey(btn.dataset.domain);

      for (let i = 0; i < domainBtns.length; i++) {
        const b = domainBtns[i];
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      }

      if (captionEl && typeof btn.dataset.caption === 'string') {
        captionEl.textContent = btn.dataset.caption;
      }

      activeDomain = validKey;
      targetPreset = DOMAIN_PRESETS[validKey];

      if (reducedMotion) {
        prestepSimulation(20, true);
      } else if (!rafId) {
        startLoop();
      }
    }

    for (let i = 0; i < domainBtns.length; i++) {
      const btn = domainBtns[i];
      btn.setAttribute('aria-pressed', btn.classList.contains('is-active') ? 'true' : 'false');

      btn.addEventListener('click', function () {
        activateDomain(btn);
      });

      btn.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
          ev.preventDefault();
          const dir = ev.key === 'ArrowRight' ? 1 : -1;
          const nextIdx = (i + dir + domainBtns.length) % domainBtns.length;
          const nextBtn = domainBtns[nextIdx];
          if (nextBtn) {
            nextBtn.focus();
            activateDomain(nextBtn);
          }
        }
      });
    }

    function onPointerMove(clientX, clientY) {
      const rect = heroEl.getBoundingClientRect();
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      const inside = lx >= 0 && lx <= rect.width && ly >= 0 && ly <= rect.height;

      pointer.inside = inside;
      if (!inside) {
        pointer.inEmblemZone = false;
        if (heroEl.style.cursor === 'pointer') heroEl.style.cursor = '';
        return;
      }

      const inEmblem =
        ly > headerInset &&
        ly < height - bottomInset &&
        Math.hypot(lx - cx, ly - cy) <= R * 1.16;

      if (pointer.inEmblemZone !== inEmblem) {
        pointer.inEmblemZone = inEmblem;
        if (visualMode === 'split') {
          heroEl.style.cursor = inEmblem ? 'pointer' : '';
          if (reducedMotion && manualSplitOverride === null) {
            stepSplitSpring(1 / 60);
            renderActiveWireframe(1 / 60, getChronoSweepRad());
          }
        }
      }

      if (!pointer.initialized) {
        pointer.x = lx;
        pointer.y = ly;
        pointer.sx = lx;
        pointer.sy = ly;
        pointer.initialized = true;
      } else {
        const dx = lx - pointer.x;
        const dy = ly - pointer.y;
        const moveDist = Math.hypot(dx, dy);
        if (moveDist > 0.5) {
          const cross = (lx - cx) * dy - (ly - cy) * dx;
          if (Math.abs(cross) > 8) {
            pointer.swirlDir = cross >= 0 ? 1 : -1;
          }
          pointer.energy = clamp(pointer.energy + moveDist * 0.025, 0, 1.0);
        }
        pointer.x = lx;
        pointer.y = ly;
      }
    }

    function handlePointerEvent(ev) {
      onPointerMove(ev.clientX, ev.clientY);
    }

    window.addEventListener('pointermove', handlePointerEvent, { passive: true });
    window.addEventListener('mousemove', handlePointerEvent, { passive: true });

    heroEl.addEventListener(
      'pointerleave',
      function () {
        pointer.inside = false;
        pointer.inEmblemZone = false;
        if (heroEl.style.cursor === 'pointer') heroEl.style.cursor = '';
      },
      { passive: true }
    );

    if (typeof window.ResizeObserver === 'function') {
      const ro = new window.ResizeObserver(function () {
        handleResize();
      });
      ro.observe(heroEl);
    }
    window.addEventListener('resize', handleResize, { passive: true });

    if (typeof window.IntersectionObserver === 'function') {
      const io = new window.IntersectionObserver(
        function (entries) {
          for (let i = 0; i < entries.length; i++) {
            if (entries[i].target === heroEl) {
              isHeroVisible = entries[i].isIntersecting;
              if (isHeroVisible) {
                startLoop();
              } else {
                stopLoop();
              }
            }
          }
        },
        { threshold: 0 }
      );
      io.observe(heroEl);
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    });

    function onMotionPreferenceChange(ev) {
      reducedMotion = Boolean(ev.matches);
      if (reducedMotion) {
        stopLoop();
        prestepSimulation(20, true);
      } else {
        startLoop();
      }
    }

    if (typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', onMotionPreferenceChange);
    } else if (typeof motionQuery.addListener === 'function') {
      motionQuery.addListener(onMotionPreferenceChange);
    }

    flowCanvas.width = 0;
    handleResize();

    if (!reducedMotion) {
      startLoop();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHeroFlow);
  } else {
    initHeroFlow();
  }
})();
