/* MeteoPiura 2.0 — Gráficos SVG interactivos (ríos cuenca alta → baja y presas)
   Conserva todas las reglas de negocio vigentes: fuente más fresca, unión de
   lecturas sobre huecos null (Cabo Inga), bolitas celestes en vértices reales,
   líneas de umbral sin texto interno y referencia histórica 2.945 (abr 2023). */

const CHART_REGISTRY = new Map();
let CHART_UID = 0;

function niceStep(raw){
  if(!(raw > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / p;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
}

function chartHTML(r){
  const fresh = typeof riverFreshest === "function" ? riverFreshest(r) : {primary:null};
  const validPts = arr => (arr||[]).filter(p=>p && p[1]!==null && p[1]!==undefined && Number.isFinite(p[1]));
  let s = null, isDaily = false, chartSrc = "";
  const p = fresh.primary;
  if(p){
    isDaily = !!p.isDaily; chartSrc = p.src;
    s = (p.series && validPts(p.series).length) ? (isDaily ? p.series.slice(-7) : p.series) : [[p.time || "", p.v]];
    if(chartSrc === "PECHP" && s.length > 2){
      const lastT = parseEsDateTime(s[s.length-1][0]);
      if(lastT){
        const win = s.filter(pt=>{ const t = parseEsDateTime(pt[0]); return t && (lastT - t) <= 48*3600*1000; });
        if(validPts(win).length >= 3) s = win;
      }
    }
  } else if(r.series && validPts(r.series).length >= 2){
    s = r.series; isDaily = false; chartSrc = "PHISIS";
  } else if(r.pechp && r.pechp.series && validPts(r.pechp.series).length >= 2){
    s = r.pechp.series; isDaily = false; chartSrc = "PECHP";
  } else if(r.daily && validPts(r.daily).length >= 2){
    s = r.daily.slice(-7); isDaily = true; chartSrc = r.src==="phisis" ? "PHISIS" : "GORE";
  }
  // Entrada a Poechos: solo 2 partes instantáneos PECHP; histórico = promedio diario GORE
  // (12-30 dic) + último punto PECHP marcado, sin mezclarlos como si fueran lo mismo.
  if(chartSrc === "PECHP" && s && validPts(s).length < 3 && r.daily && validPts(r.daily).length >= 7 && p){
    s = r.daily.map(pt=>[pt[0] + ", 12:00", pt[1]]).concat([[p.time + " PECHP", p.v]]);
    chartSrc = "GORE+PECHP";
  }
  if(!s) return "";
  const pts = s.map(pt=>({t:pt[0], v:pt[1]})).filter(pt=>pt.v!==null && pt.v!==undefined);
  if(pts.length < 1) return "";

  const u = r.unit || "m³/s";
  const isM = u === "m";
  const vals = pts.map(pt=>pt.v);
  const tcol = {y:"#EAB308", o:"#F97316", r:"#DC2626"};
  const red = (r.lines||[]).find(l=>l.k==="r");
  const avg = vals.reduce((a,b)=>a+b, 0) / vals.length;
  const maxVal = Math.max.apply(null, vals);
  const fmtY = v => isM ? fmtES(v, 2) : fmtES(v, maxVal < 5 ? 2 : (maxVal < 50 ? 1 : 0));

  const y0 = 0;
  let y1 = red ? (isM ? red.v * 1.2 : red.v + 500) : Math.max(avg, maxVal) * 1.2;
  if(!(y1 > 0)) y1 = 1;
  if(maxVal > y1) y1 = maxVal * 1.05;
  const refLines = (r.refLines||[]).filter(l=>l && Number.isFinite(l.v));
  refLines.forEach(l=>{ y1 = Math.max(y1, isM ? l.v * 1.2 : l.v + 500); });

  const step = niceStep(y1 / 4);
  const W = 320, H = 172, ML = 46, MR = 8, MT = 14, MB = 24;
  const PW = W - ML - MR, PH = H - MT - MB;
  const times = (!isDaily && s.length > 1) ? s.map(pt=>parseEsDateTime(pt[0])) : null;
  const timeScaled = !!(times && times.every(t=>t) && times[times.length-1] > times[0]);
  const X = i => s.length===1 ? ML + PW/2
    : timeScaled ? ML + (times[i] - times[0]) / (times[times.length-1] - times[0]) * PW
    : ML + i * (PW / (s.length - 1));
  const Y = v => MT + PH - (v - y0) / (y1 - y0) * PH;

  let grid = "";
  for(let v = y0; v <= y1 + 1e-9; v += step){
    grid += `<line class="ch-grid" x1="${ML}" y1="${Y(v).toFixed(1)}" x2="${W-MR}" y2="${Y(v).toFixed(1)}"/><text class="ch-axis" x="${ML-5}" y="${(Y(v)+3).toFixed(1)}" text-anchor="end">${fmtY(v)}</text>`;
  }

  let ticks;
  if(s.length === 1) ticks = [0];
  else if(isDaily) ticks = s.map((_,i)=>i);
  else if(timeScaled){
    ticks = [0];
    [0.25, 0.5, 0.75].forEach(f=>{
      const target = times[0] + f * (times[times.length-1] - times[0]);
      let best = 0, bd = Infinity;
      times.forEach((t,i)=>{ const dd = Math.abs(t - target); if(dd < bd){ bd = dd; best = i; } });
      if(!ticks.includes(best)) ticks.push(best);
    });
    if(!ticks.includes(s.length - 1)) ticks.push(s.length - 1);
    ticks.sort((a,b)=>a - b);
  } else {
    ticks = [0, Math.round((s.length-1)/4), Math.round((s.length-1)/2), Math.round(3*(s.length-1)/4), s.length-1];
  }

  let xticks = "";
  const spanMs = (!isDaily && s.length > 1) ? ((parseEsDateTime(s[s.length-1][0])||0) - (parseEsDateTime(s[0][0])||0)) : 0;
  if(!isDaily && s.length <= 6) ticks = s.map((_,i)=>i);
  const sparse = !isDaily && s.length <= 6;
  const minEt = sparse ? 66 : (isDaily ? 52 : 44);
  let lastLabelX = -Infinity, ultimaEtiqueta = null;
  ticks.forEach((i,ti)=>{
    const lx = X(i);
    const isLast = ti === ticks.length - 1;
    if(!isLast && lx - lastLabelX < minEt) return;
    if(!isLast && X(ticks[ticks.length-1]) - lx < minEt) return;
    lastLabelX = lx;
    const parts = String(s[i][0]).replace(/\s*PECHP$/,"").split(", ");
    const hour = sparse && parts.length > 1 ? parts[0] + " " + parts[1]
      : (chartSrc==="PECHP" && spanMs <= 48*3600*1000)
      ? (parts[1] || parts[0])
      : (/PECHP$/.test(s[i][0]) ? parts[0] : (spanMs > 36*3600*1000 ? parts[0] : (parts[1] || parts[0])));
    const anchor = isLast ? "end" : (ti === 0 ? "start" : "middle");
    let etiqueta = fmtTime12h(hour).replace(/:00(?= [ap])/,"");
    if(etiqueta === ultimaEtiqueta) etiqueta = ""; else ultimaEtiqueta = etiqueta;
    xticks += `<line class="ch-vgrid" x1="${lx.toFixed(1)}" y1="${MT}" x2="${lx.toFixed(1)}" y2="${MT+PH}"/><text class="ch-axis" x="${lx.toFixed(1)}" y="${H-7}" text-anchor="${anchor}">${etiqueta}</text>`;
  });

  const cid = "ch" + (++CHART_UID);
  const validIdx = s.map((_,i)=>i).filter(i=>s[i][1]!==null && s[i][1]!==undefined && Number.isFinite(s[i][1]));
  const plotted = validIdx.map(i=>({
    x: +X(i).toFixed(1),
    y: +Y(s[i][1]).toFixed(1),
    t: String(s[i][0]||"").replace(/\s*PECHP$/,""),
    v: s[i][1],
    u
  }));
  CHART_REGISTRY.set(cid, {pts: plotted, yTop: MT, yBot: MT + PH, W});

  let shapes = "";
  if(validIdx.length === 1){
    const idx = validIdx[0];
    shapes = `<circle cx="${X(idx).toFixed(1)}" cy="${Y(s[idx][1]).toFixed(1)}" r="4.5" fill="${chartSrc==="PECHP" ? "#F97316" : "#0284C7"}" stroke="#fff" stroke-width="1.5"/>`;
  } else if(validIdx.length > 1){
    // Si faltan más de 12 h de lecturas, el tramo va a trazos: ahí no hubo medición
    const tramos = [[validIdx[0]]]; let huecos = "";
    for(let n=1;n<validIdx.length;n++){
      const a = validIdx[n-1], b = validIdx[n];
      if(timeScaled && times[b]-times[a] > 12*3600*1000){
        huecos += `<line x1="${X(a).toFixed(1)}" y1="${Y(s[a][1]).toFixed(1)}" x2="${X(b).toFixed(1)}" y2="${Y(s[b][1]).toFixed(1)}" stroke="var(--ch-line)" stroke-width="1.6" stroke-dasharray="4 4" opacity="0.6"/>`;
        tramos.push([b]);
      } else tramos[tramos.length-1].push(b);
    }
    const base = (MT + PH);
    shapes = huecos + tramos.filter(t=>t.length>1).map(t=>{
      const line = t.map(i=>X(i).toFixed(1) + "," + Y(s[i][1]).toFixed(1)).join(" ");
      return `<polygon points="${X(t[0]).toFixed(1)},${base} ${line} ${X(t[t.length-1]).toFixed(1)},${base}" fill="url(#${cid}g)"/><polyline points="${line}" fill="none" stroke="var(--ch-line)" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>`;
    }).join("")
      + validIdx.map(i=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(s[i][1]).toFixed(1)}" r="1.6" fill="#7DD3FC" stroke="var(--ch-line)" stroke-width="1"/>`).join("");
  }

  let tlines = "";
  ["y","o","r"].forEach(k=>{
    const l = (r.lines||[]).find(x=>x.k===k);
    if(!l) return;
    if(l.v >= y0 && l.v <= y1){
      tlines += `<line x1="${ML}" y1="${Y(l.v).toFixed(1)}" x2="${W-MR}" y2="${Y(l.v).toFixed(1)}" stroke="${tcol[k]}" stroke-width="1.5"/>`;
    }
  });
  refLines.forEach(l=>{
    if(l.v >= y0 && l.v <= y1){
      const ry = Y(l.v);
      const ly = ry > MT + 12 ? ry - 3 : ry + 12;
      tlines += `<line x1="${ML}" y1="${ry.toFixed(1)}" x2="${W-MR}" y2="${ry.toFixed(1)}" stroke="#8B5CF6" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${ML+2}" y="${ly.toFixed(1)}" text-anchor="start" font-size="9" font-weight="600" fill="#8B5CF6">${l.short || ("Ref. histórica " + fmtY(l.v))}</text>`;
    }
  });

  let marker = "";
  const mIdx = s.findIndex(pt=>/PECHP$/.test(pt[0]) && Number.isFinite(pt[1]));
  if(mIdx >= 0){
    const mx = X(mIdx), my = Y(s[mIdx][1]);
    const labelLines = ["y","o","r"].map(k=>(r.lines||[]).find(x=>x.k===k)).concat(refLines)
      .filter(l=>l && l.v>=y0 && l.v<=y1).map(l=>Y(l.v));
    let ly = my + 3;
    if(my < MT + 12 || labelLines.some(gy=>Math.abs(gy - my) < 13)){
      ly = (my + 16 < MT + PH - 2) ? my + 16 : my - 10;
    }
    marker = `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="4" fill="#F97316" stroke="#fff" stroke-width="1.5"/><text x="${(mx-8).toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="end" font-size="8.5" font-weight="700" fill="#EA580C">PECHP</text>`;
  }

  const lastPt = plotted[plotted.length - 1];
  const guide = lastPt ? `<line class="ch-guide" x1="${lastPt.x}" y1="${MT}" x2="${lastPt.x}" y2="${MT+PH}" opacity="0"/><circle class="ch-active-dot" cx="${lastPt.x}" cy="${lastPt.y}" r="4.5" opacity="0"/>` : "";

  const spanH = spanMs / 3600000;
  const periodo = spanH <= 18 ? `Últimas ${Math.max(1,Math.round(spanH))} horas` : (spanH <= 30 ? "Últimas 24 horas" : (spanH <= 50 ? "Últimas 48 horas" : `Últimos ${Math.round(spanH/24)} días`));
  const srcTxt = chartSrc === "GORE+PECHP" ? "Promedio por día y último parte"
    : isDaily ? (chartSrc === "GORE" ? "Promedio por día, 7 días" : "Una lectura por día, 7 días")
    : (validIdx.length > 1 ? periodo : "Última lectura");
  const what = u === "MMC" ? "del volumen guardado" : (isM ? "del nivel" : "del caudal");
  const defaultReadout = plotted.length > 1 ? PISTA_GRAFICO : "";

  return `<div class="chart-wrap">
    <div class="chart-head">
      <span class="chart-src">${srcTxt}</span>
      <span class="chart-readout is-hint" data-for="${cid}">${defaultReadout}</span>
    </div>
    <svg class="ch-svg" data-cid="${cid}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución ${what} según ${chartSrc || "la fuente más reciente"}">
      <defs><linearGradient id="${cid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--ch-line)" stop-opacity="0.28"/><stop offset="100%" stop-color="var(--ch-line)" stop-opacity="0.02"/></linearGradient></defs>
      ${grid}${xticks}${shapes}${tlines}${marker}${guide}
    </svg>
  </div>`;
}

function poechosVolumeChart(){
  const s = (DATA.poechosDaily||[]).slice(-7);
  if(s.length < 2) return "";
  const SED = 885 - 426.3;
  const CAP_U = 885, CAP_T = 1025;
  const y1 = 1075;
  const W = 320, H = 172, ML = 46, MR = 8, MT = 28, MB = 26;
  const PW = W - ML - MR, PH = H - MT - MB;
  const X = i => ML + i * (PW / (s.length - 1));
  const Y = v => MT + PH - v / y1 * PH;
  const fmtY = v => fmtES(Math.round(v), 0);

  let grid = "";
  [0,250,500,750].forEach(v=>{
    grid += `<line class="ch-grid" x1="${ML}" y1="${Y(v).toFixed(1)}" x2="${W-MR}" y2="${Y(v).toFixed(1)}"/><text class="ch-axis" x="${ML-5}" y="${(Y(v)+3).toFixed(1)}" text-anchor="end">${fmtY(v)}</text>`;
  });
  let xticks = "";
  s.forEach((p,i)=>{
    const anchor = (i === s.length - 1) ? "end" : "middle";
    const verFecha = s.length < 6 || (s.length - 1 - i) % 2 === 0;
    xticks += `<line class="ch-vgrid" x1="${X(i).toFixed(1)}" y1="${MT}" x2="${X(i).toFixed(1)}" y2="${MT+PH}"/><text class="ch-axis" x="${X(i).toFixed(1)}" y="${H-8}" text-anchor="${anchor}">${verFecha ? p[0] : ""}</text>`;
  });

  const cid = "ch" + (++CHART_UID);
  const plotted = s.map((p,i)=>({x:+X(i).toFixed(1), y:+Y(SED+p[1]).toFixed(1), t:p[0], v:p[1], u:"MMC"}));
  CHART_REGISTRY.set(cid, {pts: plotted, yTop: MT, yBot: MT + PH, W});

  const sed = `<rect x="${ML}" y="${Y(SED).toFixed(1)}" width="${PW}" height="${(Y(0)-Y(SED)).toFixed(1)}" fill="var(--ch-sed)"/><text x="${ML+4}" y="${(Y(SED)+15).toFixed(1)}" font-size="9.5" font-weight="600" fill="var(--ch-sed-ink)">Sedimento acumulado (~459 millones de m³)</text>`;
  const surf = s.map((p,i)=>X(i).toFixed(1) + "," + Y(SED+p[1]).toFixed(1)).join(" ");
  const water = `<polygon points="${X(0).toFixed(1)},${Y(SED).toFixed(1)} ${surf} ${X(s.length-1).toFixed(1)},${Y(SED).toFixed(1)}" fill="url(#${cid}g)"/><polyline points="${surf}" fill="none" stroke="var(--ch-line)" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>`
    + s.map((p,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(SED+p[1]).toFixed(1)}" r="1.6" fill="#7DD3FC" stroke="var(--ch-line)" stroke-width="1"/>`).join("");
  const lines = [[CAP_U,"Capacidad útil de diseño 885 millones de m³"],[CAP_T,"Capacidad total de diseño 1.025 millones de m³"]].map(([v,label])=>
    `<line x1="${ML}" y1="${Y(v).toFixed(1)}" x2="${W-MR}" y2="${Y(v).toFixed(1)}" stroke="var(--ch-cap)" stroke-width="1.4" stroke-dasharray="5,3"/><text class="ch-axis" x="${ML+2}" y="${(Y(v)-4).toFixed(1)}" text-anchor="start" font-weight="600">${label}</text>`).join("");
  const last = s[s.length-1];
  const lastPt = plotted[plotted.length-1];
  const guide = `<line class="ch-guide" x1="${lastPt.x}" y1="${MT}" x2="${lastPt.x}" y2="${MT+PH}" opacity="0"/><circle class="ch-active-dot" cx="${lastPt.x}" cy="${lastPt.y}" r="4.5" opacity="0"/>`;
  return `<div class="chart-wrap">
    <div class="chart-head">
      <span class="chart-src">Volumen guardado · últimos 7 días</span>
      <span class="chart-readout is-hint" data-for="${cid}">${PISTA_GRAFICO}</span>
    </div>
    <svg class="ch-svg" data-cid="${cid}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Agua guardada y sedimento en la presa Poechos">
      <defs><linearGradient id="${cid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--ch-line)" stop-opacity="0.34"/><stop offset="100%" stop-color="var(--ch-line)" stop-opacity="0.06"/></linearGradient></defs>
      ${grid}${xticks}${sed}${water}${lines}${guide}
    </svg>
  </div>`;
}

function reservoirChart(daily, cap, name){
  daily = (daily||[]).slice(-7);
  if(daily.length < 2) return "";
  const y1 = Math.max(cap * 1.15, Math.max.apply(null, daily.map(p=>p[1])) * 1.15);
  const step = niceStep(y1 / 4);
  const W = 320, H = 172, ML = 46, MR = 8, MT = 18, MB = 26;
  const PW = W - ML - MR, PH = H - MT - MB;
  const X = i => ML + i * (PW / (daily.length - 1));
  const Y = v => MT + PH - v / y1 * PH;
  let grid = "";
  for(let v = 0; v <= y1 + 1e-9; v += step){
    grid += `<line class="ch-grid" x1="${ML}" y1="${Y(v).toFixed(1)}" x2="${W-MR}" y2="${Y(v).toFixed(1)}"/><text class="ch-axis" x="${ML-5}" y="${(Y(v)+3).toFixed(1)}" text-anchor="end">${fmtES(Math.round(v),0)}</text>`;
  }
  let xticks = "";
  daily.forEach((p,i)=>{
    const anchor = (i === daily.length - 1) ? "end" : "middle";
    const verFecha = daily.length < 6 || (daily.length - 1 - i) % 2 === 0;
    xticks += `<line class="ch-vgrid" x1="${X(i).toFixed(1)}" y1="${MT}" x2="${X(i).toFixed(1)}" y2="${MT+PH}"/><text class="ch-axis" x="${X(i).toFixed(1)}" y="${H-8}" text-anchor="${anchor}">${verFecha ? p[0] : ""}</text>`;
  });

  const cid = "ch" + (++CHART_UID);
  const plotted = daily.map((p,i)=>({x:+X(i).toFixed(1), y:+Y(p[1]).toFixed(1), t:p[0], v:p[1], u:"MMC"}));
  CHART_REGISTRY.set(cid, {pts: plotted, yTop: MT, yBot: MT + PH, W});

  const surf = daily.map((p,i)=>X(i).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(" ");
  const water = `<polygon points="${X(0).toFixed(1)},${Y(0).toFixed(1)} ${surf} ${X(daily.length-1).toFixed(1)},${Y(0).toFixed(1)}" fill="url(#${cid}g)"/><polyline points="${surf}" fill="none" stroke="var(--ch-line)" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>`
    + daily.map((p,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="1.6" fill="#7DD3FC" stroke="var(--ch-line)" stroke-width="1"/>`).join("");
  const capLine = `<line x1="${ML}" y1="${Y(cap).toFixed(1)}" x2="${W-MR}" y2="${Y(cap).toFixed(1)}" stroke="var(--ch-cap)" stroke-width="1.4" stroke-dasharray="5,3"/><text class="ch-axis" x="${ML+2}" y="${(Y(cap)-4).toFixed(1)}" text-anchor="start" font-weight="600">Capacidad útil ${fmtES(cap,1)} millones de m³</text>`;
  const last = daily[daily.length-1];
  const lastPt = plotted[plotted.length-1];
  const guide = `<line class="ch-guide" x1="${lastPt.x}" y1="${MT}" x2="${lastPt.x}" y2="${MT+PH}" opacity="0"/><circle class="ch-active-dot" cx="${lastPt.x}" cy="${lastPt.y}" r="4.5" opacity="0"/>`;
  return `<div class="chart-wrap">
    <div class="chart-head">
      <span class="chart-src">Volumen guardado · 7 días</span>
      <span class="chart-readout is-hint" data-for="${cid}">${PISTA_GRAFICO}</span>
    </div>
    <svg class="ch-svg" data-cid="${cid}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Agua guardada en ${name} en los últimos 7 días">
      <defs><linearGradient id="${cid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--ch-line)" stop-opacity="0.28"/><stop offset="100%" stop-color="var(--ch-line)" stop-opacity="0.02"/></linearGradient></defs>
      ${grid}${xticks}${water}${capLine}${guide}
    </svg>
  </div>`;
}

function updatePoechosRelease(){
  const prs = ["poechosRelease","poechosRelease2"].map(id=>document.getElementById(id)).filter(Boolean);
  const nows = ["poechosReleaseNow","poechosReleaseNow2"].map(id=>document.getElementById(id)).filter(Boolean);
  const notes = ["poechosReleaseNote","poechosReleaseNote2"].map(id=>document.getElementById(id)).filter(Boolean);
  const rel = (DATA.poechosReleased||[]).filter(p=>p && Number.isFinite(p[1]));
  const pp = DATA.poechosPechp;
  const lastRel = rel.length ? rel[rel.length-1] : null;
  const ppMs = (pp && Number.isFinite(pp.outflow)) ? parseEsDateTime(pp.time) : null;
  const relMs = lastRel ? parseEsDateTime(conAnio(lastRel[0]) + ", 23:59") : null;
  const ppNewer = ppMs !== null && (relMs === null || ppMs > relMs);
  const base = "El agua que sale de Poechos va al río Chira (aliviadero y túnel) y a los canales de riego (Derivación, Norte, Miguel Checa y Huaypirá). Ojo: <mark class='hl-warn'>en abril de 2023, una descarga de 2.945 m³/s desde el aliviadero de Poechos desbordó el río en distritos aguas abajo</mark> (COEN/INDECI). ";
  const ref2023 = [{v:2945, l:"Abril 2023: 2.945 — descarga del aliviadero que desbordó el río aguas abajo (referencia histórica, no umbral)", short:"Ref. histórica abr 2023: 2.945"}];
  if(ppNewer){
    const parts = [];
    if(Number.isFinite(pp.spillway)) parts.push("aliviadero " + fmtFlow(pp.spillway));
    if(Number.isFinite(pp.riverOut)) parts.push("río Chira " + fmtFlow(pp.riverOut));
    if(Number.isFinite(pp.canals)) parts.push("canales " + fmtES(pp.canals, 2));
    nows.forEach(now=>{ now.innerHTML = `<span class="big">${fmtFlow(pp.outflow)} <small>m³/s</small></span><br><span class="small">salida total del momento · boletín PECHP, ${fmtTime12h(pp.time)}${parts.length ? " (" + parts.join(" + ") + " m³/s)" : ""}</span>`; });
    prs.forEach(pr=>{ pr.innerHTML = chartHTML({unit:"m³/s", lines:[], refLines:ref2023, pechp:{value:pp.outflow, time:pp.time, series:pp.series||null}}); });
    notes.forEach(note=>{ note.innerHTML = base + "El gráfico sigue la fuente más reciente, el boletín PECHP del " + pp.time + " (salida del momento, no promedio diario); el promedio diario del GORE" + (lastRel ? " va hasta el " + lastRel[0] : "") + "."; });
  } else if(lastRel){
    nows.forEach(now=>{ now.innerHTML = `<span class="big">${fmtFlow(lastRel[1])} <small>m³/s</small></span><br><span class="small">promedio diario liberado · informe GORE, ${lastRel[0]}</span>`; });
    prs.forEach(pr=>{ pr.innerHTML = chartHTML({unit:"m³/s", value:lastRel[1], daily:rel, lines:[], refLines:ref2023}); });
    notes.forEach(note=>{ note.innerHTML = base + "El gráfico es el promedio diario del GORE hasta el " + lastRel[0] + "." + ((ppMs !== null && (Date.now()-ppMs)/3600000 <= 72) ? " La última salida del momento del boletín PECHP fue " + fmtFlow(pp.outflow) + " m³/s el " + pp.time + "." : ""); });
  }
}

function refDynamicText(r, gd, todayPeru, primary){
  const ref = (r.refLines||[]).find(l=>l && Number.isFinite(l.v));
  if(!ref) return "";
  const linea = " La línea morada discontinua del gráfico marca esa referencia histórica de 2017; no es un umbral oficial.";
  const val = (primary && Number.isFinite(primary.v)) ? primary.v : r.value;
  if(!Number.isFinite(val)){
    return " Sin dato vigente, así que no se puede comparar el caudal actual con la referencia histórica de marzo de 2017 (" + fmtES(ref.v,0) + " m³/s en la presa Sullana, cuando el COER declaró alerta roja y evacuación en el Bajo Chira)." + linea;
  }
  const fecha = (primary && primary.src==="PECHP")
    ? ("salida de la presa Sullana, boletín PECHP del " + primary.time)
    : (gd ? ("promedio diario del informe del " + gd + ", GORE") : "promedio diario del informe GORE, sin fecha disponible");
  const meses = {ene:0,feb:1,mar:2,abr:3,may:4,jun:5,jul:6,ago:7,sep:8,oct:9,nov:10,dic:11};
  const m = String(gd||"").match(/(\d{1,2}) ([a-z]{3}) (\d{4})/i);
  const repMs = (primary && primary.ms) ? primary.ms
    : (m && meses[m[2].toLowerCase()] !== undefined ? Date.UTC(+m[3], meses[m[2].toLowerCase()], +m[1]) : null);
  if(repMs !== null && todayPeru){
    const hoy = Date.parse(todayPeru + "T00:00:00Z");
    const dias = Math.round((hoy - repMs) / 86400000);
    if(dias > 3){
      return " Último dato disponible: " + fmtFlow(val) + " m³/s (" + fecha + "), de hace " + dias + " días; no es el caudal actual, así que no se compara como si lo fuera con la referencia histórica de marzo de 2017 (" + fmtES(ref.v,0) + " m³/s en la presa Sullana)." + linea;
    }
  }
  const dif = val - ref.v;
  const pct = Math.abs(dif) / ref.v * 100;
  const refTxt = "la referencia histórica de marzo de 2017 (" + fmtES(ref.v,0) + " m³/s en la presa Sullana)";
  let cmp;
  if(Math.abs(dif) < 0.005) cmp = "prácticamente igual que " + refTxt + ".";
  else if(dif < 0) cmp = fmtFlow(Math.abs(dif)) + " m³/s (" + fmtES(pct,1) + " %) por debajo de " + refTxt + ".";
  else cmp = fmtFlow(dif) + " m³/s (" + fmtES(pct,1) + " %) por encima de " + refTxt + ". Superar esa referencia no declara por sí solo una alerta: eso lo declara el COER.";
  return " Está " + cmp + linea;
}

const PISTA_GRAFICO = "Toca el gráfico para ver cada dato";

/* Interacción táctil y con cursor sobre cualquier gráfico SVG (delegada). */
function bindInteractiveCharts(){
  if(window.__mpChartsBound) return;
  window.__mpChartsBound = true;
  const updateFromEvent = (ev) => {
    const svg = ev.target && ev.target.closest ? ev.target.closest("svg.ch-svg") : null;
    if(!svg) return;
    const info = CHART_REGISTRY.get(svg.dataset.cid);
    if(!info || !info.pts || !info.pts.length) return;
    const rect = svg.getBoundingClientRect();
    if(!rect.width) return;
    const sx = ((ev.clientX - rect.left) / rect.width) * info.W;
    let best = info.pts[0], bd = Infinity;
    for(const pt of info.pts){
      const d = Math.abs(pt.x - sx);
      if(d < bd){ bd = d; best = pt; }
    }
    const g = svg.querySelector(".ch-guide");
    const dot = svg.querySelector(".ch-active-dot");
    if(g){ g.setAttribute("x1", best.x); g.setAttribute("x2", best.x); g.setAttribute("opacity", "1"); }
    if(dot){ dot.setAttribute("cx", best.x); dot.setAttribute("cy", best.y); dot.setAttribute("opacity", "1"); }
    const ro = document.querySelector(`.chart-readout[data-for="${svg.dataset.cid}"]`);
    if(ro){
      const dec = best.u === "m" ? 2 : (best.v < 10 ? 2 : (best.v < 100 ? 1 : 0));
      const vFmt = best.u === "MMC" ? fmtES(best.v, 2) : fmtES(best.v, dec);
      ro.classList.remove("is-hint");
      ro.textContent = `${best.t ? fmtTime12h(best.t) + " · " : ""}${vFmt} ${best.u==="MMC" ? "millones de m³" : best.u}`;
      ro.classList.add("is-scrubbing");
    }
  };
  const resetSvg = (ev) => {
    const svg = ev.target && ev.target.closest ? ev.target.closest("svg.ch-svg") : null;
    if(!svg) return;
    const info = CHART_REGISTRY.get(svg.dataset.cid);
    const g = svg.querySelector(".ch-guide");
    const dot = svg.querySelector(".ch-active-dot");
    if(g) g.setAttribute("opacity", "0");
    if(dot) dot.setAttribute("opacity", "0");
    const ro = document.querySelector(`.chart-readout[data-for="${svg.dataset.cid}"]`);
    if(ro && info && info.pts.length){
      ro.textContent = info.pts.length > 1 ? PISTA_GRAFICO : "";
      ro.classList.remove("is-scrubbing");
      ro.classList.add("is-hint");
    }
  };
  document.addEventListener("pointermove", updateFromEvent, {passive:true});
  document.addEventListener("pointerdown", updateFromEvent, {passive:true});
  document.addEventListener("pointerleave", resetSvg, true);
}
