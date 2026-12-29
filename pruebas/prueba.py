"""Prueba de Fonoteca en Chrome sin pantalla, con todas las plataformas simuladas (no usa la red).

    python3 pruebas/prueba.py [carpeta para capturas]

Levanta un servidor local (el service worker no anda con páginas simuladas) y recorre: agregar por link, repetidos,
reproducción encadenada, listas, búsqueda de artistas, ayudante, cuenta y nube, compartir desde el celular, editar links, reproductor
plegado, orden a mano, selección manteniendo apretado y archivos guardados para escuchar sin conexión.
"""
import functools, http.server, io, json, pathlib, re, sys, threading, time, urllib.parse, wave
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parent.parent
CAP = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
if CAP: CAP.mkdir(parents=True, exist_ok=True)


class Mudo(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Mudo, directory=str(RAIZ)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{srv.server_port}/"

YT = {"aaaaaaaaaa1": ("Bestia Bebé - Luchador de Boedo (Video oficial)", "Bestia Bebé"), "aaaaaaaaaa2": ("Winona Riders - Dopamina [Official Audio]", "Winona Riders"),
      "aaaaaaaaaa3": ("Jugo de Uva", "Bestia Bebé - Topic"), "aaaaaaaaaa4": ("Las Ligas Menores - Renault Fuego (En vivo)", "KEXP"), "bbbbbbbbbb1": ("Privado", "x")}
SC = {"https://soundcloud.com/bestiabebe/omar": ("Omar by Bestia Bebé", "Bestia Bebé", 501), "https://api.soundcloud.com/tracks/501": ("Omar by Bestia Bebé", "Bestia Bebé", 501), "https://on.soundcloud.com/Xy12": ("Vamos a destruir by Bestia Bebé", "Bestia Bebé", 502)}
SP = {"1111111111111111111111": "Luchador de Boedo", "2222222222222222222222": "Fuego artificial", "63ujaMGZonUYkuUm18RqJ3": "Cron", "3333333333333333333333": "Popstar", "4gzpq5DPGxSnKTe4SA8HAU": "Siempre está"}
GRIS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90"><rect width="90" height="90" fill="#%s"/><circle cx="45" cy="45" r="26" fill="#fff" opacity=".35"/></svg>'

YT_API = """
window.YT = { Player: class { constructor(id, o) { this.o = o; const n = typeof id === 'string' ? document.getElementById(id) : id; const lee = n.tagName === 'IFRAME', f = lee ? n : document.createElement('iframe'); if (!lee) { f.src = 'https://www.youtube.com/embed/x'; f.id = n.id; f.width = o.width; f.height = o.height; n.replaceWith(f); window.__yt = this; } this.f = f; this.log = []; setTimeout(() => o.events.onReady({ target: this }), 20); }
  loadVideoById(id) { this.id = id; this.log.push(id); this.t = 0; setTimeout(() => id === 'bbbbbbbbbb1' ? this.o.events.onError({ data: 150 }) : this.est(1), 30); } loadPlaylist(x) { this.id = x.list; this.est(1); }
  est(n) { this.e = n; this.o.events.onStateChange({ data: n }); } playVideo() { this.est(1); } pauseVideo() { this.est(2); } stopVideo() { this.e = 5; } seekTo(s) { this.t = s; } getCurrentTime() { return this.t += .5; } getDuration() { return 200; } getPlaylist() { return ['aaaaaaaaaa1', 'aaaaaaaaaa2']; } getPlaylistIndex() { return 1; } destroy() { this.f.remove(); } } };
"""
SC_API = """
window.SC = { Widget: Object.assign((f) => { const w = { on: {}, bind(e, g) { w.on[e] = g; if (e === 'ready') setTimeout(() => { g(); if (/auto_play=true/.test(f.src)) w.on.play && w.on.play(); }, 30); }, load(u, o) { w.url = u; setTimeout(() => { w.on.ready(); if (o.auto_play) w.on.play(); }, 30); }, play() { w.on.play(); }, pause() { w.on.pause && w.on.pause(); }, seekTo() {}, getDuration(c) { c(180000); }, getCurrentSoundIndex(c) { c(1); },
  getSounds(c) { c([{ id: 501, title: 'Omar', permalink_url: 'https://soundcloud.com/bestiabebe/omar?x=1', user: { username: 'Bestia Bebé' }, duration: 180000, artwork_url: 'https://i1.sndcdn.com/a-large.jpg' }, { id: 503, title: 'El amor ya va a llegar', permalink_url: 'https://soundcloud.com/bestiabebe/el-amor', user: { username: 'Bestia Bebé' }, duration: 210000 }]); } }; w.url = f.src; if (/auto_play=true/.test(f.src)) window.__sc = w; return w; }, { Events: { READY: 'ready', PLAY: 'play', PAUSE: 'pause', FINISH: 'finish', PLAY_PROGRESS: 'prog', ERROR: 'error' } }) };
"""
# Firebase de mentira: los documentos viven en localStorage, para ver qué queda en «la nube» al recargar
FB = {
    "app": "export const initializeApp = (c, n) => ({ n });",
    "auth": """const a = { u: JSON.parse(localStorage.getItem('fb_u') || 'null'), l: [] }; const va = () => a.l.forEach(f => f(a.u)); const pone = u => { a.u = u; localStorage.setItem('fb_u', JSON.stringify(u)); va(); };
export const getAuth = () => a; export const onAuthStateChanged = (x, f) => { a.l.push(f); setTimeout(() => f(a.u), 10); }; export class GoogleAuthProvider {}
export const signInWithPopup = async () => pone({ uid: 'u1', email: 'prueba@gmail.com' }); export const signInWithEmailAndPassword = async (x, m, p) => { if (p !== 'correcta') throw { code: 'auth/invalid-credential' }; pone({ uid: 'u1', email: m }); }; export const createUserWithEmailAndPassword = signInWithEmailAndPassword; export const sendPasswordResetEmail = async () => {}; export const signOut = async () => pone(null);""",
    "firestore": """const lee = () => JSON.parse(localStorage.getItem('fb_d') || '{}'); let subs = []; const DEL = { del: 1 };
export const getFirestore = () => ({}); export const initializeFirestore = () => ({}); export const persistentLocalCache = () => 0; export const persistentMultipleTabManager = () => 0; export const deleteField = () => DEL;
export const doc = (d, ...p) => p.join('/'); export const collection = (d, ...p) => p.join('/'); export const getDoc = async () => { if (localStorage.getItem('fb_sin')) throw { code: 'permission-denied' }; return {}; };
const emitir = (s, ids) => { const d = lee(); s.f({ metadata: { fromCache: false }, docChanges: () => Object.keys(d).filter(k => k.startsWith(s.c + '/') && (!ids || ids.has(k))).map(k => ({ doc: { id: k.split('/').pop(), data: () => d[k] } })) }); };
export const onSnapshot = (c, o, f) => { const s = { c, f }; subs.push(s); setTimeout(() => emitir(s), 15); return () => { subs = subs.filter(x => x !== s); }; };
export const writeBatch = () => { const ops = []; return { set: (r, v) => ops.push([r, v, 0]), update: (r, v) => ops.push([r, v, 1]), commit: async () => { const d = lee(), t = new Set(); for (const [r, v, up] of ops) { t.add(r); if (!up) { d[r] = { ...(d[r] || {}), ...v }; continue; } if (!d[r]) throw { code: 'not-found' }; for (const k in v) { const i = k.indexOf('.'), a = k.slice(0, i), b = k.slice(i + 1); d[r][a] = d[r][a] || {}; if (v[k] === DEL || (v[k] && v[k].del)) delete d[r][a][b]; else { if (typeof v[k] !== 'string') throw new Error('se esperaba texto'); d[r][a][b] = v[k]; } } } localStorage.setItem('fb_d', JSON.stringify(d)); subs.forEach(s => emitir(s, t)); } }; };""",
}
MB_LINKS = ["https://open.spotify.com/artist/5555555555555555555555", "https://bestiabebe.bandcamp.com/", "https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv", "https://soundcloud.com/bestiabebe", "https://www.instagram.com/x"]


def deezer(ruta, q, desde=0):
    if ruta.startswith("search/artist"):
        if q.lower().startswith("cron"):   # como responde de verdad: cientos de parecidos y los nombres exactos bien abajo
            art = [{"id": 5000 + i, "name": f"Chronixx {i}", "nb_album": 44, "nb_fan": 158011, "picture_medium": "https://img.test/7a869c.svg"} for i in range(300)]
            art[99] = {"id": 646593, "name": "Cron", "nb_album": 1, "nb_fan": 22, "picture_medium": "https://cdn-images.dzcdn.net/images/artist//250x250-000000-80-0-0.jpg"}
            art[101] = {"id": 371125811, "name": "Cron", "nb_album": 26, "nb_fan": 0, "picture_medium": "https://img.test/c94f4f.svg"}
            return {"data": art[desde:desde + 100], "total": 300}
        if desde or "zzz" in q: return {"data": []}
        return {"data": [{"id": 78, "name": "Bestia", "nb_album": 1, "nb_fan": 3, "picture_medium": ""}, {"id": 77, "name": "Bestia Bebé", "nb_album": 9, "nb_fan": 1000, "picture_medium": "https://img.test/c94f4f.svg"}]}
    if ruta == "artist/371125811/albums": return {"data": [{"title": "Cuando El Viento Se Calme", "release_date": "2026-08-14"}]}
    if ruta.startswith("artist/") and ruta.endswith("/albums"): return {"data": []}
    if ruta.startswith("search"):
        if "artist:" in q or "track:" in q: return {"data": []}   # Deezer dejó de entender las búsquedas por campo
        if "Luchador" in q: return {"data": [{"id": i, "title": "Luchador de Boedo", "title_short": "Luchador de Boedo", "artist": {"name": "Bestia Bebe"}, "album": {"id": al, "title": "x"}, "duration": 205} for i, al in ((1, 9001), (2, 9002))]}
        if q == "Fuego artificial": return {"data": [{"title": "Fuego Artificial", "title_short": "Fuego Artificial", "artist": {"name": n}} for n in ("Las Ligas Menores", "Otro Grupo")]}
        return {"data": []}
    if ruta == "album/9001": return {"id": 9001, "title": "Éxitos de la radio", "record_type": "compile", "artist": {"name": "Varios"}, "release_date": "2009-01-01", "cover_medium": "", "tracks": {"data": [{"id": 1}]}}
    if ruta == "album/9002": return {"id": 9002, "title": "Jugo de Uva", "record_type": "album", "artist": {"name": "Bestia Bebé"}, "release_date": "2013-05-01", "cover_medium": "https://img.test/4f8bc9.svg", "tracks": {"data": [{"id": 5}, {"id": 2}]}}
    return {"error": {"message": "sin datos"}}


def ayudante(p):
    a = p.get("a", "")
    if a == "": return {"ok": True, "app": "fonoteca", "yt": True}
    if a == "yt": return {"ok": True, "sig": "", "items": [{"id": "aaaaaaaaaa2", "t": "Winona Riders - Dopamina [Official Audio]", "ch": "Winona Riders", "dur": 240}, {"id": "aaaaaaaaaa1", "t": "Bestia Beb&eacute; - Luchador de Boedo (Video oficial)", "ch": "Bestia Bebé", "dur": 205}]}
    if a == "ytl": return {"ok": True, "sig": "", "canal": "Bestia Bebé", "items": [{"id": "aaaaaaaaaa1", "t": "Bestia Bebé - Luchador de Boedo (Video oficial)", "ch": "Bestia Bebé", "dur": 205}, {"id": "cccccccccc1", "t": "Bestia Bebé - Patrullas del terror (en vivo)", "ch": "Bestia Bebé", "dur": 260}]}
    if a == "corto": return {"ok": True, "u": "https://open.spotify.com/track/2222222222222222222222"}
    if a == "bc":
        if "/album/" in p["u"]: return {"ok": True, "tipo": "d", "id": 900, "t": "Gracias por la magia", "a": "Bestia Bebé", "img": "https://img.test/c9a64f.svg", "anio": "2021", "u": p["u"], "al": 900, "disco": "Gracias por la magia", "temas": [{"id": 901, "n": 1, "t": "Un tema de Bandcamp", "a": "", "dur": 3, "u": "https://bestiabebe.bandcamp.com/track/un-tema", "suena": True}, {"id": 902, "n": 2, "t": "Otro tema", "a": "", "dur": 170, "u": "https://bestiabebe.bandcamp.com/track/otro", "suena": True}]}
        if "/track/" in p["u"]: return {"ok": True, "tipo": "c", "id": 901, "t": "Un tema de Bandcamp", "a": "Bestia Bebé", "img": "https://img.test/c9a64f.svg", "anio": "2021", "u": p["u"], "al": 900, "disco": "Gracias por la magia", "temas": [{"id": 901, "n": 1, "t": "Un tema de Bandcamp", "a": "", "dur": 3, "u": p["u"], "suena": True}]}
        return {"ok": True, "tipo": "a", "a": "Bestia Bebé", "u": p["u"], "items": [{"tipo": "d", "id": 900, "u": "https://bestiabebe.bandcamp.com/album/gracias", "img": "https://img.test/c9a64f.svg", "t": "Gracias por la magia", "a": ""}]}
    return {"ok": False, "error": "pedido desconocido"}


pedidos_raros = []


def atender(r):
    u = urllib.parse.urlparse(r.request.url); q = dict(urllib.parse.parse_qsl(u.query)); h = u.hostname
    js = lambda t: r.fulfill(content_type="text/javascript", headers={"access-control-allow-origin": "*"}, body=t)
    dato = lambda d, st=200: r.fulfill(status=st, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps(d))
    if h == "127.0.0.1": return r.continue_()
    if h == "www.youtube.com" and u.path == "/iframe_api": return js(YT_API)
    if h == "www.youtube.com" and u.path == "/oembed":
        i = urllib.parse.parse_qs(urllib.parse.urlparse(q["url"]).query).get("v", [""])[0]
        return dato({"title": YT[i][0], "author_name": YT[i][1], "author_url": "https://www.youtube.com/@" + YT[i][1].replace(" ", "").replace("é", "e").lower()}) if i in YT else dato({}, 404)
    if h == "w.soundcloud.com" and u.path.endswith("api.js"): return js(SC_API)
    if h == "soundcloud.com" and u.path == "/oembed":
        x = SC.get(q["url"]); return dato({"title": x[0], "author_name": x[1], "thumbnail_url": "https://img.test/c97b4f.svg", "html": f'<iframe src="https://w.soundcloud.com/player/?visual=true&url=https%3A%2F%2Fapi.soundcloud.com%2Ftracks%2F{x[2]}&show_artwork=true"></iframe>'}) if x else dato({}, 404)
    if h == "open.spotify.com" and u.path == "/oembed":
        i = q["url"].split("/")[-1]; return dato({"title": SP[i], "thumbnail_url": "https://img.test/4fc97b.svg"}) if i in SP else dato({}, 404)
    if h == "api.deezer.com": return js(f'{q["callback"]}({json.dumps(deezer(u.path[1:], q.get("q", ""), int(q.get("index", 0))))})')
    if h == "itunes.apple.com": return dato({"results": [{"artistId": 99, "artistName": "Zzz Independiente", "primaryGenreName": "Rock"}] if "zzz" in q.get("term", "") else []})
    if h == "query.wikidata.org": return dato({"results": {"bindings": []}})
    if h == "musicbrainz.org" and u.path.endswith("/url"):
        rs = urllib.parse.parse_qs(u.query)["resource"]
        return dato({"urls": [{"resource": x, "relations": [{"artist": {"id": "mb1", "name": "Bestia Bebé"}}]} for x in rs if x.endswith("artist/77")]}) if len(rs) > 1 else dato({"relations": [{"artist": {"id": "mb1"}}]} if rs[0].endswith("artist/77") else {}, 200 if rs[0].endswith("artist/77") else 404)
    if h == "musicbrainz.org":
        if u.path.endswith("/artist"): return dato({"artists": [{"id": "mb1", "name": "Bestia Bebé", "country": "AR", "area": {"name": "Argentina"}}, {"id": "mb2", "name": "Bestia Bebe", "country": "ES", "disambiguation": "dúo punk"}]})
        return dato({"id": "mb1", "name": "Bestia Bebé", "area": {"name": "Argentina"}, "life-span": {"begin": "2011"}, "relations": [{"type": "x", "url": {"resource": x}} for x in MB_LINKS]})
    if h == "script.google.com": return dato(ayudante(q))
    if h == "api.github.com": return dato([])
    if h == "www.gstatic.com":
        m = re.search(r"firebase-(\w+)\.js", u.path); return js(FB[m[1]])
    if h == "img.test" or "ytimg" in h or "sndcdn" in h:
        c = re.search(r"/([0-9a-f]{6})\.svg", u.path); return r.fulfill(content_type="image/svg+xml", body=GRIS % (c[1] if c else "7a869c"))
    if r.request.resource_type == "document": return r.fulfill(content_type="text/html", body=f'<body style="margin:0;font:14px sans-serif;background:#223;color:#fff;display:grid;place-items:center;height:100vh"><button style="font-size:16px">play {h}</button>')
    pedidos_raros.append(r.request.url); return r.abort()


ok = 0
def ver(cond, que):   # cond puede ser una función: se le da un segundo y medio para cumplirse
    global ok
    fin = time.time() + 1.5
    while callable(cond) and not cond():
        if time.time() > fin: raise AssertionError("FALLA: " + que)
        p.wait_for_timeout(40)
    if not cond: raise AssertionError("FALLA: " + que)
    ok += 1


with sync_playwright() as pw:
    nav = pw.chromium.launch(args=["--no-sandbox", "--no-proxy-server"])
    errores = []

    def abrir(ancho=390, alto=800, tema="light", **k):
        ctx = nav.new_context(viewport={"width": ancho, "height": alto}, color_scheme=tema, locale="es-AR", service_workers="block" if not k.pop("sw", 0) else "allow", device_scale_factor=2 if ancho < 600 else 1, has_touch=ancho < 600, **k)
        ctx.route("**/*", atender)
        p = ctx.new_page(); p.set_default_timeout(6000)
        p.on("pageerror", lambda e: errores.append(str(e))); p.on("console", lambda m: errores.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        return ctx, p

    def cuantos(p, sel, n, que):
        try: p.wait_for_function("([s, n]) => document.querySelectorAll(s).length === n", arg=[sel, n], timeout=4000)
        except Exception: raise AssertionError(f"FALLA: {que} (hay {p.locator(sel).count()}, se esperaban {n})")
        ver(True, que)

    foto = lambda p, n: CAP and p.screenshot(path=str(CAP / f"{n}.png"))
    ctx, p = abrir()
    p.goto(BASE); p.wait_for_selector(".inicio"); foto(p, "01-inicio")

    # 1. Agregar por link: varias plataformas juntas, títulos limpios y una lista nueva
    p.click("text=Agregar música"); p.fill("#ag", "https://youtu.be/aaaaaaaaaa1?si=abc\nhttps://soundcloud.com/bestiabebe/omar?utm=1 y https://open.spotify.com/intl-es/track/2222222222222222222222?si=9")
    p.wait_for_selector('[data-a="agGuardar"]:not([disabled])'); p.wait_for_timeout(250)
    filas = p.eval_on_selector_all(".rv", "l => l.map(x => [...x.querySelectorAll('input')].map(i => i.value))")
    ver(filas[0] == ["Luchador de Boedo", "Bestia Bebé", "Jugo de Uva"], f"YouTube: título, artista y disco ({filas[0]})")
    ver(filas[1][:2] == ["Omar", "Bestia Bebé"], f"SoundCloud: título y artista ({filas[1]})")
    ver(filas[2][0] == "Fuego artificial" and filas[2][1] == "", "Spotify: título, y artista a completar")
    foto(p, "02-agregar"); p.click('.rv:nth-child(3) [data-a="agQuien"]:has-text("Las Ligas Menores")'); ver(p.input_value(".rv:nth-child(3) [data-f=a]") == "Las Ligas Menores", "propone de quién es")
    p.select_option('[data-c="agLista"]', "+"); p.fill('#hoja input', "Mezcla"); p.click("#hoja button.pri"); p.fill("#agEti", "Indie, Viaje")
    p.click('[data-a="agGuardar"]'); p.wait_for_selector("#aviso.ver"); ver("3 temas agregados" in p.inner_text("#aviso"), "aviso de agregados")

    # 2. Repetidos: el mismo tema en Spotify se suma como otro link; el mismo link no se duplica
    p.fill("#ag", "https://open.spotify.com/track/1111111111111111111111 https://www.youtube.com/watch?v=aaaaaaaaaa1"); p.wait_for_selector('[data-a="agGuardar"]:not([disabled])')
    p.fill(".rv:nth-child(1) [data-f=a]", "bestia bebe"); p.click('[data-a="agGuardar"]'); p.wait_for_timeout(200)
    n = p.evaluate("() => [FNT.D.c.size, [...FNT.D.c.values()].find(c => c.t === 'Luchador de Boedo').l.map(l => l.p).join()]")
    ver(n == [3, "yt,sp"], f"no duplica y suma el link ({n})")

    # 3. Biblioteca por artista, con sus plataformas mezcladas
    p.click("#nav >> text=Biblioteca"); p.wait_for_selector(".grupos"); cuantos(p, ".grupos li a", 2, "dos artistas"); foto(p, "03-artistas")
    p.click("text=Bestia Bebé"); p.wait_for_selector("#filas"); ver(p.locator("#filas .fila").count() == 2 and "Sin disco" in p.inner_text("#filas"), "temas del artista, agrupados por disco"); foto(p, "04-artista")

    # 4. Reproducción encadenada: YouTube → SoundCloud → Spotify (se abre allá)
    p.click("#nav >> text=Listas"); p.click(".filas >> text=Mezcla"); p.wait_for_selector("#filas .fila"); p.click("text=Reproducir")
    est = lambda e: p.wait_for_function("e => FNT.R.estado === e", arg=e)
    est("sonando"); ver(p.evaluate("__yt.id") == "aaaaaaaaaa1" and p.is_visible("#v-yt"), "suena YouTube, con el video a la vista")
    ver(p.locator("#v-yt").bounding_box()["height"] >= 200, "el video mide al menos 200 px"); cuantos(p, "#filas .suena", 1, "señala el tema que suena"); p.wait_for_timeout(700); foto(p, "05-sonando")
    p.evaluate("__yt.est(0)"); p.wait_for_function("() => FNT.R.link.p === 'sc' && FNT.R.estado === 'sonando'"); ver("tracks%2F501" in p.evaluate("__sc.url"), "sigue SoundCloud")
    p.click('#ctl [data-a="alternar"]'); est("pausa"); p.click('#ctl [data-a="alternar"]'); est("sonando")
    p.evaluate("__sc.on.finish()"); est("afuera"); ver(p.is_visible("#v-af a.btn") and "open.spotify.com" in p.get_attribute("#v-af a.btn", "href"), "Spotify se abre en su sitio"); foto(p, "06-spotify")
    p.click(".ct"); p.wait_for_selector(".grande #cola .fila"); foto(p, "07-grande"); p.go_back(); p.wait_for_function("() => !document.body.classList.contains('grande')"); ver("#/lista/" in p.url, "Atrás cierra el reproductor grande")
    p.click("#nav >> text=Recientes"); cuantos(p, "#filas .fila", 2, "Recientes: lo que sonó")

    # 5. Video que no se deja reproducir: usa otro link del mismo tema
    p.evaluate("""() => { const c = [...FNT.D.c.values()].find(c => c.t === 'Omar'); c.l.unshift({ p: 'yt', k: 'c', id: 'bbbbbbbbbb1', u: 'https://www.youtube.com/watch?v=bbbbbbbbbb1' }); FNT.P.tocar([c.id]); }""")
    p.wait_for_function("() => FNT.R.link.p === 'sc' && FNT.R.estado === 'sonando'"); ver(p.evaluate("() => !![...FNT.D.c.values()].find(c => c.t === 'Omar').l[0].x"), "marca el link caído y prueba otro")

    # 6. Bandcamp: el código para insertar alcanza para que suene acá; el toque arranca la cuenta y después sigue sola
    p.click("#nav >> text=Agregar"); p.fill("#ag", '<iframe style="border:0" src="https://bandcamp.com/EmbeddedPlayer/track=901/size=large/" seamless><a href="https://bestiabebe.bandcamp.com/track/un-tema">Un tema de Bandcamp by Bestia Bebé</a></iframe>')
    p.wait_for_selector('[data-a="agGuardar"]:not([disabled])'); ver(p.input_value(".rv [data-f=t]") == "Un tema de Bandcamp" and p.input_value(".rv [data-f=a]") == "Bestia Bebé", "lee el código de Bandcamp"); p.click('[data-a="agGuardar"]'); p.wait_for_timeout(150)
    p.evaluate("""() => { const x = [...FNT.D.c.values()], b = x.find(c => c.l[0].p === 'bc'), y = x.find(c => c.t === 'Luchador de Boedo'); b.dur = 2; FNT.P.tocar([b.id, y.id]); }"""); est("espera"); ver("Tocá play" in p.inner_text("#son-msg"), "Bandcamp pide el toque"); foto(p, "08-bandcamp")
    p.click("#v-bc iframe"); est("sonando"); p.wait_for_function("() => FNT.R.link.p === 'yt' && FNT.R.estado === 'sonando'", timeout=9000); ver(True, "al cumplirse la duración, sigue la próxima")

    # 7. Buscar un artista sin ayudante: páginas oficiales y temas de su perfil de SoundCloud
    p.click("#nav >> text=Agregar"); p.fill("#ag", "bestia"); p.wait_for_selector("#sug li a:has-text('9 discos')"); foto(p, "09-sugerencias"); p.click("#sug li a:has-text('9 discos')")
    p.wait_for_function("() => document.querySelectorAll('.paginas .chip').length === 5"); ver("Argentina, desde 2011" in p.inner_text("#bu-sub"), "datos del artista")
    ver(p.eval_on_selector_all('.subs [data-a="panel"]', "l => l.map(x => x.textContent).join()") == "Spotify,YouTube,Bandcamp,SoundCloud" and p.get_attribute('[data-a="panel"][data-v="sp"]', "aria-selected") == "true", "orden de las plataformas, y abre en Spotify")
    p.click('[data-a="panel"][data-v="yt"]'); p.wait_for_selector(".cand"); cuantos(p, "#lec iframe", 1, "la lista del canal sale del reproductor oficial")
    for q in ("sc", "yt", "sc"): p.click(f'[data-a="panel"][data-v="{q}"]')
    p.wait_for_selector(".cand:has-text('El amor ya va a llegar')"); ver(p.locator("#pan-b .msj.lee").count() == 0, "cambiar rápido de pestaña no deja una lectura colgada"); p.click('[data-a="panel"][data-v="yt"]'); p.wait_for_selector(".cand:has-text('Luchador')")
    p.click('[data-a="panel"][data-v="sc"]'); p.wait_for_selector(".cand:has-text('El amor ya va a llegar')"); ver("Ya lo tenés" in p.text_content(".cand:has-text('Omar')"), "marca lo que ya está")
    ver(not p.locator(".flota").count(), "el video está desplegado"); p.click(".cand:has-text('El amor') .cuerpo"); p.wait_for_selector(".flota #v-yt"); foto(p, "10-buscar"); p.click('[data-a="candBib"]'); p.wait_for_timeout(200); ver(p.evaluate("() => [...FNT.D.c.values()].some(c => c.t === 'El amor ya va a llegar' && c.a === 'Bestia Bebé')") and not p.locator(".flota").count(), "agrega lo elegido, y el video vuelve a su lugar")
    p.click('.cand:has-text("El amor") [data-a="probar"]') if p.locator('.cand:has-text("El amor") [data-a="probar"]').count() else None

    # 8. Con ayudante: YouTube y Bandcamp desde la app
    p.goto(BASE + "#/ajustes"); p.fill('[name="u"]', "https://script.google.com/macros/s/AKfy_cb-1/exec"); p.click("text=Guardar y probar"); p.wait_for_function("() => FNT.AJ.ayudante && FNT.F.hayAyudante()"); foto(p, "11-ajustes")
    p.goto(BASE + "#/buscar/77/Bestia%20Beb%C3%A9"); p.click('[data-a="panel"][data-v="yt"]'); p.wait_for_selector(".cand:has-text('Patrullas del terror (en vivo)')"); ver(True, "videos del canal oficial, con las versiones distinguidas")
    p.fill('#pan-a [name="q"]', "winona riders dopamina"); p.click("#pan-a >> text=Buscar"); p.wait_for_selector(".cand:has-text('Dopamina')")
    p.click('[data-a="panel"][data-v="bc"]'); p.wait_for_selector(".cand:has-text('Gracias por la magia')"); p.click("text=Ver temas"); p.wait_for_selector(".cand.hija:has-text('Otro tema')"); p.click(".cand.hija:has-text('Otro tema') .cuerpo"); foto(p, "12-bandcamp-temas")
    p.click('[data-a="candLista"]'); p.click("#hoja >> text=Mezcla"); p.wait_for_timeout(200); ver(p.evaluate("() => { const l = [...FNT.D.l.values()][0]; return l.s.length === 5 && FNT.D.c.get(l.s[4]).d === 'Gracias por la magia'; }"), "a una lista, con su disco")
    p.goto(BASE + "#/agregar"); p.fill("#ag", "https://spotify.link/abc123 https://bestiabebe.bandcamp.com/album/gracias"); p.wait_for_selector("text=Traer sus temas uno por uno"); ver(p.input_value(".rv:nth-child(1) [data-f=t]") == "Fuego artificial", "abre links cortos"); p.click("text=Traer sus temas uno por uno"); p.wait_for_function("() => document.querySelectorAll('.rv').length === 3"); ver(True, "un disco se separa en temas"); p.fill("#ag", "")

    # 9. Opciones de un tema, selección múltiple y orden de una lista
    p.goto(BASE + "#/"); p.click("role=tab[name='Canciones']"); p.wait_for_selector("#filas .fila"); p.click('.fila:has-text("Luchador") [data-a="detalle"]'); p.wait_for_selector("#hoja .links li"); cuantos(p, "#hoja .links li", 2, "links del tema"); foto(p, "13-opciones")
    p.click("#hoja .links li:nth-child(2) .ln"); p.wait_for_timeout(100); ver(p.evaluate("() => { const c = [...FNT.D.c.values()].find(c => c.t === 'Luchador de Boedo'); return FNT.P.elegir(c).p; }") == "sp", "se puede elegir otro link"); p.click("#hoja .links li:nth-child(1) .ln"); p.click("text=Agregar a Favoritos")
    p.click('.fila:has-text("Omar") [data-a="detalle"]'); p.click("text=Seleccionar varios"); p.click('.fila:has-text("Fuego artificial") .cuerpo'); ver("2 elegidos" in p.inner_text("#acc"), "selección múltiple"); foto(p, "14-seleccion"); p.click("#acc >> text=Favoritos"); p.wait_for_timeout(150)
    p.click("#nav >> text=Favoritos"); cuantos(p, "#filas .fila", 3, "tres favoritos")
    a, b = p.locator("#filas .asa").nth(2).bounding_box(), p.locator("#filas .fila").nth(0).bounding_box(); antes = p.locator("#filas .t").all_inner_texts()
    p.mouse.move(a["x"] + 15, a["y"] + 20); p.mouse.down(); p.mouse.move(a["x"] + 15, a["y"] - 30, steps=4); p.mouse.move(a["x"] + 15, b["y"] + 5, steps=6); p.mouse.up(); p.wait_for_timeout(200)
    ver(p.locator("#filas .t").all_inner_texts() == [antes[2], antes[0], antes[1]], "ordena arrastrando")

    # 10. Cuenta: lo armado sin cuenta pasa a la nube y vuelve al recargar; un dispositivo nuevo ve lo mismo
    total = p.evaluate("FNT.D.c.size"); p.goto(BASE + "#/ajustes"); p.click("text=Entrar con mail"); p.fill('#hoja [name="m"]', "prueba@gmail.com"); p.fill('#hoja [name="p"]', "equivocada"); p.click("#hoja button.pri"); p.wait_for_selector("text=Mail o contraseña incorrectos."); p.fill('#hoja [name="p"]', "correcta"); p.click("#hoja button.pri")
    p.wait_for_function("() => FNT.D.nube === 'bien'"); p.wait_for_function("n => FNT.D.c.size === n", arg=total); p.reload(); p.wait_for_function("n => window.FNT && FNT.D.nube === 'bien' && FNT.D.c.size === n && FNT.D.l.size === 1", arg=total); ver(True, "biblioteca en la nube")
    p.evaluate("() => { const c = [...FNT.D.c.values()].find(c => c.t === 'Omar'); document.querySelector('#vista').focus(); }"); p.goto(BASE + "#/"); p.click('.fila:has-text("Omar") [data-a="detalle"]') if p.locator('.fila:has-text("Omar")').count() else p.click("role=tab[name='Canciones']")
    if not p.locator("#hoja[open]").count(): p.click('.fila:has-text("Omar") [data-a="detalle"]')
    p.click("text=Eliminar de la biblioteca"); p.click('#hoja [data-a="confirmarSi"]'); p.wait_for_function("n => FNT.D.c.size === n - 1", arg=total); p.reload(); p.wait_for_function("n => window.FNT && FNT.D.nube === 'bien' && FNT.D.c.size === n - 1", arg=total); ver(p.evaluate("() => ![...FNT.D.l.values()][0].s.some(i => !FNT.D.c.has(i))"), "eliminar también en la nube y en las listas")
    p.goto(BASE + "#/ajustes"); p.click("text=Salir de la cuenta"); p.click('#hoja [data-a="confirmarSi"]'); p.wait_for_function("() => !FNT.D.usuario && FNT.D.c.size === 0"); ver(True, "al salir no queda nada a la vista")
    ctx.close()

    # 11. Compartir desde el celular, e instalada sin conexión
    ctx, p = abrir(sw=1); p.goto(BASE + "?compartido_texto=" + urllib.parse.quote("Escuchá esto https://on.soundcloud.com/Xy12")); p.wait_for_selector('[data-a="agGuardar"]:not([disabled])')
    ver(p.input_value(".rv [data-f=t]") == "Vamos a destruir" and "compartido" not in p.url, "recibe lo compartido"); p.click('[data-a="agGuardar"]'); p.wait_for_timeout(600)
    p.evaluate("() => navigator.serviceWorker.ready"); p.wait_for_timeout(500); srv_url = BASE; ctx.set_offline(True); p.goto(srv_url); p.wait_for_selector(".grupos"); ver("Bestia Bebé" in p.inner_text("#vista"), "abre sin conexión, con la biblioteca"); ctx.close()

    # 12. Pantalla ancha y tema oscuro, con una biblioteca grande
    ctx, p = abrir(1280, 800, "dark"); p.goto(BASE); p.wait_for_function("() => window.FNT")
    p.evaluate("""() => { const A = ['Bestia Bebé', 'Winona Riders', 'Las Ligas Menores', 'Pez', 'Mi Amigo Invencible', 'Buenos Vampiros', 'Las Edades', 'Riel', 'Atrás Hay Truenos', 'Mujer Cebra', 'Fin del Mundo', 'Gativideo', 'Dum Chica', 'Bándalos Chinos'], P = ['yt', 'bc', 'sc', 'sp'], c = [];
      for (let i = 0; i < 420; i++) { const a = A[(i * 5) % 14], p = P[(i * 3 + (i >> 2)) % 4], q = P[(i + 1) % 4], id = 'x' + i.toString(36).padStart(10, '0'), u = x => ({ yt: { p: 'yt', k: 'c', id, u: 'https://www.youtube.com/watch?v=' + id }, bc: { p: 'bc', k: 'c', id: 5000 + i, u: 'https://x.bandcamp.com/track/' + i }, sc: { p: 'sc', k: 'c', id: 9000 + i, u: 'https://soundcloud.com/x/' + i }, sp: { p: 'sp', k: 'c', id, u: 'https://open.spotify.com/track/' + id } }[x]);
        c.push({ id: 'c' + i, t: ['Luz de noche', 'Rutas del sur', 'Terraza', 'Verano roto', 'Aviones', 'Domingo largo'][i % 6] + ' ' + (i + 1), a, d: i % 5 ? 'Disco ' + (1 + i % 3) : '', y: i % 5 ? String(2014 + i % 3) : '', n: 1 + i % 12, img: 'https://img.test/' + ['c94f4f', '4f8bc9', 'c9a64f', '4fc97b'][i % 4] + '.svg', dur: 150 + (i * 37) % 200, l: i % 6 ? [u(p)] : p === q ? [u(p)] : [u(p), u(q)], g: [], f: i % 40 ? 0 : 1 + i, c: i }); }
      const s = c.map(x => x.id); return import('./guardado.js').then(G => G.mezclar({ c, l: [{ id: 'l1', n: 'Para la ruta', s: s.slice(0, 40), c: 1, o: 1 }, { id: 'l2', n: 'Ensayo del jueves', s: s.slice(40, 52), c: 2, o: 2, f: 5 }, { id: 'l3', n: 'Bandas nuevas de La Plata y alrededores', s: s.slice(60, 90), c: 3, o: 3 }] })); }""")
    p.wait_for_selector(".grupos .letra"); foto(p, "15-ancha-oscura"); p.click("role=tab[name='Canciones']"); p.wait_for_selector("#mas", state="attached"); cuantos(p, "#filas .fila", 150, "la lista larga se dibuja por partes"); p.evaluate("document.querySelector('#vista').scrollTop = 1e6"); p.wait_for_function("() => document.querySelectorAll('#filas .fila').length > 150"); p.evaluate("document.querySelector('#vista').scrollTop = 0")
    p.click("text=Reproducir"); p.wait_for_selector("#cola .fila"); p.wait_for_timeout(900); foto(p, "16-ancha-cola"); p.click("#nav >> text=Listas"); p.wait_for_selector("text=Ensayo del jueves"); foto(p, "17-listas"); p.click('[data-a="azar"]'); ver(p.evaluate("FNT.R.azar && FNT.R.i === 0"), "aleatorio"); p.click('[data-a="azar"]'); ver(p.evaluate("!FNT.R.azar && FNT.R.cola.length === 420"), "vuelve al orden")
    p.goto(BASE + "#/artista/Pez"); p.wait_for_selector(".corte"); foto(p, "18-artista-ancha"); ctx.close()

    # 13. Un artista que el catálogo deja en el puesto 101: aparece primero, y se distingue de su tocayo
    ctx, p = abrir(); p.goto(BASE + "#/agregar"); p.fill("#ag", "Cron"); p.wait_for_selector("#sug >> text=Último: Cuando El Viento Se Calme (2026)")
    ver(lambda: p.locator("#sug .grupos").nth(0).locator("li").count() == 2 and "26 discos y simples" in p.inner_text("#sug .grupos li:nth-child(1)"), "los que se llaman igual van primero, con más discos arriba"); foto(p, "19-cron")
    cuantos(p, "#sug .grupos a", 25, "muestra 25"); p.click("text=Ver más"); cuantos(p, "#sug .grupos a", 50, "Ver más suma 25")
    p.click("#sug .grupos li:nth-child(1) a"); p.wait_for_selector("#bu-sub >> text=Último: Cuando El Viento Se Calme (2026)"); p.wait_for_function("() => !document.querySelector('#bu-sub').textContent.includes('Buscando')"); foto(p, "20-cron-spotify")
    # Mensajes claros debajo de «Leer»
    leer = lambda t: (p.fill("#pan-a textarea[name=t]", t), p.click("#pan-a >> text=Leer")); dice = lambda: p.inner_text("#pan-m")
    leer("hola"); ver(lambda: "Eso no es un link" in dice() and "https://" in dice(), "avisa que no es un link")
    leer("https://open.spotify.com/show/2MAi0BvDc6GTFvKFPXnkCL"); p.wait_for_selector("#pan-m .mal >> text=no es de un tema"); ver(True, "avisa que el link no es de un tema")
    leer("https://open.spotify.com/track/9999999999999999999999"); p.wait_for_selector("#pan-m .mal >> text=Spotify no encontró ese tema"); foto(p, "21-link-mal"); ver(lambda: p.input_value("#pan-a textarea") != "", "el link que falló queda para corregirlo")
    a, b = p.locator("#pan-a .entrada").bounding_box(), p.locator("#pan-m .msj").bounding_box(); ver(lambda: 0 <= b["y"] - (a["y"] + a["height"]) < 30, "el mensaje va justo debajo del cuadro")
    p.click("#pan-a .borra"); ver(lambda: p.input_value("#pan-a textarea") == "" and p.locator("#pan-m .msj").count() == 0 and p.locator("#pan-a .borra").is_hidden(), "la x vacía el cuadro y su mensaje")
    leer("https://open.spotify.com/track/3333333333333333333333 https://www.youtube.com/watch?v=zzzzzzzzzzz"); p.wait_for_selector("#pan-m .duda >> text=Leí 1 de 2 links"); ver(lambda: "YouTube no encontró ese video" in dice() and "1 elegido" in p.inner_text("#acc"), "dice cuál falló y por qué, y deja tildado el que sirve"); foto(p, "22-uno-de-dos")
    p.click('[data-a="candBib"]'); p.wait_for_function("() => [...FNT.D.c.values()].some(c => c.t === 'Popstar' && c.a === 'Cron')"); leer("https://open.spotify.com/track/3333333333333333333333"); p.wait_for_selector("#pan-m >> text=Ya tenés «Popstar»")
    # La página del artista pegada en Agregar, y lo elegido queda recordado
    p.goto(BASE + "#/agregar"); p.fill("#ag", "https://open.spotify.com/artist/63ujaMGZonUYkuUm18RqJ3?si=1"); p.wait_for_function("() => (document.querySelector('.rv input') || {}).value === 'Cron'"); foto(p, "23-pagina-artista"); p.click("text=Elegir sus temas")
    p.wait_for_selector('.paginas .chip.p-sp'); ver(lambda: "Abrir su página en Spotify" in p.inner_text("#pan-c"), "reconoce la página del artista"); p.wait_for_timeout(400); p.reload(); p.goto(BASE + "#/buscar/0/Cron"); p.wait_for_selector(".paginas .chip.p-sp"); ver(lambda: p.evaluate("() => document.querySelector('#bu-sub').textContent.includes('elegir cuál')") is False, "recuerda cuál de los dos es")
    p.goto(BASE + "#/ajustes"); p.reload(); p.wait_for_selector(".aj"); p.wait_for_timeout(400)   # que no quede una búsqueda en curso escribiendo lo que se borra
    p.evaluate("() => import('./bd.js').then(b => Promise.all([b.kv.borrar('fichas'), b.kv.leer('local').then(x => { x.p = []; return b.kv.poner('local', x); })]))"); p.goto(BASE + "#/agregar"); p.reload(); p.fill("#ag", "https://open.spotify.com/artist/63ujaMGZonUYkuUm18RqJ3"); p.wait_for_function("() => (document.querySelector('.rv input') || {}).value === 'Cron'"); p.click("text=Elegir sus temas"); p.click("#bu-sub >> text=elegir cuál es"); p.wait_for_selector("#hoja >> text=Último: Cuando El Viento Se Calme (2026)"); foto(p, "23b-cual-es"); p.click("#hoja .grupos li:nth-child(1) a"); p.wait_for_selector("#bu-sub >> text=26 discos y simples"); ver(lambda: p.locator(".paginas .chip.p-sp").count() == 1 and "Abrir su página en Spotify" in p.inner_text("#pan-c"), "al elegir cuál es, no se pierde la página que ya se había pegado")
    p.goto(BASE + "#/agregar"); p.fill("#ag", "zzz independiente"); p.wait_for_selector("#sug >> text=En el catálogo de Apple Music"); ver(True, "si Deezer no lo tiene, busca en Apple Music"); p.click("#ag + .borra"); ver(lambda: p.input_value("#ag") == "" and p.is_visible(".ayuda"), "la x vacía la búsqueda")
    p.fill("#ag", "https://www.youtube.com/watch?v=zzzzzzzzzzz"); p.wait_for_selector(".rv .msj.mal >> text=YouTube no encontró ese video"); foto(p, "24-agregar-mal"); ctx.close()

    # 13b. El perfil lleva el mismo encabezado que Buscar, «Volver» va a donde se estaba y los links se editan
    ctx, p = abrir(); p.goto(BASE); p.wait_for_function("() => window.FNT"); p.evaluate("""async () => { const g = await import('./guardado.js'); g.guardar([['Omar', 'https://soundcloud.com/bestiabebe/omar', 'sc'], ['Jugo de Uva', 'https://www.youtube.com/watch?v=aaaaaaaaaa3', 'yt']].map(([t, u, q], i) => ({ id: 'be' + i, t, a: 'Bestia Bebé', d: 'x', y: '', n: 0, img: '', dur: 100, k: 'c', l: [{ p: q, k: 'c', u, id: u.slice(-11) }], pref: '', g: [], f: 0 }))); g.guardar([{ id: 'cr1', t: 'Popstar', a: 'Cron', d: 'x', y: '', n: 0, img: '', dur: 100, k: 'c', l: [{ p: 'sp', k: 'c', id: '3333333333333333333333', u: 'https://open.spotify.com/track/3333333333333333333333' }], pref: '', g: [], f: 0 }]); }""")
    chips = lambda: p.eval_on_selector_all(".paginas .chip", "l => l.map(x => x.textContent + ' ' + x.href)"); quieto = lambda: p.wait_for_function("() => document.querySelector('#bu-sub') && !document.querySelector('#bu-sub').textContent.includes('Buscando') && document.querySelectorAll('.paginas .chip').length")
    p.goto(BASE + "#/artista/" + urllib.parse.quote("Bestia Bebé")); p.wait_for_selector("#filas .fila"); quieto(); p.wait_for_selector("#bu-img img"); foto(p, "50-perfil")
    ver(lambda: p.is_visible("#bu-img") and p.is_hidden("#bu-est") and len(chips()) == 5 and "Argentina, desde 2011" in p.inner_text("#bu-sub") and "2 temas" in p.inner_text(".cuanto") and p.locator("#filas .fila").count() == 2, "el perfil muestra foto, datos, links y debajo los temas")
    ver(lambda: p.locator(".volver").inner_text() == "Biblioteca", "el perfil vuelve a la Biblioteca"); antes = chips(); p.click("text=Buscar más"); p.wait_for_selector(".subs"); ver(lambda: chips() == antes and p.locator(".volver").inner_text() == "Volver" and "Buscando" not in p.inner_text("#bu-sub"), "Buscar más muestra lo mismo, sin volver a buscarlo"); foto(p, "51-buscar-mas")
    p.click(".volver"); p.wait_for_selector("#filas .fila"); ver(lambda: "/artista/" in p.url, "Volver regresa al perfil")
    p.click('[data-a="editarPaginas"]'); p.wait_for_selector(".pags .pg"); ver(lambda: p.input_value("#pg-sp").endswith("5555555555555555555555") and "Lo encontró la app" in p.inner_text(".pg.p-sp"), "Editar links trae los que hay"); foto(p, "52-editar-links")
    p.fill("#pg-sp", "https://soundcloud.com/otro"); p.fill("#pg-yt", "hola"); p.fill("#pg-bc", "https://bestiabebe.bandcamp.com/track/x"); p.click(".pags .btn.pri"); ver(lambda: "Ese link es de SoundCloud" in p.inner_text(".pg.p-sp .msj") and "Eso no es un link" in p.inner_text(".pg.p-yt .msj") and "de un tema o un disco" in p.inner_text(".pg.p-bc .msj"), "cada cuadro dice qué está mal"); foto(p, "53-links-mal")
    p.fill("#pg-sp", "https://open.spotify.com/artist/63ujaMGZonUYkuUm18RqJ3?si=1"); p.fill("#pg-yt", "https://www.youtube.com/@bestiabebeoficial"); p.fill("#pg-bc", ""); p.click(".pags .btn.pri"); p.wait_for_selector("#aviso.ver >> text=Links guardados")
    puestos = lambda: "63ujaMGZonUYkuUm18RqJ3" in " ".join(chips()) and "@bestiabebeoficial" in " ".join(chips()) and "bandcamp" not in " ".join(chips()) and len(chips()) == 4
    ver(puestos, "lo elegido a mano le gana a lo que encuentra la app, y lo que se quita no vuelve"); p.wait_for_timeout(400); p.evaluate("() => import('./bd.js').then(b => b.kv.borrar('fichas'))"); p.reload(); p.wait_for_selector("#filas .fila"); quieto(); p.wait_for_timeout(300); ver(puestos, "sigue así aunque se busque de nuevo")
    p.goto(BASE + "#/ajustes"); p.click("text=Entrar con Google"); p.wait_for_function("() => FNT.D.nube === 'bien' && FNT.D.c.size === 3 && FNT.D.p.size >= 1"); p.wait_for_timeout(200); p.evaluate("() => new Promise(ok => { const r = indexedDB.deleteDatabase('fonoteca'); r.onsuccess = r.onerror = r.onblocked = ok; })"); p.reload(); p.wait_for_function("() => window.FNT && FNT.D.nube === 'bien' && FNT.D.p.size >= 1")
    p.goto(BASE + "#/artista/" + urllib.parse.quote("Bestia Bebé")); quieto(); p.wait_for_timeout(300); ver(lambda: puestos() and p.evaluate("async () => (await import('./guardado.js')).respaldo().p.length") >= 1, "los links elegidos viajan con la cuenta y el respaldo")
    p.click('[data-a="editarPaginas"]'); p.click(".pg.p-sp .enlace"); p.click(".pg.p-bc .enlace"); p.click(".pags .btn.pri"); p.wait_for_function("() => document.querySelectorAll('.paginas .chip').length === 5"); ver(lambda: "5555555555555555555555" in " ".join(chips()) and "@bestiabebeoficial" in " ".join(chips()), "se puede volver a lo que encuentra la app, cuadro por cuadro")
    # YouTube con @nombre y sin ayudante: se muestran sus videos solo si se comprueba que son de ese canal
    p.click("text=Buscar más"); p.click('[data-a="panel"][data-v="yt"]'); p.wait_for_selector("#pan-b .msj.mal >> text=No pude ver los videos de @bestiabebeoficial"); ver(lambda: "Copiar ID del canal" in p.inner_text("#pan-b") and p.locator("#pan-b .cand").count() == 0 and p.locator("#lec iframe").count() == 0, "si los videos son de otro canal no los muestra, y dice qué hacer"); foto(p, "55-arroba-mal")
    pega = lambda t: (p.fill("#pan-a textarea[name=t]", t), p.click("#pan-a >> text=Leer")); pega("https://www.youtube.com/@BestiaBebe"); p.wait_for_selector("#pan-b .cand:has-text('Luchador')"); ver(lambda: "UULF" in p.get_attribute("#lec iframe", "src") and p.locator("#pan-b .msj.mal").count() == 0, "con @nombre usa el canal que encontró la app, si es el mismo")
    pega("UCzzzzzzzzzzzzzzzzzzzzzz"); p.wait_for_function("() => (document.querySelector('.paginas .p-yt') || {}).href === 'https://www.youtube.com/channel/UCzzzzzzzzzzzzzzzzzzzzzz'"); ver(True, "se puede pegar el ID del canal solo"); foto(p, "56-id-solo")
    p.goto(BASE + "#/buscar/0/Zzz%20Banda"); p.wait_for_function("() => { const s = document.querySelector('#bu-sub'); return s && !s.textContent.includes('Buscando'); }"); p.click('[data-a="panel"][data-v="yt"]'); pega("https://www.youtube.com/@bestiabebe"); p.wait_for_selector("#pan-b .cand:has-text('Luchador')"); ver(lambda: "listType=user_uploads&list=bestiabebe" in p.get_attribute("#lec iframe", "src"), "si no, prueba el nombre como usuario antiguo")
    p.goto(BASE + "#/artista/Cron"); p.wait_for_selector("#bu-sub >> text=elegir cuál es"); ver(lambda: p.is_visible("#bu-est") and p.is_hidden("#bu-img"), "con tocayos no arriesga una foto: quedan las barras"); foto(p, "54-tocayos"); p.click("#bu-sub >> text=elegir cuál es"); p.click("#hoja .grupos li:nth-child(1) button"); p.wait_for_selector("#bu-sub >> text=26 discos y simples"); ver(lambda: "/artista/Cron" in p.url and p.is_visible("#bu-img"), "elegir cuál es, sin salir del perfil")
    p.click('[data-a="editarPaginas"]'); ver(lambda: p.is_visible("text=Elegir otro que se llama igual"), "se puede corregir cuál es"); p.keyboard.press("Escape")
    p.goto(BASE + "#/agregar"); p.fill("#ag", "bestia"); p.click("#sug li a:has-text('9 discos y')"); p.wait_for_selector(".subs"); p.click(".volver"); p.wait_for_selector("#sug li"); ver(lambda: p.input_value("#ag") == "bestia", "desde Agregar, Volver regresa a esos resultados"); ctx.close()

    # 14. Editar un link y recargar el tema con lo que dice el nuevo
    ctx, p = abrir(); p.goto(BASE + "#/agregar"); p.fill("#ag", "https://youtu.be/aaaaaaaaaa1 https://youtu.be/aaaaaaaaaa2 https://soundcloud.com/bestiabebe/omar"); p.wait_for_selector('[data-a="agGuardar"]:not([disabled])'); p.wait_for_timeout(200); p.select_option('[data-c="agLista"]', "+"); p.fill('#hoja input', "Ruta"); p.click("#hoja button.pri"); p.click('[data-a="agGuardar"]'); p.wait_for_timeout(200)
    p.click("#nav >> text=Listas"); p.click(".filas >> text=Ruta"); p.click('.fila:has-text("Dopamina") [data-a="detalle"]'); p.click('#hoja [data-a="editarLink"]'); ver(lambda: "aaaaaaaaaa2" in p.input_value(".ed textarea"), "el link se puede editar"); foto(p, "25-editar-link")
    cambiar = lambda u: (p.fill(".ed textarea", u), p.click("text=Leer y actualizar"))
    cambiar("https://youtu.be/zzzzzzzzzzz"); p.wait_for_selector(".ed .msj.mal >> text=YouTube no encontró ese video"); cambiar("https://youtu.be/aaaaaaaaaa1"); p.wait_for_selector(".ed .msj.mal >> text=ya es de otro tema"); foto(p, "26-link-repetido")
    cambiar("https://www.youtube.com/watch?v=aaaaaaaaaa4"); p.wait_for_selector("#hoja h2 >> text=Renault Fuego (En vivo)"); ver(lambda: "Las Ligas Menores" in p.inner_text("#hoja .hc") and "Listo: ahora es" in p.inner_text("#hoja #aviso"), "el tema se actualiza con el link nuevo, desde una lista"); foto(p, "27-link-cambiado")
    p.click("#hoja #aviso button"); p.wait_for_selector("#hoja h2 >> text=Dopamina"); ver(lambda: p.evaluate("() => [...FNT.D.c.values()].some(c => c.t === 'Dopamina' && c.l[0].id === 'aaaaaaaaaa2')"), "se puede deshacer, con la hoja abierta")
    p.fill('#hoja [data-s="otroLink"] input', "https://open.spotify.com/track/1111111111111111111111"); p.click("#hoja >> text=Sumar"); p.wait_for_selector("#hoja .msj.bien >> text=Link de Spotify sumado"); cuantos(p, "#hoja .links li", 2, "segundo link")
    p.click('#hoja .links li:nth-child(2) [data-a="editarLink"]'); cambiar("https://open.spotify.com/track/2222222222222222222222"); p.wait_for_selector(".ed .msj.duda >> text=Este tema tiene más links"); foto(p, "28-que-cambio"); p.click("text=Solo este link"); p.wait_for_selector("#hoja .links li:nth-child(2) .ln")
    ver(lambda: p.evaluate("() => { const c = [...FNT.D.c.values()].find(c => c.t === 'Dopamina'); return c.l.map(l => l.id).join(); }") == "aaaaaaaaaa2,2222222222222222222222", "con varios links pregunta, y puede cambiar solo ese"); p.click('#hoja [data-a="cerrarHoja"]')

    # 15. Reproductor plegado: el video sigue a la vista y sonando; se mueve de esquina; se cierra y se recupera
    p.click("text=Reproducir"); p.wait_for_function("() => FNT.R.estado === 'sonando'"); vista = lambda: p.locator("#vista").bounding_box()["height"]; antes = vista(); p.click('.ctl-f [data-a="plegar"]'); p.wait_for_selector(".flota #v-yt")
    m = p.locator("#v-yt iframe").bounding_box(); ver(lambda: m["width"] >= 200 and m["height"] >= 200 and p.evaluate("FNT.R.estado") == "sonando" and vista() > antes + 180, f"plegado: el video mide {m['width']} × {m['height']}, sigue sonando y deja lugar"); foto(p, "29-plegado")
    c = p.locator(".mover").bounding_box(); p.mouse.move(c["x"] + 30, c["y"] + 15); p.mouse.down(); p.mouse.move(60, 200, steps=6); p.mouse.up(); p.wait_for_timeout(150); m = p.locator("#v-yt").bounding_box(); ver(lambda: m["x"] < 20 and m["y"] < 90 and p.evaluate("FNT.AJ.esquina") == "ai", "el video va a la esquina que se elige"); foto(p, "30-otra-esquina")
    p.click('.ctl-f [data-a="cerrarSon"]'); ver(lambda: p.is_hidden("#son") and p.evaluate("__yt.e") == 5, "la x cierra el reproductor y frena"); p.click("#aviso button"); ver(lambda: p.is_visible("#son") and p.evaluate("FNT.R.cola.length === 3 && FNT.R.estado === 'listo'"), "Deshacer lo trae con su cola")
    p.click('#ctl [data-a="alternar"]'); p.wait_for_selector(".flota"); p.click('#yt-cab [data-a="plegar"]'); ver(lambda: p.locator("#v-yt").bounding_box()["width"] == 390, "se vuelve a desplegar"); ctx.close()

    # 16. Ordenar a mano en todas las pantallas
    TEMAS = """(cuenta) => { const c = []; ['Pez', 'Riel', 'Atrás Hay Truenos', 'Fin del Mundo'].forEach((a, i) => { for (let j = 0; j < 6; j++) c.push({ id: 't' + i + j, t: 'Tema ' + (j + 1) + ' de ' + a, a, d: j < 2 ? 'Primero' : j < 4 ? 'Segundo' : '', y: j < 2 ? '2001' : '2005', n: j + 1, dur: 200, l: [i % 2 ? { p: 'sc', k: 'c', id: 100 * i + j + 1, u: 'https://soundcloud.com/x/' + i + j } : { p: 'yt', k: 'c', id: 'aaaaaaaaaa1', u: 'https://www.youtube.com/watch?v=x' + i + j }], g: i < 2 ? ['Rock', 'Vivo'] : ['Post'], f: 0, c: i * 10 + j }); }); return import('./guardado.js').then(G => G.mezclar({ c, l: ['Uno', 'Dos', 'Tres'].map((n, i) => ({ id: 'l' + i, n, s: ['t00', 't01'], c: i, o: i })) })); }"""
    ctx, p = abrir(); p.goto(BASE); p.wait_for_function("() => window.FNT"); p.evaluate(TEMAS); nombres = lambda sel="#vista .grupos .t": p.locator(sel).all_inner_texts()
    def arrastrar(sel, i, j, dy=8):
        p.locator(sel).nth(i).scroll_into_view_if_needed(); p.locator(sel).nth(j).scroll_into_view_if_needed(); x, y = p.locator(sel).nth(i).bounding_box(), p.locator(sel).nth(j).bounding_box(); cy = lambda r: r["y"] + r["height"] / 2; X = x["x"] + x["width"] / 2
        p.mouse.move(X, cy(x)); p.mouse.down(); p.mouse.move(X, cy(x) + (12 if j > i else -12), steps=2); p.mouse.move(X, cy(y) + (dy if j > i else -dy), steps=8); p.mouse.up(); p.wait_for_timeout(180)
    p.wait_for_selector(".grupos .asa"); ver(lambda: nombres() == ["Atrás Hay Truenos", "Fin del Mundo", "Pez", "Riel"], "de entrada, por nombre"); arrastrar(".grupos .asa", 3, 0); ver(lambda: nombres() == ["Riel", "Atrás Hay Truenos", "Fin del Mundo", "Pez"] and p.input_value('[data-c="orden"]') == "manual", f"artistas a mano ({nombres()})"); foto(p, "31-artistas-manual")
    arrastrar(".grupos .cuerpo", 1, 3); ver(lambda: nombres() == ["Riel", "Fin del Mundo", "Pez", "Atrás Hay Truenos"] and "#/artista" not in p.url, "con el mouse, desde cualquier parte de la fila y sin abrirla")
    p.click('[data-a="plat"][data-v="yt"]'); ver(lambda: nombres() == ["Pez", "Atrás Hay Truenos"], "con filtro"); arrastrar(".grupos .asa", 1, 0); p.click('[data-a="plat"][data-v="yt"]'); p.wait_for_timeout(120); ver(lambda: nombres() == ["Riel", "Fin del Mundo", "Atrás Hay Truenos", "Pez"], "lo filtrado conserva su lugar")
    p.select_option('[data-c="orden"]', "nombre"); p.wait_for_timeout(120); ver(lambda: nombres()[0] == "Atrás Hay Truenos", "vuelve a A-Z"); p.select_option('[data-c="orden"]', "manual"); p.wait_for_timeout(120); ver(lambda: nombres()[0] == "Riel", "y el orden a mano sigue guardado")
    p.locator(".grupos .asa").nth(0).press("ArrowDown"); p.wait_for_timeout(200); ver(lambda: nombres()[:2] == ["Fin del Mundo", "Riel"] and p.evaluate("() => document.activeElement.className") == "asa", "también con el teclado")
    p.click("text=Pez"); p.wait_for_selector(".corte .asa"); arrastrar(".corte .asa", 2, 0); t = nombres("#filas .t"); ver(lambda: [x[5] for x in t] == ["5", "6", "1", "2", "3", "4"], f"un disco entero se lleva sus temas ({t})"); arrastrar("#filas .fila .asa", 0, 1); ver(lambda: nombres("#filas .t")[0][5] == "6", "y también tema por tema"); foto(p, "32-artista-manual")
    p.goto(BASE + "#/"); p.click("role=tab[name='Discos']"); p.wait_for_selector(".grupos .asa"); d = nombres("#vista .grupos .s b"); arrastrar(".grupos .asa", 2, 0); ver(lambda: nombres("#vista .grupos .s b")[0] == d[2], "discos"); p.click("role=tab[name='Etiquetas']"); arrastrar(".grupos .asa", 2, 0); ver(lambda: nombres() == ["Vivo", "Post", "Rock"], "etiquetas"); p.click("role=tab[name='Canciones']"); arrastrar("#filas .asa", 1, 0); ver(lambda: p.input_value('[data-c="orden"]') == "manual", "canciones")
    p.goto(BASE + "#/ajustes"); arrastrar(".ordenp .asa", 1, 0); ver(lambda: p.evaluate("FNT.AJ.orden[0]") == "sc", "plataformas"); p.reload(); p.wait_for_function("() => window.FNT && FNT.D.c.size === 24"); p.goto(BASE + "#/"); p.click("role=tab[name='Artistas']"); p.wait_for_selector(".grupos"); ver(lambda: nombres()[:2] == ["Fin del Mundo", "Riel"], "queda guardado")

    # 17. Mantener apretado empieza la selección (con el dedo de verdad: también llega el menú del navegador)
    cdp = ctx.new_cdp_session(p)
    def apretar(sel, i=0, ms=700):
        r = p.locator(sel).nth(i).bounding_box(); pt = {"x": r["x"] + 90, "y": r["y"] + r["height"] / 2}
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [pt]}); p.wait_for_timeout(ms); cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); p.wait_for_timeout(420)
    apretar(".grupo .cuerpo", 1); ver(lambda: "1 elegido" in p.inner_text("#acc") and "#/artista" not in p.url and p.locator(".grupo.elegida").count() == 1, "mantener apretado un artista empieza la selección"); p.locator(".grupo .cuerpo").nth(0).tap(); ver(lambda: "2 elegidos" in p.inner_text("#acc"), "tocar otro lo suma"); foto(p, "33-artistas-elegidos")
    p.click("#acc >> text=A una lista"); p.click("#hoja >> text=Uno"); p.wait_for_timeout(200); ver(lambda: p.evaluate("FNT.D.l.get('l0').s.length") == 14, "una acción para todos los temas de los dos artistas")
    apretar(".grupo .cuerpo", 0); p.go_back(); p.wait_for_timeout(200); ver(lambda: p.is_hidden("#acc") and p.locator(".grupos").count() == 1, "Atrás termina la selección sin salir de la pantalla")
    p.goto(BASE + "#/listas"); apretar("li[data-l] .cuerpo", 1); p.click("#acc >> text=Todos"); ver(lambda: "3 elegidos" in p.inner_text("#acc"), "todas las listas"); p.locator("li[data-l] .cuerpo").nth(0).tap(); p.click("#acc >> text=Eliminar"); ver(lambda: "«Tres» y «Uno»" in p.inner_text("#hoja"), "pide confirmar cuáles"); p.click('#hoja [data-a="confirmarSi"]'); p.wait_for_timeout(200); cuantos(p, "li[data-l]", 1, "borra varias listas juntas"); p.click("#aviso button"); cuantos(p, "li[data-l]", 3, "y se pueden recuperar")
    p.goto(BASE + "#/artista/Pez"); apretar("#filas .cuerpo", 0); ver(lambda: "1 elegido" in p.inner_text("#acc") and not p.locator("#hoja[open]").count(), "mantener apretado un tema también"); p.click('#acc [data-a="selFin"]'); p.wait_for_timeout(200); p.goto(BASE + "#/"); ctx.close()

    # 18. Con el mouse: Ctrl y Mayúsculas eligen, el botón derecho abre las opciones; columna plegada en pantalla ancha
    ctx, p = abrir(1280, 800); p.goto(BASE); p.wait_for_function("() => window.FNT"); p.evaluate(TEMAS); p.click("role=tab[name='Canciones']"); f = p.locator("#filas .cuerpo"); f.nth(1).click(modifiers=["Control"]); f.nth(5).click(modifiers=["Shift"]); ver(lambda: "5 elegidos" in p.inner_text("#acc"), "Mayúsculas elige hasta ahí"); foto(p, "34-ancha-seleccion"); p.keyboard.press("Escape"); p.wait_for_timeout(150); ver(lambda: p.is_hidden("#acc"), "Escape termina")
    f.nth(0).click(button="right"); p.wait_for_selector("#hoja .links"); ver(True, "botón derecho: opciones"); p.keyboard.press("Escape"); p.click("text=Reproducir"); p.wait_for_function("() => FNT.R.estado === 'sonando'"); foto(p, "35-ancha"); p.evaluate("() => { const x = [...FNT.D.c.values()].find(c => c.l[0].p === 'yt'); FNT.P.tocar([x.id]); }"); p.wait_for_function("() => FNT.R.estado === 'sonando' && FNT.R.link.p === 'yt'")
    p.click('#son-cab [data-a="plegar"]'); p.wait_for_selector(".flota"); m = p.locator("#v-yt iframe").bounding_box(); ver(lambda: m["width"] >= 200 and m["height"] >= 200 and not p.locator("body.col").count(), "en la PC también se pliega"); p.wait_for_timeout(200); foto(p, "36-ancha-plegada"); p.click(".ct"); ver(lambda: p.locator("body.col").count() == 1, "tocar la barra lo despliega"); ctx.close()

    # 19. Guardar un archivo propio y escucharlo sin conexión
    def wav(seg):
        b = io.BytesIO(); w = wave.open(b, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000); w.writeframes(b"\0\0" * 8000 * seg); w.close(); return b.getvalue()
    arch = lambda n, seg=2: {"name": n, "mimeType": "audio/wav", "buffer": wav(seg)}
    ctx, p = abrir(sw=1); p.goto(BASE); p.wait_for_function("() => window.FNT"); p.evaluate(TEMAS); p.goto(BASE + "#/artista/Pez"); p.click('.fila:has-text("Tema 1") [data-a="detalle"]'); p.click("text=Guardar para escuchar sin conexión"); foto(p, "37-guardar")
    p.set_input_files("#hoja input[type=file]", files=[{"name": "roto.mp3", "mimeType": "audio/mpeg", "buffer": b"no es audio"}]); p.wait_for_selector("#hoja .msj.mal >> text=no puede reproducir ese archivo"); ver(True, "avisa si el archivo no sirve")
    p.set_input_files("#hoja input[type=file]", files=[arch("cualquiera.wav")]); p.wait_for_selector("#aviso.ver >> text=ya suena sin conexión"); cuantos(p, ".gd", 1, "marca el tema guardado"); foto(p, "38-guardado")
    p.click('[data-a="elegirVarios"]'); [p.click(f'.fila:has-text("Tema {n}") .cuerpo') for n in (2, 3, 4)]; p.click("#acc >> text=Guardar"); p.set_input_files("#hoja input[type=file]", files=[arch("Pez - Primero - 02 Tema 2 de Pez.wav"), arch("Pez - Segundo - 03 Tema 3 de Pez.wav"), arch("pista rara.wav")]); p.wait_for_selector("#hoja .msj.duda >> text=Reconocí 2 de 3"); foto(p, "39-varios-archivos"); p.select_option('#hoja .pares li:nth-child(3) select', label="Tema 4 de Pez"); p.click("#hoja .pares + .bots button"); p.wait_for_selector("#aviso.ver >> text=3 temas ya suenan sin conexión"); cuantos(p, ".gd", 4, "varios juntos, reconocidos por el nombre")
    p.evaluate("() => navigator.serviceWorker.ready"); p.wait_for_timeout(600); ctx.set_offline(True); p.reload(); p.wait_for_selector("#filas .fila"); p.goto(BASE + "#/"); p.wait_for_selector(".aviso-red >> text=Suenan los 4 temas"); foto(p, "40-sin-conexion"); p.click("role=tab[name='Canciones']"); p.click("text=Reproducir"); p.wait_for_function("() => FNT.R.estado === 'sonando' && FNT.R.link.p === 'ar'"); ver(lambda: p.evaluate("FNT.R.cola.length") == 24, "sin internet, Reproducir arranca por el primero guardado"); p.goto(BASE + "#/artista/Pez"); p.click('.fila:has-text("Tema 1") .cuerpo')
    p.wait_for_function("() => FNT.R.estado === 'sonando' && FNT.R.link.p === 'ar'"); ver(lambda: p.evaluate("navigator.mediaSession.metadata.title") == "Tema 1 de Pez", "suena sin internet, con sus controles en la pantalla bloqueada"); p.wait_for_function("() => FNT.R.i === 1 && FNT.R.estado === 'sonando'", timeout=9000); ver(True, "y sigue con el próximo guardado"); foto(p, "41-suena-sin-conexion")
    p.wait_for_function("() => FNT.R.estado === 'listo'", timeout=14000); ver(lambda: p.evaluate("FNT.R.i") == 3, "al terminar los guardados, frena"); p.click('.fila:has-text("Tema 6") .cuerpo'); p.wait_for_selector("#aviso.ver >> text=no está guardado en este dispositivo"); ctx.set_offline(False)
    p.goto(BASE + "#/ajustes"); p.wait_for_selector("text=4 temas"); foto(p, "42-ajustes"); p.click("text=Ver cuáles"); cuantos(p, "#filas .fila", 4, "filtro Sin conexión"); p.click('.fila:has-text("Tema 1") [data-a="detalle"]'); foto(p, "43-opciones-guardado"); p.click("text=Eliminar de la biblioteca"); p.click('#hoja [data-a="confirmarSi"]'); cuantos(p, ".gd", 3, "eliminar el tema"); p.click("#aviso button"); cuantos(p, ".gd", 4, "deshacer recupera también el archivo")
    p.goto(BASE + "#/ajustes"); p.click("text=Borrar los archivos"); p.click('#hoja [data-a="confirmarSi"]'); p.wait_for_selector("text=Todavía no guardaste ninguno"); ctx.close()

    # 20. El orden a mano también va a la cuenta y al respaldo
    ctx, p = abrir(); p.goto(BASE); p.wait_for_function("() => window.FNT"); p.evaluate(TEMAS); p.wait_for_selector(".grupos .asa"); arrastrar(".grupos .asa", 3, 0); p.wait_for_timeout(300); p.goto(BASE + "#/ajustes"); p.click("text=Entrar con Google"); p.wait_for_function("() => FNT.D.nube === 'bien' && FNT.D.c.size === 24"); p.wait_for_timeout(200)
    p.evaluate("() => new Promise(ok => { const r = indexedDB.deleteDatabase('fonoteca'); r.onsuccess = r.onerror = r.onblocked = ok; })"); p.reload(); p.wait_for_function("() => window.FNT && FNT.D.nube === 'bien' && FNT.D.c.size === 24"); p.goto(BASE + "#/"); p.wait_for_selector(".grupos"); ver(lambda: nombres()[0] == "Riel" and p.evaluate("async () => (await import('./guardado.js')).respaldo().o.length") == 1, "el orden viaja con la cuenta"); ctx.close()
    nav.close()

ver(not errores, f"errores en la consola: {errores[:5]}")
ver(not pedidos_raros, f"pedidos no previstos: {pedidos_raros[:5]}")
print(f"{ok} controles, todos bien")
