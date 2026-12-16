"""
Mantiene al día el cuaderno de klauvara.com sin que nadie toque nada:

  1. [02] operación 100k: lee los suscriptores del canal y rehace la barra
     (bloque <!-- OP100K:INICIO --> ... <!-- OP100K:FIN -->).
  2. [02] último episodio de la lista "Operación 100k"
     (bloque <!-- EPISODIO:INICIO --> ... <!-- EPISODIO:FIN -->).
  3. [04] los vídeos de la lista "Lo Que No Te Cuentan | Klauvara"
     (bloque <!-- VIDEOS:INICIO --> ... <!-- VIDEOS:FIN -->).
  4. Guarda lo mismo en data/stats.json.

No necesita clave de la API de YouTube: usa los feeds públicos de las listas
y la página pública del canal. Las miniaturas se guardan en .webp dentro de
la web, así la página no carga nada de Google.

    python .github/scripts/ultimos_videos.py .

Lo ejecuta GitHub Actions cada 6 horas (.github/workflows/ultimos-videos.yml).
Si lo ejecutas en tu ordenador, pásale la carpeta web/.
Si YouTube falla, cada bloque se queda con el último dato bueno.
"""
import datetime, html, io, json, os, re, sys, time, urllib.error, urllib.request
import xml.etree.ElementTree as ET
from PIL import Image

CANAL = 'UCF8dxgPlekK9sWiIiDuDWKg'           # @klauvara
LISTA_100K = 'PLbvkdogCOEXg'                 # Operación 100k
LISTA_ENSAYOS = 'PLLB7JcTL0_6c'              # Lo Que No Te Cuentan | Klauvara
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


def bloque_episodio(v):
    vid, titulo, _ = v
    t = html.escape(titulo)
    return (
        f'\n      <button class="episodio" type="button" data-examinar data-titulo="{t}" data-nota="Último episodio de la serie Operación 100k" data-href="https://www.youtube.com/watch?v={vid}" data-boton="verlo en YouTube ↗" aria-label="Examinar el último episodio">'
        f'\n        <span class="episodio__et">último episodio</span>'
        f'\n        <span data-ex-fig><img id="op-ep-img" src="{miniatura(vid)}" alt="" width="480" height="270" loading="lazy"></span>'
        f'\n        <span class="episodio__t" id="op-ep-t">{t}</span>'
        f'\n      </button>'
        f'\n      ')


def bloque_ensayos(videos):
    giros = ['-2deg', '1.8deg', '-1deg']
    out = []
    for i, (vid, titulo, _) in enumerate(videos):
        t = html.escape(titulo)
        out.append(
            f'        <button class="recorte" type="button" style="--g:{giros[i % len(giros)]}" data-examinar data-titulo="{t}" data-nota="Vídeo-ensayo · Lo que no te cuentan" data-href="https://www.youtube.com/watch?v={vid}" data-boton="verlo en YouTube ↗" aria-label="Examinar el vídeo: {t}">\n'
            f'          <span class="recorte__celo" aria-hidden="true"></span>\n'
            f'          <span data-ex-fig><img src="{miniatura(vid)}" alt="" width="480" height="270" loading="lazy"></span>\n'
            f'          <span class="recorte__t">{t}</span>\n'
            f'        </button>\n')
    return '\n' + ''.join(out)


def poner(texto, marca, contenido):
    patron = re.compile(rf'(<!-- {marca}:INICIO -->).*?(<!-- {marca}:FIN -->)', re.S)
    if not patron.search(texto):
        print(f'No encuentro el bloque {marca} en index.html.')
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

try:
    eps = lista(LISTA_100K)
    if eps:
        ultimo = max(eps, key=lambda v: v[2])
        pag = poner(pag, 'EPISODIO', bloque_episodio(ultimo))
        stats['ultimo_episodio'] = {'id': ultimo[0], 'titulo': ultimo[1]}
        print('Último episodio:', ultimo[0])
except Exception as e:
    print(f'No he podido leer la lista Operación 100k ({e}); dejo lo que hay.')

usados = set()
try:
    ensayos = lista(LISTA_ENSAYOS)[:MAX_ENSAYOS]
    if ensayos:
        pag = poner(pag, 'VIDEOS', bloque_ensayos(ensayos))
        stats['ensayos'] = [{'id': v, 'titulo': t} for v, t, _ in ensayos]
        print('Vídeo-ensayos:', ', '.join(v for v, _, _ in ensayos))
except Exception as e:
    print(f'No he podido leer la lista Lo Que No Te Cuentan ({e}); dejo lo que hay.')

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
