/* MeteoPiura 2.0 — Capa de datos, reglas de negocio y sincronización en paralelo
   Lee en paralelo desde raw.githubusercontent.com (data.json, rivers.json,
   intensity.json, goes.json, dengue.json) con respaldo offline en SNAPSHOT y
   caché localStorage. Cero dependencias externas, 100 % estático. */

const SNAPSHOT = {
  updated: "29 dic 2026, 11:10–11:30 en Perú",
  radar_gif_updated: "2026-12-28T16:30:40+00:00",  // hora UTC de la última actualización del GIF de 3 h (UDEP)
  radar_png_updated: "2026-12-28T16:40:20+00:00",  // hora UTC de la última actualización de la foto actual (UDEP)
  rain: {
    chavez:     {name:"Chávez", loc:"Chulucanas, Morropón", h6:20.0, h24:36.8, d7:363.2, d30:663.0},
    paita:      {name:"Paita", loc:"Paita, Paita", h6:null, h24:null, d7:null, d30:null, nodata:true},
    morropon:   {name:"Morropón", loc:"Morropón, Morropón", h6:0.0, h24:24.6, d7:407.4, d30:431.8},
    negritos:   {name:"Negritos", loc:"La Brea, Talara", h6:13.6, h24:39.4, d7:221.8, d30:401.4},
    huancabamba:{name:"Huancabamba", loc:"Huancabamba, Huancabamba", h6:null, h24:0.0, d7:8.4, d30:92.0},
    bayovar:    {name:"Bayóvar", loc:"Sechura, Sechura", h6:null, h24:0.0, d7:2.6, d30:159.4}
  },
  temp: {
    chavez:     {name:"Chávez", loc:"Chulucanas, Morropón", t:25.26, hum:98.8, dew:25.09, wind:0.0, rain:0.0, time:"11:30"},
    paita:      {name:"Paita", loc:"Paita, Paita", t:25.74, hum:98.8, dew:25.58, wind:null, rain:null, time:"11:10"},
    morropon:   {name:"Morropón", loc:"Morropón, Morropón", t:27.21, hum:90.1, dew:25.48, wind:6.01, rain:0.0, time:"11:20"},
    negritos:   {name:"Negritos", loc:"La Brea, Talara", t:26.09, hum:91.55, dew:24.64, wind:21.64, rain:0.0, time:"11:30"}
  },
  metar: [
    {city:"Piura", code:"SPUR", emoji:"🌧️", label:"Lluvia · RA", t:25, dew:24, wind:"220° a 3 kt", q:"Q1011", obs:"2026-12-29T16:00:00.000Z"},
    {city:"Tumbes", code:"SPME", emoji:"🌦️", label:"Garúa · -DZ", t:26, dew:25, wind:"100° a 3 kt", q:"Q1010", obs:"2026-12-29T16:00:00.000Z"},
    {city:"Talara", code:"SPYL", emoji:"🌦️", label:"Garúa · DZ", t:26, dew:25, wind:"130° a 10 kt", q:"Q1010", obs:"2026-12-29T16:00:00.000Z"},
    {city:"Chiclayo", code:"SPHI", emoji:"☀️", label:"Soleado · Sin lluvia", t:32, dew:22, wind:"190° a 11 kt", q:"Q1009", obs:"2026-12-29T16:00:00.000Z"}
  ],
  /* ===== DENGUE — Sala Situacional Diaria, CDC-MINSA, corte 8:00 a. m. =====
     Casos acumulados en 2026 (confirmados + probables). "t" es el último
     reporte, "t1" el reporte anterior y "t2" el anterior a ese.
     CÓMO ACTUALIZAR CADA DÍA: copia t → t1 y t1 → t2, y pon en t los datos
     del nuevo reporte (total, confirmados, probables, fallecidosConf,
     fallecidosInv, piura, libertad, lambayeque). Si un dato no está
     verificado en el reporte, pon null: se muestra "sin dato", no se inventa.
     Este bloque NO se actualiza solo con scripts/sync.py: es manual, un
     reporte por día laborable. */
  dengue: {
    t:  {fecha:"29 dic 2026", total:211492, confirmados:134471, probables:77021, fallecidosConf:335, fallecidosInv:164, piura:30659, libertad:41462, lambayeque:35970, tumbes:5054, lima:36441, limaMetro:34299},
    t1: {fecha:"28 dic 2026", total:207064, confirmados:132127, probables:74937, fallecidosConf:331, fallecidosInv:139, piura:30083, libertad:40990, lambayeque:35597, tumbes:4892, lima:34652, limaMetro:32752},
    t2: {fecha:"24 dic 2026", total:200078, confirmados:127708, probables:72370, fallecidosConf:315, fallecidosInv:116, piura:29576, libertad:39827, lambayeque:34293, tumbes:4857, lima:32189, limaMetro:30423},
    /* Lista completa de departamentos, casos acumulados 2026 (confirmados +
       probables), reporte del 29 dic 2026, corte 8:00 a. m., CDC-MINSA Sala
       Situacional Diaria. Ya ordenada de mayor a menor; la suma es 211492,
       el total nacional. Lima 36441 = DIRIS Lima Norte 16577 + Lima Sur 10264
       + Lima Centro 5744 + Lima Este 1714 + Lima Región 2142. */
    departamentos: [
      {name:"La Libertad", cases:41462}, {name:"Lima", cases:36441},
      {name:"Lambayeque", cases:35970}, {name:"Piura", cases:30659},
      {name:"San Martín", cases:13481}, {name:"Áncash", cases:10176},
      {name:"Loreto", cases:7407}, {name:"Ucayali", cases:6340},
      {name:"Tumbes", cases:5054}, {name:"Madre de Dios", cases:4503},
      {name:"Amazonas", cases:4165}, {name:"Junín", cases:3838},
      {name:"Ica", cases:2872}, {name:"Huánuco", cases:2603},
      {name:"Cajamarca", cases:1741}, {name:"Pasco", cases:1723},
      {name:"Callao", cases:1673}, {name:"Cusco", cases:1164},
      {name:"Ayacucho", cases:110}, {name:"Puno", cases:47},
      {name:"Arequipa", cases:31}, {name:"Apurímac", cases:28},
      {name:"Huancavelica", cases:2}, {name:"Tacna", cases:1},
      {name:"Moquegua", cases:1}
    ],
    /* Casos por semana epidemiológica SE 44–52 de 2026 (confirmados +
       probables), extraídos de la tabla semanal por departamento de la
       propia Sala Situacional Diaria (CDC-MINSA, corte 29 dic 2026 08:00).
       Cada lista tiene 9 valores en orden SE 44, 45, 46, 47, 48, 49, 50, 51, 52.
       "Lima" es el renglón departamental de la Sala (DIRIS + Lima Región).
       La SE 51 ya cerró (20–26 dic); la SE 52 está en curso (27 dic–2 ene,
       corte 29 dic 08:00) y las últimas semanas pueden subir con
       notificaciones tardías.
       Ventanas del desplegable: semana = SE 52 (en curso); 15 días =
       SE 51+52; mes = SE 49–52; 2 meses = SE 44–52; año = acumulados de
       "departamentos". La suma por departamentos cuadra con la fila
       Total de la Sala en cada semana (SE 44–52: 9743, 11309, 13319,
       15973, 19292, 21586, 22231, 11592, 251). */
    weekly: {
      "Amazonas":[69,82,104,115,138,142,171,153,1],
      "Áncash":[665,676,857,1111,1166,1191,1546,1087,26],
      "Apurímac":[0,0,0,0,0,5,4,9,0],
      "Arequipa":[0,0,0,2,2,3,14,8,2],
      "Ayacucho":[1,1,1,1,4,11,3,11,0],
      "Cajamarca":[61,59,59,101,103,232,282,205,7],
      "Callao":[27,50,55,135,243,272,323,188,5],
      "Cusco":[57,48,52,75,69,81,76,140,9],
      "Huancavelica":[0,0,0,0,0,0,1,0,0],
      "Huánuco":[139,158,165,210,209,203,220,156,3],
      "Ica":[46,61,100,198,316,504,679,345,5],
      "Junín":[128,127,138,207,284,320,379,222,1],
      "La Libertad":[2553,2888,3176,3459,3528,3768,2913,947,11],
      "Lambayeque":[2543,2802,3113,3372,3385,3096,2403,787,7],
      "Lima":[968,1305,1911,2781,4419,5998,7429,4185,97],
      "Loreto":[269,329,460,538,595,616,633,371,13],
      "Madre de Dios":[203,370,268,308,192,180,190,76,0],
      "Moquegua":[0,0,0,0,0,0,0,0,1],
      "Pasco":[96,61,84,63,64,77,68,38,0],
      "Piura":[1154,1445,1780,2126,2890,3148,3288,1777,46],
      "Puno":[1,1,0,2,8,7,8,1,0],
      "San Martín":[389,385,519,538,609,614,626,422,6],
      "Tacna":[0,0,0,0,0,0,0,1,0],
      "Tumbes":[169,247,268,293,576,630,512,228,9],
      "Ucayali":[205,214,209,338,492,488,463,235,2]
    }
  },
  /* Caudales GORE datosh, 10 dic 2026 (mapa). "prev" es el caudal de las 07h
     del informe oficial del 9 dic 2026 (CSV datos_hidrometeorologicos_2026-12-09,
     tabla GORE): null = ese informe no trae 07h para ese punto, no inventado.
     Escalas por grupo para que los baldes sean comparables: Piura 0–3600,
     Chira 0–1900, canales 0–60 m³/s. Líneas solo donde hay umbral verificado.
     "aliviadero" es el caudal del aliviadero de Poechos (m³/s) del mismo informe
     GORE: se actualiza con cada informe diario; null si no se publica. */
  /* Fecha del informe diario GORE vigente ("10 dic 2026"): la actualiza el
     control GORE en data/rivers.json con cada informe nuevo; las líneas de
     fecha de la vista Ríos se escriben desde aquí al renderizar. */
  goreReportDate: "10 dic 2026",
  aliviadero: 1800,
  /* Volumen guardado en Poechos (MMC) por día, del informe diario GORE
     (columna VOLUMEN): para el gráfico de la presa. Se actualiza con cada
     informe nuevo, igual que `daily` de los ríos. */
  poechosDaily: [["8 dic",86],["9 dic",89.1],["10 dic",81.6],["11 dic",96.1],["12 dic",70],["13 dic",67.8],["14 dic",69.5]],
  /* Último boletín PECHP de Poechos (11 dic 2026): tercera fuente de volumen
     y aliviadero, junto a GORE y SENAMHI; vale la más reciente. */
  poechosPechp: {volume:96.1, cota:96.2, time:"11 dic, 06:00", inflow:3011.195, outflow:1900.084, spillway:1800, riverOut:100, canals:0.084},
  sanLorenzoDaily: [["8 dic",153.2],["9 dic",154],["10 dic",152.6],["11 dic",151.4],["12 dic",149.161],["13 dic",146.432],["14 dic",144.5]],
  tinajonesDaily: [["8 dic",177.7],["9 dic",180.6],["10 dic",184.7],["11 dic",188.9],["12 dic",190.9],["13 dic",193.76],["14 dic",195.3]],
  /* Agua liberada por Poechos (m³/s, promedio diario): columna TOTAL SALIDA
     del informe diario GORE. Para el gráfico de salidas de la presa. */
  poechosReleased: [["4 dic",647.83],["5 dic",876.94],["6 dic",1605.72],["7 dic",1659.49],["8 dic",555.87],["9 dic",1548.08],["10 dic",1647.24]],
  riversUpdated: "14 dic 2026, 13:04",
  rivers: [
    {group:"piura", name:"E.H. Salitral", value:1.27, prev:null, scale:6, unit:"m", lines:[{v:3.5,k:"y",l:"Amarillo 3,50 m"},{v:4,k:"o",l:"Naranja 4,00 m"},{v:4.5,k:"r",l:"Rojo 4,50 m"}], explain:"Mide el NIVEL del río Piura en Salitral, en metros, no el caudal. Cuenca alta del Piura.", src:"phisis", date:"10 dic 2026, 13:00, PHISIS / SENAMHI.", daily:[["9 dic",1.31],["10 dic",1.27]]},
    {group:"piura", name:"E.H. Bigote (Hacienda Barrios)", value:377.32, prev:null, scale:850, lines:[{v:160,k:"y",l:"Amarillo 160"},{v:300,k:"o",l:"Naranja 300"},{v:350,k:"r",l:"Rojo 350"}], explain:"Mide el caudal del río Bigote, afluente del río Piura en la cuenca media. Avisa si viene crecida por ese afluente.", src:"phisis", date:"28 dic 2026, 04:00, PHISIS / SENAMHI.", series:[["27 dic, 05:00",52.7],["27 dic, 06:00",49.32],["27 dic, 07:00",46.13],["27 dic, 08:00",43.11],["27 dic, 09:00",41.67],["27 dic, 10:00",38.9],["27 dic, 11:00",37.58],["27 dic, 12:00",36.29],["27 dic, 13:00",35.04],["27 dic, 14:00",33.83],["27 dic, 15:00",33.83],["27 dic, 16:00",37.58],["27 dic, 17:00",147.87],["27 dic, 18:00",114.32],["27 dic, 19:00",72.65],["27 dic, 20:00",56.26],["27 dic, 21:00",68.22],["27 dic, 22:00",72.65],["27 dic, 23:00",66.09],["28 dic, 00:00",66.09],["28 dic, 01:00",68.22],["28 dic, 02:00",74.96],["28 dic, 03:00",184.33],["28 dic, 04:00",377.32]]},
    {group:"piura", name:"E.H. Ñacara", value:358.45, prev:434.2, scale:1650, lines:[{v:647,k:"y",l:"Amarillo 647"},{v:830,k:"o",l:"Naranja 830"},{v:1100,k:"r",l:"Rojo 1.100"}], explain:"Mide el Piura entre Tambogrande y la ciudad. Confirma si la crecida sigue subiendo.", phisis:{value:244.01,time:"10 dic, 13:00"}, series:[["9 dic, 14:00",278.26],["9 dic, 15:00",274.17],["9 dic, 16:00",268.06],["9 dic, 17:00",264.0],["9 dic, 18:00",261.98],["9 dic, 19:00",259.97],["9 dic, 20:00",253.95],["9 dic, 21:00",251.95],["9 dic, 22:00",268.06],["9 dic, 23:00",315.91],["10 dic, 00:00",406.61],["10 dic, 01:00",443.75],["10 dic, 02:00",429.71],["10 dic, 03:00",411.2],["10 dic, 04:00",372.66],["10 dic, 05:00",341.77],["10 dic, 06:00",307.43],["10 dic, 07:00",286.51],["10 dic, 08:00",276.21],["10 dic, 09:00",268.06],["10 dic, 10:00",257.96],["10 dic, 11:00",255.95],["10 dic, 12:00",249.96],["10 dic, 13:00",244.01]]},
    {group:"piura", name:"E.H. Tambogrande", value:658.83, prev:452.3, scale:2400, lines:[{v:760,k:"y",l:"Amarillo 760"},{v:1100,k:"o",l:"Naranja 1.100"},{v:1600,k:"r",l:"Rojo 1.600"}], explain:"Mide el río Piura aguas arriba, antes de la ciudad. Avisa con tiempo si viene una crecida.", phisis:{value:767.67,time:"10 dic, 12:00"}, series:[["9 dic, 13:00",1252.05],["9 dic, 14:00",1274.02],["9 dic, 15:00",1235.73],["9 dic, 16:00",1182.34],["9 dic, 17:00",1130.47],["9 dic, 18:00",1145.87],["9 dic, 19:00",1145.87],["9 dic, 20:00",1140.72],["9 dic, 21:00",1145.87],["9 dic, 22:00",1145.87],["9 dic, 23:00",1145.87],["10 dic, 00:00",1145.87],["10 dic, 01:00",1140.72],["10 dic, 02:00",1145.87],["10 dic, 03:00",1140.72],["10 dic, 04:00",1145.87],["10 dic, 05:00",1145.87],["10 dic, 06:00",1140.72],["10 dic, 07:00",1140.72],["10 dic, 08:00",1140.72],["10 dic, 09:00",1140.72],["10 dic, 10:00",1140.72],["10 dic, 11:00",787.73],["10 dic, 12:00",767.67]], pechp:{value:875.3,time:"10 dic, 12:00",trend:"down",level:"y"}},
    {group:"piura", name:"Pte. Eguiguren (puente rojo)", value:1091.75, prev:1187, scale:3600, lines:[{v:900,k:"y",l:"Amarillo 900"},{v:1300,k:"o",l:"Naranja 1.300"},{v:1900,k:"r",l:"Rojo 1.900"},{v:3468,k:"d",l:"Desborde 2017: 3.468"}], explain:"Punto clave en Piura ciudad. Si el caudal sube mucho, se cierran los puentes.", phisis:{value:838.81,time:"10 dic, 13:00"}, series:[["9 dic, 14:00",936.74],["9 dic, 15:00",922.25],["9 dic, 16:00",951.4],["9 dic, 17:00",912.69],["9 dic, 18:00",951.4],["9 dic, 19:00",951.4],["9 dic, 20:00",981.23],["9 dic, 21:00",961.27],["9 dic, 22:00",971.21],["9 dic, 23:00",996.41],["10 dic, 00:00",1016.92],["10 dic, 01:00",1022.1],["10 dic, 02:00",1011.76],["10 dic, 03:00",1027.29],["10 dic, 04:00",1048.27],["10 dic, 05:00",1043.0],["10 dic, 06:00",1027.29],["10 dic, 07:00",1011.76],["10 dic, 08:00",981.23],["10 dic, 09:00",991.33],["10 dic, 10:00",946.5],["10 dic, 11:00",927.06],["10 dic, 12:00",898.48],["10 dic, 13:00",838.81]]},
    {group:"piura", name:"Pte. Sánchez Cerro (PECHP)", value:null, prev:null, scale:2400, lines:[{v:900,k:"y",l:"Amarillo 900"},{v:1300,k:"o",l:"Naranja 1.300"},{v:1900,k:"r",l:"Rojo 1.900"}], explain:"Caudal del río Piura en el puente Sánchez Cerro según el parte del PECHP (vía COER Piura). Es un punto distinto del puente Eguiguren, donde mide PHISIS/SENAMHI.", pechp:{value:1011,time:"10 dic, 12:00",trend:"down",level:"y",series:[["10 dic, 12:00",1011]]}},
    {group:"chira", name:"E.H. Pte. Internacional", value:96.08, prev:142, daily:[["4 dic",99.44],["5 dic",219.58],["6 dic",89.38],["7 dic",96.66],["8 dic",287.2],["9 dic",155.75],["10 dic",96.08]], scale:1900, lines:[], explain:"Caudal del Chira que entra desde Ecuador. Es el primer aviso de lo que viene río abajo.", phisis:{value:70.97,time:"10 dic, 13:00"}, series:[["9 dic, 14:00",82.1],["9 dic, 15:00",77.85],["9 dic, 16:00",75.06],["9 dic, 17:00",82.1],["9 dic, 18:00",80.67],["9 dic, 19:00",76.45],["9 dic, 20:00",73.69],["9 dic, 21:00",72.32],["9 dic, 22:00",65.67],["9 dic, 23:00",64.37],["10 dic, 00:00",80.67],["10 dic, 01:00",75.06],["10 dic, 02:00",69.63],["10 dic, 03:00",65.67],["10 dic, 04:00",64.37],["10 dic, 05:00",61.81],["10 dic, 06:00",64.37],["10 dic, 07:00",65.67],["10 dic, 08:00",68.3],["10 dic, 09:00",null],["10 dic, 10:00",68.3],["10 dic, 11:00",66.98],["10 dic, 12:00",66.98],["10 dic, 13:00",70.97]]},
    {group:"chira", name:"Paraje Grande", value:91.03, prev:149.2, daily:[["4 dic",77.85],["5 dic",125.64],["6 dic",189.1],["7 dic",113.1],["8 dic",105.2],["9 dic",140.48],["10 dic",91.03]], scale:1900, lines:[], explain:"Mide el Chira aguas arriba, en la zona de Lancones."},
    {group:"chira", name:"Ciruelo", value:142.07, prev:171.3, daily:[["4 dic",124.9],["5 dic",237.75],["6 dic",177.2],["7 dic",131.99],["8 dic",165.3],["9 dic",193.63],["10 dic",142.07]], scale:1900, lines:[{v:600,k:"y",l:"Amarillo 600"},{v:800,k:"o",l:"Naranja 800"},{v:1000,k:"r",l:"Rojo 1.000"}], explain:"Mide el Chira antes de llegar a la presa Poechos.", phisis:{value:121.03,time:"10 dic, 13:00"}, series:[["9 dic, 14:00",156.79],["9 dic, 15:00",153.92],["9 dic, 16:00",151.06],["9 dic, 17:00",149.64],["9 dic, 18:00",146.82],["9 dic, 19:00",145.41],["9 dic, 20:00",144.01],["9 dic, 21:00",141.23],["9 dic, 22:00",141.23],["9 dic, 23:00",141.23],["10 dic, 00:00",141.23],["10 dic, 01:00",138.47],["10 dic, 02:00",137.09],["10 dic, 03:00",137.09],["10 dic, 04:00",134.36],["10 dic, 05:00",131.65],["10 dic, 06:00",130.31],["10 dic, 07:00",127.63],["10 dic, 08:00",126.3],["10 dic, 09:00",124.97],["10 dic, 10:00",124.97],["10 dic, 11:00",122.34],["10 dic, 12:00",122.34],["10 dic, 13:00",121.03]]},
    {group:"chira", name:"E.H. Alamor", value:105.93, prev:null, scale:600, lines:[{v:205,k:"y",l:"Amarillo 205"},{v:310,k:"o",l:"Naranja 310"},{v:423,k:"r",l:"Rojo 423"}], explain:"Mide el caudal del río Alamor, afluente del río Chira. Avisa si viene crecida por el afluente.", src:"phisis", date:"10 dic 2026, 13:00, PHISIS / SENAMHI.", series:[["9 dic, 14:00",132.6],["9 dic, 15:00",127.36],["9 dic, 16:00",123.08],["9 dic, 17:00",120.55],["9 dic, 18:00",117.21],["9 dic, 19:00",114.74],["9 dic, 20:00",112.3],["9 dic, 21:00",110.69],["9 dic, 22:00",158.52],["9 dic, 23:00",306.98],["10 dic, 00:00",407.66],["10 dic, 01:00",275.01],["10 dic, 02:00",177.5],["10 dic, 03:00",144.33],["10 dic, 04:00",138.85],["10 dic, 05:00",134.37],["10 dic, 06:00",130.84],["10 dic, 07:00",125.64],["10 dic, 08:00",119.71],["10 dic, 09:00",115.56],["10 dic, 10:00",113.11],["10 dic, 11:00",110.69],["10 dic, 12:00",108.3],["10 dic, 13:00",105.93]]},
    {group:"chira", name:"E.H. La Ardilla", value:532.99, prev:1005.6, daily:[["4 dic",352.9],["5 dic",946.42],["6 dic",653.7],["7 dic",395.98],["8 dic",637.3],["9 dic",925.7],["10 dic",532.99]], scale:2700, lines:[{v:704,k:"y",l:"Amarillo 704"},{v:1083,k:"o",l:"Naranja 1.083"},{v:1798,k:"r",l:"Rojo 1.798"}], explain:"Mide el Chira ANTES de la presa Poechos. No es el mismo punto que el Río Chira de Sullana: río abajo la presa suelta agua y el caudal cambia.", phisis:{value:408.48,time:"10 dic, 13:00"}, series:[["9 dic, 14:00",543.61],["9 dic, 15:00",515.06],["9 dic, 16:00",493.13],["9 dic, 17:00",482.46],["9 dic, 18:00",477.2],["9 dic, 19:00",461.71],["9 dic, 20:00",451.62],["9 dic, 21:00",446.65],["9 dic, 22:00",537.8],["9 dic, 23:00",750.32],["10 dic, 00:00",880.92],["10 dic, 01:00",800.77],["10 dic, 02:00",641.47],["10 dic, 03:00",543.61],["10 dic, 04:00",526.32],["10 dic, 05:00",503.99],["10 dic, 06:00",493.13],["10 dic, 07:00",477.2],["10 dic, 08:00",461.71],["10 dic, 09:00",466.83],["10 dic, 10:00",461.71],["10 dic, 11:00",441.72],["10 dic, 12:00",422.46],["10 dic, 13:00",408.48]]},
    {group:"chira", name:"Entrada a Poechos", value:1560.44, prev:null, daily:[["4 dic",499.68],["5 dic",1395.46],["6 dic",1608.04],["7 dic",870.14],["8 dic",1157.72],["9 dic",1583.96],["10 dic",1560.44]], scale:1900, lines:[], explain:"Agua que entra al reservorio Poechos. Si entra mucha, la presa guarda o suelta agua.", pechp:{value:3011.195,time:"11 dic, 06:00",trend:"up",note:"Aporte horario al reservorio Poechos según el boletín PECHP; el promedio diario del GORE va debajo."}},
    {group:"chira", name:"Río Chira (Sullana)", value:2124.17, prev:2530, daily:[["4 dic",736.25],["5 dic",808.75],["6 dic",1517.5],["7 dic",1698.54],["8 dic",618.33],["9 dic",1465.83],["10 dic",2124.17]], scale:3600, lines:[], refLines:[{v:3031, l:"2017: 3.031 — alerta roja y evacuación en el Bajo Chira (referencia histórica, no umbral)", short:"Ref. histórica 2017: 3.031"}], explain:"Mide el Chira DESPUÉS de la presa Poechos, en Sullana. Es el que puede inundar campos y pueblos. Este punto no tiene umbrales oficiales de alerta. La alerta oficial del río Chira se emite en las estaciones La Ardilla y Puente Simón Rodríguez (Amotape), aguas abajo.", pechp:{value:3100,time:"11 dic, 06:00",trend:"up",note:"Salida al río Chira de la presa Sullana según el boletín PECHP; el promedio diario del GORE va debajo."}},
    {group:"chira", name:"Pte. Simón Rodríguez", value:null, prev:null, scale:1800, lines:[{v:600,k:"y",l:"Amarillo 600"},{v:1000,k:"o",l:"Naranja 1.000"},{v:1300,k:"r",l:"Rojo 1.300"}], explain:"Mide el caudal del río Chira en Amotape, aguas abajo de Sullana. Es la estación de los avisos de crecida del SENAMHI.", src:"phisis", date:"10 dic 2026, 13:00, PHISIS / SENAMHI.", phisis:{value:1269.47,time:"10 dic, 13:00"}, series:[["9 dic, 14:00",2361.49],["9 dic, 15:00",2379.42],["9 dic, 16:00",2379.42],["9 dic, 17:00",2379.42],["9 dic, 18:00",2343.66],["9 dic, 19:00",2273.42],["9 dic, 20:00",2137.97],["9 dic, 21:00",2040.66],["9 dic, 22:00",1916.44],["9 dic, 23:00",1827.28],["10 dic, 00:00",1672.43],["10 dic, 01:00",1540.89],["10 dic, 02:00",1417.73],["10 dic, 03:00",1302.53],["10 dic, 04:00",1205.35],["10 dic, 05:00",1153.91],["10 dic, 06:00",1114.03],["10 dic, 07:00",1046.88],["10 dic, 08:00",1000.92],["10 dic, 09:00",974.13],["10 dic, 10:00",991.93],["10 dic, 11:00",1028.3],["10 dic, 12:00",1133.83],["10 dic, 13:00",1269.47]]},
    {group:"chira", name:"Check 29+900", value:0.99, prev:1.15, daily:[["4 dic",48.2],["5 dic",48.57],["6 dic",41.35],["7 dic",40.65],["8 dic",12.4],["9 dic",0.81],["10 dic",0.99]], scale:1900, lines:[], explain:"Punto de control del Chira: mide cuánta agua pasa por ese tramo del río."},
    {group:"chira", name:"C.H. Curumuy", value:1.13, prev:null, daily:[["4 dic",39.5],["5 dic",41.57],["6 dic",36.52],["7 dic",35],["8 dic",13.61],["9 dic",0.3],["10 dic",1.13]], scale:1900, lines:[], explain:"Central hidroeléctrica Curumuy: agua que pasa por la central para generar electricidad."},
    {group:"canal", name:"Canal Derivación Daniel Escobar", value:null, prev:null, daily:[["4 dic",50],["5 dic",47.71],["6 dic",45],["7 dic",45],["8 dic",10.21],["9 dic",null],["10 dic",null]], scale:60, lines:[], explain:"Canal de derivación Daniel Escobar: lleva agua de Poechos hacia Curumuy (planta de agua potable de la EPS Grau e hidroeléctrica) y el riego del Medio y Bajo Piura."},
    {group:"canal", name:"Canal Norte", value:5, prev:5, daily:[["4 dic",5],["5 dic",5],["6 dic",5],["7 dic",5],["8 dic",5],["9 dic",5],["10 dic",5]], scale:60, lines:[], explain:"Canal que lleva agua hacia el norte, a los cultivos."},
    {group:"canal", name:"Miguel Checa", value:0.03, prev:0.03, daily:[["4 dic",0.03],["5 dic",0.03],["6 dic",0.03],["7 dic",0.03],["8 dic",0.03],["9 dic",0.03],["10 dic",0.03]], scale:60, lines:[], explain:"Canal pequeño que lleva agua del Chira a los cultivos."},
    {group:"canal", name:"Huaypirá", value:0.05, prev:0.05, daily:[["4 dic",0.05],["5 dic",0.05],["6 dic",0.05],["7 dic",0.05],["8 dic",0.05],["9 dic",0.05],["10 dic",0.05]], scale:60, lines:[], explain:"Canal pequeño de riego."},
    {group:"canal", name:"Canal Principal", value:null, prev:null, scale:60, lines:[], explain:"Canal principal que sale de la presa Ejidos. Lleva agua del río Piura para riego.", daily:[["4 dic",null],["5 dic",null],["6 dic",null],["7 dic",null],["8 dic",null],["9 dic",null],["10 dic",null]]},
    {group:"lamb", name:"E.H. Cirato (Chancay)", value:71.46, prev:null, scale:450, series:[["9 dic, 13:00",68.06],["9 dic, 14:00",65.83],["9 dic, 15:00",65.83],["9 dic, 16:00",66.94],["9 dic, 17:00",65.83],["9 dic, 18:00",66.94],["9 dic, 19:00",64.72],["9 dic, 20:00",65.83],["9 dic, 21:00",65.83],["9 dic, 22:00",66.94],["9 dic, 23:00",70.32],["10 dic, 00:00",71.46],["10 dic, 01:00",73.76],["10 dic, 02:00",73.76],["10 dic, 03:00",74.92],["10 dic, 04:00",78.46],["10 dic, 05:00",77.27],["10 dic, 06:00",77.27],["10 dic, 07:00",77.27],["10 dic, 08:00",74.92],["10 dic, 09:00",74.92],["10 dic, 10:00",73.76],["10 dic, 11:00",72.6],["10 dic, 12:00",71.46]], lines:[{v:173.21,k:"y",l:"Amarillo 173,21"},{v:249.29,k:"o",l:"Naranja 249,29"},{v:283.04,k:"r",l:"Rojo 283,04"}], explain:"Mide el caudal del Chancay-Lambayeque en su cuenca alta (Cajamarca), aguas arriba de Lambayeque.", src:"phisis", date:"10 dic 2026, 12:00, PHISIS / SENAMHI."},
    {group:"lamb", name:"E.H. Puchaca (La Leche)", value:2.7, prev:null, scale:6, unit:"m", lines:[{v:2.72,k:"y",l:"Amarillo 2,72 m"},{v:3.3,k:"o",l:"Naranja 3,30 m"},{v:3.7,k:"r",l:"Rojo 3,70 m"}], explain:"Mide el NIVEL del río La Leche en Puchaca, en metros, no el caudal. Llegó al rojo (3,70 m) el 2 dic a las 18:00.", src:"phisis", date:"10 dic 2026, 10:00, PHISIS / SENAMHI.", daily:[["28 nov",null],["29 nov",null],["30 nov",3.4],["1 dic",2.94],["2 dic",3.7],["3 dic",3.45],["4 dic",3.4],["5 dic",2.58],["6 dic",2.55],["7 dic",4.5],["8 dic",2.54],["9 dic",3.35],["10 dic",2.7]]},
    {group:"tumb", name:"E.H. El Tigre (río Tumbes)", value:509.48, prev:null, scale:1500, series:[["9 dic, 14:00",533.82],["9 dic, 15:00",518.77],["9 dic, 16:00",503.95],["9 dic, 17:00",492.99],["9 dic, 18:00",500.28],["9 dic, 19:00",503.95],["9 dic, 20:00",485.76],["9 dic, 21:00",478.58],["9 dic, 22:00",485.76],["9 dic, 23:00",482.16],["10 dic, 00:00",476.8],["10 dic, 01:00",513.18],["10 dic, 02:00",562.68],["10 dic, 03:00",566.59],["10 dic, 04:00",551.03],["10 dic, 05:00",547.18],["10 dic, 06:00",558.78],["10 dic, 07:00",586.36],["10 dic, 08:00",606.51],["10 dic, 09:00",614.68],["10 dic, 10:00",594.38],["10 dic, 11:00",566.59],["10 dic, 12:00",539.52],["10 dic, 13:00",509.48]], lines:[{v:600,k:"y",l:"Amarillo 600"},{v:800,k:"o",l:"Naranja 800"},{v:1000,k:"r",l:"Rojo 1.000"}], explain:"Mide el caudal del río Tumbes en El Tigre, aguas arriba de la ciudad de Tumbes. En noviembre el caudal medio fue 385,37 m³/s, muy por encima de lo normal.", src:"phisis", date:"10 dic 2026, 13:00, PHISIS / SENAMHI."},
    {group:"tumb", name:"E.H. Cabo Inga (río Tumbes)", value:476.37, prev:null, scale:1500, series:[["8 dic, 15:00",null],["8 dic, 16:00",null],["8 dic, 17:00",null],["8 dic, 18:00",368.69],["8 dic, 19:00",null],["8 dic, 20:00",null],["8 dic, 21:00",null],["8 dic, 22:00",null],["8 dic, 23:00",null],["9 dic, 00:00",null],["9 dic, 01:00",null],["9 dic, 02:00",null],["9 dic, 03:00",null],["9 dic, 04:00",null],["9 dic, 05:00",null],["9 dic, 06:00",555.66],["9 dic, 07:00",null],["9 dic, 08:00",null],["9 dic, 09:00",null],["9 dic, 10:00",512.98],["9 dic, 11:00",null],["9 dic, 12:00",null],["9 dic, 13:00",null],["9 dic, 14:00",476.37]], lines:[{v:600,k:"y",l:"Amarillo 600"},{v:800,k:"o",l:"Naranja 800"},{v:1000,k:"r",l:"Rojo 1.000"}], explain:"Mide el caudal del río Tumbes aguas abajo de El Tigre. PHISIS la publica cada 4 horas (06:00, 10:00, 14:00, 18:00).", src:"phisis", date:"9 dic 2026, 14:00, PHISIS / SENAMHI."}
  ],
  forecast: [
    {day:"Jue 3 dic", ecmwf:7.4, gfs:0.3, emax:31.7, emin:25.4, gmax:32.6, gmin:26.7},
    {day:"Vie 4 dic", ecmwf:14.7, gfs:0.8, emax:31.2, emin:24.5, gmax:32.9, gmin:26.8},
    {day:"Sáb 5 dic", ecmwf:21.3, gfs:2.5, emax:30.4, emin:24.2, gmax:31.6, gmin:26.1}
  ],
  /* Lluvia diaria del SENAMHI. En vivo viene de data.json (API del
     Observatorio, todas las estaciones que reportaron); este bloque
     manual es solo el respaldo si data.json no carga: lluvia diaria
     acumulada del 28 dic 2026, 07:00–07:00. */
  senamhi: {
    date: "28 dic 2026", period: "07:00–07:00",
    source: "SENAMHI — API Observatorio, lluvia diaria acumulada",
    api: true,
    stations: [
      {name:"Bocatoma Chipillico", dept:"Piura", loc:"Las Lomas, Piura", mm:81.2, d7:null, d30:null},
      {name:"Rica Playa", dept:"Tumbes", loc:"Pampas De Hospital, Tumbes", mm:53.3, d7:183.8, d30:545.0},
      {name:"Matapalo", dept:"Tumbes", loc:"Matapalo, Zarumilla", mm:51.5, d7:155.4, d30:null},
      {name:"San Miguel", dept:"Piura", loc:"Catacaos, Piura", mm:32.4, d7:200.1, d30:451.1},
      {name:"Chulucanas", dept:"Piura", loc:"Chulucanas, Morropon", mm:22.6, d7:380.6, d30:659.6},
      {name:"Morropon", dept:"Piura", loc:"Morropon, Morropon", mm:22.3, d7:426.3, d30:null},
      {name:"Campamento Sede", dept:"Tumbes", loc:"Tumbes, Tumbes", mm:14.4, d7:84.0, d30:286.3},
      {name:"Lagartera", dept:"Piura", loc:"Las Lomas, Piura", mm:14.3, d7:null, d30:null},
      {name:"Cañaveral", dept:"Tumbes", loc:"Casitas, Contralmirante Villar", mm:9.3, d7:55.8, d30:455.9},
      {name:"Santo Domingo", dept:"Piura", loc:"Santo Domingo, Morropon", mm:8.1, d7:null, d30:null},
      {name:"El Virrey", dept:"Lambayeque", loc:"Olmos, Lambayeque", mm:5.7, d7:227.7, d30:633.4},
      {name:"Hacienda Bigote", dept:"Piura", loc:"San Juan De Bigote, Morropon", mm:2.6, d7:300.2, d30:null},
      {name:"Malacasi", dept:"Piura", loc:"Salitral, Morropon", mm:1.7, d7:182.0, d30:null},
      {name:"Lancones", dept:"Piura", loc:"Lancones, Sullana", mm:1.1, d7:235.3, d30:null},
      {name:"Huarmaca", dept:"Piura", loc:"Huarmaca, Huancabamba", mm:0.8, d7:42.9, d30:null},
      {name:"Cayalti", dept:"Lambayeque", loc:"Cayalti, Chiclayo", mm:0.0, d7:11.5, d30:null},
      {name:"Huancabamba", dept:"Piura", loc:"Huancabamba, Huancabamba", mm:0.0, d7:34.5, d30:130.7},
      {name:"Sipan", dept:"Lambayeque", loc:"Saña, Chiclayo", mm:0.0, d7:7.9, d30:null}
    ]
  }
};

let DATA = JSON.parse(JSON.stringify(SNAPSHOT));
let INTENSITY = null;
let GOES = null;
DATA.forecasts = {piura: DATA.forecast};

/* Orden fijo de estaciones UDEP (elegido por Renzo). */
const STATION_ORDER = ["chavez","paita","morropon","negritos","huancabamba","bayovar"];

/* Ubicaciones oficiales (distrito, provincia, río) de estaciones hidrológicas, presas y aeropuertos. */
const LOC = {
  "E.H. Salitral": {d:"Salitral", p:"Morropón", rio:"Río Piura"},
  "Salitral": {d:"Salitral", p:"Morropón", rio:"Río Piura"},
  "E.H. Bigote (Hacienda Barrios)": {d:"San Juan de Bigote", p:"Morropón", rio:"Río Bigote"},
  "E.H. Tambogrande": {d:"Tambogrande", p:"Piura", rio:"Río Piura"},
  "E.H. Ñacara": {d:"Chulucanas", p:"Morropón", rio:"Río Piura"},
  "Presa Los Ejidos (PECHP)": {d:"Castilla", p:"Piura", rio:"Río Piura"},
  "Pte. Sánchez Cerro (PECHP)": {d:"Castilla", p:"Piura", rio:"Río Piura"},
  "Pte. Eguiguren (puente rojo)": {d:"Piura", p:"Piura", rio:"Río Piura"},
  "Canal Principal": {d:"Piura", p:"Piura", rio:"Río Piura"},
  "E.H. Pte. Internacional": {d:"Suyo", p:"Ayabaca", rio:"Río Chira"},
  "Paraje Grande": {d:"Montero", p:"Ayabaca", rio:"Río Quiroz"},
  "Ciruelo": {d:"Suyo", p:"Ayabaca", rio:"Río Chira"},
  "E.H. Alamor": {d:"Lancones", p:"Sullana", rio:"Río Alamor"},
  "Alamor": {d:"Lancones", p:"Sullana", rio:"Río Alamor"},
  "E.H. La Ardilla": {d:"Lancones", p:"Sullana", rio:"Río Chira"},
  "Entrada a Poechos": {d:"Lancones", p:"Sullana", rio:"Río Chira"},
  "Salida de Poechos": {d:"Lancones", p:"Sullana", rio:"Río Chira"},
  "Río Chira (Sullana)": {d:"Sullana", p:"Sullana", rio:"Río Chira"},
  "Pte. Simón Rodríguez": {d:"Amotape", p:"Paita", rio:"Río Chira"},
  "Check 29+900": {d:"", p:"", rio:"Canal Derivación Daniel Escobar"},
  "C.H. Curumuy": {d:"Piura", p:"Piura", rio:"Canal Derivación Daniel Escobar"},
  "Canal Derivación Daniel Escobar": {d:"Lancones", p:"Sullana", rio:"Río Chira"},
  "Canal Norte": {d:"Sullana", p:"Sullana", rio:"Río Chira"},
  "Miguel Checa": {d:"Lancones", p:"Sullana", rio:"Río Chira"},
  "Huaypirá": {d:"Lancones", p:"Sullana", rio:"Río Chira"},
  "E.H. Cirato (Chancay)": {d:"Catache", p:"Santa Cruz", rio:"Río Chancay-Lambayeque"},
  "E.H. Puchaca (La Leche)": {d:"Incahuasi", p:"Ferreñafe", rio:"Río La Leche"},
  "E.H. El Tigre (río Tumbes)": {d:"San Jacinto", p:"Tumbes", rio:"Río Tumbes"},
  "E.H. Cabo Inga (río Tumbes)": {d:"San Jacinto", p:"Tumbes", rio:"Río Tumbes"},
  "Presa Poechos": {d:"Lancones", p:"Sullana", rio:"Río Chira"},
  "Presa San Lorenzo": {d:"Las Lomas", p:"Piura", rio:"Río Chipillico"},
  "Presa Tinajones": {d:"Chongoyape", p:"Chiclayo", rio:"Río Chancay-Lambayeque"},
  "SPUR": {d:"Castilla", p:"Piura"},
  "SPYL": {d:"Pariñas", p:"Talara"},
  "SPME": {d:"Tumbes", p:"Tumbes"},
  "SPHI": {d:"Chiclayo", p:"Chiclayo"},
  "Piura": {d:"Piura", p:"Piura"},
  "Miraflores": {d:"Castilla", p:"Piura"},
  "Cañaveral": {d:"Casitas", p:"Contralmirante Villar"},
  "Sapillica": {d:"Sapillica", p:"Ayabaca"},
  "El Ciruelo": {d:"Suyo", p:"Ayabaca"},
  "Lancones": {d:"Lancones", p:"Sullana"},
  "Canchaque": {d:"Canchaque", p:"Huancabamba"},
  "Puerto Pizarro": {d:"Tumbes", p:"Tumbes"}
};

const FORECAST_ZONES = {
  piura:      {name:"Piura", loc:"Piura, Piura", lat:-5.19, lon:-80.63, exact:true, dept:"Piura"},
  miraflores: {name:"Miraflores", loc:"Castilla, Piura", lat:-5.1753, lon:-80.6165, exact:true, metar:"SPUR", dept:"Piura"},
  chavez:     {name:"Chulucanas", loc:"Chulucanas, Morropón", lat:-5.137359, lon:-80.305831, exact:true, dept:"Piura"},
  paita:      {name:"Paita", loc:"Paita, Paita", lat:-5.01, lon:-80.97, exact:false, dept:"Piura"},
  morropon:   {name:"Morropón", loc:"Morropón, Morropón", lat:-5.25, lon:-80.00, exact:false, dept:"Piura"},
  negritos:   {name:"Negritos", loc:"La Brea, Talara", lat:-4.654428, lon:-81.3056025, exact:false, dept:"Piura"},
  huancabamba:{name:"Huancabamba", loc:"Huancabamba, Huancabamba", lat:-5.4220777, lon:-79.5174150, exact:false, dept:"Piura"},
  bayovar:    {name:"Bayóvar", loc:"Sechura, Sechura", lat:-5.8211101, lon:-81.0382015, exact:false, dept:"Piura"},
  sullana:    {name:"Sullana", loc:"Sullana, Sullana", lat:-4.8900643, lon:-80.6873604, exact:false, metar:"SPUR", dept:"Piura"},
  talara:     {name:"Talara", loc:"Talara, Talara", lat:-4.5796872, lon:-81.2711938, exact:false, metar:"SPYL", dept:"Piura"},
  sechura:    {name:"Sechura", loc:"Sechura, Sechura", lat:-5.5575353, lon:-80.8223327, exact:false, dept:"Piura"},
  tumbes:     {name:"Tumbes", loc:"Tumbes, Tumbes", lat:-3.5707875, lon:-80.4596454, exact:false, metar:"SPME", dept:"Tumbes"},
  chiclayo:   {name:"Chiclayo", loc:"Chiclayo, Lambayeque", lat:-6.7716146, lon:-79.8387175, exact:false, metar:"SPHI", dept:"Lambayeque"}
};

/* Estado global de navegación y filtros */
let GLOBAL_DEPT = "Piura";
let RAIN_DEPT = "Piura";
let RAIN_PROV = "piura";
let TEMP_DEPT = "piura";
let TEMP_PROV = "piura";
let FORECAST_DEPT = "Piura";
let FORECAST_PROV = "piura";
let FORECAST_ZONE = "piura";
let CURRENT_VIEW = "lluvia";
let ACTIVE_MEDIA_TAB = "radar";
let hydratedFromCache = false;

const DEPT_MAP = {
  Piura:      {rain:"Piura", temp:"Piura", river:"Piura", forecast:"Piura"},
  Tumbes:     {rain:"Tumbes", temp:"Tumbes", river:"Tumbes", forecast:"Tumbes"},
  Lambayeque: {rain:"Lambayeque", temp:"Lambayeque", river:"Lambayeque", forecast:"Lambayeque"}
};

let DENGUE_WINDOWS = {
  week:     {label:"Semana en curso (SE 52 · 27 dic–2 ene, parcial)", idx:[8], intro:"Casos de la semana en curso (SE 52 · 27 dic 2026–2 ene 2027, parcial al 29 dic), confirmados + probables, ordenados de mayor a menor."},
  fortnight:{label:"Últimos 15 días (SE 51–52 · 20 dic–2 ene)", idx:[7,8], intro:"Casos de los últimos 15 días (SE 51–52 · 20 dic 2026–2 ene 2027), confirmados + probables, ordenados de mayor a menor."},
  month:    {label:"Último mes (SE 49–52 · 6 dic–2 ene)", idx:[5,6,7,8], intro:"Casos del último mes (SE 49–52 · 6 dic 2026–2 ene 2027), confirmados + probables, ordenados de mayor a menor."},
  months2:  {label:"Últimos 2 meses (SE 44–52 · 1 nov–2 ene)", idx:[0,1,2,3,4,5,6,7,8], intro:"Casos de los últimos 2 meses (SE 44–52 · 1 nov 2026–2 ene 2027), confirmados + probables, ordenados de mayor a menor."},
  year:     {label:"Último año (acumulado 2026)", idx:null, intro:"Casos acumulados en 2026, confirmados + probables, ordenados de mayor a menor. Reporte del 29 dic 2026, corte 8:00 a. m."}
};
let dengueWindow = "fortnight";
let dengueMetric = "cases"; /* "cases" | "rate" (por cada 100 mil habitantes) */
let dengueLastRows = null;
let peruGeo = null;

/* Población proyectada por departamento (INEI, series proyectadas al 2026;
   Lima incluye Lima Metropolitana y Lima Provincias sin Callao). */
const PERU_POP_2026 = {
  "Amazonas": 435200, "Áncash": 1274100, "Apurímac": 471700, "Arequipa": 1642700,
  "Ayacucho": 717300, "Cajamarca": 1551400, "Callao": 1211400, "Cusco": 1407600,
  "Huancavelica": 401400, "Huánuco": 834600, "Ica": 1005500, "Junín": 1457700,
  "La Libertad": 2090700, "Lambayeque": 1412900, "Lima": 11310000, "Loreto": 1018600,
  "Madre de Dios": 163300, "Moquegua": 208800, "Pasco": 295700, "Piura": 2177800,
  "Puno": 1374200, "San Martín": 946100, "Tacna": 390200, "Tumbes": 265100,
  "Ucayali": 574600
};
const PERU_POP_TOTAL_2026 = Object.values(PERU_POP_2026).reduce((a,b)=>a+b, 0);

function dengueRateFor(name, w){
  const cases = dengueCasesFor(name, w);
  const pop = PERU_POP_2026[name];
  if(!pop) return null;
  return cases / pop * 100000;
}

/* ===== Formateadores y utilidades geográficas ===== */
const MESES_CORTOS = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
const WIND_DIRS = ["norte","noreste","este","sureste","sur","suroeste","oeste","noroeste"];
const TL_LEVELS = {g:["🟢","Normal"], y:["🟡","Vigilancia"], o:["🟠","Peligro"], r:["🔴","Alerta alta"]};
const TL_RANK = {g:0, y:1, o:2, r:3};

function fmtES(n, dec){
  if(n===null||n===undefined||!isFinite(n)) return "sin dato";
  const d = (dec===undefined||dec===null) ? 2 : dec;
  const fixed = Number(n).toFixed(d);
  const parts = fixed.split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return parts.length > 1 ? parts[0] + "," + parts[1] : parts[0];
}
const fmt = v => (v===null||v===undefined) ? "sin dato" : fmtES(v, 1) + " mm";
const fmtSen = v => (v===null||v===undefined) ? "sin reportar" : fmt(v);
const fmtH = v => fmtES(v, 1);
/* Caudales sin decimales innecesarios: 1.999 · 65,3 · 2,70 */
const fmtFlow = v => (v===null||v===undefined||!isFinite(v)) ? "sin dato" : (v===0 ? "0" : fmtES(v, Math.abs(v)>=100 ? 0 : (Math.abs(v)>=10 ? 1 : 2)));
const fmtInt = v => (v===null||v===undefined) ? "sin dato" : fmtES(v, 0);
const fmtSub = v => (v===null||v===undefined) ? "sin dato" : fmt(v);
const fmtVal = (v, unit) => (v===null||v===undefined) ? "sin dato" : fmtES(v, 1) + " " + unit;

function locText(name){
  const l = LOC[name]; if(!l) return "";
  if(l.d && l.p) return l.d + ", " + l.p + (l.rio ? " · " + l.rio : "");
  return l.rio || "";
}
function locLine(name){
  const t = locText(name);
  if(!t) return "";
  const pin = typeof svgIcon === "function" ? svgIcon("pin", "ico-inline") : "📍";
  return `<p class="loc">${pin} ${t}</p>`;
}

function provOf(loc){ const p = String(loc||"").split(","); return p.length>=2 ? p[p.length-1].trim() : ""; }
function normProv(s){ return (s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); }
const normName = s => String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase();
const provOfZone = p => normProv(provOf((FORECAST_ZONES[p.zone]||{}).loc||""));
function isJunkGeo(s){ return /^(nn|n\/n|s\/n|sin\s*nombre|null|undefined|-)$/i.test((s||"").trim()); }
function pickDefault(map, preferred){
  if(preferred && map.has(preferred)) return preferred;
  const keys = [...map.keys()].sort((a,b)=>a.localeCompare(b,"es"));
  return keys[0] || "";
}

function diaCorto(iso){
  const m = String(iso||"").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${parseInt(m[3],10)} ${MESES_CORTOS[parseInt(m[2],10)-1]}` : "";
}
function shortUpdatedTime(txt){
  const m = String(txt||"").match(/(\d{1,2}:\d{2})/);
  return m ? m[1] : txt;
}
function shortDateTime(txt){
  const m = String(txt||"").match(/(\d{1,2})\s+([a-z]{3})\s*(?:\d{4})?,?\s*(\d{1,2}:\d{2})/i);
  return m ? m[1] + " " + m[2] + ", " + m[3] : (txt||"");
}
function udepUpdatedShort(){ return shortDateTime(DATA.updated || ""); }
/* Periodo diario SENAMHI: 24 h de 7:00 a. m. a 7:00 a. m. del día siguiente.
   Solo presentación; el dato sigue siendo el total 07:00-07:00. */
function senamhiRainWindow(){
  const s = DATA.senamhi || {};
  let y, mo, da;
  const iso = String(s.date_iso||"").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(iso){ y=+iso[1]; mo=+iso[2]-1; da=+iso[3]; }
  else{
    const dm = String(s.date||"").match(/(\d{1,2})\s+([a-z]{3})\s+(\d{4})/i);
    if(!dm) return null;
    da=+dm[1]; mo=MESES_CORTOS.indexOf(dm[2].toLowerCase()); y=+dm[3];
    if(mo<0) return null;
  }
  const ini = new Date(Date.UTC(y, mo, da));
  const fin = new Date(Date.UTC(y, mo, da+1));
  const f = dt => dt.getUTCDate() + " " + MESES_CORTOS[dt.getUTCMonth()];
  return f(ini) + " 7:00 a. m. \u2192 " + f(fin) + " 7:00 a. m.";
}
function senamhiRainPeriodLabel(){
  const w = senamhiRainWindow();
  return w ? "Lluvia en 24 h: " + w : "Lluvia en 24 h";
}
function senWhenShort(){
  return senamhiRainWindow() || (DATA.senamhi ? DATA.senamhi.date : "");
}
function fmtPeru(iso){
  if(!iso) return "";
  try{ return new Intl.DateTimeFormat("es-PE",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"America/Lima"}).format(new Date(iso)); }
  catch(e){ return ""; }
}
function fmtDay(d){
  if(!d) return "sin dato";
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const dt = new Date(d + "T12:00:00");
  const wd = new Intl.DateTimeFormat("es-PE",{weekday:"short"}).format(dt).replace(".","");
  const dm = new Intl.DateTimeFormat("es-PE",{day:"numeric",month:"short"}).format(dt).replace(".","");
  return wd.charAt(0).toUpperCase() + wd.slice(1) + " " + dm;
}
function fechaHoraPeru(){
  return new Intl.DateTimeFormat("es-PE",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"America/Lima"}).format(new Date());
}
/* Presentación 12 h (a. m. / p. m.): solo para mostrar al usuario.
   Los datos y parseEsDateTime() siguen en 24 h (HH:MM). */
function fmtTime12h(str){
  if(str===null||str===undefined) return str;
  const s=String(str);
  if(/[ap]\.\s*m\./i.test(s)) return s;
  return s.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g,(m,hh,mm)=>{
    const h=parseInt(hh,10);
    const suf=h<12 ? "a. m." : "p. m.";
    const h12=h%12===0 ? 12 : h%12;
    return h12+":"+mm+" "+suf;
  });
}
function fechaHoraPeru12h(){ return fmtTime12h(fechaHoraPeru()); }
function todayIsoLima(){
  return new Intl.DateTimeFormat("en-CA",{timeZone:"America/Lima",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
}
function parseEsDate(s){
  if(!s) return null;
  const months={ene:0,feb:1,mar:2,abr:3,may:4,jun:5,jul:6,ago:7,sep:8,oct:9,nov:10,dic:11};
  const m=String(s).match(/(\d{1,2})\s+([a-z]{3})\s+(\d{4})/i);
  if(!m) return null;
  const mo=months[m[2].toLowerCase()]; if(mo===undefined) return null;
  return Date.UTC(parseInt(m[3],10), mo, parseInt(m[1],10), 13, 0);
}
function parseEsDateTime(s){
  if(!s) return null;
  const months={ene:0,feb:1,mar:2,abr:3,may:4,jun:5,jul:6,ago:7,sep:8,oct:9,nov:10,dic:11};
  const m=String(s).match(/(\d{1,2})\s+([a-z]{3})\s*(?:(\d{4}))?,?\s*(\d{1,2}):(\d{2})/i);
  if(!m) return null;
  const mo=months[m[2].toLowerCase()]; if(mo===undefined) return null;
  const y=m[3]?parseInt(m[3],10):new Date().getFullYear();
  let ms = Date.UTC(y, mo, parseInt(m[1],10), parseInt(m[4],10)+5, parseInt(m[5],10));
  // Fechas sin año de diciembre leídas en enero: son del año anterior, no futuras.
  if(!m[3] && ms - Date.now() > 2*24*3600*1000) ms = Date.UTC(y-1, mo, parseInt(m[1],10), parseInt(m[4],10)+5, parseInt(m[5],10));
  return ms;
}
/* "31 dic" -> "31 dic 2026"; "2 ene" -> "2 ene 2027". Nunca escribir el año a mano. */
function conAnio(dm){
  if(/\d{4}/.test(String(dm||""))) return dm;
  const ms = parseEsDateTime(dm + ", 12:00");
  return ms ? dm + " " + isoLima(ms).slice(0,4) : dm;
}
function normalize24(s){
  if(typeof s!=="string") return s;
  const meses=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  return s.replace(/(\d{1,2})\s+([a-z]{3})(\s+\d{4})?,\s*24:(\d{2})/gi,(m,dia,mes,anio,min)=>{
    const mo=meses.indexOf(mes.toLowerCase()); if(mo<0) return m;
    const y=anio?parseInt(anio,10):new Date().getFullYear();
    const dt=new Date(Date.UTC(y,mo,parseInt(dia,10)+1));
    return dt.getUTCDate()+" "+meses[dt.getUTCMonth()]+(anio?" "+dt.getUTCFullYear():"")+", 00:"+min;
  });
}

/* ===== Meteorología y acumulados de lluvia ===== */
function rainScale(mm){
  if(mm===null||mm===undefined) return ["—","Sin dato","none"];
  if(mm===0) return ["0","Sin lluvia","dry"];
  if(mm<=5) return ["·","Muy leve","vl"];
  if(mm<=15) return ["•","Leve","l"];
  if(mm<=30) return ["••","Moderada","m"];
  if(mm<=60) return ["•••","Fuerte","f"];
  return ["!","Intensa","i"];
}
function dewComfort(dew){
  if(dew===null||dew===undefined||!isFinite(dew)) return "";
  if(dew >= 24) return " (bochornoso)";
  if(dew >= 20) return " (húmedo)";
  if(dew >= 16) return " (templado)";
  return " (fresco)";
}
function metarHumidity(t, dew){
  if(t===null||t===undefined||dew===null||dew===undefined) return null;
  const es = x => Math.exp((17.625*x)/(243.04+x));
  return Math.round(100*es(dew)/es(t));
}
function dewPoint(t, hum){
  if(t===null||t===undefined||hum===null||hum===undefined) return null;
  const a=17.625, b=243.04;
  const al=Math.log(hum/100)+a*t/(b+t);
  return Math.round(b*al/(a-al)*100)/100;
}
function metarWindKmh(windStr){
  if(!windStr) return null;
  const m = String(windStr).match(/(\d+(?:[.,]\d+)?)\s*kt/);
  if(!m) return null;
  return Math.round(parseFloat(m[1].replace(",","."))*1.852);
}
function metarWindDir(windStr){
  const m = String(windStr||"").match(/(\d+)\s*°/);
  if(!m) return null;
  return WIND_DIRS[Math.round(parseInt(m[1],10)/45)%8];
}
function metarWindText(windStr){
  const dir = metarWindDir(windStr), kmh = metarWindKmh(windStr);
  if(kmh===null) return windStr||"sin dato";
  return dir ? ("Viento del "+dir+", "+kmh+" km/h") : ("Viento "+kmh+" km/h");
}
function metarRaining(m){
  if(/sin lluvia/i.test(m.label||"")) return false;
  return /lluvia|garúa|tormenta/i.test(m.label||"") || ["🌧️","🌦️","⛈️"].includes(m.emoji);
}
function humanMetarLabel(raw){
  if(!raw) return {human:"Sin reporte", code:""};
  const parts = String(raw).split("·").map(x=>x.trim()).filter(Boolean);
  const wxMap = {
    "-DZ":"garúa ligera", "DZ":"garúa", "+DZ":"garúa fuerte",
    "-RA":"lluvia ligera", "RA":"lluvia", "+RA":"lluvia fuerte",
    "-SHRA":"chubasco ligero", "SHRA":"chubascos", "+SHRA":"chubasco fuerte",
    "TSRA":"tormenta con lluvia", "-TSRA":"tormenta con lluvia ligera", "+TSRA":"tormenta fuerte",
    "TS":"tormenta", "VCTS":"tormenta cercana", "VCSH":"lluvia cercana",
    "BR":"neblina", "FG":"niebla", "HZ":"calima"
  };
  let foundCode = "";
  const cleanParts = [];
  parts.forEach(p=>{
    const tokens = p.split(/\s+/);
    if(tokens.every(t=>wxMap[t])){
      foundCode = p;
      const tr = tokens.map(t=>wxMap[t]).join(" y ");
      cleanParts.push(tr.charAt(0).toUpperCase() + tr.slice(1));
    } else cleanParts.push(p);
  });
  if(cleanParts.length >= 2 && cleanParts[1].toLowerCase().startsWith(cleanParts[0].toLowerCase())) cleanParts.shift();
  return {human: cleanParts.join(" · "), code: foundCode};
}
function h6FromIntensity(station){
  const lecturas = (INTENSITY && INTENSITY.stations) ? INTENSITY.stations[station] : null;
  if(!lecturas || !lecturas.length) return null;
  const byTs={}; let maxTs="";
  lecturas.forEach(r=>{ if(r && r[0] && r[1]!==null && r[1]!==undefined){ byTs[r[0]]=Number(r[1]); if(r[0]>maxTs) maxTs=r[0]; } });
  if(!maxTs) return null;
  const fin = Date.UTC(+maxTs.slice(0,4),+maxTs.slice(5,7)-1,+maxTs.slice(8,10),+maxTs.slice(11,13));
  let suma=0;
  for(let i=5;i>=0;i--){
    const d=new Date(fin-i*3600000);
    const ts=d.toISOString().slice(0,10)+" "+d.toISOString().slice(11,16);
    if(byTs[ts]===undefined) return null;
    suma+=byTs[ts];
  }
  return Math.round(suma*10)/10;
}
function dailyAccum(station){
  const st=(DATA.senamhi && DATA.senamhi.stations ? DATA.senamhi.stations : []).find(x=>x.name===station);
  return st ? {d7:st.d7, d30:st.d30, d7n:st.d7n, d30n:st.d30n} : {d7:null, d30:null, d7n:null, d30n:null};
}
function piuraSumaHoraria(){
  const lecturas = (INTENSITY && INTENSITY.stations) ? INTENSITY.stations["Piura"] : null;
  if(!lecturas || !lecturas.length) return null;
  const byTs = {}; let maxTs = "";
  lecturas.forEach(r=>{ if(r && r[0] && r[1]!==null && r[1]!==undefined){ byTs[r[0]] = Number(r[1]); if(r[0]>maxTs) maxTs = r[0]; } });
  if(!maxTs) return null;
  const fmtTs = d => d.toISOString().slice(0,10) + " " + d.toISOString().slice(11,16);
  const [my,mm2,md,mh] = [Number(maxTs.slice(0,4)),Number(maxTs.slice(5,7)),Number(maxTs.slice(8,10)),Number(maxTs.slice(11,13))];
  let fin = Date.UTC(my, mm2-1, md, 7, 0);
  if(mh < 7) fin -= 86400000;
  const ventana = (finMs, dias) => {
    let suma = 0;
    for(let i = dias*24 - 1; i >= 0; i--){
      const v = byTs[fmtTs(new Date(finMs - i*3600000))];
      if(v === undefined) return null;
      suma += v;
    }
    return Math.round(suma*10)/10;
  };
  const ventanaParcial = (finMs, dias) => {
    let suma = 0, n = 0;
    for(let dia = 0; dia < dias; dia++){
      const v = ventana(finMs - dia*86400000, 1);
      if(v !== null){ suma += v; n++; }
    }
    return n ? {mm:Math.round(suma*10)/10, n} : {mm:null, n:0};
  };
  for(let atras = 0; atras < 7; atras++){
    const finMs = fin - atras*86400000;
    const dia = ventana(finMs, 1);
    if(dia !== null){
      const ini = new Date(finMs - 86400000);
      const fecha = `${ini.getUTCDate()} ${MESES_CORTOS[ini.getUTCMonth()]} ${ini.getUTCFullYear()}`;
      const p7 = ventanaParcial(finMs,7), p30 = ventanaParcial(finMs,30);
      return {mm:dia, d7:p7.mm, d7n:p7.n, d30:p30.mm, d30n:p30.n, fecha};
    }
  }
  return {mm:null, d7:null, d30:null, fecha:null};
}

/* ===== Reglas de ríos, fuente más fresca y semáforo ciudadano ===== */
function goreReportDate(){
  if(DATA.goreReportDate) return DATA.goreReportDate;
  const el = document.getElementById("goreReportDate");
  if(!el) return "";
  const m = el.textContent.match(/\d{1,2} [a-z]{3} \d{4}/i);
  return m ? m[0] : "";
}
function displayRiverName(name){
  if(!name) return "";
  if(name==="E.H. Bigote (Hacienda Barrios)") return "Río Bigote (Hacienda Barrios)";
  if(name==="E.H. Ñacara") return "Ñácara";
  return String(name).replace(/^E\.H\.\s+/i, "");
}
function shortStationLabel(name){
  const map = {
    "E.H. Salitral":"Salitral",
    "E.H. Bigote (Hacienda Barrios)":"Bigote",
    "E.H. Alamor":"Alamor",
    "Pte. Simón Rodríguez":"Simón Rod.",
    "Presa Los Ejidos (PECHP)":"Presa Ejidos",
    "Pte. Eguiguren (puente rojo)":"Eguiguren",
    "Pte. Sánchez Cerro (PECHP)":"Sánchez Cerro",
    "E.H. Tambogrande":"Tambogrande",
    "E.H. Ñacara":"Ñácara",
    "E.H. Pte. Internacional":"Pte. Internac.",
    "E.H. La Ardilla":"La Ardilla",
    "Entrada a Poechos":"Poechos (ent.)",
    "Salida de Poechos":"Poechos (sal.)",
    "Río Chira (Sullana)":"Chira Sullana",
    "Canal Derivación Daniel Escobar":"C. Daniel Escobar",
    "Canal Principal":"C. Principal",
    "E.H. Cirato (Chancay)":"Cirato",
    "E.H. Puchaca (La Leche)":"Puchaca",
    "E.H. El Tigre (río Tumbes)":"El Tigre",
    "E.H. Cabo Inga (río Tumbes)":"Cabo Inga"
  };
  return map[name] || name;
}
function frozenPhisisStreak(r){
  if(!r.series || r.series.length < 6) return 0;
  const vals = r.series.map(p=>p[1]).filter(v=>v!==null && v!==undefined && Number.isFinite(v));
  if(vals.length < 6) return 0;
  const last = vals[vals.length - 1];
  if(!(last > 0)) return 0;
  let n = 0;
  for(let i = vals.length - 1; i >= 0 && vals[i] === last; i--) n++;
  return n;
}
function riverFreshest(r){
  const L=(r.lines||[]).filter(l=>"yor".includes(l.k));
  const rank={g:0,y:1,o:2,r:3};
  const lvl=v=>L.length ? L.reduce((a,l)=>v>=l.v?l.k:a,"g") : null;
  const gd=goreReportDate();
  const gm=String(gd||"").match(/(\d{1,2})\s+([a-z]{3})/i);
  const gdShort=gm?gm[1]+" "+gm[2]:(gd||"diario");
  const gdMs=parseEsDateTime((gd||"")+", 07:00") || 0;
  const cands=[];
  if(r.phisis && Number.isFinite(r.phisis.value)){
    // Sin serie por hora (p. ej. Salitral, Puchaca): la diaria más el punto de la última lectura
    const conHoras = !!(r.series && r.series.length);
    const dia = String(r.phisis.time||"").split(",")[0].trim();
    const diaria = !conHoras && r.src==="phisis" && r.daily && r.daily.length && dia
      ? [...r.daily.filter(p=>p[0]!==dia), [dia, r.phisis.value]] : null;
    cands.push({src:"PHISIS", v:r.phisis.value, k:lvl(r.phisis.value), time:r.phisis.time, station:r.phisis.station||"", when:r.phisis.time+" · PHISIS / SENAMHI", whenShort:shortDateTime(r.phisis.time), ms:parseEsDateTime(r.phisis.time)||0, series:conHoras ? r.series : diaria, isDaily:!!diaria});
  } else if(r.src==="phisis" && Number.isFinite(r.value)){
    const hasHourly = !!(r.series && r.series.length);
    cands.push({src:"PHISIS", v:r.value, k:lvl(r.value), time:r.date||"", station:"", when:(r.date||"") + (/PHISIS/.test(r.date||"") ? "" : " · PHISIS / SENAMHI"), whenShort:shortDateTime(r.date), ms:parseEsDateTime(r.date)||0, series:hasHourly?r.series:(r.daily||null), isDaily:!hasHourly});
  }
  if(r.pechp && Number.isFinite(r.pechp.value)){
    cands.push({src:"PECHP", v:r.pechp.value, k:lvl(r.pechp.value), time:r.pechp.time, trend:r.pechp.trend||"", coerLevel:r.pechp.level||"", note:r.pechp.note||"", when:r.pechp.time+" · PECHP / COER Piura", whenShort:shortDateTime(r.pechp.time), ms:parseEsDateTime(r.pechp.time)||0, series:r.pechp.series||null, isDaily:false});
  }
  // "value" es del GORE solo si no es una copia de la lectura del SENAMHI; si lo es, se usa su serie diaria
  const copia = !!(r.phisis && Number.isFinite(r.phisis.value) && r.phisis.value === r.value);
  const dg = copia ? (r.daily||[]).filter(p=>p && Number.isFinite(p[1])) : null;
  const gV = copia ? (dg.length && dg[dg.length-1][0]===gdShort ? dg[dg.length-1][1] : null) : r.value;
  const gPrev = copia ? (dg.length>1 ? dg[dg.length-2][1] : null) : r.prev;
  if(r.src!=="phisis" && Number.isFinite(gV)){
    cands.push({src:"GORE", v:gV, prev:gPrev, k:lvl(gV), time:gd, when:"informe diario GORE del "+gd, whenShort:gdShort, ms:gdMs, series:r.daily||null, isDaily:true});
  }
  const phFrozen = frozenPhisisStreak(r) >= 6;
  cands.sort((a,b)=>{
    if((b.ms||0) !== (a.ms||0)) return (b.ms||0) - (a.ms||0);
    if(phFrozen){
      if(a.src==="PECHP" && b.src==="PHISIS") return -1;
      if(b.src==="PECHP" && a.src==="PHISIS") return 1;
    }
    const rb = rank[b.k]||0, ra = rank[a.k]||0;
    if(rb !== ra) return rb - ra;
    return (a.src==="PHISIS" ? -1 : 1);
  });
  return { primary: cands[0] || null, all: cands };
}
/* Tendencia vs medición inmediatamente anterior, misma regla que el mapa
   de ríos: PECHP usa pechp.trend o los últimos 2 puntos de su serie; PHISIS
   los últimos 2 de r.series o r.daily; GORE los últimos 2 de r.daily o
   value vs prev. Sin dato previo comparable: dir null (no inventar). */
function riverTrend(r){
  const primary = riverFreshest(r).primary;
  if(!primary) return {dir:null, delta:null, prevTxt:""};
  const u = r.unit || "m³/s";
  const lastTwo = arr => {
    const pts = (arr||[]).filter(p=>p && p[1]!==null && p[1]!==undefined && Number.isFinite(p[1]));
    return pts.length >= 2 ? [pts[pts.length-2], pts[pts.length-1]] : null;
  };
  const fromPair = (pair, prevLabel) => {
    const d = pair[1][1] - pair[0][1];
    return {dir: d>0?"up":(d<0?"down":"flat"), delta:d,
            prevTxt: fmtFlow(pair[0][1])+" "+u+" ("+prevLabel+")"};
  };
  if(primary.src==="PECHP" && r.pechp){
    if(r.pechp.trend){
      const dir = r.pechp.trend==="up" ? "up" : (r.pechp.trend==="down" ? "down" : "flat");
      return {dir, delta:null, prevTxt: dir==="up" ? "en aumento (COER)" : (dir==="down" ? "en descenso (COER)" : "estable (COER)")};
    }
    const pair = lastTwo(r.pechp.series);
    if(pair) return fromPair(pair, shortDateTime(pair[0][0]));
  } else if(primary.src==="PHISIS"){
    const pair = lastTwo(primary.series) || lastTwo(r.daily);
    if(pair) return fromPair(pair, shortDateTime(pair[0][0]));
  } else if(primary.src==="GORE" && Number.isFinite(primary.v)){
    const pair = lastTwo(r.daily);
    if(pair) return fromPair(pair, pair[0][0]);
    if(Number.isFinite(r.prev)){
      const d = primary.v - r.prev;
      return {dir: d>0?"up":(d<0?"down":"flat"), delta:d,
              prevTxt: fmtFlow(r.prev)+" "+u+" (día anterior)"};
    }
  }
  return {dir:null, delta:null, prevTxt:""};
}
function riverDriving(r){
  const L=(r.lines||[]).filter(l=>"yor".includes(l.k));
  if(!L.length) return null;
  const p = riverFreshest(r).primary;
  return p && p.k ? p : null;
}
function riverLevel(r){
  const d=riverDriving(r); return d?d.k:null;
}
function riverLevelInfo(r){
  const d=riverDriving(r); if(!d) return null;
  return {k:d.k, v:d.v, u:r.unit||"m³/s", when:d.when, name:r.name};
}
function riverWhenShort(r){
  const d=riverDriving(r);
  if(d) return {when: d.whenShort, src:d.src};
  if(r.phisis) return {when: shortDateTime(r.phisis.time), src:"PHISIS"};
  if(r.src==="phisis") return {when: shortDateTime(r.date), src:"PHISIS"};
  const gd = goreReportDate();
  const gm = String(gd||"").match(/(\d{1,2})\s+([a-z]{3})/i);
  return {when: gm ? gm[1] + " " + gm[2] : gd, src:"GORE"};
}
function rainAlertLevel(mm){
  if(mm===null||mm===undefined) return null;
  if(mm>60) return "o";
  if(mm>=30) return "y";
  return null;
}
function deptRainAlerts(dept){
  const out = [];
  if(dept==="Piura"){
    STATION_ORDER.filter(k=>DATA.rain[k] && !DATA.rain[k].nodata && DATA.rain[k].h24!==null && DATA.rain[k].h24!==undefined).forEach(k=>{
      const s=DATA.rain[k], k2 = rainAlertLevel(s.h24);
      if(k2) out.push({kind:"rain", k:k2, mm:s.h24, name:s.name, loc:s.loc||"Piura", when:udepUpdatedShort(), src:"UDEP"});
    });
  }
  (DATA.senamhi && DATA.senamhi.stations ? DATA.senamhi.stations : []).filter(s=>s.dept===dept && s.mm!==null && s.mm!==undefined).forEach(s=>{
    const k2 = rainAlertLevel(s.mm);
    if(k2) out.push({kind:"rain", k:k2, mm:s.mm, name:s.name, loc:s.loc||s.dept, when:senWhenShort(), src:"SENAMHI"});
  });
  return out;
}
function deptHasRain(dept){
  if(dept==="Piura" && STATION_ORDER.some(k=>DATA.rain[k] && !DATA.rain[k].nodata && DATA.rain[k].h24!==null && DATA.rain[k].h24!==undefined)) return true;
  return (DATA.senamhi && DATA.senamhi.stations ? DATA.senamhi.stations : []).some(s=>s.dept===dept && s.mm!==null && s.mm!==undefined);
}
function deptRiverAlerts(dept){
  const groups = dept==="Piura" ? ["piura","chira"] : (dept==="Tumbes" ? ["tumb"] : ["lamb"]);
  const out = [];
  DATA.rivers.filter(r=>groups.includes(r.group)).forEach(r=>{
    const info = riverLevelInfo(r);
    if(!info || info.k==="g") return;
    const w = riverWhenShort(r);
    out.push({kind:"river", k:info.k, name:r.name, loc:locText(r.name), v:info.v, u:info.u, when:w.when, src:w.src, ms:(riverDriving(r)||{}).ms||0, trend:riverTrend(r)});
  });
  return out;
}
function tlRiverShortName(name){
  const rio = (LOC[name]||{}).rio || name;
  return rio.replace(/^Río /,"río ");
}
function tlRiverLabel(name){
  const rio = (LOC[name]||{}).rio;
  const clean = displayRiverName(name).replace(/\s*\([^)]*\)/,"").trim();
  return rio ? `El ${rio.replace(/^Río /,"río ")} en ${clean}` : `La estación ${displayRiverName(name)}`;
}
/* ----- Lecturas con hora: nunca se dice "ahora" ni "normal" con un dato viejo ----- */
const LECTURA_VIEJA_H = 24;
function edadHoras(ms){ return ms ? (Date.now()-ms)/3600000 : null; }
function esLecturaVieja(ms){ const h = edadHoras(ms); return h===null || h > LECTURA_VIEJA_H; }
function isoLima(ms){ return new Intl.DateTimeFormat("en-CA",{timeZone:"America/Lima",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(ms)); }
/* "hoy, 6:00 p. m." · "ayer, 8:00 a. m." · "31 dic, 6:00 a. m." */
function cuandoTxt(ms){
  if(!ms) return "sin hora";
  const dia = isoLima(ms), hoy = todayIsoLima(), ayer = isoLima(Date.now()-86400000);
  const hora = fmtTime12h(new Intl.DateTimeFormat("es-PE",{timeZone:"America/Lima",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(ms)));
  if(dia===hoy) return "hoy, " + hora;
  if(dia===ayer) return "ayer, " + hora;
  return new Intl.DateTimeFormat("es-PE",{timeZone:"America/Lima",day:"numeric",month:"short"}).format(new Date(ms)).replace(".","") + ", " + hora;
}
function haceTxt(ms){
  const h = edadHoras(ms); if(h===null) return "";
  if(h < 48) return "hace " + Math.max(1, Math.round(h)) + " h";
  return "hace " + Math.round(h/24) + " días";
}
/* Luz roja parpadeante: solo con lecturas recientes y siempre junto a la hora.
   Lluvia (sensor automático, una lectura por hora): hasta 2 h -> "En vivo".
   Ríos (partes cada 1-4 h, con retraso): hasta 3 h -> "Dato reciente". Se apaga sola. */
const VIVO_LLUVIA_H = 2, VIVO_RIO_H = 3;
function luzVivo(ms, limiteH, texto){
  const h = edadHoras(ms);
  if(h===null || h < -0.25 || h > limiteH) return "";
  return `<span class="vivo" data-hasta="${Math.round(ms + limiteH*3600000)}"><i aria-hidden="true"></i>${texto}</span>`;
}
function apagarLuces(){
  const t = Date.now();
  document.querySelectorAll(".vivo[data-hasta]").forEach(e=>{ if(Number(e.dataset.hasta) < t) e.remove(); });
}
/* Peor alerta primero; a igual nivel, la lectura más reciente */
function peorAlerta(list){
  return [...(list||[])].sort((a,b)=>(TL_RANK[b.k]-TL_RANK[a.k]) || ((b.ms||0)-(a.ms||0)) || ((b.mm||0)-(a.mm||0)))[0] || null;
}
/* Cercanía al nivel amarillo de un río que está en verde */
function cercaDelAmarillo(r, v){
  const y = (r.lines||[]).find(l=>l.k==="y");
  if(!y || !Number.isFinite(v)) return null;
  return {ratio: v/y.v, falta: y.v - v, u: r.unit||"m³/s"};
}
function resumenRios(dept){
  const groups = dept==="Piura" ? ["piura","chira"] : (dept==="Tumbes" ? ["tumb"] : ["lamb"]);
  const list = DATA.rivers.filter(r=>groups.includes(r.group)).map(r=>({r, d:riverDriving(r)})).filter(x=>x.d);
  const viejas = list.filter(x=>esLecturaVieja(x.d.ms));
  const cerca = list.filter(x=>x.d.k==="g" && (cercaDelAmarillo(x.r, x.d.v)||{}).ratio >= 0.9);
  const ultima = list.reduce((m,x)=>Math.max(m, x.d.ms||0), 0);
  return {list, viejas, cerca, ultima, sinReciente: list.length>0 && viejas.length===list.length};
}
/* Frase sobre los ríos cuando ninguno pasa su nivel amarillo */
function riosEnCalmaTxt(dept){
  const s = resumenRios(dept);
  if(!s.list.length) return "No hay lecturas de ríos para esta zona.";
  const cer = s.cerca.map(x=>{
    const c = cercaDelAmarillo(x.r, x.d.v);
    return `${tlRiverLabel(x.r.name).replace(/^El /,"el ")} ${esLecturaVieja(x.d.ms) ? "estaba" : "está"} muy cerca del nivel amarillo (${fmtFlow(x.d.v)} de ${fmtFlow(x.d.v+c.falta)} ${c.u})`;
  }).join("; ");
  if(s.sinReciente) return `No hay lectura reciente de los ríos: la última es de ${haceTxt(s.ultima)} (${cuandoTxt(s.ultima)})` + (cer ? ` y ${cer}.` : " y estaban en nivel normal.");
  const base = s.viejas.length ? "Los ríos con lectura reciente están en nivel normal" : "Los ríos están en nivel normal";
  return base + (cer ? `, pero ${cer}.` : ".");
}
/* Nivel y texto del semáforo de un departamento: lo usan la portada y la imagen para compartir */
function semaforo(D){
  const rios = deptRiverAlerts(D), lluvias = deptRainAlerts(D);
  const wr = peorAlerta(rios), wn = peorAlerta(lluvias);
  const res = resumenRios(D);
  let k = "g";
  if(wr) k = wr.k;
  if(wn && TL_RANK[wn.k] > TL_RANK[k]) k = wn.k;
  if(!res.list.length && !deptHasRain(D)) k = "n";
  if(k==="g" && res.sinReciente) k = "n";
  return {k, wr, wn, rios, lluvias, res, c: tlContent(k, wr, wn, D)};
}
function tlContent(k, wr, wn, D){
  const NIV = {r:"rojo", o:"naranja", y:"amarillo"};
  const rioTxt = a => esLecturaVieja(a.ms)
    ? `${tlRiverLabel(a.name)} estaba sobre el nivel ${NIV[a.k]} en su última lectura, de ${haceTxt(a.ms)}: ${fmtFlow(a.v)} ${a.u} (${cuandoTxt(a.ms)}). No hay un dato más nuevo.`
    : `${tlRiverLabel(a.name)} está sobre el nivel ${NIV[a.k]}: ${fmtFlow(a.v)} ${a.u} (${cuandoTxt(a.ms)}).`;
  const lluviaTxt = a => `En ${a.name} cayeron ${fmt(a.mm)} de lluvia en 24 h.`;
  if(k==="n"){
    const res = resumenRios(D);
    return {title:`Sin lectura reciente de ríos en ${D}`, sentence: res.list.length ? riosEnCalmaTxt(D) : "No hay lecturas vigentes de ríos ni de lluvia para esta zona.", a1:"Consulta los avisos oficiales antes de salir.", a2:"Si ves el río crecer o el agua subir, aléjate y avisa a las autoridades."};
  }
  if(wr && wr.k==="r") return {title:`Alerta alta en ríos de ${D}`, sentence:rioTxt(wr), a1:"Aléjate de las riberas y de las quebradas; no intentes cruzar el agua.", a2:"Sigue las indicaciones oficiales de SENAMHI, INDECI y COER y, si te lo indican, evacúa."};
  if(wr && wr.k==="o" && wn && wn.k==="o") return {title:`Peligro en ríos de ${D} y lluvia intensa`, sentence:`${rioTxt(wr)} ${lluviaTxt(wn)}`, a1:"No cruces ríos ni zonas inundadas; busca rutas altas.", a2:"Prepara una mochila de emergencia y sigue los avisos de SENAMHI, INDECI y COER."};
  if(wr && wr.k==="o") return {title:`Peligro en ríos de ${D}`, sentence:rioTxt(wr) + (wn ? " " + lluviaTxt(wn) : ""), a1:"Vigila el río si vives cerca de la ribera y no cruces badenes ni zonas inundadas.", a2:"Prepara tu mochila de emergencia y tu plan familiar, y sigue los avisos de SENAMHI, INDECI y COER."};
  if(wn && wn.k==="o" && wr && wr.k==="y") return {title:`Lluvia intensa en ${provOf(wn.loc) || wn.loc || D} y ${tlRiverShortName(wr.name)} en vigilancia`, sentence:`${lluviaTxt(wn)} ${rioTxt(wr)}`, a1:`En ${wn.name}, revisa techos y canaletas y evita las calles bajas que se anegan.`, a2:`Sigue los avisos de SENAMHI y COER sobre el ${tlRiverShortName(wr.name)}, que está en vigilancia.`};
  if(wn && wn.k==="o") return {title:`Lluvia intensa en ${provOf(wn.loc) || D}`, sentence:`${lluviaTxt(wn)} ${riosEnCalmaTxt(D)}`, a1:"Revisa techos y canaletas y evita las calles bajas que se anegan.", a2:"No cruces badenes con agua; espera a que baje el nivel."};
  if(wr && wr.k==="y" && wn && wn.k==="y") return {title:`Vigilancia en ${D}: río y lluvia`, sentence:`${rioTxt(wr)} ${lluviaTxt(wn)}`, a1:"Si vives cerca de la ribera, mantente atento a los avisos oficiales.", a2:"Evita cruzar badenes y revisa el pronóstico antes de salir."};
  if(wr && wr.k==="y") return {title:`Río en vigilancia en ${D}`, sentence:rioTxt(wr), a1:"Si vives cerca de la ribera, mantente atento a los avisos oficiales.", a2:"No cruces badenes ni zonas que se inundan."};
  if(wn && wn.k==="y") return {title:`Vigilancia por lluvia en ${D}`, sentence:`${lluviaTxt(wn)} ${riosEnCalmaTxt(D)}`, a1:"Evita cruzar badenes y revisa el pronóstico antes de salir.", a2:"Mantén despejados los desagües y cunetas de tu casa."};
  return {title:`Sin alertas activas en ${D}`, sentence:`${riosEnCalmaTxt(D)} No hubo lluvia fuerte en la última medición de 24 h.`, a1:"Sigue tu día con normalidad, pero revisa el pronóstico si vas a salir.", a2:"Mantén despejados los desagües y cunetas de tu casa."};
}

/* ----- Avisos oficiales del SENAMHI: solo los que no han vencido -----
   Fuentes: data/avisos.json (carga manual o de respaldo) y data.json > senamhi_avisos. */
let AVISOS_EXTRA = null;
function avisosVigentes(D){
  const hoy = todayIsoLima();
  const a1 = (AVISOS_EXTRA && AVISOS_EXTRA.avisos || []).filter(a=>a && (a.depts||[]).includes(D));
  const a2 = (DATA.senamhi_avisos && DATA.senamhi_avisos.by_dept && DATA.senamhi_avisos.by_dept[D]) || [];
  const vistos = new Set();
  return [...a1, ...a2].filter(a=>{
    if(!a || !/^\d{4}-\d{2}-\d{2}/.test(String(a.end||""))) return false;
    if(String(a.end).slice(0,10) < hoy) return false;
    const id = String(a.start||"").slice(0,4) + "-" + a.num;
    if(vistos.has(id)) return false;
    vistos.add(id); return true;
  }).sort((a,b)=>({r:3,o:2,y:1}[b.level]||0)-({r:3,o:2,y:1}[a.level]||0) || String(b.start).localeCompare(String(a.start)) || (b.num-a.num));
}
/* Título oficial en mayúsculas -> frase corta y legible */
function avisoTitulo(t){
  let x = String(t||"").replace(/\s*\([^)]*\)\s*/g," ").replace(/\s+/g," ").trim();
  if(x === x.toUpperCase()) x = x.toLowerCase();
  x = x.replace(/precipitaciones/i,"lluvias").replace(/incremento de temperatura nocturna/i,"noches más calurosas").replace(/incremento de temperatura diurna/i,"días más calurosos").replace(/incremento de viento/i,"vientos más fuertes");
  return x.charAt(0).toUpperCase() + x.slice(1);
}
function avisoFechas(a){
  const f = d => new Intl.DateTimeFormat("es-PE",{day:"numeric",month:"short"}).format(new Date(d+"T12:00:00")).replace(".","");
  const i = String(a.start||"").slice(0,10), e = String(a.end||"").slice(0,10);
  return (i && i!==e) ? `del ${f(i)} al ${f(e)}` : `${f(e)}`;
}

/* ----- Pronóstico en palabras ----- */
function fcLectura(f){
  const v = [f.ecmwf, f.gfs].filter(x=>x!==null&&x!==undefined&&isFinite(x));
  const tx = [f.emax, f.gmax].filter(x=>x!==null&&x!==undefined&&isFinite(x));
  const tn = [f.emin, f.gmin].filter(x=>x!==null&&x!==undefined&&isFinite(x));
  const out = {tmax: tx.length ? Math.round(Math.max(...tx)) : null, tmin: tn.length ? Math.round(Math.min(...tn)) : null};
  if(!v.length) return Object.assign(out, {txt:"Sin dato de lluvia", mm:"", emoji:"❔", lvl:"n"});
  const a = Math.round(Math.min(...v)), b = Math.round(Math.max(...v)), m = Math.max(...v);
  const [txt, emoji, lvl] = m < 1 ? ["Sin lluvia importante","🌤️","l-0"]
    : m <= 5 ? ["Llovizna posible","🌦️","l-vl"]
    : m <= 15 ? ["Lluvia leve posible","🌦️","l-l"]
    : m <= 30 ? ["Lluvia moderada posible","🌧️","l-m"]
    : m <= 60 ? ["Lluvia fuerte posible","🌧️","l-f"]
    : ["Lluvia muy fuerte posible","⛈️","l-i"];
  const mm = m < 1 ? "" : (a===b ? `${b} mm` : `${a} a ${b} mm`);
  return Object.assign(out, {txt, emoji, lvl, mm, duda: v.length>1 && Math.min(...v)<1 && m>5});
}
function fcDia(day){
  const hoy = todayIsoLima(), man = isoLima(Date.now()+86400000);
  return day===hoy ? "Hoy" : (day===man ? "Mañana" : "");
}
function zonaPortada(){
  const ks = Object.keys(FORECAST_ZONES).filter(k=>FORECAST_ZONES[k].dept===(GLOBAL_DEPT||"Piura"));
  return ks.find(k=>normProv(provOf(FORECAST_ZONES[k].loc))===RAIN_PROV) || ks[0] || "piura";
}
function dengueCasesFor(name, w){
  const dg = DATA.dengue;
  if(!dg) return 0;
  if(w==="year"){
    const d = (dg.departamentos||[]).find(x=>x.name===name);
    return d ? d.cases : 0;
  }
  const arr = dg.weekly && dg.weekly[name]; if(!arr) return 0;
  const win = DENGUE_WINDOWS[w];
  if(!win || !win.idx) return 0;
  return win.idx.reduce((s,i)=>s+(arr[i]||0),0);
}

/* ===== Preferencias, fusión de payloads y fetch paralelo ===== */
function savePrefs(){
  try{ localStorage.setItem("meteopiura_prefs_v1", JSON.stringify({dept:GLOBAL_DEPT, rainProv:RAIN_PROV, tempProv:TEMP_PROV, forecastProv:FORECAST_PROV})); }catch(e){}
}
function loadPrefs(){
  try{
    const raw = localStorage.getItem("meteopiura_prefs_v1"); if(!raw) return;
    const p = JSON.parse(raw); if(!p || typeof p!=="object") return;
    if(p.dept && DEPT_MAP[p.dept]){
      GLOBAL_DEPT = p.dept; RAIN_DEPT = p.dept; FORECAST_DEPT = p.dept;
      TEMP_DEPT = {Piura:"piura", Tumbes:"tumbes", Lambayeque:"lambayeque"}[p.dept] || "piura";
      ["rainDept","tempDept","riverDept","forecastDept","globalDeptSel"].forEach(id=>{ const el=document.getElementById(id); if(el) el.value=p.dept; });
    }
    if(p.rainProv) RAIN_PROV = p.rainProv;
    if(p.tempProv) TEMP_PROV = p.tempProv;
    if(p.forecastProv) FORECAST_PROV = p.forecastProv;
  }catch(e){}
}

function applyDenguePayload(j){
  if(!j || typeof j!=="object" || !j.t) return;
  DATA.dengue = {
    updated: j.updated || (j.t.fecha ? j.t.fecha + ", 8:00 a. m." : ""),
    checked: j.checked || "",
    t: j.t, t1: j.t1, t2: j.t2,
    departamentos: j.departamentos || (DATA.dengue && DATA.dengue.departamentos) || [],
    weekly: j.weekly || (DATA.dengue && DATA.dengue.weekly) || {},
    sourceNote: j.sourceNote || ""
  };
  if(j.windows && typeof j.windows === "object"){
    DENGUE_WINDOWS = j.windows;
    const sel = document.getElementById("dengueWindow");
    if(sel){
      Object.entries(DENGUE_WINDOWS).forEach(([k,v])=>{
        const opt = sel.querySelector(`option[value="${k}"]`);
        if(opt && v && v.label) opt.textContent = v.label;
      });
    }
  }
}

function applyDataPayload(j){
  if(!j || typeof j!=="object") return;
  if(j.updated) DATA.updated = j.updated;
  if(j.rain) { DATA.rain = Object.assign({}, j.rain); delete DATA.rain.piura; }
  if(j.temp) { DATA.temp = Object.assign({}, j.temp); delete DATA.temp.piura; }
  if(j.metar) DATA.metar = j.metar;
  if(j.forecast) { DATA.forecast = j.forecast; DATA.forecasts.piura = j.forecast; }
  if(j.forecasts) Object.entries(j.forecasts).forEach(([k,v])=>{ if(v && v.length) DATA.forecasts[k] = v; });
  if(j.dengue) applyDenguePayload(j.dengue);
  if(j.rivers && j.rivers.length) DATA.rivers = j.rivers.filter(r=>r.name!=="Chulucanas").map(r=>{
    if(r.pechp){ r.pechp.time=normalize24(r.pechp.time); if(r.pechp.series) r.pechp.series=r.pechp.series.map(p=>[normalize24(p[0]),p[1]]); }
    if(r.phisis) r.phisis.time=normalize24(r.phisis.time);
    if(r.series) r.series=r.series.map(p=>[normalize24(p[0]),p[1]]);
    return r;
  });
  if(j.riversUpdated) DATA.riversUpdated = j.riversUpdated;
  if(j.aliviadero!==undefined) DATA.aliviadero = j.aliviadero;
  if(j.poechosDaily && j.poechosDaily.length) DATA.poechosDaily = j.poechosDaily;
  if(j.sanLorenzoDaily && j.sanLorenzoDaily.length) DATA.sanLorenzoDaily = j.sanLorenzoDaily;
  if(j.tinajonesDaily && j.tinajonesDaily.length) DATA.tinajonesDaily = j.tinajonesDaily;
  if(j.poechosReleased && j.poechosReleased.length) DATA.poechosReleased = j.poechosReleased;
  if(j.poechosPechp){
    j.poechosPechp.time = normalize24(j.poechosPechp.time);
    if(j.poechosPechp.series) j.poechosPechp.series = j.poechosPechp.series.map(p=>[normalize24(p[0]),p[1]]);
    DATA.poechosPechp = j.poechosPechp;
  }
  if(j.goreReportDate) DATA.goreReportDate = j.goreReportDate;
  if(j.senamhi && j.senamhi.stations){
    DATA.senamhi = Object.assign({}, j.senamhi, {
      stations: j.senamhi.stations.filter(s=>s && !isJunkGeo(s.name) && !isJunkGeo(provOf(s.loc)))
    });
  }
  if(j.senamhi_now && j.senamhi_now.points) DATA.senamhi_now = j.senamhi_now;
  if(j.senamhi_avisos && j.senamhi_avisos.by_dept) DATA.senamhi_avisos = j.senamhi_avisos;
  if(j.radar_gif_updated) DATA.radar_gif_updated = j.radar_gif_updated;
  if(j.radar_mp4_updated) DATA.radar_mp4_updated = j.radar_mp4_updated;
  if(j.radar_png_updated){
    DATA.radar_png_updated = j.radar_png_updated;
    const im = document.getElementById("radarStillImg");
    const want = "https://ecrmm.udep.edu.pe/Radar/src/live/radar.png?v=" + encodeURIComponent(j.radar_png_updated);
    if(im && im.dataset.ver !== j.radar_png_updated){ im.dataset.ver = j.radar_png_updated; im.src = want; }
  }
  if(document.getElementById("radarFast") && document.getElementById("radarFast").style.display !== "none" && typeof showRadar === "function") showRadar("fast");
  if(j.updated) document.querySelectorAll(".rain-updated,.temp-updated").forEach(e=>e.textContent=j.updated);
}

function saveCachedData(j){
  try{
    const lite = {updated:j.updated, rain:j.rain, temp:j.temp, metar:j.metar, forecast:j.forecast, forecasts:j.forecasts, senamhi:j.senamhi, senamhi_now:j.senamhi_now, senamhi_avisos:j.senamhi_avisos, radar_gif_updated:j.radar_gif_updated, radar_mp4_updated:j.radar_mp4_updated, radar_png_updated:j.radar_png_updated};
    localStorage.setItem("meteopiura_data_v1", JSON.stringify(lite));
  }catch(e){}
}

function hydrateFromCache(){
  try{
    const cachedRaw = localStorage.getItem("meteopiura_data_v1");
    if(cachedRaw){ applyDataPayload(JSON.parse(cachedRaw)); hydratedFromCache = true; }
  }catch(e){}
  try{
    const cachedRivers = localStorage.getItem("meteopiura_rivers_v1");
    if(cachedRivers){ applyDataPayload(JSON.parse(cachedRivers)); }
  }catch(e){}
  try{
    const cachedIntensity = localStorage.getItem("meteopiura_intensity_v1");
    if(cachedIntensity){ INTENSITY = JSON.parse(cachedIntensity); }
  }catch(e){}
  try{
    const cachedDengue = localStorage.getItem("meteopiura_dengue_v1");
    if(cachedDengue){ applyDenguePayload(JSON.parse(cachedDengue)); }
  }catch(e){}
  try{
    const cachedGoes = localStorage.getItem("meteopiura_goes_v1");
    if(cachedGoes){ GOES = JSON.parse(cachedGoes); }
  }catch(e){}
}

function goesBaseUrl(){
  const br = (GOES && GOES.media_branch) ? GOES.media_branch : "media";
  return "https://raw.githubusercontent.com/renzo1001/meteopiura/" + encodeURIComponent(br) + "/assets/";
}

function applyGoes(j){
  if(!j || !j.image_utc) return;
  GOES = j;
  const base = goesBaseUrl();
  const v = "?v=" + encodeURIComponent(j.image_utc);
  const im = document.getElementById("goesStillImg");
  if(im) im.src = base + "goes-costa-norte.jpg" + v;
  const vid = document.getElementById("goesVideo");
  if(vid){
    vid.poster = base + "goes-costa-norte.jpg" + v;
    if(vid.dataset.loaded){
      vid.src = base + "goes-costa-norte.mp4" + v;
      if(document.getElementById("goesAnim") && document.getElementById("goesAnim").style.display !== "none") vid.play().catch(()=>{});
    }
  }
  const hhmm = s => (s || "").slice(11, 16);
  const upd = document.getElementById("goesUpdated");
  if(upd) upd.textContent = "Imagen de las " + hhmm(j.image_peru) + " (hora de Perú) · Animación: " + hhmm(j.anim_from_peru) + "–" + hhmm(j.anim_to_peru) + " · Se refresca cada 30 min";
  const st = document.getElementById("goesSourceTime");
  if(st) st.textContent = "Imagen de las " + hhmm(j.image_peru) + " en Perú.";
}

const IS_LOCAL_HOST = (location.hostname === "127.0.0.1" || location.hostname === "localhost");
const RAW_DATA_BASE = "https://raw.githubusercontent.com/renzo1001/meteopiura/main/data/";

function fetchJsonTimeout(url, ms){
  const ac = new AbortController();
  const timer = setTimeout(()=>ac.abort(), ms || 12000);
  return fetch(url, {cache:"no-store", signal:ac.signal})
    .then(r=>{ clearTimeout(timer); if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
    .catch(e=>{ clearTimeout(timer); throw e; });
}

let dataRetries = 0;
function fetchDataJSON(){
  fetchJsonTimeout(RAW_DATA_BASE + "data.json", 15000)
    .catch(()=>fetchJsonTimeout("data/data.json", 8000))
    .then(j=>{
      applyDataPayload(j);
      saveCachedData(j);
      if(typeof renderAll === "function") renderAll();
      if(typeof showRadar === "function") showRadar("still");
      if(typeof hideSync === "function") hideSync();
    }).catch(()=>{
      if(dataRetries < 1){ dataRetries++; setTimeout(fetchDataJSON, 3000); return; }
      const msg = hydratedFromCache && DATA.updated
        ? "Sin conexión: mostrando datos guardados en este dispositivo (" + shortDateTime(DATA.updated) + ")."
        : "Sin conexión: mostrando la foto guardada del " + (SNAPSHOT.updated||"").split(",")[0] + ".";
      if(typeof showSync === "function") showSync(msg, true);
    });
}

let riversRetries = 0;
function fetchRivers(){
  fetchJsonTimeout(RAW_DATA_BASE + "rivers.json", 15000)
    .catch(()=>fetchJsonTimeout("data/rivers.json", 8000))
    .then(j=>{
      applyDataPayload(j);
      try{ localStorage.setItem("meteopiura_rivers_v1", JSON.stringify(j)); }catch(e){}
      if(typeof renderAll === "function") renderAll();
      if(typeof showRadar === "function") showRadar("still");
    }).catch(()=>{
      if(riversRetries < 1){ riversRetries++; setTimeout(fetchRivers, 3000); return; }
      if(typeof showSync === "function") showSync("Sin conexión: mostrando ríos guardados" + (DATA.riversUpdated ? " (" + DATA.riversUpdated + ")" : "") + ".", true);
    });
}

function fetchIntensity(){
  fetchJsonTimeout(RAW_DATA_BASE + "intensity.json", 8000)
    .catch(()=>fetchJsonTimeout("data/intensity.json", 6000))
    .then(j=>{
      if(j && j.stations){
        INTENSITY = j;
        try{ localStorage.setItem("meteopiura_intensity_v1", JSON.stringify(j)); }catch(e){}
        if(typeof renderNow === "function") renderNow();
        if(typeof renderDaily === "function") renderDaily();
      }
    }).catch(()=>{});
}

function fetchGoes(){
  fetchJsonTimeout(RAW_DATA_BASE + "goes.json", 8000)
    .catch(()=>fetchJsonTimeout("data/goes.json", 6000))
    .then(j=>{
      if(j && j.image_utc){
        applyGoes(j);
        try{ localStorage.setItem("meteopiura_goes_v1", JSON.stringify(j)); }catch(e){}
      }
    }).catch(()=>{});
}

/* Avisos oficiales cargados aparte y estado de El Niño según el ENFEN */
let NINO = null;
function fetchPequeno(archivo, clave, aplicar){
  try{ const c = localStorage.getItem(clave); if(c) aplicar(JSON.parse(c)); }catch(e){}
  const a = IS_LOCAL_HOST ? "data/"+archivo : RAW_DATA_BASE+archivo, b = IS_LOCAL_HOST ? RAW_DATA_BASE+archivo : "data/"+archivo;
  fetchJsonTimeout(a, 8000).catch(()=>fetchJsonTimeout(b, 8000)).then(j=>{
    if(!j) return;
    aplicar(j);
    try{ localStorage.setItem(clave, JSON.stringify(j)); }catch(e){}
  }).catch(()=>{});
}
function fetchAvisos(){ fetchPequeno("avisos.json", "meteopiura_avisos_v1", j=>{ if(Array.isArray(j.avisos)){ AVISOS_EXTRA = j; if(typeof renderTrafficLight==="function") renderTrafficLight(); } }); }
function fetchNino(){ fetchPequeno("nino.json", "meteopiura_nino_v1", j=>{ if(j.estado){ NINO = j; if(typeof renderNino==="function") renderNino(); } }); }

/* Dengue desacoplado (data/dengue.json): lee raw.githubusercontent en producción
   (o data/dengue.json local en desarrollo) con respaldo automático en localStorage y SNAPSHOT. */
function fetchDengueJSON(){
  const primary = IS_LOCAL_HOST ? "data/dengue.json" : (RAW_DATA_BASE + "dengue.json");
  const fallback = IS_LOCAL_HOST ? (RAW_DATA_BASE + "dengue.json") : "data/dengue.json";
  fetchJsonTimeout(primary, 8000)
    .catch(()=>fetchJsonTimeout(fallback, 8000))
    .then(j=>{
      if(j && j.t){
        applyDenguePayload(j);
        try{ localStorage.setItem("meteopiura_dengue_v1", JSON.stringify(j)); }catch(e){}
        if(typeof renderDengue === "function") renderDengue();
      }
    }).catch(()=>{});
}

function fetchUdepLive(){
  fetchJsonTimeout("https://ecrmm.udep.edu.pe/api/latest", 8000).then(latest=>{
    const map = {chavez:"chavez",paita:"paita",morropon:"morropon",negritos:"negritos",huancabamba:"huancabamba",bayovar:"bayovar"};
    Object.entries(map).forEach(([apiKey, key])=>{
      const s = latest[apiKey]; if(!s || !DATA.temp[key]) return;
      DATA.temp[key].t = s.temperatura; DATA.temp[key].hum = s.humedad; DATA.temp[key].dew = s.puntoRocio;
      if(s.viento!==undefined) DATA.temp[key].wind = s.viento;
      if(s.lluvia!==undefined) DATA.temp[key].rain = s.lluvia;
      if(s.ts) DATA.temp[key].ms = new Date(s.ts).getTime() || 0;
      if(s.ts) DATA.temp[key].time = new Intl.DateTimeFormat("es-PE",{timeZone:"America/Lima",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(s.ts));
    });
    if(typeof renderHero === "function") renderHero();
    if(typeof renderNow === "function") renderNow();
    if(typeof renderTemp === "function") renderTemp();
    if(typeof renderForecast === "function") renderForecast();
  }).catch(()=>{});
}

function fetchForecastZone(zone){
  const z = FORECAST_ZONES[zone];
  if(!z) return;
  const statusEl = document.getElementById("forecastStatus");
  const url = "https://api.open-meteo.com/v1/forecast?latitude=" + z.lat + "&longitude=" + z.lon +
    "&daily=precipitation_sum,temperature_2m_max,temperature_2m_min&models=ecmwf_ifs,gfs_seamless&timezone=America%2FLima&forecast_days=5";
  fetch(url).then(r=>{ if(!r.ok) throw 0; return r.json(); }).then(j=>{
    if(!j.daily || !j.daily.time || !j.daily.time.length) throw 0;
    DATA.forecasts[zone] = j.daily.time.map((d,i)=>({
      day:d,
      ecmwf:j.daily.precipitation_sum_ecmwf_ifs?.[i],
      gfs:j.daily.precipitation_sum_gfs_seamless?.[i],
      emax:j.daily.temperature_2m_max_ecmwf_ifs?.[i],
      emin:j.daily.temperature_2m_min_ecmwf_ifs?.[i],
      gmax:j.daily.temperature_2m_max_gfs_seamless?.[i],
      gmin:j.daily.temperature_2m_min_gfs_seamless?.[i]
    }));
    if(zone==="piura") DATA.forecast = DATA.forecasts[zone];
    if(typeof renderHeroNext === "function") renderHeroNext();
    const z2 = FORECAST_ZONES[zone];
    const inProv = z2 && z2.dept===FORECAST_DEPT && normProv(provOf(z2.loc))===FORECAST_PROV;
    if(inProv){
      if(statusEl) statusEl.textContent = "Actualizado en vivo desde Open-Meteo para " + z.name + ".";
      if(typeof renderForecast === "function") renderForecast();
    }
  }).catch(()=>{
    if(zone===FORECAST_ZONE && statusEl) statusEl.textContent = "Sin dato nuevo para " + z.name + " (Open-Meteo no respondió): se muestra el último dato guardado.";
  });
}
