"""Aviso para pegar en la oficina: desde el lunes 9 de noviembre de 2026, el único número
autorizado para la atención de los clientes es el de la línea oficial (la de ZALA).
5 variantes, hoja carta (215,9 x 279,4 mm), a color. Pedido del dueño el 5-nov-2026.

Lo que dice cada aviso lo decidió el dueño, pregunta por pregunta:
- el número 301 905 8986 (lo dio él; no estaba escrito en ningún documento);
- no se nombra a ZALA: dice «Línea oficial de atención de Club Moteros»;
- «Solo mensajes de WhatsApp. No recibe llamadas.»;
- el horario: lunes a viernes 8 a 12 y 2 a 5; sábados 8 a 12 y 1 a 3;
- un código QR que abre el chat (lo arma qr.py, sin librerías).
El dueño escogió la 3 (calendario) con la placa de la 1: es la que se imprime.

Uso:
  python hacer-avisos.py             -> aviso-1-placa.html ... aviso-5-senal.html al lado de este archivo
  python hacer-avisos.py --capturas  -> además, una imagen de cada aviso en %TEMP%\\avisos (para revisar)
  python hacer-avisos.py --pdf       -> además, los 5 PDF en Escritorio\\Avisos ZALA
  python hacer-avisos.py --pdf 3     -> solo el PDF de la variante 3 (sirve igual con --capturas)
"""
import html
import os
import subprocess
import sys
import tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from qr import QR  # noqa: E402
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
ESCRITORIO = os.path.join(os.path.expanduser("~"), "Desktop", "Avisos ZALA")
REVISION = os.path.join(tempfile.gettempdir(), "avisos")

NUMERO = "301 905 8986"
ENLACE = "https://wa.me/573019058986"
FECHA_A = "A partir del lunes"
FECHA_B = "9 de noviembre de 2026,"
FRASE = "el único número autorizado para la atención de nuestros clientes es:"
LINEA = "Línea oficial de atención de Club Moteros"
HORARIO = [
    ("Lunes a viernes", "8:00 a. m. a 12:00 m.", "2:00 p. m. a 5:00 p. m."),
    ("Sábados", "8:00 a. m. a 12:00 m.", "1:00 p. m. a 3:00 p. m."),
]
QR_TEXTO = "Escanee este código con la cámara de su celular para escribirnos."

# Colores: la placa de la app (src/components/Placa.tsx), la tinta de la app (--ink) y la marca
# de las tarjetas de los supervisores (MOTEROS en verde).
AMARILLO, NEGRO = "#FFD100", "#111111"
AZUL = "#13294B"
TINTA = "#0F172A"
GRIS = "#334155"
VERDE_MARCA = "#2F8A12"

_qr = QR(ENLACE, "Q")
assert _qr.leer_de_vuelta()[2] == ENLACE
LADO_QR = _qr.lado + 8  # 4 módulos de margen blanco a cada lado: sin eso el celular no lo lee
QR_SVG = (f'<svg class="qr" viewBox="0 0 {LADO_QR} {LADO_QR}" shape-rendering="crispEdges" '
          f'role="img" aria-label="Código QR que abre el chat de WhatsApp {NUMERO}">'
          f'<rect width="{LADO_QR}" height="{LADO_QR}" fill="#fff"/>'
          f'<path d="{_qr.svg_ruta()}" fill="{NEGRO}"/></svg>')

# Íconos lucide (los mismos de la app: motogestion/node_modules/lucide-react, licencia ISC).
LUCIDE = {
    "phone-off": '<path d="M10.1 13.9a14 14 0 0 0 3.732 2.668 1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2 18 18 0 0 1-12.728-5.272"/><path d="M22 2 2 22"/><path d="M4.76 13.582A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 .244.473"/>',
    "clock": '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    "megaphone": '<path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 6v8"/>',
    "shield-check": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
}


def ico(nombre, clase=""):
    return f'<svg class="ico {clase}" viewBox="0 0 24 24" aria-hidden="true">{LUCIDE[nombre]}</svg>'


# El ícono de WhatsApp es el mismo de las tarjetas de los supervisores (docs/tarjetas).
WA = ('<svg class="wa" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#25D366"/>'
      '<path d="M16 6.6a9.4 9.4 0 0 0-8.1 14.2L6.6 25.4l4.7-1.2A9.4 9.4 0 1 0 16 6.6z" fill="none" stroke="#fff" stroke-width="1.9" stroke-linejoin="round"/>'
      '<path d="M12.7 10.9c.3-.6.6-.6.9-.6h.7c.2 0 .5 0 .7.5l1 2.3c.1.3.1.5-.1.7l-.6.8c-.2.2-.3.4-.1.7.6 1 1.4 1.9 2.4 2.5.3.2.5.1.7-.1l.8-.9c.2-.3.5-.2.7-.1l2.2 1c.3.1.5.3.5.5 0 .7-.3 1.5-.9 1.9-.6.5-1.6.7-2.7.4-1.6-.5-3.2-1.4-4.6-2.9-1.2-1.3-2.1-2.7-2.4-4.2-.2-1 .1-1.9.4-2.5z" fill="#fff"/></svg>')

MARCA = '<div class="marca">CLUB <b>MOTEROS</b><span>CARTAGENA</span></div>'
NUM = f'<span class="num">{NUMERO}</span>'
SOLO = f'{ico("phone-off")}<span><b>Solo mensajes de WhatsApp.</b> No recibe llamadas.</span>'


def horario():
    filas = "".join(
        f'<div class="h-fila"><b>{d}</b><span><i>{html.escape(a)}</i><i>{html.escape(b)}</i></span></div>'
        for d, a, b in HORARIO)
    return f'<div class="horario"><div class="h-tit">{ico("clock")}HORARIO DE ATENCIÓN</div>{filas}</div>'


def qrbox():
    return f'<div class="qrbox">{QR_SVG}<p>{QR_TEXTO}</p></div>'


def pie():
    return f'<div class="pie">{horario()}{qrbox()}</div>'


# ── Las 5 variantes ───────────────────────────────────────────────────────────────────────────

def v1():  # La placa: el número dentro de una placa amarilla, la firma de la marca
    return f"""<section class="hoja v1">
  <header class="cab">{MARCA}<div class="kicker">AVISO IMPORTANTE</div></header>
  <div class="fecha"><small>{FECHA_A}</small>{FECHA_B}</div>
  <p class="frase">{FRASE}</p>
  <div class="placa">
    <i class="tornillo"></i><i class="tornillo der"></i>
    <div class="placa-sup">{WA}WHATSAPP</div>
    {NUM}
    <div class="placa-inf">LÍNEA OFICIAL DE ATENCIÓN</div>
  </div>
  <div class="solo">{SOLO}</div>
  {pie()}
</section>"""


def v2():  # Institucional: franja azul con el aviso, el número grande en blanco
    return f"""<section class="hoja v2">
  <header class="cab">{MARCA}</header>
  <div class="banda">
    <div class="kicker">{ico("megaphone")}AVISO IMPORTANTE</div>
    <div class="fecha">{FECHA_A}<br>{FECHA_B}</div>
    <p class="frase">{FRASE}</p>
  </div>
  <div class="numero">{WA}{NUM}</div>
  <div class="barra"></div>
  <div class="linea">{ico("shield-check")}{LINEA}</div>
  <div class="solo">{SOLO}</div>
  {pie()}
</section>"""


def v3():  # Calendario: la fecha como hoja de calendario y el número en la placa de la 1 (pedido del dueño, 5-nov).
    # Sin la frase «Línea oficial...» debajo de la placa, como en la 1: la placa ya la dice.
    return f"""<section class="hoja v3">
  <header class="cab">{MARCA}<div class="kicker">AVISO IMPORTANTE</div></header>
  <div class="arriba">
    <div class="cal">
      <i class="anillo"></i><i class="anillo der"></i>
      <div class="cal-sup">NOVIEMBRE 2026</div>
      <div class="cal-dia">9</div>
      <div class="cal-sem">LUNES</div>
    </div>
    <div class="texto">
      <div class="fecha">{FECHA_A} 9 de noviembre de 2026,</div>
      <p class="frase">{FRASE}</p>
    </div>
  </div>
  <div class="placa">
    <i class="tornillo"></i><i class="tornillo der"></i>
    <div class="placa-sup">{WA}WHATSAPP</div>
    {NUM}
    <div class="placa-inf">LÍNEA OFICIAL DE ATENCIÓN</div>
  </div>
  <div class="solo">{SOLO}</div>
  {pie()}
</section>"""


def _franjas(id_):
    return (f'<svg class="franjas" aria-hidden="true"><defs><pattern id="{id_}" width="12" height="12" '
            f'patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="{AMARILLO}"/>'
            f'<rect width="6" height="12" fill="{AZUL}"/></pattern></defs>'
            f'<rect width="100%" height="100%" fill="url(#{id_})"/></svg>')


def v4():  # Cinta de aviso: franjas amarillo y azul arriba y abajo, todo centrado
    return f"""<section class="hoja v4">
  <div class="cinta">{_franjas("fr-arriba")}</div>
  <header class="cab">{MARCA}</header>
  <div class="aviso">AVISO IMPORTANTE</div>
  <div class="fecha">{FECHA_A} 9 de noviembre de 2026,</div>
  <p class="frase">{FRASE}</p>
  <div class="numero">{WA}{NUM}</div>
  <div class="linea">{LINEA}</div>
  <div class="solo">{SOLO}</div>
  {pie()}
  <div class="cinta">{_franjas("fr-abajo")}</div>
</section>"""


def v5():  # Señal vial: el aviso como una señal de tránsito informativa azul
    return f"""<section class="hoja v5">
  <div class="senal">
    <div class="fila-sup"><div class="chip">{MARCA}</div><div class="kicker">AVISO IMPORTANTE</div></div>
    <div class="fecha">{FECHA_A}<br>{FECHA_B}</div>
    <p class="frase">{FRASE}</p>
    <div class="wa-fila">{WA}WHATSAPP</div>
    {NUM}
    <div class="solo">{SOLO}</div>
    {pie()}
  </div>
</section>"""


VARIANTES = [
    ("1-placa", "1 - La placa", v1),
    ("2-institucional", "2 - Institucional", v2),
    ("3-calendario", "3 - Calendario", v3),
    ("4-cinta", "4 - Cinta de aviso", v4),
    ("5-senal", "5 - Señal vial", v5),
]

CSS = f"""
@page {{ size: 215.9mm 279.4mm; margin: 0; }}
* {{ box-sizing: border-box; }}
html, body {{ margin: 0; padding: 0; }}
body {{ font-family: "Segoe UI", Arial, sans-serif; color: {TINTA};
       -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
p {{ margin: 0; }}
.hoja {{ width: 215.9mm; height: 279.4mm; padding: 10mm; position: relative; overflow: hidden;
         display: flex; flex-direction: column; background: #fff; break-after: page; }}
.hoja:last-child {{ break-after: auto; }}

.marca {{ font: italic 700 21pt Bahnschrift, Arial, sans-serif; letter-spacing: .5pt; line-height: 1;
          color: #121212; white-space: nowrap; }}
.marca b {{ color: {VERDE_MARCA}; }}
.marca span {{ display: block; font: normal 400 10.5pt Bahnschrift, Arial, sans-serif; letter-spacing: 5pt;
               color: #475569; margin-top: 1.6mm; }}
.num {{ display: block; font-family: Bahnschrift, "Arial Narrow", Arial, sans-serif; font-weight: 700;
        font-stretch: 87.5%; white-space: nowrap; line-height: 1; font-variant-numeric: tabular-nums; }}
.ico {{ width: 1em; height: 1em; flex: none; fill: none; stroke: currentColor; stroke-width: 2.2;
        stroke-linecap: round; stroke-linejoin: round; }}
.wa {{ flex: none; display: block; }}
.cab {{ display: flex; justify-content: space-between; align-items: center; }}
.kicker {{ display: inline-flex; align-items: center; gap: 2mm; font: 700 13pt Bahnschrift, Arial, sans-serif;
           letter-spacing: 1.8pt; white-space: nowrap; }}
.fecha {{ font-family: Bahnschrift, Arial, sans-serif; font-weight: 700; line-height: 1.08; }}
.frase {{ font-size: 19pt; line-height: 1.3; color: {GRIS}; text-wrap: balance; }}
.solo {{ display: flex; align-items: center; justify-content: center; gap: 2.5mm; font-size: 16pt; color: {TINTA}; }}
.solo .ico {{ width: 7mm; height: 7mm; }}
.linea {{ display: flex; align-items: center; justify-content: center; gap: 2mm; font-size: 15pt; color: {GRIS}; }}
.linea .ico {{ width: 6mm; height: 6mm; color: {AZUL}; }}

.pie {{ margin-top: auto; display: flex; align-items: center; gap: 9mm; padding-top: 7mm;
        border-top: .5mm solid #CBD5E1; }}
.horario {{ flex: 1; min-width: 0; }}
.h-tit {{ display: flex; align-items: center; gap: 2mm; font: 700 13pt Bahnschrift, Arial, sans-serif;
          letter-spacing: 1.5pt; color: {AZUL}; margin-bottom: 3.5mm; }}
.h-tit .ico {{ width: 6.5mm; height: 6.5mm; }}
.h-fila {{ display: grid; grid-template-columns: 41mm minmax(0, 1fr); align-items: baseline; padding: 2.4mm 0;
           border-top: .3mm solid #E2E8F0; font-size: 14pt; line-height: 1.35; }}
.h-fila b {{ color: {TINTA}; font-weight: 700; }}
.h-fila span {{ color: {GRIS}; }}
.h-fila i {{ display: block; font-style: normal; white-space: nowrap; }}
.qrbox {{ width: 52mm; flex: none; text-align: center; }}
.qr {{ display: block; width: 46mm; height: 46mm; margin: 0 auto; }}
.qrbox p {{ font-size: 12pt; line-height: 1.3; color: {GRIS}; margin-top: 1.5mm; }}

/* 1 · La placa */
.v1 .kicker {{ background: {AZUL}; color: #fff; padding: 2.6mm 5mm; border-radius: 1.6mm; }}
.v1 .fecha {{ margin-top: 17mm; font-size: 46pt; color: {AZUL}; }}
.v1 .fecha small {{ display: block; font-size: 27pt; font-weight: 600; margin-bottom: 1.5mm; }}
.v1 .frase {{ margin-top: 4mm; max-width: 176mm; }}
.v1 .placa {{ margin-top: 9mm; position: relative; background: {AMARILLO}; color: {NEGRO};
              border: 2.6mm solid {NEGRO}; border-radius: 8mm; padding: 7.5mm 6mm 8mm;
              display: flex; flex-direction: column; align-items: center; }}
.v1 .placa .num {{ font-size: 98pt; margin: 4.5mm 0 2.5mm; }}
.v1 .placa-sup, .v1 .placa-inf {{ display: flex; align-items: center; gap: 2.5mm;
              font: 700 12pt Bahnschrift, Arial, sans-serif; letter-spacing: 5pt; }}
.v1 .placa-sup .wa {{ width: 7mm; height: 7mm; }}
.v1 .tornillo {{ position: absolute; top: 6.5mm; left: 9mm; width: 4mm; height: 4mm; border-radius: 50%;
                 background: {NEGRO}; opacity: .85; }}
.v1 .tornillo.der {{ left: auto; right: 9mm; }}
.v1 .solo {{ margin-top: 9mm; }}

/* 2 · Institucional */
.v2 .banda {{ margin-top: 7mm; background: {AZUL}; color: #fff; border-radius: 5mm; padding: 11mm 12mm 12mm; }}
.v2 .kicker {{ color: {AMARILLO}; font-size: 14pt; }}
.v2 .kicker .ico {{ width: 7mm; height: 7mm; }}
.v2 .fecha {{ margin-top: 5mm; font-size: 36pt; }}
.v2 .frase {{ margin-top: 4mm; color: #E2E8F0; }}
.v2 .numero {{ margin-top: 11mm; display: flex; align-items: center; justify-content: center; gap: 5mm; color: {AZUL}; }}
.v2 .numero .wa {{ width: 21mm; height: 21mm; margin-bottom: 3.6mm; }}
.v2 .numero .num {{ font-size: 92pt; }}
.v2 .barra {{ width: 74mm; height: 3.6mm; background: {AMARILLO}; border-radius: 2mm; margin: 5.5mm auto 0; }}
.v2 .linea {{ margin-top: 5mm; }}
.v2 .solo {{ margin-top: 2.5mm; }}
.v2 .pie {{ border-top: 0; background: #F1F5F9; border-radius: 4mm; padding: 6mm 7mm; }}
.v2 .h-fila {{ border-top-color: #CBD5E1; }}

/* 3 · Calendario */
.v3 .kicker {{ background: {AMARILLO}; color: {NEGRO}; padding: 2.4mm 4.6mm; border-radius: 1.6mm;
               border: .6mm solid {NEGRO}; }}
.v3 .arriba {{ margin-top: 10mm; display: flex; align-items: center; gap: 10mm; }}
.v3 .cal {{ position: relative; flex: none; width: 64mm; border: .8mm solid {AZUL}; border-radius: 5mm;
            text-align: center; color: {AZUL}; }}
.v3 .cal-sup {{ background: {AZUL}; color: #fff; font: 700 14pt Bahnschrift, Arial, sans-serif;
                letter-spacing: 1.5pt; padding: 5mm 0 4mm; border-radius: 3.6mm 3.6mm 0 0; }}
.v3 .cal-dia {{ font: 700 98pt Bahnschrift, Arial, sans-serif; line-height: 1; padding-top: 3mm; }}
.v3 .cal-sem {{ font: 700 15pt Bahnschrift, Arial, sans-serif; letter-spacing: 5pt; color: {GRIS};
                padding: 1mm 0 4mm 5pt; }}
.v3 .anillo {{ position: absolute; top: -4mm; left: 15mm; width: 3.4mm; height: 9mm; border-radius: 1.7mm;
               background: #fff; border: .8mm solid {AZUL}; z-index: 2; }}
.v3 .anillo.der {{ left: auto; right: 15mm; }}
.v3 .texto {{ flex: 1; min-width: 0; }}
.v3 .fecha {{ font-size: 30pt; color: {AZUL}; }}
.v3 .frase {{ margin-top: 4mm; }}
/* La placa copia la de la 1; aquí solo pueden cambiar los márgenes, para que todo quepa en la hoja. */
.v3 .placa {{ margin-top: 8mm; position: relative; background: {AMARILLO}; color: {NEGRO};
              border: 2.6mm solid {NEGRO}; border-radius: 8mm; padding: 6.5mm 6mm 7mm;
              display: flex; flex-direction: column; align-items: center; }}
.v3 .placa .num {{ font-size: 98pt; margin: 4.5mm 0 2.5mm; }}
.v3 .placa-sup, .v3 .placa-inf {{ display: flex; align-items: center; gap: 2.5mm;
              font: 700 12pt Bahnschrift, Arial, sans-serif; letter-spacing: 5pt; }}
.v3 .placa-sup .wa {{ width: 7mm; height: 7mm; }}
.v3 .tornillo {{ position: absolute; top: 6.5mm; left: 9mm; width: 4mm; height: 4mm; border-radius: 50%;
                 background: {NEGRO}; opacity: .85; }}
.v3 .tornillo.der {{ left: auto; right: 9mm; }}
.v3 .solo {{ margin-top: 6mm; }}

/* 4 · Cinta de aviso */
.v4 {{ text-align: center; }}
.v4 .cinta {{ height: 14mm; border-radius: 2mm; overflow: hidden; flex: none; }}
.v4 .franjas {{ display: block; width: 100%; height: 100%; }}
.v4 .cab {{ justify-content: center; margin-top: 8mm; }}
.v4 .aviso {{ margin-top: 7mm; font: 700 46pt Bahnschrift, Arial, sans-serif; letter-spacing: 1pt;
              color: {NEGRO}; line-height: 1; }}
.v4 .fecha {{ margin-top: 7mm; font-size: 26pt; color: {AZUL}; }}
.v4 .frase {{ margin: 3mm auto 0; max-width: 170mm; }}
.v4 .numero {{ margin-top: 9mm; display: flex; align-items: center; justify-content: center; gap: 5mm; color: {AZUL}; }}
.v4 .numero .wa {{ width: 20mm; height: 20mm; margin-bottom: 3.6mm; }}
.v4 .numero .num {{ font-size: 92pt; }}
.v4 .linea {{ margin-top: 5mm; }}
.v4 .solo {{ margin-top: 2.5mm; }}
.v4 .pie {{ text-align: left; }}
.v4 .cinta:last-child {{ margin-top: 7mm; }}

/* 5 · Señal vial */
.v5 .senal {{ flex: 1; position: relative; background: {AZUL}; color: #fff; border-radius: 9mm;
              padding: 13mm 12mm 12mm; display: flex; flex-direction: column; }}
.v5 .senal::before {{ content: ""; position: absolute; inset: 3.5mm; border: 1.4mm solid #fff; border-radius: 6.5mm; }}
.v5 .fila-sup {{ position: relative; display: flex; justify-content: space-between; align-items: center; }}
.v5 .chip {{ position: relative; background: #fff; border-radius: 3mm; padding: 3.4mm 5mm 3mm; }}
.v5 .chip .marca {{ font-size: 19pt; }}
.v5 .chip .marca span {{ font-size: 10pt; }}
.v5 .kicker {{ position: relative; background: {AMARILLO}; color: {NEGRO};
               padding: 2.4mm 4.6mm; border-radius: 1.6mm; border: .6mm solid {NEGRO}; font-size: 14pt; }}
.v5 .fecha {{ margin-top: 11mm; font-size: 36pt; }}
.v5 .frase {{ margin-top: 4mm; color: #E2E8F0; }}
.v5 .wa-fila {{ margin-top: 10mm; display: flex; align-items: center; gap: 3mm;
                font: 700 15pt Bahnschrift, Arial, sans-serif; letter-spacing: 4pt; }}
.v5 .wa-fila .wa {{ width: 10mm; height: 10mm; }}
.v5 .senal > .num {{ font-size: 96pt; margin-top: 3mm; }}
.v5 .solo {{ margin-top: 6mm; justify-content: flex-start; color: #fff; }}
.v5 .pie {{ border-top-color: rgba(255,255,255,.35); }}
.v5 .h-tit {{ color: {AMARILLO}; }}
.v5 .h-fila {{ border-top-color: rgba(255,255,255,.25); }}
.v5 .h-fila b {{ color: #fff; }}
.v5 .h-fila span {{ color: #E2E8F0; }}
.v5 .qrbox p {{ color: #E2E8F0; }}
.v5 .qr {{ border-radius: 2mm; }}
"""


def pagina(titulo, cuerpo):
    return (f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>{html.escape(titulo)}</title>'
            f'<style>{CSS}</style></head><body>{cuerpo}</body></html>')


def escribir():
    rutas = []
    for clave, nombre, hacer in VARIANTES:
        ruta = os.path.join(AQUI, f"aviso-{clave}.html")
        with open(ruta, "w", encoding="utf-8") as f:
            f.write(pagina(f"Aviso ZALA {nombre}", hacer()))
        rutas.append((clave, nombre, ruta))
    return rutas


def chrome(*args):
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", *args],
                   check=True, capture_output=True)


if __name__ == "__main__":
    rutas = escribir()
    elegidas = [a for a in sys.argv[1:] if not a.startswith("--")]
    if elegidas:
        rutas = [r for r in rutas if any(r[0].startswith(e) for e in elegidas)]
        if not rutas:
            sys.exit(f"Ninguna variante empieza por {' '.join(elegidas)}: son de la 1 a la 5.")
    os.makedirs(REVISION, exist_ok=True)
    if "--capturas" in sys.argv:
        for clave, _, ruta in rutas:
            chrome("--window-size=816,1056", "--force-device-scale-factor=2",
                   f"--screenshot={os.path.join(REVISION, 'captura-' + clave + '.png')}", "file:///" + ruta.replace("\\", "/"))
    if "--pdf" in sys.argv:
        os.makedirs(ESCRITORIO, exist_ok=True)
        for clave, nombre, ruta in rutas:
            pdf = os.path.join(ESCRITORIO, f"Aviso ZALA {nombre}.pdf")
            chrome("--no-pdf-header-footer", f"--print-to-pdf={pdf}", "file:///" + ruta.replace("\\", "/"))
            print(pdf)
    print("ok", len(rutas), "avisos")
