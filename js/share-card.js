/* MeteoPiura 2.0 — Generador de resúmenes en imagen (Post horizontal 1080×640
   e Historia / Estado vertical 1080×1920 9:16) con marca @renzo.phd.
   100 % en el navegador con Canvas (sin servidor ni coste). */

let SHARE_CARD_MODE = "lluvia";   /* "lluvia" | "rios" | "river-station" | "reservoir" | "rain-card" | "temp-card" | "pronostico" | "dengue" | "dengue-ranking" */
let SHARE_CARD_FORMAT = "post";   /* "post" (1080×640) | "story" (1080×1920) */
let SHARE_RIVER_BASIN = "all";    /* "all" | "piura" | "chira" | "presas" (solo Piura) */
let SHARE_RIVER_STATION = "";     /* nombre exacto de estación en DATA.rivers para "river-station" */
let SHARE_RESERVOIR_KEY = "poechos"; /* "poechos" | "sanlorenzo" | "piura-both" | "poechos-release" | "tinajones" */
let SHARE_RAIN_KEY = "";          /* "now|<id>" | "udep|<key>" | "senamhi|<name>" */
let SHARE_TEMP_KEY = "";          /* "udep|<key>" | "senamhi|<name>" | "metar|<code>" */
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

  if(mode === "reservoir"){
    const rd = buildReservoirCardData();
    if(rd){
      return {
        theme: rd.theme || "info",
        kicker: rd.kicker,
        time: nowStr,
        title: rd.title,
        subtitle: rd.loc || "",
        kpis: [],
        reservoir: rd,
        footer: rd.footer || "Fuentes: SENAMHI (Reservorios), PECHP / COER y GORE Piura · Consulta ciudadana no oficial"
      };
    }
  }

  if(mode === "rain-card"){
    const rc = buildRainCardData();
    if(rc){
      return {
        theme: rc.theme || "info",
        kicker: rc.kicker,
        time: nowStr,
        title: rc.title,
        subtitle: rc.loc || "",
        kpis: [],
        rainCard: rc,
        footer: rc.footer || "Fuentes: UDEP / ECRMM y SENAMHI (Observatorio) · Consulta ciudadana no oficial"
      };
    }
  }

  if(mode === "temp-card"){
    const tc = buildTempCardData();
    if(tc){
      return {
        theme: tc.theme || "info",
        accentHex: tc.accentHex || null,
        kicker: tc.kicker,
        time: nowStr,
        title: tc.title,
        subtitle: tc.loc || "",
        kpis: [],
        tempCard: tc,
        footer: tc.footer || "Fuentes: UDEP / ECRMM, SENAMHI y NOAA (METAR) · Consulta ciudadana no oficial"
      };
    }
  }

  if(mode === "river-station"){
    const st = buildRiverStationData();
    if(st){
      return {
        theme: st.theme,
        kicker: st.kicker,
        time: nowStr,
        title: st.title,
        subtitle: st.loc,
        kpis: [],
        station: st,
        footer: "Fuentes: SENAMHI (PHISIS), PECHP / COER y GORE Piura · Consulta ciudadana no oficial"
      };
    }
  }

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

    // Sin alertas y sin lectura de las últimas 24 h: no se afirma que esté "normal"
    const sinReciente = !alerts.length && resumenRios(D).sinReciente;
    const worst = alerts[0] ? alerts[0].k : (sinReciente ? "n" : "g");
    const scopeName = (D === "Piura" && basin === "piura") ? "el río Piura"
      : (D === "Piura" && basin === "chira") ? "el río Chira"
      : `ríos de ${D}`;
    const kickerScope = (D === "Piura" && basin === "piura") ? "RÍO PIURA"
      : (D === "Piura" && basin === "chira") ? "RÍO CHIRA"
      : `RÍOS EN ${D.toUpperCase()}`;

    const headline = worst === "r" ? `Alerta alta en ${scopeName}`
      : worst === "o" ? `Peligro en ${scopeName}`
      : worst === "y" ? `Vigilancia en ${scopeName}`
      : sinReciente ? `Ríos de ${D}: sin lectura reciente`
      : `${(D === "Piura" && basin !== "all") ? (basin === "piura" ? "Río Piura" : "Río Chira") : "Ríos de " + D} en nivel normal`;

    const subtitle = rawAlertCount
      ? `${rawAlertCount} ${rawAlertCount > 1 ? "estaciones sobre umbral oficial" : "estación sobre umbral oficial"} · Aléjate de riberas y quebradas.`
      : riosEnCalmaTxt(D);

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
  // Mismo cálculo que la portada (semaforo): el título sale de la alerta MÁS GRAVE, no de la primera de la lista
  const sem = semaforo(D);
  const rAlerts = sem.rios, nAlerts = sem.lluvias;
  const worst = sem.k, c = sem.c;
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

/* Flecha vectorial gruesa y nítida de tendencia hidrológica / reservorios */
function trendPillSpec(trend){
  if(!trend || !trend.dir) return null;
  if(trend.palette === "reservoir"){
    return {
      up:   {dir:"up",   txt:"SUBIÓ", txtShort:"Subió", col:"#38bdf8", stroke:"#38bdf8", bg:"rgba(56,189,248,0.22)"},
      flat: {dir:"flat", txt:"IGUAL", txtShort:"Igual", col:"#e2e8f0", stroke:"#cbd5e1", bg:"rgba(148,163,184,0.22)"},
      down: {dir:"down", txt:"BAJÓ",  txtShort:"Bajó",  col:"#fb923c", stroke:"#fb923c", bg:"rgba(249,115,22,0.22)"}
    }[trend.dir] || null;
  }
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
  const accentCol = info.accentHex || {r:"#ef4444", o:"#f97316", y:"#eab308", g:"#22c55e", info:"#38bdf8", n:"#94a3b8"}[info.theme] || "#38bdf8";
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
  } else if(SHARE_CARD_MODE === "river-station" && info.station){
    drawRiverStationCard(ctx, info, isStory, W, H);
  } else if(SHARE_CARD_MODE === "reservoir" && info.reservoir){
    drawReservoirCard(ctx, info, isStory, W, H);
  } else if(SHARE_CARD_MODE === "rain-card" && info.rainCard){
    drawRainStationCard(ctx, info, isStory, W, H);
  } else if(SHARE_CARD_MODE === "temp-card" && info.tempCard){
    drawTempStationCard(ctx, info, isStory, W, H);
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
  syncShareStationControls();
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
  const slugify = s => String(s || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "dato";
  if(SHARE_CARD_MODE === "dengue-ranking"){
    return `meteopiura-dengue-top5-${SHARE_RANKING_VIEW}-${dengueWindow}-${SHARE_CARD_FORMAT}.png`;
  }
  if(SHARE_CARD_MODE === "river-station" && SHARE_RIVER_STATION){
    const raw = (typeof shortStationLabel === "function" ? shortStationLabel(SHARE_RIVER_STATION) : SHARE_RIVER_STATION);
    return `meteopiura-estacion-${slugify(raw)}-${SHARE_CARD_FORMAT}.png`;
  }
  if(SHARE_CARD_MODE === "reservoir"){
    return `meteopiura-presa-${slugify(SHARE_RESERVOIR_KEY || "poechos")}-${SHARE_CARD_FORMAT}.png`;
  }
  if(SHARE_CARD_MODE === "rain-card"){
    const rc = buildRainCardData();
    return `meteopiura-lluvia-${slugify(rc ? rc.title : SHARE_RAIN_KEY)}-${SHARE_CARD_FORMAT}.png`;
  }
  if(SHARE_CARD_MODE === "temp-card"){
    const tc = buildTempCardData();
    return `meteopiura-temp-${slugify(tc ? tc.title : SHARE_TEMP_KEY)}-${SHARE_CARD_FORMAT}.png`;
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

/* ===== Tarjeta individual por estación de río (con hidrograma en Canvas) ===== */
function openShareRiverStation(riverName){
  if(!riverName) return;
  SHARE_RIVER_STATION = riverName;
  openShareCard("river-station");
}

function changeShareRiverStation(riverName){
  if(!riverName) return;
  SHARE_RIVER_STATION = riverName;
  drawShareCard("river-station", SHARE_CARD_FORMAT);
}

function openShareReservoir(key){
  SHARE_RESERVOIR_KEY = key || "poechos";
  openShareCard("reservoir");
}

function openShareRainCard(kind, id){
  SHARE_RAIN_KEY = `${kind}|${id}`;
  openShareCard("rain-card");
}

function openShareTempCard(kind, id){
  SHARE_TEMP_KEY = `${kind}|${id}`;
  openShareCard("temp-card");
}

function changeShareItemSelect(val){
  if(!val) return;
  if(SHARE_CARD_MODE === "river-station"){
    SHARE_RIVER_STATION = val;
    drawShareCard("river-station", SHARE_CARD_FORMAT);
  } else if(SHARE_CARD_MODE === "reservoir"){
    SHARE_RESERVOIR_KEY = val;
    drawShareCard("reservoir", SHARE_CARD_FORMAT);
  } else if(SHARE_CARD_MODE === "rain-card"){
    SHARE_RAIN_KEY = val;
    drawShareCard("rain-card", SHARE_CARD_FORMAT);
  } else if(SHARE_CARD_MODE === "temp-card"){
    SHARE_TEMP_KEY = val;
    drawShareCard("temp-card", SHARE_CARD_FORMAT);
  }
}

function shareStationGoBack(){
  if(SHARE_CARD_MODE === "river-station" || SHARE_CARD_MODE === "reservoir"){
    drawShareCard("rios", SHARE_CARD_FORMAT);
  } else {
    drawShareCard("lluvia", SHARE_CARD_FORMAT);
  }
}

function syncShareStationControls(){
  const box = document.getElementById("shareStationControls");
  if(!box) return;
  const itemModes = ["river-station", "reservoir", "rain-card", "temp-card"];
  const show = itemModes.includes(SHARE_CARD_MODE);
  box.style.display = show ? "" : "none";
  if(!show) return;
  const sel = document.getElementById("shareStationSelect");
  const lbl = document.getElementById("shareStationLabel");
  const back = document.getElementById("shareStationBackBtn");
  if(!sel) return;
  const esc = s => String(s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
  const D = GLOBAL_DEPT || "Piura";

  if(SHARE_CARD_MODE === "river-station"){
    if(lbl) lbl.textContent = "Estación:";
    if(back) back.textContent = "← Resumen de ríos";
    const groupDefs = D === "Piura"
      ? [["piura","Río Piura"], ["chira","Río Chira"], ["canal","Canales"]]
      : (D === "Tumbes" ? [["tumb","Río Tumbes"]] : [["lamb","Ríos de Lambayeque"]]);
    const html = [];
    let foundCur = false;
    groupDefs.forEach(([grp, label]) => {
      const items = (DATA.rivers || []).filter(r => {
        if(r.group !== grp) return false;
        const p = riverFreshest(r).primary;
        return !!(p && Number.isFinite(p.v));
      });
      if(!items.length) return;
      const opts = items.map(r => {
        if(r.name === SHARE_RIVER_STATION) foundCur = true;
        return `<option value="${esc(r.name)}">${esc(displayRiverName(r.name))}</option>`;
      }).join("");
      html.push(`<optgroup label="${esc(label)}">${opts}</optgroup>`);
    });
    if(!foundCur && SHARE_RIVER_STATION){
      const extra = (DATA.rivers || []).find(r => r.name === SHARE_RIVER_STATION);
      if(extra) html.unshift(`<option value="${esc(extra.name)}">${esc(displayRiverName(extra.name))}</option>`);
    }
    sel.innerHTML = html.join("");
    if(SHARE_RIVER_STATION) sel.value = SHARE_RIVER_STATION;
    return;
  }

  if(SHARE_CARD_MODE === "reservoir"){
    if(lbl) lbl.textContent = "Presa:";
    if(back) back.textContent = "← Resumen de ríos";
    const piuraOpts = [
      ["piura-both", "Ambas presas de Piura (Poechos y San Lorenzo)"],
      ["poechos", "Presa Poechos — agua guardada"],
      ["poechos-release", "Salida de Poechos — agua liberada"],
      ["sanlorenzo", "Presa San Lorenzo — agua guardada"]
    ];
    const lambOpts = [["tinajones", "Presa Tinajones — agua guardada"]];
    const groups = (D === "Lambayeque")
      ? [["Lambayeque", lambOpts], ["Piura", piuraOpts]]
      : [["Piura", piuraOpts], ["Lambayeque", lambOpts]];
    sel.innerHTML = groups.map(([gl, arr]) =>
      `<optgroup label="${esc(gl)}">${arr.map(([k, lb]) => `<option value="${esc(k)}">${esc(lb)}</option>`).join("")}</optgroup>`
    ).join("");
    sel.value = SHARE_RESERVOIR_KEY;
    return;
  }

  if(SHARE_CARD_MODE === "rain-card"){
    if(lbl) lbl.textContent = "Lluvia:";
    if(back) back.textContent = "← Resumen de lluvia";
    const html = [];
    let found = false;
    // Lluvia ahora (en vivo)
    const nowPts = ((DATA.senamhi_now && DATA.senamhi_now.points) || []).filter(p => {
      if(p.dept !== D) return false;
      const udep = (!p.near && D === "Piura") ? DATA.temp[p.zone] : null;
      return (!p.near && udep && udep.rain !== null && udep.rain !== undefined) || (p.near && p.mm_h !== null && p.mm_h !== undefined);
    }).sort((a,b) => a.name.localeCompare(b.name, "es", {sensitivity:"base"}));
    if(nowPts.length){
      html.push(`<optgroup label="Lluvia ahora (en vivo)">${nowPts.map(p => {
        const k = `now|${p.zone || p.name}`;
        if(k === SHARE_RAIN_KEY) found = true;
        return `<option value="${esc(k)}">${esc(p.name)} (en vivo)</option>`;
      }).join("")}</optgroup>`);
    }
    // Lluvia acumulada UDEP + SENAMHI
    const accOpts = [];
    if(D === "Piura"){
      STATION_ORDER.filter(k => DATA.rain[k] && !DATA.rain[k].nodata).forEach(k => {
        const v = `udep|${k}`;
        if(v === SHARE_RAIN_KEY) found = true;
        accOpts.push([v, `${DATA.rain[k].name} (UDEP)`]);
      });
    }
    const senSts = ((DATA.senamhi && DATA.senamhi.stations) || [])
      .filter(s => s.dept === D && s.mm !== null && s.mm !== undefined)
      .sort((a,b) => a.name.localeCompare(b.name, "es", {sensitivity:"base"}));
    senSts.forEach(s => {
      const v = `senamhi|${s.name}`;
      if(v === SHARE_RAIN_KEY) found = true;
      accOpts.push([v, `${s.name} (SENAMHI)`]);
    });
    if(D === "Piura" && !senSts.some(s => s.name === "Piura")){
      const suma = (typeof piuraSumaHoraria === "function") ? piuraSumaHoraria() : null;
      if(suma && suma.mm !== null){
        const v = "senamhi|Piura";
        if(v === SHARE_RAIN_KEY) found = true;
        accOpts.unshift([v, "Piura (SENAMHI horario)"]);
      }
    }
    if(accOpts.length){
      html.push(`<optgroup label="Lluvia acumulada">${accOpts.map(([v, lb]) => `<option value="${esc(v)}">${esc(lb)}</option>`).join("")}</optgroup>`);
    }
    if(!found && SHARE_RAIN_KEY){
      const cur = buildRainCardData();
      if(cur) html.unshift(`<option value="${esc(SHARE_RAIN_KEY)}">${esc(cur.title)}</option>`);
    }
    sel.innerHTML = html.join("");
    if(SHARE_RAIN_KEY) sel.value = SHARE_RAIN_KEY;
    return;
  }

  if(SHARE_CARD_MODE === "temp-card"){
    if(lbl) lbl.textContent = "Estación:";
    if(back) back.textContent = "← Resumen";
    const html = [];
    let found = false;
    const stOpts = [];
    if(D === "Piura"){
      STATION_ORDER.filter(k => DATA.temp[k]).forEach(k => {
        const v = `udep|${k}`;
        if(v === SHARE_TEMP_KEY) found = true;
        stOpts.push([v, `${DATA.temp[k].name} (UDEP)`]);
      });
    }
    const senT = (typeof senamhiTempCards === "function" ? senamhiTempCards() : [])
      .filter(s => s.dept.toLowerCase() === D.toLowerCase())
      .sort((a,b) => a.name.localeCompare(b.name, "es", {sensitivity:"base"}));
    senT.forEach(s => {
      const v = `senamhi|${s.name}`;
      if(v === SHARE_TEMP_KEY) found = true;
      stOpts.push([v, `${s.name} (SENAMHI)`]);
    });
    if(stOpts.length){
      html.push(`<optgroup label="Temperatura en vivo">${stOpts.map(([v, lb]) => `<option value="${esc(v)}">${esc(lb)}</option>`).join("")}</optgroup>`);
    }
    const METAR_DEPT = {SPUR:"Piura", SPYL:"Piura", SPME:"Tumbes", SPHI:"Lambayeque"};
    const mOpts = (DATA.metar || []).filter(m => m.code !== "SPRU" && METAR_DEPT[m.code] === D);
    if(mOpts.length){
      html.push(`<optgroup label="Aeropuertos (METAR)">${mOpts.map(m => {
        const v = `metar|${m.code}`;
        if(v === SHARE_TEMP_KEY) found = true;
        return `<option value="${esc(v)}">${esc(m.city)} (${esc(m.code)})</option>`;
      }).join("")}</optgroup>`);
    }
    if(!found && SHARE_TEMP_KEY){
      const cur = buildTempCardData();
      if(cur) html.unshift(`<option value="${esc(SHARE_TEMP_KEY)}">${esc(cur.title)}</option>`);
    }
    sel.innerHTML = html.join("");
    if(SHARE_TEMP_KEY) sel.value = SHARE_TEMP_KEY;
  }
}

function buildRiverStationData(name){
  const target = name || SHARE_RIVER_STATION;
  const list = DATA.rivers || [];
  let r = list.find(x => x.name === target);
  if(!r){
    const D = GLOBAL_DEPT || "Piura";
    const grps = D === "Piura" ? ["piura","chira"] : (D === "Tumbes" ? ["tumb"] : ["lamb"]);
    r = list.find(x => grps.includes(x.group) && riverFreshest(x).primary);
  }
  if(!r) return null;

  const fresh = riverFreshest(r);
  const p = fresh.primary;
  const trend = riverTrend(r);
  const u = r.unit || "m³/s";
  const isM = (u === "m");
  const curV = (p && Number.isFinite(p.v)) ? p.v : null;
  const val = curV === null ? "Sin dato" : (isM ? fmtES(curV, 2) + " m" : fmtES(curV, curV >= 100 ? 0 : 1) + " " + u);

  const cleanTitle = displayRiverName(r.name)
    .replace(/\s*\(PECHP\)$/i, "")
    .replace(/\s*\(río [^)]+\)$/i, "")
    .trim();
  const loc = locText(r.name) || "";
  const basin = riverBasinName(r.name) || (r.group === "canal" ? "Canal de riego" : "Monitoreo hidrológico");
  const k = p ? (p.k || null) : null;
  const statusLabel = k ? TL_LEVELS[k][1] : "";
  const whenLabel = p ? `${fmtTime12h(p.whenShort)} · ${p.src}` : "Sin dato vigente";

  // Serie para el hidrograma (idéntica a chartHTML en js/charts.js)
  const validPts = arr => (arr || []).filter(pt => pt && pt[1] !== null && pt[1] !== undefined && Number.isFinite(pt[1]));
  let s = null, isDaily = false, chartSrc = "";
  if(p){
    isDaily = !!p.isDaily; chartSrc = p.src;
    s = (p.series && validPts(p.series).length) ? (isDaily ? p.series.slice(-7) : p.series) : [[p.time || "", p.v]];
    if(chartSrc === "PECHP" && s.length > 2){
      const lastT = parseEsDateTime(s[s.length - 1][0]);
      if(lastT){
        const win = s.filter(pt => { const t = parseEsDateTime(pt[0]); return t && (lastT - t) <= 48 * 3600 * 1000; });
        if(validPts(win).length >= 3) s = win;
      }
    }
  } else if(r.series && validPts(r.series).length >= 2){
    s = r.series; isDaily = false; chartSrc = "PHISIS";
  } else if(r.daily && validPts(r.daily).length >= 2){
    s = r.daily.slice(-7); isDaily = true; chartSrc = r.src === "phisis" ? "PHISIS" : "GORE";
  }
  const pts = s ? s.map(pt => ({ t: pt[0], v: pt[1] })).filter(pt => pt.v !== null && pt.v !== undefined && Number.isFinite(pt.v)) : [];

  // Dato anterior real y limpio (evita "Dato anterior: en aumento (COER)" y ",00" innecesario)
  let prevLabel = "";
  const fmtPrevShort = v => isM ? fmtES(v, 2) + " m" : fmtES(v, v >= 100 ? 0 : 1) + " " + u;
  if(trend && trend.prevTxt){
    if(trend.delta === null && /^(en |estable)/i.test(trend.prevTxt)){
      if(pts.length >= 2){
        const pp = pts[pts.length - 2];
        prevLabel = `Anterior: ${fmtPrevShort(pp.v)} (${fmtTime12h(shortDateTime(pp.t))})`;
      } else {
        prevLabel = `Tendencia: ${trend.prevTxt}`;
      }
    } else {
      prevLabel = `Anterior: ${fmtTime12h(trend.prevTxt).replace(/(\d),00(\s)/g, "$1$2")}`;
    }
  }

  // Segunda fuente de referencia (misma regla que flowCard)
  const alt = (fresh.all || []).filter((item, idx) =>
    idx > 0 &&
    !(item.src === "PECHP" && item.ms && (Date.now() - item.ms) / 3600000 > 72) &&
    !((r.name.includes("Eguiguren") || r.name.includes("Sullana")) && item.src === "GORE")
  )[0] || null;
  const altLabel = alt
    ? `Otra fuente (${alt.src}): ${isM ? fmtES(alt.v, 2) : fmtFlow(alt.v)} ${u} · ${fmtTime12h(alt.whenShort)}`
    : "";

  const spanMs = (!isDaily && s && s.length > 1) ? ((parseEsDateTime(s[s.length - 1][0]) || 0) - (parseEsDateTime(s[0][0]) || 0)) : 0;
  const spanH = spanMs / 3600000;
  const chartScope = chartSrc === "PECHP"
    ? `PECHP · ${spanH > 48 ? "serie reciente" : "últimas 48 h"}`
    : chartSrc === "GORE"
      ? "GORE · últimos 7 días"
      : `PHISIS · ${isDaily ? "7 días" : (spanH > 36 ? "serie disponible" : "últimas 24 h")}`;

  const vals = pts.map(pt => pt.v);
  const maxV = vals.length ? Math.max(...vals) : curV;
  const minV = vals.length ? Math.min(...vals) : curV;
  const yor = (r.lines || []).filter(l => "yor".includes(l.k));
  const refLines = (r.refLines || []).filter(l => l && Number.isFinite(l.v));

  return {
    rawName: r.name,
    title: cleanTitle,
    loc,
    kicker: `METEOPIURA · ${basin.toUpperCase()}`,
    theme: k || "info",
    k,
    statusLabel,
    val,
    curV,
    u,
    isM,
    src: p ? p.src : "",
    whenLabel,
    prevLabel,
    altLabel,
    trend,
    series: s || [],
    pts,
    isDaily,
    chartSrc,
    chartScope,
    spanMs,
    maxV,
    minV,
    yor,
    refLines,
    explain: r.explain || ""
  };
}

function fmtAxisTick12h(rawLabel, isDaily, spanMs, chartSrc){
  const clean = String(rawLabel || "").replace(/\s*PECHP$/, "").trim();
  if(isDaily || spanMs > 54 * 3600 * 1000){
    return clean.split(",")[0].trim();
  }
  const hasComma = clean.includes(", ");
  const dayPart = hasComma ? clean.split(", ")[0].trim() : "";
  const timePart = hasComma ? clean.split(", ")[1].trim() : clean;
  const m = timePart.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  const hTxt = m
    ? (() => {
        const h = parseInt(m[1], 10), mm = m[2];
        const suf = h < 12 ? "a.m." : "p.m.";
        const h12 = h % 12 === 0 ? 12 : h % 12;
        return mm === "00" ? `${h12} ${suf}` : `${h12}:${mm} ${suf}`;
      })()
    : fmtTime12h(timePart);
  if(spanMs > 28 * 3600 * 1000 && dayPart){
    return `${dayPart}, ${hTxt}`;
  }
  return hTxt;
}

function drawCanvasGauge(ctx, x, y, w, h, yor, curV){
  if(!yor || !yor.length || !Number.isFinite(curV)) return;
  const COL = { g:"#22c55e", y:"#eab308", o:"#f97316", r:"#ef4444" };
  const top = Math.max(yor[yor.length - 1].v * 1.2, curV * 1.05);
  const cuts = [0, ...yor.map(l => l.v), top];
  const segs = ["g", ...yor.map(l => l.k)];

  ctx.save();
  drawRoundRect(ctx, x, y, w, h, h / 2);
  ctx.clip();
  let cx = x;
  segs.forEach((k, idx) => {
    const sw = ((cuts[idx + 1] - cuts[idx]) / top) * w;
    ctx.fillStyle = COL[k] || "#38bdf8";
    ctx.fillRect(cx, y, sw + 0.8, h);
    cx += sw;
  });
  ctx.restore();

  // Aguja indicadora blanca nítida
  const pct = Math.min(0.985, Math.max(0.015, curV / top));
  const mx = x + pct * w;
  ctx.fillStyle = "#ffffff";
  drawRoundRect(ctx, mx - 4, y - 5, 8, h + 10, 4); ctx.fill();
  ctx.strokeStyle = "#0b1a38";
  ctx.lineWidth = 2; ctx.stroke();
}

function drawCanvasHydrograph(ctx, st, x, y, w, h, isStory){
  const s = st.series || [];
  const pts = st.pts || [];
  if(!pts.length){
    ctx.fillStyle = "rgba(226,232,240,0.75)";
    ctx.font = `600 ${isStory ? 26 : 18}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.fillText("Sin serie histórica disponible para graficar.", x + 16, y + h / 2);
    return;
  }

  const isM = st.isM;
  const vals = pts.map(pt => pt.v);
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  const maxVal = Math.max(...vals);
  const red = st.yor.find(l => l.k === "r");
  const fmtY = v => isM ? fmtES(v, 2) : fmtES(v, maxVal < 5 ? 2 : (maxVal < 50 ? 1 : 0));

  const y0 = 0;
  let y1 = red ? (isM ? red.v * 1.2 : red.v + 500) : Math.max(avg, maxVal) * 1.22;
  if(!(y1 > 0)) y1 = 1;
  if(maxVal > y1) y1 = maxVal * 1.08;
  st.refLines.forEach(l => { y1 = Math.max(y1, isM ? l.v * 1.18 : l.v + 400); });

  const stepFn = (typeof niceStep === "function") ? niceStep : (raw => Math.max(1, Math.ceil(raw)));
  const step = stepFn(y1 / 4);

  const axisPx = isStory ? 22 : 15;
  const ml = isStory ? 84 : 58;
  const mr = isStory ? 18 : 12;
  const mt = isStory ? 18 : 12;
  const mb = isStory ? 40 : 28;
  const pw = w - ml - mr;
  const ph = h - mt - mb;

  const times = (!st.isDaily && s.length > 1) ? s.map(pt => parseEsDateTime(pt[0])) : null;
  const timeScaled = !!(times && times.every(t => t) && times[times.length - 1] > times[0]);
  const X = i => s.length === 1 ? (x + ml + pw / 2)
    : timeScaled ? (x + ml + (times[i] - times[0]) / (times[times.length - 1] - times[0]) * pw)
    : (x + ml + i * (pw / (s.length - 1)));
  const Y = v => y + mt + ph - (v - y0) / (y1 - y0) * ph;

  // Líneas de grilla horizontal + etiquetas eje Y
  ctx.font = `600 ${axisPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  for(let v = y0; v <= y1 + 1e-9; v += step){
    const gy = Y(v);
    if(gy < y + mt - 4 || gy > y + mt + ph + 4) continue;
    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + ml, gy); ctx.lineTo(x + ml + pw, gy); ctx.stroke();
    ctx.fillStyle = "rgba(226,232,240,0.72)";
    ctx.textAlign = "right";
    ctx.fillText(fmtY(v), x + ml - 10, gy + axisPx * 0.35);
  }
  ctx.textAlign = "left";

  // Líneas horizontales de umbrales (Amarillo / Naranja / Rojo) + etiquetas sin colisión
  const tCol = { y:"#facc15", o:"#fb923c", r:"#f87171" };
  const tName = { y:"Amarillo", o:"Naranja", r:"Rojo" };
  const drawnLabelYs = [];
  const minLblGap = isStory ? 26 : 18;
  ["r", "o", "y"].forEach(k => {
    const l = st.yor.find(item => item.k === k);
    if(!l || l.v < y0 || l.v > y1) return;
    const ly = Y(l.v);
    ctx.save();
    ctx.strokeStyle = tCol[k];
    ctx.lineWidth = isStory ? 2.4 : 1.8;
    ctx.setLineDash(isStory ? [10, 7] : [7, 5]);
    ctx.beginPath(); ctx.moveTo(x + ml, ly); ctx.lineTo(x + ml + pw, ly); ctx.stroke();
    ctx.restore();

    const lblY = ly - (isStory ? 8 : 5);
    if(lblY >= y + mt + 10 && !drawnLabelYs.some(py => Math.abs(py - lblY) < minLblGap)){
      drawnLabelYs.push(lblY);
      ctx.fillStyle = tCol[k];
      ctx.font = `700 ${isStory ? 20 : 13}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      ctx.textAlign = "right";
      ctx.fillText(`${tName[k]} ${fmtY(l.v)}`, x + ml + pw - 4, lblY);
      ctx.textAlign = "left";
    }
  });

  // Líneas de referencia histórica (morado discontinuo, ej. abr 2023: 2.945 m³/s)
  (st.refLines || []).forEach(l => {
    if(!l || !Number.isFinite(l.v) || l.v < y0 || l.v > y1) return;
    const ly = Y(l.v);
    ctx.save();
    ctx.strokeStyle = "#a78bfa";
    ctx.lineWidth = isStory ? 2.4 : 1.8;
    ctx.setLineDash(isStory ? [10, 6] : [7, 4]);
    ctx.beginPath(); ctx.moveTo(x + ml, ly); ctx.lineTo(x + ml + pw, ly); ctx.stroke();
    ctx.restore();
    const lblY = (ly > y + mt + (isStory ? 24 : 18)) ? (ly - (isStory ? 8 : 5)) : (ly + (isStory ? 24 : 16));
    ctx.fillStyle = "#c4b5fd";
    ctx.font = `700 ${isStory ? 19 : 13}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.fillText(l.short || ("Ref. histórica " + fmtY(l.v)), x + ml + 6, lblY);
  });

  // Curva y relleno degradado
  const validIdx = s.map((_, i) => i).filter(i => s[i][1] !== null && s[i][1] !== undefined && Number.isFinite(s[i][1]));
  if(validIdx.length > 1){
    const grad = ctx.createLinearGradient(0, y + mt, 0, y + mt + ph);
    grad.addColorStop(0, "rgba(56,189,248,0.36)");
    grad.addColorStop(1, "rgba(56,189,248,0.02)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(X(validIdx[0]), y + mt + ph);
    validIdx.forEach(i => ctx.lineTo(X(i), Y(s[i][1])));
    ctx.lineTo(X(validIdx[validIdx.length - 1]), y + mt + ph);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = isStory ? 5 : 3.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    validIdx.forEach((i, idx) => {
      if(idx === 0) ctx.moveTo(X(i), Y(s[i][1]));
      else ctx.lineTo(X(i), Y(s[i][1]));
    });
    ctx.stroke();

    // Puntos reales (bolitas celestes)
    const dotR = isStory ? (validIdx.length > 26 ? 3.5 : 5) : (validIdx.length > 26 ? 2.5 : 3.5);
    validIdx.forEach(i => {
      ctx.fillStyle = "#bae6fd";
      ctx.beginPath(); ctx.arc(X(i), Y(s[i][1]), dotR, 0, Math.PI * 2); ctx.fill();
    });
  }

  // Último punto destacado con halo luminoso
  if(validIdx.length){
    const lastI = validIdx[validIdx.length - 1];
    const lx = X(lastI), ly = Y(s[lastI][1]);
    const sevCol = { r:"#ef4444", o:"#f97316", y:"#eab308", g:"#22c55e" }[st.k] || "#38bdf8";
    ctx.fillStyle = sevCol;
    ctx.globalAlpha = 0.28;
    ctx.beginPath(); ctx.arc(lx, ly, isStory ? 16 : 11, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = sevCol;
    ctx.beginPath(); ctx.arc(lx, ly, isStory ? 8.5 : 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = isStory ? 3 : 2.2;
    ctx.stroke();
  }

  // Etiquetas eje X (en 12 h a. m. / p. m.)
  let ticks = [];
  if(s.length === 1) ticks = [0];
  else if(st.isDaily){
    ticks = s.length <= 5 ? s.map((_, i) => i) : [0, Math.round((s.length - 1) / 2), s.length - 1];
  } else if(timeScaled){
    ticks = [0];
    const fracs = isStory ? [0.33, 0.67] : [0.5];
    fracs.forEach(f => {
      const target = times[0] + f * (times[times.length - 1] - times[0]);
      let best = 0, bd = Infinity;
      times.forEach((t, i) => { const dd = Math.abs(t - target); if(dd < bd){ bd = dd; best = i; } });
      if(!ticks.includes(best)) ticks.push(best);
    });
    if(!ticks.includes(s.length - 1)) ticks.push(s.length - 1);
    ticks.sort((a, b) => a - b);
  } else {
    ticks = isStory ? [0, Math.round((s.length - 1) / 2), s.length - 1] : [0, s.length - 1];
  }

  ctx.fillStyle = "rgba(226,232,240,0.78)";
  ctx.font = `600 ${axisPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  ticks.forEach((i, idx) => {
    const tx = X(i);
    const lbl = fmtAxisTick12h(s[i][0], st.isDaily, st.spanMs, st.chartSrc);
    ctx.textAlign = idx === 0 ? "left" : (idx === ticks.length - 1 ? "right" : "center");
    ctx.fillText(lbl, tx, y + mt + ph + (isStory ? 30 : 21));
  });
  ctx.textAlign = "left";
}

function drawRiverStationCard(ctx, info, isStory, W, H){
  const st = info.station;
  const sevCol = { r:"#ef4444", o:"#f97316", y:"#eab308", g:"#22c55e", info:"#38bdf8" }[st.theme] || "#38bdf8";
  const pillBg = { r:"rgba(239,68,68,0.22)", o:"rgba(249,115,22,0.22)", y:"rgba(234,179,8,0.22)", g:"rgba(34,197,94,0.22)", info:"rgba(56,189,248,0.20)" }[st.theme] || "rgba(56,189,248,0.20)";
  const pillTxtCol = { r:"#fca5a5", o:"#fdba74", y:"#fde047", g:"#86efac", info:"#7dd3fc" }[st.theme] || "#7dd3fc";
  const pillText = st.statusLabel || "Monitoreo";

  if(isStory){
    /* ======= ESTACIÓN INDIVIDUAL — HISTORIA 9:16 (1080×1920) ======= */
    const padX = 64, cardW = W - padX * 2;
    let y = 122;

    // Kicker pill
    ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = Math.min(cardW, ctx.measureText(st.kicker).width + 82);
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, y, kw, 56, 28); ctx.fill();
    ctx.fillStyle = sevCol;
    ctx.beginPath(); ctx.arc(padX + 31, y + 28, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(st.kicker, padX + 55, y + 37);

    // Fecha/hora actual Perú
    y += 88;
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = "600 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(info.time, padX, y);

    // Nombre de la estación (auto-ajusta a 2 líneas si es largo)
    y += 68;
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 60px 'Plus Jakarta Sans', system-ui, sans-serif";
    let tLines = wrapCanvasLines(ctx, st.title, cardW, 0);
    let tStep = 70;
    if(tLines.length > 2){
      ctx.font = "800 48px 'Plus Jakarta Sans', system-ui, sans-serif";
      tLines = wrapCanvasLines(ctx, st.title, cardW, 2);
      tStep = 58;
    }
    tLines.forEach(ln => { ctx.fillText(ln, padX, y); y += tStep; });

    // Ubicación (Distrito, Provincia · Río)
    if(st.loc){
      ctx.fillStyle = "rgba(203,213,225,0.92)";
      ctx.font = "600 27px 'Plus Jakarta Sans', system-ui, sans-serif";
      const locLines = wrapCanvasLines(ctx, "📍 " + st.loc, cardW, 1);
      ctx.fillText(locLines[0] || "", padX, y + 2);
      y += 38;
    }

    // 1) Tarjeta HERO de la medición actual + flecha vectorial grande
    y += 14;
    const heroH = st.yor.length ? 320 : 284;
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    drawRoundRect(ctx, padX, y, cardW, heroH, 32); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.20)";
    ctx.lineWidth = 2.5; ctx.stroke();

    // Barra lateral de severidad
    ctx.fillStyle = sevCol;
    drawRoundRect(ctx, padX + 24, y + 28, 11, heroH - 56, 6); ctx.fill();

    // Insignia GRANDE de tendencia a la derecha
    const trendW = drawTrendBadgeStory(ctx, st.trend, padX + cardW - 26, y, heroH - (st.yor.length ? 42 : 0));
    const leftMaxW = cardW - 58 - 30 - (trendW ? trendW + 20 : 0);

    // Píldora de estado (Alerta alta / Peligro / Vigilancia / Normal / Monitoreo)
    ctx.font = "800 24px 'Plus Jakarta Sans', system-ui, sans-serif";
    const spw = Math.ceil(ctx.measureText(pillText).width) + 52;
    ctx.fillStyle = pillBg;
    drawRoundRect(ctx, padX + 56, y + 28, spw, 44, 22); ctx.fill();
    ctx.strokeStyle = sevCol; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = sevCol;
    ctx.beginPath(); ctx.arc(padX + 78, y + 50, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pillTxtCol;
    ctx.fillText(pillText, padX + 94, y + 58);

    // Cifra principal ENORME
    ctx.fillStyle = "#ffffff";
    let vPx = 82;
    ctx.font = `800 ${vPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    if(ctx.measureText(st.val).width > leftMaxW){
      vPx = 64;
      ctx.font = `800 ${vPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    }
    ctx.fillText(st.val, padX + 56, y + 162);

    // Hora (12 h) + fuente + dato anterior
    ctx.fillStyle = "rgba(255,255,255,0.90)";
    ctx.font = "600 26px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(wrapCanvasLines(ctx, st.whenLabel, leftMaxW, 1)[0] || "", padX + 56, y + 210);
    if(st.prevLabel){
      ctx.fillStyle = "rgba(203,213,225,0.82)";
      ctx.font = "500 23px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(wrapCanvasLines(ctx, st.prevLabel, leftMaxW, 1)[0] || "", padX + 56, y + 244);
    }

    // Barra gauge de umbrales en la base de la tarjeta Hero
    if(st.yor.length && Number.isFinite(st.curV)){
      drawCanvasGauge(ctx, padX + 56, y + heroH - 36, cardW - 86, 16, st.yor, st.curV);
    }

    // 2) Panel del HIDROGRAMA (altura dinámica hasta el bloque de contexto/pie)
    y += heroH + 26;
    const footY = 1624;
    const noteText = st.altLabel || st.explain || "";
    const noteH = noteText ? 128 : 0;
    const noteGap = noteText ? 22 : 0;
    const chartBoxH = Math.max(420, footY - 28 - noteH - noteGap - y);

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    drawRoundRect(ctx, padX, y, cardW, chartBoxH, 30); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 30px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("Evolución reciente", padX + 30, y + 52);

    ctx.fillStyle = "rgba(203,213,225,0.85)";
    ctx.font = "600 23px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(st.chartScope, padX + cardW - 30, y + 50);
    ctx.textAlign = "left";

    const chartTop = y + 72;
    const chartInnerH = chartBoxH - 130;
    drawCanvasHydrograph(ctx, st, padX + 20, chartTop, cardW - 40, chartInnerH, true);

    // Pie del gráfico: Máx / Mín de la serie
    if(Number.isFinite(st.maxV) && Number.isFinite(st.minV)){
      const fV = v => st.isM ? fmtES(v, 2) + " m" : fmtES(v, v >= 100 ? 0 : 1) + " " + st.u;
      ctx.fillStyle = "rgba(226,232,240,0.82)";
      ctx.font = "600 23px 'Plus Jakarta Sans', system-ui, sans-serif";
      const statsStr = `Máx. del periodo: ${fV(st.maxV)}   ·   Mín.: ${fV(st.minV)}`;
      ctx.fillText(statsStr, padX + 30, y + chartBoxH - 22);
    }

    // 3) Franja de contexto ciudadano / segunda referencia
    if(noteText){
      const ny = y + chartBoxH + noteGap;
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      drawRoundRect(ctx, padX, ny, cardW, noteH, 24); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1.8; ctx.stroke();

      ctx.fillStyle = "rgba(226,232,240,0.92)";
      ctx.font = "500 24px 'Plus Jakarta Sans', system-ui, sans-serif";
      const nLines = wrapCanvasLines(ctx, noteText, cardW - 56, 3);
      const startNy = ny + Math.round((noteH - nLines.length * 32) / 2) + 24;
      nLines.forEach((ln, idx) => ctx.fillText(ln, padX + 28, startNy + idx * 32));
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
    /* ======= ESTACIÓN INDIVIDUAL — POST / CHAT (1080×640) ======= */
    const padX = 44;

    // Kicker + hora Perú
    ctx.font = "700 19px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = ctx.measureText(st.kicker).width + 58;
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, 20, kw, 40, 20); ctx.fill();
    ctx.fillStyle = sevCol;
    ctx.beginPath(); ctx.arc(padX + 22, 40, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(st.kicker, padX + 40, 47);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(info.time, W - padX, 47);
    ctx.textAlign = "left";

    // Fila título + ubicación
    ctx.fillStyle = "#ffffff";
    let tPx = 38;
    ctx.font = `800 ${tPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    const maxTitleW = st.loc ? 560 : (W - padX * 2);
    if(ctx.measureText(st.title).width > maxTitleW){
      tPx = 30;
      ctx.font = `800 ${tPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    }
    ctx.fillText(wrapCanvasLines(ctx, st.title, maxTitleW, 1)[0] || st.title, padX, 108);
    if(st.loc){
      ctx.fillStyle = "rgba(203,213,225,0.88)";
      ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(wrapCanvasLines(ctx, "📍 " + st.loc, W - padX * 2 - maxTitleW + 140, 1)[0] || "", W - padX, 106);
      ctx.textAlign = "left";
    }

    // Cuerpo 2 columnas (y = 128..516, h = 388)
    const bodyY = 128, bodyH = 388;
    const leftW = 420, gap = 22, rightX = padX + leftW + gap, rightW = W - padX - rightX;

    // Panel Izquierdo: Cifra principal + flecha + gauge
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    drawRoundRect(ctx, padX, bodyY, leftW, bodyH, 26); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.20)";
    ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = sevCol;
    drawRoundRect(ctx, padX + 18, bodyY + 22, 8, bodyH - 44, 4); ctx.fill();

    // Píldora estado (izq) + Píldora flecha vectorial (der)
    ctx.font = "800 16px 'Plus Jakarta Sans', system-ui, sans-serif";
    const spw = Math.ceil(ctx.measureText(pillText).width) + 36;
    ctx.fillStyle = pillBg;
    drawRoundRect(ctx, padX + 40, bodyY + 22, spw, 36, 18); ctx.fill();
    ctx.strokeStyle = sevCol; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = sevCol;
    ctx.beginPath(); ctx.arc(padX + 56, bodyY + 40, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pillTxtCol;
    ctx.fillText(pillText, padX + 68, bodyY + 46);

    drawTrendPillPost(ctx, st.trend, padX + leftW - 18, bodyY + 20);

    // Valor grande
    ctx.fillStyle = "#ffffff";
    let vPx = 56;
    ctx.font = `800 ${vPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    if(ctx.measureText(st.val).width > leftW - 60){
      vPx = 44;
      ctx.font = `800 ${vPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    }
    ctx.fillText(st.val, padX + 40, bodyY + 144);

    // Hora y fuente
    ctx.fillStyle = "rgba(255,255,255,0.90)";
    ctx.font = "600 19px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(wrapCanvasLines(ctx, st.whenLabel, leftW - 60, 1)[0] || "", padX + 40, bodyY + 186);

    if(st.prevLabel){
      ctx.fillStyle = "rgba(203,213,225,0.82)";
      ctx.font = "500 16px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(wrapCanvasLines(ctx, st.prevLabel, leftW - 60, 1)[0] || "", padX + 40, bodyY + 218);
    }

    if(st.yor.length && Number.isFinite(st.curV)){
      drawCanvasGauge(ctx, padX + 40, bodyY + 258, leftW - 62, 13, st.yor, st.curV);
      const tShort = { y:"Am.", o:"Nar.", r:"Rojo" };
      const uTxt = st.yor.map(l => `${tShort[l.k]} ${st.isM ? fmtES(l.v, 2) : fmtES(l.v, 0)}`).join("  ·  ");
      ctx.fillStyle = "rgba(226,232,240,0.84)";
      ctx.font = "600 15px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(wrapCanvasLines(ctx, uTxt, leftW - 60, 1)[0] || "", padX + 40, bodyY + 298);
    }

    const lowNote = st.altLabel || st.explain || "";
    if(lowNote){
      ctx.fillStyle = "rgba(203,213,225,0.78)";
      ctx.font = "500 15px 'Plus Jakarta Sans', system-ui, sans-serif";
      const nLines = wrapCanvasLines(ctx, lowNote, leftW - 60, 2);
      const baseNY = st.yor.length ? (bodyY + 332) : (bodyY + 266);
      nLines.forEach((ln, idx) => ctx.fillText(ln, padX + 40, baseNY + idx * 21));
    }

    // Panel Derecho: Hidrograma
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    drawRoundRect(ctx, rightX, bodyY, rightW, bodyH, 26); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("Evolución reciente", rightX + 22, bodyY + 36);

    ctx.fillStyle = "rgba(203,213,225,0.82)";
    ctx.font = "600 15px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(st.chartScope, rightX + rightW - 22, bodyY + 35);
    ctx.textAlign = "left";

    drawCanvasHydrograph(ctx, st, rightX + 12, bodyY + 48, rightW - 24, bodyH - 88, false);

    if(Number.isFinite(st.maxV) && Number.isFinite(st.minV)){
      const fV = v => st.isM ? fmtES(v, 2) + " m" : fmtES(v, v >= 100 ? 0 : 1) + " " + st.u;
      ctx.fillStyle = "rgba(226,232,240,0.80)";
      ctx.font = "600 15px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(`Máx.: ${fV(st.maxV)}   ·   Mín.: ${fV(st.minV)}`, rightX + 22, bodyY + bodyH - 14);
    }

    // Footer horizontal
    ctx.fillStyle = "rgba(7,15,32,0.52)";
    ctx.fillRect(0, 534, W, 106);
    ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, 534); ctx.lineTo(W, 534); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("meteopiura.pages.dev", padX, 580);
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    let ftr = info.footer;
    for(const px of [17, 16, 15, 14]){
      ctx.font = `500 ${px}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      if(ctx.measureText(ftr).width <= W - padX * 2 - 270) break;
    }
    ctx.fillText(ftr, padX, 612);
    drawRenzoBadge(ctx, W - padX - 248, 553, 248, 68);
  }
}

/* ===== Helpers de pie compartidos ===== */
function drawCardFooterStory(ctx, padX, cardW, footY, footerTxt){
  ctx.fillStyle = "rgba(7,15,32,0.52)";
  drawRoundRect(ctx, padX, footY, cardW, 180, 30); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 34px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("meteopiura.pages.dev", padX + 34, footY + 64);
  ctx.fillStyle = "rgba(226,232,240,0.82)";
  ctx.font = "500 22px 'Plus Jakarta Sans', system-ui, sans-serif";
  wrapCanvasLines(ctx, footerTxt, cardW - 360, 2).forEach((ln, i) => ctx.fillText(ln, padX + 34, footY + 110 + i * 30));
  drawRenzoBadge(ctx, padX + cardW - 306, footY + 49, 276, 82);
}

function drawCardFooterPost(ctx, padX, W, H, footerTxt){
  ctx.fillStyle = "rgba(7,15,32,0.52)";
  ctx.fillRect(0, H - 106, W, 106);
  ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, H - 106); ctx.lineTo(W, H - 106); ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("meteopiura.pages.dev", padX, H - 60);
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  for(const px of [17, 16, 15, 14]){
    ctx.font = `500 ${px}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    if(ctx.measureText(footerTxt).width <= W - padX * 2 - 270) break;
  }
  ctx.fillText(footerTxt, padX, H - 28);
  drawRenzoBadge(ctx, W - padX - 248, H - 87, 248, 68);
}

/* ===== 1. RESERVORIOS (Poechos, San Lorenzo, Ambos Piura, Tinajones y Salida Poechos) ===== */
function buildSingleReservoirItem(key){
  const defs = {
    poechos:    { name:"Presa Poechos",     loc:"Lancones, Sullana · Río Chira",             cap:426.3, daily:DATA.poechosDaily,    isPoechos:true,  note:"Capacidad útil actual: 426,3 MMC (el sedimento ocupa ~459 MMC del embalse de diseño)." },
    sanlorenzo: { name:"Presa San Lorenzo", loc:"Las Lomas, Piura · Río Chipillico",         cap:195.6, daily:DATA.sanLorenzoDaily, isPoechos:false, note:"En el río Chipillico, afluente del Chira. Abastece el valle de San Lorenzo." },
    tinajones:  { name:"Presa Tinajones",   loc:"Chongoyape, Chiclayo · Río Chancay-Lambayeque", cap:331.6, daily:DATA.tinajonesDaily,  isPoechos:false, note:"Reservorio principal del valle Chancay-Lambayeque, gestionado por el PEOT." }
  };
  const cfg = defs[key] || defs.poechos;
  const pts = (cfg.daily || []).filter(p => p && Number.isFinite(p[1])).slice(-7);
  const last = pts.length ? pts[pts.length - 1] : null;
  const prev = pts.length >= 2 ? pts[pts.length - 2] : null;
  const vol = last ? last[1] : null;
  const pct = (vol !== null && cfg.cap) ? (vol / cfg.cap * 100) : null;
  const diff = (vol !== null && prev) ? (vol - prev[1]) : null;
  const dir = diff === null ? null : (diff > 0.005 ? "up" : (diff < -0.005 ? "down" : "flat"));
  const deltaShort = diff === null ? ""
    : (Math.abs(diff) < 0.005 ? "0,00 MMC vs ayer" : `${diff > 0 ? "+" : "−"}${fmtES(Math.abs(diff), 2)} MMC vs ayer`);
  let extraDetail = cfg.note;
  if(cfg.isPoechos && DATA.poechosPechp && Number.isFinite(DATA.poechosPechp.volume)){
    const pp = DATA.poechosPechp;
    const ms = parseEsDateTime(pp.time);
    if(ms === null || (Date.now() - ms) / 3600000 <= 72){
      const parts = [];
      if(Number.isFinite(pp.cota)) parts.push(`Cota ${fmtES(pp.cota, 2)} msnm`);
      if(Number.isFinite(pp.inflow)) parts.push(`Aporte ${fmtFlow(pp.inflow)} m³/s`);
      if(Number.isFinite(pp.outflow)) parts.push(`Salida ${fmtFlow(pp.outflow)} m³/s`);
      if(parts.length) extraDetail = parts.join(" · ") + ` (boletín PECHP, ${fmtTime12h(pp.time)}).`;
    }
  }
  return {
    key,
    name: cfg.name,
    loc: cfg.loc,
    cap: cfg.cap,
    isPoechos: cfg.isPoechos,
    pts,
    vol,
    val: vol !== null ? `${fmtES(vol, 2)} MMC` : "Sin dato",
    pct,
    pctStr: pct !== null ? `${fmtES(pct, 1)} % de ${fmtES(cfg.cap, 1)} MMC útiles` : `Capacidad útil: ${fmtES(cfg.cap, 1)} MMC`,
    pctShort: pct !== null ? `${fmtES(pct, 1)} % útil` : "",
    dateStr: last ? last[0] : "",
    deltaShort,
    trend: dir ? { dir, delta: diff, palette: "reservoir" } : null,
    note: extraDetail
  };
}

function buildPoechosReleaseStation(){
  const rel = (DATA.poechosReleased || []).filter(p => p && Number.isFinite(p[1]));
  const pp = DATA.poechosPechp;
  const lastRel = rel.length ? rel[rel.length - 1] : null;
  const ppMs = (pp && Number.isFinite(pp.outflow)) ? parseEsDateTime(pp.time) : null;
  const relMs = lastRel ? parseEsDateTime(conAnio(lastRel[0]) + ", 23:59") : null;
  const ppNewer = ppMs !== null && (relMs === null || ppMs > relMs);
  const ref2023 = [{ v: 2945, short: "Ref. abr 2023: 2.945 m³/s" }];

  let curV = null, whenLabel = "", s = [], isDaily = true, chartSrc = "GORE", detailParts = [];
  if(ppNewer){
    curV = pp.outflow;
    whenLabel = `${fmtTime12h(shortDateTime(pp.time))} · PECHP`;
    isDaily = false; chartSrc = "PECHP";
    s = (pp.series && pp.series.length) ? pp.series : [[pp.time, pp.outflow]];
    if(Number.isFinite(pp.spillway)) detailParts.push(`Aliviadero: ${fmtFlow(pp.spillway)} m³/s`);
    if(Number.isFinite(pp.riverOut)) detailParts.push(`Río Chira: ${fmtFlow(pp.riverOut)} m³/s`);
    if(Number.isFinite(pp.canals)) detailParts.push(`Canales: ${fmtES(pp.canals, 2)} m³/s`);
  } else if(lastRel){
    curV = lastRel[1];
    whenLabel = `${lastRel[0]} · Promedio diario GORE`;
    isDaily = true; chartSrc = "GORE";
    s = rel.slice(-7);
  }
  const pts = s.map(pt => ({ t: pt[0], v: pt[1] })).filter(pt => Number.isFinite(pt.v));
  const vals = pts.map(pt => pt.v);
  let dir = null, prevLabel = "";
  if(pts.length >= 2){
    const prev = pts[pts.length - 2], last = pts[pts.length - 1];
    const d = last.v - prev.v;
    dir = d > 0.05 ? "up" : (d < -0.05 ? "down" : "flat");
    prevLabel = `Anterior: ${fmtES(prev.v, prev.v >= 100 ? 0 : 1)} m³/s (${fmtTime12h(shortDateTime(prev.t))})`;
  }
  const spanMs = (!isDaily && s.length > 1) ? ((parseEsDateTime(s[s.length - 1][0]) || 0) - (parseEsDateTime(s[0][0]) || 0)) : 0;
  const highWarn = curV !== null && curV >= 2500;
  return {
    rawName: "poechos-release",
    title: "Salida de Poechos",
    loc: "Lancones, Sullana · Agua liberada al Chira y canales",
    kicker: "METEOPIURA · PRESA POECHOS",
    theme: highWarn ? "o" : "info",
    k: highWarn ? "o" : null,
    statusLabel: highWarn ? "Descarga alta" : "Agua liberada",
    val: curV !== null ? `${fmtES(curV, curV >= 100 ? 0 : 1)} m³/s` : "Sin dato",
    curV,
    u: "m³/s",
    isM: false,
    src: chartSrc,
    whenLabel,
    prevLabel,
    altLabel: detailParts.length ? detailParts.join(" · ") : "",
    trend: dir ? { dir } : null,
    series: s,
    pts,
    isDaily,
    chartSrc,
    chartScope: ppNewer ? "PECHP · salida del momento" : "GORE · promedio diario (7 días)",
    spanMs,
    maxV: vals.length ? Math.max(...vals) : curV,
    minV: vals.length ? Math.min(...vals) : curV,
    yor: [],
    refLines: ref2023,
    explain: "Referencia histórica: en abril de 2023, una descarga de 2.945 m³/s desde el aliviadero desbordó el río Chira aguas abajo."
  };
}

function buildReservoirCardData(key){
  const k = key || SHARE_RESERVOIR_KEY || "poechos";
  if(k === "poechos-release"){
    const st = buildPoechosReleaseStation();
    return {
      kind: "poechos-release",
      theme: st.theme,
      kicker: st.kicker,
      title: st.title,
      loc: st.loc,
      station: st,
      footer: "Fuentes: PECHP / COER y GORE Piura (datosh) · Consulta ciudadana no oficial"
    };
  }
  if(k === "piura-both"){
    const poe = buildSingleReservoirItem("poechos");
    const sl = buildSingleReservoirItem("sanlorenzo");
    const totVol = (poe.vol || 0) + (sl.vol || 0);
    const totCap = poe.cap + sl.cap;
    const totPct = totCap ? (totVol / totCap * 100) : 0;
    return {
      kind: "piura-both",
      theme: "info",
      kicker: "METEOPIURA · RESERVORIOS DE PIURA",
      title: "Presas Poechos y San Lorenzo",
      loc: "Piura · Agua guardada frente a capacidad útil",
      items: [poe, sl],
      totalStr: `${fmtES(totVol, 1)} MMC de ${fmtES(totCap, 1)} MMC útiles (${fmtES(totPct, 1)} %)`,
      totalShort: `Total: ${fmtES(totVol, 1)} MMC (${fmtES(totPct, 1)} %)`,
      footer: "Fuentes: SENAMHI (Reservorios), PECHP / COER y GORE Piura · Consulta ciudadana no oficial"
    };
  }
  const it = buildSingleReservoirItem(k);
  return {
    kind: "single",
    theme: "info",
    kicker: "METEOPIURA · RESERVORIO",
    title: it.name,
    loc: it.loc,
    item: it,
    name: it.name,
    val: it.val,
    pctStr: it.pctStr,
    deltaShort: it.deltaShort,
    dateStr: it.dateStr,
    footer: "Fuentes: SENAMHI (PHISIS Reservorios), PECHP / COER y GORE Piura · Consulta ciudadana no oficial"
  };
}

function drawTankBarCanvas(ctx, x, y, w, h, pct){
  const clamped = Math.max(0, Math.min(100, pct || 0));
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  drawRoundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  const fw = Math.max(h, w * clamped / 100);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, "#0284c7");
  grad.addColorStop(1, "#38bdf8");
  ctx.fillStyle = grad;
  drawRoundRect(ctx, x, y, Math.min(w, fw), h, h / 2); ctx.fill();
}

function drawReservoirChartCanvas(ctx, item, x, y, w, h, isStory, compact){
  const s = item.pts || [];
  if(s.length < 2){
    ctx.fillStyle = "rgba(226,232,240,0.72)";
    ctx.font = `600 ${isStory ? 24 : 16}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.fillText("Sin serie de 7 días disponible.", x + 16, y + h / 2);
    return;
  }
  const isPoechos = !!item.isPoechos;
  const SED = isPoechos ? (885 - 426.3) : 0;
  const maxData = Math.max(...s.map(p => p[1]));
  const y1 = isPoechos ? 1075 : Math.max(item.cap * 1.16, maxData * 1.16);
  const axisPx = compact ? (isStory ? 18 : 13) : (isStory ? 21 : 15);
  const ml = compact ? (isStory ? 66 : 44) : (isStory ? 82 : 56);
  const mr = compact ? 12 : (isStory ? 18 : 12);
  const mt = compact ? 14 : (isStory ? 24 : 16);
  const mb = compact ? (isStory ? 28 : 22) : (isStory ? 38 : 26);
  const pw = w - ml - mr, ph = h - mt - mb;
  const X = i => x + ml + i * (pw / (s.length - 1));
  const Y = v => y + mt + ph - (v / y1) * ph;

  // Grilla Y
  const stepFn = (typeof niceStep === "function") ? niceStep : (r => Math.max(10, Math.ceil(r)));
  const yTicks = isPoechos ? [0, 250, 500, 750, 1000] : (() => {
    const stp = stepFn(y1 / (compact ? 3 : 4));
    const arr = [];
    for(let v = 0; v <= y1 + 1e-6; v += stp) arr.push(v);
    return arr;
  })();
  ctx.font = `600 ${axisPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  yTicks.forEach(v => {
    const gy = Y(v);
    if(gy < y + mt - 3 || gy > y + mt + ph + 3) return;
    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x + ml, gy); ctx.lineTo(x + ml + pw, gy); ctx.stroke();
    ctx.fillStyle = "rgba(226,232,240,0.70)";
    ctx.textAlign = "right";
    ctx.fillText(fmtES(Math.round(v), 0), x + ml - 8, gy + axisPx * 0.34);
  });
  ctx.textAlign = "left";

  // Sedimento en Poechos
  if(isPoechos){
    const sy = Y(SED), sh = Y(0) - sy;
    ctx.fillStyle = "rgba(180,120,60,0.36)";
    ctx.fillRect(x + ml, sy, pw, sh);
    ctx.strokeStyle = "rgba(217,119,6,0.75)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + ml, sy); ctx.lineTo(x + ml + pw, sy); ctx.stroke();
    ctx.fillStyle = "#fcd34d";
    ctx.font = `600 ${compact ? (isStory ? 16 : 11) : (isStory ? 20 : 13)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.fillText(compact ? "Sedimento ~459 MMC" : "Sedimento acumulado (~459 MMC)", x + ml + 8, sy + (compact ? 18 : 24));
  }

  // Área y línea de agua
  const baseY = isPoechos ? Y(SED) : Y(0);
  const grad = ctx.createLinearGradient(0, y + mt, 0, baseY);
  grad.addColorStop(0, "rgba(56,189,248,0.42)");
  grad.addColorStop(1, "rgba(56,189,248,0.06)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(X(0), baseY);
  s.forEach((p, i) => ctx.lineTo(X(i), Y(SED + p[1])));
  ctx.lineTo(X(s.length - 1), baseY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = compact ? (isStory ? 3.8 : 2.8) : (isStory ? 5 : 3.5);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.beginPath();
  s.forEach((p, i) => { const px = X(i), py = Y(SED + p[1]); if(i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
  ctx.stroke();

  s.forEach((p, i) => {
    const px = X(i), py = Y(SED + p[1]);
    ctx.fillStyle = (i === s.length - 1) ? "#38bdf8" : "#bae6fd";
    ctx.beginPath(); ctx.arc(px, py, (i === s.length - 1) ? (compact ? 5.5 : 8) : (compact ? 3 : 4.5), 0, Math.PI * 2); ctx.fill();
    if(i === s.length - 1){ ctx.strokeStyle = "#ffffff"; ctx.lineWidth = compact ? 2 : 2.8; ctx.stroke(); }
  });

  // Líneas de capacidad útil
  const capLines = isPoechos
    ? (compact ? [[885, "Útil diseño 885"]] : [[885, "Cap. útil diseño 885 MMC"], [1025, "Cap. total 1.025 MMC"]])
    : [[item.cap, compact ? `Cap. útil ${fmtES(item.cap, 1)}` : `Capacidad útil ${fmtES(item.cap, 1)} MMC`]];
  capLines.forEach(([cv, clbl]) => {
    const cy = Y(cv);
    if(cy < y + mt - 2 || cy > y + mt + ph) return;
    ctx.save();
    ctx.strokeStyle = "rgba(226,232,240,0.62)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.moveTo(x + ml, cy); ctx.lineTo(x + ml + pw, cy); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "rgba(226,232,240,0.85)";
    ctx.font = `700 ${compact ? (isStory ? 16 : 11) : (isStory ? 19 : 13)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    ctx.fillText(clbl, x + ml + 6, cy - 5);
  });

  // Ticks eje X (primero, medio y último)
  const xIdx = s.length <= 3 ? s.map((_, i) => i) : [0, Math.floor((s.length - 1) / 2), s.length - 1];
  ctx.fillStyle = "rgba(226,232,240,0.78)";
  ctx.font = `600 ${axisPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  xIdx.forEach((i, k) => {
    ctx.textAlign = k === 0 ? "left" : (k === xIdx.length - 1 ? "right" : "center");
    ctx.fillText(s[i][0], X(i), y + mt + ph + (compact ? (isStory ? 22 : 17) : (isStory ? 28 : 20)));
  });
  ctx.textAlign = "left";
}

function drawReservoirCard(ctx, info, isStory, W, H){
  const rd = info.reservoir;
  if(rd.kind === "poechos-release" && rd.station){
    drawRiverStationCard(ctx, Object.assign({}, info, { station: rd.station }), isStory, W, H);
    return;
  }

  /* ======= AMBOS RESERVORIOS DE PIURA (POECHOS + SAN LORENZO) ======= */
  if(rd.kind === "piura-both"){
    const items = rd.items || [];
    if(isStory){
      const padX = 64, cardW = W - padX * 2;
      let y = 122;
      ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
      const kw = Math.min(cardW, ctx.measureText(info.kicker).width + 82);
      ctx.fillStyle = "rgba(255,255,255,0.13)";
      drawRoundRect(ctx, padX, y, kw, 56, 28); ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath(); ctx.arc(padX + 31, y + 28, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillText(info.kicker, padX + 55, y + 37);

      y += 88;
      ctx.fillStyle = "rgba(255,255,255,0.82)";
      ctx.font = "600 25px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(info.time, padX, y);

      y += 66;
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 54px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText("Presas Poechos y San Lorenzo", padX, y);

      y += 40;
      ctx.fillStyle = "#7dd3fc";
      ctx.font = "700 27px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(wrapCanvasLines(ctx, rd.totalStr, cardW, 1)[0] || "", padX, y);

      const footY = 1624;
      const bodyTop = y + 28;
      const gap = 26;
      const boxH = Math.floor((footY - 28 - bodyTop - gap) / 2);

      items.forEach((it, idx) => {
        const by = bodyTop + idx * (boxH + gap);
        ctx.fillStyle = "rgba(255,255,255,0.09)";
        drawRoundRect(ctx, padX, by, cardW, boxH, 30); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 2.2; ctx.stroke();

        ctx.fillStyle = "#38bdf8";
        drawRoundRect(ctx, padX + 22, by + 26, 10, boxH - 52, 5); ctx.fill();

        // Badge grande de tendencia a la derecha (zona superior de la tarjeta)
        const trW = drawTrendBadgeStory(ctx, it.trend, padX + cardW - 24, by + 18, 178);
        const maxL = cardW - 54 - 28 - (trW ? trW + 18 : 0);

        ctx.fillStyle = "#ffffff";
        ctx.font = "800 34px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(it.name, padX + 52, by + 56);

        ctx.fillStyle = "rgba(203,213,225,0.86)";
        ctx.font = "600 22px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText("📍 " + it.loc, padX + 52, by + 88);

        ctx.fillStyle = "#ffffff";
        ctx.font = "800 66px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(it.val, padX + 52, by + 162);

        ctx.fillStyle = "#7dd3fc";
        ctx.font = "700 24px 'Plus Jakarta Sans', system-ui, sans-serif";
        const subMeta = `${it.pctStr}${it.deltaShort ? " · " + it.deltaShort : ""}`;
        ctx.fillText(wrapCanvasLines(ctx, subMeta, cardW - 84, 1)[0] || "", padX + 52, by + 206);

        drawTankBarCanvas(ctx, padX + 52, by + 224, cardW - 84, 16, it.pct);

        // Mini gráfico de 7 días integrado
        const chTop = by + 256;
        const chH = boxH - 270;
        drawReservoirChartCanvas(ctx, it, padX + 40, chTop, cardW - 64, chH, true, true);
      });

      drawCardFooterStory(ctx, padX, cardW, footY, info.footer);
      return;
    }

    // Ambos reservorios — Post / Chat (1080×640)
    const padX = 44;
    ctx.font = "700 19px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = ctx.measureText(info.kicker).width + 58;
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, 18, kw, 40, 20); ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath(); ctx.arc(padX + 22, 38, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillText(info.kicker, padX + 40, 45);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right"; ctx.fillText(info.time, W - padX, 45); ctx.textAlign = "left";

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 34px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("Presas Poechos y San Lorenzo", padX, 102);

    ctx.fillStyle = "#7dd3fc";
    ctx.font = "700 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right"; ctx.fillText(rd.totalShort, W - padX, 100); ctx.textAlign = "left";

    const bodyY = 122, bodyH = 396, gap = 22, colW = (W - padX * 2 - gap) / 2;
    items.forEach((it, idx) => {
      const cx = padX + idx * (colW + gap);
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      drawRoundRect(ctx, cx, bodyY, colW, bodyH, 24); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 2; ctx.stroke();

      drawTrendPillPost(ctx, it.trend, cx + colW - 16, bodyY + 16);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 22px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(it.name, cx + 22, bodyY + 42);

      ctx.fillStyle = "rgba(203,213,225,0.80)";
      ctx.font = "600 14px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(wrapCanvasLines(ctx, it.loc, colW - 44, 1)[0] || "", cx + 22, bodyY + 66);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(it.val, cx + 22, bodyY + 124);

      ctx.fillStyle = "#7dd3fc";
      ctx.font = "700 16px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(`${it.pctStr}`, cx + 22, bodyY + 154);

      drawTankBarCanvas(ctx, cx + 22, bodyY + 168, colW - 44, 12, it.pct);

      ctx.fillStyle = "rgba(226,232,240,0.84)";
      ctx.font = "600 15px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(`${it.deltaShort || "Sin cambio"}${it.dateStr ? " · " + it.dateStr : ""}`, cx + 22, bodyY + 206);

      drawReservoirChartCanvas(ctx, it, cx + 10, bodyY + 216, colW - 20, bodyH - 224, false, true);
    });

    drawCardFooterPost(ctx, padX, W, H, info.footer);
    return;
  }

  /* ======= RESERVORIO INDIVIDUAL (POECHOS / SAN LORENZO / TINAJONES) ======= */
  const it = rd.item;
  if(isStory){
    const padX = 64, cardW = W - padX * 2;
    let y = 122;
    ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = Math.min(cardW, ctx.measureText(info.kicker).width + 82);
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, y, kw, 56, 28); ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath(); ctx.arc(padX + 31, y + 28, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillText(info.kicker, padX + 55, y + 37);

    y += 88;
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = "600 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(info.time, padX, y);

    y += 68;
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 60px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(it.name, padX, y);

    y += 40;
    ctx.fillStyle = "rgba(203,213,225,0.92)";
    ctx.font = "600 27px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("📍 " + it.loc, padX, y);

    // Hero card
    y += 28;
    const heroH = 330;
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    drawRoundRect(ctx, padX, y, cardW, heroH, 32); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.20)"; ctx.lineWidth = 2.5; ctx.stroke();

    ctx.fillStyle = "#38bdf8";
    drawRoundRect(ctx, padX + 24, y + 28, 11, heroH - 56, 6); ctx.fill();

    const trW = drawTrendBadgeStory(ctx, it.trend, padX + cardW - 26, y, heroH - 44);
    const maxL = cardW - 58 - 30 - (trW ? trW + 20 : 0);

    const pTxt = `Agua guardada · ${it.pctShort || "MMC"}`;
    ctx.font = "800 23px 'Plus Jakarta Sans', system-ui, sans-serif";
    const spw = Math.ceil(ctx.measureText(pTxt).width) + 46;
    ctx.fillStyle = "rgba(56,189,248,0.20)";
    drawRoundRect(ctx, padX + 56, y + 28, spw, 44, 22); ctx.fill();
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#7dd3fc"; ctx.fillText(pTxt, padX + 79, y + 58);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 78px 'Plus Jakarta Sans', system-ui, sans-serif";
    if(ctx.measureText(it.val).width > maxL) ctx.font = "800 62px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(it.val, padX + 56, y + 160);

    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "600 26px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(wrapCanvasLines(ctx, it.pctStr, maxL, 1)[0] || "", padX + 56, y + 208);

    ctx.fillStyle = "rgba(203,213,225,0.85)";
    ctx.font = "600 24px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(`${it.deltaShort || "Sin cambio"}${it.dateStr ? " · Último corte: " + it.dateStr : ""}`, padX + 56, y + 244);

    drawTankBarCanvas(ctx, padX + 56, y + heroH - 42, cardW - 86, 18, it.pct);

    // Chart card
    y += heroH + 26;
    const footY = 1624;
    const noteH = 124, noteGap = 22;
    const chartBoxH = Math.max(420, footY - 28 - noteH - noteGap - y);

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    drawRoundRect(ctx, padX, y, cardW, chartBoxH, 30); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 30px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(it.isPoechos ? "Agua guardada y sedimento" : "Evolución del volumen guardado", padX + 30, y + 52);

    ctx.fillStyle = "rgba(203,213,225,0.84)";
    ctx.font = "600 23px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right"; ctx.fillText("Últimos 7 días (MMC)", padX + cardW - 30, y + 50); ctx.textAlign = "left";

    drawReservoirChartCanvas(ctx, it, padX + 20, y + 72, cardW - 40, chartBoxH - 96, true, false);

    // Context box
    const ny = y + chartBoxH + noteGap;
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    drawRoundRect(ctx, padX, ny, cardW, noteH, 24); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = "rgba(226,232,240,0.92)";
    ctx.font = "500 24px 'Plus Jakarta Sans', system-ui, sans-serif";
    const nLines = wrapCanvasLines(ctx, it.note, cardW - 56, 3);
    const startNy = ny + Math.round((noteH - nLines.length * 32) / 2) + 24;
    nLines.forEach((ln, idx) => ctx.fillText(ln, padX + 28, startNy + idx * 32));

    drawCardFooterStory(ctx, padX, cardW, footY, info.footer);
  } else {
    // Individual reservoir — Post / Chat (1080×640)
    const padX = 44;
    ctx.font = "700 19px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = ctx.measureText(info.kicker).width + 58;
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, 20, kw, 40, 20); ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath(); ctx.arc(padX + 22, 40, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillText(info.kicker, padX + 40, 47);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right"; ctx.fillText(info.time, W - padX, 47); ctx.textAlign = "left";

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 38px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(it.name, padX, 108);
    ctx.fillStyle = "rgba(203,213,225,0.88)";
    ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right"; ctx.fillText("📍 " + it.loc, W - padX, 106); ctx.textAlign = "left";

    const bodyY = 128, bodyH = 388, leftW = 420, gap = 22, rightX = padX + leftW + gap, rightW = W - padX - rightX;

    ctx.fillStyle = "rgba(255,255,255,0.10)";
    drawRoundRect(ctx, padX, bodyY, leftW, bodyH, 26); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.20)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    drawRoundRect(ctx, padX + 18, bodyY + 22, 8, bodyH - 44, 4); ctx.fill();

    const pTxt = it.pctShort || "Agua guardada";
    ctx.font = "800 16px 'Plus Jakarta Sans', system-ui, sans-serif";
    const spw = Math.ceil(ctx.measureText(pTxt).width) + 32;
    ctx.fillStyle = "rgba(56,189,248,0.20)";
    drawRoundRect(ctx, padX + 40, bodyY + 22, spw, 36, 18); ctx.fill();
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = "#7dd3fc"; ctx.fillText(pTxt, padX + 56, bodyY + 46);

    drawTrendPillPost(ctx, it.trend, padX + leftW - 18, bodyY + 20);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 54px 'Plus Jakarta Sans', system-ui, sans-serif";
    if(ctx.measureText(it.val).width > leftW - 60) ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(it.val, padX + 40, bodyY + 144);

    ctx.fillStyle = "rgba(255,255,255,0.90)";
    ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(wrapCanvasLines(ctx, it.pctStr, leftW - 60, 1)[0] || "", padX + 40, bodyY + 184);

    ctx.fillStyle = "rgba(203,213,225,0.84)";
    ctx.font = "600 16px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(`${it.deltaShort || "Sin cambio"}${it.dateStr ? " · " + it.dateStr : ""}`, padX + 40, bodyY + 216);

    drawTankBarCanvas(ctx, padX + 40, bodyY + 244, leftW - 62, 14, it.pct);

    ctx.fillStyle = "rgba(203,213,225,0.80)";
    ctx.font = "500 15px 'Plus Jakarta Sans', system-ui, sans-serif";
    wrapCanvasLines(ctx, it.note, leftW - 60, 3).forEach((ln, idx) => ctx.fillText(ln, padX + 40, bodyY + 292 + idx * 21));

    // Right: Chart
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    drawRoundRect(ctx, rightX, bodyY, rightW, bodyH, 26); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(it.isPoechos ? "Agua guardada y sedimento" : "Volumen guardado (7 días)", rightX + 22, bodyY + 36);
    ctx.fillStyle = "rgba(203,213,225,0.82)";
    ctx.font = "600 15px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right"; ctx.fillText("MMC", rightX + rightW - 22, bodyY + 35); ctx.textAlign = "left";

    drawReservoirChartCanvas(ctx, it, rightX + 12, bodyY + 50, rightW - 24, bodyH - 64, false, false);
    drawCardFooterPost(ctx, padX, W, H, info.footer);
  }
}

/* ===== 2. LLUVIA INDIVIDUAL (Lluvia ahora en vivo + UDEP + SENAMHI acumulada) ===== */
function buildRainCardData(rawKey){
  const key = rawKey || SHARE_RAIN_KEY || "";
  const sep = key.indexOf("|");
  const kind = sep > 0 ? key.slice(0, sep) : "now";
  const id = sep > 0 ? key.slice(sep + 1) : key;
  const D = GLOBAL_DEPT || "Piura";

  const getPeaks = stName => {
    const reg = (typeof INTENSITY !== "undefined") ? INTENSITY : null;
    const lects = (reg && reg.stations && stName) ? reg.stations[stName] : null;
    if(!lects || !lects.length) return { since: "", list: [] };
    const top = lects.filter(r => r && r[1] > 0)
      .sort((a, b) => (b[1] - a[1]) || (a[0] < b[0] ? 1 : -1)).slice(0, 5);
    return { since: diaCorto(reg.since), list: top };
  };

  if(kind === "now"){
    const pts = (DATA.senamhi_now && DATA.senamhi_now.points) || [];
    const p = pts.find(x => (x.zone || x.name) === id || x.name === id) || pts.find(x => x.dept === D && x.near);
    if(!p) return null;
    const loc = (FORECAST_ZONES[p.zone] || {}).loc || p.dept;
    const udep = (!p.near && p.dept === "Piura") ? DATA.temp[p.zone] : null;
    if(!p.near && udep && udep.rain !== null && udep.rain !== undefined){
      const raining = udep.rain > 0;
      const rObj = DATA.rain[p.zone] || {};
      const stKey = udep.name.startsWith("UDEP ") ? udep.name : `UDEP ${udep.name}`;
      const pk = getPeaks(stKey);
      return {
        kind: "now",
        theme: raining ? "info" : "g",
        kicker: "METEOPIURA · LLUVIA EN VIVO",
        title: p.name,
        loc,
        statusLabel: raining ? "Llueve ahora" : "Sin lluvia",
        mainVal: `${fmtH(udep.rain)} mm/h`,
        mainSub: raining ? "Intensidad de lluvia ahora mismo" : "No llueve ahora",
        whenLabel: `${udep.time ? fmtTime12h(udep.time) + " Perú · " : ""}UDEP ${udep.name}`,
        tempStr: (udep.t !== null && udep.t !== undefined) ? `Temperatura actual: ${fmtH(udep.t)} °C` : "",
        tiles: [
          { lbl: "Últimas 6 h", val: fmtSub(rObj.h6), num: rObj.h6 },
          { lbl: "Última semana (7 d)", val: fmtSub(rObj.d7), num: rObj.d7 },
          { lbl: "Último mes (30 d)", val: fmtSub(rObj.d30), num: rObj.d30 }
        ],
        refMm24: rObj.h24,
        peaks: pk,
        footer: "Fuente: UDEP / ECRMM (api/latest e histórico) · Consulta ciudadana no oficial"
      };
    }
    const acc = dailyAccum(p.station);
    const h6 = h6FromIntensity(p.station);
    const raining = (p.mm_h || 0) > 0;
    const distTxt = (p.distance_km !== null && p.distance_km !== undefined && p.distance_km < 0.5) ? "en la estación" : `a ${fmtH(p.distance_km)} km`;
    const lbl7 = (acc.d7n !== null && acc.d7n !== undefined && acc.d7n < 7) ? `Última semana (${acc.d7n} de 7 d)` : "Última semana (7 d)";
    const lbl30 = (acc.d30n !== null && acc.d30n !== undefined && acc.d30n < 30) ? `Último mes (${acc.d30n} de 30 d)` : "Último mes (30 d)";
    return {
      kind: "now",
      theme: raining ? "info" : "g",
      kicker: "METEOPIURA · LLUVIA EN VIVO",
      title: p.name,
      loc,
      statusLabel: raining ? "Llueve ahora" : "Sin lluvia",
      mainVal: (p.mm_h !== null && p.mm_h !== undefined) ? `${fmtH(p.mm_h)} mm/h` : "Sin dato",
      mainSub: raining ? "Intensidad de lluvia ahora mismo" : "No llueve ahora",
      whenLabel: `${fmtTime12h(p.time)}, ${p.date} · Estación ${p.station} (${distTxt})`,
      tempStr: (p.temp_c !== null && p.temp_c !== undefined) ? `Temperatura actual: ${fmtH(p.temp_c)} °C` : "",
      tiles: [
        { lbl: "Últimas 6 h", val: fmtSub(h6), num: h6 },
        { lbl: lbl7, val: fmtSub(acc.d7), num: acc.d7 },
        { lbl: lbl30, val: fmtSub(acc.d30), num: acc.d30 }
      ],
      refMm24: null,
      peaks: getPeaks(p.station),
      footer: "Fuente: SENAMHI (Observatorio, clima actual < 10 km) · Consulta ciudadana no oficial"
    };
  }

  if(kind === "udep"){
    const s = DATA.rain[id];
    if(!s || s.nodata) return null;
    const ind = rainScale(s.h24);
    const themeMap = { g:"g", b:"info", y:"y", o:"o", r:"o" };
    const stKey = s.name.startsWith("UDEP ") ? s.name : `UDEP ${s.name}`;
    return {
      kind: "udep",
      theme: themeMap[ind[2]] || "info",
      kicker: "METEOPIURA · LLUVIA ACUMULADA (UDEP)",
      title: s.name,
      loc: s.loc || "Piura",
      statusLabel: ind[1],
      mainVal: fmt(s.h6),
      mainSub: "Acumulado últimas 6 h · ventana móvil UDEP",
      whenLabel: `${fmtTime12h(udepUpdatedShort())} · Estación UDEP`,
      tempStr: "",
      tiles: [
        { lbl: "Últimas 24 h", val: fmtSub(s.h24), num: s.h24 },
        { lbl: "Última semana (7 d)", val: fmtSub(s.d7), num: s.d7 },
        { lbl: "Último mes (30 d)", val: fmtSub(s.d30), num: s.d30 }
      ],
      refMm24: s.h24,
      peaks: getPeaks(stKey),
      footer: "Fuente: UDEP / ECRMM (histórico 6 h, 24 h, 7 d y 30 d) · Consulta ciudadana no oficial"
    };
  }

  // SENAMHI acumulada 24 h
  let s = ((DATA.senamhi && DATA.senamhi.stations) || []).find(x => x.name === id && x.dept === D)
       || ((DATA.senamhi && DATA.senamhi.stations) || []).find(x => x.name === id);
  if(!s && id === "Piura" && typeof piuraSumaHoraria === "function"){
    const suma = piuraSumaHoraria();
    if(suma && suma.mm !== null){
      s = { name:"Piura", loc:"Castilla, Piura", dept:"Piura", mm:suma.mm, d7:suma.d7, d30:suma.d30, d7n:suma.d7n, d30n:suma.d30n };
    }
  }
  if(!s || s.mm === null || s.mm === undefined) return null;
  const ind = rainScale(s.mm);
  const themeMap = { g:"g", b:"info", y:"y", o:"o", r:"o" };
  const h6v = (s.h6 !== undefined && s.h6 !== null) ? s.h6 : h6FromIntensity(s.name);
  const lbl7 = (s.d7n !== null && s.d7n !== undefined && s.d7n < 7) ? `Última semana (${s.d7n} de 7 d)` : "Última semana (7 d)";
  const lbl30 = (s.d30n !== null && s.d30n !== undefined && s.d30n < 30) ? `Último mes (${s.d30n} de 30 d)` : "Último mes (30 d)";
  return {
    kind: "senamhi",
    theme: themeMap[ind[2]] || "info",
    kicker: "METEOPIURA · LLUVIA EN 24 H (SENAMHI)",
    title: s.name,
    loc: s.loc || locText(s.name) || s.dept,
    statusLabel: ind[1],
    mainVal: fmtSen(s.mm),
    mainSub: typeof senamhiRainPeriodLabel === "function" ? senamhiRainPeriodLabel() : "Lluvia acumulada en 24 h",
    whenLabel: `SENAMHI Observatorio · ${DATA.senamhi ? DATA.senamhi.date : ""}`,
    tempStr: "",
    tiles: [
      { lbl: "Últimas 6 h", val: fmtSub(h6v), num: h6v },
      { lbl: lbl7, val: fmtSub(s.d7), num: s.d7 },
      { lbl: lbl30, val: fmtSub(s.d30), num: s.d30 }
    ],
    refMm24: s.mm,
    peaks: getPeaks(s.name),
    footer: "Fuente: SENAMHI (Observatorio, lluvia en 24 h: 7:00 a. m. a 7:00 a. m.) · Consulta ciudadana no oficial"
  };
}

function drawRainStationCard(ctx, info, isStory, W, H){
  const rc = info.rainCard;
  const sevCol = { r:"#ef4444", o:"#f97316", y:"#eab308", g:"#22c55e", info:"#38bdf8" }[rc.theme] || "#38bdf8";
  const pillBg = { r:"rgba(239,68,68,0.22)", o:"rgba(249,115,22,0.22)", y:"rgba(234,179,8,0.22)", g:"rgba(34,197,94,0.22)", info:"rgba(56,189,248,0.22)" }[rc.theme] || "rgba(56,189,248,0.22)";
  const pillTxtCol = { r:"#fca5a5", o:"#fdba74", y:"#fde047", g:"#86efac", info:"#7dd3fc" }[rc.theme] || "#7dd3fc";

  if(isStory){
    const padX = 64, cardW = W - padX * 2;
    let y = 122;
    ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = Math.min(cardW, ctx.measureText(rc.kicker).width + 82);
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, y, kw, 56, 28); ctx.fill();
    ctx.fillStyle = sevCol;
    ctx.beginPath(); ctx.arc(padX + 31, y + 28, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillText(rc.kicker, padX + 55, y + 37);

    y += 88;
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = "600 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(info.time, padX, y);

    y += 68;
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 60px 'Plus Jakarta Sans', system-ui, sans-serif";
    let tLines = wrapCanvasLines(ctx, rc.title, cardW, 2);
    tLines.forEach(ln => { ctx.fillText(ln, padX, y); y += 68; });

    if(rc.loc){
      ctx.fillStyle = "rgba(203,213,225,0.92)";
      ctx.font = "600 27px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText("📍 " + rc.loc, padX, y);
      y += 38;
    }

    // 1) Hero card
    y += 14;
    const heroH = rc.tempStr ? 330 : 298;
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    drawRoundRect(ctx, padX, y, cardW, heroH, 32); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.20)"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = sevCol;
    drawRoundRect(ctx, padX + 24, y + 28, 11, heroH - 56, 6); ctx.fill();

    ctx.font = "800 24px 'Plus Jakarta Sans', system-ui, sans-serif";
    const spw = Math.ceil(ctx.measureText(rc.statusLabel).width) + 52;
    ctx.fillStyle = pillBg;
    drawRoundRect(ctx, padX + 56, y + 28, spw, 44, 22); ctx.fill();
    ctx.strokeStyle = sevCol; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = sevCol; ctx.beginPath(); ctx.arc(padX + 78, y + 50, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pillTxtCol; ctx.fillText(rc.statusLabel, padX + 94, y + 58);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 84px 'Plus Jakarta Sans', system-ui, sans-serif";
    if(ctx.measureText(rc.mainVal).width > cardW - 92) ctx.font = "800 66px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(rc.mainVal, padX + 56, y + 166);

    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "600 26px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(wrapCanvasLines(ctx, rc.mainSub, cardW - 92, 1)[0] || "", padX + 56, y + 214);

    ctx.fillStyle = "rgba(203,213,225,0.84)";
    ctx.font = "500 23px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(wrapCanvasLines(ctx, rc.whenLabel, cardW - 92, 1)[0] || "", padX + 56, y + 252);

    if(rc.tempStr){
      ctx.fillStyle = "#7dd3fc";
      ctx.font = "700 24px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(rc.tempStr, padX + 56, y + 292);
    }

    // 2) 3 tarjetas acumuladas (6 h / 24 h · 7 d · 30 d)
    y += heroH + 24;
    const tGap = 18, tileW = (cardW - tGap * 2) / 3, tileH = 178;
    rc.tiles.forEach((t, i) => {
      const tx = padX + i * (tileW + tGap);
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      drawRoundRect(ctx, tx, y, tileW, tileH, 24); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2; ctx.stroke();

      ctx.fillStyle = "#ffffff";
      let tPx = 40;
      ctx.font = `800 ${tPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      if(ctx.measureText(t.val).width > tileW - 36){ tPx = 30; ctx.font = `800 ${tPx}px 'Plus Jakarta Sans', system-ui, sans-serif`; }
      ctx.fillText(t.val, tx + 22, y + 84);

      ctx.fillStyle = "rgba(203,213,225,0.88)";
      ctx.font = "600 21px 'Plus Jakarta Sans', system-ui, sans-serif";
      wrapCanvasLines(ctx, t.lbl, tileW - 44, 2).forEach((ln, li) => ctx.fillText(ln, tx + 22, y + 122 + li * 26));
    });

    // 3) Panel inferior: Picos de intensidad (Top 5) O Escala orientativa de lluvia
    y += tileH + 24;
    const footY = 1624;
    const lowH = Math.max(260, footY - 28 - y);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    drawRoundRect(ctx, padX, y, cardW, lowH, 30); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2; ctx.stroke();

    const pks = (rc.peaks && rc.peaks.list) ? rc.peaks.list : [];
    if(pks.length){
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 29px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(`Picos de lluvia desde ${rc.peaks.since}`, padX + 30, y + 52);
      ctx.fillStyle = "rgba(203,213,225,0.82)";
      ctx.font = "600 21px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "right"; ctx.fillText("Intensidad máx. (mm/h)", padX + cardW - 30, y + 50); ctx.textAlign = "left";

      const maxPk = Math.max(1, ...pks.map(r => r[1]));
      const listTop = y + 78;
      const avail = lowH - 102;
      const rGap = 10;
      const rH = Math.min(72, Math.floor((avail - rGap * (pks.length - 1)) / pks.length));
      pks.forEach((pk, idx) => {
        const ry = listTop + idx * (rH + rGap);
        const dtLbl = `${diaCorto(pk[0])} · ${fmtTime12h(String(pk[0]).slice(11, 16))}`;
        ctx.fillStyle = "rgba(255,255,255,0.88)";
        ctx.font = "600 24px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(dtLbl, padX + 30, ry + rH / 2 + 8);

        const barX = padX + 310, barW = cardW - 310 - 210;
        const bh = 18;
        ctx.fillStyle = "rgba(255,255,255,0.14)";
        drawRoundRect(ctx, barX, ry + (rH - bh) / 2, barW, bh, bh / 2); ctx.fill();
        ctx.fillStyle = idx === 0 ? "#38bdf8" : "#60a5fa";
        drawRoundRect(ctx, barX, ry + (rH - bh) / 2, Math.max(10, barW * pk[1] / maxPk), bh, bh / 2); ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "800 26px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(`${fmtH(pk[1])} mm/h`, padX + cardW - 30, ry + rH / 2 + 8);
        ctx.textAlign = "left";
      });
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 29px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText("Escala orientativa diaria (24 h)", padX + 30, y + 54);
      const bands = [
        ["#22c55e", "0–5 mm", "Muy leve"],
        ["#38bdf8", "5–15 mm", "Leve"],
        ["#0284c7", "15–30 mm", "Moderada"],
        ["#eab308", "30–60 mm", "Fuerte"],
        ["#f97316", "> 60 mm", "Intensa"]
      ];
      const bw = (cardW - 60 - 40) / 5;
      bands.forEach(([col, rng, nm], idx) => {
        const bx = padX + 30 + idx * (bw + 10), by = y + 92;
        ctx.fillStyle = col;
        drawRoundRect(ctx, bx, by, bw, 22, 11); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 21px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(nm, bx, by + 56);
        ctx.fillStyle = "rgba(203,213,225,0.82)";
        ctx.font = "600 19px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(rng, bx, by + 84);
      });
      ctx.fillStyle = "rgba(226,232,240,0.88)";
      ctx.font = "600 24px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText("Referencia: 1 mm de lluvia equivale a 1 litro de agua por cada m².", padX + 30, y + lowH - 36);
    }

    drawCardFooterStory(ctx, padX, cardW, footY, info.footer);
  } else {
    // Lluvia individual — Post / Chat (1080×640)
    const padX = 44;
    ctx.font = "700 19px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = ctx.measureText(rc.kicker).width + 58;
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, 20, kw, 40, 20); ctx.fill();
    ctx.fillStyle = sevCol;
    ctx.beginPath(); ctx.arc(padX + 22, 40, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillText(rc.kicker, padX + 40, 47);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right"; ctx.fillText(info.time, W - padX, 47); ctx.textAlign = "left";

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 38px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(wrapCanvasLines(ctx, rc.title, 540, 1)[0] || rc.title, padX, 108);
    if(rc.loc){
      ctx.fillStyle = "rgba(203,213,225,0.88)";
      ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "right"; ctx.fillText("📍 " + rc.loc, W - padX, 106); ctx.textAlign = "left";
    }

    const bodyY = 128, bodyH = 388, leftW = 466, gap = 22, rightX = padX + leftW + gap, rightW = W - padX - rightX;

    // Left Hero
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    drawRoundRect(ctx, padX, bodyY, leftW, bodyH, 26); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.20)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = sevCol;
    drawRoundRect(ctx, padX + 18, bodyY + 22, 8, bodyH - 44, 4); ctx.fill();

    ctx.font = "800 17px 'Plus Jakarta Sans', system-ui, sans-serif";
    const spw = Math.ceil(ctx.measureText(rc.statusLabel).width) + 40;
    ctx.fillStyle = pillBg;
    drawRoundRect(ctx, padX + 40, bodyY + 24, spw, 38, 19); ctx.fill();
    ctx.strokeStyle = sevCol; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = sevCol; ctx.beginPath(); ctx.arc(padX + 58, bodyY + 43, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pillTxtCol; ctx.fillText(rc.statusLabel, padX + 71, bodyY + 49);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 62px 'Plus Jakarta Sans', system-ui, sans-serif";
    if(ctx.measureText(rc.mainVal).width > leftW - 64) ctx.font = "800 48px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(rc.mainVal, padX + 40, bodyY + 150);

    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "600 19px 'Plus Jakarta Sans', system-ui, sans-serif";
    wrapCanvasLines(ctx, rc.mainSub, leftW - 62, 2).forEach((ln, idx) => ctx.fillText(ln, padX + 40, bodyY + 194 + idx * 24));

    ctx.fillStyle = "rgba(203,213,225,0.82)";
    ctx.font = "500 16px 'Plus Jakarta Sans', system-ui, sans-serif";
    wrapCanvasLines(ctx, rc.whenLabel, leftW - 62, 2).forEach((ln, idx) => ctx.fillText(ln, padX + 40, bodyY + 258 + idx * 21));

    const botInfo = rc.tempStr || (rc.peaks && rc.peaks.list.length ? `Pico desde ${rc.peaks.since}: ${fmtH(rc.peaks.list[0][1])} mm/h (${diaCorto(rc.peaks.list[0][0])})` : "1 mm = 1 litro de agua por m²");
    ctx.fillStyle = "#7dd3fc";
    ctx.font = "700 17px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(wrapCanvasLines(ctx, botInfo, leftW - 62, 1)[0] || "", padX + 40, bodyY + bodyH - 28);

    // Right: 3 stacked horizontal KPI tiles
    const rGap = 14, rH = Math.floor((bodyH - rGap * 2) / 3);
    const maxNum = Math.max(1, ...rc.tiles.map(t => (t.num || 0)));
    rc.tiles.forEach((t, i) => {
      const ry = bodyY + i * (rH + rGap);
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      drawRoundRect(ctx, rightX, ry, rightW, rH, 22); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 1.8; ctx.stroke();

      ctx.fillStyle = "rgba(203,213,225,0.88)";
      ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(t.lbl, rightX + 24, ry + 40);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 36px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(t.val, rightX + rightW - 24, ry + 54);
      ctx.textAlign = "left";

      // Barra proporcional sutil
      const bw = rightW - 48, bh = 10;
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      drawRoundRect(ctx, rightX + 24, ry + rH - 28, bw, bh, 5); ctx.fill();
      if(t.num > 0){
        ctx.fillStyle = "#38bdf8";
        drawRoundRect(ctx, rightX + 24, ry + rH - 28, Math.max(10, bw * t.num / maxNum), bh, 5); ctx.fill();
      }
    });

    drawCardFooterPost(ctx, padX, W, H, info.footer);
  }
}

/* ===== 3. TEMPERATURA Y AEROPUERTOS METAR ===== */
function buildTempCardData(rawKey){
  const key = rawKey || SHARE_TEMP_KEY || "";
  const sep = key.indexOf("|");
  const kind = sep > 0 ? key.slice(0, sep) : "udep";
  const id = sep > 0 ? key.slice(sep + 1) : key;
  const D = GLOBAL_DEPT || "Piura";

  const tempStyle = t => {
    const n = Number(t);
    if(!Number.isFinite(n)) return { hex:"#38bdf8", lbl:"Temperatura" };
    if(n >= 32) return { hex:"#ef4444", lbl:"Calor fuerte" };
    if(n >= 28) return { hex:"#f97316", lbl:"Cálido" };
    if(n >= 23) return { hex:"#eab308", lbl:"Templado cálido" };
    if(n >= 18) return { hex:"#22c55e", lbl:"Templado" };
    return { hex:"#38bdf8", lbl:"Fresco" };
  };

  if(kind === "metar"){
    const m = (DATA.metar || []).find(x => x.code === id) || (DATA.metar || [])[0];
    if(!m) return null;
    const ml = humanMetarLabel(m.label);
    const hum = metarHumidity(m.t, m.dew);
    const wind = metarWindKmh(m.wind);
    const ts = tempStyle(m.t);
    return {
      kind: "metar",
      theme: "info",
      accentHex: ts.hex,
      kicker: `METEOPIURA · AEROPUERTO (${m.code})`,
      title: `Aeropuerto ${m.city}`,
      loc: locText(m.code) || m.city,
      val: `${fmtES(m.t, 1)} °C`,
      numT: Number(m.t),
      condLabel: `${m.emoji || "🌤️"} ${ml.human}`,
      whenLabel: m.obs ? `${fmtTime12h(fmtPeru(m.obs))} · NOAA METAR` : "NOAA METAR",
      hum: hum === null ? "Sin dato" : `${fmtES(hum, 0)} %`,
      dew: (m.dew === null || m.dew === undefined) ? "Sin dato" : `${fmtES(m.dew, 1)} °C`,
      dewSub: (m.dew !== null && m.dew !== undefined) ? dewComfort(m.dew).replace(/^\s*·\s*/, "") : "",
      wind: wind === null ? (metarWindText(m.wind) || "Sin dato") : `${fmtES(wind, 0)} km/h`,
      rain: metarRaining(m) ? "Llueve ahora" : "Sin lluvia",
      note: `Aeropuerto OACI: ${m.code}${m.q ? " · Presión: " + m.q : ""}${ml.code ? " · Código METAR: " + ml.code : ""}`,
      footer: "Fuente: NOAA Aviation Weather Center (METAR, hora Perú) · Consulta ciudadana no oficial"
    };
  }

  let s = null;
  if(kind === "udep"){
    s = DATA.temp[id] || Object.values(DATA.temp || {}).find(x => x && x.name === id);
  } else {
    const sen = typeof senamhiTempCards === "function" ? senamhiTempCards() : [];
    s = sen.find(x => x.name === id || x.zone === id) || sen.find(x => x.dept.toLowerCase() === D.toLowerCase());
  }
  if(!s) return null;
  const ts = tempStyle(s.t);
  return {
    kind,
    theme: "info",
    accentHex: ts.hex,
    kicker: `METEOPIURA · TEMPERATURA (${s.sen ? "SENAMHI" : "UDEP"})`,
    title: s.name,
    loc: s.loc || D,
    val: `${fmtES(s.t, 1)} °C`,
    numT: Number(s.t),
    condLabel: ts.lbl,
    whenLabel: `${fmtTime12h(s.time)} Perú · ${s.sen ? "SENAMHI Observatorio" : "UDEP / ECRMM"}`,
    hum: (s.hum === null || s.hum === undefined) ? "Sin dato" : `${fmtES(s.hum, 0)} %`,
    dew: (s.dew === null || s.dew === undefined) ? "Sin dato" : `${fmtES(s.dew, 1)} °C`,
    dewSub: (s.dew !== null && s.dew !== undefined) ? dewComfort(s.dew).replace(/^\s*·\s*/, "") : "",
    wind: (s.wind === null || s.wind === undefined) ? "Sin dato" : `${fmtES(s.wind, 0)} km/h`,
    rain: (s.rain === null || s.rain === undefined) ? "Sin dato" : `${fmtES(s.rain, 1)} mm/h`,
    note: s.note || "El punto de rocío mide el bochorno real: por encima de 24 °C el ambiente se siente muy bochornoso.",
    footer: `Fuente: ${s.sen ? "SENAMHI (Observatorio, clima actual)" : "UDEP / ECRMM (api/latest)"} · Consulta ciudadana no oficial`
  };
}

function drawThermoBarCanvas(ctx, x, y, w, h, tempC){
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0.00, "#38bdf8");
  grad.addColorStop(0.30, "#22c55e");
  grad.addColorStop(0.55, "#eab308");
  grad.addColorStop(0.78, "#f97316");
  grad.addColorStop(1.00, "#ef4444");
  ctx.fillStyle = grad;
  drawRoundRect(ctx, x, y, w, h, h / 2); ctx.fill();

  if(Number.isFinite(tempC)){
    const pct = Math.max(0.02, Math.min(0.98, (tempC - 10) / 30));
    const mx = x + pct * w;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(mx, y + h / 2, h * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#0b1a38"; ctx.lineWidth = 3; ctx.stroke();
  }
}

function drawTempStationCard(ctx, info, isStory, W, H){
  const tc = info.tempCard;
  const accent = tc.accentHex || "#f97316";
  const tiles = [
    { lbl:"Humedad",        val:tc.hum,  sub:"" },
    { lbl:"Punto de rocío", val:tc.dew,  sub:tc.dewSub },
    { lbl:"Viento",         val:tc.wind, sub:"" },
    { lbl:"Lluvia actual",  val:tc.rain, sub:"" }
  ];

  if(isStory){
    const padX = 64, cardW = W - padX * 2;
    let y = 122;
    ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = Math.min(cardW, ctx.measureText(tc.kicker).width + 82);
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, y, kw, 56, 28); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(padX + 31, y + 28, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillText(tc.kicker, padX + 55, y + 37);

    y += 88;
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = "600 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(info.time, padX, y);

    y += 68;
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 60px 'Plus Jakarta Sans', system-ui, sans-serif";
    wrapCanvasLines(ctx, tc.title, cardW, 2).forEach(ln => { ctx.fillText(ln, padX, y); y += 68; });

    if(tc.loc){
      ctx.fillStyle = "rgba(203,213,225,0.92)";
      ctx.font = "600 27px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText("📍 " + tc.loc, padX, y);
      y += 38;
    }

    // Hero temperatura
    y += 16;
    const heroH = 356;
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    drawRoundRect(ctx, padX, y, cardW, heroH, 32); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.20)"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = accent;
    drawRoundRect(ctx, padX + 24, y + 28, 11, heroH - 56, 6); ctx.fill();

    ctx.font = "800 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    const spw = Math.min(cardW - 96, Math.ceil(ctx.measureText(tc.condLabel).width) + 48);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    drawRoundRect(ctx, padX + 56, y + 28, spw, 46, 23); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.fillText(tc.condLabel, padX + 80, y + 59);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 104px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(tc.val, padX + 56, y + 190);

    ctx.fillStyle = "rgba(226,232,240,0.88)";
    ctx.font = "600 25px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(wrapCanvasLines(ctx, tc.whenLabel, cardW - 92, 1)[0] || "", padX + 56, y + 240);

    drawThermoBarCanvas(ctx, padX + 56, y + 278, cardW - 92, 18, tc.numT);
    ctx.fillStyle = "rgba(203,213,225,0.75)";
    ctx.font = "600 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("10 °C", padX + 56, y + 324);
    ctx.textAlign = "center"; ctx.fillText("25 °C", padX + 56 + (cardW - 92) / 2, y + 324);
    ctx.textAlign = "right"; ctx.fillText("40 °C", padX + cardW - 36, y + 324);
    ctx.textAlign = "left";

    // Grid 2×2 de detalles
    y += heroH + 26;
    const gGap = 22, cw = (cardW - gGap) / 2, ch = 220;
    tiles.forEach((t, idx) => {
      const col = idx % 2, row = Math.floor(idx / 2);
      const tx = padX + col * (cw + gGap), ty = y + row * (ch + gGap);
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      drawRoundRect(ctx, tx, ty, cw, ch, 28); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2; ctx.stroke();

      ctx.fillStyle = "rgba(203,213,225,0.84)";
      ctx.font = "700 25px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(t.lbl, tx + 28, ty + 54);

      ctx.fillStyle = "#ffffff";
      let vPx = 54;
      ctx.font = `800 ${vPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      if(ctx.measureText(t.val).width > cw - 52){ vPx = 38; ctx.font = `800 ${vPx}px 'Plus Jakarta Sans', system-ui, sans-serif`; }
      ctx.fillText(t.val, tx + 28, ty + 132);

      if(t.sub){
        ctx.fillStyle = "#fdba74";
        ctx.font = "700 22px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(t.sub, tx + 28, ty + 180);
      }
    });

    // Franja explicativa
    const ny = y + ch * 2 + gGap + 24;
    const footY = 1624;
    const noteH = Math.max(108, footY - 28 - ny);
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    drawRoundRect(ctx, padX, ny, cardW, Math.min(150, noteH), 24); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = "rgba(226,232,240,0.90)";
    ctx.font = "500 24px 'Plus Jakarta Sans', system-ui, sans-serif";
    const nLines = wrapCanvasLines(ctx, tc.note, cardW - 56, 3);
    const boxRealH = Math.min(150, noteH);
    const startNy = ny + Math.round((boxRealH - nLines.length * 32) / 2) + 24;
    nLines.forEach((ln, idx) => ctx.fillText(ln, padX + 28, startNy + idx * 32));

    drawCardFooterStory(ctx, padX, cardW, footY, info.footer);
  } else {
    // Temperatura — Post / Chat (1080×640)
    const padX = 44;
    ctx.font = "700 19px 'Plus Jakarta Sans', system-ui, sans-serif";
    const kw = ctx.measureText(tc.kicker).width + 58;
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    drawRoundRect(ctx, padX, 20, kw, 40, 20); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(padX + 22, 40, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillText(tc.kicker, padX + 40, 47);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "right"; ctx.fillText(info.time, W - padX, 47); ctx.textAlign = "left";

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 38px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(wrapCanvasLines(ctx, tc.title, 540, 1)[0] || tc.title, padX, 108);
    if(tc.loc){
      ctx.fillStyle = "rgba(203,213,225,0.88)";
      ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "right"; ctx.fillText("📍 " + tc.loc, W - padX, 106); ctx.textAlign = "left";
    }

    const bodyY = 128, bodyH = 388, leftW = 444, gap = 22, rightX = padX + leftW + gap, rightW = W - padX - rightX;

    // Left Hero
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    drawRoundRect(ctx, padX, bodyY, leftW, bodyH, 26); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.20)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = accent;
    drawRoundRect(ctx, padX + 18, bodyY + 22, 8, bodyH - 44, 4); ctx.fill();

    ctx.font = "800 17px 'Plus Jakarta Sans', system-ui, sans-serif";
    const spw = Math.min(leftW - 60, Math.ceil(ctx.measureText(tc.condLabel).width) + 34);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    drawRoundRect(ctx, padX + 40, bodyY + 24, spw, 38, 19); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.fillText(tc.condLabel, padX + 57, bodyY + 49);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 76px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(tc.val, padX + 40, bodyY + 164);

    ctx.fillStyle = "rgba(226,232,240,0.88)";
    ctx.font = "600 17px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(wrapCanvasLines(ctx, tc.whenLabel, leftW - 62, 1)[0] || "", padX + 40, bodyY + 206);

    drawThermoBarCanvas(ctx, padX + 40, bodyY + 242, leftW - 62, 14, tc.numT);
    ctx.fillStyle = "rgba(203,213,225,0.75)";
    ctx.font = "600 14px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("10 °C", padX + 40, bodyY + 278);
    ctx.textAlign = "right"; ctx.fillText("40 °C", padX + leftW - 22, bodyY + 278); ctx.textAlign = "left";

    ctx.fillStyle = "rgba(203,213,225,0.80)";
    ctx.font = "500 15px 'Plus Jakarta Sans', system-ui, sans-serif";
    wrapCanvasLines(ctx, tc.note, leftW - 62, 3).forEach((ln, idx) => ctx.fillText(ln, padX + 40, bodyY + 314 + idx * 20));

    // Right: Grid 2×2
    const gGap = 16, cw = (rightW - gGap) / 2, ch = (bodyH - gGap) / 2;
    tiles.forEach((t, idx) => {
      const col = idx % 2, row = Math.floor(idx / 2);
      const tx = rightX + col * (cw + gGap), ty = bodyY + row * (ch + gGap);
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      drawRoundRect(ctx, tx, ty, cw, ch, 22); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 1.8; ctx.stroke();

      ctx.fillStyle = "rgba(203,213,225,0.84)";
      ctx.font = "700 17px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(t.lbl, tx + 22, ty + 40);

      ctx.fillStyle = "#ffffff";
      let vPx = 40;
      ctx.font = `800 ${vPx}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      if(ctx.measureText(t.val).width > cw - 40){ vPx = 28; ctx.font = `800 ${vPx}px 'Plus Jakarta Sans', system-ui, sans-serif`; }
      ctx.fillText(t.val, tx + 22, ty + 110);

      if(t.sub){
        ctx.fillStyle = "#fdba74";
        ctx.font = "700 15px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText(t.sub, tx + 22, ty + 148);
      }
    });

    drawCardFooterPost(ctx, padX, W, H, info.footer);
  }
}
