/* Lámina «modulo-cbam»: cómo funciona CBAM sobre el mapa profundo.
   Dos carriles en serie: arriba, qué canales importan; abajo, dónde mirar.
   Las cifras salen de PRESENTACION.hechos y de DATOS.arquitecturas. */
(function () {
  'use strict';

  var G = window.G;
  var V = window.Vista;
  var P = window.PRESENTACION;
  var h = window.Motor.h;
  var s = window.Motor.s;
  var HE = P.hechos;

  /* Cadenas cortas que el guion no trae. */
  var TEXTOS = {
    reponderados: 'Mapas reponderados',
    parametros: 'parámetros',
    entra: 'Entra',
    sale: 'Sale',
    forma: 'Forma',
    vieneDe: 'Viene de',
    bloque3: 'el bloque 3',
    capas: 'Capas',
    convoluciones: 'convoluciones de',
    entreCapas: 'Entre capas',
    sesgo: 'Sesgo',
    no: 'no',
    relleno: 'Relleno',
    rellenoValor: '3, conserva el tamaño',
    parametrosT: 'Parámetros',
    total: 'Total',
    valores: 'Valores',
    imagen: 'Imagen',
    celula: 'Célula',
    sigue: 'Sigue',
    cuando: 'Cuándo',
    alClasificar: 'Al clasificar',
    mascara: 'Pseudo-máscara',
    tamano: 'Tamaño',
    vectores: 'vectores de',
    entreCeroYUno: 'entre 0 y 1',
    seSuman: 'Se suman',
    suma: 'Suma y sigmoide',
    dosSalidas: 'las dos salidas',
    fotoReal: 'mapa real de CBAM con guía',
    deValidacion: 'una de validación',
    altFoto: 'Mapa espacial real de CBAM con guía sobre una célula de validación: los pesos altos se concentran en la célula.',
    soloEntrenar: 'solo al entrenar',
    bastaImagen: 'basta la imagen',
    celulaCompleta: 'célula completa',
    celulaReducida: 'célula completa, reducida a',
    ninguno: 'ninguno',
    delModulo: 'Parámetros del módulo',
    sobreCnn: 'sobre la CNN base',
    deLaRed: 'de la red',
    delFiltro: 'del filtro',
    clasificador: 'LayerNorm, promedio y capa lineal',
    tablaTitulo: 'Etapas del módulo CBAM',
    etapa: 'Etapa',
    formaDatos: 'Forma de los datos',
    /* Rótulo de la guía con el vocabulario fijo del sitio («pseudo-máscara»); se usa solo si el guion no lo trae así. */
    guia: 'Con guía: la pseudo-máscara de la célula completa orienta estos pesos'
  };
  /* Descripción del diagrama para lectores de pantalla; las cifras se insertan desde los hechos. */
  function descripcion(c, oc, k, pos) {
    return 'Diagrama del módulo CBAM. Arriba, qué canales importan: el promedio y el máximo de cada uno de los ' + c +
      ' mapas pasan por una misma red de ' + c + ', ' + oc + ' y ' + c + ' unidades; las dos salidas se suman, una sigmoide da ' + c +
      ' pesos y cada mapa se multiplica por su peso. Abajo, dónde mirar: el promedio y el máximo entre canales pasan por un filtro de ' +
      k + ' × ' + k + ' y una sigmoide, que dan ' + pos + ' pesos, uno por posición; cada posición se multiplica por su peso y el mapa ' +
      'refinado pasa al clasificador. El mapa de pesos espaciales es una imagen real de CBAM con guía. Con guía, la pseudo-máscara de la ' +
      'célula completa orienta esos pesos durante el entrenamiento.';
  }

  /* ---------- Cifras ---------- */
  var C = HE.canales[3];                  /* 64 */
  var L = HE.lados[3];                    /* 45 */
  var OC = HE.cbamOcultas;                /* 4 */
  var K = HE.cbamNucleoEspacial;          /* 7 */
  var POS = HE.posicionesProfundas;       /* 2.025 */
  var PR = HE.parametrosModulo.cbam;      /* red 512, filtro 98 */
  var NB = G.NBSP;
  function por() { return Array.prototype.slice.call(arguments).join(NB + '×' + NB); }
  var FORMA_MAPA = por(C, L, L);          /* 64 × 45 × 45 */
  var FORMA_LADO = por(L, L);             /* 45 × 45 */

  /* ---------- Geometría (unidades del viewBox; a 1280 × 720 la escala es ≈ 1) ---------- */
  var W = 1150;
  var H = 384;
  var YA = 80;          /* fila de figuras del carril de canales */
  var YB = 268;         /* fila de figuras del carril espacial */
  var GAP = 182;        /* línea que lleva los mapas reponderados al carril de abajo */
  var LH = 19;          /* interlineado de los rótulos */
  var X = { s0: 58, res: 210, red: 370, suma: 474, sig: 534, pes: 632, mul: 752, s6: 880 };
  var Y_ROT_A = YA + 44;
  var Y_ROT_B = YB + 44;
  var Y_PESOS = GAP + 14;       /* rótulo del mapa de pesos espaciales, encima de la foto */
  var Y_GUIA = [356, 374];      /* las dos líneas del rótulo de la guía */

  var CENTRO = { 'text-anchor': 'middle', 'dominant-baseline': 'central' };
  function attrs(base, extra) {
    var a = {};
    Object.keys(base).forEach(function (k) { a[k] = base[k]; });
    Object.keys(extra || {}).forEach(function (k) { a[k] = extra[k]; });
    return a;
  }
  function minuscula(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  /* Nombre del clasificador común, tomado del guion de la lámina de los cuatro modelos. */
  function nombreClasificador() {
    var nombre = TEXTOS.clasificador;
    P.secciones.forEach(function (sec) {
      sec.laminas.forEach(function (l) {
        if (l.tipo === 'modelos' && l.textos && l.textos.esquema && l.textos.esquema.clasificador) nombre = l.textos.esquema.clasificador;
      });
    });
    return nombre;
  }

  /* Parte un texto en `n` líneas lo más parejas posible, sin separar «64 → 4 → 64» ni «7 × 7». */
  function partir(t, n) {
    var pal = String(t).replace(/ ([×→]) /g, NB + '$1' + NB).split(' ');
    if (n <= 1 || pal.length <= 1) return [pal.join(' ')];
    var mejor = null;
    (function prueba(desde, quedan, acum) {
      if (quedan === 1) {
        var lineas = acum.concat([pal.slice(desde).join(' ')]);
        var max = Math.max.apply(null, lineas.map(function (l) { return l.length; }));
        if (!mejor || max < mejor.max) mejor = { max: max, lineas: lineas };
        return;
      }
      for (var i = desde + 1; i <= pal.length - quedan + 1; i++) {
        prueba(i, quedan - 1, acum.concat([pal.slice(desde, i).join(' ')]));
      }
    })(0, Math.min(n, pal.length), []);
    return mejor.lineas;
  }

  /* ---------- Piezas del dibujo ---------- */
  function texto(x, y, t, clase, ancla) {
    return G.texto(x, y, t, { class: clase, 'text-anchor': ancla || 'middle', 'dominant-baseline': 'central' });
  }
  /* Rótulo de varias líneas: las de `principal` en blanco, las de `detalle` en gris. */
  function rotulo(x, y, principal, detalle, ancla) {
    var g = s('g', { class: 'mc-rotulo' });
    var i = 0;
    principal.forEach(function (l) { g.appendChild(texto(x, y + LH * i++, l, 'mc-t', ancla)); });
    (detalle || []).forEach(function (l) { g.appendChild(texto(x, y + LH * i++, l, 'mc-t2', ancla)); });
    return g;
  }
  /* Punta de flecha con el vértice en (x, y). dir: 'r' derecha, 'd' abajo, 'u' arriba. */
  function punta(x, y, dir, clase) {
    var a = 8, b = 4.5, d;
    if (dir === 'd') d = 'M' + (x - b) + ' ' + (y - a) + 'L' + (x + b) + ' ' + (y - a) + 'L' + x + ' ' + y + 'Z';
    else if (dir === 'u') d = 'M' + (x - b) + ' ' + (y + a) + 'L' + (x + b) + ' ' + (y + a) + 'L' + x + ' ' + y + 'Z';
    else d = 'M' + (x - a) + ' ' + (y - b) + 'L' + (x - a) + ' ' + (y + b) + 'L' + x + ' ' + y + 'Z';
    return s('path', { class: clase || 'mc-punta', d: d });
  }
  /* Flecha recta horizontal de x1 a x2 (la punta toca x2). */
  function flechaH(x1, x2, y, i) {
    return s('g', null, G.crea(G.linea(x1, y, x2 - 7, y, 'mc-linea'), i), G.surge(punta(x2, y, 'r'), i + 5));
  }
  /* Tramo de línea (sin punta) que se dibuja al entrar. */
  function trazo(d, i, clase) {
    return G.crea(s('path', { class: clase || 'mc-linea', d: d }), i);
  }

  /* Pila de mapas: cuadrados desplazados hacia arriba a la derecha. `luces`: claridad de cada capa (de atrás adelante). */
  function pila(cx, cy, op) {
    var lado = op.lado, n = op.capas, d = op.paso;
    var tot = lado + (n - 1) * d;
    var x0 = cx - tot / 2;
    var y0 = cy - tot / 2;
    var g = s('g', { class: 'mc-pila' });
    for (var k = 0; k < n; k++) {
      var x = x0 + (n - 1 - k) * d;
      var y = y0 + k * d;
      g.appendChild(s('rect', { class: 'mc-capa', x: x, y: y, width: lado, height: lado }));
      if (op.luces) g.appendChild(s('rect', { class: 'mc-luz', x: x, y: y, width: lado, height: lado, 'fill-opacity': op.luces[k] }));
      if (k === n - 1) {
        /* Retícula tenue en la capa de delante: cada capa es un mapa de 45 × 45 */
        var r = '';
        var m = op.reja || 5;
        for (var j = 1; j < m; j++) {
          var p = (lado * j / m).toFixed(2);
          r += 'M' + (x + +p) + ' ' + y + 'v' + lado + 'M' + x + ' ' + (y + +p) + 'h' + lado;
        }
        g.appendChild(s('path', { class: 'mc-reja', d: r }));
        if (op.foco) {
          /* Esquema: la zona que el peso espacial deja pasar */
          g.appendChild(s('rect', { class: 'mc-foco', x: x + lado * 0.3, y: y + lado * 0.3, width: lado * 0.4, height: lado * 0.4 }));
        }
        g.appendChild(s('rect', { class: 'mc-capa mc-capa--borde', x: x, y: y, width: lado, height: lado }));
      }
    }
    return { g: g, ancho: tot, alto: tot };
  }

  /* Columna fina de celdas (un vector). `luces`: claridad de cada celda dibujada. */
  function columna(cx, cy, luces, ancho, alto, entre) {
    var n = luces.length;
    var tot = n * alto + (n - 1) * entre;
    var g = s('g', { class: 'mc-columna' });
    luces.forEach(function (v, i) {
      var y = cy - tot / 2 + i * (alto + entre);
      g.appendChild(s('rect', { class: 'mc-luz', x: cx - ancho / 2, y: y, width: ancho, height: alto, 'fill-opacity': v }));
      g.appendChild(s('rect', { class: 'mc-celda', x: cx - ancho / 2, y: y, width: ancho, height: alto }));
    });
    return g;
  }

  /* Fila de celdas (un vector puesto en horizontal), centrada en (cx, cy). */
  function fila(cx, cy, luces, f) {
    var n = luces.length;
    var tot = n * f.ancho + (n - 1) * f.entre;
    var g = s('g', { class: 'mc-columna' });
    luces.forEach(function (v, i) {
      var x = cx - tot / 2 + i * (f.ancho + f.entre);
      g.appendChild(s('rect', { class: 'mc-luz', x: x, y: cy - f.alto / 2, width: f.ancho, height: f.alto, 'fill-opacity': v }));
      g.appendChild(s('rect', { class: 'mc-celda', x: x, y: cy - f.alto / 2, width: f.ancho, height: f.alto }));
    });
    return g;
  }

  /* Red de tres columnas de nodos: 64 → 4 → 64 (se dibujan menos nodos de 64). */
  function red(cx, cy) {
    var cols = [{ x: cx - 40, n: 6, alto: 56 }, { x: cx, n: OC, alto: 38 }, { x: cx + 40, n: 6, alto: 56 }];
    var nodos = cols.map(function (c) {
      var ys = [];
      for (var i = 0; i < c.n; i++) ys.push(cy - c.alto / 2 + c.alto * i / (c.n - 1));
      return ys.map(function (y) { return [c.x, y]; });
    });
    var aristas = '';
    for (var k = 0; k < 2; k++) {
      nodos[k].forEach(function (a) {
        nodos[k + 1].forEach(function (b) { aristas += 'M' + a[0] + ' ' + a[1].toFixed(1) + 'L' + b[0] + ' ' + b[1].toFixed(1); });
      });
    }
    var g = s('g', { class: 'mc-red' }, s('path', { class: 'mc-arista', d: aristas }));
    nodos.forEach(function (col) {
      col.forEach(function (p) { g.appendChild(s('circle', { class: 'mc-nodo', cx: p[0], cy: p[1].toFixed(1), r: 4.5 })); });
    });
    return g;
  }

  /* Caja con la curva de la sigmoide. */
  function sigmoide(cx, cy) {
    var w = 42, a = 34, x = cx - w / 2, y = cy - a / 2;
    return s('g', { class: 'mc-sigmoide' },
      s('rect', { class: 'mc-caja', x: x, y: y, width: w, height: a }),
      s('path', { class: 'mc-curva', d: 'M' + (x + 5) + ' ' + (y + a - 7) + 'C' + (x + w * 0.62) + ' ' + (y + a - 7) + ' ' + (x + w * 0.38) + ' ' + (y + 7) + ' ' + (x + w - 5) + ' ' + (y + 7) }));
  }

  /* Operación en un círculo: '+' suma, '×' producto. */
  function operacion(cx, cy, cual) {
    var r = cual === '+' ? 12 : 13;
    var k = cual === '+' ? 6.5 : 5.5;
    var d = cual === '+'
      ? 'M' + (cx - k) + ' ' + cy + 'h' + 2 * k + 'M' + cx + ' ' + (cy - k) + 'v' + 2 * k
      : 'M' + (cx - k) + ' ' + (cy - k) + 'l' + 2 * k + ' ' + 2 * k + 'M' + (cx + k) + ' ' + (cy - k) + 'l' + (-2 * k) + ' ' + 2 * k;
    return s('g', { class: 'mc-op' }, s('circle', { class: 'mc-caja', cx: cx, cy: cy, r: r }), s('path', { class: 'mc-signo', d: d }));
  }

  /* Dos mapas de 45 × 45 (promedio y máximo entre canales) con el filtro de 7 × 7 encima. */
  function dosMapas(cx, cy) {
    var lado = 46, d = 10;
    var tot = lado + d;
    var x0 = cx - tot / 2, y0 = cy - tot / 2;
    var g = s('g', { class: 'mc-mapas' });
    [[x0 + d, y0], [x0, y0 + d]].forEach(function (p, k) {
      g.appendChild(s('rect', { class: 'mc-capa', x: p[0], y: p[1], width: lado, height: lado }));
      g.appendChild(s('rect', { class: 'mc-luz', x: p[0], y: p[1], width: lado, height: lado, 'fill-opacity': k ? 0.16 : 0.3 }));
      var r = '';
      for (var j = 1; j < 6; j++) {
        var q = lado * j / 6;
        r += 'M' + (p[0] + q) + ' ' + p[1] + 'v' + lado + 'M' + p[0] + ' ' + (p[1] + q) + 'h' + lado;
      }
      g.appendChild(s('path', { class: 'mc-reja', d: r }));
      g.appendChild(s('rect', { class: 'mc-capa mc-capa--borde', x: p[0], y: p[1], width: lado, height: lado }));
      /* Ventana del filtro, en la misma posición de los dos mapas: abarca 7 × 7 de las 45 × 45 posiciones
         (7/45 del lado), centrada en una celda de la retícula. */
      var v = lado * K / L, celda = lado / 6;
      g.appendChild(s('rect', { class: 'mc-ventana', x: p[0] + celda * 3.5 - v / 2, y: p[1] + celda * 2.5 - v / 2, width: v, height: v }));
    });
    return { g: g, ancho: tot, alto: tot };
  }

  /* Filtro de 7 × 7: un cuadrito reticulado. */
  function filtro(cx, cy) {
    var lado = 49, x = cx - lado / 2, y = cy - lado / 2;
    var r = '';
    for (var j = 1; j < K; j++) {
      var q = (lado * j / K).toFixed(2);
      r += 'M' + (x + +q) + ' ' + y + 'v' + lado + 'M' + x + ' ' + (y + +q) + 'h' + lado;
    }
    return s('g', { class: 'mc-filtro' },
      s('rect', { class: 'mc-caja', x: x, y: y, width: lado, height: lado }),
      s('path', { class: 'mc-reja mc-reja--filtro', d: r }),
      s('rect', { class: 'mc-capa--borde mc-caja', x: x, y: y, width: lado, height: lado }));
  }

  /* Zona sensible para la pista de una pieza. */
  function zona(x, y, w, a, contenido, etiqueta) {
    return G.pista(s('rect', { class: 'mc-zona', x: x, y: y, width: w, height: a }), contenido, etiqueta);
  }
  function aEtiqueta(c) {
    return c[0] + ': ' + c.slice(1).map(function (f) { return f[0].toLowerCase() + ' ' + f[1]; }).join('; ');
  }
  function conPista(x, y, w, a, contenido) { return zona(x, y, w, a, contenido, aEtiqueta(contenido)); }

  /* ================= La lámina ================= */
  V.registrar('modulo-cbam', function (paso) {
    var tx = paso.lamina.textos;
    var ca = tx.canal;
    var es = tx.espacial;
    var extra = G.arq('cbam').parametros - G.arq('cnn').parametros;   /* 610 */
    var svg = G.lienzo(W, H, descripcion(C, OC, K, G.n(POS, 0)), 'mc-lienzo');
    var capa = s('g', { class: 'mc-figuras' });
    var zonas = s('g', { class: 'mc-zonas' });
    svg.appendChild(capa);

    function etapa(i, nodos) {
      var g = G.surge(G.grupo('mc-etapa', nodos), i);
      capa.appendChild(g);
      return g;
    }

    /* ---------- Carril de arriba: qué canales importan ---------- */
    etapa(0, [texto(0, 12, ca.titulo, 'mc-carril', 'start')]);

    var s0 = pila(X.s0, YA, { lado: 44, capas: 5, paso: 5 });
    etapa(0, [s0.g, rotulo(X.s0, Y_ROT_A, [tx.entrada], partir(tx.entradaDetalle, 2))]);
    zonas.appendChild(conPista(X.s0 - s0.ancho / 2, YA - s0.alto / 2, s0.ancho, s0.alto, [
      tx.entrada, [TEXTOS.forma, FORMA_MAPA], [TEXTOS.vieneDe, TEXTOS.bloque3]
    ]));

    /* Resúmenes por canal: promedio (fila de arriba) y máximo (fila de abajo) de cada mapa.
       Cada fila tiene su flecha de entrada y su flecha hacia la red. */
    var YP = YA - 9, YM = YA + 9;
    var FILA = { ancho: 6, alto: 11, entre: 2 };
    var lucesProm = [0.55, 0.3, 0.75, 0.2, 0.45, 0.85, 0.35, 0.6];
    var lucesMax = [0.8, 0.5, 0.95, 0.4, 0.7, 1, 0.55, 0.85];
    var anchoFila = lucesProm.length * FILA.ancho + (lucesProm.length - 1) * FILA.entre;
    var xFila0 = X.res - anchoFila / 2, xFila1 = X.res + anchoFila / 2;
    var xHorca = xFila0 - 22;
    capa.appendChild(G.grupo(null, [
      trazo('M' + (X.s0 + s0.ancho / 2 + 4) + ' ' + YA + 'H' + xHorca + 'M' + xHorca + ' ' + YP + 'V' + YM, 0.6),
      flechaH(xHorca, xFila0 - 3, YP, 0.9), flechaH(xHorca, xFila0 - 3, YM, 0.9)
    ]));
    etapa(1, [
      fila(X.res, YP, lucesProm, FILA),
      fila(X.res, YM, lucesMax, FILA),
      rotulo(X.res, Y_ROT_A, partir(ca.resumen, 2), [por(2, C)])
    ]);
    zonas.appendChild(conPista(xFila0 - 4, YP - 12, anchoFila + 8, YM - YP + 24, [
      ca.resumen, [TEXTOS.entra, FORMA_MAPA], [TEXTOS.sale, '2 ' + TEXTOS.vectores + ' ' + C]
    ]));

    /* La misma red para los dos resúmenes */
    capa.appendChild(G.grupo(null, [flechaH(xFila1 + 4, X.red - 46, YP, 1.4), flechaH(xFila1 + 4, X.red - 46, YM, 1.5)]));
    etapa(2, [red(X.red, YA), rotulo(X.red, Y_ROT_A, partir(ca.red, 2), [G.n(PR.red, 0) + ' ' + TEXTOS.parametros])]);
    zonas.appendChild(conPista(X.red - 46, YA - 33, 92, 66, [
      ca.red, [TEXTOS.capas, TEXTOS.convoluciones + ' ' + por(1, 1)], [TEXTOS.entreCapas, 'ReLU'], [TEXTOS.sesgo, TEXTOS.no],
      [TEXTOS.entra, '2 ' + TEXTOS.vectores + ' ' + C], [TEXTOS.sale, '2 ' + TEXTOS.vectores + ' ' + C],
      [TEXTOS.parametrosT, G.n(PR.red, 0)]
    ]));

    /* Suma de las dos salidas y sigmoide */
    var r = 12;
    capa.appendChild(G.grupo(null, [
      trazo('M' + (X.red + 46) + ' ' + (YA - 9) + 'L' + (X.suma - r - 6) + ' ' + (YA - 3), 2.4),
      trazo('M' + (X.red + 46) + ' ' + (YA + 9) + 'L' + (X.suma - r - 6) + ' ' + (YA + 3), 2.5),
      G.surge(punta(X.suma - r - 1, YA, 'r'), 7)
    ]));
    etapa(3, [operacion(X.suma, YA, '+')]);
    capa.appendChild(flechaH(X.suma + r, X.sig - 22, YA, 3.2));
    etapa(3.5, [sigmoide(X.sig, YA), rotulo(X.sig, Y_ROT_A, [tx.sigmoide], [])]);
    zonas.appendChild(conPista(X.suma - 16, YA - 22, X.sig + 22 - X.suma + 16, 44, [
      TEXTOS.suma, [TEXTOS.seSuman, TEXTOS.dosSalidas], [TEXTOS.entra, '2 ' + TEXTOS.vectores + ' ' + C], [TEXTOS.sale, ca.pesos]
    ]));

    /* 64 pesos, uno por canal */
    capa.appendChild(flechaH(X.sig + 22, X.pes - 12, YA, 3.9));
    var lucesPesos = [0.85, 0.25, 0.6, 0.12, 0.7, 0.4, 0.95, 0.3];
    etapa(4.4, [columna(X.pes, YA, lucesPesos, 14, 6, 2), rotulo(X.pes, Y_ROT_A, partir(ca.pesos, 2), [])]);
    zonas.appendChild(conPista(X.pes - 12, YA - 33, 24, 66, [
      ca.pesos, [TEXTOS.valores, TEXTOS.entreCeroYUno], [TEXTOS.forma, por(C, 1, 1)]
    ]));

    /* Cada mapa se multiplica por su peso: los mapas llegan por arriba */
    var arco = 'M' + X.s0 + ' ' + (YA - s0.alto / 2 - 3) + 'C' + X.s0 + ' 22 ' + X.mul + ' 22 ' + X.mul + ' ' + (YA - 13 - 8);
    capa.appendChild(G.grupo(null, [trazo(arco, 3.6), G.surge(punta(X.mul, YA - 14, 'd'), 12)]));
    capa.appendChild(flechaH(X.pes + 9, X.mul - 14, YA, 4.8));
    etapa(5.4, [operacion(X.mul, YA, '×'), rotulo(X.mul, Y_ROT_A, partir(ca.aplica, 3), [])]);
    zonas.appendChild(conPista(X.mul - 16, YA - 16, 32, 32, [
      ca.aplica, [TEXTOS.entra, FORMA_MAPA + ' y ' + C + ' pesos'], [TEXTOS.sale, FORMA_MAPA]
    ]));

    /* Mapas reponderados */
    capa.appendChild(flechaH(X.mul + 13, X.s6 - 36, YA, 5.6));
    var s6 = pila(X.s6, YA, { lado: 44, capas: 5, paso: 5, luces: [0.55, 0.15, 0.7, 0.3, 0.45] });
    etapa(6.2, [s6.g, rotulo(X.s6 + s6.ancho / 2 + 16, YA - LH / 2, [TEXTOS.reponderados], [FORMA_MAPA], 'start')]);
    zonas.appendChild(conPista(X.s6 - s6.ancho / 2, YA - s6.alto / 2, s6.ancho, s6.alto, [
      TEXTOS.reponderados, [TEXTOS.forma, FORMA_MAPA]
    ]));

    /* Los mapas reponderados bajan al carril espacial y, por la derecha, a la segunda multiplicación. */
    var yArribaB = YB - 28;
    capa.appendChild(G.grupo(null, [
      trazo('M' + X.s6 + ' ' + (YA + s6.alto / 2 + 3) + 'V' + GAP + 'H' + X.res + 'V' + (yArribaB - 8), 6.6),
      G.surge(punta(X.res, yArribaB - 1, 'd'), 14),
      trazo('M' + X.mul + ' ' + GAP + 'V' + (YB - 13 - 8), 7.6),
      G.surge(punta(X.mul, YB - 14, 'd'), 14),
      G.surge(s('circle', { class: 'mc-nudo', cx: X.mul, cy: GAP, r: 3.5 }), 8)
    ]));

    /* ---------- Carril de abajo: dónde mirar ---------- */
    etapa(7, [texto(0, GAP + 22, es.titulo, 'mc-carril', 'start')]);

    var m2 = dosMapas(X.res, YB);
    etapa(8, [m2.g, rotulo(X.res, Y_ROT_B, partir(es.resumen, 2), [por(2, L, L)])]);
    zonas.appendChild(conPista(X.res - m2.ancho / 2, YB - m2.alto / 2, m2.ancho, m2.alto, [
      es.resumen, [TEXTOS.entra, FORMA_MAPA], [TEXTOS.sale, por(2, L, L)]
    ]));

    capa.appendChild(flechaH(X.res + m2.ancho / 2 + 4, X.red - 30, YB, 8.4));
    etapa(9, [filtro(X.red, YB), rotulo(X.red, Y_ROT_B, [es.filtro], [G.n(PR.filtro, 0) + ' ' + TEXTOS.parametros])]);
    zonas.appendChild(conPista(X.red - 26, YB - 26, 52, 52, [
      es.filtro, [TEXTOS.entra, por(2, L, L)], [TEXTOS.sale, por(1, L, L)], [TEXTOS.relleno, TEXTOS.rellenoValor],
      [TEXTOS.sesgo, TEXTOS.no], [TEXTOS.parametrosT, G.n(PR.filtro, 0) + ' (' + por(2, K, K) + ')']
    ]));

    capa.appendChild(flechaH(X.red + 26, X.sig - 22, YB, 9.3));
    etapa(9.9, [sigmoide(X.sig, YB), rotulo(X.sig, Y_ROT_B, [tx.sigmoide], [])]);
    zonas.appendChild(conPista(X.sig - 22, YB - 18, 44, 36, [
      tx.sigmoide, [TEXTOS.entra, por(1, L, L)], [TEXTOS.sale, es.pesos]
    ]));

    /* 2.025 pesos, uno por posición: el mapa espacial real de CBAM con guía (y así se rotula, en gris). */
    var F = 80;
    capa.appendChild(flechaH(X.sig + 22, X.pes - F / 2 - 3, YB, 10.2));
    var foto = s('image', {
      class: 'mc-foto', href: 'img/atencion-cbam-con.jpg', x: X.pes - F / 2, y: YB - F / 2, width: F, height: F,
      preserveAspectRatio: 'xMidYMid slice', role: 'img', 'aria-label': TEXTOS.altFoto
    });
    etapa(10.8, [
      foto,
      s('rect', { class: 'mc-foto-borde', x: X.pes - F / 2, y: YB - F / 2, width: F, height: F }),
      texto(X.pes, Y_PESOS, es.pesos, 'mc-t'),
      texto(X.pes, Y_PESOS + LH, TEXTOS.fotoReal, 'mc-t2')
    ]);
    zonas.appendChild(conPista(X.pes - F / 2, YB - F / 2, F, F, [
      es.pesos, [TEXTOS.forma, FORMA_LADO], [TEXTOS.imagen, TEXTOS.fotoReal], [TEXTOS.celula, TEXTOS.deValidacion]
    ]));

    /* Cada posición se multiplica por su peso */
    capa.appendChild(flechaH(X.pes + F / 2 + 3, X.mul - 14, YB, 11));
    etapa(11.5, [operacion(X.mul, YB, '×'), rotulo(X.mul, Y_ROT_B, partir(es.aplica, 3), [])]);
    zonas.appendChild(conPista(X.mul - 16, YB - 16, 32, 32, [
      es.aplica, [TEXTOS.entra, FORMA_MAPA + ' y ' + FORMA_LADO + ' pesos'], [TEXTOS.sale, FORMA_MAPA]
    ]));

    /* Mapa refinado, que pasa al clasificador */
    capa.appendChild(flechaH(X.mul + 13, X.s6 - 36, YB, 11.6));
    var s7 = pila(X.s6, YB, { lado: 44, capas: 5, paso: 5, luces: [0.55, 0.15, 0.7, 0.3, 0.45], foco: true });
    var xSale = X.s6 + s7.ancho / 2;
    etapa(12, [s7.g, rotulo(X.s6, Y_ROT_B, [tx.salida], [FORMA_MAPA])]);
    capa.appendChild(G.grupo(null, [
      flechaH(xSale + 6, xSale + 52, YB, 11.8),
      G.surge(texto(xSale + 62, YB, tx.salidaDetalle, 'mc-t', 'start'), 12.4)
    ]));
    zonas.appendChild(conPista(X.s6 - s7.ancho / 2, YB - s7.alto / 2, s7.ancho, s7.alto, [
      tx.salida, [TEXTOS.forma, FORMA_MAPA], [TEXTOS.sigue, nombreClasificador()]
    ]));

    /* ---------- La guía: llega al mapa espacial ----------
       Punto de «con guía» bajo la foto y el rótulo en dos líneas a su izquierda, para que se lea entero
       también en el visor estrecho del móvil. */
    var textoGuia = /pseudo-máscara/.test(tx.guia) ? tx.guia : TEXTOS.guia;
    var lineasGuia = partir(textoGuia, 2);
    var gx = X.pes;
    var guia = s('g', { class: 'mc-guia' },
      s('path', { class: 'mc-guia__linea', d: 'M' + gx + ' ' + (Y_GUIA[0] - 9) + 'V' + (YB + F / 2 + 9) }),
      punta(gx, YB + F / 2 + 2, 'u', 'mc-guia__punta'),
      G.marcaCon(gx, Y_GUIA[0], 7));
    lineasGuia.forEach(function (l, i) { guia.appendChild(texto(gx - 16, Y_GUIA[i], l, 'mc-t', 'end')); });
    capa.appendChild(G.surge(guia, 12.5));
    zonas.appendChild(conPista(gx - 290, Y_GUIA[0] - 12, 302, Y_GUIA[1] - Y_GUIA[0] + 20, [
      textoGuia.split(':')[0], [TEXTOS.mascara, TEXTOS.celulaCompleta], [TEXTOS.tamano, FORMA_LADO],
      [TEXTOS.cuando, TEXTOS.soloEntrenar], [TEXTOS.alClasificar, TEXTOS.bastaImagen], [TEXTOS.parametrosT, TEXTOS.ninguno]
    ]));

    /* ---------- Parámetros que añade el módulo ---------- */
    var cifra = s('text', { class: 'mc-cifra', x: W, y: 12, 'text-anchor': 'end', 'dominant-baseline': 'central' },
      s('tspan', { class: 'mc-cifra__valor' }, G.signo(extra, 0)),
      s('tspan', { class: 'mc-cifra__texto' }, ' ' + tx.parametros));
    capa.appendChild(G.surge(cifra, 12.5));
    zonas.appendChild(zona(W - 330, 0, 330, 26, [
      TEXTOS.delModulo, [ca.red.split(' de ')[0], G.n(PR.red, 0)], [es.filtro, G.n(PR.filtro, 0)],
      [TEXTOS.total, G.signo(extra, 0) + ' ' + TEXTOS.sobreCnn]
    ], G.signo(extra, 0) + ' ' + tx.parametros + ': ' + G.n(PR.red, 0) + ' ' + TEXTOS.deLaRed + ' y ' + G.n(PR.filtro, 0) + ' ' + TEXTOS.delFiltro));

    svg.appendChild(zonas);

    var tabla = G.tablaOculta(TEXTOS.tablaTitulo, [TEXTOS.etapa, TEXTOS.formaDatos, TEXTOS.parametrosT], [
      [tx.entrada, FORMA_MAPA, '—'],
      [ca.resumen, '2 ' + TEXTOS.vectores + ' ' + C, '—'],
      [ca.red, '2 ' + TEXTOS.vectores + ' ' + C, G.n(PR.red, 0)],
      [TEXTOS.seSuman + ' ' + TEXTOS.dosSalidas, C, '—'],
      [tx.sigmoide, ca.pesos, '—'],
      [ca.aplica, FORMA_MAPA, '—'],
      [es.resumen, por(2, L, L), '—'],
      [es.filtro, por(1, L, L), G.n(PR.filtro, 0)],
      [tx.sigmoide, es.pesos, '—'],
      [es.aplica, FORMA_MAPA, '—'],
      [tx.salida, FORMA_MAPA + '; ' + minuscula(tx.salidaDetalle), '—'],
      [textoGuia, TEXTOS.celulaReducida + ' ' + FORMA_LADO, TEXTOS.ninguno],
      [TEXTOS.total, '', G.signo(extra, 0) + ' ' + tx.parametros]
    ]);

    return V.lamina(paso, [h('div', { class: 'desliza mc-caja-svg' }, svg), tabla]);
  });
})();
