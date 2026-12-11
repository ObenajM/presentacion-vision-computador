/* Láminas del grupo «efecto»: el cambio de F1 macro por pares y el modelo con el F1 más alto.
   Cada lámina dibuja dos lienzos con los mismos datos: uno ancho, para proyectar, y uno
   compacto para pantallas de hasta 900 px de ancho. La hoja de estilos muestra uno u otro. */
(function () {
  'use strict';

  var D = window.DATOS;
  var G = window.G;
  var V = window.Vista;
  var h = window.Motor.h;
  var s = window.Motor.s;

  /* Cadenas cortas que el guion no trae. */
  var TEXTOS = {
    sin: 'Sin guía',
    con: 'Con guía',
    intervalo: 'Intervalo del 95 %',
    lectura: 'Lectura',
    sobreCero: 'por encima de cero',
    de: 'de',
    a: 'a',
    configuracion: 'Configuración',
    f1Validacion: 'F1 macro en validación (%)',
    sobreCnn: 'Ventaja sobre la CNN base',
    f1Cnn: 'F1 de la CNN base'
  };

  /* Texto de SVG centrado en vertical sobre `y`. */
  function centro(x, y, contenido, clase, ancla) {
    return G.texto(x, y, contenido, { class: clase || null, 'text-anchor': ancla || null, 'dominant-baseline': 'central' });
  }
  function mayuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function rango(inf, sup) {
    return TEXTOS.de + ' ' + G.signo(inf) + ' ' + TEXTOS.a + ' ' + G.signo(sup);
  }
  function zona(x, y, ancho, alto, detalle, etiqueta) {
    return G.pista(s('rect', { class: 'ef-zona', x: x, y: y, width: ancho, height: alto }), detalle, etiqueta);
  }
  /* Los dos lienzos de una lámina: el ancho se desplaza de lado si no cabe; el compacto solo se ve en móvil. */
  function ancha(svg) { return h('div', { class: 'desliza ef-caja ef-ancha' }, svg); }
  function estrecha() {
    return h('div', { class: 'ef-estrecha' }, Array.prototype.slice.call(arguments));
  }

  /* ====================================================================================
     El efecto de la guía: tabla por pares con el intervalo dibujado
     ==================================================================================== */
  var MARCAS_CAMBIO = [-3, -2, -1, 0, 1];
  function marcasCambio() {
    return MARCAS_CAMBIO.map(function (v) { return { v: v, t: v === 0 ? '0' : G.signo(v, 0) }; });
  }

  /* El intervalo de una fila: línea de inf a sup con topes y el punto en el cambio medido. */
  function intervalo(x, y, f, orden) {
    var g = s('g', { class: 'ef-int ef-int--' + f.tipo });
    g.appendChild(G.crea(G.linea(x(f.e.inf), y, x(f.e.sup), y, 'ef-int__linea'), orden * 2 + 1));
    g.appendChild(G.crea(G.linea(x(f.e.inf), y - 8, x(f.e.inf), y + 8, 'ef-int__tope'), orden * 2 + 1));
    g.appendChild(G.crea(G.linea(x(f.e.sup), y - 8, x(f.e.sup), y + 8, 'ef-int__tope'), orden * 2 + 5));
    g.appendChild(G.surge(s('circle', { class: 'ef-int__punto', cx: x(f.e.delta), cy: y, r: 7.5 }), orden * 2 + 5));
    return g;
  }
  /* Tramos de filas seguidas cuyo intervalo incluye el cero: lo principal de la lámina. */
  function tramosNeutros(filas) {
    var tramo = null;
    var tramos = [];
    filas.forEach(function (f) {
      if (f.tipo === 'neutro') {
        if (!tramo) { tramo = []; tramos.push(tramo); }
        tramo.push(f);
      } else tramo = null;
    });
    return tramos.slice(0, 2);
  }

  /* ---------- Lienzo ancho ---------- */
  var EF = {
    ancho: 1100, alto: 384,
    xArq: 8,          /* nombre de la arquitectura */
    xPar: 266,        /* borde derecho de los parámetros */
    xSin: 326,        /* inicio de la columna sin guía */
    xCon: 448,        /* inicio de la columna con guía */
    x0: 572, x1: 934, /* escala del cambio, de −3 a +1 pp */
    xValor: 1092,     /* borde derecho del valor y su lectura */
    yCabeza: 14, yFilas: 34, paso: 78, yEje: 350
  };

  function efectoAncho(tx, filas, descripcion) {
    var col = tx.columnas;
    var x = G.escala(-3, 1, EF.x0, EF.x1);
    var svg = G.lienzo(EF.ancho, EF.alto, descripcion, 'ef-lienzo');
    function yDe(f) { return EF.yFilas + EF.paso * (filas.indexOf(f) + 0.5); }

    /* Encabezados. Los de las dos condiciones llevan su marca: anillo y punto. */
    svg.appendChild(centro(EF.xArq, EF.yCabeza, col[0], 'tx--2 tx--s'));
    svg.appendChild(centro(EF.xPar, EF.yCabeza, col[1], 'tx--2 tx--s', 'end'));
    svg.appendChild(G.marcaSin(EF.xSin + 7, EF.yCabeza, 5.5));
    svg.appendChild(centro(EF.xSin + 21, EF.yCabeza, col[2], 'tx--2 tx--s'));
    svg.appendChild(G.marcaCon(EF.xCon + 7, EF.yCabeza, 5.5));
    svg.appendChild(centro(EF.xCon + 21, EF.yCabeza, col[3], 'tx--2 tx--s'));
    svg.appendChild(centro(EF.x0, EF.yCabeza, col[4], 'tx--2 tx--s'));

    /* Eje del cambio: solo abarca las filas que tienen par. */
    var pares = filas.filter(function (f) { return f.e; });
    var yArriba = yDe(pares[0]) - EF.paso / 2;
    svg.appendChild(G.ejeX({ escala: x, y: EF.yEje, rejilla: [yArriba, EF.yEje], marcas: marcasCambio() }));
    svg.appendChild(G.linea(x(0), yArriba, x(0), EF.yEje, 'ef-cero'));

    var orden = 0;
    filas.forEach(function (f, i) {
      var y = yDe(f);
      var g = s('g', { class: 'ef-fila' });
      if (i > 0) svg.appendChild(G.linea(0, y - EF.paso / 2, EF.ancho, y - EF.paso / 2, 'ef-separador'));

      g.appendChild(centro(EF.xArq, y, f.a.nombre, 'ef-arq'));
      g.appendChild(centro(EF.xPar, y, G.n(f.a.parametros, 0), 'tx--2', 'end'));

      g.appendChild(centro(EF.xSin, y - 12, G.pct(f.sin.f1), 'ef-f1'));
      g.appendChild(centro(EF.xSin, y + 14, f.epocasSin, 'tx--2 tx--s'));
      if (f.con) {
        g.appendChild(centro(EF.xCon, y - 12, G.pct(f.con.f1), 'ef-f1'));
        g.appendChild(centro(EF.xCon, y + 14, f.epocasCon, 'tx--2 tx--s'));
      } else {
        g.appendChild(centro(EF.xCon, y, tx.sinPar, 'tx--2 tx--it'));
      }

      if (f.e) {
        g.appendChild(intervalo(x, y, f, orden));
        g.appendChild(centro(EF.xValor, y - 13, G.signo(f.e.delta), 'ef-valor', 'end'));
        g.appendChild(centro(EF.xValor, y + 14, f.lectura, 'tx--2 tx--s', 'end'));
        orden += 1;
      }
      /* Zona sensible de toda la fila, con el detalle exacto */
      g.appendChild(zona(0, y - EF.paso / 2 + 3, EF.ancho, EF.paso - 6, f.detalle, f.etiqueta));
      svg.appendChild(g);
    });

    tramosNeutros(filas).forEach(function (t) {
      var izq = Math.min.apply(null, t.map(function (f) { return x(f.e.inf); })) - 20;
      var der = Math.max.apply(null, t.map(function (f) { return x(f.e.sup); })) + 20;
      var y0 = yDe(t[0]) - 25;
      svg.appendChild(G.crea(s('rect', {
        class: 'resalte ef-resalte', x: izq, y: y0, width: der - izq, height: yDe(t[t.length - 1]) + 25 - y0
      }), 10));
    });
    return svg;
  }

  /* ---------- Lienzo compacto: un bloque por arquitectura ---------- */
  var EFE = {
    ancho: 380,
    xTexto: 6,            /* nombre y F1 de cada condición */
    x0: 180, x1: 368,     /* escala del cambio */
    yCabeza: 12, yFilas: 28,
    altoSolo: 84,         /* bloque de la CNN base */
    altoPar: 108          /* bloque de un par */
  };

  function efectoEstrecho(tx, filas, descripcion) {
    var x = G.escala(-3, 1, EFE.x0, EFE.x1);
    var xRotulo = x(0) - 9;   /* el valor y su lectura quedan a la izquierda del cero */
    var arriba = [];
    var cursor = EFE.yFilas;
    filas.forEach(function (f) { arriba.push(cursor); cursor += f.e ? EFE.altoPar : EFE.altoSolo; });
    var yEje = cursor + 2;
    var svg = G.lienzo(EFE.ancho, yEje + 32, descripcion, 'ef-lienzo');

    svg.appendChild(centro(EFE.x0, EFE.yCabeza, tx.columnas[4], 'tx--2 tx--s'));

    var primerPar = 0;
    while (primerPar < filas.length && !filas[primerPar].e) primerPar += 1;
    svg.appendChild(G.ejeX({ escala: x, y: yEje, marcas: marcasCambio() }));
    svg.appendChild(G.linea(x(0), arriba[primerPar], x(0), yEje, 'ef-cero'));

    var orden = 0;
    filas.forEach(function (f, i) {
      var t = arriba[i];
      var alto = f.e ? EFE.altoPar : EFE.altoSolo;
      var g = s('g', { class: 'ef-fila' });
      if (i > 0) svg.appendChild(G.linea(0, t, EFE.ancho, t, 'ef-separador'));

      g.appendChild(centro(EFE.xTexto, t + 19, f.a.nombre, 'ef-arq'));
      g.appendChild(G.marcaSin(EFE.xTexto + 7, t + 45, 5));
      g.appendChild(centro(EFE.xTexto + 19, t + 45, G.pct(f.sin.f1) + ' · ' + f.epocasSin, 'tx--s'));
      if (f.con) {
        g.appendChild(G.marcaCon(EFE.xTexto + 7, t + 68, 5));
        g.appendChild(centro(EFE.xTexto + 19, t + 68, G.pct(f.con.f1) + ' · ' + f.epocasCon, 'tx--s'));
      } else {
        g.appendChild(centro(xRotulo, t + 45, tx.sinPar, 'tx--2 tx--s tx--it', 'end'));
      }
      g.appendChild(centro(EFE.xTexto, t + (f.con ? 91 : 68), G.n(f.a.parametros, 0) + ' ' + tx.columnas[1].toLowerCase(), 'tx--2 tx--s'));
      if (f.e) {
        g.appendChild(intervalo(x, t + 21, f, orden));
        g.appendChild(centro(xRotulo, t + 47, G.signo(f.e.delta), 'ef-valor ef-valor--compacto', 'end'));
        g.appendChild(centro(xRotulo, t + 69, f.lectura, 'tx--2 tx--s', 'end'));
        orden += 1;
      }
      g.appendChild(zona(0, t + 2, EFE.ancho, alto - 4, f.detalle, f.etiqueta));
      svg.appendChild(g);
    });

    tramosNeutros(filas).forEach(function (tr) {
      var y0 = arriba[filas.indexOf(tr[0])] + 6;
      var y1 = arriba[filas.indexOf(tr[tr.length - 1])] + EFE.altoPar - 6;
      svg.appendChild(G.crea(s('rect', {
        class: 'resalte ef-resalte', x: EFE.x0 + 22, y: y0, width: EFE.ancho - 1 - (EFE.x0 + 22), height: y1 - y0
      }), 10));
    });
    return svg;
  }

  V.registrar('efecto', function (paso) {
    var tx = paso.lamina.textos;
    var col = tx.columnas;
    function epocas(m) { return G.n(m.epocas, 0) + G.NBSP + tx.epocas; }

    var filas = D.arquitecturas.map(function (a) {
      var e = D.efecto.filter(function (d) { return d.arq === a.id; })[0] || null;
      var par = e ? G.par(a.id) : { sin: G.modelo(a.id), con: null };
      var f = {
        a: a, e: e, sin: par.sin, con: par.con,
        epocasSin: epocas(par.sin), epocasCon: par.con ? epocas(par.con) : null,
        /* El intervalo entero bajo cero, entero sobre cero, o con el cero dentro. */
        tipo: !e ? null : (e.sup < 0 ? 'baja' : (e.inf > 0 ? 'sube' : 'neutro'))
      };
      f.lectura = !e ? tx.sinPar : (f.tipo === 'baja' ? tx.bajoCero : (f.tipo === 'sube' ? TEXTOS.sobreCero : tx.incluyeCero));

      /* Detalle exacto para la pista y para quien navega con el teclado */
      f.detalle = [a.nombre,
        [col[2], G.pct(f.sin.f1) + ' · ' + f.epocasSin],
        [col[3], f.con ? G.pct(f.con.f1) + ' · ' + f.epocasCon : tx.sinPar]];
      f.etiqueta = a.nombre + ': ' + G.pct(f.sin.f1) + ' ' + col[2].toLowerCase();
      if (e) {
        f.detalle.push([col[4], G.signo(e.delta)]);
        f.detalle.push([TEXTOS.intervalo, rango(e.inf, e.sup)]);
        f.etiqueta += ', ' + G.pct(f.con.f1) + ' ' + col[3].toLowerCase() + '; cambio de ' + G.pp(e.delta) + ', ' + f.lectura;
      } else {
        f.etiqueta += ', ' + tx.sinPar;
      }
      f.detalle.push([col[1], G.n(a.parametros, 0)]);
      return f;
    });

    var descripcion = 'F1 macro en prueba de cada par, sin guía y con guía, y el cambio con su intervalo del 95 %. ' +
      filas.filter(function (f) { return f.e; })
        .map(function (f) { return f.a.nombre + ': ' + G.pp(f.e.delta) + ', ' + f.lectura; }).join('; ') + '.';

    var tabla = G.tablaOculta(paso.lamina.titulo,
      [col[0], col[1], col[2], col[3], col[4], TEXTOS.intervalo, TEXTOS.lectura],
      filas.map(function (f) {
        return [f.a.nombre, G.n(f.a.parametros, 0),
          G.pct(f.sin.f1) + ', ' + f.epocasSin,
          f.con ? G.pct(f.con.f1) + ', ' + f.epocasCon : tx.sinPar,
          f.e ? G.signo(f.e.delta) : tx.sinPar,
          f.e ? rango(f.e.inf, f.e.sup) : tx.sinPar,
          f.lectura];
      }));

    return V.lamina(paso, [
      ancha(efectoAncho(tx, filas, descripcion)),
      estrecha(
        G.leyenda([{ tipo: 'sin', texto: col[2] }, { tipo: 'con', texto: col[3] }]),
        efectoEstrecho(tx, filas, descripcion)),
      tabla
    ]);
  });

  /* ====================================================================================
     El mejor modelo: F1 en prueba de las siete configuraciones
     ==================================================================================== */
  var MARCAS_F1 = [94, 95, 96, 97, 98];   /* el eje no empieza en cero: por eso son puntos y no barras */

  function ejeF1(svg, x, yEje, marcas) {
    svg.appendChild(G.ejeX({ escala: x, y: yEje, marcas: marcas.map(function (v) { return { v: v, t: G.pct(v, 0) }; }) }));
    marcas.forEach(function (v) { svg.appendChild(G.linea(x(v), yEje, x(v), yEje + 5, 'eje__linea')); });
  }
  function marcaDe(m, cx, cy, i) {
    return G.surge(m.guia ? G.marcaCon(cx, cy) : G.marcaSin(cx, cy), i + 1);
  }
  function condicion(m) { return (m.guia ? TEXTOS.con : TEXTOS.sin).toLowerCase(); }

  /* ---------- Lienzo ancho ---------- */
  var MJ = {
    ancho: 1100,
    xArq: 14,           /* nombre de la arquitectura */
    xCond: 178,         /* condición: sin guía o con guía */
    xa: 296, xb: 700,   /* escala del F1, de 94 a 98 % */
    xF1: 808, xErr: 952, xPar: 1086,   /* borde derecho de las columnas de cifras */
    yCabeza: 14, yFilas: 30,
    paso: 35,           /* alto de una fila */
    hueco: 12,          /* separación entre arquitecturas */
    extra: 27           /* renglón de la nota del modelo elegido */
  };

  function mejorAncho(tx, filas, c) {
    var x = G.escala(MARCAS_F1[0], MARCAS_F1[MARCAS_F1.length - 1], MJ.xa, MJ.xb);
    var cursor = MJ.yFilas;
    var geo = filas.map(function (f) {
      if (f.primera && f.grupo > 0) cursor += MJ.hueco;
      var g = { arriba: cursor, y: cursor + MJ.paso / 2 };
      cursor += MJ.paso;
      if (f.elegido) { g.yNota = cursor + MJ.extra / 2 - 3; cursor += MJ.extra; }
      g.abajo = cursor;
      return g;
    });
    var yEje = cursor + 6;
    var svg = G.lienzo(MJ.ancho, yEje + 32, c.descripcion, 'ef-lienzo');

    svg.appendChild(centro(MJ.xa, MJ.yCabeza, tx.eje, 'tx--2 tx--s'));
    svg.appendChild(centro(MJ.xErr, MJ.yCabeza, c.cabezaErrores, 'tx--2 tx--s', 'end'));
    svg.appendChild(centro(MJ.xPar, MJ.yCabeza, c.cabezaParametros, 'tx--2 tx--s', 'end'));
    ejeF1(svg, x, yEje, MARCAS_F1);

    /* El F1 de la CNN base, como línea de comparación para las demás filas. */
    svg.appendChild(G.linea(x(c.cnn.f1), geo[c.iCnn].y, x(c.cnn.f1), yEje, 'ef-ref'));

    filas.forEach(function (f, i) {
      var m = f.m;
      var y = geo[i].y;
      var g = s('g', { class: 'ef-fila' });
      if (f.primera && f.grupo > 0) {
        svg.appendChild(G.linea(0, geo[i].arriba - MJ.hueco / 2, MJ.ancho, geo[i].arriba - MJ.hueco / 2, 'ef-separador'));
      }
      if (f.primera) g.appendChild(centro(MJ.xArq, y, f.a.nombre, 'ef-arq'));
      if (!f.unica) g.appendChild(centro(MJ.xCond, y, condicion(m), f.elegido ? null : 'tx--2'));

      g.appendChild(G.linea(MJ.xa, y, MJ.xb, y, 'eje__guia'));
      /* La ventaja sobre la CNN base: de su F1 al del modelo elegido */
      if (f.elegido && c.comp) g.appendChild(G.crea(G.linea(x(c.cnn.f1), y, x(m.f1) - 8, y, 'ef-tramo'), 9));
      g.appendChild(marcaDe(m, x(m.f1), y, i));

      g.appendChild(centro(MJ.xF1, y, G.pct(m.f1), 'ef-f1', 'end'));
      g.appendChild(centro(MJ.xErr, y, G.n(m.errores, 0), null, 'end'));
      g.appendChild(centro(MJ.xPar, y, G.n(m.parametros, 0), 'tx--2', 'end'));
      g.appendChild(zona(0, geo[i].arriba + 2, MJ.ancho, MJ.paso - 4, f.detalle, f.etiqueta));
      svg.appendChild(g);
    });

    /* El modelo elegido: recuadro, rótulo y su ventaja sobre la CNN base */
    if (c.iElegido >= 0) {
      var e = geo[c.iElegido];
      svg.appendChild(centro(MJ.xArq, e.yNota, tx.elegido, 'ef-nota'));
      if (c.comp) {
        var nota = centro(x(c.cnn.f1) + 12, e.yNota, '', 'ef-nota');
        nota.appendChild(s('tspan', null, G.pp(c.comp.delta)));
        nota.appendChild(s('tspan', { class: 'ef-nota__resto' }, ' ' + tx.ventaja));
        svg.appendChild(nota);
      }
      svg.appendChild(G.crea(s('rect', {
        class: 'resalte ef-resalte', x: 1, y: e.arriba + 1.5, width: MJ.ancho - 2, height: e.abajo - e.arriba - 3
      }), 10));
    }
    return svg;
  }

  /* ---------- Lienzo compacto: el nombre de la arquitectura en su propio renglón ---------- */
  var MJE = {
    ancho: 380,
    xArq: 10, xCond: 24,
    xa: 132, xb: 292,     /* escala del F1 */
    xF1: 370,             /* borde derecho del valor */
    yCabeza: 12, yFilas: 26,
    paso: 31,             /* fila de una configuración */
    cabeza: 28,           /* renglón con el nombre de la arquitectura */
    hueco: 12,
    renglon: 22           /* renglones de la nota del modelo elegido */
  };

  function mejorEstrecho(tx, filas, c) {
    var x = G.escala(MARCAS_F1[0], MARCAS_F1[MARCAS_F1.length - 1], MJE.xa, MJE.xb);
    /* La nota del modelo elegido, en renglones cortos: el rótulo y la ventaja partida en el punto y coma. */
    var notas = [[tx.elegido, '']];
    if (c.comp) {
      var partes = tx.ventaja.split('; ');
      notas.push([G.pp(c.comp.delta), ' ' + partes[0] + (partes.length > 1 ? ';' : '')]);
      if (partes.length > 1) notas.push(['', partes.slice(1).join('; ')]);
    }

    var cursor = MJE.yFilas;
    var geo = filas.map(function (f) {
      var g = {};
      if (f.primera && f.grupo > 0) { cursor += MJE.hueco; g.ySeparador = cursor - MJE.hueco / 2; }
      if (f.primera && !f.unica) { g.yNombre = cursor + MJE.cabeza / 2 + 2; cursor += MJE.cabeza; }
      g.arriba = cursor;
      g.y = cursor + MJE.paso / 2;
      cursor += MJE.paso;
      if (f.elegido) {
        g.yNotas = notas.map(function (_, k) { return cursor + MJE.renglon * (k + 0.5) - 2; });
        cursor += MJE.renglon * notas.length + 6;
      }
      g.abajo = cursor;
      return g;
    });
    var yEje = cursor + 6;
    var svg = G.lienzo(MJE.ancho, yEje + 32, c.descripcion, 'ef-lienzo');

    svg.appendChild(centro(MJE.xa, MJE.yCabeza, tx.eje, 'tx--2 tx--s'));
    ejeF1(svg, x, yEje, [94, 96, 98]);

    /* El F1 de la CNN base baja hasta la fila del modelo elegido. */
    if (c.iElegido >= 0 && c.comp) {
      svg.appendChild(G.linea(x(c.cnn.f1), geo[c.iCnn].y, x(c.cnn.f1), geo[c.iElegido].y, 'ef-ref'));
    }

    filas.forEach(function (f, i) {
      var m = f.m;
      var y = geo[i].y;
      var g = s('g', { class: 'ef-fila' });
      if (geo[i].ySeparador) svg.appendChild(G.linea(0, geo[i].ySeparador, MJE.ancho, geo[i].ySeparador, 'ef-separador'));
      if (geo[i].yNombre) svg.appendChild(centro(MJE.xArq, geo[i].yNombre, f.a.nombre, 'ef-arq'));

      if (f.unica) g.appendChild(centro(MJE.xArq, y, f.a.nombre, 'ef-arq'));
      else g.appendChild(centro(MJE.xCond, y, condicion(m), f.elegido ? 'tx--s' : 'tx--2 tx--s'));

      g.appendChild(G.linea(MJE.xa, y, MJE.xb, y, 'eje__guia'));
      if (f.elegido && c.comp) g.appendChild(G.crea(G.linea(x(c.cnn.f1), y, x(m.f1) - 8, y, 'ef-tramo'), 9));
      g.appendChild(marcaDe(m, x(m.f1), y, i));
      g.appendChild(centro(MJE.xF1, y, G.pct(m.f1), null, 'end'));
      g.appendChild(zona(0, geo[i].arriba + 2, MJE.ancho, MJE.paso - 4, f.detalle, f.etiqueta));
      svg.appendChild(g);
    });

    if (c.iElegido >= 0) {
      var e = geo[c.iElegido];
      notas.forEach(function (n, k) {
        var t = centro(MJE.xArq, e.yNotas[k], '', 'tx--s');
        if (n[0]) t.appendChild(s('tspan', null, n[0]));
        if (n[1]) t.appendChild(s('tspan', { class: 'ef-nota__resto' }, n[0] ? n[1] : n[1].replace(/^ /, '')));
        svg.appendChild(t);
      });
      svg.appendChild(G.crea(s('rect', {
        class: 'resalte ef-resalte', x: 1, y: e.arriba + 1, width: MJE.ancho - 2, height: e.abajo - e.arriba - 2
      }), 10));
    }
    return svg;
  }

  V.registrar('mejor', function (paso) {
    var tx = paso.lamina.textos;
    var prueba = D.particion.test;
    var c = {
      cnn: G.modelo('cnn'),
      /* La comparación de los datos es la de Self-Attention sin guía con la CNN base. */
      comp: D.elegido === 'self_sin' ? D.comparaciones.selfVsCnn : null,
      cabezaErrores: mayuscula(tx.errores) + ' (' + TEXTOS.de + ' ' + G.n(prueba, 0) + ')',
      cabezaParametros: mayuscula(tx.parametros),
      iCnn: 0, iElegido: -1
    };

    /* Una fila por configuración, agrupadas por arquitectura. */
    var filas = [];
    D.arquitecturas.forEach(function (a, ia) {
      var modelos = D.modelos.filter(function (m) { return m.arq === a.id; });
      modelos.forEach(function (m, k) {
        var f = { a: a, m: m, grupo: ia, primera: k === 0, unica: modelos.length === 1, elegido: m.id === D.elegido };
        if (m.id === c.cnn.id) c.iCnn = filas.length;
        if (f.elegido) c.iElegido = filas.length;
        f.detalle = [m.nombre,
          [tx.eje, G.n(m.f1)],
          [TEXTOS.f1Validacion, G.n(m.f1Val)],
          [mayuscula(tx.errores), G.n(m.errores, 0) + ' ' + TEXTOS.de + ' ' + G.n(prueba, 0)],
          [c.cabezaParametros, G.n(m.parametros, 0)]];
        if (f.elegido && c.comp) {
          f.detalle.push([TEXTOS.sobreCnn, G.pp(c.comp.delta)]);
          f.detalle.push([TEXTOS.intervalo, rango(c.comp.inf, c.comp.sup)]);
        }
        f.etiqueta = m.nombre + ': ' + G.pct(m.f1) + ' de F1 macro en prueba, ' + G.n(m.errores, 0) + ' ' + tx.errores +
          (f.elegido ? '. ' + tx.elegido : '');
        filas.push(f);
      });
    });
    var elegido = c.iElegido >= 0 ? filas[c.iElegido].m : null;
    c.descripcion = 'F1 macro en prueba de las siete configuraciones.' +
      (elegido ? ' El más alto es el de ' + elegido.nombre + ', con ' + G.pct(elegido.f1) + '.' : '');

    var muestraCnn = s('svg', { class: 'leyenda-g__muestra', viewBox: '0 0 28 16', 'aria-hidden': 'true' },
      G.linea(14, -1, 14, 17, 'ef-ref'));

    var tabla = G.tablaOculta(paso.lamina.titulo,
      [TEXTOS.configuracion, tx.eje, c.cabezaErrores, c.cabezaParametros],
      filas.map(function (f) {
        return [f.m.nombre + (f.elegido ? ' (' + tx.elegido.toLowerCase() + ')' : ''),
          G.n(f.m.f1), G.n(f.m.errores, 0), G.n(f.m.parametros, 0)];
      }));

    return V.lamina(paso, h('div', { class: 'pila' },
      G.leyenda([
        { tipo: 'sin', texto: TEXTOS.sin },
        { tipo: 'con', texto: TEXTOS.con },
        { nodo: muestraCnn, texto: TEXTOS.f1Cnn }
      ]),
      ancha(mejorAncho(tx, filas, c)),
      estrecha(mejorEstrecho(tx, filas, c)),
      tabla));
  });
})();
