#!/usr/bin/env python3
"""MeteoPiura — jalar el bloque diario SENAMHI y la lluvia de ahora
desde esta computadora.

El corredor de GitHub no recibe respuesta de /meteorology/* (timeout),
aunque la API del SENAMHI responde bien desde aquí (<1 s). Este script
descarga el data.json actual del repo, llama a fetch_senamhi_rain() y a
fetch_senamhi_now() de sync.py (reutilizados por importación, sin
duplicar la lógica) desde esta VM y fusiona lo obtenido en data.json,
exactamente como hace main() de sync.py: el bloque diario se reemplaza
cuando el día es nuevo (con historial recortado a 30 días, d7 y d30
recalculados), y los puntos de ahora se fusionan por zona quedándose el
más reciente (fecha, hora). También jala los avisos oficiales con
fetch_senamhi_avisos() de sync.py (misma fuente que main() de sync.py:
main.php?dp=<dept>&p=aviso-meteorologico, variable AVMET_FILAS; la URL
site/descarga-datos/data/aviso.json da 404, verificado 9 dic 2026) y los
guarda en data.json como `senamhi_avisos` (mismo formato: {source,
by_dept, count}), solo avisos vigentes/emitidos de Piura, Tumbes y
Lambayeque. Solo se escribe si el día obtenido es más reciente que el
del repo, si el mismo día trae más estaciones que el bloque del repo
(la cobertura se completa durante el día: el 6 dic 2026 se publicó con
14 estaciones y llegó a 59), si algún punto de ahora es más reciente o
si los avisos cambiaron (idempotente); ante un fallo de la API no se
escribe nada de esa parte y se sale con código distinto de 0 solo si
fallaron las tres. Nunca inventa valores. La fusión se hace siempre
sobre una copia fresca de main descargada justo antes de publicar (con
comprobación de último momento): fusionar sobre la descarga inicial,
de minutos antes, revertía generated_at_peru/updated cuando el
workflow publicaba entretanto (11 dic 2026, 04:07 -> 03:11); las
marcas temporales nunca retroceden. Además registra cada lectura
de intensidad (mm/h) en data/intensity.json (archivo aparte que solo
escribe esta VM, dedupe por estación+fecha+hora, recorte a 90 días)
para la mini tabla «top 5 de horas más intensas» de Lluvia ahora: la
API del SENAMHI no guarda historial de intensidad, el registro empieza
el 11 dic 2026. Se registran los puntos SENAMHI con estación cercana y
también las estaciones UDEP (api/latest, campo lluvia), porque las
tarjetas sin estación SENAMHI cercana pero con pluviómetro UDEP en vivo
(Chulucanas/Chávez, Negritos, Huancabamba, Bayóvar) muestran esa
intensidad y llevan la misma mini tabla (pedido de Renzo, 11 dic 2026:
toda tarjeta que muestre intensidad lleva la tabla). Las estaciones
UDEP se guardan con clave «UDEP <nombre>» (p. ej. «UDEP Chávez») para
no chocar con estaciones SENAMHI homónimas; la página construye la
misma clave desde DATA.temp.
Además procesa el satélite GOES-19 del SENAMHI (sector Costa Norte,
canal infrarrojo C13, variante CP con etiquetas de ciudades; patrón
usr/sat/G16D/CNP/CNPC13CP{AAAAMMDDHHMM}.jpg en hora UTC, imagen cada
10 min con ~15 min de retraso de publicación; verificado 11 dic 2026):
descarga la última imagen y 10 frames repartidos en 3 h (cada 20 min),
genera foto fija JPG de 960 px y animación MP4 de 720 px a 240 ms por
frame (misma velocidad que el GIF del radar UDEP; el GIF saldría de
~12 MB y el MP4 de ~0,7 MB) y publica assets/goes-costa-norte.jpg y
assets/goes-costa-norte.mp4 en la rama huérfana `media` (1 commit,
conservando el radar MP4 de sync.py; los binarios rotativos ya no
inflan main) y data/goes.json en main con "media_branch": "media"
(hora de la imagen y
ventana de la animación, archivo que SOLO escribe esta VM, como
intensity.json, para que la carrera workflow/VM no revierta la marca).
Fallo aislado en ambos sentidos: si GOES falla se conservan los assets
anteriores y el resto del script sigue; si el resto falla, GOES ya se
actualizó (va primero en main()).
Uso: python3 scripts/senamhi_vm_fetch.py
"""
import base64
import copy
import json
import os
import subprocess
import sys
import tempfile
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sync  # noqa: E402  (fetch_senamhi_rain, fetch_senamhi_now y helpers)

GH_PY = "/home/hatch/workspace/custom-connectors/custom.github/bin/gh.py"
REPO_PATH = "data/data.json"
INTENSITY_PATH = "data/intensity.json"
INTENSITY_SOURCE = ("SENAMHI (clima actual) y UDEP/ECRMM (api/latest) "
                    "— registro propio")
INTENSITY_KEEP_DAYS = 90
GOES_PATH = "data/goes.json"
GOES_STILL_PATH = "assets/goes-costa-norte.jpg"
GOES_ANIM_PATH = "assets/goes-costa-norte.mp4"
GOES_URL = ("https://www.senamhi.gob.pe/usr/sat/G16D/CNP/"
            "CNPC13CP{stamp}.jpg")  # Costa Norte, infrarrojo C13, hora UTC
GOES_FRAME_MS = 240  # misma velocidad que el GIF del radar UDEP
LOG_PATH = ("/home/hatch/workspace/goals/meteopiura-primera-actualizaci-n-autom-tica"
            "/hidden_files/auto-sync-hourly-log.md")
MAX_PUT_ATTEMPTS = 3

MESES_NUM = {"ene": 1, "feb": 2, "mar": 3, "abr": 4, "may": 5, "jun": 6,
             "jul": 7, "ago": 8, "sep": 9, "set": 9, "oct": 10, "nov": 11,
             "dic": 12}


def now_madrid():
    try:
        from zoneinfo import ZoneInfo
        return datetime.now(ZoneInfo("Europe/Madrid"))
    except Exception:
        return datetime.now(timezone(timedelta(hours=1)))  # CET en diciembre


def log_line(text):
    line = f"- {now_madrid().strftime('%Y-%m-%d %H:%M')} CET | SENAMHI VM: {text}\n"
    with open(LOG_PATH, "a", encoding="utf-8") as f:
        f.write(line)
    return line.strip()


def gh_get(path):
    """Contenido JSON de un archivo del repo (gh.py get, content base64)."""
    proc = subprocess.run([sys.executable, GH_PY, "get", path],
                          capture_output=True, text=True, timeout=120)
    if proc.returncode != 0:
        raise RuntimeError(f"gh.py get {path} falló (rc={proc.returncode}): "
                           f"{proc.stderr.strip()[-300:]}")
    meta = json.loads(proc.stdout)
    return json.loads(base64.b64decode(meta["content"]).decode("utf-8"))


def gh_put(path, localfile, msg):
    """Escribe un archivo en el repo (gh.py put). Devuelve (rc, stdout, stderr)."""
    proc = subprocess.run([sys.executable, GH_PY, "put", path, localfile, msg],
                          capture_output=True, text=True, timeout=180)
    return proc.returncode, proc.stdout, proc.stderr


def keep_newest_stamps(merged, latest):
    """Nunca publicar marcas temporales más viejas que las de main:
    generated_at_peru y su versión legible updated (el mismo instante,
    escritos por sync.py) y radar_gif_updated/radar_png_updated se
    quedan con el valor más reciente entre lo que se va a publicar y
    el data.json actual del repo. Los formatos son comparables como
    texto (YYYY-MM-DD HH:MM e ISO con +00:00)."""
    if (str(latest.get("generated_at_peru") or "")
            > str(merged.get("generated_at_peru") or "")):
        merged["generated_at_peru"] = latest["generated_at_peru"]
        if latest.get("updated"):
            merged["updated"] = latest["updated"]
    for key in ("radar_gif_updated", "radar_png_updated"):
        if str(latest.get(key) or "") > str(merged.get(key) or ""):
            merged[key] = latest[key]
    return merged


def merge_senamhi_block(data, sen):
    """Fusiona el bloque SENAMHI obtenido en data.json, igual que main()
    de sync.py cuando el día es nuevo (reemplaza el bloque entero).
    También se usa para completar la cobertura del mismo día: el
    llamador escribe cuando el día es más reciente o cuando el mismo día
    trae más estaciones que el bloque del repo."""
    hist = sync.merge_senamhi_history(data.get("senamhi_history"),
                                      sen.get("history"), sen["date_iso"],
                                      sen["stations"])
    for s in sen["stations"]:
        sid = sync.senamhi_station_id(s.get("dept"), s.get("name"))
        if sid:
            cur = hist.setdefault(sen["date_iso"], {}).get(sid)
            if cur is None or s["mm"] > cur:
                hist[sen["date_iso"]][sid] = s["mm"]
    data["senamhi"] = sen
    data["senamhi_history"] = hist
    for s in data["senamhi"]["stations"]:
        sid = sync.senamhi_station_id(s.get("dept"), s.get("name"))
        tot, n = sync.history_window_total(hist, sid,
                                            sen["date_iso"], s["mm"], 7)
        if n >= (s.get("d7n") or 0):
            s["d7"], s["d7n"] = tot, n
        s["d30"], s["d30n"] = sync.senamhi_month_total(hist, sid, sen["date_iso"])
    status = data.get("status") or {}
    status["senamhi"] = (f"ok ({len(sen['stations'])} estaciones, "
                         f"{sen['date']}; historial {len(hist)} días)")
    data["status"] = status
    return data


def now_point_key(p):
    """Clave comparable (fecha ISO, hora) de un punto senamhi_now.
    Fecha '6 dic 2026' -> '2026-12-06'. Si no se puede leer, queda como
    la más vieja posible para que nunca gane a un punto con fecha válida."""
    try:
        dd, mon, yy = str(p.get("date", "")).split()
        iso = (f"{int(yy):04d}-{MESES_NUM[mon.lower().strip('.')]:02d}-"
               f"{int(dd):02d}")
    except Exception:
        iso = "0000-00-00"
    return (iso, str(p.get("time", "")))


def merge_senamhi_now(data, now_data):
    """Fusiona los puntos de ahora obtenidos en data.json, por zona: se
    queda el punto más reciente (fecha, hora) entre el del repo y el
    obtenido. Devuelve True si algún punto cambió (y actualiza
    status.senamhi_now); si no, deja data intacto y devuelve False."""
    repo_now = data.get("senamhi_now") or {}
    repo_pts = {p["zone"]: p for p in repo_now.get("points", [])
                if p.get("zone")}
    fresh_pts = {p["zone"]: p for p in (now_data.get("points") or [])
                 if p.get("zone")}
    merged = {}
    changed = False
    for z, old in repo_pts.items():
        new = fresh_pts.get(z)
        if new is not None and now_point_key(new) >= now_point_key(old):
            merged[z] = new
            if new != old:
                changed = True
        else:
            merged[z] = old
    for z, new in fresh_pts.items():
        if z not in merged:
            merged[z] = new
            changed = True
    if not changed:
        return False
    pts = list(merged.values())
    data["senamhi_now"] = {
        "source": (now_data.get("source") or repo_now.get("source")
                   or "SENAMHI — API Observatorio, clima actual"),
        "points": pts,
    }
    n_near = sum(1 for p in pts if p.get("near"))
    status = data.get("status") or {}
    status["senamhi_now"] = (f"ok ({n_near} de {len(pts)} puntos con "
                             "estación cercana)")
    data["status"] = status
    return True


def serialize_intensity(reg):
    """Texto de data/intensity.json: una línea por estación, lecturas
    compactas en una sola línea (mismo criterio que data/rivers.json,
    para que el diff sea mínimo)."""
    lines = ["{",
             f'"since":{json.dumps(reg["since"])},',
             f'"source":{json.dumps(reg["source"], ensure_ascii=False)},',
             '"stations":{']
    items = []
    for name, readings in reg["stations"].items():
        items.append(f"{json.dumps(name, ensure_ascii=False)}:"
                     f"{json.dumps(readings, separators=(',', ':'))}")
    lines.append(",\n".join(items))
    lines.append("}")
    lines.append("}")
    return "\n".join(lines) + "\n"


def udep_intensity_readings():
    """Lecturas de intensidad (mm/h) de las estaciones UDEP en vivo
    (api/latest, campo lluvia, ts en ms) para el registro de
    intensidad: las tarjetas de Lluvia ahora sin estación SENAMHI
    cercana pero con pluviómetro UDEP (Chulucanas/Chávez, Negritos,
    Huancabamba, Bayóvar) muestran esa intensidad y llevan la misma
    mini tabla top 5. Se registran todas las estaciones UDEP con
    lluvia no nula (si un punto hoy SENAMHI pasara a respaldo UDEP, su
    tabla ya tendría historia; Paita, sin pluviómetro, lluvia null, se
    salta sola). Clave «UDEP <nombre>» para no chocar con estaciones
    SENAMHI homónimas; la página construye la misma clave."""
    readings = []
    latest = sync.fetch_json("https://ecrmm.udep.edu.pe/api/latest",
                             timeout=30)
    for key in sync.UDEP_KEYS:
        s = latest.get(key) or {}
        rain, ts = s.get("lluvia"), s.get("ts")
        if rain is None or not ts:
            continue
        name = sync.STATIONS[key]["name"]
        station = name if name.startswith("UDEP ") else f"UDEP {name}"
        when = datetime.fromtimestamp(ts / 1000, tz=sync.LIMA)
        readings.append((station, when.strftime("%Y-%m-%d %H:%M"), rain))
    return readings


def record_intensity(now_data):
    """Registra las lecturas de intensidad (mm/h) en
    data/intensity.json, para la mini tabla «top 5 de horas más
    intensas» de las tarjetas de Lluvia ahora (aprobado por Renzo el
    11 dic 2026; ampliado ese mismo día a las tarjetas con intensidad
    UDEP). Dos fuentes: puntos SENAMHI con estación cercana y
    estaciones UDEP en vivo; cada una con fallo aislado, para que una
    no bloquee el registro de la otra. La API del SENAMHI no guarda
    historial de intensidad: el registro se construye desde el 11 dic
    2026 con lo que este control ya lee cada 30 min. Archivo aparte
    que SOLO escribe esta VM (el workflow de GitHub escribe data.json
    y ya hubo carreras de rebase). Dedupe por estación+fecha+hora,
    incluidas las lecturas de 0,0 («no llovió», no «sin dato»);
    recorte a 90 días. Si algo falla se anota en el registro y se
    sigue: nunca rompe el resto del script."""
    try:
        readings = []
        for p in ((now_data or {}).get("points") or []):
            if not p.get("near") or p.get("mm_h") is None:
                continue
            station = p.get("station")
            date_iso = p.get("date_iso")
            time = str(p.get("time") or "")
            if not station or not date_iso or len(time) != 5 or time[2] != ":":
                continue
            readings.append((station, f"{date_iso} {time}", p["mm_h"]))
        try:
            readings += udep_intensity_readings()
        except Exception as e:
            log_line(f"ERROR al leer intensidad UDEP: {e}; se registra "
                     "solo SENAMHI.")
        if not readings:
            return
        for attempt in range(1, 3):
            created = False
            try:
                reg = gh_get(INTENSITY_PATH)
            except Exception as e:
                if "404" not in str(e):
                    raise
                reg = {"since": sync.now_lima().date().isoformat(),
                       "source": INTENSITY_SOURCE, "stations": {}}
                created = True
            stations = reg.setdefault("stations", {})
            reg["source"] = INTENSITY_SOURCE
            added = 0
            for station, ts, mm_h in readings:
                lst = stations.setdefault(station, [])
                if ts not in {r[0] for r in lst}:
                    lst.append([ts, mm_h])
                    added += 1
            cutoff = (sync.now_lima().date()
                      - timedelta(days=INTENSITY_KEEP_DAYS)).isoformat()
            trimmed = 0
            for station, lst in stations.items():
                kept = [r for r in lst if str(r[0])[:10] >= cutoff]
                trimmed += len(lst) - len(kept)
                stations[station] = sorted(kept, key=lambda r: r[0])
            if not added and not trimmed and not created:
                return
            tmp = tempfile.mkstemp(prefix="intensity_", suffix=".json")[1]
            try:
                with open(tmp, "w", encoding="utf-8") as f:
                    f.write(serialize_intensity(reg))
                rc, out, err = gh_put(
                    INTENSITY_PATH, tmp,
                    "[CF-Pages-Skip] Registrar intensidad de lluvia")
            finally:
                try:
                    os.unlink(tmp)
                except OSError:
                    pass
            if rc == 0:
                log_line(f"intensidad: {added} lectura(s) nueva(s)"
                         + (f", {trimmed} recortada(s) por antigüedad"
                            if trimmed else "")
                         + " en data/intensity.json.")
                return
            if "409" in (out + err) and attempt == 1:
                continue  # re-descargar y re-fusionar una vez
            log_line(f"ERROR al registrar intensidad (gh.py put rc={rc}): "
                     f"{(err or out).strip()[-300:]}; se sigue sin registro.")
            return
    except Exception as e:
        log_line(f"ERROR al registrar intensidad: {e}; se sigue sin registro.")


def _goes_download(stamp):
    """JPG GOES-19 Costa Norte C13 de un instante UTC (datetime) o None
    si el SENAMHI aún no lo publicó (404) o la respuesta no es un JPG
    plausible."""
    import urllib.request
    url = GOES_URL.format(stamp=stamp.strftime("%Y%m%d%H%M"))
    req = urllib.request.Request(
        url, headers={"User-Agent": "MeteoPiura (meteopiura.pages.dev)"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            data = r.read()
    except Exception:
        return None
    if len(data) < 10000 or not data.startswith(b"\xff\xd8"):
        return None
    return data


def _gh_api(path, method="GET", payload=None):
    """GitHub API con la misma credencial delegada que usa gh.py
    (custom.github). Devuelve el JSON parseado; HTTPError si falla."""
    import urllib.error
    import urllib.request
    sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
    from dynamic_credentials import add_surrogate_to_request
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(
        "https://api.github.com" + path, data=data, method=method)
    req.add_header("Accept", "application/vnd.github+json")
    req.add_header("X-GitHub-Api-Version", "2022-11-28")
    if data:
        req.add_header("Content-Type", "application/json")
    add_surrogate_to_request(req, "custom.github",
                             allowed_hosts=["api.github.com"])
    with urllib.request.urlopen(req, timeout=120) as resp:
        body = resp.read()
        return json.loads(body) if body else {}


def publish_goes_to_media(still, anim, commit_msg):
    """Publica la foto y la animación GOES en la rama huérfana `media`
    (siempre 1 solo commit sin padres, force-push), conservando los
    demás archivos ya presentes (el radar MP4 de sync.py). La VM no
    es un repo git y publica por API (gh.py), así que aquí se usa la
    Git Data API: blobs nuevos + árbol con las entradas conservadas
    por su sha + commit huérfano + actualización forzada de la ref.
    Equivale a publish_to_media_branch() de sync.py, que en Actions
    sí tiene git con credenciales. Lanza excepción si algo falla."""
    import urllib.error
    repo = "/repos/renzo1001/meteopiura"
    keep = []
    ref_exists = True
    try:
        ref = _gh_api(f"{repo}/git/ref/heads/media")
        commit = _gh_api(f"{repo}/git/commits/{ref['object']['sha']}")
        tree = _gh_api(f"{repo}/git/trees/{commit['tree']['sha']}"
                       "?recursive=1")
        for e in tree.get("tree", []):
            if e["type"] == "blob" and e["path"] not in (
                    GOES_STILL_PATH, GOES_ANIM_PATH):
                keep.append({"path": e["path"], "mode": e["mode"],
                             "type": "blob", "sha": e["sha"]})
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise
        ref_exists = False  # la rama media aún no existe: se crea
    entries = list(keep)
    for path, local in ((GOES_STILL_PATH, still), (GOES_ANIM_PATH, anim)):
        with open(local, "rb") as f:
            blob = _gh_api(f"{repo}/git/blobs", method="POST", payload={
                "content": base64.b64encode(f.read()).decode(),
                "encoding": "base64"})
        entries.append({"path": path, "mode": "100644", "type": "blob",
                        "sha": blob["sha"]})
    new_tree = _gh_api(f"{repo}/git/trees", method="POST",
                       payload={"tree": entries})
    new_commit = _gh_api(f"{repo}/git/commits", method="POST", payload={
        "message": commit_msg, "tree": new_tree["sha"], "parents": []})
    if ref_exists:
        _gh_api(f"{repo}/git/refs/heads/media", method="PATCH",
                payload={"sha": new_commit["sha"], "force": True})
    else:
        _gh_api(f"{repo}/git/refs", method="POST", payload={
            "ref": "refs/heads/media", "sha": new_commit["sha"]})
    return new_commit["sha"], [e["path"] for e in keep]


def update_goes():
    """Satélite GOES-19 (SENAMHI, Costa Norte, infrarrojo C13) para la
    tarjeta entre el radar UDEP y Windy (aprobado por Renzo el 11 dic
    2026). Procesado en la VM como el radar: foto fija JPG 960 px y
    animación MP4 720 px con 10 frames repartidos en 3 h a 240 ms por
    frame. Publica assets/goes-costa-norte.jpg/.mp4 en la rama
    huérfana `media` (1 solo commit, force-push, conservando el radar
    MP4 que sube sync.py; desde el 11 dic 2026 los binarios rotativos
    ya no van a main, cuyo .git llegó a 2,2 GB) y data/goes.json en
    main con "media_branch": "media" (hora de la imagen y ventana;
    solo escribe esta VM, como intensity.json, para que la carrera
    workflow/VM no revierta la marca). Si no hay imagen más nueva que
    la ya publicada no se toca nada; si algo falla se conservan los
    assets anteriores y se sigue: nunca rompe el resto del script."""
    try:
        from io import BytesIO
        from PIL import Image
        now_utc = datetime.now(timezone.utc)
        base = now_utc.replace(minute=(now_utc.minute // 10) * 10,
                               second=0, microsecond=0)
        latest, latest_bytes = None, None
        for back in range(0, 13):  # el SENAMHI publica con ~15 min de retraso
            cand = base - timedelta(minutes=10 * back)
            latest_bytes = _goes_download(cand)
            if latest_bytes:
                latest = cand
                break
        if latest is None:
            log_line("ERROR GOES-19: ninguna imagen Costa Norte C13 en "
                     "las últimas 2 h; se conservan los assets anteriores.")
            return
        image_utc = latest.strftime("%Y-%m-%dT%H:%M:%SZ")
        try:
            prev = gh_get(GOES_PATH)
        except Exception:
            prev = None
        if (prev and prev.get("image_utc") == image_utc
                and prev.get("media_branch") == "media"):
            log_line(f"GOES-19: sin imagen nueva (última {image_utc}); "
                     "no se republica.")
            return
        # 10 frames cada 20 min en la ventana de 3 h que cierra latest.
        frames = []  # (instante UTC, bytes), cronológicos
        for i in range(9, -1, -1):
            t = latest - timedelta(minutes=20 * i)
            data = latest_bytes if i == 0 else _goes_download(t)
            if data:
                frames.append((t, data))
        if len(frames) < 4:
            log_line(f"ERROR GOES-19: solo {len(frames)} frames "
                     "disponibles; se conservan los assets anteriores.")
            return
        peru = timezone(timedelta(hours=-5))
        tmpdir = tempfile.mkdtemp(prefix="goes_")
        try:
            still = os.path.join(tmpdir, "goes-costa-norte.jpg")
            im = Image.open(BytesIO(latest_bytes)).convert("RGB")
            im.resize((960, round(im.height * 960 / im.width)),
                      Image.LANCZOS).save(still, "JPEG", quality=82)
            for n, (_t, data) in enumerate(frames):
                fim = Image.open(BytesIO(data)).convert("RGB")
                fim.resize((720, round(fim.height * 720 / fim.width)),
                           Image.LANCZOS).save(
                               os.path.join(tmpdir, f"frame_{n:02d}.jpg"),
                               "JPEG", quality=85)
            anim = os.path.join(tmpdir, "goes-costa-norte.mp4")
            proc = subprocess.run(
                ["ffmpeg", "-y", "-stream_loop", "2", "-framerate", f"1000/{GOES_FRAME_MS}",
                 "-i", os.path.join(tmpdir, "frame_%02d.jpg"),
                 "-vf", "scale=720:-2", "-c:v", "libx264",
                 "-pix_fmt", "yuv420p", "-crf", "29", "-preset", "medium",
                 "-movflags", "+faststart", anim],
                capture_output=True, text=True, timeout=180)
            if proc.returncode != 0 or not os.path.getsize(anim):
                log_line("ERROR GOES-19: ffmpeg falló "
                         f"(rc={proc.returncode}): "
                         f"{proc.stderr.strip()[-300:]}; se conservan los "
                         "assets anteriores.")
                return
            meta = {
                "source": ("SENAMHI, satélite GOES-19 (NOAA/NASA), canal "
                           "infrarrojo 13, sector Costa Norte"),
                "image_utc": image_utc,
                "image_peru": latest.astimezone(peru).strftime(
                    "%Y-%m-%d %H:%M"),
                "anim_from_peru": frames[0][0].astimezone(peru).strftime(
                    "%Y-%m-%d %H:%M"),
                "anim_to_peru": frames[-1][0].astimezone(peru).strftime(
                    "%Y-%m-%d %H:%M"),
                "frames": len(frames),
                "frame_ms": GOES_FRAME_MS,
                "media_branch": "media",
                "updated_utc": now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
            }
            metafile = os.path.join(tmpdir, "goes.json")
            with open(metafile, "w", encoding="utf-8") as f:
                json.dump(meta, f, ensure_ascii=False, indent=2)
                f.write("\n")
            # Assets primero (rama media) y goes.json al final (main):
            # la página usa su marca para refrescar la caché, así nunca
            # apunta a assets viejos. Los binarios ya no van a main.
            try:
                media_sha, kept = publish_goes_to_media(
                    still, anim,
                    f"GOES-19 Costa Norte {meta['image_peru']} Perú")
            except Exception as e:
                log_line(f"ERROR GOES-19 al publicar en rama media: {e}; "
                         "se conservan los assets anteriores.")
                return
            rc, out, err = gh_put(
                GOES_PATH, metafile,
                "[CF-Pages-Skip] GOES-19 Costa Norte marca "
                f"{meta['image_peru']} Perú")
            if rc != 0:
                log_line(f"ERROR GOES-19 al publicar {GOES_PATH} "
                         f"(gh.py put rc={rc}): "
                         f"{(err or out).strip()[-300:]}")
                return
            log_line(f"GOES-19: binarios en rama media "
                     f"(commit {media_sha[:10]}, conservados: "
                     f"{', '.join(kept) or 'ninguno'}).")
            log_line(f"GOES-19: imagen {meta['image_peru']} Perú "
                     f"({image_utc}), animación {meta['anim_from_peru'][11:]}"
                     f"–{meta['anim_to_peru'][11:]} con {len(frames)} "
                     f"frames a {GOES_FRAME_MS} ms; foto "
                     f"{os.path.getsize(still) // 1024} KB, MP4 "
                     f"{os.path.getsize(anim) // 1024} KB; publicado.")
        finally:
            for name in os.listdir(tmpdir):
                try:
                    os.unlink(os.path.join(tmpdir, name))
                except OSError:
                    pass
            try:
                os.rmdir(tmpdir)
            except OSError:
                pass
    except Exception as e:
        log_line(f"ERROR GOES-19: {e}; se conservan los assets anteriores "
                 "y se sigue con el resto.")


def summarize(data, sen):
    summary = {}
    if sen:
        stations = sen["stations"]
        hist = data.get("senamhi_history") or {}
        summary.update({
            "day_iso": sen["date_iso"],
            "date": sen["date"],
            "stations": len(stations),
            "history_days": len(hist),
            "d7": sum(1 for s in stations if s.get("d7") is not None),
            "d30": sum(1 for s in stations if s.get("d30") is not None),
            "status_senamhi": (data.get("status") or {}).get("senamhi"),
        })
    now_pts = (data.get("senamhi_now") or {}).get("points", [])
    if now_pts:
        summary["now_points"] = len(now_pts)
        summary["now_near"] = sum(1 for p in now_pts if p.get("near"))
        newest = max((now_point_key(p) for p in now_pts), default=None)
        summary["now_newest"] = newest
        summary["status_senamhi_now"] = (data.get("status") or {}).get(
            "senamhi_now")
    return summary


def main():
    # ---- 0) satélite GOES-19 (fallo aislado, va primero para que un
    # fallo del flujo de data.json no lo bloquee, y viceversa) ----
    update_goes()
    # ---- 1) data.json actual del repo ----
    try:
        data = gh_get(REPO_PATH)
    except Exception as e:
        log_line(f"ERROR al descargar data.json: {e}; no se escribió nada.")
        print(json.dumps({"ok": False, "error": f"descarga data.json: {e}"},
                         ensure_ascii=False))
        return 1
    prev_day_iso = (data.get("senamhi") or {}).get("date_iso")
    prev_hist = data.get("senamhi_history") or {}
    prev_now_points = {p["zone"]: p for p in
                       (data.get("senamhi_now") or {}).get("points", [])
                       if p.get("zone")}

    # ---- 2) bloque diario SENAMHI desde esta VM ----
    sen = None
    try:
        sen = sync.fetch_senamhi_rain(prev_hist, prev_day_iso)
    except Exception as e:
        log_line(f"ERROR: la API diaria del SENAMHI falló desde esta VM: {e}; "
                 "se sigue con la lluvia de ahora.")

    # ---- 2b) lluvia de ahora (mm/h) desde esta VM ----
    # El corredor tampoco actualiza ya estos puntos (quedaron en 5 dic
    # aunque la API devuelve 6 dic desde aquí): se jalan desde la VM con
    # la misma lógica de sync.py, que conserva el último valor bueno por
    # punto si una llamada falla.
    now_data = None
    try:
        now_data = sync.fetch_senamhi_now(prev_now_points)
    except Exception as e:
        log_line(f"ERROR: el clima actual del SENAMHI falló desde esta VM: {e}; "
                 "se sigue solo con el bloque diario.")
    # Registro propio de intensidad (data/intensity.json) para el top 5
    # de horas más intensas: independiente del flujo de data.json, para
    # que se registre aunque data.json no cambie en esta ejecución. Se
    # llama siempre (también sin now_data): dentro lee además la
    # intensidad UDEP en vivo para las tarjetas con respaldo UDEP.
    record_intensity(now_data)

    # ---- 2c) avisos oficiales del SENAMHI desde esta VM ----
    # GitHub Actions no llega a senamhi.gob.pe (timeout) y senamhi_avisos
    # queda en null en data.json; desde aquí sí responde. Misma función
    # que main() de sync.py (AVMET_FILAS); aviso.json da 404 (9 dic 2026).
    avisos = None
    avisos_error = ""
    try:
        avisos = sync.fetch_senamhi_avisos()
    except Exception as e:
        avisos_error = str(e)[:160]
        log_line(f"ERROR: los avisos del SENAMHI fallaron desde esta VM: {e}; "
                 "se sigue sin avisos.")
    if sen is None and now_data is None and avisos is None:
        print(json.dumps({"ok": False,
                          "error": "API SENAMHI diaria, de ahora y avisos fallaron"},
                         ensure_ascii=False))
        return 2

    # ---- 3) decidir si el bloque diario debe escribirse ----
    def daily_should_write(d):
        day_iso = (d.get("senamhi") or {}).get("date_iso")
        if not sen or not sen.get("date_iso"):
            return False
        if not day_iso or sen["date_iso"] > day_iso:
            return True
        # Mismo día, más estaciones: el SENAMHI publica el día por la
        # mañana con pocas estaciones y las demás reportan durante el
        # día (el 6 dic 2026 se publicó con 14 y llegó a 59). Sin esto
        # el bloque queda congelado en la foto de la mañana.
        if sen["date_iso"] == day_iso:
            prev_sts = (d.get("senamhi") or {}).get("stations") or []
            if len(sen.get("stations") or []) > len(prev_sts):
                return True
            # Migración suma parcial: reescribir si faltan conteos de
            # días (d7n/d30n) para rotular «4 de 7 días» en la web.
            return any(s.get("d7n") is None or s.get("d30n") is None
                       for s in prev_sts)
        return False

    # ---- 4) fusionar y publicar sobre la copia FRESCA de main ----
    # La descarga del paso 1 puede tener minutos (las llamadas a la API
    # tardan): mientras tanto el workflow de GitHub pudo publicar un
    # data.json más nuevo, y fusionar sobre la copia vieja revertía
    # generated_at_peru/updated (y radar_*_updated) a la marca anterior
    # aunque los bloques SENAMHI quedaran frescos (11 dic 2026: el run
    # #658 publicó 04:07 y este fetch, sobre su base de las 03:11,
    # revirtió la marca a 03:11). gh.py put no avisa: busca el SHA
    # actual y sube el contenido local, sobrescribiendo en silencio,
    # así que tampoco saltaba el reintento por 409. Por eso cada
    # intento parte de una descarga fresca de main, y justo antes de
    # publicar se comprueba que main no se movió otra vez.
    for attempt in range(1, MAX_PUT_ATTEMPTS + 1):
        try:
            data = gh_get(REPO_PATH)
        except Exception as e:
            log_line(f"ERROR al descargar data.json fresco (intento "
                     f"{attempt}): {e}; no se escribió nada.")
            return 1
        merged = copy.deepcopy(data)
        wrote_daily = False
        if daily_should_write(merged):
            merged = merge_senamhi_block(merged, sen)
            wrote_daily = True
        wrote_now = False
        if now_data is not None:
            wrote_now = merge_senamhi_now(merged, now_data)
        wrote_avisos = False
        if avisos is not None and avisos != merged.get("senamhi_avisos"):
            merged["senamhi_avisos"] = avisos
            status = merged.get("status") or {}
            status["senamhi_avisos"] = (f"ok ({avisos['count']} avisos en "
                                        "norte)")
            merged["status"] = status
            wrote_avisos = True
        elif avisos is None:
            # La fuente falló: se dice en el status (antes seguía "ok" con
            # avisos viejos) y se retiran los que ya vencieron.
            merged["senamhi_avisos"] = sync.quitar_avisos_vencidos(
                merged.get("senamhi_avisos"))
            status = merged.get("status") or {}
            status["senamhi_avisos"] = f"FALLA: {avisos_error}"
            merged["status"] = status
        if not wrote_daily and not wrote_now and not wrote_avisos:
            msg = ("sin cambio: día obtenido "
                   f"{sen.get('date_iso') if sen else '—'} no es más reciente que "
                   f"{(data.get('senamhi') or {}).get('date_iso')} del repo, no trae "
                   "más estaciones ese día, ningún punto de ahora es más reciente "
                   "y los avisos no cambiaron; no se escribe.")
            log_line(msg)
            print(json.dumps({"ok": True, "written": False,
                              "day_iso": sen.get("date_iso") if sen else None,
                              "prev_day_iso": (data.get("senamhi") or {}).get("date_iso")},
                             ensure_ascii=False))
            return 0
        # Guardia de último momento: si main se movió entre la descarga
        # fresca y ahora (p. ej. el workflow publicó en ese intervalo),
        # no sobrescribirlo con esta fusión: se re-fusiona lo mismo ya
        # obtenido sobre la copia nueva en el siguiente intento. En el
        # último intento se publica conservando al menos las marcas
        # temporales más recientes de main, que nunca deben retroceder.
        try:
            latest = gh_get(REPO_PATH)
        except Exception:
            latest = None
        if latest is not None and latest != data:
            if attempt < MAX_PUT_ATTEMPTS:
                log_line("main se movió antes de publicar (generated_at_peru "
                         f"{data.get('generated_at_peru')} -> "
                         f"{latest.get('generated_at_peru')}); se re-fusiona "
                         "sobre la copia nueva.")
                continue
            merged = keep_newest_stamps(merged, latest)
        put_msg = "[CF-Pages-Skip] SENAMHI desde la computadora de Coco"
        if wrote_daily:
            put_msg += f" {sen['date_iso']}"
        elif wrote_now:
            put_msg += " (ahora)"
        if wrote_avisos:
            put_msg += " + avisos"
        tmp = tempfile.mkstemp(prefix="senamhi_vm_data_", suffix=".json")[1]
        try:
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(merged, f, ensure_ascii=False, indent=2)
                f.write("\n")
            rc, out, err = gh_put(REPO_PATH, tmp, put_msg)
        finally:
            try:
                os.unlink(tmp)
            except OSError:
                pass
        if rc == 0:
            summary = summarize(merged, sen if wrote_daily else None)
            summary.update({"ok": True, "written": True, "attempt": attempt,
                            "wrote_daily": wrote_daily,
                            "wrote_now": wrote_now,
                            "wrote_avisos": wrote_avisos})
            bits = []
            if wrote_daily:
                bits.append(f"día {sen['date_iso']} ({sen['date']}), "
                            f"{summary['stations']} estaciones, historial "
                            f"{summary['history_days']} días, d7 en "
                            f"{summary['d7']}/{summary['stations']}, d30 en "
                            f"{summary['d30']}/{summary['stations']}")
            if wrote_now:
                bits.append(f"ahora: {summary['now_near']}/"
                            f"{summary['now_points']} puntos con estación "
                            f"cercana, lectura más reciente {summary['now_newest']}")
            if wrote_avisos:
                bits.append(f"avisos: {avisos['count']} activos en norte")
            log_line("; ".join(bits) + f"; publicado en data.json "
                     f"(intento {attempt}).")
            print(json.dumps(summary, ensure_ascii=False))
            return 0
        if "409" in (out + err):
            log_line(f"conflicto de SHA en el put (intento {attempt}/{MAX_PUT_ATTEMPTS}); "
                     "se re-descarga y se reintenta.")
            continue
        log_line(f"ERROR en gh.py put (intento {attempt}, rc={rc}): "
                 f"{(err or out).strip()[-300:]}; no se escribió nada.")
        print(json.dumps({"ok": False, "error": f"gh.py put rc={rc}: {(err or out).strip()[-300:]}"},
                         ensure_ascii=False))
        return 3
    log_line(f"ERROR: {MAX_PUT_ATTEMPTS} intentos con conflicto de SHA; "
             "no se escribió nada.")
    print(json.dumps({"ok": False, "error": "conflicto de SHA tras 3 intentos"},
                     ensure_ascii=False))
    return 3


if __name__ == "__main__":
    sys.exit(main())
