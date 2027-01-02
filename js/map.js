/* MeteoPiura 2.0 — Mapas interactivos Leaflet (carga diferida)
   1) Mapa departamental de ríos, canales y presas en la pestaña Ríos.
   2) Mapa opcional de toda la red SENAMHI + UDEP en la pestaña Info. */

let RIVER_GEO = null, RIVER_GEO_PROM = null, LEAFLET_PROM = null;
let RIVER_MAP = null, RIVER_MAP_LAYERS = null, RIVER_MAP_FILTER = "all";
let RIVER_MAP_WATERWAYS = null, RIVER_MAP_MARKERS = null;
let RIVER_MAP_STATE = { dept: "Piura", activeGroups: ["piura","chira","canal"] };

const PIURA_DAMS_GEO = [
  {name:"Presa Poechos", short:"Presa Poechos", loc:"Lancones, Sullana · Río Chira", pos:[-4.6698, -80.5117], cap:426.3, dailyKey:"poechosDaily", cardAnchorId:"poechosBig", boxAnchor:[65, 58]},
  {name:"Presa San Lorenzo", short:"Presa San Lorenzo", loc:"Las Lomas, Piura · Río Chipillico", pos:[-4.6764, -80.1982], cap:195.6, dailyKey:"sanLorenzoDaily", cardAnchorId:"sanLorenzoBig", boxAnchor:[65, -14]}
];

function scrollToRiverCards(e){
  if(e) e.preventDefault();
  const firstCard = [...document.querySelectorAll("#view-rios .card[data-dept]")].find(c=>c.style.display!=="none");
  if(firstCard) firstCard.scrollIntoView({behavior:"smooth", block:"start"});
}

function toggleRiverMapDrag(btn){
  if(!RIVER_MAP) return;
  const enabled = RIVER_MAP.dragging.enabled();
  if(enabled){
    RIVER_MAP.dragging.disable();
    btn.classList.remove("unlocked");
    btn.textContent = "Mover mapa";
  } else {
    RIVER_MAP.dragging.enable();
    btn.classList.add("unlocked");
    btn.textContent = "Fijar scroll";
  }
}

function ensureLeaflet(){
  if(window.L) return Promise.resolve(window.L);
  if(LEAFLET_PROM) return LEAFLET_PROM;
  LEAFLET_PROM = new Promise((resolve, reject)=>{
    if(!document.getElementById("leaflet-css")){
      const link = document.createElement("link");
      link.id = "leaflet-css"; link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }
    const sc = document.createElement("script");
    sc.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    sc.async = true;
    sc.onload = ()=> window.L ? resolve(window.L) : reject(new Error("Leaflet no cargó"));
    sc.onerror = ()=> reject(new Error("Sin conexión a Leaflet"));
    document.head.appendChild(sc);
  });
  return LEAFLET_PROM;
}

function ensureRiverGeo(){
  if(RIVER_GEO) return Promise.resolve(RIVER_GEO);
  if(RIVER_GEO_PROM) return RIVER_GEO_PROM;
  RIVER_GEO_PROM = fetch("data/rios_geo.json").then(r=>{
    if(!r.ok) throw new Error("HTTP "+r.status);
    return r.json();
  }).then(g=>{ RIVER_GEO = g; return g; });
  return RIVER_GEO_PROM;
}

function stationGeoPos(name){
  if(!RIVER_GEO || !RIVER_GEO.stations) return null;
  if(RIVER_GEO.stations[name]) return RIVER_GEO.stations[name];
  if(name === "Canal Derivación Daniel Escobar") return RIVER_GEO.stations["Canal Derivación"] || null;
  return null;
}

function riverMapReading(r){
  const u = r.unit || "m³/s";
  const { primary, all } = riverFreshest(r);
  let k = "n", v = null, whenShort = "sin dato", src = "GORE";
  if(primary){
    k = primary.k || "g";
    v = primary.v;
    whenShort = primary.whenShort;
    src = primary.src;
  }
  const trend = riverTrend(r);
  const dir = trend.dir || "flat";
  const prevTxt = trend.prevTxt || "";
  const sym = dir==="up" ? "▲" : (dir==="down" ? "▼" : "►");
  const dirTxt = dir==="up" ? "Subió" : (dir==="down" ? "Bajó" : "Sin cambio");
  // Verde solo con lectura de las últimas 24 h; si es más vieja, gris (sin dato de hoy)
  if(k==="g" && primary && esLecturaVieja(primary.ms)) k = "n";
  return {k, v, u, whenShort, src, dir, sym, dirTxt, prevTxt, others: all.slice(1)};
}


/* Desfogue de Poechos: no vive en DATA.rivers sino en poechosReleased (GORE
   diario) y poechosPechp (boletín PECHP). Pseudo-estación para el mapa con
   la misma regla de fuente más fresca que la tarjeta Salida de Poechos. */
function poechosReleaseStation(){
  const rel = (DATA.poechosReleased||[]).filter(p=>p && Number.isFinite(p[1]));
  const pp = DATA.poechosPechp;
  const lastRel = rel.length ? rel[rel.length-1] : null;
  const ppMs = (pp && Number.isFinite(pp.outflow)) ? parseEsDateTime(pp.time) : null;
  const relMs = lastRel ? parseEsDateTime(conAnio(lastRel[0]) + ", 23:59") : null;
  const r = {group:"chira", name:"Salida de Poechos", value:lastRel?lastRel[1]:null,
             prev:rel.length>1?rel[rel.length-2][1]:null, daily:rel, lines:[]};
  if(ppMs !== null && (relMs === null || ppMs > relMs)){
    r.pechp = {value:pp.outflow, time:pp.time, series:pp.series||null};
    r.value = null;
  } else if(ppMs !== null){
    r.pechp = {value:pp.outflow, time:pp.time, series:pp.series||null};
  }
  return r;
}

function jumpFromMapToRiver(name){
  const card = [...document.querySelectorAll("#view-rios .flow-card")].find(c=>c.dataset.river===name);
  if(!card) return;
  const parentCard = card.closest(".card[data-dept]");
  if(parentCard && parentCard.style.display==="none"){
    RIVER_MAP_FILTER = "all";
    applyRiverBasinFilter(parentCard.dataset.dept);
    if(typeof renderRiverMap==="function") renderRiverMap();
  }
  const det = card.closest("details");
  if(det && !det.open) det.open = true;
  if(typeof abrirDetalleRio==="function") abrirDetalleRio(card);
  card.scrollIntoView({behavior:"smooth", block:"center"});
  card.classList.remove("jump-flash");
  void card.offsetWidth;
  card.classList.add("jump-flash");
}

function jumpFromMapToDam(anchorId){
  const el = document.getElementById(anchorId);
  const card = el ? el.closest(".card") : null;
  if(!card) return;
  card.scrollIntoView({behavior:"smooth", block:"center"});
  card.classList.remove("jump-flash");
  void card.offsetWidth;
  card.classList.add("jump-flash");
}

function applyRiverBasinFilter(code){
  document.querySelectorAll("#view-rios .card[data-dept]").forEach(c=>{
    if(c.dataset.dept !== code){ c.style.display = "none"; return; }
    if(code !== "piura" || RIVER_MAP_FILTER === "all"){ c.style.display = ""; return; }
    c.style.display = (c.dataset.basin === RIVER_MAP_FILTER) ? "" : "none";
  });
  const cd = document.getElementById("canalDetails");
  if(cd && code==="piura" && RIVER_MAP_FILTER==="canal") cd.open = true;
}

function setRiverMapFilter(f){
  RIVER_MAP_FILTER = f;
  const sel = document.getElementById("riverDept");
  const code = {Piura:"piura", Tumbes:"tumb", Lambayeque:"lamb"}[sel ? sel.value : "Piura"] || "piura";
  applyRiverBasinFilter(code);
  renderRiverMap();
}

function refreshRiverMapIfVisible(){
  const view = document.getElementById("view-rios");
  if(view && view.classList.contains("active")) maybeRenderRiverMap();
}

function maybeRenderRiverMap(){
  const el = document.getElementById("riverMap");
  if(!el) return;
  Promise.all([ensureLeaflet(), ensureRiverGeo()]).then(()=>{
    renderRiverMap();
  }).catch(()=>{
    el.innerHTML = `<div class="rmap-loading">No se pudo cargar el mapa interactivo en este momento. Los gráficos de abajo siguen disponibles.</div>`;
  });
}

function renderRiverMap(){
  if(!window.L || !RIVER_GEO) return;
  const el = document.getElementById("riverMap");
  if(!el) return;
  const sel = document.getElementById("riverDept");
  const dept = sel ? sel.value : "Piura";
  const deptGroups = dept==="Piura" ? ["piura","chira","canal"] : (dept==="Tumbes" ? ["tumb"] : ["lamb"]);

  const titleEl = document.getElementById("riverMapTitle");
  if(titleEl){
    const mapIco = typeof svgIcon === "function" ? svgIcon("map", "ico-h2") : "";
    titleEl.innerHTML = `${mapIco}<span>${dept==="Piura" ? "Mapa de ríos y canales — Piura" : "Mapa de ríos — " + dept}</span>`;
  }
  const filtEl = document.getElementById("riverMapFilters");
  if(filtEl){
    if(dept==="Piura"){
      const nPiura = (DATA.rivers||[]).filter(r=>r.group==="piura").length;
      const nChira = (DATA.rivers||[]).filter(r=>r.group==="chira").length + 1; /* + Salida de Poechos */
      const nCanal = (DATA.rivers||[]).filter(r=>r.group==="canal").length;
      const opts = [
        ["all","Todos"],
        ["piura",`Río Piura (${nPiura})`],
        ["chira",`Río Chira (${nChira})`],
        ["presas","Presas (2)"],
        ["canal",`Canales (${nCanal})`]
      ];
      filtEl.style.display = "";
      filtEl.innerHTML = opts.map(([k,lb])=>`<button type="button" class="rmap-fbtn${RIVER_MAP_FILTER===k?" active":""}" onclick="setRiverMapFilter('${k}')">${lb}</button>`).join("");
    } else {
      filtEl.style.display = "none";
      filtEl.innerHTML = "";
      RIVER_MAP_FILTER = "all";
    }
  }

  if(!RIVER_MAP){
    el.innerHTML = "";
    const startLocked = window.innerWidth <= 640;
    RIVER_MAP = L.map(el, { zoomControl: false, scrollWheelZoom: false, dragging: !startLocked, tap: true, zoomSnap: 0.5 });
    L.control.zoom({ position: "bottomleft" }).addTo(RIVER_MAP);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}", {
      attribution: "Esri · OSM",
      maxZoom: 17
    }).addTo(RIVER_MAP);
    RIVER_MAP_LAYERS = L.layerGroup().addTo(RIVER_MAP);
    RIVER_MAP.on("zoomend", ()=> drawRiverMapMarkers(RIVER_MAP_STATE.dept, RIVER_MAP_STATE.activeGroups));
    const dragBtn = document.createElement("button");
    dragBtn.type = "button";
    dragBtn.className = "rmap-drag-btn";
    dragBtn.textContent = "Mover mapa";
    dragBtn.onclick = ev => { ev.stopPropagation(); toggleRiverMapDrag(dragBtn); };
    el.appendChild(dragBtn);
  } else {
    RIVER_MAP.closePopup();
  }

  RIVER_MAP.invalidateSize();
  const activeGroups = (dept==="Piura" && RIVER_MAP_FILTER!=="all" && RIVER_MAP_FILTER!=="presas")
    ? [RIVER_MAP_FILTER]
    : (RIVER_MAP_FILTER==="presas" ? ["presas"] : deptGroups);
  RIVER_MAP_STATE = { dept, activeGroups };
  drawRiverMapWaterwaysAndFit(dept, activeGroups);
}

function drawRiverMapWaterwaysAndFit(dept, activeGroups){
  if(!RIVER_MAP || !RIVER_GEO) return;
  if(!RIVER_MAP_WATERWAYS) RIVER_MAP_WATERWAYS = L.layerGroup().addTo(RIVER_MAP);
  if(!RIVER_MAP_MARKERS) RIVER_MAP_MARKERS = L.layerGroup().addTo(RIVER_MAP);
  RIVER_MAP_WATERWAYS.clearLayers();

  const isDamsOnly = (dept==="Piura" && activeGroups.length===1 && activeGroups[0]==="presas");
  const boundsPts = [];
  if(isDamsOnly){
    PIURA_DAMS_GEO.forEach(d=>boundsPts.push(d.pos));
    (RIVER_GEO.waterways || []).filter(w=>w.dept==="Piura" && w.id==="rio-chira").forEach(w=>{
      w.lines.forEach(line=>{
        const ll = line.map(p=>[p[1], p[0]]);
        L.polyline(ll, { color:"#7dd3fc", weight:3, opacity:0.65, lineCap:"round" }).addTo(RIVER_MAP_WATERWAYS);
      });
    });
    const isMob = window.innerWidth <= 560;
    RIVER_MAP.fitBounds(L.latLngBounds(boundsPts), {
      padding: isMob ? [48, 52] : [60, 80],
      maxZoom: isMob ? 10 : 10.5
    });
    drawRiverMapMarkers(dept, activeGroups);
    return;
  }

  (RIVER_GEO.waterways || []).filter(w=>w.dept===dept && activeGroups.includes(w.group)).forEach(w=>{
    const isCanal = w.kind === "canal";
    w.lines.forEach(line=>{
      const ll = line.map(p=>[p[1], p[0]]);
      ll.forEach(pt=>boundsPts.push(pt));
      if(isCanal){
        L.polyline(ll, { color:"#ccfbf1", weight:6, opacity:0.85, lineCap:"round" }).addTo(RIVER_MAP_WATERWAYS);
        L.polyline(ll, { color:"#0d9488", weight:3, opacity:0.95, dashArray:"6 5", lineCap:"round" }).bindTooltip(w.name, {sticky:true}).addTo(RIVER_MAP_WATERWAYS);
      } else {
        L.polyline(ll, { color:"#bae6fd", weight:10, opacity:0.82, lineCap:"round" }).addTo(RIVER_MAP_WATERWAYS);
        L.polyline(ll, { color:"#0284c7", weight:4.5, opacity:0.96, lineCap:"round" }).bindTooltip(w.name, {sticky:true}).addTo(RIVER_MAP_WATERWAYS);
      }
    });
  });

  DATA.rivers.filter(r=>activeGroups.includes(r.group)).forEach(r=>{
    const pos = stationGeoPos(r.name);
    if(pos) boundsPts.push(pos);
  });

  if(boundsPts.length){
    const isMob = window.innerWidth <= 560;
    RIVER_MAP.fitBounds(L.latLngBounds(boundsPts), {
      padding: isMob ? [28, 28] : [42, 62],
      maxZoom: dept==="Tumbes" ? 10 : (RIVER_MAP_FILTER!=="all" ? 10 : 9.5)
    });
  }
  drawRiverMapMarkers(dept, activeGroups);
}

function drawRiverMapMarkers(dept, activeGroups){
  if(!RIVER_MAP || !RIVER_MAP_MARKERS || !RIVER_GEO) return;
  RIVER_MAP_MARKERS.clearLayers();
  const popOpts = { maxWidth: 235, autoPan: true, autoPanPaddingTopLeft: [14, 14], autoPanPaddingBottomRight: [14, 14] };

  if(dept==="Piura" && activeGroups.length===1 && activeGroups[0]==="presas"){
    PIURA_DAMS_GEO.forEach(d=>{
      const arr = (DATA[d.dailyKey] || []).filter(p=>p && Number.isFinite(p[1]));
      const last = arr.length ? arr[arr.length-1] : null;
      const prev = arr.length >= 2 ? arr[arr.length-2] : null;
      const v = last ? last[1] : null;
      const pct = (v!==null) ? (v / d.cap * 100) : null;
      const diff = (v!==null && prev) ? (v - prev[1]) : null;
      const dir = diff===null ? "flat" : (diff > 0.005 ? "up" : (diff < -0.005 ? "down" : "flat"));
      const sym = dir==="up" ? "▲" : (dir==="down" ? "▼" : "►");
      const diffTxt = diff===null ? "" : (diff===0 ? "Sin cambio vs ayer" : `${diff>0?"+":"−"}${fmtES(Math.abs(diff),1)} millones de m³ vs ayer`);
      const valStr = v!==null ? `${fmtES(v,1)} millones de m³` : "Sin dato";
      const pctStr = pct!==null ? `${fmtES(pct,1)} % útil` : "";
      const popupHTML = `<div class="rmap-pop">
        <div class="rmap-pop-title">${d.name}</div>
        <div class="rmap-pop-loc">${d.loc}</div>
        <div class="rmap-pop-val" style="color:#0284c7">${valStr} ${pctStr?`<span style="font-size:12px;font-weight:700">(${pctStr})</span>`:""}</div>
        ${diffTxt ? `<div class="rmap-pop-meta">${sym} ${diffTxt}</div>` : ""}
        <div class="rmap-pop-meta">Capacidad útil: ${fmtES(d.cap,1)} millones de m³${last?` · último dato: ${last[0]}`:""}</div>
        <button type="button" class="rmap-pop-btn" onclick="jumpFromMapToDam('${d.cardAnchorId}')">Ver gráfico de esta presa ↓</button>
      </div>`;
      L.circleMarker(d.pos, { radius: 8, color: "#ffffff", weight: 2.5, fillColor: "#0284c7", fillOpacity: 1 })
        .bindPopup(popupHTML, popOpts).addTo(RIVER_MAP_MARKERS);
      const htmlBox = `<div class="rmap-box lv-dam">
        <div class="rmap-name">${d.short}</div>
        <div class="rmap-row"><span class="rmap-val">${valStr}</span><span class="rmap-tr ${dir}">${sym}</span></div>
        <div class="rmap-time">${pctStr}${last?` · ${last[0]}`:""}</div>
      </div>`;
      const icon = L.divIcon({ className:"rmap-pin-wrap", iconSize:[0,0], iconAnchor:d.boxAnchor, html:htmlBox });
      L.marker(d.pos, { icon, zIndexOffset: 600 }).bindPopup(popupHTML, popOpts).addTo(RIVER_MAP_MARKERS);
    });
    return;
  }

  const zoom = RIVER_MAP.getZoom();
  const isMob = window.innerWidth <= 640;
  const useCompact = (dept==="Piura" && (zoom < 10 || (isMob && zoom < 11)));
  const colPin = {r:"#dc2626", o:"#ea580c", y:"#d97706", g:"#16a34a", n:"#64748b"};
  const zRank = {n:100, g:200, y:500, o:700, r:900};
  const badgeTxt = {r:"Alerta alta (rojo)", o:"Peligro (naranja)", y:"Vigilancia (amarillo)", g:"Normal", n:"Sin dato"};
  const offsets = {
    "E.H. Salitral": [-134, -44],
    "E.H. Bigote (Hacienda Barrios)": [-154, -22],
    "E.H. Ñacara": [14, -14],
    "E.H. Tambogrande": [-156, -24],
    "Presa Los Ejidos (PECHP)": [14, -52],
    "Pte. Eguiguren (puente rojo)": [-162, 6],
    "Pte. Sánchez Cerro (PECHP)": [14, 6],
    "Pte. Simón Rodríguez": [-18, -62],
    "Río Chira (Sullana)": [14, 12],
    "Entrada a Poechos": [-148, -48],
    "Salida de Poechos": [-158, 14],
    "E.H. Alamor": [-146, -34],
    "E.H. La Ardilla": [14, -10],
    "Ciruelo": [-134, -24],
    "E.H. Pte. Internacional": [-142, 12],
    "Paraje Grande": [-142, -16],
    "E.H. El Tigre (río Tumbes)": [-156, -26],
    "E.H. Cabo Inga (río Tumbes)": [-156, -22],
    "E.H. Puchaca (La Leche)": [-156, -28],
    "E.H. Cirato (Chancay)": [-156, 10]
  };

  const stations = DATA.rivers.filter(r=>activeGroups.includes(r.group) && stationGeoPos(r.name));
  if(activeGroups.includes("chira") && stationGeoPos("Salida de Poechos")) stations.push(poechosReleaseStation());
  stations.forEach(r=>{
    const pos = stationGeoPos(r.name);
    const info = riverMapReading(r);
    const isPoechosOut = r.name==="Salida de Poechos";
    const pinColor = isPoechosOut ? "#0284c7" : (colPin[info.k] || "#16a34a");
    const valStr = Number.isFinite(info.v) ? `${fmtFlow(info.v)} ${info.u}` : "Sin dato";
    const valShort = Number.isFinite(info.v) ? fmtES(info.v, info.v >= 100 ? 0 : 1) : "—";
    const locStr = locText(r.name);

    let extraSrc = "";
    if(r.phisis && Number.isFinite(r.phisis.value) && info.src !== "PHISIS"){
      extraSrc += `<div class="rmap-pop-meta">SENAMHI${r.phisis.station?" ("+r.phisis.station+")":""}: <b>${fmtFlow(r.phisis.value)} ${info.u}</b> · ${shortDateTime(r.phisis.time)}</div>`;
    }
    if(r.pechp && Number.isFinite(r.pechp.value) && info.src !== "PECHP" && !(parseEsDateTime(r.pechp.time) && (Date.now()-parseEsDateTime(r.pechp.time))/3600000 > 72)){
      extraSrc += `<div class="rmap-pop-meta">PECHP / COER: <b>${fmtFlow(r.pechp.value)} ${info.u}</b> · ${shortDateTime(r.pechp.time)}</div>`;
    }
    const safeName = r.name.replace(/'/g, "\\'");
    const popupHTML = `<div class="rmap-pop">
      <div class="rmap-pop-title">${displayRiverName(r.name)}</div>
      ${locStr ? `<div class="rmap-pop-loc">${locStr}</div>` : ""}
      <div><span class="tl-badge tl-${info.k}"><i class="lv-dot"></i>${isPoechosOut ? "Desfogue de la presa" : badgeTxt[info.k]}</span></div>
      <div class="rmap-pop-val" style="color:${pinColor}">${valStr} <span class="rmap-tr ${info.dir}">${info.sym} ${info.dirTxt}</span></div>
      <div class="rmap-pop-meta">${fmtTime12h(info.whenShort)} · <b>${info.src==="PHISIS" ? "SENAMHI" : info.src}</b></div>
      ${info.prevTxt ? `<div class="rmap-pop-meta">Dato anterior: ${info.prevTxt}</div>` : ""}
      ${extraSrc}
      <button type="button" class="rmap-pop-btn" onclick="${isPoechosOut ? "jumpFromMapToDam('poechosRelease2')" : `jumpFromMapToRiver('${safeName}')`}">Ver gráfico de esta estación ↓</button>
    </div>`;

    L.circleMarker(pos, {
      radius: info.k==="r" ? 7.5 : (info.k==="y"||info.k==="o" ? 6.5 : (r.group==="canal" ? 4.8 : 5.5)),
      color: "#ffffff", weight: 2,
      fillColor: pinColor, fillOpacity: 1
    }).bindPopup(popupHTML, popOpts).addTo(RIVER_MAP_MARKERS);

    const isAlert = (info.k==="r" || info.k==="o" || info.k==="y");
    const keyAnchors = new Set(["E.H. Tambogrande","Presa Los Ejidos (PECHP)","Pte. Eguiguren (puente rojo)","Pte. Simón Rodríguez","E.H. Pte. Internacional"]);
    if(useCompact && RIVER_MAP_FILTER==="all" && !isAlert && !keyAnchors.has(r.name)) return;

    let htmlBox = "", anchor = [0, 0];
    if(useCompact){
      const miniName = `<span class="rmap-name-mini">${shortStationLabel(r.name)}</span>`;
      htmlBox = `<div class="rmap-box compact lv-${info.k}"><div class="rmap-row">${miniName}<span class="rmap-val">${valShort}</span><span class="rmap-tr ${info.dir}">${info.sym}</span></div></div>`;
      const compactAnchors = isMob ? {
        "Pte. Simón Rodríguez": [36, 26],
        "E.H. Tambogrande": [68, 26],
        "E.H. Ñacara": [54, -14],
        "E.H. Bigote (Hacienda Barrios)": [102, 14],
        "Presa Los Ejidos (PECHP)": [-10, 30],
        "Pte. Eguiguren (puente rojo)": [-10, -18],
        "Pte. Sánchez Cerro (PECHP)": [-10, 6],
        "Río Chira (Sullana)": [78, 12],
        "Entrada a Poechos": [88, 18],
        "E.H. Alamor": [92, 34],
        "E.H. La Ardilla": [98, 4],
        "Ciruelo": [74, 20],
        "E.H. Pte. Internacional": [96, -14],
        "E.H. Salitral": [92, -10]
      } : {
        "Pte. Simón Rodríguez": [36, 26],
        "E.H. Tambogrande": [116, 24],
        "E.H. Ñacara": [82, -10],
        "E.H. Bigote (Hacienda Barrios)": [-10, 12],
        "Presa Los Ejidos (PECHP)": [-10, 30],
        "Pte. Eguiguren (puente rojo)": [104, -10],
        "Pte. Sánchez Cerro (PECHP)": [108, 16],
        "Río Chira (Sullana)": [88, 12],
        "Entrada a Poechos": [92, 18],
        "E.H. Alamor": [96, 34],
        "E.H. La Ardilla": [104, 4],
        "Ciruelo": [74, 20],
        "E.H. Pte. Internacional": [100, -14],
        "E.H. Salitral": [-10, -12]
      };
      anchor = compactAnchors[r.name] || [-10, 12];
    } else {
      const off = offsets[r.name] || [10, -24];
      anchor = [-off[0], -off[1]];
      htmlBox = `<div class="rmap-box lv-${info.k}">
        <div class="rmap-name">${shortStationLabel(r.name)}</div>
        <div class="rmap-row"><span class="rmap-val">${valStr}</span><span class="rmap-tr ${info.dir}">${info.sym}</span></div>
        <div class="rmap-time">${fmtTime12h(info.whenShort)} · ${info.src==="PHISIS" ? "SENAMHI" : info.src}</div>
      </div>`;
    }
    const icon = L.divIcon({ className:"rmap-pin-wrap", iconSize:[0,0], iconAnchor:anchor, html:htmlBox });
    L.marker(pos, { icon, zIndexOffset: (zRank[info.k]||200) + (r.group==="canal"?-50:0) }).bindPopup(popupHTML, popOpts).addTo(RIVER_MAP_MARKERS);
  });
}

/* ===== Mapa completo de estaciones SENAMHI + UDEP (en pestaña Info) ===== */
var STATION_MAP = null, STATION_MAP_MARKERS = [], STATION_MAP_LAYER = "inventory";
var STATION_MAP_STATIONS = [{"id":"senamhi-alamor","key":"alamor","name":"Alamor","dept":"Piura","district":"Lancones","province":"Ayabaca","alt":472,"lat":-4.498889,"lon":-80.128889,"codes":"200322;47E0D438;152153","types":"HID HLM;HID EHA;MET PLU","source":"SENAMHI","missing":false},{"id":"senamhi-altodepoclus","key":"altodepoclus","name":"Alto De Poclus","dept":"Piura","district":"Frías","province":"Ayabaca","alt":3080,"lat":-4.916908,"lon":-79.890519,"codes":"104114;104097","types":"MET EMA;MET CP","source":"SENAMHI","missing":false},{"id":"senamhi-ayabaca","key":"ayabaca","name":"Ayabaca","dept":"Piura","district":"Ayabaca","province":"Ayabaca","alt":2648,"lat":-4.637756,"lon":-79.710767,"codes":"000237","types":"MET CP","source":"SENAMHI","missing":false},{"id":"senamhi-bernal","key":"bernal","name":"Bernal","dept":"Piura","district":"Bernal","province":"Sechura","alt":11,"lat":-5.454494,"lon":-80.742622,"codes":"105144;152100","types":"MET EMA;MET CO","source":"SENAMHI","missing":false},{"id":"senamhi-bocatomachipillico","key":"bocatomachipillico","name":"Bocatoma Chipillico","dept":"Piura","district":"Las Lomas","province":"Piura","alt":340,"lat":-4.714203,"lon":-80.118247,"codes":"47E0E1A2","types":"HID EHA","source":"SENAMHI","missing":false},{"id":"senamhi-canchaque","key":"canchaque","name":"Canchaque","dept":"Piura","district":"San Miguel de El Faique","province":"Huancabamba","alt":1270,"lat":-5.400547,"lon":-79.605197,"codes":"472F86B2","types":"MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-chalaco","key":"chalaco","name":"Chalaco","dept":"Piura","district":"Chalaco","province":"Morropón","alt":2290,"lat":-5.038653,"lon":-79.791683,"codes":"152112;472FB328","types":"MET CP;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-chulucanas","key":"chulucanas","name":"Chulucanas","dept":"Piura","district":"Chulucanas","province":"Morropón","alt":89,"lat":-5.108433,"lon":-80.169564,"codes":"000255;472F6540","types":"MET CO;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-chusis","key":"chusis","name":"Chusis","dept":"Piura","district":"Sechura","province":"Sechura","alt":8,"lat":-5.527564,"lon":-80.81275,"codes":"000231;105120","types":"MET CO;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-corraldelmedio","key":"corraldelmedio","name":"Corral Del Medio","dept":"Piura","district":"Santa Catalina de Mossa","province":"Morropón","alt":212,"lat":-5.188711,"lon":-79.891478,"codes":"47E037CA","types":"HID EHA","source":"SENAMHI","missing":false},{"id":"senamhi-elalto","key":"elalto","name":"El Alto","dept":"Piura","district":"El Alto","province":"Talara","alt":295,"lat":-4.261981,"lon":-81.218153,"codes":"000209","types":"MET CO","source":"SENAMHI","missing":false},{"id":"senamhi-elchira","key":"elchira","name":"El Chira","dept":"Piura","district":"Marcavelica","province":"Sullana","alt":49,"lat":-4.865017,"lon":-80.666114,"codes":"104109","types":"MET EAMA","source":"SENAMHI","missing":true},{"id":"senamhi-elciruelo","key":"elciruelo","name":"El Ciruelo","dept":"Piura","district":"Suyo","province":"Ayabaca","alt":225,"lat":-4.298992,"lon":-80.1673,"codes":"47E9177A","types":"HID EHA","source":"SENAMHI","missing":false},{"id":"senamhi-haciendabarrios","key":"haciendabarrios","name":"Hacienda Barrios","dept":"Piura","district":"San Juan de Bigote","province":"Morropón","alt":303,"lat":-5.289497,"lon":-79.699086,"codes":"47E074C0","types":"HID EHA","source":"SENAMHI","missing":false},{"id":"senamhi-haciendabigote","key":"haciendabigote","name":"Hacienda Bigote","dept":"Piura","district":"San Juan de Bigote","province":"Morropón","alt":198,"lat":-5.3209,"lon":-79.7857,"codes":"152111;472F95C4","types":"MET PLU;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-haciendashumaya","key":"haciendashumaya","name":"Hacienda Shumaya","dept":"Piura","district":"Huancabamba","province":"Huancabamba","alt":1943,"lat":-5.176111,"lon":-79.506944,"codes":"152128","types":"MET PLU","source":"SENAMHI","missing":true},{"id":"senamhi-hualcuy","key":"hualcuy","name":"Hualcuy","dept":"Piura","district":"Ayabaca","province":"Ayabaca","alt":1988,"lat":-4.747006,"lon":-79.607292,"codes":"47E281B0","types":"MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-huancabamba","key":"huancabamba","name":"Huancabamba","dept":"Piura","district":"Huancabamba","province":"Huancabamba","alt":1959,"lat":-5.246806,"lon":-79.453992,"codes":"000239;472FE354","types":"MET CP;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-huarmaca","key":"huarmaca","name":"Huarmaca","dept":"Piura","district":"Huarmaca","province":"Huancabamba","alt":2232,"lat":-5.564789,"lon":-79.519753,"codes":"000248;472761E6","types":"MET CO;MET EAMA","source":"SENAMHI","missing":false},{"id":"senamhi-laardilla","key":"laardilla","name":"La Ardilla","dept":"Piura","district":"Lancones","province":"Sullana","alt":134,"lat":-4.490936,"lon":-80.388189,"codes":"47E09732","types":"HID EHA","source":"SENAMHI","missing":false},{"id":"senamhi-laesperanza","key":"laesperanza","name":"La Esperanza","dept":"Piura","district":"Colán","province":"Paita","alt":7,"lat":-4.921136,"lon":-81.059692,"codes":"000230","types":"MET CP","source":"SENAMHI","missing":false},{"id":"senamhi-lagartera","key":"lagartera","name":"Lagartera","dept":"Piura","district":"Las Lomas","province":"Piura","alt":461,"lat":-4.728472,"lon":-80.069478,"codes":"47E0F2D4","types":"HID EHA","source":"SENAMHI","missing":false},{"id":"senamhi-lancones","key":"lancones","name":"Lancones","dept":"Piura","district":"Lancones","province":"Sullana","alt":136,"lat":-4.642878,"lon":-80.547175,"codes":"152103;472FD6CE","types":"MET CO;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-malacasi","key":"malacasi","name":"Malacasi","dept":"Piura","district":"Salitral","province":"Morropón","alt":153,"lat":-5.339775,"lon":-79.857942,"codes":"472FA05E;002122","types":"MET EMA;MET CP","source":"SENAMHI","missing":false},{"id":"senamhi-mallares","key":"mallares","name":"Mallares","dept":"Piura","district":"Marcavelica","province":"Sullana","alt":44,"lat":-4.855742,"lon":-80.735556,"codes":"000208","types":"MET CP","source":"SENAMHI","missing":false},{"id":"senamhi-miraflores","key":"miraflores","name":"Miraflores","dept":"Piura","district":"Castilla","province":"Piura","alt":34,"lat":-5.175278,"lon":-80.616542,"codes":"105112;000207","types":"MET EMA;MET MAP","source":"SENAMHI","missing":false},{"id":"senamhi-morropon","key":"morropon","name":"Morropon","dept":"Piura","district":"Morropón","province":"Morropón","alt":128,"lat":-5.194644,"lon":-79.971075,"codes":"000235;472F7636","types":"MET CO;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-paimas","key":"paimas","name":"Paimas","dept":"Piura","district":"Paimas","province":"Ayabaca","alt":603,"lat":-4.634386,"lon":-79.945811,"codes":"472FC5B8","types":"MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-pananga","key":"pananga","name":"Pananga","dept":"Piura","district":"Marcavelica","province":"Sullana","alt":360,"lat":-4.515564,"lon":-80.739444,"codes":"152101","types":"MET PLU","source":"SENAMHI","missing":false},{"id":"senamhi-partidor","key":"partidor","name":"Partidor","dept":"Piura","district":"Las Lomas","province":"Piura","alt":218,"lat":-4.731967,"lon":-80.279778,"codes":"104113;000216","types":"MET EMA;MET CO","source":"SENAMHI","missing":false},{"id":"senamhi-piura","key":"piura","name":"Piura","dept":"Piura","district":"Castilla","province":"Piura","alt":35,"lat":-5.193233,"lon":-80.620983,"codes":"105134","types":"MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-porculla","key":"porculla","name":"Porculla","dept":"Piura","district":"Huarmaca","province":"Huancabamba","alt":2142,"lat":-5.839639,"lon":-79.505722,"codes":"152132","types":"MET PLU","source":"SENAMHI","missing":false},{"id":"senamhi-macara","key":"macara","name":"Puente Macara","dept":"Piura","district":"Suyo","province":"Ayabaca","alt":385,"lat":-4.393375,"lon":-79.964119,"codes":"47E0C74E","types":"HID EHA","source":"SENAMHI","missing":false},{"id":"senamhi-simonrodriguez","key":"simonrodriguez","name":"Puente Simon Rodriguez","dept":"Piura","district":"Amotape","province":"Paita","alt":25,"lat":-4.882289,"lon":-81.030733,"codes":"47E0B1DE","types":"HID EHA","source":"SENAMHI","missing":false},{"id":"senamhi-nacara","key":"nacara","name":"Puente Ñacara","dept":"Piura","district":"Chulucanas","province":"Morropón","alt":91,"lat":-5.112806,"lon":-80.172961,"codes":"47E0415A","types":"HID EHA","source":"SENAMHI","missing":false},{"id":"senamhi-salala","key":"salala","name":"Salala","dept":"Piura","district":"El Carmen de la Frontera","province":"Huancabamba","alt":2974,"lat":-5.111528,"lon":-79.463489,"codes":"000203","types":"MET CP","source":"SENAMHI","missing":false},{"id":"senamhi-salitral","key":"salitral","name":"Salitral","dept":"Piura","district":"Salitral","province":"Morropón","alt":156,"lat":-5.346017,"lon":-79.837611,"codes":"47E067B6","types":"HID EHA","source":"SENAMHI","missing":false},{"id":"senamhi-sanmiguel","key":"sanmiguel","name":"San Miguel","dept":"Piura","district":"Catacaos","province":"Piura","alt":24,"lat":-5.246186,"lon":-80.68425,"codes":"105143;000247","types":"MET EMA;MET MAP","source":"SENAMHI","missing":false},{"id":"senamhi-sanpedro","key":"sanpedro","name":"San Pedro","dept":"Piura","district":"Morropón","province":"Morropón","alt":240,"lat":-5.079539,"lon":-80.016197,"codes":"47E08444;200415;150001","types":"HID EHA;HID HLG;MET PLU","source":"SENAMHI","missing":false},{"id":"senamhi-santodomingo","key":"santodomingo","name":"Santo Domingo","dept":"Piura","district":"Santo Domingo","province":"Morropón","alt":1490,"lat":-5.03825,"lon":-79.870486,"codes":"002110;105145","types":"MET CO;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-sapillica","key":"sapillica","name":"Sapillica","dept":"Piura","district":"Sapillica","province":"Ayabaca","alt":1451,"lat":-4.778169,"lon":-79.981781,"codes":"152106;472FF022","types":"MET PLU;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-sondorillo","key":"sondorillo","name":"Sondorillo","dept":"Piura","district":"Sondorillo","province":"Huancabamba","alt":1917,"lat":-5.339794,"lon":-79.431369,"codes":"152126;220509","types":"MET CO;HID HLM","source":"SENAMHI","missing":false},{"id":"senamhi-tambogrande","key":"tambogrande","name":"Tambo Grande","dept":"Piura","district":"Tambo Grande","province":"Piura","alt":60,"lat":-4.938481,"lon":-80.347031,"codes":"47E0522C","types":"HID EHA","source":"SENAMHI","missing":false},{"id":"senamhi-tuluce","key":"tuluce","name":"Tuluce","dept":"Piura","district":"Sóndor","province":"Huancabamba","alt":2209,"lat":-5.163333,"lon":-79.425278,"codes":"152127","types":"MET PLU","source":"SENAMHI","missing":true},{"id":"senamhi-cayalti","key":"cayalti","name":"Cayalti","dept":"Lambayeque","district":"Cayaltí","province":"Chiclayo","alt":90,"lat":-6.880794,"lon":-79.547014,"codes":"000320","types":"MET CP","source":"SENAMHI","missing":false},{"id":"senamhi-cerrodearena","key":"cerrodearena","name":"Cerro De Arena","dept":"Lambayeque","district":"Olmos","province":"Lambayeque","alt":59,"lat":-6.086944,"lon":-79.836389,"codes":"105122","types":"MET CO","source":"SENAMHI","missing":true},{"id":"senamhi-chiclayo","key":"chiclayo","name":"Chiclayo","dept":"Lambayeque","district":"Chiclayo","province":"Chiclayo","alt":23,"lat":-6.786108,"lon":-79.853006,"codes":"106137","types":"MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-chumbemenique","key":"chumbemenique","name":"Chumbemenique","dept":"Lambayeque","district":"Chongoyape","province":"Chiclayo","alt":226,"lat":-6.710833,"lon":-79.315833,"codes":"106146","types":"MET EMA","source":"SENAMHI","missing":true},{"id":"senamhi-cuevablanca","key":"cuevablanca","name":"Cueva Blanca","dept":"Lambayeque","district":"Incahuasi","province":"Ferreñafe","alt":3300,"lat":-6.1313,"lon":-79.4045,"codes":"153102","types":"MET PLU","source":"SENAMHI","missing":false},{"id":"senamhi-elvirrey","key":"elvirrey","name":"El Virrey","dept":"Lambayeque","district":"Olmos","province":"Lambayeque","alt":211,"lat":-5.535783,"lon":-79.984147,"codes":"472F50DA;152107","types":"MET EMA;MET PLU","source":"SENAMHI","missing":false},{"id":"senamhi-incahuasi","key":"incahuasi","name":"Incahuasi","dept":"Lambayeque","district":"Incahuasi","province":"Ferreñafe","alt":3052,"lat":-6.233889,"lon":-79.318056,"codes":"000307","types":"MET CP","source":"SENAMHI","missing":false},{"id":"senamhi-jayanca","key":"jayanca","name":"Jayanca","dept":"Lambayeque","district":"Jayanca","province":"Lambayeque","alt":78,"lat":-6.331592,"lon":-79.768692,"codes":"000333","types":"MET CO","source":"SENAMHI","missing":false},{"id":"senamhi-laestancia","key":"laestancia","name":"La Estancia","dept":"Lambayeque","district":"Olmos","province":"Lambayeque","alt":123,"lat":-5.9475,"lon":-79.828889,"codes":"105138","types":"MET EAMA","source":"SENAMHI","missing":true},{"id":"senamhi-lambayeque","key":"lambayeque","name":"Lambayeque","dept":"Lambayeque","district":"Lambayeque","province":"Lambayeque","alt":18,"lat":-6.734375,"lon":-79.909833,"codes":"106148;000301","types":"MET EMA;MET CP","source":"SENAMHI","missing":false},{"id":"senamhi-motupe","key":"motupe","name":"Motupe","dept":"Lambayeque","district":"Motupe","province":"Lambayeque","alt":157,"lat":-6.147222,"lon":-79.693056,"codes":"106142","types":"MET EAMA","source":"SENAMHI","missing":true},{"id":"senamhi-oyotun","key":"oyotun","name":"Oyotun","dept":"Lambayeque","district":"Oyotún","province":"Chiclayo","alt":187,"lat":-6.863944,"lon":-79.320617,"codes":"000302","types":"MET CO","source":"SENAMHI","missing":false},{"id":"senamhi-pasabar","key":"pasabar","name":"Pasabar","dept":"Lambayeque","district":"Olmos","province":"Lambayeque","alt":124,"lat":-5.837222,"lon":-79.819081,"codes":"000262;4726F67E","types":"MET CP;MET EAMA","source":"SENAMHI","missing":false},{"id":"senamhi-pasajesur","key":"pasajesur","name":"Pasaje Sur","dept":"Lambayeque","district":"Olmos","province":"Lambayeque","alt":96,"lat":-5.848889,"lon":-79.883889,"codes":"105121","types":"MET CO","source":"SENAMHI","missing":true},{"id":"senamhi-puchaca","key":"puchaca","name":"Puchaca","dept":"Lambayeque","district":"Pítipo","province":"Ferreñafe","alt":345,"lat":-6.373167,"lon":-79.466972,"codes":"200801;003114","types":"HID HLG;MET CO","source":"SENAMHI","missing":false},{"id":"senamhi-laleche","key":"laleche","name":"Puente La Leche","dept":"Lambayeque","district":"Jayanca","province":"Lambayeque","alt":69,"lat":-6.410389,"lon":-79.795444,"codes":"214600","types":"HID HLM","source":"SENAMHI","missing":true},{"id":"senamhi-reque","key":"reque","name":"Reque","dept":"Lambayeque","district":"Reque","province":"Chiclayo","alt":13,"lat":-6.886131,"lon":-79.8355,"codes":"000332;106147","types":"MET CO;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-sipan","key":"sipan","name":"Sipan","dept":"Lambayeque","district":"Saña","province":"Chiclayo","alt":87,"lat":-6.801411,"lon":-79.600019,"codes":"000306","types":"MET CO","source":"SENAMHI","missing":false},{"id":"senamhi-tinajones","key":"tinajones","name":"Tinajones","dept":"Lambayeque","district":"Chongoyape","province":"Chiclayo","alt":182,"lat":-6.654931,"lon":-79.427897,"codes":"000335;47E2F720","types":"MET CP;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-tongorrape","key":"tongorrape","name":"Tongorrape","dept":"Lambayeque","district":"Motupe","province":"Lambayeque","alt":180,"lat":-6.066917,"lon":-79.682028,"codes":"47201542","types":"MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-vistaflorida","key":"vistaflorida","name":"Vista Florida","dept":"Lambayeque","district":"Picsi","province":"Chiclayo","alt":45,"lat":-6.724444,"lon":-79.781389,"codes":"106140","types":"MET EMA","source":"SENAMHI","missing":true},{"id":"senamhi-caboinga","key":"caboinga","name":"Cabo Inga","dept":"Tumbes","district":"San Jacinto","province":"Tumbes","alt":159,"lat":-3.978597,"lon":-80.399247,"codes":"200203;000139;472F00A6","types":"HID HLM;MET CO;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-campamentosede","key":"campamentosede","name":"Campamento Sede","dept":"Tumbes","district":"Tumbes","province":"Tumbes","alt":17,"lat":-3.55115,"lon":-80.429622,"codes":"472EF2D8","types":"MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-canaveral","key":"canaveral","name":"Cañaveral","dept":"Tumbes","district":"Casitas","province":"Contralmirante Villar","alt":133,"lat":-3.93905,"lon":-80.65055,"codes":"472F13D0;000136","types":"MET EMA;MET CO","source":"SENAMHI","missing":false},{"id":"senamhi-elsalto","key":"elsalto","name":"El Salto","dept":"Tumbes","district":"Zarumilla","province":"Zarumilla","alt":4,"lat":-3.451708,"lon":-80.2802,"codes":"000135","types":"MET CO","source":"SENAMHI","missing":false},{"id":"senamhi-eltigre","key":"eltigre","name":"El Tigre","dept":"Tumbes","district":"San Jacinto","province":"Tumbes","alt":37,"lat":-3.7687,"lon":-80.456889,"codes":"4724A3F6;200202","types":"HID EHMA;HID HLG","source":"SENAMHI","missing":false},{"id":"senamhi-huasimo","key":"huasimo","name":"Huasimo","dept":"Tumbes","district":"San Jacinto","province":"Tumbes","alt":607,"lat":-3.99815,"lon":-80.503914,"codes":"472F43AC","types":"MET EMA","source":"SENAMHI","missing":true},{"id":"senamhi-lacruz","key":"lacruz","name":"La Cruz","dept":"Tumbes","district":"La Cruz","province":"Tumbes","alt":6,"lat":-3.628292,"lon":-80.569267,"codes":"000179","types":"MET CP","source":"SENAMHI","missing":false},{"id":"senamhi-matapalo","key":"matapalo","name":"Matapalo","dept":"Tumbes","district":"Matapalo","province":"Zarumilla","alt":62,"lat":-3.682767,"lon":-80.198567,"codes":"150112;472F353C","types":"MET PLU;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-papayal","key":"papayal","name":"Papayal","dept":"Tumbes","district":"Papayal","province":"Zarumilla","alt":50,"lat":-3.567322,"lon":-80.233236,"codes":"000134","types":"MET CO","source":"SENAMHI","missing":false},{"id":"senamhi-tumbes","key":"tumbes","name":"Puente Tumbes","dept":"Tumbes","district":"Tumbes","province":"Tumbes","alt":10,"lat":-3.570878,"lon":-80.460872,"codes":"47E024BC","types":"HID EHA","source":"SENAMHI","missing":false},{"id":"senamhi-puertopizarro","key":"puertopizarro","name":"Puerto Pizarro","dept":"Tumbes","district":"Tumbes","province":"Tumbes","alt":6,"lat":-3.503956,"lon":-80.395383,"codes":"000132;103068","types":"MET CO;MET EMA","source":"SENAMHI","missing":false},{"id":"senamhi-ricaplaya","key":"ricaplaya","name":"Rica Playa","dept":"Tumbes","district":"Pampas de Hospital","province":"Tumbes","alt":113,"lat":-3.813333,"lon":-80.4575,"codes":"472F264A;000130","types":"MET EMA;MET CO","source":"SENAMHI","missing":false},{"id":"udep-chavez","key":"chavez","name":"Chávez","dept":"Piura","district":"Chulucanas","province":"Morropón","lat":-5.137359,"lon":-80.305831,"source":"UDEP","missing":false,"coordNote":"exacta"},{"id":"udep-paita","key":"paita","name":"Paita","dept":"Piura","district":"Paita","province":"Paita","lat":-5.01,"lon":-80.97,"source":"UDEP","missing":false,"coordNote":"aprox. ciudad"},{"id":"udep-morropon","key":"morropon","name":"Morropón","dept":"Piura","district":"Morropón","province":"Morropón","lat":-5.25,"lon":-80.0,"source":"UDEP","missing":false,"coordNote":"aprox. ciudad"},{"id":"udep-negritos","key":"negritos","name":"Negritos","dept":"Piura","district":"La Brea","province":"Talara","lat":-4.654428,"lon":-81.3056025,"source":"UDEP","missing":false,"coordNote":"coordenada de zona"},{"id":"udep-huancabamba","key":"huancabamba","name":"Huancabamba","dept":"Piura","district":"Huancabamba","province":"Huancabamba","lat":-5.4220777,"lon":-79.517415,"source":"UDEP","missing":false,"coordNote":"coordenada de zona"},{"id":"udep-bayovar","key":"bayovar","name":"Bayóvar","dept":"Piura","district":"Sechura","province":"Sechura","lat":-5.8211101,"lon":-81.0382015,"source":"UDEP","missing":false,"coordNote":"coordenada de zona"}];
var STATION_MAP_RIVER_PINS = [{"name":"E.H. Tambogrande","lat":-4.9503,"lon":-80.3003,"key":"tambogrande"},{"name":"E.H. Ñacara","lat":-5.108,"lon":-80.178,"key":"nacara"},{"name":"Presa Los Ejidos (PECHP)","lat":-5.1588,"lon":-80.6148,"key":"losejidos"},{"name":"Pte. Sánchez Cerro (PECHP)","lat":-5.193723,"lon":-80.623633,"key":"sanchezcerro"},{"name":"Pte. Eguiguren (puente rojo)","lat":-5.188082,"lon":-80.624238,"key":"eguiguren"},{"name":"E.H. Pte. Internacional","lat":-4.3927,"lon":-79.9643,"key":"internacional"},{"name":"Paraje Grande","lat":-4.6357,"lon":-79.9127,"key":"parajegrande"},{"name":"Ciruelo","lat":-4.3,"lon":-80.15,"key":"ciruelo"},{"name":"E.H. La Ardilla","lat":-4.5167,"lon":-80.4333,"key":"laardilla"},{"name":"Entrada a Poechos","lat":-4.6272,"lon":-80.4752,"key":"entradaapoechos"},{"name":"Río Chira (Sullana)","lat":-4.8967,"lon":-80.7044,"key":"chira"},{"name":"Pte. Simón Rodríguez","lat":-4.8801,"lon":-81.0223,"key":"simonrodriguez"},{"name":"Check 29+900","lat":-4.885,"lon":-80.578,"key":"check29900"},{"name":"C.H. Curumuy","lat":-5.0284,"lon":-80.6301,"key":"curumuy"},{"name":"Canal Derivación","lat":-4.725,"lon":-80.502,"key":"derivacion"},{"name":"Canal Norte","lat":-4.872,"lon":-80.775,"key":"norte"},{"name":"Miguel Checa","lat":-4.835,"lon":-80.82,"key":"miguelcheca"},{"name":"Huaypirá","lat":-4.745,"lon":-80.568,"key":"huaypira"},{"name":"Canal Principal","lat":-5.1588,"lon":-80.6148,"key":"principal"},{"name":"E.H. Cirato (Chancay)","lat":-6.638,"lon":-79.13,"key":"cirato"},{"name":"E.H. Puchaca (La Leche)","lat":-6.3736,"lon":-79.4694,"key":"puchaca"},{"name":"E.H. El Tigre (río Tumbes)","lat":-3.7685,"lon":-80.4569,"key":"eltigre"},{"name":"E.H. Cabo Inga (río Tumbes)","lat":-3.9787,"lon":-80.3994,"key":"caboinga"},{"name":"E.H. Alamor","lat":-4.4775,"lon":-80.3979,"key":"alamor"},{"name":"E.H. Salitral","lat":-5.346,"lon":-79.8376,"key":"salitral"},{"name":"E.H. Bigote (Hacienda Barrios)","lat":-5.289497,"lon":-79.699086,"key":"bigote"}];
var STATION_MAP_INFO = {
  elchira:"Automática con datos; aporta lluvia y temperatura en Marcavelica, Sullana.",
  haciendashumaya:"Convencional; último mes visible en su ficha: noviembre 2026, solo precipitación diaria.",
  tuluce:"Convencional; último mes visible en su ficha: noviembre 2026, solo precipitación diaria.",
  cerrodearena:"Convencional; último mes visible en su ficha: agosto 2026.",
  chumbemenique:"Su ficha no muestra datos en el periodo elegido.",
  laestancia:"Automática con lluvia y viento; temperatura y humedad sin dato en las filas revisadas.",
  motupe:"Automática; su lluvia horaria de diciembre se ve muy alta y debe revisarse antes de publicar el valor.",
  pasajesur:"Convencional; último mes visible en su ficha: agosto 2026.",
  laleche:"Hidrológica; su ficha no muestra nivel ni caudal.",
  vistaflorida:"Automática con temperatura, lluvia, humedad y viento.",
  huasimo:"Automática, pero con filas sin dato en lo revisado."
};

function stationMapNorm(s){
  return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
    .replace(/\(.*?\)/g," ").replace(/e\.h\.|c\.h\./g," ")
    .replace(/\b(pte|puente|presa|canal|rio)\b/g," ").replace(/[^a-z0-9]+/g,"");
}
function stationMapFmt(v){
  if(v===null||v===undefined||isNaN(v)) return "sin dato";
  return fmtES(v,1);
}
function stationMapRainColor(v){
  if(v===null||v===undefined||isNaN(v)) return "#9AA3B2";
  if(v===0) return "#B9C9E8"; if(v<=5) return "#6FA8DC"; if(v<=15) return "#0284C7";
  if(v<=30) return "#D97706"; if(v<=60) return "#EA580C"; return "#DC2626";
}
function stationMapTempColor(v){
  if(v===null||v===undefined||isNaN(v)) return "#9AA3B2";
  if(v<22) return "#6FA8DC"; if(v<27) return "#10B981"; if(v<31) return "#D97706";
  if(v<34) return "#EA580C"; return "#DC2626";
}
function stationMapIcon(text,color,cls){
  return L.divIcon({className:"smap-pin-wrap",html:'<div class="smap-pin '+(cls||"")+'" style="background:'+color+'">'+text+"</div>",iconSize:[30,30],iconAnchor:[15,15],popupAnchor:[0,-16]});
}
function stationMapPopup(s,extra){
  return '<div class="rmap-pop"><p class="rmap-pop-title">'+s.name+(s.missing?' <span style="color:#ea580c">· sin tarjeta propia</span>':"")+"</p>"
    +'<p class="rmap-pop-loc">'+s.district+", "+s.province+" · "+s.dept+(s.alt?" · "+fmtES(s.alt,0)+" m s. n. m.":"")+"</p>"
    +'<p class="rmap-pop-meta">Fuente: '+s.source+(s.codes?" · código "+s.codes:"")+(s.types?"<br>"+s.types:"")+(s.coordNote?"<br>Coordenada: "+s.coordNote:"")+"</p>"
    +(extra||"")+"</div>";
}

function renderStationMapLayer(){
  if(!STATION_MAP || !window.L) return;
  STATION_MAP_MARKERS.forEach(m=>STATION_MAP.removeLayer(m));
  STATION_MAP_MARKERS = [];
  const deptEl = document.getElementById("stationMapDept");
  const dept = deptEl ? deptEl.value : "";
  const status = document.getElementById("stationMapStatus");
  const add = (lat,lon,text,color,cls,popup)=>{
    const m = L.marker([lat,lon],{icon:stationMapIcon(text,color,cls)}).addTo(STATION_MAP).bindPopup(popup);
    STATION_MAP_MARKERS.push(m);
  };
  const stations = STATION_MAP_STATIONS.filter(s=>!dept || s.dept===dept);
  if(STATION_MAP_LAYER==="inventory"){
    stations.forEach(s=>add(s.lat,s.lon,s.source==="UDEP"?"U":"S",s.source==="UDEP"?"#7C3AED":"#0284C7",
      (s.source==="UDEP"?"smap-udep ":"")+(s.missing?"smap-miss":""),
      stationMapPopup(s,s.missing?'<p class="rmap-pop-meta">'+(STATION_MAP_INFO[s.key]||"")+"</p>":"")));
    if(status) status.innerHTML = "<b>"+stations.length+" estaciones</b> en el mapa. Aro terracota: sin tarjeta propia en MeteoPiura.";
  }
  if(STATION_MAP_LAYER==="rainDay"){
    const rows = (DATA.senamhi && DATA.senamhi.stations) || [];
    const by = {}; rows.forEach(r=>{ by[stationMapNorm(r.name)] = r; });
    let withData = 0;
    stations.filter(s=>s.source==="SENAMHI").forEach(s=>{
      const r = by[s.key]; if(r) withData++;
      add(s.lat,s.lon,r?stationMapFmt(r.mm):"—",stationMapRainColor(r?r.mm:null),s.missing?"smap-miss":"",
        stationMapPopup(s,r
          ? '<p class="rmap-pop-val">'+stationMapFmt(r.mm)+' mm acumulados</p><p class="rmap-pop-meta">Periodo: '+senamhiRainWindow()+'<br>Fuente: SENAMHI diario</p>'
          : '<p class="rmap-pop-meta">Sin dato en el último día publicado ('+senamhiRainWindow()+'). No significa que no llovió.</p>'));
    });
    if(status) status.innerHTML = "<b>"+senamhiRainPeriodLabel()+":</b> "+withData+" sitios SENAMHI con dato en esta vista. Gris = no publicado ese día, no cero.";
  }
  if(STATION_MAP_LAYER==="rainNow" || STATION_MAP_LAYER==="temp"){
    const pts = (DATA.senamhi_now && DATA.senamhi_now.points) || [];
    const by = {}; pts.forEach(p=>{ if(p.near) by[stationMapNorm(p.station)] = p; });
    stations.forEach(s=>{
      let v = null, extra = '<p class="rmap-pop-meta">Sin lectura “ahora” incorporada en MeteoPiura para esta estación.</p>';
      if(s.source==="SENAMHI" && by[s.key]){
        const p = by[s.key];
        if(STATION_MAP_LAYER==="rainNow"){ v = p.mm_h; extra = '<p class="rmap-pop-val">'+stationMapFmt(v)+' mm/h</p><p class="rmap-pop-meta">'+p.date+", "+p.time+' hora de Perú<br>Fuente: SENAMHI automática</p>'; }
        else { v = p.temp_c; extra = '<p class="rmap-pop-val">'+stationMapFmt(v)+' °C</p><p class="rmap-pop-meta">'+p.date+", "+p.time+' hora de Perú<br>Fuente: SENAMHI automática</p>'; }
      }
      if(s.source==="UDEP" && STATION_MAP_LAYER==="rainNow"){
        const r = DATA.rain && DATA.rain[s.key];
        if(r && r.h6!==null && r.h6!==undefined){ v = r.h6; extra = '<p class="rmap-pop-val">'+stationMapFmt(v)+' mm en las últimas 6 h</p><p class="rmap-pop-meta">Fuente: UDEP. No es mm/h, por eso no se compara directo con SENAMHI.</p>'; }
      }
      if(s.source==="UDEP" && STATION_MAP_LAYER==="temp"){
        const r = DATA.temp && DATA.temp[s.key];
        if(r){ v = r.t; extra = '<p class="rmap-pop-val">'+stationMapFmt(v)+' °C</p><p class="rmap-pop-meta">Humedad '+stationMapFmt(r.hum)+" % · hora UDEP "+r.time+"<br>Fuente: UDEP</p>"; }
      }
      const label = v===null||v===undefined ? "—" : (STATION_MAP_LAYER==="temp" ? Math.round(v)+"°" : stationMapFmt(v));
      const color = STATION_MAP_LAYER==="temp" ? stationMapTempColor(v) : stationMapRainColor(v);
      add(s.lat,s.lon,label,color,(s.source==="UDEP"?"smap-udep ":"")+(s.missing?"smap-miss":""),stationMapPopup(s,extra));
    });
    if(status) status.innerHTML = STATION_MAP_LAYER==="rainNow"
      ? "<b>Lluvia ahora:</b> SENAMHI en mm/h y UDEP en mm de las últimas 6 h, rotulado en cada pin."
      : "<b>Temperatura ahora:</b> estaciones automáticas cercanas ya incorporadas y UDEP. Gris = todavía no incorporada.";
  }
  if(STATION_MAP_LAYER==="rivers"){
    const by = {}; (DATA.rivers||[]).forEach(r=>{ by[stationMapNorm(r.name)] = r; });
    STATION_MAP_RIVER_PINS.forEach(p=>{
      const r = by[p.key];
      const primary = r ? riverFreshest(r).primary : null;
      const v = primary ? primary.v : null;
      const unit = (r && r.unit) || "m³/s";
      add(p.lat,p.lon,v===null||v===undefined?"—":stationMapFmt(v),v===null||v===undefined?"#9AA3B2":"#0D9488","smap-river",
        '<div class="rmap-pop"><p class="rmap-pop-title">'+p.name+"</p>"
        +(primary
          ? '<p class="rmap-pop-val">'+stationMapFmt(v)+" "+unit+'</p><p class="rmap-pop-meta">'+primary.when+'<br>Es la fuente más reciente, igual que en su tarjeta.</p>'
          : '<p class="rmap-pop-meta">Sin dato.</p>')
        +"</div>");
    });
    if(status) status.innerHTML = "<b>Ríos:</b> "+STATION_MAP_RIVER_PINS.length+" puntos. Cada pin sigue la fuente más reciente, igual que las tarjetas.";
  }
}

function initStationMap(){
  const el = document.getElementById("stationMap");
  if(!el) return;
  ensureLeaflet().then(()=>{
    if(!STATION_MAP){
      el.innerHTML = "";
      STATION_MAP = L.map(el,{scrollWheelZoom:false}).setView([-5.25,-80.15],7);
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",{attribution:"Esri · OSM",maxZoom:17}).addTo(STATION_MAP);
    }
    renderStationMapLayer();
    setTimeout(()=>{ if(STATION_MAP) STATION_MAP.invalidateSize(); },80);
  }).catch(()=>{
    el.innerHTML = '<div class="rmap-loading">No se pudo cargar el mapa de estaciones en este momento. Revisa tu conexión.</div>';
  });
}

function openStationMap(){
  showView("fuentes");
  setTimeout(()=>{
    const det = document.getElementById("stationMapDetails");
    if(det && !det.open){ det.open = true; initStationMap(); }
    const card = document.getElementById("stationMapCard");
    if(card) card.scrollIntoView({behavior:"smooth", block:"start"});
  }, 60);
}

function bindStationMapControls(){
  const det = document.getElementById("stationMapDetails");
  if(det) det.addEventListener("toggle",()=>{ if(det.open) initStationMap(); });
  document.querySelectorAll("#stationMapLayers [data-slayer]").forEach(btn=>{
    btn.addEventListener("click",()=>{
      document.querySelectorAll("#stationMapLayers [data-slayer]").forEach(b=>b.classList.remove("active"));
      btn.classList.add("active");
      STATION_MAP_LAYER = btn.dataset.slayer;
      renderStationMapLayer();
    });
  });
  const dept = document.getElementById("stationMapDept");
  if(dept) dept.addEventListener("change", renderStationMapLayer);
}
