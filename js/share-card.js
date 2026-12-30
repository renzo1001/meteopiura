/* MeteoPiura 2.0 — Generador de resúmenes en imagen (Post horizontal 1080×640
   e Historia / Estado vertical 1080×1920 9:16) con marca @renzo.phd.
   100 % en el navegador con Canvas (sin servidor ni coste). */

let SHARE_CARD_MODE = "lluvia";   /* "lluvia" | "rios" | "pronostico" | "dengue" */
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
  const nowStr = fechaHoraPeru() + " Perú";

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
      kpis.push({ label: shortStationLabel(a.name), val, sub: `${TL_LEVELS[a.k][1]} · ${a.when}`, tone: a.k });
    });
    if(kpis.length < 3){
      rivers.forEach(r=>{
        if(kpis.length >= 3) return;
        const p = riverFreshest(r).primary;
        if(!p || kpis.some(k=>k.label===shortStationLabel(r.name))) return;
        const u = r.unit || "m³/s";
        const val = u==="m" ? fmtES(p.v,2)+" m" : fmtES(p.v, p.v>=100?0:1)+" "+u;
        kpis.push({ label: shortStationLabel(r.name), val, sub: `${p.src} · ${p.whenShort}`, tone: p.k || "g" });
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
      time: t.fecha ? `Corte CDC-MINSA: ${t.fecha}` : nowStr,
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
      sub: (pLive.temp_c!==null && pLive.temp_c!==undefined) ? `${fmtH(pLive.temp_c)} °C · ${pLive.time}` : pLive.time,
      tone: (pLive.mm_h > 0) ? "info" : "g"
    });
  }
  if(nAlerts.length){
    const topN = nAlerts.sort((a,b)=>(b.mm||0)-(a.mm||0))[0];
    kpis.push({ label:`Mayor lluvia · ${topN.name}`, val:fmt(topN.mm), sub:`${topN.src} · ${topN.when}`, tone:topN.k });
  } else {
    const sts = (DATA.senamhi && DATA.senamhi.stations ? DATA.senamhi.stations : []).filter(s=>s.dept===D && s.mm!==null && s.mm!==undefined).sort((a,b)=>(b.mm||0)-(a.mm||0));
    if(sts[0]) kpis.push({ label:`Mayor lluvia · ${sts[0].name}`, val:fmt(sts[0].mm), sub:`SENAMHI · ${DATA.senamhi.date}`, tone:"g" });
  }
  if(rAlerts.length){
    const topR = rAlerts.sort((a,b)=>(TL_RANK[b.k]-TL_RANK[a.k]) || ((b.v||0)-(a.v||0)))[0];
    const u = topR.u || "m³/s";
    kpis.push({ label:`Río · ${shortStationLabel(topR.name)}`, val:fmtES(topR.v, u==="m"?2:0)+" "+u, sub:`${TL_LEVELS[topR.k][1]} · ${topR.when}`, tone:topR.k });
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

  if(isStory){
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

      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = "700 30px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(k.label, padX + 58, y + 62);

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

      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = "700 20px 'Plus Jakarta Sans', system-ui, sans-serif";
      let lbl = k.label;
      while(lbl.length > 8 && ctx.measureText(lbl).width > cardW - 60) lbl = lbl.slice(0,-2) + "…";
      ctx.fillText(lbl, x + 46, y + 45);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 42px 'Plus Jakarta Sans', system-ui, sans-serif";
      if(ctx.measureText(k.val).width > cardW - 44) ctx.font = "800 30px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(k.val, x + 24, y + 128);

      ctx.fillStyle = "rgba(255,255,255,0.82)";
      ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
      let sub = k.sub || "";
      while(sub.length > 10 && ctx.measureText(sub).width > cardW - 44) sub = sub.slice(0,-2) + "…";
      ctx.fillText(sub, x + 24, y + 186);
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
    ctx.font = "500 17px 'Plus Jakarta Sans', system-ui, sans-serif";
    let ftr = info.footer;
    while(ftr.length > 16 && ctx.measureText(ftr).width > W - 360) ftr = ftr.slice(0, -2) + "…";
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
    dl.download = `meteopiura-${SHARE_CARD_MODE}-${SHARE_CARD_FORMAT}-${(GLOBAL_DEPT||"piura").toLowerCase()}.png`;
  }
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
  const filename = `meteopiura-${SHARE_CARD_MODE}-${SHARE_CARD_FORMAT}-${(GLOBAL_DEPT||"piura").toLowerCase()}.png`;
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
