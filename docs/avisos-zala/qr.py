"""Código QR sin librerías (modo byte, versiones 1 a 6, niveles L, M, Q y H).

Existe porque en este equipo no hay ninguna librería de QR instalada (ni qrcode, ni segno).
Sigue la norma ISO/IEC 18004 con el mismo método de la librería de Nayuki (qrcodegen, MIT).

    python qr.py      -> corre las pruebas y escribe la ruta SVG del QR del aviso

Pruebas: los códigos de corrección del ejemplo clásico «HELLO WORLD» 1-M, la tabla oficial de
la información de formato, y una lectura de vuelta (se lee el cuadro módulo por módulo, se quita
la máscara, se revisa cada bloque con Reed-Solomon y se recupera el texto). La prueba que manda
es escanearlo con un celular.
"""
import collections

ECC_POR_BLOQUE = {  # índice = versión (0 no existe)
    "L": (None, 7, 10, 15, 20, 26, 18),
    "M": (None, 10, 16, 26, 18, 24, 16),
    "Q": (None, 13, 22, 18, 26, 18, 24),
    "H": (None, 17, 28, 22, 16, 22, 28),
}
BLOQUES = {
    "L": (None, 1, 1, 1, 1, 1, 2),
    "M": (None, 1, 1, 1, 2, 2, 4),
    "Q": (None, 1, 1, 2, 2, 4, 4),
    "H": (None, 1, 1, 2, 4, 4, 4),
}
BITS_FORMATO = {"L": 1, "M": 0, "Q": 3, "H": 2}
MASCARAS = (
    lambda x, y: (x + y) % 2,
    lambda x, y: y % 2,
    lambda x, y: x % 3,
    lambda x, y: (x + y) % 3,
    lambda x, y: (x // 3 + y // 2) % 2,
    lambda x, y: x * y % 2 + x * y % 3,
    lambda x, y: (x * y % 2 + x * y % 3) % 2,
    lambda x, y: ((x + y) % 2 + x * y % 3) % 2,
)


def _bit(x, i):
    return (x >> i) & 1 != 0


def _rs_mult(x, y):
    z = 0
    for i in reversed(range(8)):
        z = (z << 1) ^ ((z >> 7) * 0x11D)
        z ^= ((y >> i) & 1) * x
    return z


def _rs_divisor(grado):
    res = [0] * (grado - 1) + [1]
    raiz = 1
    for _ in range(grado):
        for j in range(grado):
            res[j] = _rs_mult(res[j], raiz)
            if j + 1 < grado:
                res[j] ^= res[j + 1]
        raiz = _rs_mult(raiz, 0x02)
    return res


def _rs_resto(datos, divisor):
    res = [0] * len(divisor)
    for b in datos:
        factor = b ^ res.pop(0)
        res.append(0)
        for i, coef in enumerate(divisor):
            res[i] ^= _rs_mult(coef, factor)
    return res


def _modulos_crudos(ver):
    r = (16 * ver + 128) * ver + 64
    if ver >= 2:
        n = ver // 7 + 2
        r -= (25 * n - 10) * n - 55
    return r


def _palabras_datos(ver, nivel):
    return _modulos_crudos(ver) // 8 - ECC_POR_BLOQUE[nivel][ver] * BLOQUES[nivel][ver]


def _formato(nivel, mascara):
    dato = BITS_FORMATO[nivel] << 3 | mascara
    rem = dato
    for _ in range(10):
        rem = (rem << 1) ^ ((rem >> 9) * 0x537)
    return (dato << 10 | rem) ^ 0x5412


class QR:
    def __init__(self, texto, nivel="Q", mascara=None):
        datos = texto.encode("utf-8")
        for ver in range(1, 7):
            if 4 + 8 + 8 * len(datos) <= _palabras_datos(ver, nivel) * 8:
                break
        else:
            raise ValueError("El texto no cabe en un QR de versión 6")
        if len(datos) > 255:
            raise ValueError("Texto demasiado largo")
        self.version, self.nivel, self.lado = ver, nivel, ver * 4 + 17
        bits = [_bit(0x4, i) for i in reversed(range(4))]
        bits += [_bit(len(datos), i) for i in reversed(range(8))]
        for b in datos:
            bits += [_bit(b, i) for i in reversed(range(8))]
        cap = _palabras_datos(ver, nivel) * 8
        bits += [False] * min(4, cap - len(bits))
        bits += [False] * (-len(bits) % 8)
        relleno = 0
        while len(bits) < cap:
            p = (0xEC, 0x11)[relleno % 2]
            bits += [_bit(p, i) for i in reversed(range(8))]
            relleno += 1
        palabras = [0] * (len(bits) // 8)
        for i, b in enumerate(bits):
            palabras[i >> 3] |= int(b) << (7 - (i & 7))
        self.palabras_datos = palabras
        n = self.lado
        self.m = [[False] * n for _ in range(n)]
        self.fn = [[False] * n for _ in range(n)]
        self._patrones()
        self._colocar(self._intercalar(palabras))
        if mascara is None:
            mejor = None
            for k in range(8):
                self._aplicar(k)
                self._dibujar_formato(k)
                p = self._penalidad()
                if mejor is None or p < mejor[0]:
                    mejor = (p, k)
                self._aplicar(k)
            mascara = mejor[1]
        self._aplicar(mascara)
        self._dibujar_formato(mascara)
        self.mascara = mascara

    def _fijo(self, x, y, oscuro):
        self.m[y][x] = oscuro
        self.fn[y][x] = True

    def _alineacion(self):
        if self.version == 1:
            return []
        n = self.version // 7 + 2
        paso = (self.version * 8 + n * 3 + 5) // (n * 4 - 4) * 2
        return list(reversed([self.lado - 7 - i * paso for i in range(n - 1)] + [6]))

    def _patrones(self):
        n = self.lado
        for i in range(n):
            self._fijo(6, i, i % 2 == 0)
            self._fijo(i, 6, i % 2 == 0)
        for cx, cy in ((3, 3), (n - 4, 3), (3, n - 4)):
            for dy in range(-4, 5):
                for dx in range(-4, 5):
                    x, y = cx + dx, cy + dy
                    if 0 <= x < n and 0 <= y < n:
                        self._fijo(x, y, max(abs(dx), abs(dy)) not in (2, 4))
        pos = self._alineacion()
        k = len(pos)
        for i in range(k):
            for j in range(k):
                if (i, j) in ((0, 0), (0, k - 1), (k - 1, 0)):
                    continue
                for dy in range(-2, 3):
                    for dx in range(-2, 3):
                        self._fijo(pos[i] + dx, pos[j] + dy, max(abs(dx), abs(dy)) != 1)
        self._dibujar_formato(0)

    def _dibujar_formato(self, mascara):
        b = _formato(self.nivel, mascara)
        n = self.lado
        for i in range(6):
            self._fijo(8, i, _bit(b, i))
        self._fijo(8, 7, _bit(b, 6))
        self._fijo(8, 8, _bit(b, 7))
        self._fijo(7, 8, _bit(b, 8))
        for i in range(9, 15):
            self._fijo(14 - i, 8, _bit(b, i))
        for i in range(8):
            self._fijo(n - 1 - i, 8, _bit(b, i))
        for i in range(8, 15):
            self._fijo(8, n - 15 + i, _bit(b, i))
        self._fijo(8, n - 8, True)

    def _geometria_bloques(self):
        nb = BLOQUES[self.nivel][self.version]
        ecc = ECC_POR_BLOQUE[self.nivel][self.version]
        crudas = _modulos_crudos(self.version) // 8
        cortos = nb - crudas % nb
        largo_corto = crudas // nb
        return nb, ecc, crudas, cortos, largo_corto

    def _intercalar(self, datos):
        nb, ecc, crudas, cortos, largo_corto = self._geometria_bloques()
        div = _rs_divisor(ecc)
        bloques, k = [], 0
        for i in range(nb):
            d = datos[k:k + largo_corto - ecc + (0 if i < cortos else 1)]
            k += len(d)
            e = _rs_resto(d, div)
            if i < cortos:
                d = d + [0]
            bloques.append(d + e)
        out = []
        for i in range(len(bloques[0])):
            for j, blq in enumerate(bloques):
                if i != largo_corto - ecc or j >= cortos:
                    out.append(blq[i])
        assert len(out) == crudas
        return out

    def _orden_zigzag(self):
        n = self.lado
        for right in range(n - 1, 0, -2):
            if right <= 6:
                right -= 1
            for vert in range(n):
                for j in range(2):
                    x = right - j
                    arriba = ((right + 1) & 2) == 0
                    y = (n - 1 - vert) if arriba else vert
                    if not self.fn[y][x]:
                        yield x, y

    def _colocar(self, palabras):
        i = 0
        for x, y in self._orden_zigzag():
            if i < len(palabras) * 8:
                self.m[y][x] = _bit(palabras[i >> 3], 7 - (i & 7))
                i += 1
        assert i == len(palabras) * 8

    def _aplicar(self, k):
        f = MASCARAS[k]
        for y in range(self.lado):
            for x in range(self.lado):
                if not self.fn[y][x] and f(x, y) == 0:
                    self.m[y][x] = not self.m[y][x]

    def _penalidad(self):
        n, m, res = self.lado, self.m, 0

        def historia(largo, h):
            if h[0] == 0:
                largo += n
            h.appendleft(largo)

        def patrones(h):
            c = h[1]
            nucleo = c > 0 and h[2] == h[4] == h[5] == c and h[3] == c * 3
            return (1 if nucleo and h[0] >= c * 4 and h[6] >= c else 0) + \
                   (1 if nucleo and h[6] >= c * 4 and h[0] >= c else 0)

        def cerrar(color, largo, h):
            if color:
                historia(largo, h)
                largo = 0
            historia(largo + n, h)
            return patrones(h)

        for eje in (0, 1):
            for a in range(n):
                color, run, h = False, 0, collections.deque([0] * 7, 7)
                for b in range(n):
                    v = m[a][b] if eje == 0 else m[b][a]
                    if v == color:
                        run += 1
                        if run == 5:
                            res += 3
                        elif run > 5:
                            res += 1
                    else:
                        historia(run, h)
                        if not color:
                            res += patrones(h) * 40
                        color, run = v, 1
                res += cerrar(color, run, h) * 40
        for y in range(n - 1):
            for x in range(n - 1):
                if m[y][x] == m[y][x + 1] == m[y + 1][x] == m[y + 1][x + 1]:
                    res += 3
        oscuros = sum(c for fila in m for c in fila)
        total = n * n
        res += ((abs(oscuros * 20 - total * 10) + total - 1) // total - 1) * 10
        return res

    def svg_ruta(self, borde=4):
        """Ruta SVG de los módulos oscuros, una por tramo horizontal. Unidad = 1 módulo."""
        partes = []
        for y in range(self.lado):
            x = 0
            while x < self.lado:
                if self.m[y][x]:
                    ini = x
                    while x < self.lado and self.m[y][x]:
                        x += 1
                    partes.append(f"M{ini + borde} {y + borde}h{x - ini}v1h-{x - ini}z")
                else:
                    x += 1
        return "".join(partes)

    def leer_de_vuelta(self):
        """Lee el cuadro como lo haría un lector: formato, máscara, bloques, Reed-Solomon, texto."""
        n = self.lado
        b1 = 0
        for i in range(6):
            b1 |= int(self.m[i][8]) << i
        b1 |= int(self.m[7][8]) << 6
        b1 |= int(self.m[8][8]) << 7
        b1 |= int(self.m[8][7]) << 8
        for i in range(9, 15):
            b1 |= int(self.m[8][14 - i]) << i
        b2 = 0
        for i in range(8):
            b2 |= int(self.m[8][n - 1 - i]) << i
        for i in range(8, 15):
            b2 |= int(self.m[n - 15 + i][8]) << i
        assert b1 == b2, "las dos copias del formato no coinciden"
        nivel_mask = [(nv, k) for nv in "LMQH" for k in range(8) if _formato(nv, k) == b1]
        assert len(nivel_mask) == 1, "formato inválido"
        nivel, k = nivel_mask[0]
        f = MASCARAS[k]
        bits = []
        for x, y in self._orden_zigzag():
            v = self.m[y][x]
            if f(x, y) == 0:
                v = not v
            bits.append(v)
        nb, ecc, crudas, cortos, largo_corto = self._geometria_bloques()
        palabras = [0] * crudas
        for i in range(crudas * 8):
            palabras[i >> 3] |= int(bits[i]) << (7 - (i & 7))
        bloques = [[] for _ in range(nb)]
        it = iter(palabras)
        for i in range(largo_corto + 1):
            for j in range(nb):
                if i == largo_corto - ecc and j < cortos:
                    continue
                bloques[j].append(next(it))
        datos = []
        for j, blq in enumerate(bloques):
            nd = len(blq) - ecc
            d, e = blq[:nd], blq[nd:]
            assert _rs_resto(d, _rs_divisor(ecc)) == e, f"el bloque {j} no cuadra con Reed-Solomon"
            datos += d
        bits_d = [_bit(w, i) for w in datos for i in reversed(range(8))]
        modo = int("".join("1" if b else "0" for b in bits_d[0:4]), 2)
        assert modo == 0x4, "no es modo byte"
        largo = int("".join("1" if b else "0" for b in bits_d[4:12]), 2)
        texto = bytes(int("".join("1" if b else "0" for b in bits_d[12 + 8 * i:20 + 8 * i]), 2)
                      for i in range(largo))
        return nivel, k, texto.decode("utf-8")


def probar():
    # 1) Reed-Solomon: ejemplo clásico «HELLO WORLD» en versión 1-M (tutorial de Thonky).
    datos = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17]
    assert _rs_resto(datos, _rs_divisor(10)) == [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]
    # 2) Información de formato contra la tabla de la norma.
    assert format(_formato("M", 0), "015b") == "101010000010010"
    assert format(_formato("L", 4), "015b") == "110011000101111"
    assert format(_formato("Q", 0), "015b") == "011010101011111"
    assert format(_formato("H", 0), "015b") == "001011010001001"
    # 3) Lectura de vuelta en todas las combinaciones de nivel y máscara.
    for nivel in "LMQH":
        for k in range(8):
            q = QR("https://wa.me/573019058986", nivel, k)
            assert q.leer_de_vuelta() == (nivel, k, "https://wa.me/573019058986")
    return True


ENLACE = "https://wa.me/573019058986"

if __name__ == "__main__":
    probar()
    q = QR(ENLACE, "Q")
    nivel, k, texto = q.leer_de_vuelta()
    print(f"pruebas OK | versión {q.version} ({q.lado}x{q.lado}) nivel {nivel} máscara {k} | lee: {texto}")
    print("RUTA", q.svg_ruta())
