"""
La serie "6 meses para vivir de YouTube" en la página de operación 100k.

Lo usan ultimos_videos.py (cada 6 horas, en GitHub) y tools/libro_html.py.
Los capítulos salen solos de la lista de YouTube, por orden de publicación:
el primero es el 00 (el tráiler), el siguiente el 01, etc.
Los que faltan salen como cintas precintadas.
"""
import datetime, html

NOMBRE = '6 meses para vivir de YouTube'
LISTA_URL = 'https://www.youtube.com/playlist?list=PLbvkdogCOEXg'
CAPITULOS = 6          # del 01 al 06, uno por mes
DIAS_NUEVO = 21        # cuánto tiempo lleva puesto "nuevo" el último capítulo
MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

# Lo que dice cada cinta precintada al tocarla. Se pueden cambiar cuando quieras.
FRASES = {
    1: 'todavía no. este mes lo estoy viviendo ahora.',
    6: 'la última cinta. aquí se sabe si lo consigo.',
}
FRASE = 'todavía no. ni yo sé qué pasa aquí.'

CANDADO = '<svg viewBox="0 0 24 24"><path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="5" y="11" width="14" height="9.5" rx="2" fill="currentColor"/></svg>'
DESVIOS = ['1%', '4%', '0%', '3%', '1%', '4%', '2%']                              # cuánto se descoloca cada cinta en la pila
COLORES = ['#B08A5B', '#8C2F2A', '#C9A24B', '#6E7B5A', '#A65F45', '#5E5A73', '#B08A5B']  # la raya de cada etiqueta

CINTA = ('<svg viewBox="0 0 96 60" aria-hidden="true"><rect x="1" y="1" width="94" height="58" rx="4" fill="#1B1614"/>'
         '<rect x="1.8" y="1.8" width="92.4" height="56.4" rx="3.4" fill="none" stroke="#4A3F38"/>'
         '<rect x="14" y="9" width="68" height="16" rx="1.5" fill="#EADFCB"/><path d="M14 21h68" stroke="#B08A5B" stroke-width="1.6"/>'
         '<rect x="20" y="31" width="56" height="19" rx="9.5" fill="#2F2722"/>'
         '<g fill="#EADFCB"><circle cx="31" cy="40.5" r="6.2"/><circle cx="65" cy="40.5" r="6.2"/></g>'
         '<g fill="#1B1614"><circle cx="31" cy="40.5" r="2.4"/><circle cx="65" cy="40.5" r="2.4"/></g>'
         '<text x="48" y="19.4" text-anchor="middle" font-family="Reenie Beanie, cursive" font-size="15" fill="#231D19">{n}</text></svg>')


def miles(n):
    return f'{n:,}'.replace(',', '.')


def bloque_serie(caps, hoy):
    """caps: [{'id', 'titulo', 'fecha' (AAAA-MM-DD), 'subs'}], del más antiguo al más nuevo."""
    e = html.escape

    def datos(k, c):
        a, m, _ = (int(x) for x in c['fecha'].split('-'))
        nota = f'{MESES[m - 1]} de {a}' + (f' · íbamos por {miles(c["subs"])}' if c.get('subs') else '')
        return (f'data-examinar data-et="cap {k:02d}{" · el tráiler" if k == 0 else ""}" data-titulo="{e(c["titulo"])}" data-nota="{nota}" '
                f'data-href="https://www.youtube.com/watch?v={c["id"]}" data-boton="ver el capítulo ↗"')

    k = len(caps) - 1
    u = caps[k]
    nuevo = (hoy - datetime.date.fromisoformat(u['fecha'])).days <= DIAS_NUEVO
    out = [f'\n      <p class="serie__t">la serie: <em>{NOMBRE}</em></p>',
           f'      <button class="cap" type="button" {datos(k, u)} aria-label="Abrir el capítulo {k:02d}: {e(u["titulo"])}">',
           f'        <span class="cap__img" data-ex-fig><img src="yt-{u["id"]}.webp" alt="" width="480" height="270" loading="lazy"></span>',
           f'        <span class="cap__txt"><b>cap {k:02d}</b><span>{e(u["titulo"])}</span>{"<i>nuevo</i>" if nuevo else ""}</span>',
           '      </button>',
           '      <div class="cintas">']
    # la pila: las demás cintas, vistas de canto (el capítulo destacado no se repite)
    for n in range(max(CAPITULOS + 1, len(caps))):
        if n == k:
            continue
        forma = f'style="--x:{DESVIOS[n % len(DESVIOS)]};--c:{COLORES[n % len(COLORES)]}"'
        if n < len(caps):
            c = caps[n]
            out.append(f'        <button class="cinta vista" type="button" {forma} {datos(n, c)} aria-label="Capítulo {n:02d}, ya disponible: {e(c["titulo"])}">'
                       f'<span data-ex-fig hidden><img src="yt-{c["id"]}.webp" alt="" width="480" height="270" loading="lazy"></span>'
                       f'<span class="cinta__et"><b>{n:02d}</b><span>{"el tráiler" if n == 0 else e(c["titulo"])}</span></span><span class="cinta__i" aria-hidden="true">▶</span></button>')
        else:
            sig = n == len(caps)
            texto = 'próximamente' if sig else f'mes {n}' + (' · ¿100k?' if n == CAPITULOS else '')
            out.append(f'        <button class="cinta{" siguiente" if sig else ""}" type="button" {forma} data-cinta="{n:02d}" data-frase="{e(FRASES.get(n, FRASE))}" aria-label="Capítulo {n:02d}, todavía bloqueado">'
                       f'<span hidden>{CINTA.format(n=f"{n:02d}")}</span>'
                       f'<span class="cinta__et"><b>{n:02d}</b><span>{texto}</span></span><span class="cinta__i" aria-hidden="true">{CANDADO}</span></button>')
    out.append('      </div>\n      ')
    return '\n'.join(out)


def filas_rapida(caps):
    filas = ''.join(f'\n        <li><b>cap {n:02d}</b> <a href="https://www.youtube.com/watch?v={c["id"]}" target="_blank" rel="noopener">{html.escape(c["titulo"])} ↗</a></li>'
                    for n, c in enumerate(caps))
    if len(caps) <= CAPITULOS:
        filas += f'\n        <li><b>cap {len(caps):02d}</b> próximamente</li>'
    return filas + '\n        '
