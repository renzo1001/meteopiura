/* MeteoPiura 2.0 — Controlador de interfaz, Hero contextual, modo oscuro y vistas
   Sin frameworks ni paso de compilación. Conserva todas las reglas ciudadanas:
   orden cuenca alta → baja, fuente más fresca, topes del semáforo y resolución
   original completa en Radar UDEP y Satélite GOES-19. */

/* ===== Iconografía vectorial SVG (estilo Lucide 24×24, trazo limpio) ===== */
const ICONS = {
  cloudRain: `<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 19v2"/><path d="M12 17v2"/><path d="M16 19v2"/>`,
  waves: `<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>`,
  sun: `<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`,
  moon: `<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>`,
  thermometer: `<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>`,
  shieldAlert: `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="M12 8v4"/><path d="M12 16h.01"/>`,
  bookOpen: `<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>`,
  pin: `<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>`,
  radar: `<path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"/><path d="M4 6h.01"/><path d="M2.29 9.62A10 10 0 1 0 21.31 8.35"/><path d="M16.24 7.76A6 6 0 1 0 8.23 16.67"/><circle cx="12" cy="12" r="2"/><path d="m13.41 10.59 5.66-5.66"/>`,
  satellite: `<path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/><path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/>`,
  globe: `<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>`,
  expand: `<path d="m15 3 6 0 0 6"/><path d="m9 21-6 0 0-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>`,
  image: `<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>`,
  droplet: `<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>`,
  map: `<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>`,
  plane: `<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>`,
  check: `<polyline points="20 6 9 17 4 12"/>`,
  alert: `<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>`,
  info: `<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>`,
  barChart: `<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>`,
  cloud: `<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>`,
  cloudSun: `<path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>`,
  cloudLightning: `<path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973"/><path d="m13 12-3 5h4l-3 5"/>`,
  cloudDrizzle: `<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 19v1"/><path d="M8 14v1"/><path d="M16 19v1"/><path d="M16 14v1"/><path d="M12 21v1"/><path d="M12 16v1"/>`,
  cloudFog: `<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 17H7"/><path d="M17 21H9"/>`,
  calendar: `<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>`,
  building: `<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>`
};

function svgIcon(name, cls){
  const body = ICONS[name] || ICONS.info;
  return `<svg class="ico ${cls||""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

function metarIconName(emoji, label){
  const s = String(label||"").toLowerCase();
  if(emoji==="⛈️" || /tormenta/.test(s)) return "cloudLightning";
  if(emoji==="🌧️" || /lluvia|chubasco/.test(s)) return "cloudRain";
  if(emoji==="🌦️" || /garúa/.test(s)) return "cloudDrizzle";
  if(emoji==="🌫️" || /neblina|niebla/.test(s)) return "cloudFog";
  if(emoji==="☀️" || /soleado|despejado/.test(s)) return "sun";
  if(emoji==="🌤️" || /parc/.test(s)) return "cloudSun";
  return "cloud";
}

/* ===== Tema Claro / Oscuro automático + control manual ===== */
const THEME_KEY = "meteopiura_theme_v1";
function getSavedTheme(){
  try{ return localStorage.getItem(THEME_KEY); }catch(e){ return null; }
}
function getSystemTheme(){
  try{ return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; }
  catch(e){ return "light"; }
}
function applyTheme(mode, persist){
  const theme = (mode === "dark") ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  if(persist){
    try{ localStorage.setItem(THEME_KEY, theme); }catch(e){}
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute("content", theme === "dark" ? "#080f1e" : "#0b1d3f");
  const btn = document.getElementById("themeToggleBtn");
  if(btn){
    btn.innerHTML = svgIcon(theme === "dark" ? "sun" : "moon", "ico-theme");
    btn.setAttribute("aria-label", theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
    btn.title = theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
  }
}
function toggleTheme(){
  const cur = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  applyTheme(cur === "dark" ? "light" : "dark", true);
}
function initTheme(){
  applyTheme(getSavedTheme() || getSystemTheme(), false);
  if(window.matchMedia){
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = e => { if(!getSavedTheme()) applyTheme(e.matches ? "dark" : "light", false); };
    if(mq.addEventListener) mq.addEventListener("change", onChange);
  }
}

/* ===== Hero Contextual Vivo + Semáforo Ciudadano ===== */
function pickHeroLiveSnapshot(){
  const D = GLOBAL_DEPT || "Piura";
  const prov = RAIN_PROV || normProv(D);
  const pts = ((DATA.senamhi_now||{}).points||[]).filter(p=>p.dept===D && p.near);
  const senMatch = pts.find(p=>provOfZone(p)===prov && p.temp_c!==null && p.temp_c!==undefined)
    || pts.find(p=>p.temp_c!==null && p.temp_c!==undefined);

  // UDEP en vivo en Piura si coincide con la provincia o como respaldo si no hay SENAMHI cercano
  let udepMatch = null;
  if(D === "Piura"){
    const keys = STATION_ORDER.filter(k=>DATA.temp[k] && Number.isFinite(DATA.temp[k].t));
    const kProv = keys.find(k=>normProv(provOf(DATA.temp[k].loc))===prov);
    if(kProv) udepMatch = DATA.temp[kProv];
  }

  // Preferir SENAMHI de la provincia si existe, si no UDEP de la provincia, si no METAR del departamento.
  // La lectura lleva siempre su hora: el dato es horario y puede no ser "ahora".
  const condLluvia = (mm, ms, horaTxt) => {
    const t = ms ? (isoLima(ms)===todayIsoLima() ? "a las " + cuandoTxt(ms).split(", ")[1] : "el " + cuandoTxt(ms)) : (horaTxt ? "a las " + fmtTime12h(horaTxt) : "en la última lectura");
    if(mm===null || mm===undefined) return "Lectura " + t.replace(/^a las/,"de las");
    return (mm>0 ? (mm>=10 ? "Lluvia fuerte " : (mm>=2.5 ? "Lluvia moderada " : "Lluvia ligera ")) : "Sin lluvia ") + t;
  };
  const icono = mm => mm>0 ? (mm>=10 ? "cloudLightning" : "cloudRain") : "seco";
  const deSenamhi = p => {
    const ms = parseEsDateTime(`${p.date||""}, ${p.time||""}`);
    return {
      place: p.name, src: `SENAMHI${p.station && p.station!==p.name ? ` (${p.station})` : ""}`,
      temp: p.temp_c, mm_h: p.mm_h, hum: p.humidity_pct, dew: dewPoint(p.temp_c, p.humidity_pct),
      cond: condLluvia(p.mm_h, ms, p.time), icon: icono(p.mm_h)
    };
  };
  if(senMatch && provOfZone(senMatch) === prov) return deSenamhi(senMatch);
  if(udepMatch){
    return {
      place: udepMatch.name, src: "UDEP", temp: udepMatch.t, mm_h: udepMatch.rain, hum: udepMatch.hum, dew: udepMatch.dew,
      cond: condLluvia(udepMatch.rain, null, udepMatch.time), icon: icono(udepMatch.rain)
    };
  }
  if(senMatch) return deSenamhi(senMatch);
  const metarCode = D==="Tumbes" ? "SPME" : (D==="Lambayeque" ? "SPHI" : "SPUR");
  const met = (DATA.metar||[]).find(m=>m.code===metarCode);
  if(met && Number.isFinite(met.t)){
    const ml = humanMetarLabel(met.label);
    return {
      place: met.city,
      src: `Aeropuerto ${met.code}${met.obs ? " · " + fmtPeru(met.obs) : ""}`,
      temp: met.t,
      mm_h: null,
      hum: metarHumidity(met.t, met.dew),
      dew: met.dew,
      cond: ml.human,
      icon: metarIconName(met.emoji, ml.human)
    };
  }
  return null;
}

function heroWeatherEmoji(iconName){
  const map = {
    cloudLightning: "⛈️",
    cloudRain: "🌧️",
    cloudDrizzle: "🌦️",
    cloudSun: "🌤️",
    sun: "☀️",
    cloudFog: "🌫️",
    cloud: "☁️"
  };
  const h = Number(new Intl.DateTimeFormat("en-GB",{timeZone:"America/Lima",hour:"2-digit",hour12:false}).format(new Date()));
  const noche = h < 6 || h >= 18;
  if(iconName==="seco" || (noche && (iconName==="sun" || iconName==="cloudSun"))) return noche ? "🌙" : "🌤️";
  return map[iconName] || "🌤️";
}

function renderHero(){
  const snapEl = document.getElementById("heroLiveSnap");
  if(!snapEl) return;
  const s = pickHeroLiveSnapshot();
  if(!s){
    snapEl.innerHTML = `<div class="hero-live-left">
      <div class="hero-kicker">MeteoPiura · ${GLOBAL_DEPT}</div>
      <div class="hero-temp-row"><span class="hero-cond">Consulta ciudadana en vivo</span></div>
      <div class="hero-meta">Tumbes, Piura y Lambayeque: lluvia, ríos y alertas hoy</div>
    </div>`;
    return;
  }
  const parts = [];
  if(s.mm_h > 0) parts.push(`${fmtH(s.mm_h)} mm por hora`);
  if(s.hum !== null && s.hum !== undefined) parts.push(`Humedad ${fmtES(s.hum, 0)} %`);
  if(s.dew !== null && s.dew !== undefined && dewComfort(s.dew)) parts.push(`Ambiente${dewComfort(s.dew).replace(/[()]/g,"")}`);
  const nivel = semaforo(GLOBAL_DEPT||"Piura").k;
  const emo = (nivel==="r" || nivel==="o") && !(s.mm_h > 0) ? "⚠️" : heroWeatherEmoji(s.icon);
  renderHeroNext();
  snapEl.innerHTML = `<div class="hero-live-left">
    <div class="hero-kicker">Última lectura en ${s.place} · ${s.src}</div>
    <div class="hero-temp-row">
      <span class="hero-temp tnum">${fmtES(s.temp, 1)}°</span>
      <span class="hero-cond">${s.cond}</span>
    </div>
    ${parts.length ? `<div class="hero-meta tnum">${parts.join(" · ")}</div>` : ""}
  </div>
  <div class="hero-wx-badge" aria-hidden="true"><span class="hero-wx-emoji">${emo}</span></div>`;
}

/* Línea "Mañana" de la portada: mismo pronóstico que la pestaña Pronóstico */
function renderHeroNext(){
  const el = document.getElementById("heroNext"); if(!el) return;
  const z = zonaPortada();
  const man = isoLima(Date.now()+86400000);
  const f = ((DATA.forecasts||{})[z]||[]).find(x=>x.day===man);
  if(!f){ el.style.display = "none"; return; }
  const l = fcLectura(f);
  el.style.display = "";
  el.innerHTML = `<button type="button" class="hero-next-btn" onclick="showView('pronostico')"><span class="hero-next-emo" aria-hidden="true">${l.emoji}</span><span><b>Mañana en ${FORECAST_ZONES[z].name}:</b> ${l.txt.toLowerCase()}${l.mm ? `, ${l.mm}` : ""}${l.tmax!==null ? ` · máx. ${l.tmax}°` : ""}</span><span class="hero-next-go">Ver →</span></button>`;
}

/* Ir a un bloque de la pestaña Info (El Niño, qué hacer) */
function irAInfo(id){
  showView("fuentes");
  setTimeout(()=>{ const el = document.getElementById(id); if(el) el.scrollIntoView({behavior:"smooth", block:"start"}); }, 60);
}

function tlJumpToAlert(kind, name, loc){
  const flash = el => {
    if(!el) return;
    el.scrollIntoView({behavior:"smooth", block:"center"});
    el.classList.remove("jump-flash"); void el.offsetWidth; el.classList.add("jump-flash");
  };
  if(kind==="river"){
    showView("rios");
    setTimeout(()=>{
      const card = [...document.querySelectorAll("#view-rios .flow-card")].find(c=>c.dataset.river===name);
      abrirDetalleRio(card);
      flash(card);
    }, 80);
    return;
  }
  const prov = normProv(provOf(loc));
  showView("lluvia");
  if(prov){
    const sel = document.getElementById("rainProv");
    if(sel && [...sel.options].some(o=>o.value===prov)){ sel.value = prov; showRainProv(prov); }
  }
  setTimeout(()=>{
    const card = [...document.querySelectorAll("#rainGrid .station, #nowGrid .station")].find(c=>c.dataset.station===name) || document.getElementById("rainGrid");
    flash(card);
  }, 80);
}

function tlAlertItem(a){
  const esc = s => String(s||"").replace(/\\/g,"\\\\").replace(/'/g,"\\'");
  const click = `tlJumpToAlert('${a.kind}','${esc(a.name)}','${esc(a.loc)}')`;
  const dot = `<span class="lv-dot lv-${a.k}" aria-hidden="true"></span>`;
  if(a.kind==="river"){
    const lbl = a.k==="r" ? "Río en alerta alta" : (a.k==="o" ? "Río en peligro" : "Río en vigilancia");
    return `<li><button type="button" class="tl-jump" onclick="${click}">${dot}<span><b>${lbl}:</b> ${displayRiverName(a.name)} (${a.loc}) — ${fmtFlow(a.v)} ${a.u} · ${cuandoTxt(a.ms)}${esLecturaVieja(a.ms) ? ` (${haceTxt(a.ms)})` : ""}</span><span class="tl-go">Ver →</span></button></li>`;
  }
  const lbl = a.k==="o" ? "Lluvia intensa" : "Lluvia fuerte";
  return `<li><button type="button" class="tl-jump" onclick="${click}">${dot}<span><b>${lbl}:</b> ${a.name} (${a.loc}) — ${fmt(a.mm)} en 24 h · ${a.when} (${a.src})</span><span class="tl-go">Ver →</span></button></li>`;
}

function renderTrafficLight(){
  const el = document.getElementById("trafficLight"); if(!el) return;
  const hero = document.getElementById("mpHero");
  const D = GLOBAL_DEPT;
  const sem = semaforo(D);
  const rivers = sem.rios, rains = sem.lluvias, k = sem.k, worstRiver = sem.wr;

  if(hero){
    hero.classList.remove("lv-r","lv-o","lv-y","lv-g","lv-n");
    hero.classList.add("lv-"+k);
  }

  const c = sem.c;
  const alerts = [...rivers, ...rains].sort((a,b)=> (TL_RANK[b.k]-TL_RANK[a.k]) || ((a.kind==="river"?0:1)-(b.kind==="river"?0:1)) || ((b.mm||b.v||0)-(a.mm||a.v||0)) || a.name.localeCompare(b.name,"es"));
  let detailBody = "";
  if(k!=="n"){
    if(!alerts.length){
      detailBody = `<p class="small">Todas las estaciones monitoreadas en ${D} se encuentran en nivel normal.</p>`;
    } else {
      const shown = alerts.slice(0,5), rest = alerts.slice(5);
      detailBody = `<p class="small"><b>Ríos y lluvias en alerta (toca para ver):</b></p><ul class="tl-list">${shown.map(tlAlertItem).join("")}</ul>` +
        (rest.length ? `<details class="meta-details"><summary>Ver ${rest.length} ${rest.length>1?"estaciones":"estación"} más en alerta</summary><ul class="tl-list">${rest.map(tlAlertItem).join("")}</ul></details>` : "");
    }
  }

  const avisos = avisosVigentes(D);
  const senMetUrl = "https://observatorio.senamhi.gob.pe/gestion-riesgo-desastres/avisos-meteorologicos";
  const senHidUrl = "https://www.senamhi.gob.pe/servicios/?p=aviso-hidrologico";
  let officialStrip = "";
  let officialList = "";
  if(avisos.length){
    const top = avisos[0];
    const dot = `<span class="lv-dot lv-${top.level||"y"}" aria-hidden="true"></span>`;
    const extra = avisos.length > 1 ? ` (+${avisos.length-1})` : "";
    officialStrip = `<div class="hero-senamhi"><span class="hero-senamhi-txt">${dot}<span class="hero-senamhi-label"><b>Aviso ${top.level_label ? top.level_label.toLowerCase() : "oficial"} del SENAMHI:</b> ${avisoTitulo(top.title).replace(/^./,c=>c.toLowerCase())}, ${avisoFechas(top)}${extra}</span></span><a href="${top.url||senMetUrl}" target="_blank" rel="noopener">Ver →</a></div>`;
    officialList = `<p class="small"><b>Avisos meteorológicos oficiales vigentes (SENAMHI):</b></p><ul class="tl-list">${avisos.map(a=>`<li class="tl-off-item"><span class="lv-dot lv-${a.level||"y"}"></span><span><a href="${a.url||senMetUrl}" target="_blank" rel="noopener">Aviso N.º ${a.num}: ${avisoTitulo(a.title)}</a> (${a.level_label} · ${avisoFechas(a)})</span></li>`).join("")}</ul>`;
  } else {
    officialStrip = `<div class="hero-senamhi"><span class="hero-senamhi-txt"><span class="lv-dot lv-n" aria-hidden="true"></span><span class="hero-senamhi-label">Consulta los avisos oficiales de hoy en el SENAMHI</span></span><a href="${senMetUrl}" target="_blank" rel="noopener">Ver →</a></div>`;
  }

  const riverShortcut = worstRiver ? `<button type="button" class="hero-cta-link" onclick="showView('rios')">Ver ríos →</button>` : "";
  const summaryLabel = alerts.length
    ? (alerts.length>1 ? `Ver los ${alerts.length} puntos en alerta` : `Ver el punto en alerta`)
    : `Cómo se calcula esta alerta`;

  el.innerHTML = `<div class="hero-alert lv-${k}">
    <div class="hero-alert-top">
      <div class="hero-alert-title-wrap">
        <span class="lv-dot lv-${k} pulse" aria-hidden="true"></span>
        <span class="hero-alert-title">${c.title}</span>
      </div>
    </div>
    <p class="hero-alert-desc">${c.sentence} <b>${c.a1}</b></p>
    <div class="hero-alert-acts">${riverShortcut}<button type="button" class="hero-cta-link" onclick="irAInfo('que-hacer')">Qué hacer →</button></div>
    ${officialStrip}
    ${(k==="r"||k==="o") ? `<p class="hero-tel">Emergencias: <a href="tel:116">116 Bomberos</a> · <a href="tel:106">106 SAMU</a> · <a href="tel:105">105 Policía</a> · <a href="tel:115">115 Defensa Civil</a></p>` : ""}
    <details class="hero-alert-more"${document.querySelector("#trafficLight .hero-alert-more[open]") ? " open" : ""}>
      <summary><span>${summaryLabel}</span></summary>
      <div class="hero-alert-panel">
        <p class="small">${svgIcon("check","ico-inline")} ${c.a2}</p>
        ${detailBody}
        ${officialList}
        <p class="small">Las alertas oficiales son de <a href="${senMetUrl}" target="_blank" rel="noopener">SENAMHI (meteorológicos)</a>, <a href="${senHidUrl}" target="_blank" rel="noopener">SENAMHI (hidrológicos)</a>, INDECI y COER; esta web es solo para consulta.</p>
        <p class="small"><b>Cómo se calcula:</b> El nivel es el máximo entre los ríos con umbral oficial del departamento y la lluvia diaria. Solo un río que supere su umbral rojo puede llevar el semáforo a rojo; la lluvia es orientativa y está topada en naranja (&gt; 60 mm: peligro; 30–60 mm: vigilancia; &lt; 30 mm: normal) y nunca genera alarma de desborde. Umbrales oficiales del SENAMHI (sistema PHISIS): Tambogrande 760 / 1.100 / 1.600 m³/s y Ñácara 647 / 830 / 1.100 m³/s; los demás, los publicados allí mismo. Esos datos llegan con 6–7 h de retraso; el informe diario del GORE es del día anterior. Si la última lectura de un río tiene más de 24 h, lo decimos y no lo damos por normal. Poechos, San Lorenzo y Tinajones miden agua guardada (abastecimiento), no desborde.</p>
      </div>
    </details>
  </div>`;
  renderHero();
}

/* ===== Pestaña 1: LLUVIA ===== */
const SHARE_ICO_MINI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
function escJsStr(s){ return String(s||"").replace(/\\/g,"\\\\").replace(/'/g,"\\'").replace(/"/g,"&quot;"); }
function miniShareBtn(onclickExpr, label, aria){
  return `<button type="button" class="flow-share-btn" onclick="${onclickExpr}" aria-label="${aria || label || "Compartir"}">${SHARE_ICO_MINI}${label || "Compartir"}</button>`;
}

function updateRainMetaLine(){
  const src = document.getElementById("rainMetaSources");
  if(src) src.textContent = RAIN_DEPT==="Piura" ? "UDEP y SENAMHI" : "SENAMHI";
  const sp = document.querySelector("#rainMetaLine .rain-updated");
  if(sp) sp.textContent = shortUpdatedTime(sp.textContent);
}

function rainSubBoxes(h6, d7, d30, d7n, d30n){
  const faltan = (n, tot) => (n!==null && n!==undefined && n<tot) ? `<em>${tot-n===1 ? "falta 1 día" : `faltan ${tot-n} días`} de datos</em>` : "";
  const lbl7 = "última semana" + faltan(d7n, 7);
  const lbl30 = "último mes" + faltan(d30n, 30);
  return `<div class="rainrow">
    <div><b class="tnum">${fmtSub(h6)}</b><span>últimas 6 h</span></div>
    <div><b class="tnum">${fmtSub(d7)}</b><span>${lbl7}</span></div>
    <div><b class="tnum">${fmtSub(d30)}</b><span>${lbl30}</span></div>
  </div>`;
}

function top5Html(station){
  const reg = INTENSITY;
  const lecturas = (reg && reg.stations && station) ? reg.stations[station] : null;
  if(!lecturas || !lecturas.length) return "";
  const desde = diaCorto(reg.since);
  const top = lecturas.filter(r=>r && r[1]>0)
    .sort((a,b)=>(b[1]-a[1]) || (a[0]<b[0]?1:-1)).slice(0,5);
  if(!top.length) return `<p class="small top5-empty">Sin picos de lluvia registrados desde el ${desde}.</p>`;
  const pico = top[0];
  const filas = top.map(r=>`<tr><td>${diaCorto(r[0])}</td><td class="tnum">${String(r[0]).slice(11,16)}</td><td class="tnum" style="text-align:right"><b>${fmtH(r[1])} mm/h</b></td></tr>`).join("");
  return `<details class="top5-details"><summary><span>${svgIcon("barChart","ico-inline")} Lluvia más fuerte desde el ${desde}: <b class="tnum">${fmtH(pico[1])} mm/h</b> (${diaCorto(pico[0])})</span></summary><table><tbody>${filas}</tbody></table></details>`;
}

function renderRain(){
  renderNow();
  renderDaily();
  renderHero();
  updateShareLluvia();
}

function renderNow(){
  const pts = (DATA.senamhi_now && DATA.senamhi_now.points ? DATA.senamhi_now.points : [])
    .filter(p=>p.dept===RAIN_DEPT && provOfZone(p)===RAIN_PROV)
    .sort((a,b)=>a.name.localeCompare(b.name,"es",{sensitivity:"base"}));
  const grid = document.getElementById("nowGrid");
  const ns = document.getElementById("rainNowSource");
  if(!grid) return;
  if(!pts.length){
    const provSel = document.getElementById("rainProv");
    const provName = (provSel && provSel.selectedOptions[0]) ? provSel.selectedOptions[0].textContent : RAIN_PROV;
    grid.innerHTML = `<p class="empty-msg"><b>Sin dato en vivo en ${provName} (${RAIN_DEPT}).</b> Ningún punto de esta provincia tiene estación automática cercana que reporte ahora.</p>`;
    if(ns) ns.style.display = "none";
    return;
  }
  const pinIco = svgIcon("pin", "ico-inline");
  let usedUdep = false, usedSen = false;
  grid.innerHTML = pts.map(p=>{
    const loc = (FORECAST_ZONES[p.zone]||{}).loc || p.dept;
    const distTxt = (p.distance_km!==null && p.distance_km!==undefined && p.distance_km<0.5) ? "en la estación" : `a ${fmtH(p.distance_km)} km`;
    const udep = (!p.near && RAIN_DEPT==="Piura") ? DATA.temp[p.zone] : null;
    if(!p.near && udep && udep.rain!==null && udep.rain!==undefined){
      usedUdep = true;
      const raining = udep.rain > 0;
      const temp = (udep.t!==null && udep.t!==undefined) ? `${fmtH(udep.t)} °C · ` : "";
      const stLbl = udep.name===p.name ? "Estación UDEP" : `Estación UDEP ${udep.name}`;
      const top5 = top5Html(udep.name.startsWith("UDEP ") ? udep.name : `UDEP ${udep.name}`);
      const sub = rainSubBoxes((DATA.rain[p.zone]||{}).h6,(DATA.rain[p.zone]||{}).d7,(DATA.rain[p.zone]||{}).d30);
      const sBtn = `<div class="st-card-foot">${miniShareBtn(`openShareRainCard('now','${escJsStr(p.zone || p.name)}')`, "Compartir", `Compartir lluvia en vivo de ${p.name}`)}</div>`;
      if(!raining){
        return `<div class="card station" data-station="${p.name}">
          <div class="st-head"><h3>${p.name}</h3><span class="st-pill dry">Sin lluvia</span></div>
          <p class="loc">${pinIco} ${loc}</p>
          <p class="st-live-dry tnum"><b>No llovía</b>${udep.time ? ` a las ${fmtTime12h(udep.time)}` : " en la última lectura"}</p>
          <p class="small">${temp}${stLbl}</p>${sub}${top5}${sBtn}</div>`;
      }
      return `<div class="card station wet" data-station="${p.name}">
        <div class="st-head"><h3>${p.name}</h3><span class="st-pill wet">Con lluvia</span></div>
        <p class="loc">${pinIco} ${loc}</p>
        <p><span class="big tnum">${fmtH(udep.rain)} <small>mm/h</small></span><br><span class="small">fuerza de la lluvia${udep.time ? ` a las ${fmtTime12h(udep.time)}` : ""}</span></p>
        <p class="small">${temp}${stLbl}</p>${sub}${top5}${sBtn}</div>`;
    }
    usedSen = true;
    if(!p.near){
      return `<div class="card station" data-station="${p.name}">
        <div class="st-head"><h3>${p.name}</h3><span class="st-pill muted">Sin cercana</span></div>
        <p class="loc">${pinIco} ${loc}</p>
        <p class="small">La estación automática más próxima es ${p.station}, a ${fmtH(p.distance_km)} km. El dato en vivo solo se muestra a menos de 10 km.</p></div>`;
    }
    const acc = dailyAccum(p.station);
    const sub = rainSubBoxes(h6FromIntensity(p.station), acc.d7, acc.d30, acc.d7n, acc.d30n);
    if(p.mm_h === null || p.mm_h === undefined){
      return `<div class="card station" data-station="${p.name}">
        <div class="st-head"><h3>${p.name}</h3><span class="st-pill muted">Sin dato</span></div>
        <p class="loc">${pinIco} ${loc}</p>
        <p class="small">Estación ${p.station}, ${distTxt} · lectura de las ${fmtTime12h(p.time)}, ${p.date}.</p>${sub}${top5Html(p.station)}</div>`;
    }
    const raining = p.mm_h > 0;
    const temp = (p.temp_c!==null && p.temp_c!==undefined) ? `${fmtH(p.temp_c)} °C · ` : "";
    const sBtn = `<div class="st-card-foot">${miniShareBtn(`openShareRainCard('now','${escJsStr(p.zone || p.name)}')`, "Compartir", `Compartir lluvia en vivo de ${p.name}`)}</div>`;
    if(!raining){
      return `<div class="card station" data-station="${p.name}">
        <div class="st-head"><h3>${p.name}</h3><span class="st-pill dry">Sin lluvia</span></div>
        <p class="loc">${pinIco} ${loc}</p>
        <p class="st-live-dry tnum"><b>No llovía</b> a las ${fmtTime12h(p.time)}</p>
        <p class="small">${temp}Estación ${p.station}${distTxt==="en la estación" ? "" : `, ${distTxt}`} · ${p.date}</p>${sub}${top5Html(p.station)}${sBtn}</div>`;
    }
    return `<div class="card station wet" data-station="${p.name}">
      <div class="st-head"><h3>${p.name}</h3><span class="st-pill wet">Con lluvia</span></div>
      <p class="loc">${pinIco} ${loc}</p>
      <p><span class="big tnum">${fmtH(p.mm_h)} <small>mm/h</small></span><br><span class="small">fuerza de la lluvia a las ${fmtTime12h(p.time)}</span></p>
      <p class="small">${temp}Estación ${p.station}${distTxt==="en la estación" ? "" : `, ${distTxt}`} · ${p.date}</p>${sub}${top5Html(p.station)}${sBtn}</div>`;
  }).join("");
  if(ns){
    ns.style.display = "";
    ns.textContent = usedUdep && usedSen
      ? "Fuentes: SENAMHI (Observatorio, clima actual < 10 km) y UDEP / ECRMM (api/latest donde el SENAMHI no tiene estación cercana)."
      : usedUdep
        ? "Fuente: UDEP / ECRMM, api/latest — intensidad de lluvia en vivo (mm/h) en la estación."
        : "Fuente SENAMHI — API Observatorio, clima actual: lluvia por hora (mm/h) de la estación automática más cercana (< 10 km).";
  }
}

function renderDaily(){
  const provOk = s => !RAIN_PROV || normProv(provOf(s.loc)) === RAIN_PROV;
  const byName = (a,b) => a.name.localeCompare(b.name, "es", {sensitivity:"base"});
  const pinIco = svgIcon("pin", "ico-inline");
  const cards = [];

  // Máximos UDEP para barras proporcionales dentro de las subtarjetas
  const udepMax = {h24:0, d7:0, d30:0};
  if(RAIN_DEPT==="Piura"){
    STATION_ORDER.filter(k=>DATA.rain[k] && !DATA.rain[k].nodata).forEach(k=>{
      const s = DATA.rain[k];
      ["h24","d7","d30"].forEach(f=>{ udepMax[f] = Math.max(udepMax[f], s[f]||0); });
    });
    STATION_ORDER.filter(k=>DATA.rain[k]).map(k=>({key:k, s:DATA.rain[k]})).filter(({s})=>provOk(s)).forEach(({key,s})=>{
      const ind = rainScale(s.h24);
      const meter = (f) => (s[f] > 0 && udepMax[f] > 0) ? `<i class="meter" style="width:${(s[f]/udepMax[f]*100).toFixed(1)}%"></i>` : "";
      cards.push({name:s.name, html:`<div class="card station${!s.nodata && s.h6>0 ? " wet" : ""}" data-key="${key}" data-station="${s.name}">
        <div class="st-head"><h3>${s.name}</h3><span class="st-pill tone-${ind[2]}">${s.nodata ? "Sin pluviómetro" : ind[1]}</span></div>
        <p class="loc">${pinIco} ${s.loc}</p>
        ${s.nodata
          ? `<p class="small">Esta estación no mide lluvia: se muestra «sin dato», no un cero.</p>${rainSubBoxes(null,null,null)}`
          : `<p><span class="big tnum">${fmt(s.h6)}</span><br><span class="small">últimas 6 h · UDEP</span></p>
             <div class="rainrow">
               <div><b class="tnum">${fmtSub(s.h24)}</b><span>últimas 24 h</span>${meter("h24")}</div>
               <div><b class="tnum">${fmtSub(s.d7)}</b><span>última semana</span>${meter("d7")}</div>
               <div><b class="tnum">${fmtSub(s.d30)}</b><span>último mes</span>${meter("d30")}</div>
             </div>
             <div class="st-card-foot">${miniShareBtn(`openShareRainCard('udep','${escJsStr(key)}')`, "Compartir", `Compartir lluvia acumulada de ${s.name}`)}</div>`}
      </div>`});
    });
  }

  const senDate = DATA.senamhi ? DATA.senamhi.date : "";
  const senPeriod = DATA.senamhi ? DATA.senamhi.period : "";
  const senStations = (DATA.senamhi && DATA.senamhi.stations ? DATA.senamhi.stations : []).filter(s=>s.dept===RAIN_DEPT).filter(provOk);
  if(RAIN_DEPT==="Piura"){
    const suma = piuraSumaHoraria();
    const piuraPin = suma && suma.mm!==null
      ? {name:"Piura", loc:"Castilla, Piura", mm:suma.mm, d7:suma.d7, d30:suma.d30, d7n:suma.d7n, d30n:suma.d30n,
         small:senamhiRainPeriodLabel(),
         nota:"Suma de 24 lecturas horarias SENAMHI (esta estación automática no publica total diario oficial)."}
      : {name:"Piura", loc:"Castilla, Piura", mm:null, d7:null, d30:null,
         nota: suma ? "Faltan lecturas horarias en esta ventana; revisa su intensidad en «Lluvia ahora»."
                    : "Esta estación automática no publica total diario de 24 h (7:00 a. m. a 7:00 a. m. del día siguiente); revisa «Lluvia ahora»."};
    [piuraPin, {name:"Miraflores", loc:"Castilla, Piura", nota:"No reportó en la publicación diaria del SENAMHI de esta fecha."}]
      .filter(pin=>provOk(pin) && !senStations.some(s=>s.name===pin.name))
      .forEach(pin=>senStations.push(Object.assign({dept:"Piura"}, pin)));
  }

  senStations.forEach(s=>{
    const h6v = (s.h6!==undefined && s.h6!==null) ? s.h6 : h6FromIntensity(s.name);
    const ind = rainScale(s.mm);
    const falta = s.nota || "";
    const canShareSen = (s.mm !== null && s.mm !== undefined);
    const shareSen = canShareSen ? `<div class="st-card-foot">${miniShareBtn(`openShareRainCard('senamhi','${escJsStr(s.name)}')`, "Compartir", `Compartir lluvia acumulada de ${s.name}`)}</div>` : "";
    cards.push({
      name: s.name,
      pin: (RAIN_DEPT==="Piura" && s.name==="Piura") ? 0 : ((RAIN_DEPT==="Piura" && s.name==="Miraflores") ? 1 : 99),
      html: `<div class="card station${s.mm>0?" wet":""}" data-station="${s.name}">
        <div class="st-head"><h3>${s.name}</h3><span class="st-pill tone-${ind[2]}">${ind[1]}</span></div>
        <p class="loc">${pinIco} ${s.loc || locText(s.name) || s.dept}</p>
        <p><span class="big tnum">${fmtSen(s.mm)}</span><br><span class="small">${s.small || `${senamhiRainPeriodLabel()}`}</span></p>
        ${rainSubBoxes(h6v, s.d7, s.d30, s.d7n, s.d30n)}
        ${falta ? `<p class="small">${falta}</p>` : ""}
        ${shareSen}
      </div>`
    });
  });

  cards.sort((a,b)=>((a.pin===undefined?99:a.pin)-(b.pin===undefined?99:b.pin)) || byName(a,b));
  const grid = document.getElementById("rainGrid");
  if(!grid) return;
  if(!cards.length){
    const anyInDept = (RAIN_DEPT==="Piura" && STATION_ORDER.some(k=>DATA.rain[k])) || (DATA.senamhi && DATA.senamhi.stations ? DATA.senamhi.stations : []).some(s=>s.dept===RAIN_DEPT);
    if(RAIN_PROV && anyInDept){
      const provSel = document.getElementById("rainProv");
      const provName = (provSel && provSel.selectedOptions[0]) ? provSel.selectedOptions[0].textContent : RAIN_PROV;
      grid.innerHTML = `<p class="empty-msg"><b>Sin reportar en ${provName} (${RAIN_DEPT}).</b> Ninguna estación de esa provincia reportó lluvia${DATA.senamhi && DATA.senamhi.date ? " el " + DATA.senamhi.date : ""}.</p>`;
    } else {
      grid.innerHTML = `<p class="empty-msg"><b>Sin reportar en ${RAIN_DEPT}.</b> Ninguna estación de ${RAIN_DEPT} reportó lluvia en esta publicación.</p>`;
    }
  } else {
    grid.innerHTML = cards.map(c=>c.html).join("");
  }

  const src = document.getElementById("rainSourceSenamhi");
  if(src && DATA.senamhi) src.textContent = (RAIN_DEPT==="Piura" ? "Fuentes: UDEP / ECRMM (api/latest e histórico — Paita no tiene pluviómetro) y " : "Fuente SENAMHI: ") + DATA.senamhi.source + ". " + senamhiRainPeriodLabel() + ". Datos preliminares, sujetos a validación.";
  const dl2 = document.getElementById("rainDataSenamhi");
  if(dl2 && DATA.senamhi) dl2.textContent = "Datos SENAMHI: " + senamhiRainPeriodLabel().toLowerCase() + ". El aeropuerto muestra su última observación METAR.";
  updateRainMetaLine();
}

function renderMetar(){
  const METAR_DEPT = {SPUR:"Piura", SPYL:"Piura", SPME:"Tumbes", SPHI:"Lambayeque"};
  const grid = document.getElementById("metarGrid");
  if(!grid) return;
  grid.innerHTML = (DATA.metar||[]).filter(m=>m.code!=="SPRU" && METAR_DEPT[m.code]===RAIN_DEPT).map(m=>{
    const ml = humanMetarLabel(m.label);
    return `<div class="card station metar-card">
      <div class="metar-top">
        <div class="metar-ico" aria-hidden="true"><span class="metar-emoji">${m.emoji || "🌤️"}</span></div>
        <div class="metar-body">
          <h3>${m.city}</h3>
          ${locLine(m.code)}
          <p class="metar-main"><b>${ml.human}</b></p>
          <p class="small tnum">${fmtES(m.t, 1)} °C${dewComfort(m.dew) ? ` · Ambiente${dewComfort(m.dew).replace(/[()]/g,"")}` : ""} · ${metarWindText(m.wind)}${m.obs ? `<br>Lectura: ${fmtTime12h(fmtPeru(m.obs))}` : ""}</p>
        </div>
      </div>
      <details class="meta-details"><summary>Datos técnicos</summary><p class="small">Punto de rocío: ${fmtES(m.dew, 1)} °C · Aeropuerto OACI: ${m.code}${ml.code ? ` · Tiempo METAR: ${ml.code}` : ""} · Presión: ${m.q||"sin dato"}</p></details>
      <div class="st-card-foot">${miniShareBtn(`openShareTempCard('metar','${escJsStr(m.code)}')`, "Compartir", `Compartir tiempo en aeropuerto ${m.city}`)}</div>
    </div>`;
  }).join("");
}

/* ===== Pestaña 2: RÍOS Y PRESAS ===== */
function flowCard(r){
  const u = r.unit || "m³/s";
  const refChips = (r.refLines||[]).map(l=>`<span class="chip ref-chip">${l.l}</span>`).join(" ");
  const legend = (r.lines.length || refChips) ? `<p class="flow-legend">${r.lines.map(l=>`<span class="chip ${l.k}">${l.l}</span>`).join(" ")}${r.lines.length && refChips ? " " : ""}${refChips}</p>` : "";
  const yellow = r.lines.find(l=>l.k==="y");
  const { primary, all } = riverFreshest(r);
  const gd = goreReportDate();

  const renderSourceBlock = (item, isMain) => {
    if(item.src === "PHISIS"){
      const sub = `${fmtTime12h(item.time.replace(/,?\s*PHISIS.*$/i,""))} · SENAMHI${item.station ? ` (${item.station})` : ""}`;
      return isMain
        ? `<p class="flow-ref">Fuente: <b class="tnum">${fmtFlow(item.v)} ${u}</b> · ${sub}</p>`
        : `<p class="flow-ref">Otra referencia (SENAMHI): <b class="tnum">${fmtFlow(item.v)} ${u}</b> · ${fmtTime12h(item.time)}</p>`;
    }
    if(item.src === "PECHP"){
      const pechpAgeH = item.ms ? (Date.now()-item.ms)/3600000 : 0;
      const pechpStale = pechpAgeH > 72;
      const staleNote = pechpStale ? `<p class="small tl-stale">${svgIcon("alert","ico-inline")} Parte de hace ${Math.floor(pechpAgeH/24)} días; el PECHP no ha publicado uno más reciente.</p>` : "";
      const tr = item.trend==="up" ? "↑ subiendo" : item.trend==="down" ? "↓ bajando" : "→ igual";
      const dot = item.coerLevel ? `<span class="lv-dot lv-${item.coerLevel}" aria-hidden="true"></span> ${TL_LEVELS[item.coerLevel] ? TL_LEVELS[item.coerLevel][1].toLowerCase() : ""} (COER)` : "";
      const meta = `${tr}${dot ? ` · ${dot}` : ""}`;
      const sub = `${fmtTime12h(item.time)} · PECHP / COER Piura`;
      return isMain
        ? `<p class="flow-ref">Fuente: <b class="tnum">${fmtFlow(item.v)} ${u}</b> · ${meta} · ${sub}</p>${staleNote}${item.note ? `<p class="small">${item.note}</p>` : ""}`
        : `<p class="flow-ref">Otra referencia (PECHP): <b class="tnum">${fmtFlow(item.v)} ${u}</b> · ${meta} · ${item.time}</p>`;
    }
    const d = (item.prev!==null && item.prev!==undefined) ? item.v - item.prev : null;
    const tr = d===null ? "" : (d===0 ? " · → igual que ayer" : ` · ${d>0?"↑":"↓"} ${fmtFlow(Math.abs(d))} ${u} vs ayer`);
    const dateLine = gd ? `informe del ${gd}` : "informe diario GORE";
    return isMain
      ? `<p class="flow-ref">Fuente: <b class="tnum">${fmtFlow(item.v)} ${u}</b> · informe diario del GORE Piura · ${dateLine}${tr}</p>`
      : `<p class="flow-ref">Otra referencia (GORE diario): <b class="tnum">${fmtFlow(item.v)} ${u}</b>${tr}${gd ? ` · ${gd}` : ""}</p>`;
  };

  const visibleSrc = all.filter((item, idx) =>
    !(item.src === "PECHP" && idx > 0 && item.ms && (Date.now()-item.ms)/3600000 > 72) &&
    !((r.name.includes("Eguiguren") || r.name.includes("Sullana")) && item.src === "GORE" && idx > 0)
  ).slice(0, 2);

  const blocksHTML = visibleSrc.length
    ? visibleSrc.map((item, idx) => renderSourceBlock(item, idx === 0)).join("")
    : "";

  const lv = riverLevel(r);
  const frase = fraseRio(r, primary, lv);
  let dynamic = "";
  if(r.refLines && r.refLines.length){
    const hoyPeru = new Date(Date.now() - 5*3600000).toISOString().slice(0,10);
    dynamic += refDynamicText(r, gd, hoyPeru, primary);
  }

  // Barra gauge integrada frente a los umbrales
  let gaugeHTML = "";
  const yor = (r.lines||[]).filter(l=>"yor".includes(l.k));
  const curV = primary ? primary.v : (r.phisis ? r.phisis.value : r.value);
  if(yor.length && Number.isFinite(curV)){
    const COL = {g:"#22c55e", y:"#eab308", o:"#f97316", r:"#ef4444"};
    const top = Math.max(yor[yor.length-1].v * 1.2, curV * 1.05);
    const cuts = [0, ...yor.map(l=>l.v), top];
    const bars = ["g", ...yor.map(l=>l.k)].map((x,j)=>`<b style="width:${((cuts[j+1]-cuts[j])/top*100).toFixed(2)}%;background:${COL[x]}"></b>`).join("");
    gaugeHTML = `<div class="gauge" role="img" aria-label="Posición del valor actual frente a los umbrales">${bars}<i style="left:${Math.min(99, Math.max(1, curV/top*100)).toFixed(2)}%"></i></div>`;
  }

  const vieja = !!(primary && esLecturaVieja(primary.ms));
  const badge = lv ? `<span class="tl-badge tl-${vieja && lv==="g" ? "n" : lv}"><i class="lv-dot lv-${vieja && lv==="g" ? "n" : lv}"></i>${vieja && lv==="g" ? "Sin dato de hoy" : TL_LEVELS[lv][1]}</span>` : "";
  const streak = frozenPhisisStreak(r);
  const frozen = streak >= 6
    ? `<p class="small tl-stale">${svgIcon("alert","ico-inline")} El sensor repite el mismo valor desde hace ${streak} h: puede estar fallando${r.pechp ? "; compáralo con el dato del PECHP / COER" : ""}.</p>` : "";
  // Si el COER lo clasifica más grave que el umbral que usa la web, se dice a la vista
  const coerPeor = primary && primary.coerLevel && lv && TL_RANK[primary.coerLevel] > TL_RANK[lv]
    ? `<p class="small tl-stale">${svgIcon("alert","ico-inline")} El COER lo clasifica más grave: ${TL_LEVELS[primary.coerLevel][1].toLowerCase()}.</p>` : "";
  const ch = chartHTML(r);
  const chartOrNote = ch || (r.pechp && Number.isFinite(r.pechp.value) ? `<p class="small flow-nochart">Sin gráfico todavía: solo se cuenta con la última lectura del PECHP.</p>` : "");
  const safeName = r.name.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const canShare = !!(primary && Number.isFinite(primary.v));
  const shareBtn = canShare
    ? `<button type="button" class="flow-share-btn" onclick="openShareRiverStation('${safeName}')" aria-label="Compartir resumen de ${displayRiverName(r.name)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>Compartir</button>`
    : "";
  const verifHTML = DATA.riversUpdated ? `<p class="small flow-verif">Verificado: ${DATA.riversUpdated}${/per[uú]/i.test(DATA.riversUpdated) ? "" : " (hora Perú)"}</p>` : "";
  const footHTML = (verifHTML || shareBtn) ? `<div class="flow-card-foot">${verifHTML}${shareBtn}</div>` : "";

  const valorHTML = primary
    ? `<p class="flow-big tnum">${fmtFlow(primary.v)} <small>${u}</small></p><p class="flow-when">${primary.src==="GORE" ? `promedio del informe del ${gd || "día"}` : cuandoTxt(primary.ms)}${primary.src!=="GORE" && vieja ? ` <b>(${haceTxt(primary.ms)})</b>` : ""}</p>`
    : `<p class="small">Sin dato publicado en el informe vigente.</p>`;
  return `<div class="flow-card${lv ? " s-"+(vieja && lv==="g" ? "n" : lv) : ""}" data-river="${r.name}">
    <div class="flow-card-head">
      <div><h3>${displayRiverName(r.name)}</h3>${locLine(r.name)}</div>
      ${badge}
    </div>
    ${frase ? `<p class="flow-frase f-${lv||"n"}">${frase}</p>` : ""}
    ${valorHTML}
    ${gaugeHTML}${coerPeor}${frozen}
    ${detalleRio(r.name, `
      ${blocksHTML}
      ${legend}
      ${chartOrNote}
      <p class="flow-explain">${r.explain}${dynamic}</p>
      ${footHTML}`)}
  </div>`;
}

/* Frase principal de la tarjeta: nivel + tendencia, en pasado si la lectura es vieja */
function fraseRio(r, primary, lv){
  if(!primary) return "";
  const vieja = esLecturaVieja(primary.ms);
  const tr = riverTrend(r);
  let mov = {up:"subiendo", down:"bajando", flat:"estable"}[tr.dir] || "";
  if(mov && tr.delta!==null && tr.delta!==undefined && primary.v && Math.abs(tr.delta)/Math.abs(primary.v) < 0.01) mov = "estable";
  let niv = "";
  if(lv==="r") niv = "Sobre el nivel rojo";
  else if(lv==="o") niv = "Sobre el nivel naranja";
  else if(lv==="y") niv = "Sobre el nivel amarillo";
  else if(lv==="g"){
    const c = cercaDelAmarillo(r, primary.v);
    niv = !c ? "Nivel normal" : (c.ratio >= 0.9 ? `Muy cerca del nivel amarillo (le falta ${fmtFlow(c.falta)} ${c.u})` : (c.ratio >= 0.7 ? "Por debajo del nivel amarillo" : "Muy por debajo del nivel amarillo"));
  }
  if(!niv) return mov && !vieja ? mov.charAt(0).toUpperCase()+mov.slice(1) : "";
  if(vieja) return "Última lectura: " + niv.charAt(0).toLowerCase() + niv.slice(1);
  return niv + (mov ? ", " + mov : "");
}

/* Detalle plegado que recuerda si el usuario lo abrió (las tarjetas se redibujan al llegar datos) */
const DETALLES_ABIERTOS = new Set();
function detalleRio(clave, html, titulo){
  return `<details class="flow-more" data-clave="${clave}"${DETALLES_ABIERTOS.has(clave) ? " open" : ""} ontoggle="recordarDetalle(this)"><summary>${titulo || "Ver gráfico y detalles"}</summary><div class="flow-more-in">${html}</div></details>`;
}
function recordarDetalle(el){
  const k = el.dataset.clave; if(!k) return;
  if(el.open) DETALLES_ABIERTOS.add(k); else DETALLES_ABIERTOS.delete(k);
}
function abrirDetalleRio(card){
  const d = card ? card.querySelector(".flow-more") : null;
  if(d) d.open = true;
}

function renderRivers(){
  const g = grp => DATA.rivers.filter(r=>r.group===grp).map(flowCard).join("");
  const set = (id, html) => { const el = document.getElementById(id); if(el) el.innerHTML = html; };
  set("piuraRivers", g("piura"));
  set("chiraRivers", DATA.rivers.filter(r=>r.group==="chira").map(r=>
    flowCard(r) + (r.name==="Entrada a Poechos"
      ? `<div class="flow-card release-card"><h3>Salida de Poechos — agua liberada por la presa</h3><p id="poechosReleaseNow2"></p>${detalleRio("Salida de Poechos", `<div id="poechosRelease2"></div><p class="small" id="poechosReleaseNote2"></p><div class="flow-card-foot"><p class="small flow-verif">Ref. histórica abr 2023: 2.945 m³/s</p>${miniShareBtn("openShareReservoir('poechos-release')", "Compartir", "Compartir agua liberada por Poechos")}</div>`)}</div>`
      : "")
  ).join(""));
  set("canalRivers", g("canal"));
  const gl = pred => DATA.rivers.filter(r=>r.group==="lamb" && pred(r)).map(flowCard).join("");
  set("chancayRivers", gl(r=>r.name.includes("Cirato")));
  set("lecheRivers", gl(r=>r.name.includes("Puchaca")));
  set("tumbRivers", g("tumb"));

  set("poechosChart", poechosVolumeChart());
  set("sanLorenzoChart", reservoirChart(DATA.sanLorenzoDaily, 195.6, "San Lorenzo"));
  set("tinajonesChart", reservoirChart(DATA.tinajonesDaily, 331.6, "Tinajones"));

  updatePoechosRelease();
  updateReservoirSources();
  updateReservoirBigs();
  syncGoreDateLines();
  syncPhisisSourceLines();
  syncRiverAlertsSummary();
  bindInteractiveCharts();
  if(typeof refreshRiverMapIfVisible === "function") refreshRiverMapIfVisible();
}

function syncRiverAlertsSummary(){
  const depts = [
    {code:"piura", label:"Piura", groups:["piura","chira"]},
    {code:"lamb",  label:"Lambayeque", groups:["lamb"]},
    {code:"tumb",  label:"Tumbes", groups:["tumb"]}
  ];
  const lvlTxt = {r:"en alerta alta (umbral rojo)", o:"en peligro (umbral naranja)", y:"en vigilancia (umbral amarillo)"};
  depts.forEach(({code, label, groups})=>{
    const p = document.querySelector(`#view-rios .alert-dept[data-dept="${code}"]`);
    if(!p) return;
    const list = DATA.rivers.filter(r=>groups.includes(r.group)).map(r=>{
      const d = riverDriving(r);
      return d ? {r, d} : null;
    }).filter(Boolean);
    if(!list.length) return;
    const active = list.filter(x=>x.d.k!=="g").sort((a,b)=>(TL_RANK[b.d.k]-TL_RANK[a.d.k]) || ((b.d.v||0)-(a.d.v||0)));
    if(active.length){
      const parts = active.map(({r,d})=>`${tlRiverLabel(r.name)} está ${lvlTxt[d.k]} (${fmtFlow(d.v)} ${r.unit||"m³/s"}, ${d.whenShort}, ${d.src})`);
      p.dataset.shareText = `Hoy en ${label}: ${parts.join("; ")}.`;
      const chips = active.map(({r,d})=>{
        const safe = r.name.replace(/'/g,"\\'");
        const u = r.unit||"m³/s";
        const val = u==="m" ? fmtES(d.v,2)+" m" : fmtES(d.v, d.v>=100?0:1)+" "+u;
        return `<button type="button" class="ralert-chip lv-${d.k}" onclick="jumpFromMapToRiver('${safe}')"><span class="lv-dot lv-${d.k}"></span>${shortStationLabel(r.name)} · <span class="tnum">${val}</span>${esLecturaVieja(d.ms) ? `<span class="chip-viejo">${haceTxt(d.ms)}</span>` : ""}</button>`;
      }).join("");
      p.innerHTML = `<b>${active.length} ${active.length>1?"puntos en alerta":"punto en alerta"} en ríos de ${label} (toca para ver):</b><div class="river-alert-chips">${chips}</div>`;
    } else {
      const parts = list.slice(0,3).map(({r,d})=>`${displayRiverName(r.name).replace(/\s*\([^)]*\)/,"")} (${fmtFlow(d.v)} ${r.unit||"m³/s"}, ${d.whenShort})`);
      const calma = riosEnCalmaTxt(label), sinRec = resumenRios(label).sinReciente;
      p.dataset.shareText = `${label}: ${calma} ${parts.join(" · ")}.`;
      p.innerHTML = `<b><span class="lv-dot lv-${sinRec ? "n" : "g"}"></span> ${label}: ${calma.charAt(0).toLowerCase()+calma.slice(1)}</b><span class="small" style="display:block;margin-top:4px">${parts.join(" · ")}</span>`;
    }
  });
  const sel = document.getElementById("riverDept");
  if(sel) applyRiverAlertBoxColor({Piura:"piura", Tumbes:"tumb", Lambayeque:"lamb"}[sel.value] || sel.value);
  updateShare();
}

function applyRiverAlertBoxColor(code){
  const box = document.querySelector("#view-rios .alert-ok"); if(!box) return;
  const groups = code==="piura" ? ["piura","chira"] : [code];
  const ks = DATA.rivers.filter(r=>groups.includes(r.group)).map(riverLevel).filter(Boolean);
  const worst = ["r","o","y"].find(x=>ks.includes(x));
  box.classList.remove("lv-y","lv-o","lv-r","lv-n");
  const nombre = {piura:"Piura", tumb:"Tumbes", lamb:"Lambayeque"}[code] || code;
  if(worst) box.classList.add("lv-"+worst);
  else if(resumenRios(nombre).sinReciente) box.classList.add("lv-n");
}

function updateReservoirSources(){
  const apply = (id, daily, cap) => {
    const el = document.getElementById(id); if(!el || !daily || !daily.length) return;
    const last = daily[daily.length-1];
    const dateTxt = last[0] + " 2026";
    const ms = parseEsDateTime(dateTxt + ", 08:00");
    const stale = ms !== null && (Date.now()-ms)/3600000 > 72;
    el.textContent = "Fuente: SENAMHI, volúmenes de represas (sector Norte), " + dateTxt + ". Capacidad útil máxima " + fmtES(cap, 1) + " millones de m³ (SENAMHI)." + (stale ? " Datos de hace más de 3 días." : "");
  };
  apply("sanLorenzoSource", DATA.sanLorenzoDaily, 195.6);
  apply("tinajonesSource", DATA.tinajonesDaily, 331.6);

  const pEl = document.getElementById("poechosGoreSource");
  const pDaily = DATA.poechosDaily;
  const pp = DATA.poechosPechp;
  const caps = " Capacidades: diseño 1.025 millones de m³ en total y 885 útiles (Gencel, 2011); útil actual 426,3 millones de m³ (SENAMHI, mapa de reservorios, datos ANA–SNIRH, dic 2026). Volumen de hace un año: SENAMHI, mapa de reservorios.";
  if(pEl && pp && pDaily && pDaily.length){
    const lastP = pDaily[pDaily.length-1];
    const ppDate = String(pp.time||"").split(",")[0].trim();
    if(lastP[0] === ppDate && Math.abs(lastP[1] - pp.volume) < 0.005){
      const relP = DATA.goreReportDate ? " Salidas diarias: GORE Piura, datosh, " + DATA.goreReportDate + "." : "";
      const ppMs = parseEsDateTime(pp.time);
      const ppStale = ppMs !== null && (Date.now()-ppMs)/3600000 > 72;
      pEl.textContent = "Fuente: PECHP (Proyecto Especial Chira Piura), boletín del " + pp.time + ", vía COER Piura." + caps + relP + (ppStale ? " Datos de hace más de 3 días." : "");
      return;
    }
  }
  if(pEl && pDaily && pDaily.length){
    const pLast = pDaily[pDaily.length-1];
    const pDate = pLast[0] + " 2026";
    const pMs = parseEsDateTime(pDate + ", 08:00");
    const gMs = DATA.goreReportDate ? parseEsDateTime(DATA.goreReportDate + ", 08:00") : null;
    const fromSenamhi = pMs !== null && (gMs === null || pMs > gMs);
    const pStale = pMs !== null && (Date.now()-pMs)/3600000 > 72;
    const rel = fromSenamhi && DATA.goreReportDate ? " Salidas diarias: GORE Piura, datosh, " + DATA.goreReportDate + "." : "";
    pEl.textContent = fromSenamhi
      ? "Fuente: SENAMHI, volúmenes de represas (sector Norte), " + pDate + "." + caps + rel + (pStale ? " Datos de hace más de 3 días." : "")
      : "Fuente: GORE Piura, datosh, " + (DATA.goreReportDate || pDate) + "." + caps + (pStale ? " Datos de hace más de 3 días." : "");
  }
}

function updateReservoirBigs(){
  const set = (id, txt)=>{ const el=document.getElementById(id); if(el) el.textContent = txt; };
  const setHTML = (id, html)=>{ const el=document.getElementById(id); if(el) el.innerHTML = html; };
  const setTank = (tankId, pct)=>{ const bar = document.getElementById(tankId); if(bar && Number.isFinite(pct)) bar.style.width = Math.min(100, Math.max(0, pct)).toFixed(1) + "%"; };
  const lastTwo = daily => (daily && daily.length>=2) ? [daily[daily.length-2][1], daily[daily.length-1][1]] : [null, null];
  const changeHTML = (d, suffix, when)=>{
    if(d===null||d===undefined||!isFinite(d)) return null;
    const suf = suffix ? " "+suffix : "";
    if(d===0) return "<b>Cambio: 0 millones de m³"+suf+".</b> La presa guarda lo mismo que "+when+".";
    const a = Math.abs(d), s = d>0 ? "+" : "−", w = d>0 ? "más" : "menos";
    return "<b>Cambio: "+s+fmtES(a,1)+" millones de m³"+suf+".</b> La presa tiene "+fmtES(a,1)+" millones de m³ "+w+" que "+when+".";
  };

  const [pPrev, pLast] = lastTwo(DATA.poechosDaily);
  if(pLast!==null && pLast!==undefined){
    const pct = pLast / 426.3 * 100;
    setHTML("poechosBig", fmtES(pLast,1)+" <small>millones de m³</small>");
    set("poechosPct", "de agua guardada · "+fmtES(pct,0)+" % de su capacidad útil (426,3 millones de m³)");
    setTank("poechosTank", pct);
    const c = changeHTML(pPrev===null ? null : pLast-pPrev, "frente a ayer", "ayer");
    if(c) setHTML("poechosChange", c);
    const pLastDay = DATA.poechosDaily[DATA.poechosDaily.length-1][0];
    if(pLast>0) set("poechosYearAgo", "Hace un año, el 3 dic 2025, Poechos guardaba 353,2 millones de m³: unas "+fmtES(353.2/pLast,1)+" veces más que el último dato ("+fmtES(pLast,1)+" millones de m³, "+pLastDay+").");
  }
  const pp = DATA.poechosPechp;
  const ppMs2 = pp ? parseEsDateTime(pp.time) : null;
  if(ppMs2 !== null && (Date.now()-ppMs2)/3600000 > 72){
    const det = document.getElementById("poechosDetail");
    if(det){ det.textContent = ""; det.style.display = "none"; }
  } else if(pp && Number.isFinite(pp.volume)){
    const parts = [];
    if(Number.isFinite(pp.cota)) parts.push("Cota "+fmtES(pp.cota,2)+" msnm");
    if(Number.isFinite(pp.inflow)) parts.push("Aporte "+fmtFlow(pp.inflow)+" m³/s");
    if(Number.isFinite(pp.outflow)) parts.push("Salida total "+fmtFlow(pp.outflow)+" m³/s"+(Number.isFinite(pp.spillway)?" (aliviadero "+fmtFlow(pp.spillway)+" m³/s)":""));
    if(parts.length){ const det = document.getElementById("poechosDetail"); if(det) det.style.display = ""; set("poechosDetail", parts.join(" · ")+" — boletín PECHP, "+pp.time+"."); }
  }

  const res = (bigId, pctId, chId, tankId, daily, cap)=>{
    const [pr, la] = lastTwo(daily);
    if(la===null || la===undefined) return;
    const pct = la / cap * 100;
    setHTML(bigId, fmtES(la,1)+" <small>millones de m³</small>");
    set(pctId, "de agua guardada · "+fmtES(pct,0)+" % de su capacidad útil ("+fmtES(cap,1)+" millones de m³)");
    setTank(tankId, pct);
    const c = changeHTML(pr===null ? null : la-pr, "frente a ayer", "ayer");
    if(c) setHTML(chId, c);
  };
  res("sanLorenzoBig", "sanLorenzoPct", "sanLorenzoChange", "sanLorenzoTank", DATA.sanLorenzoDaily, 195.6);
  res("tinajonesBig", "tinajonesPct", "tinajonesChange", "tinajonesTank", DATA.tinajonesDaily, 331.6);
}

function syncPhisisSourceLines(){
  const when = name => {
    const r = (DATA.rivers||[]).find(x=>x.name===name);
    if(!r || !r.date) return null;
    return String(r.date).replace(/,\s*PHISIS.*$/i,"").replace(/\.$/,"");
  };
  const set = (id, txt)=>{ const el=document.getElementById(id); if(el && txt) el.textContent = txt; };
  const base = "Fuente: SENAMHI — monitoreo de ríos. ";
  const cir = when("E.H. Cirato (Chancay)"), puc = when("E.H. Puchaca (La Leche)");
  const tig = when("E.H. El Tigre (río Tumbes)"), cab = when("E.H. Cabo Inga (río Tumbes)");
  if(cir) set("chancayPhisisSource", base+"Cirato: "+cir+".");
  if(puc) set("lechePhisisSource", base+"Puchaca: "+puc+".");
  if(tig || cab) set("tumbesPhisisSource", base+(tig?"El Tigre: "+tig+". ":"")+(cab?"Cabo Inga: "+cab+".":""));
}

function syncGoreDateLines(){
  const gd = DATA.goreReportDate; if(!gd) return;
  const m = String(gd).match(/(\d{1,2})\s+([a-z]{3})\s+(\d{4})/i); if(!m) return;
  const months = {ene:0,feb:1,mar:2,abr:3,may:4,jun:5,jul:6,ago:7,sep:8,set:8,oct:9,nov:10,dic:11};
  const mo = months[m[2].toLowerCase()]; if(mo===undefined) return;
  const dt = new Date(Date.UTC(+m[3], mo, +m[1], 12));
  const wd = new Intl.DateTimeFormat("es-PE",{weekday:"long", timeZone:"America/Lima"}).format(dt);
  const dstr = m[1]+" "+m[2].toLowerCase()+" "+m[3];
  const rep = (id)=>{
    const el = document.getElementById(id); if(!el) return;
    el.textContent = el.textContent
      .replace(/(lunes|martes|miércoles|jueves|viernes|sábado|domingo)\s+\d{1,2}\s+[a-z]{3}\s+\d{4}/i, wd+" "+dstr)
      .replace(/\d{1,2}\s+[a-z]{3}\s+\d{4}/i, dstr);
  };
  rep("goreReportDate"); rep("chiraGoreSource"); rep("canalGoreSource");
  const pe = document.getElementById("poechosGoreSource");
  if(pe && pe.textContent.indexOf("Fuente: GORE") === 0) rep("poechosGoreSource");
}

/* ===== Pestaña 3: PRONÓSTICO ===== */
function fcIntensityTag(mm){
  if(mm===null||mm===undefined||!isFinite(mm)||mm<0.5) return "";
  if(mm<=5) return ` <span class="fc-lvl l-vl">muy leve</span>`;
  if(mm<=15) return ` <span class="fc-lvl l-l">leve</span>`;
  if(mm<=30) return ` <span class="fc-lvl l-m">moderada</span>`;
  if(mm<=60) return ` <span class="fc-lvl l-f">fuerte</span>`;
  return ` <span class="fc-lvl l-i">intensa</span>`;
}

/* Cinco días en palabras; la comparación de modelos queda plegada debajo */
function fcDiasHtml(rows){
  if(!rows || !rows.length) return `<p class="empty-msg"><b>Sin pronóstico guardado para esta zona todavía.</b></p>`;
  const hoy = todayIsoLima();
  return `<ul class="fc-dias">${rows.filter(f=>f.day>=hoy).map(f=>{
    const l = fcLectura(f), rel = fcDia(f.day);
    return `<li class="fc-dia ${l.lvl}"><span class="fc-dia-n"><b>${rel || fmtDay(f.day).split(" ")[0]}</b><small>${rel ? fmtDay(f.day) : fmtDay(f.day).split(" ").slice(1).join(" ")}</small></span><span class="fc-dia-e" aria-hidden="true">${l.emoji}</span><span class="fc-dia-t"><b>${l.txt.replace(" posible","")}</b>${l.mm ? `<span class="tnum">${l.mm}</span>` : ""}${l.duda ? `<small>Los dos modelos no coinciden</small>` : ""}</span><span class="fc-dia-c tnum">${l.tmax!==null ? `${l.tmax}°` : ""}${l.tmin!==null ? `<small>${l.tmin}°</small>` : ""}</span></li>`;
  }).join("")}</ul>`;
}

function renderForecast(){
  const zones = Object.keys(FORECAST_ZONES).filter(k=>FORECAST_ZONES[k].dept===FORECAST_DEPT && normProv(provOf(FORECAST_ZONES[k].loc))===FORECAST_PROV);
  const box = document.getElementById("forecastCities");
  if(!box) return;
  if(!zones.length){ box.innerHTML = `<p class="empty-msg"><b>Sin pronóstico para esta provincia.</b></p>`; return; }
  FORECAST_ZONE = zones[0];
  const pinIco = svgIcon("pin", "ico-inline");

  const nowLine = key => {
    const z = FORECAST_ZONES[key];
    const now = DATA.temp[key];
    const sen = !now ? ((DATA.senamhi_now||{}).points||[]).find(p=>p.zone===key && p.near && p.temp_c!==null && p.temp_c!==undefined) : null;
    const met = !now && !sen && z.metar ? (DATA.metar||[]).find(m=>m.code===z.metar) : null;
    const t = now ? fmtES(now.t, 1)+" °C" : (sen ? fmtES(sen.temp_c, 1)+" °C" : (met && met.t!==null && met.t!==undefined ? fmtES(met.t, 1)+" °C" : "sin dato"));
    const when = now && now.time ? now.time + " en Perú" : (sen ? fmtTime12h(sen.time) + ", " + sen.date : (met && met.obs ? fmtPeru(met.obs) : "sin hora"));
    const src = sen ? "SENAMHI (" + sen.station + ")" : (met ? "Aeropuerto" : "UDEP");
    return `<li><b>${z.name}:</b> <b class="tnum">${t}</b> <span class="small">· ${src}, ${when}</span></li>`;
  };

  const rowsHTML = key => {
    const rows = DATA.forecasts[key];
    if(!rows || !rows.length) return `<tr><td data-label="Día" colspan="5"><b>Sin pronóstico guardado para esta zona todavía.</b> Elige otra zona o vuelve a intentarlo más tarde.</td></tr>`;
    const m = Math.max(20, ...rows.flatMap(f=>[f.ecmwf||0, f.gfs||0]));
    return rows.map(f=>{
      const wE = ((f.ecmwf||0)/m*100).toFixed(1) + "%";
      const wG = ((f.gfs||0)/m*100).toFixed(1) + "%";
      return `<tr>
        <td data-label="Día"><b>${fmtDay(f.day)}</b></td>
        <td data-label="Europeo (ECMWF)" class="rain tnum" style="--w:${wE}">${fmtVal(f.ecmwf,"mm")}${fcIntensityTag(f.ecmwf)}</td>
        <td data-label="EE. UU. (GFS)" class="rain gfs tnum" style="--w:${wG}">${fmtVal(f.gfs,"mm")}${fcIntensityTag(f.gfs)}</td>
        <td data-label="Temp. Europeo" class="tnum">${fmtVal(f.emax,"/")} ${fmtVal(f.emin,"°C")}</td>
        <td data-label="Temp. EE. UU." class="tnum">${fmtVal(f.gmax,"/")} ${fmtVal(f.gmin,"°C")}</td>
      </tr>`;
    }).join("");
  };

  const fcSig = key => {
    const rows = DATA.forecasts[key];
    return (rows && rows.length) ? JSON.stringify(rows) : "";
  };
  const groups = [];
  const bySig = new Map();
  zones.forEach(key=>{
    const sig = fcSig(key);
    if(sig && bySig.has(sig)){ bySig.get(sig).keys.push(key); }
    else { const grp = {keys:[key], sig}; groups.push(grp); if(sig) bySig.set(sig, grp); }
  });

  box.innerHTML = groups.map(grp=>{
    const primaryKey = grp.keys[0];
    const names = grp.keys.map(k=>FORECAST_ZONES[k].name);
    const title = names.length > 1 ? names.join(" y ") : names[0];
    const locs = [...new Set(grp.keys.map(k=>FORECAST_ZONES[k].loc))];
    const sharedNote = grp.keys.length > 1 ? `<p class="small fc-same-cell">${svgIcon("info","ico-inline")} Están muy cerca: el pronóstico es el mismo para ambos lugares.</p>` : "";
    return `<div class="fc-city-block">
      <h3>${title}</h3>
      <p class="loc">${pinIco} ${locs.join(" · ")}</p>
      <ul class="fc-now-list">${grp.keys.map(nowLine).join("")}</ul>
      ${sharedNote}${fcDiasHtml(DATA.forecasts[primaryKey])}
      <details class="flow-more" data-clave="fc-${primaryKey}"${DETALLES_ABIERTOS.has("fc-"+primaryKey) ? " open" : ""} ontoggle="recordarDetalle(this)"><summary>Comparar los dos modelos (europeo y de EE. UU.)</summary><div class="flow-more-in"><div class="table-wrap"><table class="stack">
        <thead><tr><th>Día</th><th>Europeo (ECMWF)</th><th>EE. UU. (GFS)</th><th>Temp. Europeo</th><th>Temp. EE. UU.</th></tr></thead>
        <tbody class="forecastBody" data-zone="${primaryKey}">${rowsHTML(primaryKey)}</tbody>
      </table></div></div></details>
    </div>`;
  }).join("");

  const src = document.getElementById("forecastSource");
  if(src) src.textContent = "Fuente: Open-Meteo, modelos Europeo (ECMWF IFS, celda ~9 km) y EE. UU. (GFS, 11–27 km). Pronóstico por punto, no por distrito ni por provincia.";
  updateSharePronostico();
}

/* ===== Pestaña 4: TEMPERATURA ===== */
function tempCardHtml(s){
  const t = Number(s.t);
  const col = t>=32 ? "#ef4444" : t>=28 ? "#f97316" : t>=23 ? "#eab308" : t>=18 ? "#22c55e" : "#38bdf8";
  const pct = Number.isFinite(t) ? Math.max(2, Math.min(98, (t-10)/30*100)).toFixed(1) : 50;
  const pinIco = svgIcon("pin", "ico-inline");
  const tiles = [
    `<span>Humedad <b>${s.hum===null||s.hum===undefined ? "sin dato" : fmtES(s.hum, 0)+" %"}</b></span>`,
    `<span>Se siente <b>${s.dew===null||s.dew===undefined ? "sin dato" : dewComfort(s.dew).replace(/[()]/g,"").trim()}</b></span>`,
    `<span>Viento <b>${s.wind===null||s.wind===undefined ? "sin dato" : fmtES(s.wind, 0)+" km/h"}</b></span>`,
    `<span>Lluvia a esa hora <b>${s.rain===null||s.rain===undefined ? "sin dato" : fmtES(s.rain, 1)+" mm/h"}</b></span>`
  ];
  if(s.note) tiles.push(`<span class="wide">${s.note}</span>`);
  const tKind = s.sen ? "senamhi" : "udep";
  const tId = s.sen ? (s.name || s.zone) : (s._key || s.name);
  return `<div class="card station temp-card" style="--t:${col}"${s.sen ? ` data-senamhi="1" data-t="${s.t}"` : ""}>
    <h3>${s.name}</h3>
    <p class="loc">${pinIco} ${s.loc}</p>
    <p><span class="big tnum">${fmtES(s.t, 1)} <small>°C</small></span><br><span class="small">último dato: ${fmtTime12h(s.time)}</span></p>
    <div class="thermo" aria-hidden="true"><i style="left:${pct}%"></i></div>
    <div class="tiles tnum">${tiles.join("")}</div>
    <div class="st-card-foot">${miniShareBtn(`openShareTempCard('${tKind}','${escJsStr(tId)}')`, "Compartir", `Compartir temperatura de ${s.name}`)}</div>
  </div>`;
}

function senamhiTempCards(){
  const pts = ((DATA.senamhi_now||{}).points||[]).filter(p=>p.near && p.temp_c!==null && p.temp_c!==undefined);
  const best = new Map();
  pts.forEach(p=>{
    const z = FORECAST_ZONES[p.zone]||{};
    const dept = z.dept || p.dept || "";
    const stName = (p.station || p.name || "").trim();
    const key = dept.toLowerCase() + "|" + stName.toLowerCase();
    const cur = best.get(key);
    if(!cur || (p.distance_km ?? 999) < (cur.distance_km ?? 999)) best.set(key, p);
  });
  return [...best.values()].map(p=>{
    const z = FORECAST_ZONES[p.zone]||{};
    const loc = z.loc || p.dept;
    const t = p.temp_c, hum = p.humidity_pct;
    const time = p.time + (p.date_iso && p.date_iso!==todayIsoLima() ? ", "+p.date : "");
    return {zone:p.zone, sen:true, name:p.station||p.name, loc, dept:z.dept||p.dept,
      prov:normProv(provOf(loc)), t, time, hum, dew:dewPoint(t,hum), wind:p.wind_kmh, rain:p.mm_h};
  });
}

function renderTemp(){
  const udep = STATION_ORDER.filter(k=>DATA.temp[k]).filter(k=>!TEMP_PROV || normProv(provOf(DATA.temp[k].loc))===TEMP_PROV).map(k=>Object.assign({_key:k}, DATA.temp[k]));
  const sen = senamhiTempCards().filter(s=>s.dept.toLowerCase()===TEMP_DEPT && (!TEMP_PROV || s.prov===TEMP_PROV)).sort((a,b)=>a.name.localeCompare(b.name,"es",{sensitivity:"base"}));
  const grid = document.getElementById("tempGrid");
  if(grid) grid.innerHTML = [...udep, ...sen].map(tempCardHtml).join("");
  const tu = document.querySelector("#view-temperatura .temp-updated");
  if(tu) tu.textContent = shortUpdatedTime(tu.textContent);
  const ts = document.getElementById("tempSourceLine");
  if(ts){
    const hasChavez = udep.some(s=>s.name==="Chávez");
    ts.textContent = "Fuente: UDEP / ECRMM (api/latest) y SENAMHI (Observatorio, clima actual). Viento en km/h." + (hasChavez ? " Chávez: carretera Piura–Chulucanas, km 35, cerca de Recreo." : "");
  }
}

function renderAirportTemp(dept){
  const code = dept==="tumbes" ? "SPME" : "SPHI";
  const list = (DATA.metar||[]).filter(m=>m.code===code);
  const senZone = dept==="tumbes" ? "tumbes" : "chiclayo";
  const sen = senamhiTempCards().filter(s=>s.zone===senZone);
  const grid = document.getElementById("airportTempGrid");
  if(!grid) return;
  grid.innerHTML = list.map(m=>{
    const hum = metarHumidity(m.t, m.dew);
    const wind = metarWindKmh(m.wind);
    const t = Number(m.t);
    const col = t>=32 ? "#ef4444" : t>=28 ? "#f97316" : t>=23 ? "#eab308" : t>=18 ? "#22c55e" : "#38bdf8";
    const pct = Number.isFinite(t) ? Math.max(2, Math.min(98, (t-10)/30*100)).toFixed(1) : 50;
    return `<div class="card station temp-card" style="--t:${col}">
      <h3>${m.city} — Aeropuerto</h3>
      ${locLine(m.code)}
      <p><span class="big tnum">${fmtES(m.t, 1)} <small>°C</small></span><br><span class="small">último dato: ${m.obs ? fmtTime12h(fmtPeru(m.obs)) : "sin dato"}</span></p>
      <div class="thermo" aria-hidden="true"><i style="left:${pct}%"></i></div>
      <div class="tiles tnum">
        <span>Humedad <b>${hum===null ? "sin dato" : fmtES(hum, 0)+" %"}</b></span>
        <span>Se siente <b>${m.dew===null||m.dew===undefined ? "sin dato" : dewComfort(m.dew).replace(/[()]/g,"").trim()}</b></span>
        <span>Viento <b>${wind===null ? "sin dato" : fmtES(wind, 0)+" km/h"}</b></span>
        <span>Lluvia a esa hora <b>${metarRaining(m) ? "con lluvia" : "sin lluvia"}</b></span>
      </div>
      <div class="st-card-foot">${miniShareBtn(`openShareTempCard('metar','${escJsStr(m.code)}')`, "Compartir", `Compartir temperatura del aeropuerto ${m.city}`)}</div>
    </div>`;
  }).join("") + sen.map(tempCardHtml).join("");
}

/* ===== El Niño en la pestaña Info: estado oficial del ENFEN desde data/nino.json ===== */
function renderNino(){
  const el = document.getElementById("ninoEstado"); if(!el || !NINO) return;
  const li = a => (a||[]).map(t=>`<li>${t}</li>`).join("");
  const vencido = NINO.proximo_iso && todayIsoLima() > NINO.proximo_iso;
  el.innerHTML = `<p class="nino-estado"><span class="lv-dot lv-${NINO.nivel||"r"}" aria-hidden="true"></span> <b>${NINO.estado}</b></p>
    <ul class="nino-list">${li(NINO.puntos)}</ul>
    <p class="source">Fuente: ENFEN, comunicado oficial ${NINO.comunicado}, ${NINO.fecha}. ${vencido ? "Puede haber un comunicado más nuevo." : (NINO.proximo ? `Próximo comunicado: ${NINO.proximo}.` : "")} <a href="${vencido ? "https://enfen.imarpe.gob.pe/comunicados/" : NINO.url}" target="_blank" rel="noopener">Leer el comunicado →</a></p>`;
}

/* ===== Pestaña 5: DENGUE (desacoplado en data/dengue.json) ===== */
function dengueCard(d, label){
  const fallec = (d.fallecidosInv===null||d.fallecidosInv===undefined)
    ? `${fmtInt(d.fallecidosConf)} confirmados`
    : `${fmtInt(d.fallecidosConf)} confirmados + ${fmtInt(d.fallecidosInv)} en investigación`;
  return `<div class="card station dengue-card">
    <h3>${label} · ${d.fecha}</h3>
    <p><span class="dengue-big tnum">${fmtInt(d.total)}</span><br><span class="small">casos en todo el Perú · corte 8:00 a. m.</span></p>
    <p><span class="dengue-piura tnum">${fmtInt(d.piura)}</span><br><span class="small">casos en Piura</span></p>
    <p class="dengue-detail tnum">Confirmados ${fmtInt(d.confirmados)} · Probables ${fmtInt(d.probables)}<br>Fallecidos: ${fallec}</p>
    <p class="source">Fuente: CDC-MINSA, Sala Situacional Diaria de Dengue, ${d.fecha}.</p>
  </div>`;
}

function renderDengue(){
  const dg = DATA.dengue; if(!dg || !dg.t) return;
  const cut = document.getElementById("dengueCutLine");
  if(cut && dg.t.fecha) cut.innerHTML = `${svgIcon("calendar","ico-inline")} Reporte oficial CDC-MINSA: <b>${dg.t.fecha}, 8:00 a. m.</b> · Se actualiza de lunes a viernes`;
  const updTxt = document.getElementById("dengueUpdateText");
  if(updTxt && dg.t.fecha){
    updTxt.innerHTML = `La Sala Situacional Diaria del CDC-MINSA se actualiza de lunes a viernes, excepto feriados, con corte a las 8:00 a. m. Datos del último reporte publicado: <b>${dg.t.fecha}, 8:00 a. m.</b>${dg.checked ? ` (comprobado el ${dg.checked})` : ""}. Las cifras son provisionales y pueden cambiar.`;
  }
  const srcDept = document.getElementById("dengueDeptSource");
  if(srcDept && dg.sourceNote) srcDept.textContent = dg.sourceNote;
  const srcDiff = document.getElementById("dengueDiffSource");
  if(srcDiff && dg.t && dg.t1) srcDiff.textContent = `Fuente: CDC-MINSA, Sala Situacional Diaria de Dengue, reportes del ${dg.t.fecha} (t) y ${dg.t1.fecha} (t-1), corte 8:00 a. m. El cambio se calcula restando ambos totales.`;

  const days = [["Último reporte", dg.t], ["Reporte anterior", dg.t1], ["Hace 2 reportes", dg.t2]].filter(([,d])=>!!d);
  const grid = document.getElementById("dengueGrid");
  if(grid) grid.innerHTML = days.map(([l,d])=>dengueCard(d,l)).join("");

  renderDengueCompare();
  updateDengueFreshness();

  const rows = [
    ["Perú", dg.t.total, dg.t1?.total],
    ["Piura", dg.t.piura, dg.t1?.piura],
    ["La Libertad", dg.t.libertad, dg.t1?.libertad],
    ["Lambayeque", dg.t.lambayeque, dg.t1?.lambayeque],
    ["Lima Metropolitana (DIRIS)", dg.t.limaMetro, dg.t1?.limaMetro],
    ["Tumbes", dg.t.tumbes, dg.t1?.tumbes]
  ];
  const tbl = document.getElementById("dengueTable");
  if(tbl){
    tbl.innerHTML = rows.map(([name,a,b])=>{
      let ch = "sin dato";
      if(a!==null&&a!==undefined&&b!==null&&b!==undefined){
        const d = a - b, p = b ? d/b*100 : 0;
        ch = d===0 ? "→ igual" : `${d>0?"↑ +":"↓ −"}${fmtInt(Math.abs(d))} (${p>0?"+":""}${fmtES(p, 1)} %)`;
      }
      return `<tr><td data-label="Lugar"><b>${name}</b></td><td data-label="Último reporte" class="tnum">${fmtInt(a)}</td><td data-label="Anterior" class="tnum">${fmtInt(b)}</td><td data-label="Cambio" class="tnum">${ch}</td></tr>`;
    }).join("");
  }
  renderDengueDept();
}

function renderDengueCompare(){
  const dg = DATA.dengue; if(!dg || !dg.t) return;
  const box = document.getElementById("dengueCompare"); if(!box) return;
  const keyMap = {Piura:"piura", Tumbes:"tumbes", Lambayeque:"lambayeque"};
  const cards = ["Tumbes","Piura","Lambayeque"].map(name=>{
    const k = keyMap[name];
    const a = dg.t[k], b = dg.t1 ? dg.t1[k] : null;
    const recent15 = dg.weekly ? dengueCasesFor(name, "fortnight") : null;
    let ch = "sin dato";
    if(a!==null&&a!==undefined&&b!==null&&b!==undefined){
      const d = a - b;
      ch = d===0 ? "→ igual que el reporte anterior" : (d>0?"↑ +":"↓ −")+fmtInt(Math.abs(d))+" vs reporte anterior";
    }
    return `<div class="dengue-mini${name===GLOBAL_DEPT?" sel":""}">
      <h3>${name}${name===GLOBAL_DEPT?' <span class="dept-tag">seleccionado</span>':""}</h3>
      <p style="margin:6px 0 0"><b class="tnum">${fmtInt(a)}</b> <span class="small">acumulados 2026</span><br><span class="small tnum">${ch}</span>${recent15!==null?`<br><span class="dengue-15d tnum">Últimos 15 días: ${fmtInt(recent15)}</span>`:""}</p>
    </div>`;
  }).join("");
  box.innerHTML = cards + `<p class="small" style="grid-column:1/-1;margin:2px 0 0">Ante fiebre alta, dolor de cabeza o dolor detrás de los ojos, acude a un establecimiento de salud y no te automediques.</p>`;
}

function updateDengueFreshness(){
  const el = document.getElementById("dengueFreshness"); if(!el) return;
  const dg = DATA.dengue; if(!dg || !dg.t || !dg.t.fecha){ el.style.display="none"; return; }
  const ms = parseEsDate(dg.t.fecha);
  if(ms===null){ el.style.display="none"; return; }
  const hours = (Date.now()-ms)/3600000;
  if(hours > 72){
    el.style.display = "";
    el.textContent = "Sin reporte nuevo desde el " + dg.t.fecha + " (más de 72 horas): los datos pueden estar desactualizados. El CDC-MINSA publica de lunes a viernes.";
  } else {
    el.style.display = "none";
  }
}

function changeDengueWindow(w){ dengueWindow = w; renderDengueDept(); }

function changeDengueMetric(m){
  dengueMetric = (m === "rate") ? "rate" : "cases";
  document.querySelectorAll("#dengueMetricSwitch button").forEach(b=>{
    b.classList.toggle("active", b.dataset.metric === dengueMetric);
  });
  renderDengueDept();
}

function dengueRateColor(r){
  if(!r) return "#e2e8f0";
  if(r < 10) return "#fde9c8";
  if(r < 50) return "#f6c88f";
  if(r < 200) return "#e89a5f";
  if(r < 750) return "#c65a35";
  return "#8f2f1d";
}

function renderDengueDept(){
  const dg = DATA.dengue; if(!dg || !dg.departamentos) return;
  const w = dengueWindow;
  const isRate = dengueMetric === "rate";
  const rows = dg.departamentos.map(d=>{
    const cases = dengueCasesFor(d.name, w);
    const pop = PERU_POP_2026[d.name] || null;
    const rate = pop ? (cases / pop * 100000) : 0;
    return {name:d.name, cases, pop, rate};
  }).sort((a,b)=> isRate ? ((b.rate - a.rate) || (b.cases - a.cases)) : (b.cases - a.cases));

  const total = rows.reduce((s,r)=>s+r.cases, 0);
  const totalRate = total / PERU_POP_TOTAL_2026 * 100000;
  const maxVal = Math.max(isRate ? 0.1 : 1, ...rows.map(r=> isRate ? r.rate : r.cases));

  const intro = document.getElementById("dengueDeptIntro");
  if(intro && DENGUE_WINDOWS[w]){
    intro.textContent = isRate
      ? DENGUE_WINDOWS[w].intro.replace(/^Casos/, "Tasa de casos por cada 100.000 habitantes").replace(/ordenados de mayor a menor/, "ordenada de mayor a menor incidencia (permite comparar departamentos grandes y pequeños)")
      : DENGUE_WINDOWS[w].intro;
  }
  const popNote = document.getElementById("denguePopNote");
  if(popNote) popNote.style.display = isRate ? "" : "none";

  const thVal = document.getElementById("dengueColMetric");
  if(thVal) thVal.textContent = isRate ? "× 100 mil hab." : "Casos";

  const mapTitle = document.getElementById("dengueMapTitle");
  if(mapTitle) mapTitle.textContent = isRate ? "🗺️ Mapa del Perú por tasa (× 100 mil hab.)" : "🗺️ Mapa del Perú por casos";

  const tb = document.getElementById("dengueDeptTable");
  if(tb){
    tb.innerHTML = rows.map((r,i)=>{
      const isSel = r.name===GLOBAL_DEPT;
      const pct = ((isRate ? r.rate : r.cases) / maxVal * 100).toFixed(1) + "%";
      const valCell = isRate
        ? `<b>${fmtES(r.rate, 1)}</b> <span class="small">(${fmtInt(r.cases)} casos)</span>`
        : fmtInt(r.cases);
      const valLbl = isRate ? "Por 100 mil hab." : "Casos";
      return `<tr${isSel?' class="dept-piura"':""} style="--w:${pct}"><td data-label="#" class="tnum">${i+1}</td><td data-label="Departamento">${r.name}${isSel?`<span class="dept-tag">${GLOBAL_DEPT} · ${i+1}.º</span>`:""}</td><td data-label="${valLbl}" class="tnum">${valCell}</td></tr>`;
    }).join("") + `<tr><td data-label="#"></td><td data-label="Departamento"><b>${isRate ? "Promedio Perú" : "Total Perú"}</b></td><td data-label="${isRate ? "Por 100 mil hab." : "Casos"}" class="tnum"><b>${isRate ? `${fmtES(totalRate, 1)} <span class="small">(${fmtInt(total)} casos)</span>` : fmtInt(total)}</b></td></tr>`;
  }
  dengueLastRows = rows;
  if(dengueMapOpen()) renderDengueMap(rows);
  updateShareDengue();
}

function dengueMapOpen(){
  const v = document.getElementById("view-dengue");
  return !!(v && v.classList.contains("active"));
}

function dengueColor(v){
  if(!v) return "#e2e8f0";
  if(v<100) return "#fde9c8";
  if(v<500) return "#f6c88f";
  if(v<2000) return "#e89a5f";
  if(v<10000) return "#c65a35";
  return "#8f2f1d";
}

function renderDengueMap(rows){
  const el = document.getElementById("dengueMap"); if(!el) return;
  const isRate = dengueMetric === "rate";
  const byName = {}; rows.forEach(r=>byName[normName(r.name)] = r);
  const draw = ()=>{
    if(!peruGeo) return;
    const W=300, H=420, k=21.86, lon0=-81.86, lat0=0.20;
    const X = lon => (lon-lon0)*0.987*k;
    const Y = lat => (lat0-lat)*k+2;
    const paths = peruGeo.features.map(f=>{
      const rec = byName[normName(f.properties.NOMBDEP)] || {cases:0, rate:0};
      const fill = isRate ? dengueRateColor(rec.rate) : dengueColor(rec.cases);
      const geoms = f.geometry.type==="MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates];
      const d = geoms.map(poly=>poly.map(ring=>"M"+ring.map(pt=>X(pt[0]).toFixed(1)+","+Y(pt[1]).toFixed(1)).join(" L")+" Z").join(" ")).join(" ");
      const disp = (DATA.dengue.departamentos.find(x=>normName(x.name)===normName(f.properties.NOMBDEP))||{}).name || f.properties.NOMBDEP;
      const tip = isRate ? `${disp}: ${fmtES(rec.rate, 1)} por 100 mil hab. (${fmtES(rec.cases, 0)} casos)` : `${disp}: ${fmtES(rec.cases, 0)} casos`;
      return `<path d="${d}" fill="${fill}" stroke="var(--surface)" stroke-width="0.9" onclick="dengueMapPick('${disp.replace(/'/g,"")}')"><title>${tip}</title></path>`;
    }).join("");
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:340px;height:auto;display:block;margin:0 auto" role="img" aria-label="Mapa del Perú con dengue por departamento">${paths}</svg>`;
    const leg = document.getElementById("dengueMapLegend");
    if(leg){
      const bins = isRate
        ? [["#e2e8f0","0"],["#fde9c8","< 10"],["#f6c88f","10–49"],["#e89a5f","50–199"],["#c65a35","200–749"],["#8f2f1d","750+ /100k"]]
        : [["#e2e8f0","0"],["#fde9c8","1–99"],["#f6c88f","100–499"],["#e89a5f","500–1.999"],["#c65a35","2.000–9.999"],["#8f2f1d","10.000+"]];
      leg.innerHTML = bins.map(([c,l])=>`<span class="map-chip"><i style="background:${c}"></i>${l}</span>`).join("");
    }
  };
  if(peruGeo){ draw(); return; }
  fetch("data/peru_departamentos.geojson").then(r=>r.json()).then(g=>{ peruGeo=g; draw(); }).catch(()=>{ el.innerHTML = `<p class="small">Mapa no disponible en este momento.</p>`; });
}

function dengueMapPick(name){
  const cases = dengueCasesFor(name, dengueWindow);
  const rate = dengueRateFor(name, dengueWindow);
  const pop = PERU_POP_2026[name];
  const det = document.getElementById("dengueMapDetail");
  if(!det) return;
  if(dengueMetric === "rate" && rate !== null){
    det.innerHTML = `<b>${name}:</b> ${fmtES(rate, 1)} por cada 100 mil hab. (${fmtES(cases, 0)} casos · pob. ref. ${fmtInt(pop)}) · ${DENGUE_WINDOWS[dengueWindow]?.label || ""}.`;
  } else {
    det.innerHTML = `<b>${name}:</b> ${fmtES(cases, 0)} casos${rate !== null ? ` (${fmtES(rate, 1)} por 100 mil hab.)` : ""} · ${DENGUE_WINDOWS[dengueWindow]?.label || ""}.`;
  }
}

/* ===== Radar, Satélite GOES-19, Windy y Visor Ampliado ===== */
function showMediaTab(which){
  const isPiura = RAIN_DEPT==="Piura";
  if(which==="radar" && !isPiura) which = "goes";
  ACTIVE_MEDIA_TAB = which;
  const map = {radar:["tabMediaRadar","radarCard"], goes:["tabMediaGoes","goesCard"], windy:["tabMediaWindy","windyPanel"]};
  Object.entries(map).forEach(([k,[tId,pId]])=>{
    const tb = document.getElementById(tId), pn = document.getElementById(pId);
    if(tb) tb.classList.toggle("active", k===which);
    if(pn) pn.classList.toggle("active", k===which);
  });
  const rv = document.getElementById("radarFastVideo");
  const gv = document.getElementById("goesVideo");
  if(which!=="radar" && rv) rv.pause();
  if(which!=="goes" && gv) gv.pause();
  if(which==="windy"){
    const fr = document.getElementById("windyFrame");
    if(fr && !fr.getAttribute("src") && fr.dataset.src) fr.setAttribute("src", fr.dataset.src);
  }
}

function showRadar(which){
  const rf = document.getElementById("radarFast"), rs = document.getElementById("radarStill");
  if(rf) rf.style.display = which==="fast" ? "" : "none";
  if(rs) rs.style.display = which==="still" ? "" : "none";
  const bf = document.getElementById("btnRadarFast"), bs = document.getElementById("btnRadarStill");
  if(bf) bf.classList.toggle("active", which==="fast");
  if(bs) bs.classList.toggle("active", which==="still");
  const vid = document.getElementById("radarFastVideo");
  const img = document.getElementById("radarFastImg");
  if(which==="fast"){
    const mp4Stamp = DATA.radar_mp4_updated;
    if(mp4Stamp && vid){
      vid.style.display = "block";
      if(img) img.style.display = "none";
      const want = "https://raw.githubusercontent.com/renzo1001/meteopiura/media/assets/radar-3h-rapido.mp4?v=" + encodeURIComponent(mp4Stamp);
      if(vid.dataset.src !== want){
        vid.src = want;
        vid.dataset.src = want;
        vid.onerror = ()=>{
          vid.style.display = "none";
          if(img){ img.style.display = "block"; img.src = "https://ecrmm.udep.edu.pe/Radar/src/lluvia_3h/3h.gif"; }
        };
      }
      vid.play().catch(()=>{});
    } else if(img){
      if(vid) vid.style.display = "none";
      img.style.display = "block";
      const want = "https://ecrmm.udep.edu.pe/Radar/src/lluvia_3h/3h.gif";
      if(img.dataset.src !== want){ img.src = want; img.dataset.src = want; }
    }
  } else if(vid){
    vid.pause();
  }
  const iso = which==="fast" ? (DATA.radar_mp4_updated || DATA.radar_gif_updated) : DATA.radar_png_updated;
  const upd = document.getElementById("radarUpdated");
  if(upd) upd.textContent = which==="fast" ? ("Animación actualizada: " + (iso ? fmtTime12h(fmtPeru(iso)) + " (hora de Perú)" : "sin dato")) : "La hora exacta de la foto está escrita arriba, en la propia imagen (la que dice LT es la hora de Perú).";
}

function showGoes(which){
  const ga = document.getElementById("goesAnim"), gs = document.getElementById("goesStill");
  if(ga) ga.style.display = which==="anim" ? "" : "none";
  if(gs) gs.style.display = which==="still" ? "" : "none";
  const ba = document.getElementById("btnGoesAnim"), bs = document.getElementById("btnGoesStill");
  if(ba) ba.classList.toggle("active", which==="anim");
  if(bs) bs.classList.toggle("active", which==="still");
  const vid = document.getElementById("goesVideo");
  if(which==="anim" && vid){
    if(!vid.dataset.loaded){
      vid.src = goesBaseUrl() + "goes-costa-norte.mp4" + (GOES ? "?v=" + encodeURIComponent(GOES.image_utc) : "");
      vid.dataset.loaded = "1";
    }
    vid.play().catch(()=>{});
  } else if(vid){ vid.pause(); }
}

function openMediaLightbox(kind){
  const lb = document.getElementById("mediaLightbox");
  const body = document.getElementById("lightboxBody");
  const title = document.getElementById("lightboxTitle");
  if(!lb || !body) return;
  let html = "", t = "Vista ampliada";
  if(kind==="radar"){
    const fastOn = document.getElementById("radarFast") && document.getElementById("radarFast").style.display !== "none";
    const vid = document.getElementById("radarFastVideo");
    const imgF = document.getElementById("radarFastImg");
    const imgS = document.getElementById("radarStillImg");
    if(fastOn && vid && vid.style.display !== "none" && vid.src){
      t = "Radar UDEP — Animación 3 h (resolución completa)";
      html = `<video src="${vid.src}" controls autoplay loop muted playsinline></video>`;
    } else if(fastOn && imgF && imgF.src){
      t = "Radar UDEP — Animación 3 h (resolución completa)";
      html = `<img src="${imgF.src}" alt="Radar UDEP animación">`;
    } else if(imgS){
      t = "Radar UDEP — Foto actual (resolución completa)";
      html = `<img src="${imgS.src}" alt="Radar UDEP foto actual">`;
    }
  } else {
    const animOn = document.getElementById("goesAnim") && document.getElementById("goesAnim").style.display !== "none";
    const vid = document.getElementById("goesVideo");
    const imgS = document.getElementById("goesStillImg");
    if(animOn && vid && vid.src){
      t = "Satélite GOES-19 — Animación 3 h (resolución completa)";
      html = `<video src="${vid.src}" controls autoplay loop muted playsinline></video>`;
    } else if(imgS){
      t = "Satélite GOES-19 — Foto actual (resolución completa)";
      html = `<img src="${imgS.src}" alt="Satélite GOES-19 foto actual">`;
    }
  }
  if(!html) return;
  if(title) title.textContent = t;
  body.innerHTML = html;
  lb.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeMediaLightbox(){
  const lb = document.getElementById("mediaLightbox");
  const body = document.getElementById("lightboxBody");
  if(lb) lb.classList.remove("open");
  if(body) body.innerHTML = "";
  document.body.style.overflow = "";
}

/* ===== Descarga y compartir animaciones MP4 (Radar UDEP y Satélite GOES-19) =====
   Descarga el archivo MP4 original de la fuente (sin añadir logos propios). */
const MEDIA_VIDEO_CACHE = new Map();

function mediaVideoMeta(kind){
  if(kind === "goes"){
    const v = GOES && GOES.image_utc ? "?v=" + encodeURIComponent(GOES.image_utc) : "";
    const hh = GOES && GOES.image_peru ? String(GOES.image_peru).slice(11, 16) : "";
    return {
      url: goesBaseUrl() + "goes-costa-norte.mp4" + v,
      filename: "satelite-goes19-costa-norte-3h.mp4",
      title: "Satélite GOES-19 — Animación 3 h (SENAMHI)",
      text: `Animación satelital GOES-19 (últimas 3 h${hh ? ", " + hh + " Perú" : ""}) · Fuente: SENAMHI / NOAA. Consulta en vivo: https://meteopiura.pages.dev`,
      statusId: "goesShareStatus"
    };
  }
  const v = DATA.radar_mp4_updated ? "?v=" + encodeURIComponent(DATA.radar_mp4_updated) : "";
  const hh = DATA.radar_mp4_updated ? fmtPeru(DATA.radar_mp4_updated) : "";
  return {
    url: "https://raw.githubusercontent.com/renzo1001/meteopiura/media/assets/radar-3h-rapido.mp4" + v,
    filename: "radar-lluvia-udep-3h.mp4",
    title: "Radar de lluvia UDEP — Animación 3 h",
    text: `Animación del radar de lluvia de Piura (últimas 3 h${hh ? ", " + hh : ""}) · Fuente: UDEP / ECRMM. Consulta en vivo: https://meteopiura.pages.dev`,
    statusId: "radarShareStatus"
  };
}

function setMediaShareStatus(id, msg){
  const el = document.getElementById(id);
  if(!el) return;
  if(!msg){ el.style.display = "none"; el.textContent = ""; return; }
  el.textContent = msg;
  el.style.display = "";
}

async function fetchMediaVideoBlob(url){
  if(MEDIA_VIDEO_CACHE.has(url)) return MEDIA_VIDEO_CACHE.get(url);
  const resp = await fetch(url, {cache:"no-store"});
  if(!resp.ok) throw new Error("HTTP " + resp.status);
  const buf = await resp.arrayBuffer();
  const blob = new Blob([buf], {type:"video/mp4"});
  MEDIA_VIDEO_CACHE.set(url, blob);
  return blob;
}

function triggerBlobDownload(blob, filename){
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(objUrl), 6000);
}

async function downloadMediaVideo(kind, btn){
  const meta = mediaVideoMeta(kind);
  const orig = btn ? btn.innerHTML : "";
  if(btn){ btn.disabled = true; btn.textContent = "Descargando…"; }
  setMediaShareStatus(meta.statusId, "");
  try{
    const blob = await fetchMediaVideoBlob(meta.url);
    triggerBlobDownload(blob, meta.filename);
    setMediaShareStatus(meta.statusId, `Video descargado (${meta.filename}).`);
  }catch(e){
    setMediaShareStatus(meta.statusId, "No se pudo descargar el video ahora. Revisa tu conexión e inténtalo nuevamente.");
  }finally{
    if(btn){ btn.disabled = false; btn.innerHTML = orig; }
  }
}

async function shareMediaVideo(kind, btn){
  const meta = mediaVideoMeta(kind);
  const orig = btn ? btn.innerHTML : "";
  if(btn){ btn.disabled = true; btn.textContent = "Preparando video…"; }
  setMediaShareStatus(meta.statusId, "");
  try{
    const blob = await fetchMediaVideoBlob(meta.url);
    if(navigator.share && navigator.canShare){
      const file = new File([blob], meta.filename, {type:"video/mp4"});
      if(navigator.canShare({files:[file]})){
        await navigator.share({title: meta.title, text: meta.text, files:[file]});
        return;
      }
    }
    triggerBlobDownload(blob, meta.filename);
    setMediaShareStatus(meta.statusId, `Video MP4 descargado (${meta.filename}): ya puedes compartirlo en WhatsApp, Instagram o Facebook.`);
  }catch(e){
    if(e && e.name === "AbortError") return;
    setMediaShareStatus(meta.statusId, "No se pudo preparar el video ahora. Intenta usar «Descargar video (MP4)».");
  }finally{
    if(btn){ btn.disabled = false; btn.innerHTML = orig; }
  }
}

/* ===== Navegación, selectores de ubicación y enlaces WhatsApp ===== */
function syncLocBar(view){
  const v = view || CURRENT_VIEW || "lluvia";
  const bar = document.getElementById("locBar");
  const deptSel = document.getElementById("globalDeptSel");
  const provWrap = document.getElementById("globalProvWrap");
  const provSel = document.getElementById("globalProvSel");
  if(!bar) return;
  if(v === "fuentes"){ bar.style.display = "none"; return; }
  bar.style.display = "";
  if(deptSel) deptSel.value = GLOBAL_DEPT;
  const provSourceId = v==="lluvia" ? "rainProv" : (v==="temperatura" ? "tempProv" : (v==="pronostico" ? "forecastProv" : null));
  if(!provSourceId){
    bar.classList.add("dept-only");
    if(provWrap) provWrap.style.display = "none";
    return;
  }
  bar.classList.remove("dept-only");
  if(provWrap) provWrap.style.display = "";
  const src = document.getElementById(provSourceId);
  if(src && provSel){
    provSel.innerHTML = src.innerHTML;
    provSel.value = src.value;
  }
}

function onGlobalDeptBar(dept){ setGlobalDept(dept); }

function onGlobalProvBar(prov){
  const v = CURRENT_VIEW || "lluvia";
  const trySync = (selId, fn) => {
    const s = document.getElementById(selId);
    if(s && [...s.options].some(o=>o.value===prov)){ s.value = prov; fn(prov); }
  };
  if(v==="lluvia"){ showRainProv(prov); trySync("tempProv", showTempProv); trySync("forecastProv", changeForecastProv); }
  else if(v==="temperatura"){ showTempProv(prov); trySync("rainProv", showRainProv); trySync("forecastProv", changeForecastProv); }
  else if(v==="pronostico"){ changeForecastProv(prov); trySync("rainProv", showRainProv); trySync("tempProv", showTempProv); }
  syncLocBar(v);
}

function setGlobalDept(name){
  if(!DEPT_MAP[name]) return;
  GLOBAL_DEPT = name;
  const m = DEPT_MAP[name];
  const setSel = (id,v)=>{ const el=document.getElementById(id); if(el) el.value=v; };
  setSel("rainDept", m.rain); setSel("tempDept", m.temp); setSel("riverDept", m.river); setSel("forecastDept", m.forecast); setSel("globalDeptSel", name);
  showRainDept(m.rain); showTempDept(m.temp); showDept(m.river); changeForecastDept(m.forecast);
  savePrefs();
  renderTrafficLight(); renderDengueCompare(); updateShareDengue();
  syncLocBar();
}

function fillRainProv(){
  const hasAccent = s => /[\u00C0-\u017F]/.test(s);
  const map = new Map();
  const add = loc => { const pr = provOf(loc); if(!pr || isJunkGeo(pr)) return; const k = normProv(pr); const cur = map.get(k); if(!cur || (!hasAccent(cur) && hasAccent(pr))) map.set(k, pr); };
  if(RAIN_DEPT==="Piura") STATION_ORDER.filter(k=>DATA.rain[k]).forEach(k=>add(DATA.rain[k].loc));
  (DATA.senamhi && DATA.senamhi.stations ? DATA.senamhi.stations : []).filter(s=>s.dept===RAIN_DEPT && !isJunkGeo(s.name)).forEach(s=>add(s.loc));
  ((DATA.senamhi_now||{}).points||[]).filter(p=>p.dept===RAIN_DEPT).forEach(p=>add((FORECAST_ZONES[p.zone]||{}).loc));
  if(!RAIN_PROV || isJunkGeo(RAIN_PROV) || !map.has(RAIN_PROV)) RAIN_PROV = pickDefault(map, normProv(RAIN_DEPT));
  const sel = document.getElementById("rainProv");
  if(sel) sel.innerHTML = [...map.entries()].sort((a,b)=>a[1].localeCompare(b[1],"es")).map(([k,v])=>`<option value="${k}"${k===RAIN_PROV?" selected":""}>${v}</option>`).join("");
  syncLocBar();
}

function showRainProv(v){
  RAIN_PROV = v;
  const sel = document.getElementById("rainProv"); if(sel) sel.value = v;
  savePrefs();
  renderRain();
  syncLocBar();
}

function showRainDept(d){
  RAIN_DEPT = d;
  const isPiura = d==="Piura";
  const udepNote = document.getElementById("rainDataUdep");
  if(udepNote) udepNote.style.display = isPiura ? "" : "none";
  const tabRadar = document.getElementById("tabMediaRadar");
  if(tabRadar) tabRadar.style.display = isPiura ? "" : "none";
  showMediaTab(isPiura ? (ACTIVE_MEDIA_TAB || "radar") : (ACTIVE_MEDIA_TAB==="windy" ? "windy" : "goes"));
  fillRainProv();
  renderRain();
  renderMetar();
}

function fillTempProv(){
  const hasAccent = s => /[\u00C0-\u017F]/.test(s);
  const map = new Map();
  const add = pr => { if(!pr) return; const k = normProv(pr); const cur = map.get(k); if(!cur || (!hasAccent(cur) && hasAccent(pr))) map.set(k, pr); };
  if(TEMP_DEPT==="piura"){
    STATION_ORDER.filter(k=>DATA.temp[k]).forEach(k=>add(provOf(DATA.temp[k].loc)));
    senamhiTempCards().filter(s=>s.dept.toLowerCase()===TEMP_DEPT).forEach(s=>add(provOf(s.loc)));
  } else if(TEMP_DEPT==="tumbes") add("Tumbes");
  else if(TEMP_DEPT==="lambayeque") add("Chiclayo");
  if(!TEMP_PROV || !map.has(TEMP_PROV)) TEMP_PROV = pickDefault(map, TEMP_DEPT);
  const sel = document.getElementById("tempProv");
  if(sel) sel.innerHTML = [...map.entries()].sort((a,b)=>a[1].localeCompare(b[1],"es")).map(([k,v])=>`<option value="${k}"${k===TEMP_PROV?" selected":""}>${v}</option>`).join("");
  syncLocBar();
}

function showTempProv(v){
  TEMP_PROV = v;
  const sel = document.getElementById("tempProv"); if(sel) sel.value = v;
  savePrefs();
  renderTemp();
  syncLocBar();
}

function showTempDept(d){
  TEMP_DEPT = {Piura:"piura", Tumbes:"tumbes", Lambayeque:"lambayeque"}[d] || d;
  const udep = document.getElementById("tempUdepBlock");
  const air = document.getElementById("tempAirportBlock");
  if(TEMP_DEPT==="piura"){ if(udep) udep.style.display=""; if(air) air.style.display="none"; }
  else { if(udep) udep.style.display="none"; if(air) air.style.display=""; renderAirportTemp(TEMP_DEPT); }
  fillTempProv();
  renderTemp();
}

function fillForecastProv(){
  const hasAccent = s => /[\u00C0-\u017F]/.test(s);
  const map = new Map();
  Object.keys(FORECAST_ZONES).filter(k=>FORECAST_ZONES[k].dept===FORECAST_DEPT).forEach(k=>{
    const pr = provOf(FORECAST_ZONES[k].loc); if(!pr) return;
    const key = normProv(pr); const cur = map.get(key);
    if(!cur || (!hasAccent(cur) && hasAccent(pr))) map.set(key, pr);
  });
  if(!FORECAST_PROV || !map.has(FORECAST_PROV)) FORECAST_PROV = pickDefault(map, normProv(FORECAST_DEPT));
  const sel = document.getElementById("forecastProv");
  if(sel) sel.innerHTML = [...map.entries()].sort((a,b)=>a[1].localeCompare(b[1],"es")).map(([k,v])=>`<option value="${k}"${k===FORECAST_PROV?" selected":""}>${v}</option>`).join("");
  syncLocBar();
}

function renderForecastProvince(){
  const zones = Object.keys(FORECAST_ZONES).filter(k=>FORECAST_ZONES[k].dept===FORECAST_DEPT && normProv(provOf(FORECAST_ZONES[k].loc))===FORECAST_PROV);
  if(zones.length) FORECAST_ZONE = zones[0];
  renderForecast();
  zones.forEach(fetchForecastZone);
}

function changeForecastProv(prov){
  FORECAST_PROV = prov;
  const sel = document.getElementById("forecastProv"); if(sel) sel.value = prov;
  savePrefs();
  renderForecastProvince();
  syncLocBar();
}

function changeForecastDept(dept){
  FORECAST_DEPT = dept;
  fillForecastProv();
  renderForecastProvince();
}

function showDept(d){
  const code = {Piura:"piura", Tumbes:"tumb", Lambayeque:"lamb"}[d] || d;
  RIVER_MAP_FILTER = "all";
  applyRiverBasinFilter(code);
  document.querySelectorAll("#view-rios .alert-dept").forEach(p=>{ p.style.display = p.dataset.dept===code ? "" : "none"; });
  applyRiverAlertBoxColor(code);
  updateShare();
  if(typeof refreshRiverMapIfVisible==="function") refreshRiverMapIfVisible();
}

function showView(v){
  const jumpLegal = (v === "legal");
  const target = jumpLegal ? "fuentes" : v;
  CURRENT_VIEW = target;
  document.querySelectorAll(".view").forEach(s=>s.classList.remove("active"));
  const sec = document.getElementById("view-"+target);
  if(sec) sec.classList.add("active");
  document.querySelectorAll("nav.tabs button").forEach(b=>{ b.classList.toggle("active", b.dataset.view===target); if(b.dataset.view===target) b.setAttribute("aria-current","page"); else b.removeAttribute("aria-current"); });
  const hero = document.getElementById("mpHero");
  if(hero) hero.classList.toggle("is-compact", target !== "lluvia");
  syncLocBar(target);
  if(jumpLegal){
    setTimeout(()=>{ const lg = document.getElementById("aviso-legal"); if(lg) lg.scrollIntoView({behavior:"smooth", block:"start"}); }, 40);
  } else {
    window.scrollTo({top:0});
  }
  if(target==="rios" && typeof maybeRenderRiverMap==="function") maybeRenderRiverMap();
  if(target==="dengue" && dengueLastRows) renderDengueMap(dengueLastRows);
}

/* ===== Texto de resumen para compartir enlace / WhatsApp ===== */
function setWa(id, msg){ const a=document.getElementById(id); if(a) a.href="https://wa.me/?text="+encodeURIComponent(msg); }

function buildShareText(mode){
  const nowStr = (typeof fechaHoraPeru12h === "function") ? fechaHoraPeru12h() : fechaHoraPeru();
  const fmtT = s => (typeof fmtTime12h === "function") ? fmtTime12h(s) : s;
  const prefix = "MeteoPiura (no oficial) — " + nowStr + " (hora Perú). ";
  const suffix = " https://meteopiura.pages.dev";
  if(mode === "reservoir"){
    if(typeof buildReservoirCardData === "function"){
      const rd = buildReservoirCardData();
      if(rd){
        if(rd.kind === "piura-both" && rd.items){
          const parts = rd.items.map(it => `${it.name}: ${it.val} (${it.pctStr}${it.deltaShort ? ", " + it.deltaShort : ""})`);
          return prefix + `Reservorios de Piura — ${parts.join("; ")}. Total: ${rd.totalStr}.` + suffix;
        }
        if(rd.kind === "poechos-release" && rd.station){
          const st = rd.station;
          const arrow = st.trend && st.trend.dir ? ({up:"▲ subió", down:"▼ bajó", flat:"▸ igual"}[st.trend.dir] || "") : "";
          return prefix + `Salida de Poechos (agua liberada): ${st.val}${arrow ? " (" + arrow + ")" : ""} · ${st.whenLabel}.` + suffix;
        }
        return prefix + `${rd.name} (${rd.loc}): ${rd.val} (${rd.pctStr})${rd.deltaShort ? " · " + rd.deltaShort : ""} · ${rd.dateStr}.` + suffix;
      }
    }
    return prefix + "Estado de los reservorios en el norte del Perú." + suffix;
  }
  if(mode === "rain-card"){
    if(typeof buildRainCardData === "function"){
      const rc = buildRainCardData();
      if(rc){
        return prefix + `Lluvia en ${rc.title}${rc.loc ? " (" + rc.loc + ")" : ""}: ${rc.mainVal} (${rc.mainSub}) · ${rc.statusLabel}${rc.whenLabel ? " · " + rc.whenLabel : ""}.` + suffix;
      }
    }
    return prefix + "Monitoreo de lluvia en vivo." + suffix;
  }
  if(mode === "temp-card"){
    if(typeof buildTempCardData === "function"){
      const tc = buildTempCardData();
      if(tc){
        return prefix + `Temperatura en ${tc.title}${tc.loc ? " (" + tc.loc + ")" : ""}: ${tc.val}${tc.condLabel ? " (" + tc.condLabel + ")" : ""} · Humedad ${tc.hum} · Viento ${tc.wind} · ${tc.whenLabel}.` + suffix;
      }
    }
    return prefix + "Temperatura actual en el norte del Perú." + suffix;
  }
  if(mode === "river-station"){
    if(typeof buildRiverStationData === "function"){
      const st = buildRiverStationData();
      if(st){
        const arrow = st.trend && st.trend.dir ? ({up:"▲ subió", down:"▼ bajó", flat:"▸ igual"}[st.trend.dir] || "") : "";
        const loc = st.loc ? ` (${st.loc})` : "";
        const lvTxt = st.statusLabel ? ` — ${st.statusLabel}` : "";
        return prefix + `${st.title}${loc}: ${st.val}${lvTxt}${arrow ? " (" + arrow + ")" : ""} · ${st.whenLabel}.` + suffix;
      }
    }
    return prefix + "Monitoreo de caudales en vivo." + suffix;
  }
  if(mode === "rios"){
    if(typeof buildShareCardData === "function"){
      const info = buildShareCardData("rios");
      const items = (info.kpis || []).slice(0, 4).map(k => {
        const arrow = k.trend && k.trend.dir ? ({up:"▲ subió", down:"▼ bajó", flat:"▸ igual"}[k.trend.dir] || "") : "";
        return `${k.label}: ${k.val}${arrow ? " (" + arrow + ")" : ""} [${k.sub}]`;
      });
      if(items.length){
        return prefix + info.title + ". " + items.join("; ") + "." + suffix;
      }
    }
    const sel = document.getElementById("riverDept");
    const label = sel ? sel.options[sel.selectedIndex].text : (GLOBAL_DEPT || "Piura");
    const vis = [...document.querySelectorAll("#view-rios .alert-dept")].find(p=>p.style.display!=="none");
    const txt = vis ? fmtT((vis.dataset.shareText || vis.textContent).replace(/\s+/g," ").replace(/\.([A-ZÁÉÍÓÚÑ])/g,". $1").trim()) : "";
    return prefix + (txt.toLowerCase().startsWith("hoy en ") ? txt : (label + ": " + txt)) + suffix;
  }
  if(mode === "dengue-ranking"){
    if(typeof dengueRankingData !== "function") return prefix + "Top 5 dengue en Perú." + suffix;
    const rk = dengueRankingData();
    const view = (typeof SHARE_RANKING_VIEW !== "undefined") ? SHARE_RANKING_VIEW : "ambos";
    let txt = prefix + "Top 5 dengue en Perú. Periodo: " + rk.periodLabel + ". Corte CDC-MINSA: " + rk.fecha + ". Total Perú: " + fmtInt(rk.total) + " casos (" + fmtES(rk.totalRate,1) + " por 100 mil hab.).";
    if(view !== "tasa"){
      txt += "\nTop 5 casos totales:\n" + rk.topCases.map((r,i)=>(i+1)+". "+r.name+": "+fmtInt(r.cases)).join("\n");
    }
    if(view !== "casos"){
      txt += "\nTop 5 por cada 100 mil hab.:\n" + rk.topRate.map((r,i)=>(i+1)+". "+r.name+": "+fmtES(r.rate,1)).join("\n");
    }
    return txt + suffix;
  }
  if(mode === "dengue"){
    const dg = DATA.dengue;
    if(!dg || !dg.t) return prefix + "Dengue en el norte del Perú." + suffix;
    const key = {Piura:"piura", Tumbes:"tumbes", Lambayeque:"lambayeque"}[GLOBAL_DEPT] || "piura";
    return prefix + "Dengue: " + GLOBAL_DEPT + " " + fmtInt(dg.t[key]) + " casos acumulados en 2026 (último reporte " + (dg.t.fecha||"sin fecha") + "); Perú " + fmtInt(dg.t.total) + "." + suffix;
  }
  if(mode === "pronostico"){
    const rows = DATA.forecasts && DATA.forecasts[FORECAST_ZONE];
    const z = FORECAST_ZONES[FORECAST_ZONE];
    const mm = v => (v===null||v===undefined) ? "sin dato" : fmtES(v, 1)+" mm";
    if(z && rows && rows.length){
      const f = rows[1] || rows[0];
      const cuando = rows[1] ? "mañana ("+fmtDay(f.day)+")" : "hoy ("+fmtDay(f.day)+")";
      return prefix + "Pronóstico para " + z.name + ", " + cuando + ": ECMWF " + mm(f.ecmwf) + ", GFS " + mm(f.gfs) + "." + suffix;
    }
    return prefix + "Pronóstico a 5 días para " + (z ? z.name : GLOBAL_DEPT) + "." + suffix;
  }
  // lluvia
  let body = "Consulta en vivo de lluvia y ríos en " + (RAIN_DEPT || "Piura") + ".";
  if(DATA.rain){
    if(RAIN_DEPT==="Piura"){
      const cands = STATION_ORDER.filter(k=>DATA.rain[k] && !DATA.rain[k].nodata && DATA.rain[k].h24!==null && DATA.rain[k].h24!==undefined);
      if(cands.length){
        const m = cands.map(k=>DATA.rain[k]).reduce((a,b)=>(b.h24||0)>(a.h24||0)?b:a);
        body = (m.h24||0)>0 ? "Lluvia en Piura: mayor acumulado UDEP en 24 h: "+m.name+", "+fmt(m.h24)+"." : "Lluvia en Piura: sin lluvia en estaciones UDEP en las últimas 24 h.";
      }
    } else {
      const sts = (DATA.senamhi && DATA.senamhi.stations ? DATA.senamhi.stations : []).filter(s=>s.dept===RAIN_DEPT && s.mm!==null && s.mm!==undefined);
      if(sts.length){
        const m = sts.reduce((a,b)=>(b.mm||0)>(a.mm||0)?b:a);
        body = "Lluvia en "+RAIN_DEPT+": mayor total diario "+m.name+", "+fmt(m.mm)+" ("+senamhiRainPeriodLabel()+").";
      }
    }
  }
  return prefix + body + suffix;
}

function updateShare(){ if(typeof syncShareModalLinks==="function") syncShareModalLinks(); }
function updateShareLluvia(){ if(typeof syncShareModalLinks==="function") syncShareModalLinks(); }
function updateShareDengue(){ if(typeof syncShareModalLinks==="function") syncShareModalLinks(); }
function updateSharePronostico(){ if(typeof syncShareModalLinks==="function") syncShareModalLinks(); }

/* ===== Reloj, estado de sincronización y arranque ===== */
function tickClock(){
  const now = new Date();
  const fmtD = new Intl.DateTimeFormat("es-PE",{timeZone:"America/Lima",weekday:"short",day:"numeric",month:"short"});
  const fmtT = new Intl.DateTimeFormat("es-PE",{timeZone:"America/Lima",hour:"2-digit",minute:"2-digit",hour12:false});
  const d = fmtD.format(now).replace(/[.,]/g, "");
  const ld = document.getElementById("liveDate");
  const lc = document.getElementById("liveClock");
  if(ld) ld.textContent = d.charAt(0).toUpperCase() + d.slice(1);
  if(lc) lc.textContent = fmtT.format(now);
}

function showSync(msg, warn){
  const el = document.getElementById("syncStatus"); if(!el) return;
  el.textContent = msg;
  el.style.display = "";
  el.classList.toggle("sync-warn", !!warn);
}
function hideSync(){
  const el = document.getElementById("syncStatus");
  if(el) el.style.display = "none";
}

function renderAll(){
  renderRain();
  renderTemp();
  renderMetar();
  renderRivers();
  renderDengue();
  renderForecast();
  showDept(document.getElementById("riverDept")?.value || GLOBAL_DEPT);
  showTempDept(document.getElementById("tempDept")?.value || GLOBAL_DEPT);
  showRainDept(document.getElementById("rainDept")?.value || GLOBAL_DEPT);
  renderTrafficLight();
  syncLocBar();
  if(window.STATION_MAP) renderStationMapLayer();
}

function initApp(){
  initTheme();
  hydrateFromCache();
  loadPrefs();
  if(GOES && GOES.image_utc) applyGoes(GOES);
  tickClock();
  setInterval(tickClock, 30000);
  setInterval(()=>{ if(!document.hidden) renderTrafficLight(); }, 600000);

  renderAll();
  showRadar("still");
  fillForecastProv();
  renderForecastProvince();
  bindInteractiveCharts();
  bindStationMapControls();

  document.addEventListener("keydown", e=>{
    if(e.key === "Escape"){ closeMediaLightbox(); closeShareCard(); }
  });

  showSync("Actualizando datos en vivo…");
  fetchDataJSON();
  fetchRivers();
  fetchIntensity();
  fetchGoes();
  fetchDengueJSON();
  fetchAvisos();
  fetchNino();
  fetchUdepLive();
  fetchForecastZone(FORECAST_ZONE || "piura");
}

/* Funcionamiento sin señal: guarda la web en el dispositivo (sw.js) */
if("serviceWorker" in navigator && location.protocol==="https:") window.addEventListener("load", ()=>{ navigator.serviceWorker.register("sw.js").catch(()=>{}); });

if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", initApp);
else initApp();
