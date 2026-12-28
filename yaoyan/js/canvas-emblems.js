/* ==========================================================================
   YOYANT 远洋软件 — Secondary Generative 2D/3D Canvas Visualizations
   1. #services 4 Micro-Emblems (canvas.emblem-canvas[data-emblem])
   2. #topology-canvas 3D Rotating Fibonacci Tech Sphere + Auto-Cycling Spotlight
   3. #finale-canvas Monumental Sweeping Horizon Arc & 45° Split Tangent
   ========================================================================== */
(() => {
  'use strict';

  const GOLDEN_ANGLE_RAD = 2.399963229728653;
  const STATIC_REDUCED_T = 2.4;

  const TOPOLOGY_LABELS = [
    '3D 点云与网格解耦测量',
    '亚像素反投影与深度剖面',
    '方圆石光 · 一物一码 ERP',
    '免登录手写签名自动收权',
    '车间拆图三道开料硬门禁',
    '展厅小程序与双语直连官网',
    '46 屏跨境 B2B 供应链',
    'AI 角色情感伴聊引擎',
    'BLE / 串口工业硬件通信',
    '离线防重与私有化部署移交'
  ];

  const TOPOLOGY_TECH_TAGS = [
    'PLY / 3D MESH',
    'SUB-PX / MTD',
    'ERPNEXT V16',
    'SHA-256 LOCK',
    '3-GATE FLOW',
    'MP + SSR',
    '46 SCREENS',
    'LLM ENGINE',
    'BLE / UART',
    'OFFLINE / K8S'
  ];

  const FONT_MONO =
    '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  const FONT_SANS =
    '"MiSans", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif';

  const motionQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : { matches: false };

  let prefersReducedMotion = Boolean(motionQuery.matches);
  const controllers = [];

  function getDpr() {
    return Math.min(window.devicePixelRatio || 1, 2);
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutCubic(x) {
    const t = clamp(x, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  }

  function snap(v) {
    return Math.round(v) + 0.5;
  }

  function cubicBezierPoint(p0, c1, c2, p3, u) {
    const inv = 1 - u;
    const inv2 = inv * inv;
    const u2 = u * u;
    const b0 = inv2 * inv;
    const b1 = 3 * inv2 * u;
    const b2 = 3 * inv * u2;
    const b3 = u2 * u;
    return {
      x: b0 * p0.x + b1 * c1.x + b2 * c2.x + b3 * p3.x,
      y: b0 * p0.y + b1 * c1.y + b2 * c2.y + b3 * p3.y
    };
  }

  function drawSquarePacket(ctx, x, y, size = 5, withHalo = true) {
    const half = size / 2;
    if (withHalo) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(
        Math.round(x - half - 2),
        Math.round(y - half - 2),
        size + 4,
        size + 4
      );
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(x - half), Math.round(y - half), size, size);
  }

  function drawCornerTicks(ctx, w, h) {
    const pad = 7.5;
    const len = 5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(pad, pad + len);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad + len, pad);
    // Top-right
    ctx.moveTo(w - pad - len, pad);
    ctx.lineTo(w - pad, pad);
    ctx.lineTo(w - pad, pad + len);
    // Bottom-left
    ctx.moveTo(pad, h - pad - len);
    ctx.lineTo(pad, h - pad);
    ctx.lineTo(pad + len, h - pad);
    // Bottom-right
    ctx.moveTo(w - pad - len, h - pad);
    ctx.lineTo(w - pad, h - pad);
    ctx.lineTo(w - pad, h - pad - len);
    ctx.stroke();
  }

  /* ------------------------------------------------------------------------
     Shared Viewport & Visibility-Gated Loop Controller
     ------------------------------------------------------------------------ */
  function registerCanvasController(canvas, options) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const state = {
      canvas,
      ctx,
      isIntersecting: false,
      rafId: 0,
      lastTs: 0,
      elapsed: 0,
      hasEnteredOnce: false,
      enterPerfTime: 0,
      resize: options.resize,
      draw: options.draw,
      onEnter: options.onEnter || null
    };

    function renderStatic() {
      state.resize(canvas, ctx);
      state.draw(ctx, STATIC_REDUCED_T, true);
    }

    function tick(now) {
      state.rafId = 0;
      if (
        !state.isIntersecting ||
        document.visibilityState === 'hidden' ||
        prefersReducedMotion
      ) {
        return;
      }
      if (!state.lastTs) {
        state.lastTs = now;
      }
      const dt = Math.min((now - state.lastTs) / 1000, 0.08);
      state.lastTs = now;
      state.elapsed += dt;

      state.draw(ctx, state.elapsed, false, now);
      state.rafId = window.requestAnimationFrame(tick);
    }

    function syncPlayback() {
      if (prefersReducedMotion) {
        if (state.rafId) {
          window.cancelAnimationFrame(state.rafId);
          state.rafId = 0;
        }
        renderStatic();
        return;
      }

      const shouldRun =
        state.isIntersecting && document.visibilityState !== 'hidden';
      if (shouldRun && !state.rafId) {
        state.lastTs = 0;
        state.rafId = window.requestAnimationFrame(tick);
      } else if (!shouldRun && state.rafId) {
        window.cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
    }

    const initT =
      typeof options.initialT === 'number' ? options.initialT : STATIC_REDUCED_T;

    state.syncPlayback = syncPlayback;
    state.renderNow = () => {
      if (prefersReducedMotion) {
        state.draw(ctx, STATIC_REDUCED_T, true, performance.now());
      } else {
        state.draw(
          ctx,
          state.elapsed || initT,
          false,
          performance.now()
        );
      }
    };

    // Initial size + quiescent frame so canvas is never blank before scroll
    state.resize(canvas, ctx);
    state.draw(
      ctx,
      prefersReducedMotion ? STATIC_REDUCED_T : initT,
      prefersReducedMotion,
      performance.now()
    );

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            if (entry.target !== canvas) continue;
            state.isIntersecting = entry.isIntersecting;
            if (entry.isIntersecting && !state.hasEnteredOnce) {
              state.hasEnteredOnce = true;
              state.enterPerfTime = performance.now();
              if (state.onEnter) state.onEnter(state.enterPerfTime);
            }
          }
          syncPlayback();
        },
        { threshold: 0.01, rootMargin: '60px 0px 60px 0px' }
      );
      io.observe(canvas);
    } else {
      state.isIntersecting = true;
      state.hasEnteredOnce = true;
      state.enterPerfTime = performance.now();
      if (state.onEnter) state.onEnter(state.enterPerfTime);
      syncPlayback();
    }

    controllers.push(state);
    return state;
  }

  /* ------------------------------------------------------------------------
     1. Four Generative Service Micro-Emblems (240 x 148 logical space)
     ------------------------------------------------------------------------ */
  function resizeEmblemCanvas(canvas, ctx) {
    const LW = 240;
    const LH = 148;
    const dpr = getDpr();
    const bw = Math.round(LW * dpr);
    const bh = Math.round(LH * dpr);

    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }

    // Guard against CSS missing explicit width constraint when DPR > 1
    const rect = canvas.getBoundingClientRect();
    if (dpr > 1 && rect.width > 248) {
      canvas.style.width = '240px';
      canvas.style.maxWidth = '100%';
      canvas.style.height = 'auto';
      canvas.style.aspectRatio = '240 / 148';
    }

    ctx.setTransform(bw / LW, 0, 0, bh / LH, 0, 0);
  }

  // 01: data-emblem="app" — Dual vertical device wireframes + sensor circle + dotted Bézier packet & ripples
  function drawEmblemApp(ctx, t) {
    const W = 240;
    const H = 148;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);
    drawCornerTicks(ctx, W, H);

    // Subtle blueprint header tag
    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('01 // DUAL·BLE', 14, 13);

    // Device Wireframe A (iOS primary vertical frame)
    const d1 = { x: 20.5, y: 34.5, w: 38, h: 78 };
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = 1;
    ctx.strokeRect(d1.x, d1.y, d1.w, d1.h);

    // Speaker slit + inner screen + home bar
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(d1.x + 13, d1.y + 6);
    ctx.lineTo(d1.x + 25, d1.y + 6);
    ctx.moveTo(d1.x + 12, d1.y + d1.h - 5);
    ctx.lineTo(d1.x + 26, d1.y + d1.h - 5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.strokeRect(d1.x + 4, d1.y + 11, d1.w - 8, d1.h - 21);

    // Internal breathing telemetry bar inside Device A
    const scanA = 0.5 + 0.5 * Math.sin(t * 2.1);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(d1.x + 7, d1.y + 17, Math.round((d1.w - 14) * (0.45 + 0.45 * scanA)), 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(d1.x + 7, d1.y + 25, d1.w - 14, 14);

    // Device Wireframe B (Android companion vertical frame)
    const d2 = { x: 66.5, y: 41.5, w: 36, h: 71 };
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.54)';
    ctx.strokeRect(d2.x, d2.y, d2.w, d2.h);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(d2.x + 17, d2.y + 4, 2, 2);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.strokeRect(d2.x + 4, d2.y + 10, d2.w - 8, d2.h - 18);

    const scanB = 0.5 + 0.5 * Math.cos(t * 1.8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(d2.x + 7, d2.y + 16, Math.round((d2.w - 14) * (0.4 + 0.5 * scanB)), 3);

    // Bridge between Device A and Device B
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(d1.x + d1.w, 75.5);
    ctx.lineTo(d2.x, 75.5);
    ctx.stroke();

    // Hardware Sensor Circle on the right
    const sx = 194;
    const sy = 76;
    const sr = 22;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating inner dashed sensor ring
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(t * 0.45);
    ctx.setLineDash([3, 3.5]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Sensor cardinal ticks & center square
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(sx - sr - 4, sy);
    ctx.lineTo(sx - sr + 2, sy);
    ctx.moveTo(sx + sr - 2, sy);
    ctx.lineTo(sx + sr + 4, sy);
    ctx.moveTo(sx, sy - sr - 4);
    ctx.lineTo(sx, sy - sr + 2);
    ctx.moveTo(sx, sy + sr - 2);
    ctx.lineTo(sx, sy + sr + 4);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 2, sy - 2, 4, 4);

    // Dotted Bézier Arc connecting Device B port -> Sensor port
    const p0 = { x: d2.x + d2.w, y: 75.5 };
    const p3 = { x: sx - sr, y: 75.5 };
    const c1 = { x: 124, y: 31 };
    const c2 = { x: 152, y: 31 };

    ctx.save();
    ctx.setLineDash([2, 3.5]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, p3.x, p3.y);
    ctx.stroke();
    ctx.restore();

    // Port anchor hollow squares
    ctx.fillStyle = '#000000';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillRect(p0.x - 2, p0.y - 2, 4, 4);
    ctx.strokeRect(p0.x - 2, p0.y - 2, 4, 4);
    ctx.fillRect(p3.x - 2, p3.y - 2, 4, 4);
    ctx.strokeRect(p3.x - 2, p3.y - 2, 4, 4);

    // Packet back-and-forth motion & concentric arrival ping ripples
    const halfPeriod = 1.35;
    const cyclePos = t / halfPeriod;
    const legIndex = Math.floor(cyclePos);
    const legFrac = cyclePos - legIndex;
    const eased = easeInOutCubic(legFrac);
    const isOutbound = legIndex % 2 === 0;
    const u = isOutbound ? eased : 1 - eased;

    //Arrival ripples: legIndex transition just arrived at p3 (when !isOutbound) or p0 (when isOutbound)
    if (cyclePos >= 1) {
      const arrivalCenter = isOutbound ? p0 : { x: sx, y: sy };
      const rippleDur = 1.15;
      const elapsedSinceArrival = legFrac * halfPeriod;
      if (elapsedSinceArrival < rippleDur) {
        const rp = elapsedSinceArrival / rippleDur;
        for (let rIdx = 0; rIdx < 2; rIdx++) {
          const subP = clamp(rp * 1.25 - rIdx * 0.25, 0, 1);
          if (subP <= 0 || subP >= 1) continue;
          const radius = (isOutbound ? 4 : 7) + subP * (isOutbound ? 15 : 22);
          const alpha = (1 - subP) * 0.48;
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(arrivalCenter.x, arrivalCenter.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // Subtle solid wake segment behind traveling 5x5 square packet
    const trailSteps = 8;
    const dirSign = isOutbound ? -1 : 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let s = 0; s <= trailSteps; s++) {
      const tu = clamp(u + dirSign * (s / trailSteps) * 0.14, 0, 1);
      const tp = cubicBezierPoint(p0, c1, c2, p3, tu);
      if (s === 0) ctx.moveTo(tp.x, tp.y);
      else ctx.lineTo(tp.x, tp.y);
    }
    ctx.stroke();

    const pkt = cubicBezierPoint(p0, c1, c2, p3, u);
    drawSquarePacket(ctx, pkt.x, pkt.y, 5, true);
  }

  // 03: data-emblem="b2b" — Left catalog node -> 3 routes -> central gateway circle -> 4 fulfillment bars
  function drawEmblemB2B(ctx, t) {
    const W = 240;
    const H = 148;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);
    drawCornerTicks(ctx, W, H);

    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('03 // B2B·FLOW', 14, 13);

    const catX = 24;
    const catY = 76;
    const gwX = 110;
    const gwY = 76;
    const gwR = 14;
    const barX = 162;
    const barW = 58;
    const barH = 9;
    const barYs = [40, 64, 88, 112];

    // 3 Input Routes: Catalog (32, 76) -> Gateway left rim
    const inStart = { x: catX + 10, y: catY };
    const inRoutes = [
      // Top orthogonal-curved route
      [
        inStart,
        { x: 52, y: 46 },
        { x: 82, y: 46 },
        { x: gwX - gwR + 2, y: gwY - 7 }
      ],
      // Middle straight route
      [
        inStart,
        { x: 60, y: gwY },
        { x: 82, y: gwY },
        { x: gwX - gwR, y: gwY }
      ],
      // Bottom orthogonal-curved route
      [
        inStart,
        { x: 52, y: 106 },
        { x: 82, y: 106 },
        { x: gwX - gwR + 2, y: gwY + 7 }
      ]
    ];

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 1;
    for (let i = 0; i < inRoutes.length; i++) {
      const pts = inRoutes[i];
      ctx.beginPath();
      ctx.moveTo(pts[0].x, snap(pts[0].y));
      if (i === 1) {
        ctx.lineTo(pts[3].x, snap(pts[3].y));
      } else {
        ctx.bezierCurveTo(pts[1].x, pts[1].y, pts[2].x, pts[2].y, pts[3].x, pts[3].y);
      }
      ctx.stroke();
    }

    // 4 Outbound Orthogonal/Curved Routes: Gateway right rim -> 4 Fulfillment Bars
    const outRoutes = barYs.map((by, idx) => {
      const offset = (idx - 1.5) * 4.5;
      const p0 = { x: gwX + gwR - 1, y: gwY + offset };
      const elbow1 = { x: 138 + (idx === 0 || idx === 3 ? 0 : 5), y: gwY + offset };
      const elbow2 = { x: 138 + (idx === 0 || idx === 3 ? 0 : 5), y: by };
      const p3 = { x: barX, y: by };
      return [p0, elbow1, elbow2, p3];
    });

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    for (let i = 0; i < outRoutes.length; i++) {
      const r = outRoutes[i];
      ctx.beginPath();
      ctx.moveTo(r[0].x, snap(r[0].y));
      ctx.lineTo(snap(r[1].x), snap(r[1].y));
      ctx.lineTo(snap(r[2].x), snap(r[2].y));
      ctx.lineTo(r[3].x, snap(r[3].y));
      ctx.stroke();
    }

    // Left Catalog Node Frame
    ctx.fillStyle = '#000000';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.fillRect(catX - 8.5, catY - 14.5, 18, 29);
    ctx.strokeRect(catX - 8.5, catY - 14.5, 18, 29);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    for (let row = -8; row <= 8; row += 5) {
      ctx.moveTo(catX - 4, snap(catY + row));
      ctx.lineTo(catX + 5, snap(catY + row));
    }
    ctx.stroke();
    drawSquarePacket(ctx, inStart.x, inStart.y, 5, false);

    // Central Gateway Circle
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(gwX, gwY, gwR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const gwPulse = 0.16 + 0.12 * Math.sin(t * 2.4);
    ctx.strokeStyle = `rgba(255, 255, 255, ${gwPulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(gwX, gwY, gwR + 4.5, 0, Math.PI * 2);
    ctx.stroke();

    // Inner diamond reticle inside gateway
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(gwX, gwY - 6);
    ctx.lineTo(gwX + 6, gwY);
    ctx.lineTo(gwX, gwY + 6);
    ctx.lineTo(gwX - 6, gwY);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gwX - 2, gwY - 2, 4, 4);

    // 4 Stacked Horizontal Fulfillment Bars on the Right
    const baseFills = [0.76, 0.58, 0.88, 0.64];
    for (let i = 0; i < barYs.length; i++) {
      const by = barYs[i];
      const top = Math.round(by - barH / 2) + 0.5;
      ctx.fillStyle = '#050505';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.fillRect(barX + 0.5, top, barW, barH);
      ctx.strokeRect(barX + 0.5, top, barW, barH);

      const fillRatio = clamp(
        baseFills[i] + 0.12 * Math.sin(t * 1.7 + i * 1.4),
        0.25,
        0.94
      );
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.fillRect(barX + 2, Math.round(top + 2), Math.round((barW - 4) * fillRatio), barH - 4);
    }

    // Traversing 5x5px Square Order Packets across input & output routes
    for (let k = 0; k < 4; k++) {
      const phase = (t * 0.42 + k * 0.25) % 1;
      if (phase < 0.46) {
        // Input leg (catalog -> gateway)
        const u = easeInOutCubic(phase / 0.46);
        const rIdx = k % 3;
        const pts = inRoutes[rIdx];
        const pos =
          rIdx === 1
            ? {
                x: pts[0].x + (pts[3].x - pts[0].x) * u,
                y: pts[0].y + (pts[3].y - pts[0].y) * u
              }
            : cubicBezierPoint(pts[0], pts[1], pts[2], pts[3], u);
        drawSquarePacket(ctx, pos.x, pos.y, 5, true);
      } else if (phase > 0.52) {
        // Output leg (gateway -> fulfillment bar k)
        const u = easeInOutCubic((phase - 0.52) / 0.48);
        const r = outRoutes[k];
        const seg1 = Math.abs(r[1].x - r[0].x);
        const seg2 = Math.abs(r[2].y - r[1].y);
        const seg3 = Math.abs(r[3].x - r[2].x);
        const total = seg1 + seg2 + seg3 || 1;
        const dist = u * total;
        let px = r[0].x;
        let py = r[0].y;
        if (dist <= seg1) {
          const f = seg1 ? dist / seg1 : 0;
          px = r[0].x + (r[1].x - r[0].x) * f;
          py = r[0].y;
        } else if (dist <= seg1 + seg2) {
          const f = seg2 ? (dist - seg1) / seg2 : 0;
          px = r[1].x;
          py = r[1].y + (r[2].y - r[1].y) * f;
        } else {
          const f = seg3 ? (dist - seg1 - seg2) / seg3 : 0;
          px = r[2].x + (r[3].x - r[2].x) * f;
          py = r[2].y;
        }
        drawSquarePacket(ctx, px, py, 5, true);
      }
    }
  }

  // 03: data-emblem="admin" — Dotted baseline + 5 stacked breathing metric bars + telemetry curve + SYNC // OK
  function drawEmblemAdmin(ctx, t) {
    const W = 240;
    const H = 148;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);
    drawCornerTicks(ctx, W, H);

    const leftX = 18;
    const rightX = 222;
    const spanW = rightX - leftX;

    // Live monospace iteration readout
    ctx.font = `600 9.5px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('SYNC // OK', leftX, 14);

    const iterNum = String(220 + (Math.floor(t * 10) % 780)).padStart(4, '0');
    ctx.font = `400 8.5px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.textAlign = 'right';
    ctx.fillText(`REV·${iterNum}`, rightX, 14.5);

    // Upper precision sine/telemetry curve
    const waveMidY = 45;
    const horizonY = 66.5;

    const sampleWaveY = (u) =>
      waveMidY -
      8.5 * Math.sin(u * Math.PI * 2.15 + t * 1.25) -
      3.2 * Math.cos(u * Math.PI * 4.3 - t * 0.85);

    // Subtle upper guide hairline
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftX, snap(waveMidY));
    ctx.lineTo(rightX, snap(waveMidY));
    ctx.stroke();

    // Vertical anchor drop lines to dotted horizon
    const anchors = [0, 0.25, 0.5, 0.75, 1];
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    for (let i = 0; i < anchors.length; i++) {
      const u = anchors[i];
      const ax = leftX + u * spanW;
      const ay = sampleWaveY(u);
      ctx.beginPath();
      ctx.moveTo(snap(ax), ay);
      ctx.lineTo(snap(ax), horizonY);
      ctx.stroke();
    }

    // Telemetry curve stroke
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    const steps = 48;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const x = leftX + u * spanW;
      const y = sampleWaveY(u);
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Square control anchors along curve
    const activeAnchorIdx = Math.floor((t * 1.1) % anchors.length);
    for (let i = 0; i < anchors.length; i++) {
      const u = anchors[i];
      const ax = leftX + u * spanW;
      const ay = sampleWaveY(u);
      if (i === activeAnchorIdx) {
        drawSquarePacket(ctx, ax, ay, 5, true);
      } else {
        ctx.fillStyle = '#000000';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1;
        ctx.fillRect(Math.round(ax - 2.5), Math.round(ay - 2.5), 5, 5);
        ctx.strokeRect(Math.round(ax - 2.5) + 0.5, Math.round(ay - 2.5) + 0.5, 4, 4);
      }
    }

    // Dotted Horizon Baseline
    ctx.save();
    ctx.setLineDash([2, 3]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.54)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftX, horizonY);
    ctx.lineTo(rightX, horizonY);
    ctx.stroke();
    ctx.restore();

    // 5 Animated Stacked Horizontal Metric Bars smoothly breathing/reconciling
    const barLeft = 36;
    const barTrackW = rightX - barLeft;
    const barH = 7;
    const baseRatios = [0.64, 0.48, 0.78, 0.54, 0.7];

    ctx.font = `400 8px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < 5; i++) {
      const yTop = 75 + i * 12;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.fillText(`0${i + 1}`, leftX, yTop + barH / 2 + 0.5);

      // Outer hairline bar track
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(barLeft + 0.5, yTop + 0.5, barTrackW - 1, barH);

      // Primary reconciled segment + secondary delta stacked segment
      const primary = clamp(
        baseRatios[i] + 0.14 * Math.sin(t * (1.05 + i * 0.19) + i * 1.15),
        0.2,
        0.82
      );
      const delta = clamp(
        0.11 + 0.06 * Math.cos(t * (1.4 + i * 0.15) + i * 2.1),
        0.04,
        0.95 - primary
      );

      const w1 = Math.round((barTrackW - 4) * primary);
      const w2 = Math.round((barTrackW - 4) * delta);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.fillRect(barLeft + 2, yTop + 2, w1, barH - 3);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.fillRect(barLeft + 3 + w1, yTop + 2, Math.max(0, w2 - 1), barH - 3);

      // Reconcile end-cap tick
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(barLeft + 2 + w1 + w2, yTop + 1, 2, barH - 1);
    }
  }

  // 04: data-emblem="global" — Rotating orthographic globe + 3 meridian arcs + equatorial chord + 3 orbiting square packets + tangent vector
  function drawEmblemGlobal(ctx, t) {
    const W = 240;
    const H = 148;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);
    drawCornerTicks(ctx, W, H);

    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('04 // EDGE·NODE', 14, 13);

    const cx = 108;
    const cy = 78;
    const R = 45;
    const tilt = -0.22; // Slight architectural axial tilt
    const pitch = 0.24; // Orthographic camera pitch

    const cosTilt = Math.cos(tilt);
    const sinTilt = Math.sin(tilt);
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);

    function projectSphere(lat, lon) {
      const clat = Math.cos(lat);
      const slat = Math.sin(lat);
      const x0 = R * clat * Math.sin(lon);
      const y0 = -R * slat;
      const z0 = R * clat * Math.cos(lon);

      // Camera pitch around X
      const y1 = y0 * cosPitch - z0 * sinPitch;
      const z1 = y0 * sinPitch + z0 * cosPitch;

      // Axial tilt in 2D plane
      const sx = cx + x0 * cosTilt - y1 * sinTilt;
      const sy = cy + x0 * sinTilt + y1 * cosTilt;
      return { x: sx, y: sy, z: z1 };
    }

    // Polar axis extension ticks
    const north = projectSphere(Math.PI / 2, 0);
    const south = projectSphere(-Math.PI / 2, 0);
    const axisDx = Math.sin(tilt);
    const axisDy = -Math.cos(tilt);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(north.x - axisDx * 2, north.y - axisDy * 2);
    ctx.lineTo(north.x + axisDx * 7, north.y + axisDy * 7);
    ctx.moveTo(south.x + axisDx * 2, south.y + axisDy * 2);
    ctx.lineTo(south.x - axisDx * 7, south.y - axisDy * 7);
    ctx.stroke();

    // Equatorial Chord (back hemisphere faint + front hemisphere crisp)
    const eqSteps = 56;
    for (let pass = 0; pass < 2; pass++) {
      const wantFront = pass === 1;
      ctx.strokeStyle = wantFront
        ? 'rgba(255, 255, 255, 0.68)'
        : 'rgba(255, 255, 255, 0.17)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      let penDown = false;
      for (let s = 0; s <= eqSteps; s++) {
        const lon = (s / eqSteps) * Math.PI * 2;
        const p = projectSphere(0, lon);
        const isFront = p.z >= 0;
        if (isFront === wantFront) {
          if (!penDown) {
            ctx.moveTo(p.x, p.y);
            penDown = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        } else {
          penDown = false;
        }
      }
      ctx.stroke();
    }

    // Straight equatorial diameter chord across tilted axis for architectural precision
    ctx.save();
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(cx - R * cosTilt, cy - R * sinTilt);
    ctx.lineTo(cx + R * cosTilt, cy + R * sinTilt);
    ctx.stroke();
    ctx.restore();

    // 3 Rotating Elliptical Meridian Arcs (full great circles split front/back)
    const rotBase = t * 0.48;
    const latSteps = 56;
    for (let m = 0; m < 3; m++) {
      const baseLon = rotBase + (m * Math.PI) / 3;
      for (let pass = 0; pass < 2; pass++) {
        const wantFront = pass === 1;
        ctx.strokeStyle = wantFront
          ? 'rgba(255, 255, 255, 0.52)'
          : 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        let penDown = false;
        for (let s = 0; s <= latSteps; s++) {
          const theta = (s / latSteps) * Math.PI * 2;
          const lat = Math.sin(theta) * (Math.PI / 2);
          const lon = Math.cos(theta) >= 0 ? baseLon : baseLon + Math.PI;
          const p = projectSphere(lat, lon);
          const isFront = p.z >= 0;
          if (isFront === wantFront) {
            if (!penDown) {
              ctx.moveTo(p.x, p.y);
              penDown = true;
            } else {
              ctx.lineTo(p.x, p.y);
            }
          } else {
            penDown = false;
          }
        }
        ctx.stroke();
      }
    }

    // Outer Orthographic Globe Circle
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.84)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    // Tangent Signal Vector from right limb shooting up-right to edge relay beacon
    const limbA = 0.46;
    const lx = cx + R * Math.cos(limbA);
    const ly = cy + R * Math.sin(limbA);
    const vx = Math.sin(limbA);
    const vy = -Math.cos(limbA);
    const vecLen = 62;
    const ex = lx + vx * vecLen;
    const ey = ly + vy * vecLen;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    // Tangent point square + endpoint reticle
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(lx - 2), Math.round(ly - 2), 4, 4);
    drawSquarePacket(ctx, ex, ey, 5, true);

    ctx.font = `400 8px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('TX↗', ex + 6, ey);

    // 3 Orbiting 5x5px Square Node Packets (equatorial, meridian, and outer orbital ring)
    const orbiters = [
      projectSphere(0, t * 1.15 + 0.4),
      projectSphere(Math.sin(t * 0.95 + 1.8) * 1.15, rotBase + Math.PI / 3),
      {
        x: cx + (R + 12) * Math.cos(t * 0.85 + 2.5),
        y: cy + (R + 12) * 0.42 * Math.sin(t * 0.85 + 2.5),
        z: R * Math.sin(t * 0.85 + 2.5)
      }
    ];

    // Faint outer inclined orbital ellipse
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, R + 12, (R + 12) * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < orbiters.length; i++) {
      const o = orbiters[i];
      if (o.z >= 0) {
        drawSquarePacket(ctx, o.x, o.y, 5, true);
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.fillRect(Math.round(o.x - 1.5), Math.round(o.y - 1.5), 3, 3);
      }
    }
  }

  // 01: data-emblem="vision" — Dual 2D-optical + 3D-point-cloud wireframe split viewport + scanning depth hairline + Z-profile MTD curve
  function drawEmblemVision(ctx, t) {
    const W = 240;
    const H = 148;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);
    drawCornerTicks(ctx, W, H);

    // Top telemetry header: 01 // 3D·VISION & PLY·OK
    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('01 // 3D·VISION', 14, 13);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
    ctx.textAlign = 'right';
    ctx.fillText('PLY·OK', 226, 13);

    const scanU = 0.5 + 0.41 * Math.sin(t * 1.38);

    // --- Left Viewport: 2D Optical Frame (x: 14.5..112.5, y: 26.5..91.5) ---
    const v2x = 14.5;
    const vy = 26.5;
    const vw = 98;
    const vh = 65;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
    ctx.lineWidth = 1;
    ctx.strokeRect(v2x, vy, vw, vh);

    ctx.font = `400 7.5px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('2D·OPT', v2x + 4, vy + 3.5);

    // Top-right sub-pixel magnifier loupe box
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.strokeRect(v2x + vw - 20, vy + 4, 16, 13);
    ctx.beginPath();
    ctx.moveTo(v2x + vw - 12, vy + 6);
    ctx.lineTo(v2x + vw - 12, vy + 15);
    ctx.moveTo(v2x + vw - 17, vy + 10.5);
    ctx.lineTo(v2x + vw - 7, vy + 10.5);
    ctx.stroke();

    // Borescope target rings & defect vector inside 2D viewport
    const optCx = 63;
    const optCy = 61;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.beginPath();
    ctx.arc(optCx, optCy, 20, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([2, 3]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(optCx, optCy, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Sub-pixel defect measurement chord (A -> B)
    const ax2 = 28;
    const ay2 = 75;
    const bx2 = 98;
    const by2 = 46;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.56)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ax2, ay2);
    ctx.lineTo(bx2, by2);
    ctx.stroke();

    ctx.fillStyle = '#000000';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(ax2 - 2, ay2 - 2, 4, 4);
    ctx.strokeRect(ax2 - 1.5, ay2 - 1.5, 3, 3);
    ctx.fillRect(bx2 - 2, by2 - 2, 4, 4);
    ctx.strokeRect(bx2 - 1.5, by2 - 1.5, 3, 3);

    // Scanning depth hairline across 2D viewport + glowing 5x5px scanning packet
    const scanX2 = ax2 + (bx2 - ax2) * scanU;
    const scanY2 = ay2 + (by2 - ay2) * scanU;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.44)';
    ctx.beginPath();
    ctx.moveTo(snap(scanX2), vy + 1);
    ctx.lineTo(snap(scanX2), vy + vh - 1);
    ctx.stroke();

    drawSquarePacket(ctx, scanX2, scanY2, 5, true);

    // --- Center Decoupling Coupling Ticks (2D <-> 3D) ---
    ctx.save();
    ctx.setLineDash([2, 2]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(v2x + vw, 52.5);
    ctx.lineTo(127.5, 52.5);
    ctx.moveTo(v2x + vw, 66.5);
    ctx.lineTo(127.5, 66.5);
    ctx.stroke();
    ctx.restore();

    // --- Right Viewport: Decoupled 3D Point-Cloud & Wireframe Mesh (x: 127.5..225.5) ---
    const v3x = 127.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
    ctx.lineWidth = 1;
    ctx.strokeRect(v3x, vy, vw, vh);

    ctx.font = `400 7.5px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('3D·PLY', v3x + 4, vy + 3.5);

    const cols = 6;
    const rows = 5;
    const meshCx = 177;
    const meshCy = 63;

    function projectMeshPt(uc, ur) {
      const dx = uc - 0.52;
      const dy = ur - 0.5;
      // Defect depth depression + gentle micro-wave
      const dz =
        7.8 * Math.exp(-(dx * dx * 10 + dy * dy * 7)) -
        1.8 * Math.cos(uc * 5.2 + t * 1.4);
      const px = meshCx + (uc - 0.5) * 52 - (ur - 0.5) * 23;
      const py = meshCy + (uc - 0.5) * 9 + (ur - 0.5) * 21 + dz;
      return { x: px, y: py };
    }

    const grid = [];
    for (let r = 0; r < rows; r++) {
      const rowPts = [];
      for (let c = 0; c < cols; c++) {
        rowPts.push(projectMeshPt(c / (cols - 1), r / (rows - 1)));
      }
      grid.push(rowPts);
    }

    // Display mesh wireframe lines (faint)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = grid[r][c];
        if (c === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
    }
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const p = grid[r][c];
        if (r === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
    }
    ctx.stroke();

    // Decoupled .PLY point-cloud vertices (crisp 2x2 white nodes)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = grid[r][c];
        ctx.fillRect(Math.round(p.x - 1), Math.round(p.y - 1), 2, 2);
      }
    }

    // Active 3D cross-section scanning slice curve synchronized with scanU
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    for (let s = 0; s <= 12; s++) {
      const sp = projectMeshPt(scanU, s / 12);
      if (s === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    }
    ctx.stroke();

    const probe3d = projectMeshPt(scanU, 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(probe3d.x - 2), Math.round(probe3d.y - 2), 4, 4);

    // --- Bottom Section: Animated Z-Profile Height Curve (MTD) ---
    const profLeft = 16;
    const profRight = 180;
    const profSpan = profRight - profLeft;
    const baseZ = 109.5;
    const troughCenter = 0.5 + 0.08 * Math.sin(t * 1.38);

    const sampleProfileY = (u) => {
      const d = (u - troughCenter) * 4.1;
      return (
        baseZ +
        17.5 * Math.exp(-d * d) -
        2.2 * Math.sin(u * Math.PI * 3 + t * 1.1)
      );
    };

    // Dotted zero-datum baseline
    ctx.save();
    ctx.setLineDash([2, 3]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(profLeft, baseZ);
    ctx.lineTo(profRight, baseZ);
    ctx.stroke();
    ctx.restore();

    // MTD vertical caliper drop line at trough center
    const mtdX = profLeft + troughCenter * profSpan;
    const mtdY = sampleProfileY(troughCenter);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.beginPath();
    ctx.moveTo(snap(mtdX), baseZ);
    ctx.lineTo(snap(mtdX), mtdY);
    ctx.stroke();

    // Z-profile curve
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    for (let s = 0; s <= 40; s++) {
      const u = s / 40;
      const px = profLeft + u * profSpan;
      const py = sampleProfileY(u);
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Square sample points along Z-profile curve
    const sampleStations = [0.08, 0.27, troughCenter, 0.73, 0.92];
    for (let i = 0; i < sampleStations.length; i++) {
      const u = sampleStations[i];
      const sx = profLeft + u * profSpan;
      const sy = sampleProfileY(u);
      if (i === 2) {
        drawSquarePacket(ctx, sx, sy, 5, true);
      } else {
        ctx.fillStyle = '#000000';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.lineWidth = 1;
        ctx.fillRect(Math.round(sx - 2), Math.round(sy - 2), 4, 4);
        ctx.strokeRect(
          Math.round(sx - 2) + 0.5,
          Math.round(sy - 2) + 0.5,
          3,
          3
        );
      }
    }

    // Right MTD metric readout
    ctx.font = `500 7.5px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('MTD // Z', 225, 104);

    ctx.font = `600 8.5px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fillText('7.54mm', 225, 117);
  }

  // 02: data-emblem="erp" — HQ/Store/Factory nodes -> SHA-256 signature-lock gate diamond/ring (3 GATES) -> 5 ledger/stock bars
  function drawEmblemERP(ctx, t) {
    const W = 240;
    const H = 148;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);
    drawCornerTicks(ctx, W, H);

    // Top telemetry header: 02 // ERP·FLOW & SYNC // OK
    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('02 // ERP·FLOW', 14, 13);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.textAlign = 'right';
    ctx.fillText('SYNC // OK', 226, 13);

    const srcLabels = ['HQ', 'STR', 'FCT'];
    const srcYs = [44, 79, 114];
    const srcBoxX = 15.5;
    const srcBoxW = 30;
    const srcBoxH = 18;
    const srcPortX = srcBoxX + srcBoxW;

    const gateX = 104;
    const gateY = 79;
    const gateR = 18;

    const barX = 158;
    const barW = 66;
    const barH = 7;
    const barYs = [39, 59, 79, 99, 119];

    // 3 Converging Orthogonal Input Routes (HQ / Store / Factory -> SHA-256 Gate)
    const inPolys = [
      [
        { x: srcPortX, y: srcYs[0] },
        { x: 66, y: srcYs[0] },
        { x: 66, y: gateY - 7 },
        { x: gateX - gateR, y: gateY - 7 }
      ],
      [
        { x: srcPortX, y: srcYs[1] },
        { x: 66, y: gateY },
        { x: 76, y: gateY },
        { x: gateX - gateR, y: gateY }
      ],
      [
        { x: srcPortX, y: srcYs[2] },
        { x: 66, y: srcYs[2] },
        { x: 66, y: gateY + 7 },
        { x: gateX - gateR, y: gateY + 7 }
      ]
    ];

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 1;
    for (let i = 0; i < inPolys.length; i++) {
      const p = inPolys[i];
      ctx.beginPath();
      ctx.moveTo(p[0].x, snap(p[0].y));
      ctx.lineTo(snap(p[1].x), snap(p[1].y));
      ctx.lineTo(snap(p[2].x), snap(p[2].y));
      ctx.lineTo(p[3].x, snap(p[3].y));
      ctx.stroke();
    }

    // 5 Outbound Orthogonal Routes (Gate -> 5 Reconciled Horizontal Ledger/Stock Bars)
    const outPolys = barYs.map((by, idx) => {
      const portOff = (idx - 2) * 3.2;
      const elbowX = 139 + (idx % 2) * 5;
      return [
        { x: gateX + gateR, y: gateY + portOff },
        { x: elbowX, y: gateY + portOff },
        { x: elbowX, y: by },
        { x: barX, y: by }
      ];
    });

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    for (let i = 0; i < outPolys.length; i++) {
      const p = outPolys[i];
      ctx.beginPath();
      ctx.moveTo(p[0].x, snap(p[0].y));
      ctx.lineTo(snap(p[1].x), snap(p[1].y));
      ctx.lineTo(snap(p[2].x), snap(p[2].y));
      ctx.lineTo(p[3].x, snap(p[3].y));
      ctx.stroke();
    }

    // Left 3 Source Terminal Nodes (HQ / STR / FCT)
    ctx.font = `600 7.5px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const ny = srcYs[i];
      const top = Math.round(ny - srcBoxH / 2) + 0.5;
      ctx.fillStyle = '#000000';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 1;
      ctx.fillRect(srcBoxX, top, srcBoxW, srcBoxH);
      ctx.strokeRect(srcBoxX, top, srcBoxW, srcBoxH);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.fillText(srcLabels[i], srcBoxX + srcBoxW * 0.5, ny + 0.5);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(srcPortX - 1.5), Math.round(ny - 1.5), 3, 3);
    }

    // Central SHA-256 Signature-Lock Gate Diamond & Ring (3 GATES)
    ctx.save();
    ctx.translate(gateX, gateY);
    ctx.rotate(-t * 0.35);
    ctx.setLineDash([3, 3.5]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, gateR + 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(gateX, gateY, gateR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Inner Diamond Lock Reticle
    const dr = 11.5;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(gateX, gateY - dr);
    ctx.lineTo(gateX + dr, gateY);
    ctx.lineTo(gateX, gateY + dr);
    ctx.lineTo(gateX - dr, gateY);
    ctx.closePath();
    ctx.stroke();

    // 3 Hard Cutting Gate Lock Ticks inside Diamond
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let g = -1; g <= 1; g++) {
      const gx = snap(gateX + g * 3.5);
      ctx.moveTo(gx, gateY - 3.5);
      ctx.lineTo(gx, gateY + 3.5);
    }
    ctx.stroke();

    // SHA-256 & 3 GATES micro-captions
    ctx.font = `500 7.5px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('SHA-256', gateX, gateY - gateR - 6);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.textBaseline = 'top';
    ctx.fillText('3 GATES', gateX, gateY + gateR + 7);

    // 5 Reconciled Horizontal Ledger/Stock Bars on Right
    const baseStocks = [0.68, 0.52, 0.8, 0.6, 0.74];
    for (let i = 0; i < barYs.length; i++) {
      const by = barYs[i];
      const top = Math.round(by - barH / 2) + 0.5;
      ctx.fillStyle = '#050505';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.lineWidth = 1;
      ctx.fillRect(barX + 0.5, top, barW, barH);
      ctx.strokeRect(barX + 0.5, top, barW, barH);

      const primary = clamp(
        baseStocks[i] + 0.11 * Math.sin(t * (1.2 + i * 0.18) + i * 1.2),
        0.24,
        0.82
      );
      const delta = 0.1;
      const w1 = Math.round((barW - 4) * primary);
      const w2 = Math.round((barW - 4) * delta);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.fillRect(barX + 2, Math.round(top + 1.5), w1, barH - 3);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.fillRect(barX + 3 + w1, Math.round(top + 1.5), Math.max(0, w2 - 1), barH - 3);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(barX + 2 + w1 + w2, Math.round(top + 1), 2, barH - 2);
    }

    // Helper to walk 4-point orthogonal polyline
    function sampleOrtho4(p, u) {
      const s1 = Math.abs(p[1].x - p[0].x);
      const s2 = Math.abs(p[2].y - p[1].y) + Math.abs(p[2].x - p[1].x);
      const s3 = Math.abs(p[3].x - p[2].x);
      const tot = s1 + s2 + s3 || 1;
      const d = u * tot;
      if (d <= s1) {
        const f = s1 ? d / s1 : 0;
        return { x: p[0].x + (p[1].x - p[0].x) * f, y: p[0].y };
      }
      if (d <= s1 + s2) {
        const f = s2 ? (d - s1) / s2 : 0;
        return {
          x: p[1].x + (p[2].x - p[1].x) * f,
          y: p[1].y + (p[2].y - p[1].y) * f
        };
      }
      const f = s3 ? (d - s1 - s2) / s3 : 0;
      return { x: p[2].x + (p[3].x - p[2].x) * f, y: p[2].y };
    }

    // Moving 5x5px Square Order Packets across input & output gate routes
    for (let k = 0; k < 4; k++) {
      const phase = (t * 0.4 + k * 0.25) % 1;
      if (phase < 0.46) {
        const u = easeInOutCubic(phase / 0.46);
        const pos = sampleOrtho4(inPolys[k % 3], u);
        drawSquarePacket(ctx, pos.x, pos.y, 5, true);
      } else if (phase > 0.52) {
        const u = easeInOutCubic((phase - 0.52) / 0.48);
        const outIdx = (k + Math.floor(t * 0.4 + k * 0.25)) % outPolys.length;
        const pos = sampleOrtho4(outPolys[outIdx], u);
        drawSquarePacket(ctx, pos.x, pos.y, 5, true);
      }
    }
  }

  function initServiceEmblems() {
    const emblemCanvases = document.querySelectorAll(
      'canvas.emblem-canvas[data-emblem]'
    );
    if (!emblemCanvases.length) return;

    const renderers = {
      vision: drawEmblemVision,
      erp: drawEmblemERP,
      b2b: drawEmblemB2B,
      global: drawEmblemGlobal,
      app: drawEmblemApp,
      admin: drawEmblemAdmin
    };

    emblemCanvases.forEach((canvas) => {
      const type = canvas.dataset.emblem || 'vision';
      const drawFn = renderers[type] || drawEmblemVision;
      registerCanvasController(canvas, {
        resize: resizeEmblemCanvas,
        draw: (ctx, t) => drawFn(ctx, t)
      });
    });
  }

  /* ------------------------------------------------------------------------
     2. 3D Rotating Fibonacci Tech Sphere (#topology-canvas)
        240 Fibonacci lattice nodes + YOYANT CORE gyroscopic beacon +
        Sequential 2.2s auto-cycling spotlight, shooting pulse packet & hover lock
     ------------------------------------------------------------------------ */
  function initTopologyCanvas() {
    const canvas = document.getElementById('topology-canvas');
    if (!canvas) return;

    const NODE_COUNT = 240;
    const FOV = 3.25;
    const BASE_AXIAL_TILT = (18 * Math.PI) / 180;
    const CYCLE_DURATION = 2.2;

    const nodes = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      const y = 1 - (2 * (i + 0.5)) / NODE_COUNT;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = i * GOLDEN_ANGLE_RAD;
      nodes.push({
        index: i,
        // Screen-aligned unit sphere: +x right, +y down, +z toward viewer
        x: r * Math.cos(theta),
        y: -y,
        z: r * Math.sin(theta),
        isAccent: i % 9 === 0,
        capIdx: -1,
        neighbors: []
      });
    }

    // Precompute 5 nearest 3D neighbors on the sphere surface for constellation bursts
    for (let i = 0; i < NODE_COUNT; i++) {
      const a = nodes[i];
      const scored = [];
      for (let j = 0; j < NODE_COUNT; j++) {
        if (i === j) continue;
        const b = nodes[j];
        const dot = a.x * b.x + a.y * b.y + a.z * b.z;
        scored.push({ idx: j, dot });
      }
      scored.sort((p, q) => q.dot - p.dot);
      a.neighbors = [
        scored[0].idx,
        scored[1].idx,
        scored[2].idx,
        scored[3].idx,
        scored[4].idx
      ];
    }

    // Assign 10 well-spaced 3D anchor nodes progressing smoothly in latitude & longitude
    const usedAnchors = new Set();
    const anchorNodes = [];
    for (let k = 0; k < TOPOLOGY_LABELS.length; k++) {
      const targetY = -0.66 + (k / (TOPOLOGY_LABELS.length - 1)) * 1.32;
      const targetR = Math.sqrt(Math.max(0, 1 - targetY * targetY));
      const targetPhi = -k * 0.62;
      const tx = targetR * Math.sin(targetPhi);
      const tz = targetR * Math.cos(targetPhi);

      let bestNode = null;
      let bestDot = -Infinity;
      for (let i = 0; i < NODE_COUNT; i++) {
        const n = nodes[i];
        if (usedAnchors.has(n.index)) continue;
        const dot = n.x * tx + n.y * targetY + n.z * tz;
        if (dot > bestDot) {
          bestDot = dot;
          bestNode = n;
        }
      }
      if (bestNode) {
        usedAnchors.add(bestNode.index);
        bestNode.capIdx = k;
        bestNode.isAccent = true;
        anchorNodes.push(bestNode);
      }
    }

    const initialAnchorPhi = Math.atan2(anchorNodes[0].x, anchorNodes[0].z);

    const topoState = {
      w: 1170,
      h: 540,
      isNarrow: false,
      yaw: 0.52 - initialAnchorPhi,
      pitch: BASE_AXIAL_TILT - anchorNodes[0].y * 0.16,
      lastAnimT: -1,
      activeIndex: 0,
      activeSwitchT: 0,
      autoOffsetT: 0,
      lockedCapIdx: -1,
      hoveredNodeIdx: -1,
      pointerX: -9999,
      pointerY: -9999,
      parallaxX: 0,
      parallaxY: 0,
      projected: new Array(NODE_COUNT),
      rowRects: []
    };

    function resizeTopology(cvs, ctx) {
      const narrow = window.innerWidth < 768;
      topoState.isNarrow = narrow;
      const stage = cvs.closest('.topology-stage');

      if (narrow) {
        cvs.style.aspectRatio = '3 / 4.15';
        if (stage) stage.style.aspectRatio = 'auto';
      } else {
        cvs.style.aspectRatio = '';
        if (stage) stage.style.aspectRatio = '';
      }

      const rect = cvs.getBoundingClientRect();
      const w = Math.max(
        280,
        Math.round(rect.width || (narrow ? 358 : 1170))
      );
      const h = Math.max(
        240,
        Math.round(rect.height || (narrow ? 490 : 540))
      );

      topoState.w = w;
      topoState.h = h;
      topoState.rowRects = computeRowLayout().rects;

      const dpr = getDpr();
      const bw = Math.round(w * dpr);
      const bh = Math.round(h * dpr);
      if (cvs.width !== bw || cvs.height !== bh) {
        cvs.width = bw;
        cvs.height = bh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function getSphereStageGeometry() {
      const { w, h, isNarrow } = topoState;
      if (isNarrow) {
        const legendH = Math.min(174, Math.max(142, Math.round(h * 0.35)));
        const sphereZoneH = h - legendH - 12;
        const cx = Math.round(w * 0.5);
        const cy = Math.round(sphereZoneH * 0.53 + 10);
        const R = Math.max(62, Math.min(w * 0.35, sphereZoneH * 0.38));
        return { cx, cy, R, legendTop: h - legendH };
      }
      const cx = Math.round(w * 0.295);
      const cy = Math.round(h * 0.51);
      const R = Math.max(92, Math.min(cx - 56, h * 0.365));
      return { cx, cy, R, legendTop: 0 };
    }

    function computeRowLayout() {
      const { w, h, isNarrow } = topoState;
      const { cx, R, legendTop } = getSphereStageGeometry();
      const rects = [];

      if (!isNarrow) {
        const colLeft = Math.max(
          cx + Math.round(R * 1.24) + 34,
          Math.round(w * 0.575)
        );
        const colRight = w - 20;
        const topRowY = Math.max(46, Math.round(h * 0.11));
        const botRowY = Math.min(h - 32, Math.round(h * 0.89));
        const rowStep = (botRowY - topRowY) / (TOPOLOGY_LABELS.length - 1);

        for (let k = 0; k < TOPOLOGY_LABELS.length; k++) {
          const rowY = Math.round(topRowY + k * rowStep);
          rects.push({
            capIdx: k,
            x: colLeft - 22,
            y: Math.round(rowY - rowStep * 0.5),
            w: Math.max(120, colRight - colLeft + 30),
            h: Math.ceil(rowStep),
            rowY,
            colLeft,
            colRight,
            indX: colLeft
          });
        }
        return { rects, colLeft, colRight, rowStep };
      }

      const padX = 12;
      const colGap = 8;
      const colW = (w - padX * 2 - colGap) / 2;
      const rows = 5;
      const availH = h - legendTop - 10;
      const rowH = Math.max(24, Math.floor(availH / rows));

      for (let k = 0; k < TOPOLOGY_LABELS.length; k++) {
        const col = k < 5 ? 0 : 1;
        const row = k % 5;
        const cellX = padX + col * (colW + colGap);
        const cellTop = legendTop + 6 + row * rowH;
        const cellY = cellTop + rowH * 0.5;
        rects.push({
          capIdx: k,
          x: cellX - 2,
          y: cellTop,
          w: colW + 4,
          h: rowH,
          rowY: cellY,
          colLeft: cellX,
          colRight: cellX + colW,
          indX: cellX + 4
        });
      }
      return { rects, colLeft: padX, colRight: w - padX, rowStep: rowH };
    }

    function project3DPoint(ux, uy, uz, cosYaw, sinYaw, cosPitch, sinPitch, cx, cy, R) {
      const x1 = ux * cosYaw + uz * sinYaw;
      const y1 = uy;
      const z1 = -ux * sinYaw + uz * cosYaw;

      const x2 = x1;
      const y2 = y1 * cosPitch - z1 * sinPitch;
      const zFront = y1 * sinPitch + z1 * cosPitch; // +1 toward viewer, -1 rear
      const zDepth = -zFront;
      const scale = FOV / (FOV + zDepth);

      return {
        px: cx + x2 * R * scale,
        py: cy + y2 * R * scale,
        x2,
        y2,
        zFront,
        scale
      };
    }

    function samplePolyline(pts, u) {
      const t = clamp(u, 0, 1);
      let totalLen = 0;
      const segLens = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const dx = pts[i + 1].x - pts[i].x;
        const dy = pts[i + 1].y - pts[i].y;
        const len = Math.hypot(dx, dy);
        segLens.push(len);
        totalLen += len;
      }
      if (totalLen <= 0.001) return { x: pts[0].x, y: pts[0].y };
      let target = t * totalLen;
      for (let i = 0; i < segLens.length; i++) {
        const len = segLens[i];
        if (target <= len || i === segLens.length - 1) {
          const f = len > 0.0001 ? clamp(target / len, 0, 1) : 0;
          return {
            x: pts[i].x + (pts[i + 1].x - pts[i].x) * f,
            y: pts[i].y + (pts[i + 1].y - pts[i].y) * f
          };
        }
        target -= len;
      }
      return { x: pts[pts.length - 1].x, y: pts[pts.length - 1].y };
    }

    function drawCornerBrackets(ctx, x, y, halfSize, armLen, alpha) {
      const x0 = Math.round(x - halfSize) + 0.5;
      const y0 = Math.round(y - halfSize) + 0.5;
      const x1 = Math.round(x + halfSize) + 0.5;
      const y1 = Math.round(y + halfSize) + 0.5;

      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      // Top-left
      ctx.moveTo(x0, y0 + armLen);
      ctx.lineTo(x0, y0);
      ctx.lineTo(x0 + armLen, y0);
      // Top-right
      ctx.moveTo(x1 - armLen, y0);
      ctx.lineTo(x1, y0);
      ctx.lineTo(x1, y0 + armLen);
      // Bottom-left
      ctx.moveTo(x0, y1 - armLen);
      ctx.lineTo(x0, y1);
      ctx.lineTo(x0 + armLen, y1);
      // Bottom-right
      ctx.moveTo(x1 - armLen, y1);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x1, y1 - armLen);
      ctx.stroke();
    }

    function hitTestTopology(lx, ly) {
      if (lx < 0 || ly < 0 || lx > topoState.w || ly > topoState.h) {
        return null;
      }

      const rects =
        topoState.rowRects && topoState.rowRects.length
          ? topoState.rowRects
          : computeRowLayout().rects;

      for (let k = 0; k < rects.length; k++) {
        const r = rects[k];
        if (lx >= r.x && lx <= r.x + r.w && ly >= r.y && ly <= r.y + r.h) {
          return { type: 'row', capIdx: r.capIdx, nodeIdx: anchorNodes[r.capIdx].index };
        }
      }

      // Check 10 interactive 3D capability anchor nodes first (front hemisphere priority)
      let bestAnchor = null;
      let bestAnchorD2 = 22 * 22;
      for (let k = 0; k < anchorNodes.length; k++) {
        const n = anchorNodes[k];
        const p = topoState.projected[n.index];
        if (!p || p.zFront < -0.15) continue;
        const dx = p.px - lx;
        const dy = p.py - ly;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestAnchorD2) {
          bestAnchorD2 = d2;
          bestAnchor = { type: 'anchor', capIdx: k, nodeIdx: n.index };
        }
      }
      if (bestAnchor) return bestAnchor;

      // Also detect front-hemisphere Fibonacci nodes for tactile 3D feedback
      let bestNode = null;
      let bestNodeD2 = 13 * 13;
      for (let i = 0; i < NODE_COUNT; i++) {
        const p = topoState.projected[i];
        if (!p || p.zFront < 0.05) continue;
        const dx = p.px - lx;
        const dy = p.py - ly;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestNodeD2) {
          bestNodeD2 = d2;
          bestNode = nodes[i];
        }
      }
      if (bestNode) {
        // Map non-anchor node to nearest 3D capability anchor so hovering/clicking spotlights it
        let nearestCap = 0;
        let maxDot = -Infinity;
        for (let k = 0; k < anchorNodes.length; k++) {
          const a = anchorNodes[k];
          const dot = bestNode.x * a.x + bestNode.y * a.y + bestNode.z * a.z;
          if (dot > maxDot) {
            maxDot = dot;
            nearestCap = k;
          }
        }
        return { type: 'node', capIdx: nearestCap, nodeIdx: bestNode.index };
      }

      return null;
    }

    function drawTopology(ctx, t, isStatic) {
      const { w, h, isNarrow } = topoState;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      const { cx, cy, R, legendTop } = getSphereStageGeometry();
      const layout = computeRowLayout();
      topoState.rowRects = layout.rects;

      // Compute dt & active capability spotlight index (01 -> 02 -> ... -> 10 every 2.2s)
      let dt = 0.016;
      if (topoState.lastAnimT >= 0 && t >= topoState.lastAnimT) {
        dt = Math.min(0.08, Math.max(0.001, t - topoState.lastAnimT));
      }
      topoState.lastAnimT = t;

      let targetCapIdx = 0;
      let dwellSec = 0.65;

      if (isStatic || prefersReducedMotion) {
        targetCapIdx = topoState.lockedCapIdx >= 0 ? topoState.lockedCapIdx : 0;
        dwellSec = 0.72;
      } else if (topoState.lockedCapIdx >= 0) {
        targetCapIdx = topoState.lockedCapIdx;
        dwellSec = Math.max(0, t - topoState.activeSwitchT);
      } else {
        const cycleTime = Math.max(0, t + topoState.autoOffsetT);
        targetCapIdx =
          Math.floor(cycleTime / CYCLE_DURATION) % TOPOLOGY_LABELS.length;
        dwellSec = cycleTime % CYCLE_DURATION;
      }

      if (targetCapIdx !== topoState.activeIndex) {
        topoState.activeIndex = targetCapIdx;
        topoState.activeSwitchT = t;
      }

      const activeIdx = topoState.activeIndex;
      const activeAnchor = anchorNodes[activeIdx] || anchorNodes[0];

      // Smoothly bias sphere yaw & pitch so active 3D anchor swings onto front-right hemisphere
      const desiredAzimuth = isNarrow ? 0.28 : 0.52;
      const anchorPhi = Math.atan2(activeAnchor.x, activeAnchor.z);

      if (isStatic || prefersReducedMotion) {
        topoState.yaw = desiredAzimuth - anchorPhi;
        topoState.pitch = BASE_AXIAL_TILT - activeAnchor.y * 0.16;
      } else {
        const targetParallaxY =
          topoState.pointerX >= 0
            ? ((topoState.pointerX / Math.max(1, w)) - 0.5) * 0.22
            : 0;
        const targetParallaxX =
          topoState.pointerY >= 0
            ? ((topoState.pointerY / Math.max(1, h)) - 0.5) * 0.15
            : 0;

        const pLerp = 1 - Math.exp(-dt * 6);
        topoState.parallaxY += (targetParallaxY - topoState.parallaxY) * pLerp;
        topoState.parallaxX += (targetParallaxX - topoState.parallaxX) * pLerp;

        const ambientDrift =
          topoState.lockedCapIdx >= 0
            ? Math.sin(t * 0.65) * 0.11
            : ((dwellSec / CYCLE_DURATION) - 0.42) * 0.34;

        const desiredYaw =
          desiredAzimuth - anchorPhi + ambientDrift + topoState.parallaxY;

        let deltaYaw = (desiredYaw - topoState.yaw) % (Math.PI * 2);
        if (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
        if (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;

        const yawSpring = 1 - Math.exp(-dt * 3.8);
        topoState.yaw += deltaYaw * yawSpring;

        const desiredPitch =
          BASE_AXIAL_TILT -
          activeAnchor.y * 0.18 +
          Math.sin(t * 0.42) * 0.03 +
          topoState.parallaxX;
        topoState.pitch += (desiredPitch - topoState.pitch) * yawSpring;
      }

      const cosYaw = Math.cos(topoState.yaw);
      const sinYaw = Math.sin(topoState.yaw);
      const cosPitch = Math.cos(topoState.pitch);
      const sinPitch = Math.sin(topoState.pitch);

      // Top-left Live Telemetry Header
      const degNorm = (
        (((topoState.yaw * 180) / Math.PI) % 360 + 360) %
        360
      ).toFixed(1);
      const lockStr = String(activeIdx + 1).padStart(2, '0');
      ctx.font = `500 10px ${FONT_MONO}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        `SPHERE.3D // FIB-240 · LOCK: ${lockStr}/10 · θ: ${degNorm}°`,
        16,
        14
      );

      // Outer faint architectural framing ring & axis ticks around sphere stage
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.06, 0, Math.PI * 2);
      ctx.stroke();

      // 3D Wireframe Latitude & Longitude Meridian Arcs
      const wireSegs = 48;
      const latAngles = [-0.72, 0, 0.72];
      for (let l = 0; l < latAngles.length; l++) {
        const lat = latAngles[l];
        const uy = Math.sin(lat);
        const cr = Math.cos(lat);
        for (let pass = 0; pass < 2; pass++) {
          const wantFront = pass === 1;
          ctx.strokeStyle = wantFront
            ? 'rgba(255, 255, 255, 0.085)'
            : 'rgba(255, 255, 255, 0.035)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          let down = false;
          for (let s = 0; s <= wireSegs; s++) {
            const a = (s / wireSegs) * Math.PI * 2;
            const p = project3DPoint(
              cr * Math.cos(a),
              uy,
              cr * Math.sin(a),
              cosYaw,
              sinYaw,
              cosPitch,
              sinPitch,
              cx,
              cy,
              R
            );
            if ((p.zFront >= 0) === wantFront) {
              if (!down) {
                ctx.moveTo(p.px, p.py);
                down = true;
              } else {
                ctx.lineTo(p.px, p.py);
              }
            } else {
              down = false;
            }
          }
          ctx.stroke();
        }
      }

      for (let m = 0; m < 4; m++) {
        const lon = (m * Math.PI) / 4;
        const cLon = Math.cos(lon);
        const sLon = Math.sin(lon);
        for (let pass = 0; pass < 2; pass++) {
          const wantFront = pass === 1;
          ctx.strokeStyle = wantFront
            ? 'rgba(255, 255, 255, 0.08)'
            : 'rgba(255, 255, 255, 0.03)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          let down = false;
          for (let s = 0; s <= wireSegs; s++) {
            const a = (s / wireSegs) * Math.PI * 2;
            const ca = Math.cos(a);
            const p = project3DPoint(
              ca * cLon,
              Math.sin(a),
              ca * sLon,
              cosYaw,
              sinYaw,
              cosPitch,
              sinPitch,
              cx,
              cy,
              R
            );
            if ((p.zFront >= 0) === wantFront) {
              if (!down) {
                ctx.moveTo(p.px, p.py);
                down = true;
              } else {
                ctx.lineTo(p.px, p.py);
              }
            } else {
              down = false;
            }
          }
          ctx.stroke();
        }
      }

      // Precompute inclined equatorial orbital ring points (split back vs front for true 3D occlusion)
      const orbSteps = 64;
      const orbTilt = -0.36;
      const cosOrb = Math.cos(orbTilt);
      const sinOrb = Math.sin(orbTilt);
      const orbRadius = 1.17;
      const orbYaw = topoState.yaw * 0.45 + t * 0.18;
      const cosOrbYaw = Math.cos(orbYaw);
      const sinOrbYaw = Math.sin(orbYaw);
      const orbPts = [];
      for (let s = 0; s <= orbSteps; s++) {
        const a = (s / orbSteps) * Math.PI * 2;
        const ox0 = orbRadius * Math.cos(a);
        const oz0 = orbRadius * Math.sin(a);
        const ox = ox0 * cosOrb;
        const oy = ox0 * sinOrb;
        orbPts.push(
          project3DPoint(
            ox,
            oy,
            oz0,
            cosOrbYaw,
            sinOrbYaw,
            cosPitch,
            sinPitch,
            cx,
            cy,
            R
          )
        );
      }

      function drawOrbitalHalf(wantFront) {
        ctx.save();
        if (!wantFront) ctx.setLineDash([3, 5]);
        ctx.strokeStyle = wantFront
          ? 'rgba(255, 255, 255, 0.24)'
          : 'rgba(255, 255, 255, 0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        let down = false;
        for (let s = 0; s < orbPts.length; s++) {
          const p = orbPts[s];
          if ((p.zFront >= 0) === wantFront) {
            if (!down) {
              ctx.moveTo(p.px, p.py);
              down = true;
            } else {
              ctx.lineTo(p.px, p.py);
            }
          } else {
            down = false;
          }
        }
        ctx.stroke();
        ctx.restore();
      }

      // Back half of inclined orbital ring
      drawOrbitalHalf(false);

      // Project & depth-sort all 240 Fibonacci 3D nodes back-to-front
      const sortedIndices = new Array(NODE_COUNT);
      for (let i = 0; i < NODE_COUNT; i++) {
        const n = nodes[i];
        topoState.projected[i] = project3DPoint(
          n.x,
          n.y,
          n.z,
          cosYaw,
          sinYaw,
          cosPitch,
          sinPitch,
          cx,
          cy,
          R
        );
        sortedIndices[i] = i;
      }

      sortedIndices.sort(
        (a, b) => topoState.projected[a].zFront - topoState.projected[b].zFront
      );

      const neighborSet = new Set(activeAnchor.neighbors);

      function renderSphereNode(idx) {
        const n = nodes[idx];
        const p = topoState.projected[idx];
        const depth01 = clamp((p.zFront + 1) * 0.5, 0, 1); // 0 back -> 1 front
        const isActive = n.capIdx === activeIdx;
        const isHovered = topoState.hoveredNodeIdx === idx;
        const isNeighbor = neighborSet.has(idx);

        if (isActive) {
          return; // Active spotlight node rendered prominently on top with brackets & shockwaves
        }

        if (p.zFront < 0) {
          // Back hemisphere: smaller & dimmer (rgba 0.12..0.28)
          const alpha = 0.12 + depth01 * 0.32;
          const sz = n.capIdx >= 0 ? 3.5 : 2.5;
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.fillRect(
            Math.round(p.px - sz * 0.5),
            Math.round(p.py - sz * 0.5),
            Math.round(sz),
            Math.round(sz)
          );
          return;
        }

        // Front hemisphere: sharp & bright (rgba 0.45..0.95)
        if (n.capIdx >= 0 || isHovered || isNeighbor) {
          const alpha = isHovered
            ? 1
            : isNeighbor
              ? 0.88
              : clamp(0.55 + p.zFront * 0.4, 0.5, 0.95);
          const sz = n.capIdx >= 0 || isHovered ? 5 : 4;
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.fillRect(
            Math.round(p.px - sz * 0.5),
            Math.round(p.py - sz * 0.5),
            sz,
            sz
          );

          if (n.capIdx >= 0) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${(0.28 * alpha).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.strokeRect(
              Math.round(p.px - 4.5) + 0.5,
              Math.round(p.py - 4.5) + 0.5,
              9,
              9
            );
          }
        } else if (n.isAccent) {
          const alpha = clamp(0.5 + p.zFront * 0.42, 0.45, 0.92);
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.fillRect(Math.round(p.px - 2), Math.round(p.py - 2), 4, 4);
        } else {
          const alpha = clamp(0.45 + p.zFront * 0.36, 0.45, 0.82);
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.strokeRect(
            Math.round(p.px - 1.5) + 0.5,
            Math.round(p.py - 1.5) + 0.5,
            3,
            3
          );
        }
      }

      // Render back-hemisphere nodes first (zFront < 0)
      let splitIdx = 0;
      while (
        splitIdx < NODE_COUNT &&
        topoState.projected[sortedIndices[splitIdx]].zFront < 0
      ) {
        renderSphereNode(sortedIndices[splitIdx]);
        splitIdx++;
      }

      // YOYANT CORE 3D Gyroscopic Core Beacon at sphere center (occludes back hemisphere, sits behind front hemisphere)
      const coreGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 38);
      coreGlow.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
      coreGlow.addColorStop(0.5, 'rgba(255, 255, 255, 0.08)');
      coreGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fill();

      // Dual counter-rotating gyroscopic dashed rings
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.75);
      ctx.setLineDash([3, 3.5]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 15, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-t * 0.58);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 31, 13, -0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Pulsing core square + YOYANT CORE tag
      const corePulse = 0.5 + 0.5 * Math.sin(t * 3.4);
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.18 + 0.16 * corePulse).toFixed(3)})`;
      ctx.fillRect(cx - 5, cy - 5, 11, 11);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 2, cy - 2, 5, 5);

      ctx.font = `600 9px ${FONT_MONO}`;
      const coreText = 'YOYANT CORE';
      const coreBadgeW = Math.round(ctx.measureText(coreText).width + 12);
      const coreBadgeY = cy + 20;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.84)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.fillRect(
        Math.round(cx - coreBadgeW * 0.5) + 0.5,
        coreBadgeY + 0.5,
        coreBadgeW,
        16
      );
      ctx.strokeRect(
        Math.round(cx - coreBadgeW * 0.5) + 0.5,
        coreBadgeY + 0.5,
        coreBadgeW,
        16
      );
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(coreText, cx, coreBadgeY + 8.5);

      // Render front-hemisphere nodes (zFront >= 0)
      for (let i = splitIdx; i < NODE_COUNT; i++) {
        renderSphereNode(sortedIndices[i]);
      }

      // Front half of inclined orbital ring
      drawOrbitalHalf(true);

      // Active Node Flash, Constellation Burst, Targeting Brackets [ ] & 2 Shockwave Rings
      const ap = topoState.projected[activeAnchor.index];
      if (ap) {
        // Constellation burst links to 5 nearest 3D neighbors
        const burstFade = isStatic
          ? 0.36
          : 0.24 + 0.2 * Math.exp(-dwellSec * 1.4) + 0.08 * Math.sin(t * 4.2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${clamp(burstFade, 0.2, 0.52).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let nb = 0; nb < activeAnchor.neighbors.length; nb++) {
          const np = topoState.projected[activeAnchor.neighbors[nb]];
          if (!np) continue;
          ctx.moveTo(ap.px, ap.py);
          ctx.lineTo(np.px, np.py);
        }
        ctx.stroke();

        // 2 Expanding Radar Shockwave Rings
        const waveCycle = isStatic ? 0.38 : (dwellSec * 0.85) % 1;
        for (let wIdx = 0; wIdx < 2; wIdx++) {
          const wp = (waveCycle + wIdx * 0.46) % 1;
          const wr = 7 + wp * 27;
          const wa = (1 - wp) * 0.56;
          ctx.strokeStyle = `rgba(255, 255, 255, ${wa.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(ap.px, ap.py, wr, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Flash halo & bright #FFFFFF active 3D square
        const flashBoost = isStatic ? 0.35 : Math.exp(-dwellSec * 4.5);
        const nodeGlow = ctx.createRadialGradient(
          ap.px,
          ap.py,
          1,
          ap.px,
          ap.py,
          20
        );
        nodeGlow.addColorStop(
          0,
          `rgba(255, 255, 255, ${(0.42 + 0.35 * flashBoost).toFixed(3)})`
        );
        nodeGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = nodeGlow;
        ctx.beginPath();
        ctx.arc(ap.px, ap.py, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(ap.px - 3), Math.round(ap.py - 3), 6, 6);

        // Sharp targeting corner brackets [ ]
        const bracketHalf = 8.5 + 3 * flashBoost + 0.8 * Math.sin(t * 5);
        drawCornerBrackets(ctx, ap.px, ap.py, bracketHalf, 4, 0.95);
      }

      // Compute shooting pulse packet progress along active elbow polyline
      let packetU = 1;
      let hasArrived = true;
      let arrivalFlash = 0.4;
      if (!isStatic && !prefersReducedMotion) {
        const flightDur = 0.56;
        const subCycle = dwellSec % 1.15;
        packetU = easeOutCubic(clamp(subCycle / flightDur, 0, 1));
        hasArrived = dwellSec >= flightDur * 0.88;
        const sinceArrival = dwellSec - flightDur;
        arrivalFlash =
          sinceArrival >= 0
            ? 0.35 + 0.65 * Math.exp(-sinceArrival * 3.8)
            : 0.15;
      }

      // Dynamic Elbow Leader Lines + Shooting Data Packet + Right-Hand / Mobile Labels
      if (!isNarrow) {
        const rects = layout.rects;

        // 1) Inactive subtle leader lines (only when anchor is on front-right hemisphere so view stays clean)
        for (let k = 0; k < TOPOLOGY_LABELS.length; k++) {
          if (k === activeIdx) continue;
          const r = rects[k];
          const p = topoState.projected[anchorNodes[k].index];
          if (!p) continue;

          if (p.zFront > 0.18 && p.x2 > -0.08) {
            const elbowX = Math.round(
              Math.max(p.px + 16, cx + R * 1.12 + (k % 3) * 8)
            );
            const alpha = clamp((p.zFront - 0.18) * 0.16, 0.04, 0.12);
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.px + 4, snap(p.py));
            ctx.lineTo(snap(elbowX), snap(p.py));
            ctx.lineTo(snap(elbowX), snap(r.rowY));
            ctx.lineTo(r.indX - 6, snap(r.rowY));
            ctx.stroke();
          } else {
            // Subtle entry tick right before inactive indicator square
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(r.indX - 16, snap(r.rowY));
            ctx.lineTo(r.indX - 6, snap(r.rowY));
            ctx.stroke();
          }
        }

        // 2) Active Dynamic Orthogonal Elbow Line + Shooting 5x5px Square Pulse Packet
        const activeRow = rects[activeIdx];
        if (ap && activeRow) {
          const elbowX = Math.round(
            clamp(
              Math.max(ap.px + 22, cx + R * 1.14),
              cx + 24,
              activeRow.indX - 24
            )
          );
          const poly = [
            { x: ap.px + 6, y: ap.py },
            { x: elbowX, y: ap.py },
            { x: elbowX, y: activeRow.rowY },
            { x: activeRow.indX, y: activeRow.rowY }
          ];

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(poly[0].x, snap(poly[0].y));
          ctx.lineTo(snap(poly[1].x), snap(poly[1].y));
          ctx.lineTo(snap(poly[2].x), snap(poly[2].y));
          ctx.lineTo(poly[3].x, snap(poly[3].y));
          ctx.stroke();

          // Elbow joint micro-tick
          ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
          ctx.fillRect(elbowX - 1, Math.round(ap.py - 1), 3, 3);

          if (!isStatic && packetU < 0.995) {
            // Glowing monochrome comet wake along polyline
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let s = 0; s <= 8; s++) {
              const tu = clamp(packetU - (1 - s / 8) * 0.14, 0, 1);
              const tp = samplePolyline(poly, tu);
              if (s === 0) ctx.moveTo(tp.x, tp.y);
              else ctx.lineTo(tp.x, tp.y);
            }
            ctx.stroke();

            const pktPos = samplePolyline(poly, packetU);
            drawSquarePacket(ctx, pktPos.x, pktPos.y, 5, true);
          }
        }

        // 3) Right-Hand Stacked Column of 10 Capability Rows + Active Flash & Tech Tags
        const showTechTags = layout.colRight - layout.colLeft >= 310;

        for (let k = 0; k < TOPOLOGY_LABELS.length; k++) {
          const r = rects[k];
          const isAct = k === activeIdx;
          const rowY = r.rowY;
          const boxH = Math.min(34, Math.max(24, Math.round(r.h * 0.78)));
          const boxTop = Math.round(rowY - boxH * 0.5);

          if (isAct) {
            // Subtle architectural active frame + 2px solid white left bar
            ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
            ctx.lineWidth = 1;
            ctx.fillRect(
              r.indX - 10 + 0.5,
              boxTop + 0.5,
              r.colRight - (r.indX - 10),
              boxH
            );
            ctx.strokeRect(
              r.indX - 10 + 0.5,
              boxTop + 0.5,
              r.colRight - (r.indX - 10),
              boxH
            );

            ctx.fillStyle = '#ffffff';
            ctx.fillRect(r.indX - 10, boxTop, 2, boxH + 1);

            // Indicator square (▪) bright white flash + halo
            if (hasArrived) {
              const haloAlpha = clamp(0.24 + arrivalFlash * 0.45, 0.2, 0.78);
              ctx.strokeStyle = `rgba(255, 255, 255, ${haloAlpha.toFixed(3)})`;
              ctx.strokeRect(
                Math.round(r.indX - 5.5) + 0.5,
                Math.round(rowY - 5.5) + 0.5,
                11,
                11
              );
            }
            drawSquarePacket(ctx, r.indX, rowY, 5, true);
          } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
            ctx.fillRect(Math.round(r.indX - 2), Math.round(rowY - 2), 4, 4);
          }

          // Index 01..10
          const idxStr = String(k + 1).padStart(2, '0');
          ctx.font = `${isAct ? '600' : '500'} 10.5px ${FONT_MONO}`;
          ctx.fillStyle = isAct
            ? '#ffffff'
            : 'rgba(255, 255, 255, 0.36)';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(idxStr, r.indX + 13, rowY + 0.5);

          // Monospace Tech Tag on right
          let tagReserve = 12;
          if (showTechTags) {
            const tag = TOPOLOGY_TECH_TAGS[k];
            ctx.font = `500 9.5px ${FONT_MONO}`;
            const tagW = Math.ceil(ctx.measureText(tag).width) + 12;
            tagReserve = tagW + 18;
            const tagLeft = r.colRight - tagW - 8;

            if (isAct) {
              ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
              ctx.lineWidth = 1;
              ctx.fillRect(tagLeft + 0.5, Math.round(rowY - 8.5) + 0.5, tagW, 17);
              ctx.strokeRect(
                tagLeft + 0.5,
                Math.round(rowY - 8.5) + 0.5,
                tagW,
                17
              );
              ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
            } else {
              ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
            }
            ctx.textAlign = 'center';
            ctx.fillText(tag, tagLeft + tagW * 0.5, rowY + 0.5);
          }

          // Capability Title
          const titleX = r.indX + 38;
          const maxTitleW = Math.max(80, r.colRight - titleX - tagReserve);
          ctx.font = `${isAct ? '600' : '500'} 12.5px ${FONT_SANS}`;
          ctx.fillStyle = isAct
            ? '#ffffff'
            : 'rgba(255, 255, 255, 0.44)';
          ctx.textAlign = 'left';
          ctx.fillText(TOPOLOGY_LABELS[k], titleX, rowY + 0.5, maxTitleW);
        }
      } else {
        // Mobile (< 768px): Dynamic orthogonal pulse line from active 3D sphere anchor to active 2-column legend cell
        const rects = layout.rects;
        const activeCell = rects[activeIdx];

        if (ap && activeCell) {
          const midY = legendTop - 6;
          const targetX = activeCell.indX;
          const poly = [
            { x: ap.px, y: ap.py + 6 },
            { x: ap.px, y: midY },
            { x: targetX, y: midY },
            { x: targetX, y: activeCell.rowY - 4 }
          ];
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(snap(poly[0].x), poly[0].y);
          ctx.lineTo(snap(poly[1].x), snap(poly[1].y));
          ctx.lineTo(snap(poly[2].x), snap(poly[2].y));
          ctx.lineTo(snap(poly[3].x), poly[3].y);
          ctx.stroke();

          if (!isStatic && packetU < 0.995) {
            const pktPos = samplePolyline(poly, packetU);
            drawSquarePacket(ctx, pktPos.x, pktPos.y, 5, true);
          }
        }

        // Divider hairline above 2-column legend
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(12, snap(legendTop));
        ctx.lineTo(w - 12, snap(legendTop));
        ctx.stroke();

        for (let k = 0; k < TOPOLOGY_LABELS.length; k++) {
          const r = rects[k];
          const isAct = k === activeIdx;
          const cellY = r.rowY;

          if (isAct) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
            ctx.lineWidth = 1;
            ctx.fillRect(r.x + 0.5, r.y + 1.5, r.w - 1, r.h - 3);
            ctx.strokeRect(r.x + 0.5, r.y + 1.5, r.w - 1, r.h - 3);
            drawSquarePacket(ctx, r.indX, cellY, 5, true);
          } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.fillRect(Math.round(r.indX - 2), Math.round(cellY - 2), 4, 4);
          }

          const idxStr = String(k + 1).padStart(2, '0');
          ctx.font = `${isAct ? '600' : '500'} 9.5px ${FONT_MONO}`;
          ctx.fillStyle = isAct
            ? '#ffffff'
            : 'rgba(255, 255, 255, 0.42)';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(idxStr, r.indX + 8, cellY + 0.5);

          ctx.font = `${isAct ? '600' : '500'} 10.5px ${FONT_SANS}`;
          ctx.fillStyle = isAct
            ? '#ffffff'
            : 'rgba(255, 255, 255, 0.52)';
          ctx.fillText(
            TOPOLOGY_LABELS[k],
            r.indX + 25,
            cellY + 0.5,
            Math.max(40, r.w - 32)
          );
        }
      }
    }

    const controller = registerCanvasController(canvas, {
      resize: resizeTopology,
      draw: drawTopology,
      initialT: 0
    });

    function lockCapability(capIdx) {
      if (capIdx < 0 || capIdx >= TOPOLOGY_LABELS.length) return;
      const changed =
        topoState.lockedCapIdx !== capIdx || topoState.activeIndex !== capIdx;
      topoState.lockedCapIdx = capIdx;
      if (changed) {
        topoState.activeIndex = capIdx;
        topoState.activeSwitchT = controller ? controller.elapsed : 0;
        if (controller && (prefersReducedMotion || !controller.rafId)) {
          controller.renderNow();
        }
      }
    }

    function releaseLock() {
      if (topoState.lockedCapIdx >= 0) {
        const currentElapsed = controller ? controller.elapsed : 0;
        // Resume auto-cycle smoothly from the currently spotlighted item
        topoState.autoOffsetT =
          topoState.activeIndex * CYCLE_DURATION - currentElapsed + 0.65;
        topoState.lockedCapIdx = -1;
      }
    }

    function handlePointerAt(clientX, clientY, isClick) {
      const rect = canvas.getBoundingClientRect();
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      topoState.pointerX = lx;
      topoState.pointerY = ly;

      const hit = hitTestTopology(lx, ly);
      if (hit) {
        canvas.style.cursor = 'pointer';
        topoState.hoveredNodeIdx = hit.nodeIdx;
        lockCapability(hit.capIdx);
        if (isClick) {
          topoState.activeSwitchT = controller ? controller.elapsed : 0;
          if (controller && (prefersReducedMotion || !controller.rafId)) {
            controller.renderNow();
          }
        }
      } else {
        canvas.style.cursor = '';
        topoState.hoveredNodeIdx = -1;
        releaseLock();
        if (prefersReducedMotion && controller) {
          controller.renderNow();
        }
      }
    }

    function handlePointerLeave() {
      canvas.style.cursor = '';
      topoState.pointerX = -9999;
      topoState.pointerY = -9999;
      topoState.hoveredNodeIdx = -1;
      releaseLock();
      if (prefersReducedMotion && controller) {
        controller.renderNow();
      }
    }

    canvas.addEventListener('pointermove', (e) => {
      handlePointerAt(e.clientX, e.clientY, false);
    });
    canvas.addEventListener('mousemove', (e) => {
      handlePointerAt(e.clientX, e.clientY, false);
    });
    canvas.addEventListener('click', (e) => {
      handlePointerAt(e.clientX, e.clientY, true);
    });
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('mouseleave', handlePointerLeave);
  }

  /* ------------------------------------------------------------------------
     3. Finale Sweeping Horizon Arc (#finale-canvas inside #site-footer)
        Monumental ascending circular arc + 5 concentric echo arcs + 45° split tangent
     ------------------------------------------------------------------------ */
  function initFinaleCanvas() {
    const canvas = document.getElementById('finale-canvas');
    if (!canvas) return;

    const finaleState = { w: 1280, h: 520 };

    function resizeFinale(cvs, ctx) {
      const parent = cvs.parentElement;
      const rect = (parent || cvs).getBoundingClientRect();
      const w = Math.max(300, Math.round(rect.width || window.innerWidth || 1280));
      const h = Math.max(260, Math.round(rect.height || 520));
      finaleState.w = w;
      finaleState.h = h;

      const dpr = getDpr();
      const bw = Math.round(w * dpr);
      const bh = Math.round(h * dpr);
      if (cvs.width !== bw || cvs.height !== bh) {
        cvs.width = bw;
        cvs.height = bh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFinale(ctx, t) {
      const { w, h } = finaleState;
      ctx.clearRect(0, 0, w, h);

      // Gentle vertical ascent breathing
      const rise = Math.sin(t * 0.48) * 7;
      const R = Math.max(w * 0.92, h * 1.65, 760);
      const arcCx = w * 0.5;
      // Crest of primary arc sits gracefully behind upper-middle .finale-brand wordmark
      const crestY = Math.max(54, h * 0.19) - rise;
      const arcCy = crestY + R;

      // Subtle monochrome zenith atmospheric halo along the horizon crown
      const halo = ctx.createRadialGradient(
        arcCx,
        arcCy,
        Math.max(10, R - 90),
        arcCx,
        arcCy,
        R + 70
      );
      halo.addColorStop(0, 'rgba(255, 255, 255, 0)');
      halo.addColorStop(0.56, 'rgba(255, 255, 255, 0.045)');
      halo.addColorStop(0.62, 'rgba(255, 255, 255, 0.015)');
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      const spanAngle = Math.min(Math.PI * 0.46, Math.asin(Math.min(0.98, (w * 0.72) / R)));
      const aStart = -Math.PI / 2 - spanAngle;
      const aEnd = -Math.PI / 2 + spanAngle;

      // 5 Subtle Concentric Echo Arcs
      const echoSpecs = [
        { dr: 48, alpha: 0.07, dashed: true },
        { dr: 24, alpha: 0.13, dashed: false },
        { dr: -24, alpha: 0.15, dashed: false },
        { dr: -52, alpha: 0.09, dashed: true },
        { dr: -84, alpha: 0.055, dashed: false }
      ];

      for (let i = 0; i < echoSpecs.length; i++) {
        const spec = echoSpecs[i];
        const er = R + spec.dr;
        if (er <= 40) continue;
        ctx.save();
        if (spec.dashed) ctx.setLineDash([3, 8]);
        ctx.strokeStyle = `rgba(255, 255, 255, ${spec.alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(arcCx, arcCy, er, aStart, aEnd);
        ctx.stroke();
        ctx.restore();
      }

      // Monumental Primary Ascending Horizon Arc with horizontal edge vignette
      const arcGrad = ctx.createLinearGradient(0, crestY, w, crestY);
      arcGrad.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
      arcGrad.addColorStop(0.25, 'rgba(255, 255, 255, 0.34)');
      arcGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.54)');
      arcGrad.addColorStop(0.75, 'rgba(255, 255, 255, 0.34)');
      arcGrad.addColorStop(1, 'rgba(255, 255, 255, 0.06)');

      ctx.strokeStyle = arcGrad;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(arcCx, arcCy, R, aStart, aEnd);
      ctx.stroke();

      // 45° Split Tangent Hairline echoing Yoyant's 45° cleaved brand geometry
      // Place anchor gently to the upper-right of the crown
      const anchorAngle = -Math.PI / 2 + Math.min(0.22, spanAngle * 0.48);
      const ax = arcCx + R * Math.cos(anchorAngle);
      const ay = arcCy + R * Math.sin(anchorAngle);

      const diagLen = Math.max(w, h) * 0.42;
      const cos45 = Math.SQRT1_2;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ax - diagLen * cos45, ay + diagLen * cos45);
      ctx.lineTo(ax + diagLen * cos45, ay - diagLen * cos45);
      ctx.stroke();

      // Parallel 45° twin channel line (6px normal offset) for architectural cleavage
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
      ctx.beginPath();
      ctx.moveTo(ax - diagLen * cos45 + 4.5, ay + diagLen * cos45 + 4.5);
      ctx.lineTo(ax + diagLen * cos45 + 4.5, ay - diagLen * cos45 + 4.5);
      ctx.stroke();

      // Crisp 5x5px square anchor at 45° split intersection + slow gliding horizon node
      drawSquarePacket(ctx, ax, ay, 5, true);

      const glideAngle =
        -Math.PI / 2 + Math.sin(t * 0.32 + 0.8) * Math.min(0.34, spanAngle * 0.72);
      const gx = arcCx + R * Math.cos(glideAngle);
      const gy = arcCy + R * Math.sin(glideAngle);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(Math.round(gx - 2), Math.round(gy - 2), 4, 4);
    }

    registerCanvasController(canvas, {
      resize: resizeFinale,
      draw: drawFinale
    });
  }

  /* ------------------------------------------------------------------------
     Global Lifecycle Listeners (Visibility, Reduced-Motion, Resize)
     ------------------------------------------------------------------------ */
  function handleResizeAll() {
    for (let i = 0; i < controllers.length; i++) {
      const c = controllers[i];
      c.resize(c.canvas, c.ctx);
      c.renderNow();
    }
  }

  function init() {
    initServiceEmblems();
    initTopologyCanvas();
    initFinaleCanvas();

    document.addEventListener('visibilitychange', () => {
      for (let i = 0; i < controllers.length; i++) {
        controllers[i].syncPlayback();
      }
    });

    const onMotionChange = (e) => {
      prefersReducedMotion = Boolean(e.matches);
      for (let i = 0; i < controllers.length; i++) {
        controllers[i].syncPlayback();
      }
    };

    if (typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', onMotionChange);
    } else if (typeof motionQuery.addListener === 'function') {
      motionQuery.addListener(onMotionChange);
    }

    let resizeRaf = 0;
    window.addEventListener(
      'resize',
      () => {
        if (resizeRaf) return;
        resizeRaf = window.requestAnimationFrame(() => {
          resizeRaf = 0;
          handleResizeAll();
        });
      },
      { passive: true }
    );

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver((entries) => {
        for (let i = 0; i < entries.length; i++) {
          const target = entries[i].target;
          for (let j = 0; j < controllers.length; j++) {
            const c = controllers[j];
            if (c.canvas === target || c.canvas.parentElement === target) {
              c.resize(c.canvas, c.ctx);
              c.renderNow();
            }
          }
        }
      });

      const topo = document.getElementById('topology-canvas');
      if (topo && topo.parentElement) ro.observe(topo.parentElement);
      const footer = document.getElementById('site-footer');
      if (footer) ro.observe(footer);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
