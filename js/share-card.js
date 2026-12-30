/* MeteoPiura 2.0 — Generador de resúmenes en imagen (Post horizontal 1080×640
   e Historia / Estado vertical 1080×1920 9:16) con marca @renzo.phd.
   100 % en el navegador con Canvas (sin servidor ni coste). */

let SHARE_CARD_MODE = "lluvia";   /* "lluvia" | "rios" | "pronostico" | "dengue" | "dengue-ranking" */
let SHARE_CARD_FORMAT = "post";   /* "post" (1080×640) | "story" (1080×1920) */
let RENZO_LOGO_IMG = null;

function ensureBrandLogo(onReady){
  if(RENZO_LOGO_IMG && RENZO_LOGO_IMG.complete && RENZO_LOGO_IMG.naturalWidth > 0){
    return RENZO_LOGO_IMG;
  }
  if(!RENZO_LOGO_IMG){
    RENZO_LOGO_IMG = new Image();
    RENZO_LOGO_IMG.onload = ()=>{ if(typeof onReady === "function") onReady(); };
    RENZO_LOGO_IMG.src = "assets/renzophd-mark.png";
  }
  return null;
}

function drawRoundRect(ctx, x, y, w, h, r){
  ctx.beginPath();
  if(ctx.roundRect){ ctx.roundRect(x, y, w, h, r); }
  else {
    ctx.moveTo(x+r, y); ctx.lineTo(x+w-r, y); ctx.quadraticCurveTo(x+w, y, x+w, y+r);
    ctx.lineTo(x+w, y+h-r); ctx.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
    ctx.lineTo(x+r, y+h); ctx.quadraticCurveTo(x, y+h, x, y+h-r);
    ctx.lineTo(x, y+r); ctx.quadraticCurveTo(x, y, x+r, y);
  }
  ctx.closePath();
}

function wrapCanvasLines(ctx, text, maxW, maxLines){
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for(const w of words){
    const test = cur ? (cur + " " + w) : w;
    if(ctx.measureText(test).width <= maxW || !cur){
      cur = test;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if(cur) lines.push(cur);
  let truncated = false;
  if(maxLines && lines.length > maxLines){
    lines.length = maxLines;
    truncated = true;
  }
  const lastIdx = lines.length - 1;
  if(lastIdx >= 0 && (truncated || ctx.measureText(lines[lastIdx]).width > maxW)){
    let s = lines[lastIdx].replace(/[.,;:—–\s]+$/, "");
    while(s.length > 6 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1).replace(/\s+$/, "");
    lines[lastIdx] = s + "…";
  }
  return lines;
}

function buildShareCardData(mode){
  const D = GLOBAL_DEPT || "Piura";
  const nowStr = fechaHoraPeru12h() + " Perú";

  if(mode === "rios"){
    const groups = D === "Piura" ? ["piura","chira"] : (D === "Tumbes" ? ["tumb"] : ["lamb"]);
    const rivers = (DATA.rivers || []).filter(r => groups.includes(r.group));
    const alerts = deptRiverAlerts(D).sort((a,b) => (TL_RANK[b.k] - TL_RANK[a.k]) || ((b.v||0) - (a.v||0)));
    const worst = alerts[0] ? alerts[0].k : "g";
    const headline = worst==="r" ? `Alerta alta en ríos de ${D}`
      : worst==="o" ? `Peligro en ríos de ${D}`
      : worst==="y" ? `Ríos en vigilancia en ${D}`
      : `Ríos de ${D} en nivel normal`;
    const subtitle = alerts.length
      ? `${alerts.length} ${alerts.length>1?"estaciones sobre umbral oficial":"estación sobre umbral oficial"} · Aléjate de riberas y quebradas.`
      : `Todas las estaciones monitoreadas en ${D} siguen bajo umbral amarillo.`;
    const kpis = [];
    alerts.slice(0, 3).forEach(a=>{
      const u = a.u || "m³/s";
      const val = u==="m" ? fmtES(a.v,2)+" m" : fmtES(a.v, a.v>=100?0:1)+" "+u;
      kpis.push({ label: shortStationLabel(a.name), val, sub: `${TL_LEVELS[a.k][1]} · ${fmtTime12h(a.when)} · ${a.src}`, tone: a.k, trend: a.trend || null });
    });
    if(kpis.length < 3){
      rivers.forEach(r=>{
        if(kpis.length >= 3) return;
        const p = riverFreshest(r).primary;
        if(!p || kpis.some(k=>k.label===shortStationLabel(r.name))) return;
        const u = r.unit || "m³/s";
        const val = u==="m" ? fmtES(p.v,2)+" m" : fmtES(p.v, p.v>=100?0:1)+" "+u;
        kpis.push({ label: shortStationLabel(r.name), val, sub: `${p.src} · ${fmtTime12h(p.whenShort)}`, tone: p.k || "g", trend: riverTrend(r) });
      });
    }
    if(D === "Piura" && kpis.length < 3 && DATA.poechosDaily && DATA.poechosDaily.length){
      const last = DATA.poechosDaily[DATA.poechosDaily.length-1];
      kpis.push({ label:"Presa Poechos", val:fmtES(last[1],1)+" MMC", sub:fmtES(last[1]/426.3*100,1)+" % útil · "+last[0], tone:"info" });
    }
    return {
      theme: worst,
      kicker: `METEOPIURA · RÍOS EN ${D.toUpperCase()}`,
      time: nowStr,
      title: headline,
      subtitle,
      kpis: kpis.slice(0, 3),
      footer: "Fuentes: SENAMHI (PHISIS), PECHP / COER y GORE Piura · Consulta ciudadana no oficial"
    };
  }

  if(mode === "pronostico"){
    const zoneKey = FORECAST_ZONE || "piura";
    const z = FORECAST_ZONES[zoneKey] || {name: D, dept: D};
    const rows = (DATA.forecasts && DATA.forecasts[zoneKey]) || DATA.forecast || [];
    const next3 = rows.slice(0, 3);
    const maxRain = Math.max(0, ...next3.flatMap(f => [f.ecmwf||0, f.gfs||0]));
    const theme = maxRain > 60 ? "o" : (maxRain >= 30 ? "y" : "g");
    const kpis = next3.map(f => {
      const e = (f.ecmwf !== null && f.ecmwf !== undefined) ? fmtES(f.ecmwf, 1) : "—";
      const g = (f.gfs !== null && f.gfs !== undefined) ? fmtES(f.gfs, 1) : "—";
      const hi = Math.max(f.emax||0, f.gmax||0);
      const lo = Math.min(f.emin||99, f.gmin||99);
      const maxD = Math.max(f.ecmwf||0, f.gfs||0);
      const tone = maxD > 60 ? "o" : (maxD >= 30 ? "y" : (maxD >= 5 ? "info" : "g"));
      return {
        label: fmtDay(f.day),
        val: `${e} / ${g} mm`,
        sub: `ECMWF · GFS` + (hi > 0 && lo < 99 ? ` · ${fmtES(hi,0)}° / ${fmtES(lo,0)}°` : ""),
        tone
      };
    });
    return {
      theme,
      kicker: `METEOPIURA · PRONÓSTICO ${(z.name || D).toUpperCase()}`,
      time: nowStr,
      title: `Pronóstico para ${z.name || D}`,
      subtitle: "Comparativa diaria de lluvia estimada: Europeo (ECMWF) vs EE. UU. (GFS).",
      kpis: kpis.slice(0, 3),
      footer: "Fuente: Open-Meteo (ECMWF IFS y GFS) · Pronóstico referencial por punto"
    };
  }

  if(mode === "dengue-ranking"){
    const rk = dengueRankingData();
    return {
      theme: "o",
      kicker: "METEOPIURA · TOP 5 DENGUE PERÚ",
      time: rk.fecha ? `Corte CDC-MINSA: ${fmtTime12h(rk.fecha)}` : nowStr,
      title: "Top 5 dengue en Perú",
      subtitle: "Periodo: " + rk.periodLabel,
      kpis: [],
      ranking: rk,
      footer: `Fuentes: CDC-MINSA (corte ${rk.fecha}) e INEI · Consulta ciudadana no oficial`
    };
  }

  if(mode === "dengue"){
    const dg = DATA.dengue || {};
    const t = dg.t || {};
    const keyMap = {Piura:"piura", Tumbes:"tumbes", Lambayeque:"lambayeque"};
    const kpis = ["Piura","Lambayeque","Tumbes"].map(dep=>{
      const tot = t[keyMap[dep]];
      const r15 = dg.weekly ? dengueCasesFor(dep, "fortnight") : null;
      const rate = typeof dengueRateFor === "function" ? dengueRateFor(dep, "year") : null;
      return {
        label: dep,
        val: fmtInt(tot),
        sub: r15 !== null ? `15 d: ${fmtInt(r15)}` + (rate ? ` · ${fmtES(rate,0)} /100k` : "") : "Acumulado 2026",
        tone: dep === D ? "o" : "info"
      };
    });
    return {
      theme: "o",
      kicker: "METEOPIURA · DENGUE NORTE DEL PERÚ",
      time: t.fecha ? `Corte CDC-MINSA: ${fmtTime12h(t.fecha)}` : nowStr,
      title: `Perú acumula ${fmtInt(t.total)} casos en 2026`,
      subtitle: "Ante fiebre alta, dolor de cabeza o detrás de los ojos, acude a un centro de salud.",
      kpis,
      footer: "Fuente: CDC-MINSA (Sala Situacional Diaria, 8:00 a. m.) e INEI · No te automediques"
    };
  }

  // Default: lluvia + resumen departamental
  const rAlerts = deptRiverAlerts(D), nAlerts = deptRainAlerts(D);
  let worst = "g";
  rAlerts.forEach(a=>{ if(TL_RANK[a.k] > TL_RANK[worst]) worst = a.k; });
  nAlerts.forEach(a=>{ if(TL_RANK[a.k] > TL_RANK[worst]) worst = a.k; });
  const c = tlContent(worst, rAlerts[0]||null, nAlerts[0]||null, D);
  const cleanTitle = c.title.replace(/^[^\wÁÉÍÓÚÑáéíóúñ]+/,"").trim();
  const kpis = [];
  const pts = ((DATA.senamhi_now||{}).points||[]).filter(p=>p.dept===D && p.near);
  const pLive = pts.find(p=>provOfZone(p)===RAIN_PROV) || pts[0];
  if(pLive){
    kpis.push({
      label: `${pLive.name} ahora`,
      val: (pLive.mm_h!==null && pLive.mm_h!==undefined) ? `${fmtH(pLive.mm_h)} mm/h` : "Sin dato",
      sub: (pLive.temp_c!==null && pLive.temp_c!==undefined) ? `${fmtH(pLive.temp_c)} °C · ${fmtTime12h(pLive.time)}` : fmtTime12h(pLive.time),
      tone: (pLive.mm_h > 0) ? "info" : "g"
    });
  }
  if(nAlerts.length){
    const topN = nAlerts.sort((a,b)=>(b.mm||0)-(a.mm||0))[0];
    kpis.push({ label:`Mayor lluvia · ${topN.name}`, val:fmt(topN.mm), sub:`${topN.src} · ${fmtTime12h(topN.when)}`, tone:topN.k });
  } else {
    const sts = (DATA.senamhi && DATA.senamhi.stations ? DATA.senamhi.stations : []).filter(s=>s.dept===D && s.mm!==null && s.mm!==undefined).sort((a,b)=>(b.mm||0)-(a.mm||0));
    if(sts[0]) kpis.push({ label:`Mayor lluvia · ${sts[0].name}`, val:fmt(sts[0].mm), sub:`SENAMHI · ${fmtTime12h(DATA.senamhi.date)}`, tone:"g" });
  }
  if(rAlerts.length){
    const topR = rAlerts.sort((a,b)=>(TL_RANK[b.k]-TL_RANK[a.k]) || ((b.v||0)-(a.v||0)))[0];
    const u = topR.u || "m³/s";
    kpis.push({ label:`Río · ${shortStationLabel(topR.name)}`, val:fmtES(topR.v, u==="m"?2:0)+" "+u, sub:`${TL_LEVELS[topR.k][1]} · ${fmtTime12h(topR.when)} · ${topR.src}`, tone:topR.k, trend: topR.trend || null });
  } else if(D === "Piura" && DATA.poechosDaily && DATA.poechosDaily.length){
    const last = DATA.poechosDaily[DATA.poechosDaily.length-1];
    kpis.push({ label:"Presa Poechos", val:fmtES(last[1],1)+" MMC", sub:fmtES(last[1]/426.3*100,1)+" % útil", tone:"info" });
  }
  return {
    theme: worst,
    kicker: `METEOPIURA · ${D.toUpperCase()} HOY`,
    time: nowStr,
    title: cleanTitle,
    subtitle: c.sentence,
    kpis: kpis.slice(0, 3),
    footer: "Fuentes: UDEP, SENAMHI (PHISIS y Observatorio), PECHP / COER y GORE Piura"
  };
}

function drawRenzoBadge(ctx, bx, by, badgeW, badgeH){
  ctx.fillStyle = "#1B2C50";
  drawRoundRect(ctx, bx, by, badgeW, badgeH, Math.round(badgeH * 0.28)); ctx.fill();
  ctx.strokeStyle = "rgba(244,237,225,0.3)";
  ctx.lineWidth = 2; ctx.stroke();

  const logoImg = ensureBrandLogo(()=>drawShareCard(SHARE_CARD_MODE, SHARE_CARD_FORMAT));
  const lh = Math.round(badgeH * 0.62);
  let textStartX = bx + Math.round(badgeH * 0.96);
  if(logoImg){
    const lw = Math.round(lh * (logoImg.naturalWidth / logoImg.naturalHeight));
    const lx = bx + Math.round(badgeH * 0.24);
    ctx.drawImage(logoImg, lx, by + Math.round((badgeH - lh) / 2), lw, lh);
    textStartX = lx + lw + Math.round(badgeH * 0.18);
  } else {
    ctx.fillStyle = "#F4EDE1";
    ctx.font = `900 ${Math.round(badgeH * 0.5)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.fillText("R", bx + 20, by + Math.round(badgeH * 0.68));
  }
  const fontSize = Math.round(badgeH * 0.34);
  const ty = by + Math.round(badgeH * 0.62);
  ctx.font = `800 ${fontSize}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  ctx.fillStyle = "#F4EDE1";
  ctx.fillText("@renzo", textStartX, ty);
  const w1 = ctx.measureText("@renzo").width;
  ctx.fillStyle = "#E05A47";
  ctx.fillText(".", textStartX + w1, ty);
  const w2 = ctx.measureText(".").width;
  ctx.fillStyle = "#F4EDE1";
  ctx.fillText("phd", textStartX + w1 + w2, ty);
}

/* Insignia de tendencia hidrológica: ▲ rojo Subió / ▸ neutro Igual / ▼ verde Bajó.
   Sin flecha si no hay medición anterior comparable (dir null). */
function trendPillSpec(trend){
  if(!trend || !trend.dir) return null;
  return {
    up:   {txt:"▲ Subió", col:"#f87171", bg:"rgba(248,113,113,0.18)"},
    flat: {txt:"▸ Igual", col:"#cbd5e1", bg:"rgba(148,163,184,0.18)"},
    down: {txt:"▼ Bajó",  col:"#4ade80", bg:"rgba(74,222,128,0.18)"}
  }[trend.dir] || null;
}
function drawTrendPill(ctx, trend, rightX, topY, fontPx, pillH){
  const spec = trendPillSpec(trend);
  if(!spec) return 0;
  ctx.font = `800 ${fontPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  const w = Math.ceil(ctx.measureText(spec.txt).width) + Math.round(fontPx * 1.1);
  ctx.fillStyle = spec.bg;
  drawRoundRect(ctx, rightX - w, topY, w, pillH, pillH / 2); ctx.fill();
  ctx.strokeStyle = spec.col;
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = spec.col;
  ctx.fillText(spec.txt, rightX - w + Math.round(fontPx * 0.55), topY + Math.round(pillH * 0.68));
  return w;
}

function drawShareCard(mode, format){
  SHARE_CARD_MODE = mode || SHARE_CARD_MODE || "lluvia";
  SHARE_CARD_FORMAT = format || SHARE_CARD_FORMAT || "post";
  const canvas = document.getElementById("shareCardCanvas");
  if(!canvas) return;
  const isStory = (SHARE_CARD_FORMAT === "story");
  const W = 1080, H = isStory ? 1920 : 640;
  if(canvas.width !== W || canvas.height !== H){
    canvas.width = W;
    canvas.height = H;
  }
  canvas.classList.toggle("is-story", isStory);

  const ctx = canvas.getContext("2d");
  const info = buildShareCardData(SHARE_CARD_MODE);
  const accentCol = {r:"#ef4444", o:"#f97316", y:"#eab308", g:"#22c55e", n:"#94a3b8"}[info.theme] || "#38bdf8";
  const dotCol = {r:"#f87171", o:"#fb923c", y:"#facc15", g:"#4ade80", info:"#38bdf8"};

  // Fondo azul institucional MeteoPiura
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#0b1a38");
  g.addColorStop(0.55, "#14264A");
  g.addColorStop(1, "#1e4b85");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Franja superior de severidad
  ctx.fillStyle = accentCol;
  ctx.fillRect(0, 0, W, isStory ? 16 : 10);

  // Halo decorativo sutil
  const rad = ctx.createRadialGradient(W * 0.85, H * 0.14, 24, W * 0.85, H * 0.14, isStory ? 520 : 360);
  rad.addColorStop(0, "rgba(56,189,248,0.16)");
  rad.addColorStop(1, "rgba(56,189,248,0)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);

  if(SHARE_CARD_MODE === "dengue-ranking"){
    drawDengueRanking(ctx, info, isStory, W, H);
  } else if(isStory){
    /* ======= FORMATO HISTORIA / ESTADO (9:16 — 1080×1920) ======= */
    const padX = 72;
    let y = 136;

    // Kicker pill + severidad
    ctx.font = "800 26px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = Math.min(W - padX * 2, ctx.measureText(info.kicker).width + 82);
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, y, kw, 60, 30); ctx.fill();
    ctx.fillStyle = accentCol;
    ctx.beginPath(); ctx.arc(padX + 32, y + 30, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(info.kicker, padX + 56, y + 39);

    // Fecha / hora debajo
    y += 94;
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = "600 26px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(info.time, padX, y);

    // Titular grande (auto-ajusta tamaño si supera 2 líneas para no cortar texto)
    y += 72;
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 62px 'Plus Jakarta Sans', system-ui, sans-serif";
    let titleLines = wrapCanvasLines(ctx, info.title, W - padX * 2, 0);
    let titleStep = 74;
    if(titleLines.length > 2){
      ctx.font = "800 52px 'Plus Jakarta Sans', system-ui, sans-serif";
      titleLines = wrapCanvasLines(ctx, info.title, W - padX * 2, 2);
      titleStep = 64;
    }
    titleLines.forEach(line => { ctx.fillText(line, padX, y); y += titleStep; });

    // Bajada ciudadana (hasta 3 líneas completas sin recortar frases)
    if(info.subtitle){
      y += 4;
      ctx.fillStyle = "rgba(226,232,240,0.92)";
      ctx.font = "500 30px 'Plus Jakarta Sans', system-ui, sans-serif";
      const subLines = wrapCanvasLines(ctx, info.subtitle, W - padX * 2, 3);
      subLines.forEach(line => { ctx.fillText(line, padX, y); y += 42; });
    }

    // 3 tarjetas KPI apiladas a ancho completo
    y += 32;
    const cardW = W - padX * 2;
    const cardH = 242;
    const gap = 26;
    info.kpis.forEach((k) => {
      ctx.fillStyle = "rgba(255,255,255,0.10)";
      drawRoundRect(ctx, padX, y, cardW, cardH, 32); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.20)";
      ctx.lineWidth = 2.5; ctx.stroke();

      // Barra lateral de tono en la tarjeta
      ctx.fillStyle = dotCol[k.tone] || "#38bdf8";
      drawRoundRect(ctx, padX + 24, y + 30, 10, cardH - 60, 5); ctx.fill();

      const pillW = drawTrendPill(ctx, k.trend, padX + cardW - 24, y + 26, 26, 46);
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = "700 30px 'Plus Jakarta Sans', system-ui, sans-serif";
      let lblS = k.label;
      const lblMaxS = cardW - 58 - 24 - (pillW ? pillW + 18 : 0);
      while(lblS.length > 8 && ctx.measureText(lblS).width > lblMaxS) lblS = lblS.slice(0,-2) + "…";
      ctx.fillText(lblS, padX + 58, y + 62);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 70px 'Plus Jakarta Sans', system-ui, sans-serif";
      if(ctx.measureText(k.val).width > cardW - 96) ctx.font = "800 54px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(k.val, padX + 58, y + 152);

      ctx.fillStyle = "rgba(226,232,240,0.85)";
      ctx.font = "600 26px 'Plus Jakarta Sans', system-ui, sans-serif";
      const subTxt = wrapCanvasLines(ctx, k.sub || "", cardW - 96, 1)[0] || "";
      ctx.fillText(subTxt, padX + 58, y + 204);

      y += cardH + gap;
    });

    // Bloque inferior (zona segura para Historias IG / Estados WA)
    const footY = H - 310;
    ctx.fillStyle = "rgba(7,15,32,0.52)";
    drawRoundRect(ctx, padX, footY, cardW, 188, 30); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 34px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("meteopiura.pages.dev", padX + 34, footY + 66);

    ctx.fillStyle = "rgba(226,232,240,0.82)";
    ctx.font = "500 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    const fLines = wrapCanvasLines(ctx, info.footer, cardW - 360, 2);
    fLines.forEach((ln, idx) => ctx.fillText(ln, padX + 34, footY + 114 + idx * 30));

    drawRenzoBadge(ctx, padX + cardW - 306, footY + 52, 276, 82);

  } else {
    /* ======= FORMATO POST / CHAT HORIZONTAL (1080×640) ======= */
    ctx.font = "700 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = ctx.measureText(info.kicker).width + 64;
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, 48, 42, kw, 46, 23); ctx.fill();
    ctx.fillStyle = accentCol;
    ctx.beginPath(); ctx.arc(72, 65, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(info.kicker, 90, 72);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(info.time, W - 48, 72);
    ctx.textAlign = "left";

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
    if(ctx.measureText(info.title).width > W - 96){
      ctx.font = "800 35px 'Plus Jakarta Sans', system-ui, sans-serif";
    }
    ctx.fillText(info.title, 48, 158);

    const count = Math.max(1, info.kpis.length);
    const gap = 22;
    const cardW = (W - 96 - gap * (count - 1)) / count;
    info.kpis.forEach((k, i)=>{
      const x = 48 + i * (cardW + gap), y = 205, h = 225;
      ctx.fillStyle = "rgba(255,255,255,0.11)";
      drawRoundRect(ctx, x, y, cardW, h, 24); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 2; ctx.stroke();

      ctx.fillStyle = dotCol[k.tone] || "#38bdf8";
      ctx.beginPath(); ctx.arc(x + 28, y + 38, 7, 0, Math.PI * 2); ctx.fill();

      const pillW = drawTrendPill(ctx, k.trend, x + cardW - 14, y + 14, 17, 34);
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = "700 20px 'Plus Jakarta Sans', system-ui, sans-serif";
      let lbl = k.label;
      const lblMax = cardW - 46 - 14 - (pillW ? pillW + 10 : 0);
      while(lbl.length > 8 && ctx.measureText(lbl).width > lblMax) lbl = lbl.slice(0,-2) + "…";
      ctx.fillText(lbl, x + 46, y + 45);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 42px 'Plus Jakarta Sans', system-ui, sans-serif";
      if(ctx.measureText(k.val).width > cardW - 44) ctx.font = "800 30px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(k.val, x + 24, y + 128);

      ctx.fillStyle = "rgba(255,255,255,0.82)";
      /* Sub-línea sin recorte: abrevia fuentes largas y, si aún no cabe
         en una línea, baja la fuente y envuelve en 2 líneas. */
      let sub = (k.sub || "")
        .replace(/PHISIS\s*\/\s*SENAMHI/g, "PHISIS")
        .replace(/SENAMHI\s*\/\s*PHISIS/g, "PHISIS")
        .replace(/PECHP\s*\/\s*COER/g, "PECHP")
        .replace(/COER\s*\/\s*PECHP/g, "PECHP")
        .replace(/GORE Piura/g, "GORE");
      let subPx = 18, subLines = [];
      for(const px of [18, 17, 16, 15, 14]){
        subPx = px;
        ctx.font = `600 ${px}px 'Plus Jakarta Sans', system-ui, sans-serif`;
        subLines = wrapCanvasLines(ctx, sub, cardW - 40, 0);
        if(subLines.length <= 2) break;
      }
      if(subLines.length <= 1){
        ctx.fillText(subLines[0] || "", x + 24, y + 186);
      } else {
        ctx.fillText(subLines[0], x + 24, y + 168);
        ctx.fillText(subLines.slice(1).join(" "), x + 24, y + 168 + subPx + 6);
      }
    });

    ctx.fillStyle = "rgba(7,15,32,0.52)";
    ctx.fillRect(0, H - 118, W, 118);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, H - 118); ctx.lineTo(W, H - 118); ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("meteopiura.pages.dev", 48, H - 68);
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    let ftr = info.footer;
    for(const px of [17, 16, 15, 14]){
      ctx.font = `500 ${px}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      if(ctx.measureText(ftr).width <= W - 360) break;
    }
    ctx.fillText(ftr, 48, H - 30);

    drawRenzoBadge(ctx, W - 48 - 248, H - 93, 248, 68);
  }

  // Sincronizar pestañas de contenido, formato, descarga y enlaces rápidos
  document.querySelectorAll("#shareCardTabs button").forEach(b=>{
    b.classList.toggle("active", b.dataset.mode === SHARE_CARD_MODE);
  });
  document.querySelectorAll("#shareCardFormatTabs button").forEach(b=>{
    b.classList.toggle("active", b.dataset.format === SHARE_CARD_FORMAT);
  });
  const dl = document.getElementById("shareCardDownload");
  if(dl){
    dl.href = canvas.toDataURL("image/png");
    dl.download = shareCardFilename();
  }
  syncShareRankingControls();
  syncShareModalLinks();
}

function setShareCardFormat(fmt){
  drawShareCard(SHARE_CARD_MODE, fmt);
}

function syncShareModalLinks(){
  const wa = document.getElementById("shareModalWaLink");
  if(wa && typeof buildShareText === "function"){
    wa.href = "https://wa.me/?text=" + encodeURIComponent(buildShareText(SHARE_CARD_MODE));
  }
}

function setShareCardHint(msg){
  const el = document.getElementById("shareCardHint");
  if(!el) return;
  if(!msg){ el.style.display = "none"; el.textContent = ""; return; }
  el.textContent = msg;
  el.style.display = "";
}

function supportsNativeFileShare(){
  try{
    if(!navigator.share || !navigator.canShare) return false;
    const probe = new File([new Uint8Array([0])], "t.png", {type:"image/png"});
    return navigator.canShare({files:[probe]});
  }catch(e){ return false; }
}

function openShareCard(mode){
  const modal = document.getElementById("shareCardModal");
  if(!modal) return;
  setShareCardHint("");
  drawShareCard(mode || "lluvia", SHARE_CARD_FORMAT || "post");
  const nativeBtn = document.getElementById("shareCardNativeBtn");
  if(nativeBtn) nativeBtn.style.display = supportsNativeFileShare() ? "" : "none";
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeShareCard(){
  const modal = document.getElementById("shareCardModal");
  if(modal) modal.classList.remove("open");
  setShareCardHint("");
  document.body.style.overflow = "";
}

async function shareShareCardNative(){
  const canvas = document.getElementById("shareCardCanvas");
  if(!canvas) return;
  const info = buildShareCardData(SHARE_CARD_MODE);
  const filename = shareCardFilename();
  const shareText = typeof buildShareText === "function"
    ? buildShareText(SHARE_CARD_MODE)
    : `MeteoPiura — ${info.title} (${info.time}). https://meteopiura.pages.dev`;

  try{
    const blob = await new Promise(res => canvas.toBlob(res, "image/png"));
    if(blob && navigator.share && navigator.canShare){
      const file = new File([blob], filename, {type:"image/png"});
      if(navigator.canShare({files:[file]})){
        await navigator.share({
          title: `MeteoPiura — ${info.title}`,
          text: shareText,
          files: [file]
        });
        setShareCardHint("");
        return;
      }
    }
    const dl = document.getElementById("shareCardDownload");
    if(dl){ dl.click(); }
    setShareCardHint("Imagen guardada: súbela desde tu galería a tu Estado de WhatsApp, Historia de Instagram o publicación de Facebook.");
  }catch(e){
    if(e && e.name === "AbortError") return;
    setShareCardHint("Usa «Descargar imagen» para guardarla y compartirla desde tu galería.");
  }
}

/* ===== Ranking Top 5 dengue por departamento ===== */
let SHARE_RANKING_VIEW = "ambos"; /* "ambos" | "casos" | "tasa" */

function dengueRankingData(){
  const dg = DATA.dengue || {};
  const w = dengueWindow || "fortnight";
  const sel = document.getElementById("dengueWindow");
  let periodLabel = (DENGUE_WINDOWS[w] && DENGUE_WINDOWS[w].label) || w;
  if(sel && sel.value === w && sel.selectedIndex >= 0){
    periodLabel = sel.options[sel.selectedIndex].textContent.trim() || periodLabel;
  }
  const rows = (dg.departamentos || []).map(d=>{
    const cases = dengueCasesFor(d.name, w);
    const pop = PERU_POP_2026[d.name] || null;
    return {name:d.name, cases, pop, rate: pop ? cases / pop * 100000 : 0};
  });
  const byCases = [...rows].sort((a,b)=>(b.cases-a.cases) || (b.rate-a.rate));
  const byRate = [...rows].sort((a,b)=>(b.rate-a.rate) || (b.cases-a.cases));
  const total = rows.reduce((s,r)=>s+r.cases, 0);
  const D = GLOBAL_DEPT || "Piura";
  return {
    window: w, periodLabel, fecha: (dg.t && dg.t.fecha) || "",
    rows, topCases: byCases.slice(0,5), topRate: byRate.slice(0,5),
    total, totalRate: PERU_POP_TOTAL_2026 ? total / PERU_POP_TOTAL_2026 * 100000 : 0,
    dept: D,
    rankCases: byCases.findIndex(r=>r.name===D) + 1,
    rankRate: byRate.findIndex(r=>r.name===D) + 1
  };
}

function shareCardFilename(){
  if(SHARE_CARD_MODE === "dengue-ranking"){
    return `meteopiura-dengue-top5-${SHARE_RANKING_VIEW}-${dengueWindow}-${SHARE_CARD_FORMAT}.png`;
  }
  return `meteopiura-${SHARE_CARD_MODE}-${SHARE_CARD_FORMAT}-${(GLOBAL_DEPT||"piura").toLowerCase()}.png`;
}

function syncShareRankingControls(){
  const box = document.getElementById("shareRankingControls");
  if(!box) return;
  const show = SHARE_CARD_MODE === "dengue-ranking";
  box.style.display = show ? "" : "none";
  if(!show) return;
  const sel = document.getElementById("shareRankingWindow");
  if(sel){
    sel.innerHTML = Object.entries(DENGUE_WINDOWS).map(([k,v])=>
      `<option value="${k}">${v.label || k}</option>`).join("");
    sel.value = dengueWindow;
  }
  box.querySelectorAll(".share-ranking-view button").forEach(b=>{
    b.classList.toggle("active", b.dataset.view === SHARE_RANKING_VIEW);
  });
}

function setShareRankingView(v){
  SHARE_RANKING_VIEW = ["ambos","casos","tasa"].includes(v) ? v : "ambos";
  drawShareCard("dengue-ranking", SHARE_CARD_FORMAT);
}

function changeShareRankingWindow(w){
  const sel = document.getElementById("dengueWindow");
  if(sel) sel.value = w;
  if(typeof changeDengueWindow === "function") changeDengueWindow(w);
  else dengueWindow = w;
  drawShareCard("dengue-ranking", SHARE_CARD_FORMAT);
}

function rankingRow(ctx, x, y, w, h, rank, r, metric, maxVal, fontPx, dept){
  const isDept = r.name === dept;
  if(isDept){
    ctx.fillStyle = "rgba(249,115,22,0.24)";
    drawRoundRect(ctx, x, y, w, h, Math.min(14, h/3)); ctx.fill();
    ctx.strokeStyle = "#fb923c"; ctx.lineWidth = 2; ctx.stroke();
  }
  const val = metric === "rate" ? r.rate : r.cases;
  const valTxt = metric === "rate" ? fmtES(r.rate, 1) : fmtInt(r.cases);
  const rankW = fontPx * 1.7, valW = fontPx * 4.4;
  ctx.fillStyle = isDept ? "#fdba74" : "rgba(255,255,255,0.75)";
  ctx.font = `800 ${fontPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText(rank + ".", x + rankW, y + h/2 + fontPx*0.36);
  ctx.textAlign = "left";
  const nameX = x + rankW + 10;
  const barX = nameX + w * 0.34;
  const barW = Math.max(30, x + w - valW - barX - 12);
  ctx.fillStyle = "#ffffff";
  ctx.font = `${isDept ? 800 : 600} ${fontPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  let nm = r.name;
  while(nm.length > 4 && ctx.measureText(nm).width > w*0.33) nm = nm.slice(0,-2) + "…";
  ctx.fillText(nm, nameX, y + h/2 + fontPx*0.36);
  const bh = Math.max(8, h * 0.34);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  drawRoundRect(ctx, barX, y + (h-bh)/2, barW, bh, bh/2); ctx.fill();
  ctx.fillStyle = isDept ? "#fb923c" : (metric === "rate" ? "#38bdf8" : "#f97316");
  const fw = maxVal > 0 ? Math.max(6, barW * val / maxVal) : 6;
  drawRoundRect(ctx, barX, y + (h-bh)/2, fw, bh, bh/2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${fontPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText(valTxt, x + w - 8, y + h/2 + fontPx*0.36);
  ctx.textAlign = "left";
}

function rankingBlock(ctx, x, y, w, title, sub, list, metric, rowH, gap, fontPx, dept, outsideNote){
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${Math.round(fontPx*1.08)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  ctx.fillText(title, x, y + fontPx);
  if(sub){
    ctx.fillStyle = "rgba(226,232,240,0.85)";
    ctx.font = `600 ${Math.round(fontPx*0.82)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.textAlign = "right"; ctx.fillText(sub, x + w, y + fontPx); ctx.textAlign = "left";
  }
  const maxVal = Math.max(0.1, ...list.map(r=> metric === "rate" ? r.rate : r.cases));
  let ry = y + fontPx + 12;
  list.forEach((r,i)=>{ rankingRow(ctx, x, ry, w, rowH, i+1, r, metric, maxVal, fontPx, dept); ry += rowH + gap; });
  if(outsideNote){
    ctx.fillStyle = "#fdba74";
    ctx.font = `700 ${Math.round(fontPx*0.85)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.fillText(outsideNote, x, ry + fontPx*0.7);
    ry += fontPx;
  }
  return ry;
}

function drawDengueRanking(ctx, info, isStory, W, H){
  const rk = info.ranking;
  const view = SHARE_RANKING_VIEW;
  if(isStory){
    const padX = 64, cardW = W - padX*2;
    let y = 124;
    ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = Math.min(cardW, ctx.measureText(info.kicker).width + 82);
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, y, kw, 58, 29); ctx.fill();
    ctx.fillStyle = "#f97316";
    ctx.beginPath(); ctx.arc(padX+31, y+29, 10, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(info.kicker, padX+55, y+38);
    y += 128;
    ctx.font = "800 58px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("Top 5 dengue en Perú", padX, y);
    y += 26;
    ctx.font = "800 30px 'Plus Jakarta Sans', system-ui, sans-serif";
    const pLines = wrapCanvasLines(ctx, "Periodo: " + rk.periodLabel, cardW - 48, 2);
    const pillH = pLines.length * 40 + 24;
    ctx.fillStyle = "#f97316";
    drawRoundRect(ctx, padX, y, cardW, pillH, 20); ctx.fill();
    ctx.fillStyle = "#ffffff";
    pLines.forEach((ln,i)=>ctx.fillText(ln, padX+24, y + 44 + i*40));
    y += pillH + 46;
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "600 27px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(`Total Perú: ${fmtInt(rk.total)} casos · Promedio: ${fmtES(rk.totalRate,1)} / 100 mil hab. · Corte ${rk.fecha}`, padX, y);
    const noteC = rk.rankCases > 5 ? `${rk.dept}: ${rk.rankCases}.º en casos` : "";
    const noteR = rk.rankRate > 5 ? `${rk.dept}: ${rk.rankRate}.º por 100 mil hab.` : "";
    if(view === "ambos"){
      rankingBlock(ctx, padX, 382, cardW, "TOP 5 · CASOS TOTALES", "", rk.topCases, "cases", 88, 12, 34, rk.dept, noteC);
      rankingBlock(ctx, padX, 960, cardW, "TOP 5 · POR CADA 100 MIL HAB.", "", rk.topRate, "rate", 88, 12, 34, rk.dept, noteR);
    } else {
      const list = view === "casos" ? rk.topCases : rk.topRate;
      const metric = view === "casos" ? "cases" : "rate";
      const title = view === "casos" ? "TOP 5 · CASOS TOTALES" : "TOP 5 · POR CADA 100 MIL HAB.";
      const maxVal = Math.max(0.1, ...list.map(r=> metric==="rate" ? r.rate : r.cases));
      ctx.fillStyle = "#fff";
      ctx.font = "800 34px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(title, padX, 430);
      let ry = 452;
      list.forEach((r,i)=>{
        rankingRow(ctx, padX, ry, cardW, 150, i+1, r, metric, maxVal, 40, rk.dept);
        ctx.fillStyle = "rgba(226,232,240,0.85)";
        ctx.font = "600 24px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(metric === "rate" ? `${fmtInt(r.cases)} casos` : `${fmtES(r.rate,1)} / 100 mil hab.`, padX + cardW - 8, ry + 132);
        ctx.textAlign = "left";
        ry += 170;
      });
      const note = view === "casos" ? noteC : noteR;
      if(note){ ctx.fillStyle = "#fdba74"; ctx.font = "700 26px 'Plus Jakarta Sans', system-ui, sans-serif"; ctx.fillText(note, padX, ry + 30); }
    }
    const footY = 1618;
    ctx.fillStyle = "rgba(7,15,32,0.52)";
    drawRoundRect(ctx, padX, footY, cardW, 180, 30); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "800 34px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("meteopiura.pages.dev", padX+34, footY+64);
    ctx.fillStyle = "rgba(226,232,240,0.82)";
    ctx.font = "500 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    wrapCanvasLines(ctx, info.footer, cardW - 360, 2).forEach((ln,i)=>ctx.fillText(ln, padX+34, footY+110+i*30));
    drawRenzoBadge(ctx, padX + cardW - 306, footY + 49, 276, 82);
  } else {
    const padX = 40;
    ctx.font = "700 19px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = ctx.measureText(info.kicker).width + 60;
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, 20, kw, 42, 21); ctx.fill();
    ctx.fillStyle = "#f97316";
    ctx.beginPath(); ctx.arc(padX+22, 41, 7, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(info.kicker, padX+40, 48);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 19px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("Corte CDC-MINSA: " + rk.fecha, W - padX, 48);
    ctx.textAlign = "left";
    let title = "Top 5 dengue en Perú · " + rk.periodLabel;
    ctx.fillStyle = "#fff";
    ctx.font = "800 34px 'Plus Jakarta Sans', system-ui, sans-serif";
    if(ctx.measureText(title).width > W - padX*2) ctx.font = "800 27px 'Plus Jakarta Sans', system-ui, sans-serif";
    if(ctx.measureText(title).width > W - padX*2) ctx.font = "800 23px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(title, padX, 104);
    const noteC = rk.rankCases > 5 ? `${rk.dept}: ${rk.rankCases}.º en casos` : "";
    const noteR = rk.rankRate > 5 ? `${rk.dept}: ${rk.rankRate}.º ×100k` : "";
    if(view === "ambos"){
      rankingBlock(ctx, padX, 124, 488, "TOP 5 · CASOS TOTALES", fmtInt(rk.total), rk.topCases, "cases", 62, 10, 26, rk.dept, noteC);
      rankingBlock(ctx, padX + 512, 124, 488, "TOP 5 · POR 100 MIL HAB.", fmtES(rk.totalRate,1), rk.topRate, "rate", 62, 10, 26, rk.dept, noteR);
    } else {
      const list = view === "casos" ? rk.topCases : rk.topRate;
      const metric = view === "casos" ? "cases" : "rate";
      const maxVal = Math.max(0.1, ...list.map(r=> metric==="rate" ? r.rate : r.cases));
      ctx.fillStyle = "#fff";
      ctx.font = "800 22px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(view === "casos" ? "TOP 5 · CASOS TOTALES" : "TOP 5 · POR 100 MIL HAB.", padX, 146);
      [[list, padX, 1]].forEach(([part, cx, start])=>{
        let ry = 160;
        part.forEach((r,i)=>{
          rankingRow(ctx, cx, ry, W - padX*2, 62, start+i, r, metric, maxVal, 26, rk.dept);
          ctx.fillStyle = "rgba(226,232,240,0.85)";
          ctx.font = "600 17px 'Plus Jakarta Sans', system-ui, sans-serif";
          ctx.textAlign = "right";
          ctx.fillText(metric === "rate" ? `${fmtInt(r.cases)} casos` : `${fmtES(r.rate,1)} / 100 mil hab.`, cx + W - padX*2 - 8, ry + 56);
          ctx.textAlign = "left";
          ry += 72;
        });
      });
      const note = view === "casos" ? noteC : noteR;
      if(note){ ctx.fillStyle = "#fdba74"; ctx.font = "700 18px 'Plus Jakarta Sans', system-ui, sans-serif"; ctx.fillText(note, padX, 532); }
    }
    ctx.fillStyle = "rgba(7,15,32,0.52)";
    ctx.fillRect(0, 542, W, 98);
    ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0,542); ctx.lineTo(W,542); ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("meteopiura.pages.dev", padX, 586);
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.font = "500 17px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(info.footer, padX, 618);
    drawRenzoBadge(ctx, W - padX - 248, 557, 248, 68);
  }
}
