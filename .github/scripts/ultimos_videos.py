"""
Mantiene al día el cuaderno de klauvara.com sin que nadie toque nada:

  1. [02] operación 100k: lee los suscriptores del canal y rehace la barra
     (bloque <!-- OP100K:INICIO --> ... <!-- OP100K:FIN -->).
  2. [02] los capítulos de la serie, desde su lista de YouTube (ver serie.py)
     (bloque <!-- EPISODIO:INICIO --> ... <!-- EPISODIO:FIN -->).
  3. [04] los 3 vídeo-ensayos más vistos del canal, de más a menos visitas
     (bloque <!-- VIDEOS:INICIO --> ... <!-- VIDEOS:FIN -->), también en rapida.html.
     Un título que empieza por MAYÚSCULA es un ensayo; si empieza por minúscula
     es "building in public" y no sale.
  4. Guarda lo mismo en data/stats.json.

No necesita clave de la API de YouTube: usa los feeds públicos de las listas
y la página pública del canal. Las miniaturas se guardan en .webp dentro de
la web, así la página no carga nada de Google.

    python .github/scripts/ultimos_videos.py .

Lo ejecuta GitHub Actions cada 6 horas (.github/workflows/ultimos-videos.yml).
Si lo ejecutas en tu ordenador, pásale la carpeta web/.
Si YouTube falla, cada bloque se queda con el último dato bueno.
"""
import datetime, html, importlib.util, io, json, os, re, sys, time, urllib.error, urllib.request
import xml.etree.ElementTree as ET
from PIL import Image

_e = importlib.util.spec_from_file_location('serie', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'serie.py'))
serie = importlib.util.module_from_spec(_e)
_e.loader.exec_module(serie)

CANAL = 'UCF8dxgPlekK9sWiIiDuDWKg'           # @klauvara
LISTA_100K = 'PLbvkdogCOEXg'                 # la serie: 6 Meses Para Vivir de YouTube
MAX_ENSAYOS = 3
META = 100_000
NS = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015'}
# SOCS=CAI = cookies de YouTube rechazadas: así desde Europa no redirige a la página de consentimiento
UA = {'User-Agent': 'curl/8.5.0', 'Cookie': 'SOCS=CAI'}
MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

carpeta = sys.argv[1] if len(sys.argv) > 1 else '.'
pagina = os.path.join(carpeta, 'index.html')
ruta_stats = os.path.join(carpeta, 'data', 'stats.json')


def descargar(url, intentos=1):
    # los feeds de YouTube a veces responden 404 sin motivo: se reintenta antes de rendirse
    for n in range(intentos):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError:
            if n == intentos - 1:
                raise
            time.sleep(5 * (n + 1))


def miniatura(video_id):
    nombre = f'yt-{video_id}.webp'
    ruta = os.path.join(carpeta, nombre)
    if not os.path.exists(ruta):
        datos = None
        for calidad in ('maxresdefault', 'sddefault', 'hqdefault'):
            try:
                datos = descargar(f'https://i.ytimg.com/vi/{video_id}/{calidad}.jpg')
                break
            except urllib.error.HTTPError:
                continue
        img = Image.open(io.BytesIO(datos)).convert('RGB')
        w, h = img.size  # las de menor calidad traen franjas negras: se recorta a 16:9
        alto = round(w * 9 / 16)
        if alto < h:
            arriba = (h - alto) // 2
            img = img.crop((0, arriba, w, arriba + alto))
        img.resize((960, 540), Image.LANCZOS).save(ruta, 'WEBP', quality=80, method=6)
    return nombre


def lista(pid):
    """Vídeos de una lista, en su orden: [(id, título, fecha de publicación)]."""
    feed = ET.fromstring(descargar(f'https://www.youtube.com/feeds/videos.xml?playlist_id={pid}', intentos=6))
    return [(e.find('yt:videoId', NS).text, e.find('a:title', NS).text.strip(), e.find('a:published', NS).text)
            for e in feed.findall('a:entry', NS)]


def es_ensayo(titulo):
    """La primera letra manda (se saltan ¿, ¡, comillas, números y emojis)."""
    primera = next((c for c in titulo if c.isalpha()), '')
    return primera.isupper()


def visitas(txt):
    # "740 K", "5,5 K", "1,2 M", "62 mil visualizaciones", "500"
    m = re.match(r'\s*([\d.,]+)\s*(K|mil|M)?\b', (txt or '').replace('\xa0', ' '))
    if not m:
        return None
    cifra, unidad = m.groups()
    if unidad:
        return round(float(cifra.replace(',', '.')) * (10**6 if unidad == 'M' else 1000))
    return int(re.sub(r'\D', '', cifra) or 0)


def videos_del_canal():
    """Los últimos vídeos largos del canal (unos 30): [(id, título, visitas)]. Los Shorts van en otra pestaña."""
    h = descargar(f'https://www.youtube.com/channel/{CANAL}/videos?hl=es&gl=ES', intentos=3).decode('utf-8', 'replace')
    m = re.search(r'var ytInitialData = (\{.*?\});</script>', h, re.S)
    if not m:
        raise ValueError('no encuentro los vídeos en la página del canal')
    fichas = []

    def buscar(o):
        if isinstance(o, dict):
            if 'lockupViewModel' in o:
                fichas.append(o['lockupViewModel'])
            for v in o.values():
                buscar(v)
        elif isinstance(o, list):
            for v in o:
                buscar(v)

    buscar(json.loads(m.group(1)))
    out = []
    for f in fichas:
        try:
            md = f['metadata']['lockupMetadataViewModel']
            partes = [x.get('text', {}).get('content', '') for fila in md['metadata']['contentMetadataViewModel']['metadataRows']
                      for x in fila.get('metadataParts', [])]
            n = visitas(partes[0]) if partes else None
            if n is not None and re.fullmatch(r'[\w-]{11}', f['contentId']):
                out.append((f['contentId'], md['title']['content'].strip(), n))
        except (KeyError, IndexError, TypeError):
            continue
    if not out:
        raise ValueError('la página del canal no trae vídeos')
    return out


def ensayos_populares(guardados, del_canal, serie_100k):
    """Los más vistos. Los que ya estaban puestos siguen compitiendo aunque salgan de los 30 últimos."""
    todos = {v['id']: (v['id'], v['titulo'], v['visitas']) for v in guardados if v.get('visitas')}
    todos.update({v[0]: v for v in del_canal})
    ensayos = [v for v in todos.values() if es_ensayo(v[1]) and v[0] not in serie_100k]
    return sorted(ensayos, key=lambda v: -v[2])[:MAX_ENSAYOS]


def suscriptores():
    # YouTube redondea a 3 cifras ("6,55 mil"): es suficiente para la barra
    h = descargar(f'https://www.youtube.com/channel/{CANAL}?hl=es&gl=ES', intentos=3).decode('utf-8', 'replace')
    m = re.search(r'"accessibilityLabel":"([\d.,]+)\s*(mil|millones|millón)?\s*suscriptores\b', h)
    if not m:
        raise ValueError('no encuentro los suscriptores en la página del canal')
    n = round(float(m.group(1).replace('.', '').replace(',', '.')) * {'mil': 1000, 'millones': 10**6, 'millón': 10**6}.get(m.group(2), 1))
    if not 100 <= n <= 10**7:
        raise ValueError(f'cifra rara de suscriptores ({n})')
    return n


def miles(n):
    return f'{n:,}'.replace(',', '.')


def bloque_op100k(n, hoy):
    pct = min(100.0, n * 100 / META)
    pct_txt = f'{pct:.1f}'.replace('.', ',')
    fecha = f'{hoy.day} de {MESES[hoy.month - 1]} de {hoy.year}'
    return (
        f'\n      <p class="op__cifra"><span id="op-subs">{miles(n)}</span> <small>/ {miles(META)}</small></p>'
        f'\n      <div class="op__barra" role="img" aria-label="{miles(n)} de {miles(META)} suscriptores">'
        f'\n        <svg viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true">'
        f'\n          <defs><pattern id="rayas" width="7" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><path d="M3 0v40" stroke="#B08A5B" stroke-width="3.2" stroke-linecap="round"/></pattern>'
        f'\n          <clipPath id="relleno"><rect id="op-relleno" x="4" y="4" width="0" height="32"/></clipPath></defs>'
        f'\n          <rect x="4" y="4" width="292" height="32" fill="url(#rayas)" clip-path="url(#relleno)"/>'
        f'\n          <path d="M3 5c80-2 200 1 294-1 1 10-1 22 1 32-90 2-200-1-295 1-1-11 1-21 0-32z" fill="none" stroke="#231D19" stroke-width="1.8" stroke-linejoin="round" filter="url(#lapiz)"/>'
        f'\n          <path d="M33 30v8M76 30v8M149 30v8" stroke="#231D19" stroke-width="1.4"/>'
        f'\n        </svg>'
        f'\n        <span class="op__marca" style="left:10%">10k</span><span class="op__marca" style="left:25%">25k</span><span class="op__marca" style="left:50%">50k</span>'
        f'\n      </div>'
        f'\n      <p class="op__pct"><span id="op-pct" data-pct="{pct:.3f}">{pct_txt} %</span> · actualizado el <span id="op-fecha">{fecha}</span></p>'
        f'\n      ')


def bloque_ensayos(videos):
    giros = ['-2deg', '1.8deg', '-1deg']
    out = []
    for i, (vid, titulo, _) in enumerate(videos):
        t = html.escape(titulo)
        out.append(
            f'        <button class="recorte" type="button" style="--g:{giros[i % len(giros)]}" data-examinar data-titulo="{t}" data-nota="Vídeo-ensayo" data-href="https://www.youtube.com/watch?v={vid}" data-boton="verlo en YouTube ↗" aria-label="Examinar el vídeo: {t}">\n'
            f'          <span class="recorte__celo" aria-hidden="true"></span>\n'
            f'          <span data-ex-fig><img src="{miniatura(vid)}" alt="" width="480" height="270" loading="lazy"></span>\n'
            f'          <span class="recorte__t">{t}</span>\n'
            f'        </button>\n')
    return '\n' + ''.join(out)


def poner(texto, marca, contenido):
    patron = re.compile(rf'(<!-- {marca}:INICIO -->).*?(<!-- {marca}:FIN -->)', re.S)
    if not patron.search(texto):
        print(f'No encuentro el bloque {marca}.')
        return texto
    return patron.sub(lambda m: m.group(1) + contenido + m.group(2), texto, count=1)


hoy = datetime.date.today()
pag = open(pagina, encoding='utf-8').read()
original = pag
try:
    stats = json.load(open(ruta_stats, encoding='utf-8'))
except Exception:
    stats = {}

try:
    n = suscriptores()
    pag = poner(pag, 'OP100K', bloque_op100k(n, hoy))
    stats.update(suscriptores=n, meta=META, actualizado=hoy.isoformat())
    print('Suscriptores:', n)
except Exception as e:
    print(f'No he podido leer los suscriptores ({e}); dejo los que hay.')

del_canal = []
try:
    del_canal = videos_del_canal()
except Exception as e:
    print(f'No he podido leer los vídeos del canal ({e}); dejo los que hay.')

caps = stats.get('serie', [])
try:
    eps = sorted(lista(LISTA_100K), key=lambda v: v[2])
    if eps:
        antes = {c['id']: c for c in caps}
        titulos = {v: t for v, t, _ in del_canal}  # la lista tarda en enterarse si cambias un título
        # al aparecer un capítulo se apunta por cuántos suscriptores íbamos, y ya no se toca
        caps = [{'id': v, 'titulo': titulos.get(v, t), 'fecha': f[:10], 'subs': antes.get(v, {}).get('subs') or stats.get('suscriptores')} for v, t, f in eps]
except Exception as e:
    print(f'No he podido leer la lista de la serie ({e}); dejo los capítulos que hay.')
if caps:
    try:
        for c in caps:
            miniatura(c['id'])
        pag = poner(pag, 'EPISODIO', serie.bloque_serie(caps, hoy))
        stats['serie'] = caps
        stats.pop('ultimo_episodio', None)
        print('Serie:', ', '.join(f'cap {n:02d} {c["id"]}' for n, c in enumerate(caps)))
    except Exception as e:
        print(f'No he podido poner los capítulos ({e}); dejo los que hay.')

ruta_rapida = os.path.join(carpeta, 'rapida.html')
try:
    ensayos = ensayos_populares(stats.get('ensayos', []), del_canal, {c['id'] for c in caps})
    if del_canal and len(ensayos) == MAX_ENSAYOS:
        pag = poner(pag, 'VIDEOS', bloque_ensayos(ensayos))
        stats['ensayos'] = [{'id': v, 'titulo': t, 'visitas': n} for v, t, n in ensayos]
        print('Ensayos más vistos:', ', '.join(f'{v} ({n})' for v, _, n in ensayos))
        if os.path.exists(ruta_rapida):
            rap = open(ruta_rapida, encoding='utf-8').read()
            filas = ''.join(f'\n        <li><a href="https://www.youtube.com/watch?v={v}" target="_blank" rel="noopener">{html.escape(t)} ↗</a></li>' for v, t, _ in ensayos)
            nueva = poner(rap, 'VIDEOS', filas + '\n        ')
            if caps:
                nueva = poner(nueva, 'SERIE', serie.filas_rapida(caps))
            if nueva != rap:
                open(ruta_rapida, 'w', encoding='utf-8', newline='').write(nueva)
except Exception as e:
    print(f'No he podido elegir los ensayos más vistos ({e}); dejo lo que hay.')

if pag != original:
    open(pagina, 'w', encoding='utf-8', newline='').write(pag)
    print('index.html actualizado.')
else:
    print('index.html ya estaba al día.')

os.makedirs(os.path.dirname(ruta_stats), exist_ok=True)
nuevo_json = json.dumps(stats, ensure_ascii=False, indent=2) + '\n'
if not os.path.exists(ruta_stats) or open(ruta_stats, encoding='utf-8').read() != nuevo_json:
    open(ruta_stats, 'w', encoding='utf-8', newline='').write(nuevo_json)

# borra miniaturas que ya no usa ninguna página
en_uso = set(re.findall(r'yt-[\w-]+\.webp', pag))
for f in os.listdir(carpeta):
    if f.startswith('yt-') and f.endswith('.webp') and f not in en_uso:
        os.remove(os.path.join(carpeta, f))
