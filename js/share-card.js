/* MeteoPiura 2.0 — Generador de resúmenes en imagen (Post horizontal 1080×640
   e Historia / Estado vertical 1080×1920 9:16) con marca @renzo.phd.
   100 % en el navegador con Canvas (sin servidor ni coste). */

let SHARE_CARD_MODE = "lluvia";   /* "lluvia" | "rios" | "pronostico" | "dengue" | "dengue-ranking" */
let SHARE_CARD_FORMAT = "post";   /* "post" (1080×640) | "story" (1080×1920) */
let SHARE_RIVER_BASIN = "all";    /* "all" | "piura" | "chira" | "presas" (solo Piura) */
let SHARE_RANKING_VIEW = "ambos"; /* "ambos" | "casos" | "tasa" */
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

function riverBasinName(rName){
  const info = (typeof LOC !== "undefined" && LOC[rName]) ? LOC[rName] : null;
  return (info && info.rio) ? info.rio : "";
}

function buildDamCardItem(label, dailyArr, cap, riverTag){
  const pts = (dailyArr || []).filter(p => p && Number.isFinite(p[1]));
  if(!pts.length) return null;
  const last = pts[pts.length - 1];
  const prev = pts.length >= 2 ? pts[pts.length - 2] : null;
  const diff = prev ? (last[1] - prev[1]) : null;
  const dir = diff === null ? null : (diff > 0.05 ? "up" : (diff < -0.05 ? "down" : "flat"));
  const pct = cap ? (last[1] / cap * 100) : null;
  return {
    label,
    riverTag: riverTag || "",
    val: fmtES(last[1], 1) + " MMC",
    sub: (pct !== null ? fmtES(pct, 1) + " % útil · " : "") + last[0],
    tone: (pct !== null && pct >= 90) ? "o" : "info",
    trend: dir ? { dir, delta: diff } : null
  };
}

function buildShareCardData(mode){
  const D = GLOBAL_DEPT || "Piura";
  const nowStr = fechaHoraPeru12h() + " Perú";

  if(mode === "rios"){
    const basin = (D === "Piura") ? (SHARE_RIVER_BASIN || "all") : "all";

    // Vista especial de Presas en Piura
    if(D === "Piura" && basin === "presas"){
      const kpis = [];
      const poe = buildDamCardItem("Presa Poechos", DATA.poechosDaily, 426.3, "Río Chira");
      const sl  = buildDamCardItem("Presa San Lorenzo", DATA.sanLorenzoDaily, 195.6, "Río Chipillico");
      if(poe) kpis.push(poe);
      if(sl) kpis.push(sl);
      ["Entrada a Poechos", "Río Chira (Sullana)"].forEach(nm => {
        const r = (DATA.rivers || []).find(x => x.name === nm);
        if(!r) return;
        const p = riverFreshest(r).primary;
        if(!p) return;
        const u = r.unit || "m³/s";
        kpis.push({
          label: shortStationLabel(r.name),
          riverTag: "Río Chira",
          val: fmtES(p.v, p.v >= 100 ? 0 : 1) + " " + u,
          sub: `${p.src} · ${fmtTime12h(p.whenShort)}`,
          tone: p.k || "info",
          trend: riverTrend(r)
        });
      });
      return {
        theme: "info",
        kicker: "METEOPIURA · PRESAS DE PIURA",
        time: nowStr,
        title: "Volumen y caudales en presas de Piura",
        subtitle: "Estado de Poechos y San Lorenzo frente a su capacidad útil, más ingresos y descargas.",
        kpis: kpis.slice(0, 4),
        footer: "Fuentes: SENAMHI (Reservorios), PECHP / COER y GORE Piura · Consulta ciudadana no oficial"
      };
    }

    const groups = D === "Piura"
      ? (basin === "piura" ? ["piura"] : (basin === "chira" ? ["chira"] : ["piura","chira"]))
      : (D === "Tumbes" ? ["tumb"] : ["lamb"]);
    const rivers = (DATA.rivers || []).filter(r => groups.includes(r.group));

    // Construir lista de estaciones frescas conservando orden río arriba -> río abajo
    const groupRank = { piura: 0, chira: 1, tumb: 2, lamb: 3 };
    const rawItems = [];
    rivers.forEach((r, idx) => {
      const p = riverFreshest(r).primary;
      if(!p || !Number.isFinite(p.v)) return;
      const u = r.unit || "m³/s";
      const val = u === "m" ? fmtES(p.v, 2) + " m" : fmtES(p.v, p.v >= 100 ? 0 : 1) + " " + u;
      const isAlert = !!(p.k && p.k !== "g");
      rawItems.push({
        rawName: r.name,
        group: r.group,
        orderIdx: idx,
        label: shortStationLabel(r.name),
        labelPost: shortStationLabel(r.name),
        riverTag: riverBasinName(r.name),
        v: p.v,
        u,
        val,
        k: p.k || null,
        isAlert,
        src: p.src,
        whenShort: p.whenShort,
        sub: isAlert
          ? `${TL_LEVELS[p.k][1]} · ${fmtTime12h(p.whenShort)} · ${p.src}`
          : (p.k === "g" ? `Normal · ${fmtTime12h(p.whenShort)} · ${p.src}` : `${fmtTime12h(p.whenShort)} · ${p.src}`),
        tone: p.k || "info",
        trend: riverTrend(r)
      });
    });

    // Evitar duplicar la misma lectura PECHP entre Presa Los Ejidos y Pte. Sánchez Cerro
    const ejidosIdx = rawItems.findIndex(x => x.rawName === "Presa Los Ejidos (PECHP)");
    const scIdx = rawItems.findIndex(x => x.rawName === "Pte. Sánchez Cerro (PECHP)");
    if(ejidosIdx >= 0 && scIdx >= 0){
      const e = rawItems[ejidosIdx], s = rawItems[scIdx];
      if(e.src === s.src && e.v === s.v && e.whenShort === s.whenShort){
        s.label = "Sánchez Cerro / Ejidos";
        s.labelPost = "Ejidos / S. Cerro";
        rawItems.splice(ejidosIdx, 1);
      }
    }

    const alerts = rawItems.filter(x => x.isAlert)
      .sort((a, b) => (TL_RANK[b.k] - TL_RANK[a.k]) || ((b.v || 0) - (a.v || 0)));
    const normals = rawItems.filter(x => !x.isAlert)
      .sort((a, b) => (b.v || 0) - (a.v || 0));

    // Conteo real de alertas en el ámbito elegido (sin fusionar Ejidos/Sánchez Cerro para coherencia con la web)
    const rawAlertCount = rivers.filter(r => {
      const p = riverFreshest(r).primary;
      return p && p.k && p.k !== "g";
    }).length;

    const worst = alerts[0] ? alerts[0].k : "g";
    const scopeName = (D === "Piura" && basin === "piura") ? "el río Piura"
      : (D === "Piura" && basin === "chira") ? "el río Chira"
      : `ríos de ${D}`;
    const kickerScope = (D === "Piura" && basin === "piura") ? "RÍO PIURA"
      : (D === "Piura" && basin === "chira") ? "RÍO CHIRA"
      : `RÍOS EN ${D.toUpperCase()}`;

    const headline = worst === "r" ? `Alerta alta en ${scopeName}`
      : worst === "o" ? `Peligro en ${scopeName}`
      : worst === "y" ? `Vigilancia en ${scopeName}`
      : `${(D === "Piura" && basin !== "all") ? (basin === "piura" ? "Río Piura" : "Río Chira") : "Ríos de " + D} en nivel normal`;

    const subtitle = rawAlertCount
      ? `${rawAlertCount} ${rawAlertCount > 1 ? "estaciones sobre umbral oficial" : "estación sobre umbral oficial"} · Aléjate de riberas y quebradas.`
      : `Todas las estaciones monitoreadas en ${scopeName} siguen bajo umbral amarillo.`;

    const showRiverTag = !(D === "Piura" && (basin === "piura" || basin === "chira"));
    const prioritized = [...alerts, ...normals];
    const sortUpstream = list => [...list].sort((a, b) => {
      const ga = groupRank[a.group] ?? 9, gb = groupRank[b.group] ?? 9;
      if(ga !== gb) return ga - gb;
      return (a.orderIdx ?? 999) - (b.orderIdx ?? 999);
    });
    const toKpi = x => ({
      label: x.label,
      labelPost: x.labelPost || x.label,
      riverTag: showRiverTag ? x.riverTag : "",
      val: x.val,
      sub: x.sub,
      tone: x.tone,
      trend: x.trend
    });

    const kpisStory = sortUpstream(prioritized.slice(0, 4)).map(toKpi);
    const kpisPost = sortUpstream(prioritized.slice(0, 3)).map(toKpi);
    if(D === "Piura" && basin !== "piura" && kpisPost.length < 3){
      const poe = buildDamCardItem("Presa Poechos", DATA.poechosDaily, 426.3, showRiverTag ? "Río Chira" : "");
      if(poe){
        if(kpisStory.length < 4) kpisStory.push(poe);
        kpisPost.push(poe);
      }
    }

    return {
      theme: worst,
      kicker: `METEOPIURA · ${kickerScope}`,
      time: nowStr,
      title: headline,
      subtitle,
      kpis: kpisStory,
      kpisPost,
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
        sub: r15 !== null ? `15 d: ${fmtInt(r15)}` + (rate ? ` · 2026: ${fmtES(rate,0)}/100k` : "") : "Acumulado 2026",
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
    if(sts[0]) kpis.push({ label:`Mayor lluvia · ${sts[0].name}`, val:fmt(sts[0].mm), sub:`SENAMHI · ${senWhenShort()}`, tone:"g" });
  }
  if(rAlerts.length){
    const topR = rAlerts.sort((a,b)=>(TL_RANK[b.k]-TL_RANK[a.k]) || ((b.v||0)-(a.v||0)))[0];
    const u = topR.u || "m³/s";
    kpis.push({
      label: `Río · ${shortStationLabel(topR.name)}`,
      riverTag: riverBasinName(topR.name),
      val: fmtES(topR.v, u==="m"?2:0)+" "+u,
      sub: `${TL_LEVELS[topR.k][1]} · ${fmtTime12h(topR.when)} · ${topR.src}`,
      tone: topR.k,
      trend: topR.trend || null
    });
  } else if(D === "Piura" && DATA.poechosDaily && DATA.poechosDaily.length){
    const poe = buildDamCardItem("Presa Poechos", DATA.poechosDaily, 426.3, "");
    if(poe) kpis.push(poe);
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

/* Flecha vectorial gruesa y nítida de tendencia hidrológica */
function trendPillSpec(trend){
  if(!trend || !trend.dir) return null;
  return {
    up:   {dir:"up",   txt:"SUBIÓ", txtShort:"Subió", col:"#ff6b6b", stroke:"#ff6b6b", bg:"rgba(239,68,68,0.22)"},
    flat: {dir:"flat", txt:"IGUAL", txtShort:"Igual", col:"#e2e8f0", stroke:"#cbd5e1", bg:"rgba(148,163,184,0.22)"},
    down: {dir:"down", txt:"BAJÓ",  txtShort:"Bajó",  col:"#4ade80", stroke:"#4ade80", bg:"rgba(34,197,94,0.22)"}
  }[trend.dir] || null;
}

function drawTrendArrow(ctx, cx, cy, size, dir, color){
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const r = size * 0.5;
  const sw = Math.max(4, size * 0.21);
  if(dir === "up"){
    // Punta superior sólida + asta gruesa
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.78, cy - r * 0.08);
    ctx.lineTo(cx + r * 0.28, cy - r * 0.08);
    ctx.lineTo(cx + r * 0.28, cy + r);
    ctx.lineTo(cx - r * 0.28, cy + r);
    ctx.lineTo(cx - r * 0.28, cy - r * 0.08);
    ctx.lineTo(cx - r * 0.78, cy - r * 0.08);
    ctx.closePath();
    ctx.fill();
  } else if(dir === "down"){
    // Asta gruesa + punta inferior sólida
    ctx.beginPath();
    ctx.moveTo(cx, cy + r);
    ctx.lineTo(cx + r * 0.78, cy + r * 0.08);
    ctx.lineTo(cx + r * 0.28, cy + r * 0.08);
    ctx.lineTo(cx + r * 0.28, cy - r);
    ctx.lineTo(cx - r * 0.28, cy - r);
    ctx.lineTo(cx - r * 0.28, cy + r * 0.08);
    ctx.lineTo(cx - r * 0.78, cy + r * 0.08);
    ctx.closePath();
    ctx.fill();
  } else {
    // Flecha horizontal derecha sólida (= estable / igual)
    ctx.beginPath();
    ctx.moveTo(cx + r, cy);
    ctx.lineTo(cx + r * 0.08, cy - r * 0.72);
    ctx.lineTo(cx + r * 0.08, cy - r * 0.26);
    ctx.lineTo(cx - r, cy - r * 0.26);
    ctx.lineTo(cx - r, cy + r * 0.26);
    ctx.lineTo(cx + r * 0.08, cy + r * 0.26);
    ctx.lineTo(cx + r * 0.08, cy + r * 0.72);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/* Badge grande y destacado para Historia 9:16 (flecha grande arriba + etiqueta abajo) */
function drawTrendBadgeStory(ctx, trend, rightX, cardY, cardH){
  const spec = trendPillSpec(trend);
  if(!spec) return 0;
  const bw = 172;
  const bh = Math.min(122, cardH - 44);
  const bx = rightX - bw;
  const by = cardY + Math.round((cardH - bh) / 2);

  ctx.fillStyle = spec.bg;
  drawRoundRect(ctx, bx, by, bw, bh, 24); ctx.fill();
  ctx.strokeStyle = spec.stroke;
  ctx.lineWidth = 2.8; ctx.stroke();

  const arrowSize = bh >= 112 ? 44 : 38;
  drawTrendArrow(ctx, bx + bw / 2, by + Math.round(bh * 0.38), arrowSize, spec.dir, spec.col);

  ctx.fillStyle = spec.col;
  ctx.font = `900 ${bh >= 112 ? 25 : 22}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(spec.txt, bx + bw / 2, by + bh - 18);
  ctx.textAlign = "left";
  return bw;
}

/* Pill nítida con flecha vectorial gruesa para Post / Chat */
function drawTrendPillPost(ctx, trend, rightX, topY){
  const spec = trendPillSpec(trend);
  if(!spec) return 0;
  const pillH = 40;
  const fontPx = 18;
  const arrowSize = 18;
  ctx.font = `800 ${fontPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  const txtW = Math.ceil(ctx.measureText(spec.txtShort).width);
  const w = 14 + arrowSize + 8 + txtW + 14;
  const bx = rightX - w;

  ctx.fillStyle = spec.bg;
  drawRoundRect(ctx, bx, topY, w, pillH, pillH / 2); ctx.fill();
  ctx.strokeStyle = spec.stroke;
  ctx.lineWidth = 2.2; ctx.stroke();

  drawTrendArrow(ctx, bx + 14 + arrowSize / 2, topY + pillH / 2, arrowSize, spec.dir, spec.col);
  ctx.fillStyle = spec.col;
  ctx.fillText(spec.txtShort, bx + 14 + arrowSize + 8, topY + Math.round(pillH * 0.67));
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
  const accentCol = {r:"#ef4444", o:"#f97316", y:"#eab308", g:"#22c55e", info:"#38bdf8", n:"#94a3b8"}[info.theme] || "#38bdf8";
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
    const padX = 68;
    let y = 128;

    // Kicker pill + severidad
    ctx.font = "800 26px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = Math.min(W - padX * 2, ctx.measureText(info.kicker).width + 82);
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, y, kw, 58, 29); ctx.fill();
    ctx.fillStyle = accentCol;
    ctx.beginPath(); ctx.arc(padX + 32, y + 29, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(info.kicker, padX + 56, y + 38);

    // Fecha / hora debajo
    y += 90;
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = "600 26px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(info.time, padX, y);

    // Titular grande (auto-ajusta tamaño si supera 2 líneas para no cortar texto)
    y += 70;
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
      y += 2;
      ctx.fillStyle = "rgba(226,232,240,0.92)";
      ctx.font = "500 30px 'Plus Jakarta Sans', system-ui, sans-serif";
      const subLines = wrapCanvasLines(ctx, info.subtitle, W - padX * 2, 3);
      subLines.forEach(line => { ctx.fillText(line, padX, y); y += 41; });
    }

    // 3 o 4 tarjetas KPI apiladas a ancho completo
    const footY = 1624;
    const storyKpis = info.kpis.slice(0, 4);
    const nCards = Math.max(1, storyKpis.length);
    y += 26;
    const availH = footY - 34 - y;
    const gap = nCards >= 4 ? 22 : 28;
    const cardH = Math.min(nCards >= 4 ? 236 : 262, Math.floor((availH - gap * (nCards - 1)) / nCards));
    const cardW = W - padX * 2;

    storyKpis.forEach((k) => {
      ctx.fillStyle = "rgba(255,255,255,0.10)";
      drawRoundRect(ctx, padX, y, cardW, cardH, 30); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.20)";
      ctx.lineWidth = 2.5; ctx.stroke();

      // Barra lateral de tono en la tarjeta
      ctx.fillStyle = dotCol[k.tone] || "#38bdf8";
      drawRoundRect(ctx, padX + 24, y + 28, 10, cardH - 56, 5); ctx.fill();

      // Badge GRANDE de tendencia a la derecha (si aplica)
      const trendW = drawTrendBadgeStory(ctx, k.trend, padX + cardW - 24, y, cardH);
      const textMaxW = cardW - 58 - 28 - (trendW ? trendW + 20 : 0);

      // Nombre de estación + etiqueta discreta de río si corresponde
      const fullLbl = k.riverTag ? `${k.label} · ${k.riverTag}` : k.label;
      ctx.font = "700 29px 'Plus Jakarta Sans', system-ui, sans-serif";
      let lblTxt = fullLbl;
      while(lblTxt.length > 8 && ctx.measureText(lblTxt).width > textMaxW) lblTxt = lblTxt.slice(0, -2) + "…";
      ctx.fillStyle = "rgba(255,255,255,0.90)";
      ctx.fillText(lblTxt, padX + 56, y + Math.round(cardH * 0.25));

      // Valor numérico principal
      ctx.fillStyle = "#ffffff";
      let valPx = cardH >= 240 ? 70 : 64;
      ctx.font = `800 ${valPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      if(ctx.measureText(k.val).width > textMaxW){
        valPx = 52;
        ctx.font = `800 ${valPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      }
      ctx.fillText(k.val, padX + 56, y + Math.round(cardH * 0.62));

      // Sub-línea (nivel, hora a. m. / p. m., fuente)
      ctx.fillStyle = "rgba(226,232,240,0.86)";
      ctx.font = "600 25px 'Plus Jakarta Sans', system-ui, sans-serif";
      const subTxt = wrapCanvasLines(ctx, k.sub || "", textMaxW, 1)[0] || "";
      ctx.fillText(subTxt, padX + 56, y + cardH - 28);

      y += cardH + gap;
    });

    // Bloque inferior (zona segura para Historias IG / Estados WA)
    ctx.fillStyle = "rgba(7,15,32,0.52)";
    drawRoundRect(ctx, padX, footY, cardW, 180, 30); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 34px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("meteopiura.pages.dev", padX + 34, footY + 64);

    ctx.fillStyle = "rgba(226,232,240,0.82)";
    ctx.font = "500 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    const fLines = wrapCanvasLines(ctx, info.footer, cardW - 360, 2);
    fLines.forEach((ln, idx) => ctx.fillText(ln, padX + 34, footY + 110 + idx * 30));

    drawRenzoBadge(ctx, padX + cardW - 306, footY + 49, 276, 82);

  } else {
    /* ======= FORMATO POST / CHAT HORIZONTAL (1080×640) ======= */
    ctx.font = "700 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = ctx.measureText(info.kicker).width + 64;
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, 48, 38, kw, 46, 23); ctx.fill();
    ctx.fillStyle = accentCol;
    ctx.beginPath(); ctx.arc(72, 61, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(info.kicker, 90, 68);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(info.time, W - 48, 68);
    ctx.textAlign = "left";

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
    if(ctx.measureText(info.title).width > W - 96){
      ctx.font = "800 35px 'Plus Jakarta Sans', system-ui, sans-serif";
    }
    ctx.fillText(info.title, 48, 152);

    const postKpis = (info.kpisPost || info.kpis).slice(0, 3);
    const count = Math.max(1, postKpis.length);
    const gap = 22;
    const cardW = (W - 96 - gap * (count - 1)) / count;
    postKpis.forEach((k, i)=>{
      const x = 48 + i * (cardW + gap), y = 196, h = 236;
      ctx.fillStyle = "rgba(255,255,255,0.11)";
      drawRoundRect(ctx, x, y, cardW, h, 24); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 2; ctx.stroke();

      ctx.fillStyle = dotCol[k.tone] || "#38bdf8";
      ctx.beginPath(); ctx.arc(x + 26, y + 36, 7, 0, Math.PI * 2); ctx.fill();

      const pillW = drawTrendPillPost(ctx, k.trend, x + cardW - 14, y + 16);
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      let lbl = k.labelPost || k.label;
      const lblMax = cardW - 44 - 14 - (pillW ? pillW + 8 : 0);
      let lblPx = pillW ? 18 : 20;
      for(const px of (pillW ? [18, 17, 16, 15] : [20, 18, 16])){
        lblPx = px;
        ctx.font = `700 ${px}px 'Plus Jakarta Sans', system-ui, sans-serif`;
        if(ctx.measureText(lbl).width <= lblMax) break;
      }
      while(lbl.length > 7 && ctx.measureText(lbl).width > lblMax) lbl = lbl.slice(0,-2) + "…";
      ctx.fillText(lbl, x + 44, y + 42);

      if(k.riverTag){
        ctx.fillStyle = "rgba(148,163,184,0.92)";
        ctx.font = "600 14px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(k.riverTag, x + 44, y + 64);
      }

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 42px 'Plus Jakarta Sans', system-ui, sans-serif";
      if(ctx.measureText(k.val).width > cardW - 44) ctx.font = "800 32px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(k.val, x + 24, y + (k.riverTag ? 132 : 128));

      ctx.fillStyle = "rgba(255,255,255,0.82)";
      let sub = (k.sub || "")
        .replace(/PHISIS\s*\/\s*SENAMHI/g, "PHISIS")
        .replace(/SENAMHI\s*\/\s*PHISIS/g, "PHISIS")
        .replace(/PECHP\s*\/\s*COER/g, "PECHP")
        .replace(/COER\s*\/\s*PECHP/g, "PECHP")
        .replace(/GORE Piura/g, "GORE");
      let subPx = 17, subLines = [];
      for(const px of [17, 16, 15, 14]){
        subPx = px;
        ctx.font = `600 ${px}px 'Plus Jakarta Sans', system-ui, sans-serif`;
        subLines = wrapCanvasLines(ctx, sub, cardW - 44, 0);
        if(subLines.length <= 2) break;
      }
      if(subLines.length <= 1){
        ctx.fillText(subLines[0] || "", x + 24, y + 196);
      } else {
        ctx.fillText(subLines[0], x + 24, y + 178);
        ctx.fillText(subLines.slice(1).join(" "), x + 24, y + 178 + subPx + 6);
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

  // Sincronizar pestañas de contenido, formato, controles, descarga y enlaces rápidos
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
  syncShareRiverControls();
  syncShareRankingControls();
  syncShareModalLinks();
}

function setShareCardFormat(fmt){
  drawShareCard(SHARE_CARD_MODE, fmt);
}

function setShareRiverBasin(basin){
  SHARE_RIVER_BASIN = ["all","piura","chira","presas"].includes(basin) ? basin : "all";
  drawShareCard("rios", SHARE_CARD_FORMAT);
}

function syncShareRiverControls(){
  const box = document.getElementById("shareRiverControls");
  if(!box) return;
  const show = (SHARE_CARD_MODE === "rios" && (GLOBAL_DEPT || "Piura") === "Piura");
  box.style.display = show ? "" : "none";
  if(!show) return;
  box.querySelectorAll("#shareRiverBasinSwitch button").forEach(b=>{
    b.classList.toggle("active", b.dataset.basin === SHARE_RIVER_BASIN);
  });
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
  if((mode || "lluvia") === "rios" && (GLOBAL_DEPT || "Piura") === "Piura"){
    const f = (typeof RIVER_MAP_FILTER !== "undefined") ? RIVER_MAP_FILTER : "all";
    SHARE_RIVER_BASIN = ["all","piura","chira","presas"].includes(f) ? f : "all";
  }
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
  if(SHARE_CARD_MODE === "rios" && (GLOBAL_DEPT || "Piura") === "Piura" && SHARE_RIVER_BASIN !== "all"){
    const slug = {piura:"rio-piura", chira:"rio-chira", presas:"presas"}[SHARE_RIVER_BASIN] || SHARE_RIVER_BASIN;
    return `meteopiura-${slug}-${SHARE_CARD_FORMAT}.png`;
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

function rankingRow(ctx, x, y, w, h, rank, r, metric, maxVal, fontPx, dept, subRight){
  const isDept = r.name === dept;
  if(isDept){
    ctx.fillStyle = "rgba(249,115,22,0.22)";
    drawRoundRect(ctx, x, y, w, h, Math.min(16, h/3)); ctx.fill();
    ctx.strokeStyle = "#fb923c"; ctx.lineWidth = 2; ctx.stroke();
  }
  const val = metric === "rate" ? r.rate : r.cases;
  const valTxt = metric === "rate" ? fmtES(r.rate, 1) : fmtInt(r.cases);
  const rankW = Math.round(fontPx * 1.55);
  const valW = subRight ? Math.round(fontPx * 6.4) : Math.round(fontPx * 4.2);
  const midY = y + h / 2;

  ctx.fillStyle = isDept ? "#fdba74" : "rgba(255,255,255,0.75)";
  ctx.font = `800 ${fontPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText(rank + ".", x + rankW, midY + fontPx * 0.35);
  ctx.textAlign = "left";

  const nameX = x + rankW + 10;
  const nameRatio = w >= 700 ? 0.31 : 0.37;
  const nameMaxW = w * nameRatio;
  const barX = nameX + nameMaxW + 10;
  const barW = Math.max(40, x + w - valW - barX - 12);

  ctx.fillStyle = "#ffffff";
  ctx.font = `${isDept ? 800 : 600} ${fontPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  let nm = r.name;
  while(nm.length > 4 && ctx.measureText(nm).width > nameMaxW) nm = nm.slice(0, -2) + "…";
  ctx.fillText(nm, nameX, midY + fontPx * 0.35);

  const bh = Math.max(10, Math.min(24, h * 0.30));
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  drawRoundRect(ctx, barX, y + (h - bh) / 2, barW, bh, bh / 2); ctx.fill();
  ctx.fillStyle = isDept ? "#fb923c" : (metric === "rate" ? "#38bdf8" : "#f97316");
  const fw = maxVal > 0 ? Math.max(8, barW * val / maxVal) : 8;
  drawRoundRect(ctx, barX, y + (h - bh) / 2, fw, bh, bh / 2); ctx.fill();

  ctx.textAlign = "right";
  if(subRight){
    const subPx = Math.max(14, Math.round(fontPx * 0.62));
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${fontPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.fillText(valTxt, x + w - 12, midY - 2);
    ctx.fillStyle = "rgba(226,232,240,0.84)";
    ctx.font = `600 ${subPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.fillText(subRight, x + w - 12, midY + subPx + 6);
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${fontPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.fillText(valTxt, x + w - 10, midY + fontPx * 0.35);
  }
  ctx.textAlign = "left";
}

function drawRankingPanel(ctx, x, y, w, h, title, sub, list, metric, fontPx, dept, outsideNote, showSecondary){
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  drawRoundRect(ctx, x, y, w, h, 24); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 2; ctx.stroke();

  const pad = w >= 700 ? 26 : 18;
  const innerW = w - pad * 2;
  const headPx = Math.round(fontPx * 0.96);

  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${headPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  ctx.fillText(title, x + pad, y + pad + headPx * 0.85);
  if(sub){
    ctx.fillStyle = "rgba(226,232,240,0.84)";
    ctx.font = `600 ${Math.round(headPx * 0.82)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText(sub, x + w - pad, y + pad + headPx * 0.85);
    ctx.textAlign = "left";
  }

  const maxVal = Math.max(0.1, ...list.map(r => metric === "rate" ? r.rate : r.cases));
  const listTop = y + pad + headPx + (w >= 700 ? 20 : 12);
  const noteH = outsideNote ? Math.round(fontPx * 1.15) : 0;
  const availListH = (y + h - pad - noteH) - listTop;
  const gap = w >= 700 ? 12 : 7;
  const rowH = Math.max(38, Math.floor((availListH - gap * (list.length - 1)) / Math.max(1, list.length)));

  let ry = listTop;
  list.forEach((r, i) => {
    const sec = showSecondary
      ? (metric === "rate" ? `${fmtInt(r.cases)} casos` : `${fmtES(r.rate, 1)} / 100 mil hab.`)
      : "";
    rankingRow(ctx, x + pad, ry, innerW, rowH, i + 1, r, metric, maxVal, fontPx, dept, sec);
    ry += rowH + gap;
  });

  if(outsideNote){
    ctx.fillStyle = "#fdba74";
    ctx.font = `700 ${Math.round(fontPx * 0.78)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.fillText(outsideNote, x + pad, y + h - pad + 2);
  }
}

function drawDengueRanking(ctx, info, isStory, W, H){
  const rk = info.ranking;
  const view = SHARE_RANKING_VIEW;
  const noteC = rk.rankCases > 5 ? `${rk.dept}: puesto ${rk.rankCases}.º en casos` : "";
  const noteR = rk.rankRate > 5 ? `${rk.dept}: puesto ${rk.rankRate}.º por 100 mil hab.` : "";

  if(isStory){
    const padX = 64, cardW = W - padX * 2;
    let y = 122;

    // Kicker pill
    ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = Math.min(cardW, ctx.measureText(info.kicker).width + 82);
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, y, kw, 56, 28); ctx.fill();
    ctx.fillStyle = "#f97316";
    ctx.beginPath(); ctx.arc(padX + 31, y + 28, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(info.kicker, padX + 55, y + 37);

    // Titular
    y += 122;
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 58px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("Top 5 dengue en Perú", padX, y);

    // Pastilla destacada del periodo
    y += 24;
    ctx.font = "800 28px 'Plus Jakarta Sans', system-ui, sans-serif";
    const pLines = wrapCanvasLines(ctx, "Periodo: " + rk.periodLabel, cardW - 48, 2);
    const pillH = pLines.length * 36 + 24;
    ctx.fillStyle = "#f97316";
    drawRoundRect(ctx, padX, y, cardW, pillH, 18); ctx.fill();
    ctx.fillStyle = "#ffffff";
    pLines.forEach((ln, i) => ctx.fillText(ln, padX + 24, y + 40 + i * 36));
    y += pillH + 38;

    // Línea de totales Perú (envuelta con seguridad, jamás choca con el bloque siguiente)
    ctx.fillStyle = "rgba(226,232,240,0.92)";
    ctx.font = "600 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    const sumTxt = `Total Perú: ${fmtInt(rk.total)} casos · Promedio: ${fmtES(rk.totalRate, 1)} / 100 mil hab. · Corte ${rk.fecha}`;
    const sumLines = wrapCanvasLines(ctx, sumTxt, cardW, 2);
    sumLines.forEach(ln => { ctx.fillText(ln, padX, y); y += 34; });

    // Área dinámica para bloques de ranking (siempre por debajo de `y`, cero solapamiento)
    const footY = 1624;
    const bodyTop = y + 14;
    const bodyH = footY - 28 - bodyTop;

    if(view === "ambos"){
      const bGap = 24;
      const bH = Math.floor((bodyH - bGap) / 2);
      drawRankingPanel(ctx, padX, bodyTop, cardW, bH, "TOP 5 · CASOS TOTALES", fmtInt(rk.total) + " casos", rk.topCases, "cases", 31, rk.dept, noteC, false);
      drawRankingPanel(ctx, padX, bodyTop + bH + bGap, cardW, bH, "TOP 5 · POR CADA 100 MIL HAB.", fmtES(rk.totalRate, 1) + " prom.", rk.topRate, "rate", 31, rk.dept, noteR, false);
    } else {
      const isRate = (view === "tasa");
      const title = isRate ? "TOP 5 · POR CADA 100 MIL HAB." : "TOP 5 · CASOS TOTALES";
      const sub = isRate ? (fmtES(rk.totalRate, 1) + " prom. Perú") : (fmtInt(rk.total) + " total Perú");
      drawRankingPanel(ctx, padX, bodyTop, cardW, bodyH, title, sub, isRate ? rk.topRate : rk.topCases, isRate ? "rate" : "cases", 38, rk.dept, isRate ? noteR : noteC, true);
    }

    // Bloque inferior (zona segura)
    ctx.fillStyle = "rgba(7,15,32,0.52)";
    drawRoundRect(ctx, padX, footY, cardW, 180, 30); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 34px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("meteopiura.pages.dev", padX + 34, footY + 64);
    ctx.fillStyle = "rgba(226,232,240,0.82)";
    ctx.font = "500 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    wrapCanvasLines(ctx, info.footer, cardW - 360, 2).forEach((ln, i) => ctx.fillText(ln, padX + 34, footY + 110 + i * 30));
    drawRenzoBadge(ctx, padX + cardW - 306, footY + 49, 276, 82);
  } else {
    /* ======= POST / CHAT HORIZONTAL (1080×640) ======= */
    const padX = 40;
    ctx.font = "700 19px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = ctx.measureText(info.kicker).width + 60;
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, 18, kw, 40, 20); ctx.fill();
    ctx.fillStyle = "#f97316";
    ctx.beginPath(); ctx.arc(padX + 22, 38, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(info.kicker, padX + 40, 45);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("Corte CDC-MINSA: " + rk.fecha, W - padX, 45);
    ctx.textAlign = "left";

    // Fila título + píldora naranja del periodo (nunca se corta ni se monta)
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 32px 'Plus Jakarta Sans', system-ui, sans-serif";
    const mainTitle = "Top 5 dengue en Perú";
    ctx.fillText(mainTitle, padX, 102);
    const titleEnd = padX + ctx.measureText(mainTitle).width + 18;
    const maxPillW = W - padX - titleEnd;
    let pTxt = rk.periodLabel;
    let pPx = 18;
    for(const px of [18, 17, 16, 15]){
      pPx = px;
      ctx.font = `800 ${px}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      if(ctx.measureText(pTxt).width + 28 <= maxPillW) break;
    }
    while(pTxt.length > 10 && ctx.measureText(pTxt + "…").width + 28 > maxPillW) pTxt = pTxt.slice(0, -2);
    if(pTxt !== rk.periodLabel) pTxt += "…";
    const pw = Math.min(maxPillW, Math.ceil(ctx.measureText(pTxt).width) + 28);
    ctx.fillStyle = "#f97316";
    drawRoundRect(ctx, W - padX - pw, 72, pw, 38, 19); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(pTxt, W - padX - pw + 14, 97);

    // Paneles del cuerpo (y = 122..528, siempre 14 px arriba del footer en 542)
    const bodyTop = 122, bodyH = 406;
    if(view === "ambos"){
      const colW = 488, colGap = 24;
      drawRankingPanel(ctx, padX, bodyTop, colW, bodyH, "TOP 5 · CASOS TOTALES", fmtInt(rk.total), rk.topCases, "cases", 21, rk.dept, noteC, false);
      drawRankingPanel(ctx, padX + colW + colGap, bodyTop, colW, bodyH, "TOP 5 · POR 100 MIL HAB.", fmtES(rk.totalRate, 1), rk.topRate, "rate", 21, rk.dept, noteR, false);
    } else {
      const isRate = (view === "tasa");
      const title = isRate ? "TOP 5 · POR CADA 100 MIL HAB." : "TOP 5 · CASOS TOTALES";
      const sub = isRate ? `Promedio Perú: ${fmtES(rk.totalRate, 1)}` : `Total Perú: ${fmtInt(rk.total)} casos`;
      drawRankingPanel(ctx, padX, bodyTop, W - padX * 2, bodyH, title, sub, isRate ? rk.topRate : rk.topCases, isRate ? "rate" : "cases", 23, rk.dept, isRate ? noteR : noteC, true);
    }

    // Footer horizontal
    ctx.fillStyle = "rgba(7,15,32,0.52)";
    ctx.fillRect(0, 542, W, 98);
    ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, 542); ctx.lineTo(W, 542); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("meteopiura.pages.dev", padX, 586);
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    let ftr = info.footer;
    for(const px of [17, 16, 15, 14]){
      ctx.font = `500 ${px}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      if(ctx.measureText(ftr).width <= W - padX * 2 - 270) break;
    }
    ctx.fillText(ftr, padX, 618);
    drawRenzoBadge(ctx, W - padX - 248, 557, 248, 68);
  }
}
