/* Láminas del grupo «planteo»: la pregunta (el diseño del experimento) y los datos. */
(function () {
  'use strict';

  var D = window.DATOS;
  var G = window.G;
  var V = window.Vista;
  var h = window.Motor.h;
  var s = window.Motor.s;

  /* Cadenas cortas que no están en el guion. */
  var TEXTOS = {
    configuraciones: 'configuraciones',
    parametros: 'Parámetros',
    arquitectura: 'Arquitectura',
    clase: 'Clase',
    total: 'Total',
    parte: 'Parte del total',
    ejemplo: 'Ejemplo de la clase',
    particion: 'Partición de las imágenes'
  };

  /* ====================================================================
     Pregunta: las siete configuraciones como rejilla de arquitectura × guía
     ==================================================================== */

  /* Cada par tiene dos configuraciones: sin guía y con guía. */
  var POR_PAR = 2;

  /* Geometría en unidades del viewBox. La ancha se proyecta; la estrecha es para el móvil. */
  var ANCHA = {
    id: 'ancho', ancho: 1100, alto: 360,
    xNombre: 44, xSin: 336, xCon: 756, radio: 12,
    yCabeza: 18, y: [78, 150, 210, 270],
    lineaSinAtencion: 18, interlinea: 22,
    resalte: { margenX: 32, margenY: 27 },
    par: { y: 321, lineas: 60 },
    llave: { x: 812, ancho: 20, margen: 25 },
    suma: { xOp: 866, x: 892, xFin: 1076, yRaya: 306, yTotal: 336 }
  };
  var ESTRECHA = {
    id: 'estrecho', ancho: 400, alto: 372,
    xNombre: 0, xSin: 196, xCon: 330, radio: 11,
    yCabeza: 14, y: [62, 134, 188, 242],
    lineaSinAtencion: 18, interlinea: 20,
    resalte: { margenX: 28, margenY: 25 },
    par: { y: 298, lineas: 30 },
    ecuacion: { x: 200, y: 352 }
  };

  /* Parte un texto en líneas de hasta `max` caracteres, sin cortar palabras. */
  function trozos(texto, max) {
    var lineas = [];
    var actual = '';
    String(texto).split(' ').forEach(function (p) {
      if (actual && (actual + ' ' + p).length > max) { lineas.push(actual); actual = p; }
      else actual = actual ? actual + ' ' + p : p;
    });
    if (actual) lineas.push(actual);
    return lineas;
  }
  /* Texto SVG de una o varias líneas, centrado en vertical alrededor de `y`. */
  function parrafo(x, y, texto, max, interlinea, attrs) {
    var lineas = trozos(texto, max);
    var a = { x: x, y: y - (lineas.length - 1) * interlinea / 2, 'dominant-baseline': 'central' };
    if (attrs) Object.keys(attrs).forEach(function (k) { a[k] = attrs[k]; });
    var t = s('text', a);
    lineas.forEach(function (l, i) { t.appendChild(s('tspan', { x: x, dy: i ? interlinea : 0 }, l)); });
    return t;
  }
  /* Llave «}» vertical con la punta hacia la derecha, como el Brace de Manim. */
  function llave(x, y0, y1, ancho) {
    var xm = x + ancho / 2, x1 = x + ancho, ym = (y0 + y1) / 2, q = ancho * 0.8;
    return 'M' + x + ' ' + y0 + 'Q' + xm + ' ' + y0 + ' ' + xm + ' ' + (y0 + q) +
      'L' + xm + ' ' + (ym - q) + 'Q' + xm + ' ' + ym + ' ' + x1 + ' ' + ym +
      'Q' + xm + ' ' + ym + ' ' + xm + ' ' + (ym + q) +
      'L' + xm + ' ' + (y1 - q) + 'Q' + xm + ' ' + y1 + ' ' + x + ' ' + y1;
  }

  /* Una fila por arquitectura, con su configuración sin guía y, si existe, con guía. */
  function filasDelDiseno() {
    return D.arquitecturas.map(function (a) {
      var ms = D.modelos.filter(function (m) { return m.arq === a.id; });
      return {
        arq: a,
        sin: ms.filter(function (m) { return !m.guia; })[0],
        con: ms.filter(function (m) { return m.guia; })[0] || null
      };
    });
  }

  function dibujaDiseno(g, tx, filas, cuenta) {
    var svg = G.lienzo(g.ancho, g.alto, cuenta.descripcion, 'pl-lienzo pl-lienzo--' + g.id);

    [[g.xSin, tx.sin], [g.xCon, tx.con]].forEach(function (c) {
      svg.appendChild(G.texto(c[0], g.yCabeza, c[1], { class: 'pl-cabeza', 'text-anchor': 'middle', 'dominant-baseline': 'central' }));
    });

    function zona(x, y, m, f) {
      var titulo = f.con ? f.arq.largo + ', ' + (m.guia ? tx.con : tx.sin).toLowerCase() : f.arq.largo;
      var r = s('rect', { class: 'pl-zona', x: x - 30, y: y - 24, width: 60, height: 48 });
      G.pista(r, [titulo, [TEXTOS.parametros, G.n(m.parametros, 0)]],
        titulo + ': ' + G.n(m.parametros, 0) + ' ' + TEXTOS.parametros.toLowerCase());
      return r;
    }

    var yPares = [];
    var ySolos = [];
    filas.forEach(function (f, i) {
      var y = g.y[i];
      var fila = s('g', { class: 'pl-fila' });
      fila.appendChild(G.texto(g.xNombre, y, f.arq.nombre, { class: 'pl-arq', 'dominant-baseline': 'central' }));
      if (f.con) {
        /* El par: un trazo une la misma arquitectura sin guía y con guía. */
        fila.appendChild(G.crea(G.linea(g.xSin, y, g.xCon, y, 'pl-enlace'), 1 + yPares.length));
        fila.appendChild(G.marcaSin(g.xSin, y, g.radio));
        fila.appendChild(G.surge(G.marcaCon(g.xCon, y, g.radio), 6 + yPares.length));
        fila.appendChild(zona(g.xSin, y, f.sin, f));
        fila.appendChild(zona(g.xCon, y, f.con, f));
        yPares.push(y);
      } else {
        fila.appendChild(G.marcaSin(g.xSin, y, g.radio));
        fila.appendChild(parrafo(g.xCon, y, tx.sinAtencion, g.lineaSinAtencion, g.interlinea,
          { class: 'pl-vacio', 'text-anchor': 'middle' }));
        fila.appendChild(zona(g.xSin, y, f.sin, f));
        ySolos.push(y);
      }
      svg.appendChild(fila);
    });

    /* El rectángulo señala un par y el rótulo dice, una sola vez, qué es. */
    var yUltimo = yPares[yPares.length - 1];
    var rx = g.xSin - g.resalte.margenX;
    svg.appendChild(G.crea(s('rect', {
      class: 'resalte', x: rx, y: yUltimo - g.resalte.margenY,
      width: g.xCon + g.resalte.margenX - rx, height: g.resalte.margenY * 2
    }), 10));
    svg.appendChild(G.surge(parrafo((g.xSin + g.xCon) / 2, g.par.y, tx.par, g.par.lineas, g.interlinea,
      { class: 'pl-par', 'text-anchor': 'middle' }), 11));

    if (g.llave) {
      /* Proyección: la cuenta va en columna, cada sumando junto a sus filas. */
      var y0 = yPares[0] - g.llave.margen;
      var y1 = yUltimo + g.llave.margen;
      var ym = (y0 + y1) / 2;
      svg.appendChild(G.crea(s('path', { class: 'pl-llave', d: llave(g.llave.x, y0, y1, g.llave.ancho) }), 8));
      var suma = s('g', { class: 'pl-suma' });
      ySolos.forEach(function (y) {
        suma.appendChild(G.texto(g.suma.x, y, cuenta.solos, { class: 'pl-num', 'dominant-baseline': 'central' }));
      });
      suma.appendChild(G.texto(g.suma.xOp, ym, '+', { class: 'pl-op', 'text-anchor': 'middle', 'dominant-baseline': 'central' }));
      suma.appendChild(G.texto(g.suma.x, ym, cuenta.pares, { class: 'pl-num', 'dominant-baseline': 'central' }));
      suma.appendChild(G.linea(g.suma.xOp - 14, g.suma.yRaya, g.suma.xFin, g.suma.yRaya, 'pl-raya'));
      suma.appendChild(s('text', { class: 'pl-num', x: g.suma.x, y: g.suma.yTotal, 'dominant-baseline': 'central' },
        s('tspan', null, cuenta.total),
        s('tspan', { class: 'pl-unidad', dx: 3 }, ' ' + TEXTOS.configuraciones)));
      svg.appendChild(G.surge(suma, 9));
    } else {
      /* Móvil: la misma cuenta en una línea. */
      svg.appendChild(G.surge(s('text', { class: 'pl-num', x: g.ecuacion.x, y: g.ecuacion.y, 'text-anchor': 'middle', 'dominant-baseline': 'central' },
        s('tspan', null, cuenta.solos + ' + ' + cuenta.pares + ' = ' + cuenta.total),
        s('tspan', { class: 'pl-unidad', dx: 2 }, ' ' + TEXTOS.configuraciones)), 9));
    }
    return svg;
  }

  V.registrar('problematica', function (paso) {
    var l = paso.lamina;
    return V.lamina(paso, h('div', { class: 'problema-layout' },
      h('p', { class: 'problema-texto', text: l.problema }),
      h('section', { class: 'problema-proceso', 'aria-label': 'Del frotis a la revisión digital en laboratorio' },
        h('h3', { class: 'problema-proceso__titulo', text: 'Del frotis a la revisión digital en laboratorio' }),
        h('div', { class: 'problema-proceso__flujo' },
          h('article', { class: 'proceso-tarjeta proceso-tarjeta--frotis' },
            h('h4', { class: 'proceso-tarjeta__titulo', text: 'Frotis de sangre' }),
            h('div', { class: 'proceso-tarjeta__media proceso-tarjeta__media--frotis', 'aria-hidden': 'true' },
              h('span', { class: 'lamina-base' }),
              h('span', { class: 'lamina-muestra' }),
              h('span', { class: 'lamina-extremo' })),
            h('p', { class: 'proceso-tarjeta__texto', text: 'Se extiende la muestra en un portaobjetos.' })),
          h('div', { class: 'proceso-flecha', 'aria-hidden': 'true', text: '→' }),
          h('article', { class: 'proceso-tarjeta proceso-tarjeta--captura' },
            h('h4', { class: 'proceso-tarjeta__titulo', text: 'Captura digital' }),
            h('div', { class: 'proceso-tarjeta__media proceso-tarjeta__media--captura' },
              h('img', { src: 'img/clase-neutrofilo.jpg', alt: 'Imagen microscópica de neutrófilo' }),
              h('img', { src: 'img/clase-eosinofilo.jpg', alt: 'Imagen microscópica de eosinófilo' })),
            h('p', { class: 'proceso-tarjeta__texto', text: 'El analizador toma muchas fotos individuales.' })),
          h('div', { class: 'proceso-flecha', 'aria-hidden': 'true', text: '→' }),
          h('article', { class: 'proceso-tarjeta proceso-tarjeta--clasificacion' },
            h('h4', { class: 'proceso-tarjeta__titulo', text: 'Clasificación' }),
            h('div', { class: 'proceso-tarjeta__media proceso-tarjeta__media--texto' },
              h('span', { class: 'proceso-lista__item proceso-lista__item--a', text: 'Neutrófilo' }),
              h('span', { class: 'proceso-lista__item proceso-lista__item--b', text: 'Eosinófilo' })),
            h('p', { class: 'proceso-tarjeta__texto', text: 'El software sugiere un tipo celular por foto.' })),
          h('div', { class: 'proceso-flecha', 'aria-hidden': 'true', text: '→' }),
          h('article', { class: 'proceso-tarjeta proceso-tarjeta--revision' },
            h('h4', { class: 'proceso-tarjeta__titulo', text: 'Revisión y recuento' }),
            h('div', { class: 'proceso-tarjeta__media proceso-tarjeta__media--revision', 'aria-hidden': 'true' },
              h('span', { class: 'revision-linea revision-linea--1' }),
              h('span', { class: 'revision-linea revision-linea--2' }),
              h('span', { class: 'revision-linea revision-linea--3' })),
            h('p', { class: 'proceso-tarjeta__texto', text: 'El personal de hematología verifica y cuenta por tipo.' })))),
      h('div', { class: 'problema-aporte' }, h('strong', { text: 'Aporte' }), h('p', { text: l.aporte }))));
  });


  V.registrar('pregunta', function (paso) {
    var tx = paso.lamina.textos;
    var filas = filasDelDiseno();
    var pares = filas.filter(function (f) { return f.con; });
    var solos = filas.filter(function (f) { return !f.con; });
    var nombres = function (lista) { return lista.map(function (f) { return f.arq.nombre; }).join(', '); };
    var cuenta = {
      solos: G.n(solos.length, 0),
      pares: G.n(pares.length, 0) + ' × ' + G.n(POR_PAR, 0),
      total: G.n(D.modelos.length, 0),
      descripcion: 'Rejilla de las ' + G.n(D.modelos.length, 0) + ' configuraciones. ' + nombres(solos) +
        ' solo se entrena sin guía. ' + nombres(pares) + ' se entrenan en pares: la misma arquitectura sin guía y con guía.'
    };

    var tabla = G.tablaOculta(paso.lamina.titulo,
      [TEXTOS.arquitectura, tx.sin, tx.con, TEXTOS.parametros],
      filas.map(function (f) {
        return [f.arq.largo, f.sin.nombre, f.con ? f.con.nombre : tx.sinAtencion, G.n(f.arq.parametros, 0)];
      }));

    return V.lamina(paso, h('div', { class: 'pl-caja' },
      dibujaDiseno(ANCHA, tx, filas, cuenta),
      dibujaDiseno(ESTRECHA, tx, filas, cuenta),
      tabla));
  });

  /* ====================================================================
     Datos: las ocho clases con una foto cada una y la partición fija
     ==================================================================== */

  /* Barra fina que nace en cero y se dibuja al entrar. `fraccion` va de 0 a 1. */
  function barra(fraccion, i, clase) {
    var svg = s('svg', { class: 'pl-barra__trazo', viewBox: '0 0 100 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    svg.appendChild(G.crea(s('line', { class: 'pl-barra__valor', x1: 0, y1: 5, x2: (100 * fraccion).toFixed(2), y2: 5 }), i));
    return h('span', { class: 'pl-barra' + (clase ? ' ' + clase : '') }, svg);
  }

  V.registrar('datos', function (paso) {
    var tx = paso.lamina.textos;
    var mayor = Math.max.apply(null, D.clases.map(function (c) { return c.total; }));
    var imagenes = function (n) { return G.n(n, 0) + ' ' + tx.imagenes; };
    var mayuscula = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };

    /* Una columna por clase: nombre, foto, barra proporcional al total y el total. */
    var clases = D.clases.map(function (c, i) {
      var li = h('li', { class: 'pl-clase' },
        h('span', { class: 'pl-clase__nombre', text: c.nombre }),
        G.foto('img/clase-' + c.id + '.jpg', TEXTOS.ejemplo + ' ' + c.nombre.toLowerCase(), 'pl-clase__foto'),
        barra(c.total / mayor, 2 + i),
        h('span', { class: 'pl-clase__total', text: G.n(c.total, 0) }));
      G.pista(li, [
        c.nombre + ': ' + imagenes(c.total),
        [tx.train, G.n(c.train, 0)],
        [tx.val, G.n(c.val, 0)],
        [tx.test, G.n(c.test, 0)]
      ], c.nombre + ': ' + imagenes(c.total) + '. ' + tx.train + ', ' + G.n(c.train, 0) + '; ' +
        tx.val.toLowerCase() + ', ' + G.n(c.val, 0) + '; ' + tx.test.toLowerCase() + ', ' + G.n(c.test, 0) + '.');
      return G.surge(li, i);
    });

    /* La partición: tres tramos proporcionales, con su conteo y su parte del total. */
    var p = D.particion;
    var partes = [['train', tx.train], ['val', tx.val], ['test', tx.test]];
    var tramos = [];
    var rotulos = [];
    partes.forEach(function (parte, i) {
      var n = p[parte[0]];
      var tramo = barra(1, 9 + i, 'pl-tramo');
      tramo.style.flex = n + ' 1 0';
      tramo.setAttribute('role', 'img');
      G.pista(tramo, [parte[1], [mayuscula(tx.imagenes), G.n(n, 0)], [TEXTOS.parte, G.pct(100 * n / p.total, 1)]],
        parte[1] + ': ' + imagenes(n) + ', ' + G.pct(100 * n / p.total, 1) + ' del total');
      tramos.push(tramo);
      var li = h('li', { class: 'pl-rotulo' },
        h('span', { class: 'pl-rotulo__nombre', text: parte[1] }),
        h('span', { class: 'pl-rotulo__cifras' },
          h('span', { class: 'pl-rotulo__n', text: G.n(n, 0) }), ' ',
          h('span', { class: 'pl-rotulo__pct', text: G.pct(100 * n / p.total, 0) })));
      li.style.flex = n + ' 1 0';
      rotulos.push(G.surge(li, 10 + i));
    });

    var tabla = G.tablaOculta(paso.lamina.titulo,
      [TEXTOS.clase, tx.train, tx.val, tx.test, TEXTOS.total],
      D.clases.map(function (c) {
        return [c.nombre, G.n(c.train, 0), G.n(c.val, 0), G.n(c.test, 0), G.n(c.total, 0)];
      }).concat([[TEXTOS.total, G.n(p.train, 0), G.n(p.val, 0), G.n(p.test, 0), G.n(p.total, 0)]]));

    return V.lamina(paso, h('div', { class: 'pl-datos' },
      h('div', { class: 'pl-datos__caja' },
        h('ul', { class: 'pl-clases' }, clases),
        h('div', { class: 'pl-particion', role: 'group', 'aria-label': TEXTOS.particion },
          G.surge(h('p', { class: 'pl-particion__total', text: imagenes(p.total) }), 8),
          h('div', { class: 'pl-particion__barra' }, tramos),
          h('ul', { class: 'pl-particion__rotulos' }, rotulos))),
      tabla));
  });
})();
