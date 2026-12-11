/* Láminas del grupo «errores»: la matriz de confusión y la galería de errores. */
(function () {
  'use strict';

  var D = window.DATOS;
  var G = window.G;
  var V = window.Vista;
  var M = window.Motor;
  var h = M.h;
  var s = M.s;

  /* Cadenas cortas que no están en el guion. */
  var TEXTOS = {
    imagen: 'imagen',
    imagenes: 'imágenes',
    parteClase: 'Parte de la clase real',
    erroresPrueba: 'Errores en prueba',
    comoReal: 'Como clase real',
    comoPredicha: 'Como clase predicha',
    unCuadro: 'Un cuadro por modelo:',
    orden: 'En orden:',
    cadaUno: 'cada uno sin guía y con guía',
    confianza: 'Confianza',
    caso: 'Caso',
    descripcion: 'Matriz de confusión en prueba de',
    involucran: 'errores involucran al'
  };

  /* Posición del granulocito inmaduro entre las clases. */
  var GI = 0;
  D.clases.forEach(function (c, i) { if (c.id === 'granulocito') GI = i; });

  /* ---------- Matriz de confusión del modelo seleccionado ---------- */
  var CW = 51;         /* ancho de celda */
  var CH = 37;         /* alto de celda */
  var Y0 = 54;         /* borde superior de las celdas */
  var Y_TITULO = 11;
  var Y_ABREV = 37;
  var X0_COMPLETA = 194;   /* sitio para los nombres de clase completos */
  var X0_COMPACTA = 46;    /* en pantallas estrechas las filas llevan la abreviatura */

  V.registrar('confusion', function (paso) {
    var tx = paso.lamina.textos;
    var clases = D.clases;
    var n = clases.length;
    var actual = G.modelo(D.elegido);

    /* Una sola escala de intensidad para los siete modelos: el error más repetido de todos. */
    var maximo = 1;
    D.modelos.forEach(function (m) {
      m.confusion.forEach(function (fila, i) {
        fila.forEach(function (v, j) { if (i !== j && v > maximo) maximo = v; });
      });
    });

    function descripcion(m) {
      return TEXTOS.descripcion + ' ' + m.nombre + '. ' + G.n(m.erroresGI, 0) + ' ' + tx.de + ' ' +
        G.n(m.errores, 0) + ' ' + TEXTOS.involucran + ' ' + clases[GI].nombre.toLowerCase() + '.';
    }
    function cuantas(v) { return G.n(v, 0) + ' ' + (v === 1 ? TEXTOS.imagen : TEXTOS.imagenes); }
    function attrs(extra) {
      var a = { 'dominant-baseline': 'central' };
      Object.keys(extra).forEach(function (k) { a[k] = extra[k]; });
      return a;
    }

    /* Dibuja la matriz. `compacta`: filas con abreviatura, para que quepa entera en un móvil. */
    function construye(compacta) {
      var X0 = compacta ? X0_COMPACTA : X0_COMPLETA;
      var X1 = X0 + n * CW;
      var Y1 = Y0 + n * CH;
      var svg = G.lienzo(X1 + 4, Y1 + 2, descripcion(actual), 'er-lienzo' + (compacta ? ' er-lienzo--compacto' : ''));

      /* Cabecera: el modelo que se muestra, los nombres de los ejes y las abreviaturas de las columnas */
      var rotuloModelo;
      if (compacta) {
        rotuloModelo = G.texto((X1 + 4) / 2, Y_TITULO, actual.nombre, attrs({ class: 'tx--s', 'text-anchor': 'middle' }));
      } else {
        rotuloModelo = G.texto(X0 - 12, Y_TITULO, actual.nombre, attrs({ class: 'tx--s', 'text-anchor': 'end' }));
        svg.appendChild(G.texto(X0 - 12, Y_ABREV, tx.real, attrs({ class: 'tx--s tx--2 tx--it', 'text-anchor': 'end' })));
        svg.appendChild(G.texto((X0 + X1) / 2, Y_TITULO, tx.predicha, attrs({ class: 'tx--s tx--2 tx--it', 'text-anchor': 'middle' })));
      }
      svg.appendChild(rotuloModelo);
      clases.forEach(function (c, j) {
        var g = s('g', { class: 'er-eje' });
        g.appendChild(s('rect', { class: 'er-zona', x: X0 + j * CW, y: Y_ABREV - 13, width: CW, height: 26 }));
        g.appendChild(G.texto(X0 + (j + 0.5) * CW, Y_ABREV, c.abrev,
          attrs({ class: 'er-rotulo' + (j === GI ? ' er-rotulo--gi' : ''), 'text-anchor': 'middle' })));
        G.pista(g, c.nombre, tx.predicha + ': ' + c.nombre);
        svg.appendChild(g);
      });

      /* Celdas: se crean una vez y se rellenan con el modelo seleccionado */
      var celdas = [];
      clases.forEach(function (c, i) {
        var fila = s('g', { class: 'er-fila' });
        var yc = Y0 + (i + 0.5) * CH;
        var rotulo = G.texto(X0 - (compacta ? 10 : 12), yc, compacta ? c.abrev : c.nombre,
          attrs({ class: 'er-rotulo' + (i === GI ? ' er-rotulo--gi' : ''), 'text-anchor': 'end' }));
        if (compacta) {
          var g0 = s('g', { class: 'er-eje' });
          g0.appendChild(s('rect', { class: 'er-zona', x: 0, y: yc - CH / 2, width: X0, height: CH }));
          g0.appendChild(rotulo);
          G.pista(g0, c.nombre, tx.real + ': ' + c.nombre);
          fila.appendChild(g0);
        } else fila.appendChild(rotulo);
        celdas[i] = [];
        clases.forEach(function (p, j) {
          var xc = X0 + (j + 0.5) * CW;
          var g = s('g', { class: 'er-celda', tabindex: '-1' });
          var fondo = s('rect', { class: 'er-celda__fondo', x: X0 + j * CW + 1.5, y: Y0 + i * CH + 1.5, width: CW - 3, height: CH - 3 });
          var cifra = G.texto(xc, yc, '', attrs({ class: 'er-celda__cifra', 'text-anchor': 'middle' }));
          g.appendChild(fondo);
          g.appendChild(s('circle', { class: 'er-celda__punto', cx: xc, cy: yc, r: 1.6 }));
          g.appendChild(cifra);
          G.pista(g, function () {
            var v = actual.confusion[i][j];
            return [cuantas(v),
              [tx.real, c.nombre],
              [tx.predicha, p.nombre],
              [TEXTOS.parteClase, G.pct(v / D.errores.porClase[i] * 100, 1)]];
          });
          celdas[i][j] = { g: g, fondo: fondo, cifra: cifra };
          fila.appendChild(g);
        });
        svg.appendChild(G.surge(fila, i));
      });

      /* La fila y la columna del granulocito inmaduro, señaladas con un solo trazo en cruz */
      var xa = X0 + GI * CW, xb = xa + CW, ya = Y0 + GI * CH, yb = ya + CH;
      svg.appendChild(G.crea(s('path', {
        class: 'resalte',
        d: 'M' + xa + ' ' + Y0 + 'H' + xb + 'V' + ya + 'H' + X1 + 'V' + yb + 'H' + xb + 'V' + Y1 +
          'H' + xa + 'V' + yb + 'H' + X0 + 'V' + ya + 'H' + xa + 'Z'
      }), 7));

      function pinta(m) {
        rotuloModelo.textContent = m.nombre;
        svg.setAttribute('aria-label', descripcion(m));
        m.confusion.forEach(function (fila, i) {
          fila.forEach(function (v, j) {
            var c = celdas[i][j];
            var tipo = v === 0 ? 'cero' : (i === j ? 'acierto' : 'error');
            c.g.setAttribute('data-tipo', tipo);
            /* Las celdas en cero no se recorren con Tab, pero sí responden al cursor. */
            c.g.setAttribute('tabindex', v === 0 ? '-1' : '0');
            c.g.setAttribute('aria-label', tx.real + ': ' + clases[i].nombre + '. ' + tx.predicha + ': ' + clases[j].nombre + '. ' + cuantas(v) + '.');
            c.cifra.textContent = v === 0 ? '' : G.n(v, 0);
            c.fondo.style.fillOpacity = tipo === 'error' ? (0.2 + 0.6 * Math.pow(v / maximo, 0.75)).toFixed(3) : '';
          });
        });
      }
      return { svg: svg, pinta: pinta };
    }

    function tabla(m) {
      return G.tablaOculta(TEXTOS.descripcion + ' ' + m.nombre,
        [tx.real].concat(clases.map(function (c) { return tx.predicha + ': ' + c.nombre; })),
        clases.map(function (c, i) {
          return [c.nombre].concat(m.confusion[i].map(function (v) { return G.n(v, 0); }));
        }));
    }
    var tablaNodo = tabla(actual);

    /* La matriz se vuelve a dibujar si la pantalla cruza el ancho de un móvil. */
    var estrecha = window.matchMedia ? window.matchMedia('(max-width: 560px)') : null;
    var caja = h('div', { class: 'desliza er-matriz' });
    var matriz = null;
    function monta() {
      matriz = construye(!!(estrecha && estrecha.matches));
      caja.replaceChildren(matriz.svg);
      matriz.pinta(actual);
    }
    monta();
    if (estrecha && estrecha.addEventListener) {
      var alCambiar = function () {
        if (caja.isConnected) monta();
        else estrecha.removeEventListener('change', alCambiar);
      };
      estrecha.addEventListener('change', alCambiar);
    }

    /* Al lado: qué parte de los errores de cada modelo involucra al granulocito inmaduro.
       Cada fila es también el botón que cambia la matriz. */
    var botones = [];
    function elegir(m) {
      actual = m;
      botones.forEach(function (b, k) { b.setAttribute('aria-pressed', D.modelos[k] === m ? 'true' : 'false'); });
      matriz.pinta(m);
      var nueva = tabla(m);
      tablaNodo.replaceWith(nueva);
      tablaNodo = nueva;
    }
    var filas = D.modelos.map(function (m, k) {
      var parte = m.erroresGI / m.errores * 100;
      var comoReal = 0, comoPredicha = 0;
      m.confusion.forEach(function (fila, i) {
        fila.forEach(function (v, j) {
          if (i === j) return;
          if (i === GI) comoReal += v;
          if (j === GI) comoPredicha += v;
        });
      });
      var valor = h('span', { class: 'er-barra__valor' });
      valor.style.width = parte.toFixed(2) + '%';
      valor.style.setProperty('--i', k);
      var b = h('button', { type: 'button', class: 'selector__boton er-modelo', 'aria-pressed': m === actual ? 'true' : 'false' },
        h('span', { class: 'er-modelo__nombre' }, h('span', { text: m.nombre })),
        h('span', { class: 'er-barra', 'aria-hidden': 'true' }, valor),
        h('span', { class: 'er-modelo__cuenta', text: G.n(m.erroresGI, 0) + ' ' + tx.de + ' ' + G.n(m.errores, 0) }),
        h('span', { class: 'er-modelo__pct', text: G.pct(parte, 0) }));
      b.addEventListener('click', function () { elegir(m); });
      G.pista(b, [m.nombre,
        [TEXTOS.erroresPrueba, G.n(m.errores, 0)],
        [tx.parte, G.n(m.erroresGI, 0) + ' (' + G.pct(parte, 1) + ')'],
        [TEXTOS.comoReal, G.n(comoReal, 0)],
        [TEXTOS.comoPredicha, G.n(comoPredicha, 0)]]);
      botones.push(b);
      return b;
    });
    var panel = h('div', { class: 'selector er-modelos', role: 'group', 'aria-label': tx.selector },
      h('div', { class: 'er-cabeza' },
        h('span', { class: 'er-cabeza__modelo', text: tx.selector }),
        h('span', { class: 'er-cabeza__parte', text: tx.parte })),
      filas,
      h('div', { class: 'er-escala', 'aria-hidden': 'true' },
        h('span', { text: G.pct(0, 0) }),
        h('span', { text: G.pct(100, 0) })));

    return V.lamina(paso, h('div', { class: 'er-conf' }, caja, panel, tablaNodo));
  });

  /* ---------- Galería: seis errores del modelo elegido y qué hacen con ellos los siete modelos ---------- */
  V.registrar('galeria', function (paso) {
    var tx = paso.lamina.textos;
    var total = D.modelos.length;

    var casos = D.galeria.map(function (c, k) {
      var real = D.clases[c.real].nombre;
      var predicha = D.clases[c.predicha].nombre;

      /* Una marca por modelo, en el orden fijo de los datos y agrupadas por arquitectura.
         Cuadro lleno: falla. Cuadro hueco: acierta. */
      var arqPrevia = null;
      var marcas = c.predicciones.map(function (p) {
        var m = G.modelo(p.modelo);
        var estado = p.acierta ? tx.acierta : tx.falla;
        var clase = D.clases[p.clase].nombre;
        var li = h('li', {
          class: 'er-marca er-marca--' + (p.acierta ? 'acierta' : 'falla') +
            (arqPrevia && arqPrevia !== m.arq ? ' er-marca--grupo' : '')
        });
        arqPrevia = m.arq;
        G.pista(li, [m.nombre + ': ' + estado,
          [tx.predicha, clase],
          [TEXTOS.confianza, G.pct(p.prob, 1)]],
          m.nombre + ': ' + estado + '. ' + tx.predicha + ': ' + clase + ', ' + G.pct(p.prob, 1) + ' ' + tx.confianza + '.');
        return li;
      });

      var todos = c.fallan === total;
      var fallan = h('p', { class: 'er-fallan' + (todos ? ' er-fallan--todos' : ''), text: tx.fallan + ' ' + c.fallan + ' ' + tx.de7 });
      if (todos) {
        /* SurroundingRectangle sobre los casos que fallan los siete modelos. El lienzo no lleva
           viewBox: así el trazo se mide en píxeles y se dibuja entero a cualquier tamaño. */
        fallan.appendChild(s('svg', { class: 'er-marco', 'aria-hidden': 'true' },
          G.crea(s('rect', { class: 'resalte', x: 0, y: 0, width: '100%', height: '100%' }), 5)));
      }

      var figura = h('figure', { class: 'er-caso' },
        G.foto(c.img, TEXTOS.caso + ' ' + c.caso + '. ' + tx.real + ': ' + real + '. ' + tx.predicha + ': ' + predicha + '.'),
        h('figcaption', { class: 'er-caso__pie' },
          h('dl', { class: 'er-datos' },
            h('div', { class: 'er-dato' }, h('dt', { text: tx.real }), h('dd', { text: real })),
            h('div', { class: 'er-dato' }, h('dt', { text: tx.predicha }), h('dd', { text: predicha }))),
          h('p', { class: 'er-confianza', text: G.pct(c.confianza, 1) + ' ' + tx.confianza }),
          h('ul', { class: 'er-tira', 'aria-label': tx.fallan + ' ' + c.fallan + ' ' + tx.de7 }, marcas),
          fallan));
      return h('div', { class: 'er-hueco' }, G.surge(figura, k * 1.5));
    });

    var nombres = D.arquitecturas.map(function (a) { return a.nombre; });
    var orden = TEXTOS.orden + ' ' + nombres[0] + '; ' + nombres.slice(1, -1).join(', ') + ' y ' +
      nombres[nombres.length - 1] + ', ' + TEXTOS.cadaUno + '.';
    var leyenda = h('ul', { class: 'leyenda-g er-leyenda' },
      h('li', { class: 'leyenda-g__item', text: TEXTOS.unCuadro }),
      h('li', { class: 'leyenda-g__item' },
        h('span', { class: 'er-marca er-marca--falla', 'aria-hidden': 'true' }), h('span', { text: tx.falla })),
      h('li', { class: 'leyenda-g__item' },
        h('span', { class: 'er-marca er-marca--acierta', 'aria-hidden': 'true' }), h('span', { text: tx.acierta })),
      h('li', { class: 'leyenda-g__item er-leyenda__orden' }, h('span', null, M.frase(orden))));

    return V.lamina(paso, h('div', { class: 'pila er-galeria' },
      leyenda,
      h('div', { class: 'er-casos' }, casos)));
  });
})();
