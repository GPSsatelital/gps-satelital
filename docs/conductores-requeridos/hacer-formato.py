"""
Formato en blanco «Conductores requeridos» (pedido del dueño, 5-nov-2026).

Ocho fichas por hoja carta acostada, para imprimir y llenar a mano, o para escribir en el
computador antes de imprimir. Cada ficha lleva la placa en un recuadro amarillo grande (lo que
se tiene que quedar grabado), el conductor, el motivo para marcar con X, qué hacer cuando llegue,
a quién avisar, la fecha y «Resuelto el». Cuando se resuelve, se escribe la fecha y se tacha la
ficha con una raya.

El formato vacío no lleva datos de clientes. Una hoja llena NO va al repositorio.

Uso, desde esta carpeta:
    python hacer-formato.py            crea conductores-requeridos.xlsx
    python hacer-formato.py --pdf      además saca conductores-requeridos.pdf con el Excel de
                                       este computador, así que el PDF es lo mismo que imprime Excel
    python hacer-formato.py --salida OTRA-RUTA.xlsx --pdf
"""
import argparse
import subprocess
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.properties import PageSetupProperties

FUENTE = "Arial"
AMARILLO_PLACA = "FFD100"  # el mismo amarillo de <Placa> en la app y de las etiquetas de bodega
NEGRO_PLACA = "111111"
TINTA = "0F172A"
ETIQUETA = "475569"
RENGLON = "64748B"
USO_INTERNO = "92400E"

FICHAS_POR_FILA = 4
FILAS_DE_FICHAS = 2

# Medidas en puntos. Excel guarda el ancho de columna en caracteres de la fuente Normal
# (Calibri 11 = 7 px por carácter); se redondea a píxeles enteros para que la hoja salga igual
# en pantalla y en papel.
# Columnas de una ficha: borde, casilla, «GPS», hueco, casilla, «Pago pendiente» en tres partes
# (la del medio es el hueco entre «Fecha» y «Resuelto el»), hueco, casilla, «Otro», borde.
COLUMNAS_FICHA = [6, 12, 24, 5.25, 12, 23.25, 5.25, 39, 5.25, 12, 24, 6]
SEPARACION = 14.25
# Filas de una ficha: borde, placa, hueco, «Conductor» y su renglón, hueco, «Motivo» y casillas,
# hueco, «Qué hacer cuando llegue» y dos renglones, hueco, «Avisar a» y su renglón, hueco,
# «Fecha / Resuelto el» y sus renglones, borde.
FILAS_FICHA = [5.25, 66, 6.75, 12, 18, 3.75, 12, 12, 5.25, 12, 18, 18, 3.75, 12, 18, 3.75, 12, 18, 6]
ALTO_TITULO = 22.5
ESPACIO_TITULO = 4.5
ESPACIO_ENTRE_FILAS = 9


def ancho_excel(puntos):
    return round(puntos / 0.75) / 7


def ficha(ws, fila0, col0):
    def celda(i, j):
        return ws.cell(row=fila0 + i, column=col0 + j)

    def unir(i, j1, j2, texto=None, fuente=None, alineacion=None, borde=None, relleno=None):
        # El estilo va en la primera celda ANTES de unir: openpyxl copia sus bordes a las orillas.
        c = celda(i, j1)
        if texto is None:
            c.number_format = "@"  # lo que se escriba queda como texto: «05/11» no se vuelve fecha
        else:
            c.value = texto
        if fuente:
            c.font = fuente
        if alineacion:
            c.alignment = alineacion
        if borde:
            c.border = borde
        if relleno:
            c.fill = relleno
        if j2 > j1:
            ws.merge_cells(start_row=fila0 + i, start_column=col0 + j1,
                           end_row=fila0 + i, end_column=col0 + j2)

    ultima_fila = len(FILAS_FICHA) - 1
    ultima_col = len(COLUMNAS_FICHA) - 1
    contorno = Side(style="medium", color=TINTA)
    for i in range(len(FILAS_FICHA)):
        for j in range(len(COLUMNAS_FICHA)):
            lados = {}
            if i == 0:
                lados["top"] = contorno
            if i == ultima_fila:
                lados["bottom"] = contorno
            if j == 0:
                lados["left"] = contorno
            if j == ultima_col:
                lados["right"] = contorno
            if lados:
                celda(i, j).border = Border(**lados)

    etiqueta = Font(name=FUENTE, size=9, color=ETIQUETA)
    escrito = Font(name=FUENTE, size=11, color=TINTA)
    abajo = Alignment(horizontal="left", vertical="bottom")
    abajo_encoge = Alignment(horizontal="left", vertical="bottom", shrink_to_fit=True)
    renglon = Border(bottom=Side(style="thin", color=RENGLON))
    placa = Side(style="thick", color=NEGRO_PLACA)
    casilla = Side(style="thin", color=TINTA)

    unir(1, 1, 10,
         fuente=Font(name=FUENTE, size=36, bold=True, color=NEGRO_PLACA),
         alineacion=Alignment(horizontal="center", vertical="center", shrink_to_fit=True),
         borde=Border(top=placa, bottom=placa, left=placa, right=placa),
         relleno=PatternFill("solid", fgColor=AMARILLO_PLACA))

    unir(3, 1, 10, "Conductor", etiqueta, abajo)
    unir(4, 1, 10, fuente=escrito, alineacion=abajo_encoge, borde=renglon)

    unir(6, 1, 10, "Motivo (marque con X)", etiqueta, abajo)
    for j in (1, 4, 9):
        c = celda(7, j)
        c.border = Border(top=casilla, bottom=casilla, left=casilla, right=casilla)
        c.font = Font(name=FUENTE, size=10, bold=True, color=TINTA)
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.number_format = "@"
    opcion = Font(name=FUENTE, size=9, color=TINTA)
    al_lado = Alignment(horizontal="left", vertical="center")
    unir(7, 2, 2, "GPS", opcion, al_lado)
    unir(7, 5, 7, "Pago pendiente", opcion, al_lado)
    unir(7, 10, 10, "Otro", opcion, al_lado)

    unir(9, 1, 10, "Qué hacer cuando llegue", etiqueta, abajo)
    unir(10, 1, 10, fuente=escrito, alineacion=abajo, borde=renglon)
    unir(11, 1, 10, fuente=escrito, alineacion=abajo, borde=renglon)

    unir(13, 1, 10, "Avisar a", etiqueta, abajo)
    unir(14, 1, 10, fuente=escrito, alineacion=abajo_encoge, borde=renglon)

    unir(16, 1, 5, "Fecha", etiqueta, abajo)
    unir(16, 7, 10, "Resuelto el", etiqueta, abajo)
    unir(17, 1, 5, fuente=escrito, alineacion=abajo_encoge, borde=renglon)
    unir(17, 7, 10, fuente=escrito, alineacion=abajo_encoge, borde=renglon)


def construir(salida):
    wb = Workbook()
    ws = wb.active
    ws.title = "Conductores requeridos"
    wb.properties.title = "Conductores requeridos"
    wb.properties.creator = "MotoGestión"

    cols_ficha = len(COLUMNAS_FICHA)
    total_cols = FICHAS_POR_FILA * cols_ficha + (FICHAS_POR_FILA - 1)
    for k in range(FICHAS_POR_FILA):
        inicio = 1 + k * (cols_ficha + 1)
        for j, puntos in enumerate(COLUMNAS_FICHA):
            ws.column_dimensions[get_column_letter(inicio + j)].width = ancho_excel(puntos)
        if k < FICHAS_POR_FILA - 1:
            ws.column_dimensions[get_column_letter(inicio + cols_ficha)].width = ancho_excel(SEPARACION)

    ws.row_dimensions[1].height = ALTO_TITULO
    ws.row_dimensions[2].height = ESPACIO_TITULO
    fila = 3
    inicios = []
    for r in range(FILAS_DE_FICHAS):
        inicios.append(fila)
        for i, alto in enumerate(FILAS_FICHA):
            ws.row_dimensions[fila + i].height = alto
        fila += len(FILAS_FICHA)
        if r < FILAS_DE_FICHAS - 1:
            ws.row_dimensions[fila].height = ESPACIO_ENTRE_FILAS
            fila += 1
    ultima_fila = fila - 1

    mitad = total_cols // 2
    titulo = ws.cell(row=1, column=1, value="Conductores requeridos")
    titulo.font = Font(name=FUENTE, size=15, bold=True, color=TINTA)
    titulo.alignment = Alignment(horizontal="left", vertical="bottom")
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=mitad)
    aviso = ws.cell(row=1, column=mitad + 1, value="Uso interno: no se muestra ni se entrega a clientes")
    aviso.font = Font(name=FUENTE, size=9, bold=True, color=USO_INTERNO)
    aviso.alignment = Alignment(horizontal="right", vertical="bottom")
    ws.merge_cells(start_row=1, start_column=mitad + 1, end_row=1, end_column=total_cols)

    for fila0 in inicios:
        for k in range(FICHAS_POR_FILA):
            ficha(ws, fila0, 1 + k * (cols_ficha + 1))

    ws.sheet_view.showGridLines = False
    ws.sheet_view.zoomScale = 100
    primera_placa = f"{get_column_letter(2)}{inicios[0] + 1}"
    ws.sheet_view.selection[0].activeCell = primera_placa
    ws.sheet_view.selection[0].sqref = primera_placa

    ws.page_setup.orientation = "landscape"
    ws.page_setup.paperSize = ws.PAPERSIZE_LETTER
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 1
    ws.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
    ws.page_margins.left = ws.page_margins.right = 0.3
    ws.page_margins.top = ws.page_margins.bottom = 0.3
    ws.page_margins.header = ws.page_margins.footer = 0
    ws.print_options.horizontalCentered = True
    ws.print_options.verticalCentered = True
    ws.print_area = f"A1:{get_column_letter(total_cols)}{ultima_fila}"

    salida.parent.mkdir(parents=True, exist_ok=True)
    wb.save(salida)


def exportar_pdf(xlsx, pdf):
    script = (
        "$ErrorActionPreference = 'Stop'; "
        "$xl = New-Object -ComObject Excel.Application; "
        "$xl.Visible = $false; $xl.DisplayAlerts = $false; "
        "try { "
        f"$wb = $xl.Workbooks.Open('{xlsx}', 0, $true); "
        f"$wb.ExportAsFixedFormat(0, '{pdf}'); "
        "$wb.Close($false) "
        "} finally { $xl.Quit(); [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($xl) }"
    )
    subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", script],
                   check=True, timeout=180)


def main():
    p = argparse.ArgumentParser(description="Formato en blanco Conductores requeridos")
    p.add_argument("--salida", type=Path,
                   default=Path(__file__).with_name("conductores-requeridos.xlsx"))
    p.add_argument("--pdf", action="store_true")
    a = p.parse_args()
    salida = a.salida.resolve()
    construir(salida)
    print("Excel:", salida)
    if a.pdf:
        pdf = salida.with_suffix(".pdf")
        exportar_pdf(salida, pdf)
        print("PDF:", pdf)


if __name__ == "__main__":
    main()
