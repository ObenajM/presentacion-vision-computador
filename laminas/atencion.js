/* Láminas del grupo «atencion»: el ejemplo de CBAM y la medición por región. */
(function () {
  'use strict';

  var D = window.DATOS;
  var G = window.G;
  var V = window.Vista;
  var h = window.Motor.h;
  var s = window.Motor.s;

  /* ---------- Un ejemplo: el mapa espacial de CBAM, sin guía y con guía ---------- */
  V.registrar('atencion-ejemplo', function (paso) {
    var tx = paso.lamina.textos;
    var archivos = ['img/atencion-cbam-mascara.jpg', 'img/atencion-cbam-sin.jpg', 'img/atencion-cbam-con.jpg'];
    var paneles = archivos.map(function (src, i) {
      /* La celda mide el hueco disponible; la foto es el cuadrado más grande que cabe en ella. */
      return h('div', { class: 'ej-celda' }, G.surge(h('figure', { class: 'ej-panel' },
        G.foto(src, tx.paneles[i]),
        h('figcaption', { class: 'ej-panel__pie', text: tx.paneles[i] })), i * 3));
    });
    return V.lamina(paso, h('div', { class: 'ej-paneles' }, paneles));
  });

  /* ---------- La medición: atención dentro de cada región, sin guía y con guía ---------- */
  var ANCHO = 1100;
  var ALTO = 366;
  var X0 = 292;      /* inicio de la escala */
  var X1 = 792;      /* fin de la escala */
  var COL = [886, 984, 1096];   /* borde derecho de las columnas de cifras */
  var Y_CABEZA = 16;
  var Y_FILAS = { cbam: [54], self: [108, 144, 180], cross: [234, 270, 306] };
  var Y_EJE = 332;

  V.registrar('atencion', function (paso) {
    var tx = paso.lamina.textos;
    var x = G.escala(0, 60, X0, X1);
    var svg = G.lienzo(ANCHO, ALTO,
      'Atención media dentro de cada región, sin guía y con guía. En las siete mediciones la atención es mayor con guía.',
      'at-lienzo');

    svg.appendChild(G.ejeX({
      escala: x, y: Y_EJE, rejilla: [34, Y_EJE],
      marcas: [0, 10, 20, 30, 40, 50, 60].map(function (v) { return { v: v, t: G.pct(v, 0) }; })
    }));

    /* Encabezados de las columnas de cifras */
    [tx.sin, tx.con, tx.cambio].forEach(function (t, i) {
      svg.appendChild(G.texto(COL[i], Y_CABEZA, t, { class: 'tx--2 tx--s', 'text-anchor': 'end', 'dominant-baseline': 'central' }));
    });

    var orden = 0;
    D.arquitecturas.forEach(function (a) {
      var ys = Y_FILAS[a.id];
      if (!ys) return;
      var filas = D.atencion.filter(function (f) { return f.arq === a.id; });
      /* Separador y nombre de la arquitectura */
      if (a.id !== 'cbam') svg.appendChild(G.linea(0, ys[0] - 27, ANCHO, ys[0] - 27, 'at-separador'));
      svg.appendChild(G.texto(0, ys[0], a.nombre, { class: 'at-arq', 'dominant-baseline': 'central' }));

      filas.forEach(function (f, i) {
        var y = ys[i];
        var reg = G.region(f.region);
        var fila = s('g', { class: 'at-fila' });

        fila.appendChild(s('rect', { class: 'at-muestra at-muestra--' + f.region, x: 156, y: y - 6, width: 12, height: 12 }));
        fila.appendChild(G.texto(176, y, reg.corto, { 'dominant-baseline': 'central' }));

        /* Atención uniforme: la que caería en la región sin mirar la imagen */
        fila.appendChild(G.linea(x(f.uniforme), y - 11, x(f.uniforme), y + 11, 'marca-uniforme'));
        /* De sin guía a con guía */
        var tramo = G.linea(x(f.sinGuia), y, x(f.conGuia), y, 'at-tramo');
        fila.appendChild(G.crea(tramo, orden + 2));
        fila.appendChild(G.marcaSin(x(f.sinGuia), y));
        fila.appendChild(G.surge(G.marcaCon(x(f.conGuia), y), orden + 6));

        fila.appendChild(G.texto(COL[0], y, G.pct(f.sinGuia), { class: 'tx--2', 'text-anchor': 'end', 'dominant-baseline': 'central' }));
        fila.appendChild(G.texto(COL[1], y, G.pct(f.conGuia), { 'text-anchor': 'end', 'dominant-baseline': 'central' }));
        fila.appendChild(G.texto(COL[2], y, G.pp(f.cambio), { class: 'at-cambio', 'text-anchor': 'end', 'dominant-baseline': 'central' }));

        /* Zona sensible de toda la fila, con el detalle exacto */
        var zona = s('rect', { class: 'at-zona', x: 0, y: y - 18, width: ANCHO, height: 36 });
        G.pista(zona, [
          a.nombre + ', ' + reg.nombre.toLowerCase(),
          [tx.uniforme, G.pct(f.uniforme)],
          [tx.sin, G.pct(f.sinGuia)],
          [tx.con, G.pct(f.conGuia)],
          [tx.cambio, G.pp(f.cambio)],
          ['Imágenes en que sube', f.suben + ' de ' + f.n]
        ], a.nombre + ', ' + reg.nombre.toLowerCase() + ': de ' + G.pct(f.sinGuia) + ' sin guía a ' + G.pct(f.conGuia) + ' con guía');
        fila.appendChild(zona);

        svg.appendChild(fila);
        orden += 1;
      });
    });

    var tabla = G.tablaOculta(paso.lamina.titulo,
      ['Arquitectura y región', tx.uniforme, tx.sin, tx.con, tx.cambio, 'Imágenes en que sube'],
      D.atencion.map(function (f) {
        return [G.arq(f.arq).nombre + ', ' + G.region(f.region).nombre.toLowerCase(),
          G.pct(f.uniforme), G.pct(f.sinGuia), G.pct(f.conGuia), G.pp(f.cambio), f.suben + ' de ' + f.n];
      }));

    return V.lamina(paso, h('div', { class: 'pila' },
      G.leyenda([
        { tipo: 'uniforme', texto: tx.uniforme },
        { tipo: 'sin', texto: tx.sin },
        { tipo: 'con', texto: tx.con }
      ]),
      h('div', { class: 'desliza at-caja' }, svg),
      tabla));
  });
})();
