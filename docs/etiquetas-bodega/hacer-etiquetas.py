"""Etiquetas de bodega de Club Moteros Cartagena: formato EN BLANCO para pegarle a cada moto
que entra a bodega. Se llena a mano: la placa y los datos se escriben, lo demás se marca con X.

No sale de MotoGestión ni lleva datos de nadie: es un formato general (pedido del dueño, 5-nov-2026).

Hoja carta en papel adhesivo, 9 por hoja (3 x 3). Cada etiqueta mide 68,6 x 89,8 mm y se corta
por la línea punteada. El margen de 5 mm es para que ninguna impresora corte el borde.

Uso:  python hacer-etiquetas.py
      escribe etiquetas-bodega.html al lado de este archivo; el PDF se saca con Chrome:
      chrome --headless=new --no-pdf-header-footer --print-to-pdf=<salida.pdf> <etiquetas-bodega.html>
"""
import os

AQUI = os.path.dirname(os.path.abspath(__file__))

GRUPOS = ["COSTA", "PRADERA", "RASTREADOR", "USADAS"]
# En dos columnas: se leen de izquierda a derecha, fila por fila.
MOTIVOS = [
    "Mora (recolección)", "Taller",
    "Entrega voluntaria", "Garantía",
    "Liquidación", "Fiscalía o tránsito",
    "Devuelve prestada", "Moto nueva",
]
LLEGA_CON = ["Llave", "Placa", "Espejos", "Documentos"]
ESTADO = ["Bueno", "Regular", "Malo"]
POR_HOJA = 9


def casilla(texto):
    return f'<span class="op"><i></i>{texto}</span>'


def renglon(*partes):
    """Renglón para escribir. Cada parte es (etiqueta, clase_de_la_linea)."""
    html = ""
    for etiqueta, clase in partes:
        if etiqueta:
            html += f'<span class="k">{etiqueta}</span>'
        html += f'<div class="ln {clase}"></div>'
    return f'<div class="rg">{html}</div>'


ETIQUETA = f"""<div class="et">
  <div class="cab"><div class="marca">CLUB <b>MOTEROS</b></div><div class="tit">MOTO EN BODEGA</div></div>
  <div class="fila-placa">
    <div class="placa"><div class="h">PLACA</div><div class="caja"></div></div>
    <div class="grupo"><div class="h">GRUPO</div>{"".join(casilla(g) for g in GRUPOS)}</div>
  </div>
  <div class="motivo">
    <div class="h">ENTRA POR <span>(marque con X)</span></div>
    <div class="dos">{"".join(casilla(m) for m in MOTIVOS)}</div>
    <div class="rg otro">{casilla("Otro:")}<div class="ln"></div></div>
  </div>
  {renglon(("Cliente", ""))}
  {renglon(("Supervisor", ""))}
  {renglon(("Recibió", ""))}
  {renglon(("Fecha", ""), ("Hora", "hora"), ("Km", "km"))}
  <div class="checks"><span class="k">Llega con</span>{"".join(casilla(x) for x in LLEGA_CON)}</div>
  <div class="checks"><span class="k">Estado</span>{"".join(casilla(x) for x in ESTADO)}</div>
  {renglon(("Observaciones", ""))}
  {renglon(("", ""))}
</div>"""

CSS = """
@page { size: 215.9mm 279.4mm; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: Arial, Helvetica, sans-serif; color: #111;
       -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.hoja { width: 215.9mm; height: 279.4mm; padding: 5mm; display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(3, minmax(0, 1fr)); }
.et { border-right: .3mm dashed #888; border-bottom: .3mm dashed #888; padding: 2.2mm 2.6mm;
      display: flex; flex-direction: column; gap: .8mm; overflow: hidden; min-width: 0; min-height: 0; }
.et:nth-child(3n+1) { border-left: .3mm dashed #888; }
.et:nth-child(-n+3) { border-top: .3mm dashed #888; }
.cab { display: flex; justify-content: space-between; align-items: baseline;
       border-bottom: .5mm solid #111; padding-bottom: .8mm; }
.marca { font: italic 700 7pt Bahnschrift, Arial, sans-serif; letter-spacing: .2pt; }
.marca b { color: #2f8a12; }
.tit { font-weight: 700; font-size: 8.5pt; letter-spacing: .3pt; }
.h { font-size: 5.6pt; font-weight: 700; letter-spacing: .3pt; line-height: 2.4mm; }
.h span { font-weight: 400; letter-spacing: 0; color: #444; }
.fila-placa { display: flex; gap: 2.5mm; }
.placa { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.caja { flex: 1; margin-top: .4mm; min-height: 11mm; background: #FFD100;
        border: .6mm solid #111; border-radius: 1.6mm; }
.grupo { display: flex; flex-direction: column; }
.op { font-size: 6.2pt; white-space: nowrap; line-height: 2.9mm; display: flex; align-items: center; }
.op i { display: inline-block; width: 2.5mm; height: 2.5mm; border: .3mm solid #111;
        border-radius: .4mm; margin-right: 1mm; flex: none; }
.motivo { border: .45mm solid #111; border-radius: 1.2mm; padding: .7mm 1.6mm .9mm; }
.dos { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 1.5mm; }
.rg { display: flex; align-items: flex-end; gap: 1.2mm; height: 5.6mm; flex: none; }
.rg.otro { height: 3.4mm; }
.ln { flex: 1; min-width: 0; height: 100%; border-bottom: .25mm solid #555; }
.ln.hora { flex: 0 0 11mm; }
.ln.km { flex: 0 0 12mm; }
.k { font-size: 6pt; color: #333; white-space: nowrap; line-height: 1; padding-bottom: .5mm; }
.checks { display: flex; align-items: center; flex-wrap: wrap; gap: 0 1.8mm; flex: none; margin-top: .3mm; }
.checks .k { padding-bottom: 0; }
"""

html = f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Etiquetas de bodega - 9 por hoja</title>
<style>{CSS}</style></head>
<body><div class="hoja">
{"".join(ETIQUETA for _ in range(POR_HOJA))}
</div></body></html>
"""

salida = os.path.join(AQUI, "etiquetas-bodega.html")
with open(salida, "w", encoding="utf-8") as f:
    f.write(html)
print(salida)
