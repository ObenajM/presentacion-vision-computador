/* Láminas del grupo «guia»: la pérdida auxiliar y la cobertura de las pseudo-máscaras. */
(function () {
  'use strict';

  var D = window.DATOS;
  var G = window.G;
  var V = window.Vista;
  var P = window.PRESENTACION;
  var h = window.Motor.h;
  var s = window.Motor.s;

  /* Cadenas cortas que no están en el guion. */
  var TEXTOS = {
    altImagen: 'Fotografía de un eosinófilo rodeado de glóbulos rojos',
    altMascara: 'La misma fotografía con la pseudo-máscara superpuesta: ',
    conRegion: 'Con región válida',
    de: 'de',
    imagenes: 'imágenes',
    parteEntrenamiento: 'Parte del entrenamiento',
    parteClase: 'Parte de la clase',
    paramSin: 'Parámetros sin guía',
    paramCon: 'Parámetros con guía',
    sinNucleo: 'no tiene núcleo',
    clase: 'Clase',
    enEntrenamiento: 'Imágenes de entrenamiento',
    descCobertura: 'Parte de las imágenes de entrenamiento de cada clase que tiene pseudo-máscara válida, por región. ' +
      'El basófilo no tiene ninguna de núcleo ni de citoplasma y el monocito es la clase con menos máscaras de célula.'
  };

  /* Muestra de color de una región, para HTML. */
  function muestra(id) {
    return h('span', { class: 'gu-muestra gu-muestra--' + id, 'aria-hidden': 'true' });
  }
  function cuenta(n, total) {
    return G.n(n, 0) + ' ' + TEXTOS.de + ' ' + G.n(total, 0) + ' ' + TEXTOS.imagenes;
  }
  /* Un decimal calculado desde los conteos. El cero se escribe «0 %». */
  function parte(v) {
    return v === 0 ? G.pct(0, 0) : G.pct(v, 1);
  }

  /* ---------- La guía es una pérdida auxiliar ---------- */

  /* Pone la muestra de color delante de cada región nombrada en un texto del guion. */
  function conMuestras(texto) {
    var nodos = [];
    var resto = texto;
    while (resto) {
      var hallada = null;
      P.regiones.forEach(function (r) {
        var i = resto.toLowerCase().indexOf(r.nombre.toLowerCase());
        if (i >= 0 && (!hallada || i < hallada.i)) hallada = { i: i, r: r };
      });
      if (!hallada) { nodos.push(resto); break; }
      var fin = hallada.i + hallada.r.nombre.length;
      if (hallada.i > 0) nodos.push(resto.slice(0, hallada.i));
      nodos.push(h('span', { class: 'gu-region' }, muestra(hallada.r.id), resto.slice(hallada.i, fin)));
      resto = resto.slice(fin);
    }
    return nodos;
  }

  function flecha() {
    return s('svg', { class: 'gu-flecha__dibujo', viewBox: '0 0 40 12', 'aria-hidden': 'true' },
      s('path', { d: 'M1 6H37M31 1.5L37.5 6L31 10.5' }));
  }

  V.registrar('guia-perdida', function (paso) {
    var tx = paso.lamina.textos;
    var cob = D.cobertura;

    /* (1) Cinco paneles de una misma imagen: la foto y sus cuatro pseudo-máscaras */
    var lista = [{ id: 'imagen', rotulo: tx.panelImagen, alt: TEXTOS.altImagen }].concat(P.regiones.map(function (r) {
      return { id: r.id, region: r, rotulo: r.nombre, alt: TEXTOS.altMascara + r.nombre.toLowerCase() };
    }));
    var paneles = lista.map(function (p, i) {
      var panel = h('figure', { class: 'gu-panel' },
        G.foto('img/mascara-' + p.id + '.jpg', p.alt),
        h('figcaption', { class: 'gu-panel__pie' }, p.region ? muestra(p.id) : null, h('span', { text: p.rotulo })));
      if (p.region) {
        var c = cob[p.id];
        G.pista(panel, [
          p.region.nombre,
          [TEXTOS.conRegion, cuenta(c.n, cob.total)],
          [TEXTOS.parteEntrenamiento, parte(c.n / cob.total * 100)]
        ], p.region.nombre + ': ' + cuenta(c.n, cob.total) + ' de entrenamiento tienen pseudo-máscara válida');
      }
      return G.surge(panel, i);
    });
    var mascaras = h('figure', { class: 'gu-mascaras' },
      h('div', { class: 'gu-hueco' }, h('div', { class: 'gu-paneles' }, paneles)),
      G.surge(h('figcaption', { class: 'gu-pie', text: tx.pieMascaras }), 5));

    /* (2) La fórmula: el término de la guía va dentro del recuadro */
    var f = tx.formula;
    var op = function (signo) { return h('span', { class: 'gu-formula__op', text: signo }); };
    /* Recuadro en píxeles reales (sin viewBox), para que el trazo se dibuje completo */
    var recuadro = s('svg', { class: 'gu-recuadro', 'aria-hidden': 'true' },
      G.crea(s('rect', { class: 'resalte', x: 0, y: 0, width: '100%', height: '100%' }), 9));
    /* Los espacios entre piezas no se pintan (son cajas flexibles), pero quedan en el texto que se lee o se copia. */
    var formula = G.surge(h('p', { class: 'gu-formula' },
      h('span', { class: 'gu-formula__grupo' }, h('span', { text: f[0] }), ' ', op('=')), ' ',
      h('span', { class: 'gu-formula__grupo', text: f[1] }), ' ',
      h('span', { class: 'gu-formula__grupo' }, op('+'), ' ',
        h('span', { class: 'gu-formula__guia' },
          h('span', { text: G.n(D.config.peso_guia, 1) }), ' ', op('×'), ' ', h('span', { text: f[3] }),
          recuadro))), 7);

    /* (3) Qué atención se supervisa en cada arquitectura y con qué región */
    var libres = 0;
    var filas = tx.mapeo.map(function (m) {
      var a = D.arquitecturas.filter(function (x) { return x.nombre === m.arq; })[0];
      var par = a ? G.par(a.id) : null;
      /* Con una cabeza por región queda una cabeza sin supervisar. */
      var regiones = a ? D.atencion.filter(function (x) { return x.arq === a.id; }).length : 0;
      var conCabezas = regiones > 1 && regiones < P.hechos.cabezas;
      var fila = h('tr', { class: 'gu-fila' },
        h('th', { scope: 'row', class: 'gu-arq' }, window.Motor.frase(m.arq)),
        h('td', { class: 'gu-que', text: m.que }),
        h('td', { class: 'gu-flecha' }, flecha()),
        h('td', { class: 'gu-reg' }, conMuestras(m.region)));
      if (conCabezas) {
        libres += 1;
        fila.classList.add('gu-fila--cabezas');
      }
      if (par && par.sin && par.con) {
        G.pista(fila, [
          a.largo,
          [TEXTOS.paramSin, G.n(par.sin.parametros, 0)],
          [TEXTOS.paramCon, G.n(par.con.parametros, 0)]
        ]);
      }
      return fila;
    });
    /* La nota de la cabeza libre abarca las filas que tienen cabezas. */
    if (libres) {
      var primera = filas.filter(function (x) { return x.classList.contains('gu-fila--cabezas'); })[0];
      primera.appendChild(h('td', { class: 'gu-libre', rowspan: libres }, h('span', { class: 'gu-libre__texto', text: tx.libre })));
    }
    var mapeo = G.surge(h('div', { class: 'gu-mapeo' },
      h('table', { class: 'gu-tabla' },
        h('caption', { class: 'gu-tabla__titulo', text: tx.queSeGuia }),
        h('tbody', null, filas)),
      libres ? h('p', { class: 'gu-libre-suelta', text: tx.libre }) : null), 10);

    return V.lamina(paso, h('div', { class: 'gu-perdida' }, mascaras, formula, mapeo));
  });

  /* ---------- Cobertura de las pseudo-máscaras ---------- */
  /* Regiones en el orden de textos.columnas; célula y contorno comparten cobertura. */
  var COLUMNAS = [{ id: 'celula', borde: 'contorno' }, { id: 'nucleo' }, { id: 'citoplasma' }];
  /* Ceros que no son un fallo de la segmentación. */
  var NOTA_CELDA = { plaqueta: { nucleo: TEXTOS.sinNucleo } };

  /* Dos disposiciones de la misma tabla-gráfico. Ancha: las tres columnas comparten filas.
     Apilada (pantallas estrechas): una columna por banda, con sus propias filas.
     `x` es el 0 % de cada columna dentro de la banda; `barra`, el largo de 0 a 100 %. */
  var ANCHA = { ancho: 1040, bandas: [[0, 1, 2]], x: [236, 512, 788], barra: 172, valor: 70, paso: 32, entre: 0 };
  var APILADA = { ancho: 438, bandas: [[0], [1], [2]], x: [206], barra: 142, valor: 80, paso: 28, entre: 20, apilada: true };
  var Y_CABEZA = 16;
  var Y_FILA = 54;
  var Y_GUIA = 36;        /* donde empiezan las líneas de guía */
  var AIRE_TOTAL = 14;    /* separación extra antes de la fila del total */

  function filasCobertura(tx) {
    var filas = D.clases.map(function (c) {
      return { id: c.id, nombre: c.nombre, total: c.train, n: COLUMNAS.map(function (col) { return c.conMascara[col.id]; }) };
    });
    filas.push({
      id: 'total', nombre: tx.total, total: D.cobertura.total, esTotal: true,
      n: COLUMNAS.map(function (col) { return D.cobertura[col.id].n; })
    });
    filas.forEach(function (f) {
      f.pct = f.n.map(function (n) { return n / f.total * 100; });
    });
    return filas;
  }

  function figuraCobertura(tx, filas, geo) {
    var clases = filas.filter(function (f) { return !f.esTotal; });
    var yDe = function (i) { return Y_FILA + geo.paso * i + (filas[i].esTotal ? AIRE_TOTAL : 0); };
    var yTotal = yDe(filas.length - 1);
    var yEje = yTotal + 22;
    var altoBanda = yEje + 28;
    var alto = geo.bandas.length * altoBanda + (geo.bandas.length - 1) * geo.entre;
    var svg = G.lienzo(geo.ancho, alto, TEXTOS.descCobertura, 'gu-lienzo');

    /* Lo que sostiene la nota: la clase con menos máscaras de célula y la que no tiene ni núcleo ni citoplasma */
    var menor = clases.reduce(function (a, b) { return b.pct[0] < a.pct[0] ? b : a; });
    var resaltes = clases.filter(function (f) { return f.n[1] === 0 && f.n[2] === 0; })
      .map(function (f) { return { fila: f, columnas: [1, 2] }; })
      .concat([{ fila: menor, columnas: [0] }]);

    geo.bandas.forEach(function (banda, b) {
      var yb = b * (altoBanda + geo.entre);
      var escalas = banda.map(function (k, j) { return G.escala(0, 100, geo.x[j], geo.x[j] + geo.barra); });

      /* Una escala de 0 a 100 % por columna, y su encabezado con la muestra de la región */
      banda.forEach(function (k, j) {
        var x = escalas[j];
        var col = COLUMNAS[k];
        svg.appendChild(G.ejeX({
          escala: x, y: yb + yEje, rejilla: [yb + Y_GUIA, yb + yEje], linea: false, separacion: 20,
          marcas: [0, 50, 100].map(function (v) { return { v: v, t: G.pct(v, 0) }; })
        }));
        svg.appendChild(G.linea(x(0), yb + Y_GUIA, x(0), yb + yEje, 'gu-origen'));
        var xc = geo.apilada ? 0 : x(0);
        svg.appendChild(s('rect', {
          class: 'gu-muestra-svg gu-relleno--' + col.id + (col.borde ? ' gu-trazo--' + col.borde : ''),
          x: xc + (col.borde ? 1 : 0), y: yb + Y_CABEZA - 6, width: 12, height: 12
        }));
        svg.appendChild(G.texto(xc + 21, yb + Y_CABEZA, tx.columnas[k], { class: 'gu-columna', 'dominant-baseline': 'central' }));
      });
      svg.appendChild(G.linea(0, yb + yTotal - 23, geo.ancho, yb + yTotal - 23, 'gu-separador'));

      filas.forEach(function (f, i) {
        var y = yb + yDe(i);
        var g = s('g', { class: 'gu-fila-g' });
        g.appendChild(G.texto(0, y, f.nombre, { class: f.esTotal ? 'gu-nombre gu-nombre--total' : 'gu-nombre', 'dominant-baseline': 'central' }));

        banda.forEach(function (k, j) {
          var x = escalas[j];
          var col = COLUMNAS[k];
          var v = f.pct[k];
          var nota = NOTA_CELDA[f.id] && NOTA_CELDA[f.id][col.id];
          if (v > 0) {
            if (col.borde) {
              /* Célula y contorno comparten cobertura: relleno de la célula y borde del contorno */
              g.appendChild(G.crea(G.linea(x(0), y, x(v), y, 'gu-barra gu-trazo--' + col.borde), i));
              g.appendChild(G.crea(G.linea(x(0) + 2, y, x(v) - 2, y, 'gu-barra gu-barra--dentro gu-trazo--' + col.id), i));
            } else {
              g.appendChild(G.crea(G.linea(x(0), y, x(v), y, 'gu-barra gu-trazo--' + col.id), i));
            }
          } else {
            /* Un cero es una barra de largo cero: queda la marca en el origen */
            g.appendChild(G.linea(x(0), y - 7, x(0), y + 7, 'gu-cero gu-trazo--' + col.id));
            if (nota) g.appendChild(G.texto(x(0) + 10, y, nota, { class: 'tx--s tx--3 tx--it', 'dominant-baseline': 'central' }));
          }
          g.appendChild(G.texto(x(100) + geo.valor, y, parte(v), {
            class: f.esTotal ? 'gu-valor gu-valor--total' : (v === 0 && nota ? 'gu-valor tx--2' : 'gu-valor'),
            'text-anchor': 'end', 'dominant-baseline': 'central'
          }));

          /* Zona sensible de la celda, con los conteos */
          var zona = s('rect', { class: 'gu-zona', x: x(0) - 8, y: y - 15, width: geo.barra + geo.valor + 14, height: 30 });
          var titulo = f.nombre + ', ' + tx.columnas[k].toLowerCase();
          G.pista(zona, [titulo,
            [TEXTOS.conRegion, cuenta(f.n[k], f.total)],
            [f.esTotal ? TEXTOS.parteEntrenamiento : TEXTOS.parteClase, parte(v)]
          ], titulo + ': ' + cuenta(f.n[k], f.total) + ', ' + parte(v) + (nota ? ' (' + nota + ')' : ''));
          g.appendChild(zona);
        });
        svg.appendChild(g);
      });

      /* Recuadros amarillos: abarcan las columnas señaladas que estén en esta banda */
      resaltes.forEach(function (r, n) {
        var js = [];
        banda.forEach(function (k, j) { if (r.columnas.indexOf(k) >= 0) js.push(j); });
        if (!js.length) return;
        var xa = geo.x[js[0]] - 10;
        var xb = geo.x[js[js.length - 1]] + geo.barra + geo.valor + 8;
        var y = yb + yDe(filas.indexOf(r.fila));
        svg.appendChild(G.crea(s('rect', { class: 'resalte', x: xa, y: y - 14, width: xb - xa, height: 28 }), 9 + n));
      });
    });
    return svg;
  }

  V.registrar('guia-cobertura', function (paso) {
    var tx = paso.lamina.textos;
    var filas = filasCobertura(tx);

    var tabla = G.tablaOculta(paso.lamina.titulo,
      [TEXTOS.clase, TEXTOS.enEntrenamiento].concat(tx.columnas),
      filas.map(function (f) {
        return [f.nombre, G.n(f.total, 0)].concat(f.n.map(function (n, k) { return G.n(n, 0) + ' (' + parte(f.pct[k]) + ')'; }));
      }));

    /* Las hojas de estilo muestran una disposición u otra según el ancho de la pantalla. */
    return V.lamina(paso, h('div', { class: 'gu-cobertura' },
      h('div', { class: 'desliza gu-caja gu-caja--ancha' }, figuraCobertura(tx, filas, ANCHA)),
      h('div', { class: 'gu-caja gu-caja--apilada' }, figuraCobertura(tx, filas, APILADA)),
      tabla));
  });
})();
