/* MeteoPiura 2.0 — Generador de tarjetas PNG compartibles (WhatsApp / Estados)
   Dibuja en Canvas 100 % en el navegador (sin servidor ni coste), con datos reales
   del departamento activo, hora de Perú y crédito oficial de fuentes. */

let SHARE_CARD_MODE = "lluvia";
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
    const kpis = [];
    alerts.slice(0, 3).forEach(a=>{
      const u = a.u || "m³/s";
      const val = u==="m" ? fmtES(a.v,2)+" m" : fmtES(a.v, a.v>=100?0:1)+" "+u;
      kpis.push({
        label: shortStationLabel(a.name),
        val,
        sub: `${TL_LEVELS[a.k][1]} · ${a.when}`,
        tone: a.k
      });
    });
    if(kpis.length < 3){
      rivers.forEach(r=>{
        if(kpis.length >= 3) return;
        const p = riverFreshest(r).primary;
        if(!p || kpis.some(k=>k.label===shortStationLabel(r.name))) return;
        const u = r.unit || "m³/s";
        const val = u==="m" ? fmtES(p.v,2)+" m" : fmtES(p.v, p.v>=100?0:1)+" "+u;
        kpis.push({label: shortStationLabel(r.name), val, sub: `${p.src} · ${p.whenShort}`, tone: p.k || "g"});
      });
    }
    if(D === "Piura" && kpis.length < 3 && DATA.poechosDaily && DATA.poechosDaily.length){
      const last = DATA.poechosDaily[DATA.poechosDaily.length-1];
      kpis.push({label:"Presa Poechos", val:fmtES(last[1],1)+" MMC", sub:fmtES(last[1]/426.3*100,1)+" % útil · "+last[0], tone:"info"});
    }
    return {
      theme: worst,
      kicker: `METEOPIURA · RÍOS EN ${D.toUpperCase()}`,
      time: nowStr,
      title: headline,
      kpis: kpis.slice(0, 3),
      footer: "Fuentes: SENAMHI (PHISIS), PECHP / COER y GORE Piura · Consulta ciudadana no oficial"
    };
  }
  if(mode === "dengue"){
    const dg = DATA.dengue || {};
    const t = dg.t || {};
    const keyMap = {Piura:"piura", Tumbes:"tumbes", Lambayeque:"lambayeque"};
    const kpis = ["Piura","Lambayeque","Tumbes"].map(dep=>{
      const tot = t[keyMap[dep]];
      const r15 = dg.weekly ? dengueCasesFor(dep, "fortnight") : null;
      return {
        label: dep,
        val: fmtInt(tot),
        sub: r15 !== null ? `Últimos 15 d: ${fmtInt(r15)} casos` : "Acumulado 2026",
        tone: dep === D ? "o" : "info"
      };
    });
    return {
      theme: "o",
      kicker: "METEOPIURA · DENGUE NORTE DEL PERÚ",
      time: t.fecha ? `Corte CDC-MINSA: ${t.fecha}` : nowStr,
      title: `Perú acumula ${fmtInt(t.total)} casos en 2026`,
      kpis,
      footer: "Fuente: CDC-MINSA, Sala Situacional Diaria de Dengue (8:00 a. m.) · No te automediques"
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
  // KPI 1: Dato en vivo de la provincia actual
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
  // KPI 2: Mayor lluvia 24h
  if(nAlerts.length){
    const topN = nAlerts.sort((a,b)=>(b.mm||0)-(a.mm||0))[0];
    kpis.push({label:`Mayor lluvia · ${topN.name}`, val:fmt(topN.mm), sub:`${topN.src} · ${topN.when}`, tone:topN.k});
  } else {
    const sts = (DATA.senamhi && DATA.senamhi.stations ? DATA.senamhi.stations : []).filter(s=>s.dept===D && s.mm!==null && s.mm!==undefined).sort((a,b)=>(b.mm||0)-(a.mm||0));
    if(sts[0]) kpis.push({label:`Mayor lluvia · ${sts[0].name}`, val:fmt(sts[0].mm), sub:`SENAMHI · ${DATA.senamhi.date}`, tone:"g"});
  }
  // KPI 3: Río más alto o Poechos
  if(rAlerts.length){
    const topR = rAlerts.sort((a,b)=>(TL_RANK[b.k]-TL_RANK[a.k]) || ((b.v||0)-(a.v||0)))[0];
    const u = topR.u || "m³/s";
    kpis.push({label:`Río · ${shortStationLabel(topR.name)}`, val:fmtES(topR.v, u==="m"?2:0)+" "+u, sub:`${TL_LEVELS[topR.k][1]} · ${topR.when}`, tone:topR.k});
  } else if(D === "Piura" && DATA.poechosDaily && DATA.poechosDaily.length){
    const last = DATA.poechosDaily[DATA.poechosDaily.length-1];
    kpis.push({label:"Presa Poechos", val:fmtES(last[1],1)+" MMC", sub:fmtES(last[1]/426.3*100,1)+" % útil", tone:"info"});
  }
  return {
    theme: worst,
    kicker: `METEOPIURA · ${D.toUpperCase()} HOY`,
    time: nowStr,
    title: cleanTitle,
    kpis: kpis.slice(0, 3),
    footer: "Fuentes: UDEP, SENAMHI (PHISIS y Observatorio), PECHP / COER y GORE Piura"
  };
}

function drawShareCard(mode){
  SHARE_CARD_MODE = mode || SHARE_CARD_MODE || "lluvia";
  const canvas = document.getElementById("shareCardCanvas");
  if(!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const info = buildShareCardData(SHARE_CARD_MODE);

  // Fondo azul institucional de MeteoPiura (conserva la identidad original)
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#0b1a38");
  g.addColorStop(0.55, "#14264A");
  g.addColorStop(1, "#1e4b85");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Franja superior de severidad según alerta activa
  const accentCol = {r:"#ef4444", o:"#f97316", y:"#eab308", g:"#22c55e", n:"#94a3b8"}[info.theme] || "#38bdf8";
  ctx.fillStyle = accentCol;
  ctx.fillRect(0, 0, W, 10);

  // Halo decorativo sutil
  const rad = ctx.createRadialGradient(W * 0.85, H * 0.15, 20, W * 0.85, H * 0.15, 360);
  rad.addColorStop(0, "rgba(56,189,248,0.16)");
  rad.addColorStop(1, "rgba(56,189,248,0)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);

  // Kicker pill + punto de nivel + fecha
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

  // Titular principal
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
  let title = info.title;
  if(ctx.measureText(title).width > W - 96){
    ctx.font = "800 36px 'Plus Jakarta Sans', system-ui, sans-serif";
  }
  ctx.fillText(title, 48, 158);

  // Tarjetas KPI
  const count = Math.max(1, info.kpis.length);
  const gap = 22;
  const cardW = (W - 96 - gap * (count - 1)) / count;
  const dotCol = {r:"#f87171", o:"#fb923c", y:"#facc15", g:"#4ade80", info:"#38bdf8"};
  info.kpis.forEach((k, i)=>{
    const x = 48 + i * (cardW + gap), y = 205, h = 225;
    ctx.fillStyle = "rgba(255,255,255,0.11)";
    drawRoundRect(ctx, x, y, cardW, h, 24); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2; ctx.stroke();

    // Punto indicador de estado
    ctx.fillStyle = dotCol[k.tone] || "#38bdf8";
    ctx.beginPath(); ctx.arc(x + 28, y + 38, 7, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "700 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    let lbl = k.label;
    while(lbl.length > 8 && ctx.measureText(lbl).width > cardW - 60) lbl = lbl.slice(0,-2) + "…";
    ctx.fillText(lbl, x + 46, y + 45);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
    if(ctx.measureText(k.val).width > cardW - 44) ctx.font = "800 34px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(k.val, x + 24, y + 128);

    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = "600 19px 'Plus Jakarta Sans', system-ui, sans-serif";
    let sub = k.sub || "";
    while(sub.length > 10 && ctx.measureText(sub).width > cardW - 44) sub = sub.slice(0,-2) + "…";
    ctx.fillText(sub, x + 24, y + 186);
  });

  // Barra inferior de confianza, URL y marca @renzo.phd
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

  // Sello oficial de marca @renzo.phd (La R que conversa) a la derecha
  const badgeW = 248, badgeH = 68;
  const bx = W - 48 - badgeW, by = H - 93;
  ctx.fillStyle = "#1B2C50";
  drawRoundRect(ctx, bx, by, badgeW, badgeH, 18); ctx.fill();
  ctx.strokeStyle = "rgba(244,237,225,0.28)";
  ctx.lineWidth = 1.8; ctx.stroke();

  const logoImg = ensureBrandLogo(()=>drawShareCard(SHARE_CARD_MODE));
  if(logoImg){
    const lh = 42, lw = Math.round(lh * (logoImg.naturalWidth / logoImg.naturalHeight));
    ctx.drawImage(logoImg, bx + 16, by + Math.round((badgeH - lh) / 2), lw, lh);
  } else {
    ctx.fillStyle = "#F4EDE1";
    ctx.font = "900 34px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("R", bx + 20, by + 46);
  }
  const tx = bx + 66, ty = by + 42;
  ctx.font = "800 23px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillStyle = "#F4EDE1";
  ctx.fillText("@renzo", tx, ty);
  const w1 = ctx.measureText("@renzo").width;
  ctx.fillStyle = "#E05A47";
  ctx.fillText(".", tx + w1, ty);
  const w2 = ctx.measureText(".").width;
  ctx.fillStyle = "#F4EDE1";
  ctx.fillText("phd", tx + w1 + w2, ty);

  // Actualizar botones del modal
  document.querySelectorAll("#shareCardTabs button").forEach(b=>{
    b.classList.toggle("active", b.dataset.mode === SHARE_CARD_MODE);
  });
  const dl = document.getElementById("shareCardDownload");
  if(dl){
    dl.href = canvas.toDataURL("image/png");
    dl.download = `meteopiura-${SHARE_CARD_MODE}-${(GLOBAL_DEPT||"piura").toLowerCase()}.png`;
  }
}

function setShareCardHint(msg){
  const el = document.getElementById("shareCardHint");
  if(!el) return;
  if(!msg){ el.style.display = "none"; el.textContent = ""; return; }
  el.textContent = msg;
  el.style.display = "";
}

function openShareCard(mode){
  const modal = document.getElementById("shareCardModal");
  if(!modal) return;
  setShareCardHint("");
  drawShareCard(mode || "lluvia");
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeShareCard(){
  const modal = document.getElementById("shareCardModal");
  if(modal) modal.classList.remove("open");
  setShareCardHint("");
  document.body.style.overflow = "";
}

async function shareShareCard(target){
  const canvas = document.getElementById("shareCardCanvas");
  if(!canvas) return;
  const info = buildShareCardData(SHARE_CARD_MODE);
  const filename = `meteopiura-${SHARE_CARD_MODE}-${(GLOBAL_DEPT||"piura").toLowerCase()}.png`;
  const shareText = `MeteoPiura — ${info.title} (${info.time}). Más detalle en https://meteopiura.pages.dev`;

  try{
    const blob = await new Promise(res => canvas.toBlob(res, "image/png"));
    if(target !== "ig" && blob && navigator.share && navigator.canShare){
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
    // En escritorio o navegadores sin API de compartir archivos:
    // descarga automáticamente la imagen PNG y abre WhatsApp / Facebook listo para adjuntarla.
    const dl = document.getElementById("shareCardDownload");
    if(dl){
      dl.href = canvas.toDataURL("image/png");
      dl.download = filename;
      dl.click();
    }
    if(target === "ig"){
      if(typeof openInstagramApp==="function") openInstagramApp(); else window.open("https://www.instagram.com/", "_blank", "noopener");
      setShareCardHint("Imagen descargada en tu dispositivo: súbela ahora a tu historia o publicación de Instagram.");
    } else if(target === "fb"){
      window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent("https://meteopiura.pages.dev"), "_blank", "noopener");
      setShareCardHint("Imagen descargada en tu dispositivo: súbela ahora en tu publicación o historia de Facebook.");
    } else {
      window.open("https://wa.me/?text=" + encodeURIComponent(shareText), "_blank", "noopener");
      setShareCardHint("Imagen descargada en tu dispositivo: adjúntala en tu chat o estado de WhatsApp.");
    }
  }catch(e){
    if(e && e.name === "AbortError") return;
    setShareCardHint("Usa «Descargar imagen» para guardarla y compartirla desde tu galería.");
  }
}
