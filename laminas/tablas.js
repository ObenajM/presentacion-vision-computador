/* Láminas del grupo «tablas»: los tres primeros anexos.
   Sensibilidad por clase, cambio de F1 por clase y aciertos pareados. */
(function () {
  'use strict';

  var D = window.DATOS;
  var G = window.G;
  var V = window.Vista;
  var h = window.Motor.h;
  var s = window.Motor.s;

  /* Cadenas cortas que no están en el guion (pistas y tablas para lector de pantalla). */
  var TEXTOS = {
    sin: 'Sin guía',
    con: 'Con guía',
    cambio: 'Cambio',
    sensibilidad: 'Sensibilidad',
    aciertos: 'Aciertos',
    de: 'de',
    arquitectura: 'Arquitectura',
    masBajaCorta: 'la más baja de este modelo'
  };

  function suma(lista) {
    return lista.reduce(function (a, b) { return a + b; }, 0);
  }

  /* Recuadro amarillo que se dibuja alrededor de su caja (SurroundingRectangle).
     Sin viewBox: las unidades son píxeles y el rectángulo mide el 100 % de la caja,
     así el trazo conserva su grosor y la animación recorre el perímetro real. */
  function marco(i) {
    var rect = s('rect', { class: 'resalte', x: 0, y: 0, width: '100%', height: '100%' });
    return s('svg', { class: 'ta-marco', 'aria-hidden': 'true' }, G.crea(rect, i));
  }

  /* ---------- Métricas de prueba de las siete configuraciones ---------- */
  V.registrar('metricas', function (paso) {
    var tx = paso.lamina.textos;
    var orden = ['cnn', 'cbam_sin', 'self_sin', 'cross_sin', 'cbam_con', 'self_con', 'cross_con'];
    var campos = ['exactitud', 'precision', 'recall', 'f1'];
    var modelos = orden.map(function (id) { return D.modelos.filter(function (m) { return m.id === id; })[0]; });
    var maximo = campos.map(function (c) { return Math.max.apply(null, modelos.map(function (m) { return m[c]; })); });
    var arq = {};
    D.arquitecturas.forEach(function (a) { arq[a.id] = a.largo; });
    var total = D.particion.test;

    var cabeza = h('tr', null,
      h('th', { scope: 'col', text: tx.modelo }),
      h('th', { scope: 'col', class: 'ta-me__guia', text: tx.guia }),
      tx.columnas.map(function (c) { return h('th', { scope: 'col', text: c }); }));

    var filas = modelos.map(function (m, i) {
      var elegido = m.id === D.elegido;
      var nombre = h('th', { scope: 'row' }, h('span', { class: 'ta-me__nombre', text: arq[m.arq] }));
      if (elegido) nombre.appendChild(h('span', { class: 'ta-me__elegido', text: tx.elegido }));
      var fila = h('tr', { class: (elegido ? 'ta-me__fila--elegida' : '') + (i > 0 && m.guia && !modelos[i - 1].guia ? ' ta-me__fila--grupo' : '') },
        nombre,
        h('td', { class: 'ta-me__guia' }, h('span', { class: 'ta-rc__rotulo' }, G.muestra(m.guia ? 'con' : 'sin'), m.guia ? tx.con : tx.sin)),
        campos.map(function (c, k) {
          var max = Math.round(m[c] * 100) === Math.round(maximo[k] * 100);
          return h('td', { class: (max ? 'ta-me__max' : '') + (k === 3 ? ' ta-me__f1' : ''), text: G.n(m[c]) });
        }));
      G.pista(fila, [m.nombre,
        [tx.errores, G.n(m.errores, 0) + (total ? ' ' + tx.de + ' ' + G.n(total, 0) : '')],
        [tx.f1Val, G.pct(m.f1Val)],
        [tx.epocas, G.n(m.epocas, 0)]], m.nombre + ': F1 macro ' + G.pct(m.f1));
      return G.surge(fila, i * 0.6);
    });

    var tabla = h('table', { class: 'tabla ta-me' },
      h('caption', { class: 'solo-lector', text: paso.lamina.bajada }),
      h('thead', null, cabeza),
      h('tbody', null, filas));
    return V.lamina(paso, h('div', { class: 'ta-hueco' }, h('div', { class: 'desliza ta-me-caja' }, tabla)));
  });

  /* ---------- Sensibilidad por clase: 8 clases × 7 modelos ---------- */
})();
