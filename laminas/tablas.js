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
  V.registrar('anexo-recall', function (paso) {
    var tx = paso.lamina.textos;
    var modelos = D.modelos;

    /* Clase con la sensibilidad más baja de cada modelo */
    var minimo = modelos.map(function (m) {
      var k = 0;
      m.recallClase.forEach(function (v, i) { if (v < m.recallClase[k]) k = i; });
      return k;
    });

    /* Cabecera en dos niveles: arquitectura; sin guía / con guía */
    var filaArq = h('tr', null, h('th', { class: 'ta-rc__clase', scope: 'col', rowspan: 2, text: tx.clase }));
    var filaCond = h('tr');
    var inicio = {};   /* modelos que abren un grupo de columnas */
    D.arquitecturas.forEach(function (a) {
      var suyos = modelos.filter(function (m) { return m.arq === a.id; });
      if (!suyos.length) return;
      inicio[suyos[0].id] = true;
      filaArq.appendChild(h('th', { class: 'ta-rc__arq', scope: 'colgroup', colspan: suyos.length },
        h('span', { class: 'ta-rc__grupo', text: a.nombre })));
      suyos.forEach(function (m, k) {
        filaCond.appendChild(h('th', { class: 'ta-rc__cond' + (k === 0 ? ' ta-rc__inicio' : ''), scope: 'col' },
          h('span', { class: 'ta-rc__rotulo' }, G.muestra(m.guia ? 'con' : 'sin'), m.guia ? tx.con : tx.sin)));
      });
    });

    var filas = D.clases.map(function (c, i) {
      var fila = h('tr', null, h('th', { scope: 'row', text: c.nombre }));
      modelos.forEach(function (m, j) {
        var v = m.recallClase[i];
        var esMinimo = minimo[j] === i;
        var valor = h('span', { class: 'ta-rc__valor', text: G.n(v) });
        if (esMinimo) valor.appendChild(marco(8 + j * 0.5));
        var td = h('td', {
          class: (esMinimo ? 'ta-rc__min' : '') + (inicio[m.id] ? ' ta-rc__inicio' : '')
        }, valor);
        G.pista(td, [
          m.nombre + ', ' + c.nombre.toLowerCase(),
          [TEXTOS.sensibilidad, G.pct(v)],
          [TEXTOS.aciertos, G.n(m.confusion[i][i], 0) + ' ' + TEXTOS.de + ' ' + G.n(suma(m.confusion[i]), 0)]
        ], m.nombre + ', ' + c.nombre.toLowerCase() + ': ' + G.pct(v) + (esMinimo ? ', ' + TEXTOS.masBajaCorta : ''));
        fila.appendChild(td);
      });
      return G.surge(fila, i);
    });

    var tabla = h('table', { class: 'tabla ta-rc' },
      h('caption', { class: 'solo-lector', text: paso.lamina.bajada }),
      h('thead', null, filaArq, filaCond),
      h('tbody', null, filas));

    var muestraMarco = s('svg', { class: 'leyenda-g__muestra', viewBox: '0 0 28 16', 'aria-hidden': 'true' },
      s('rect', { class: 'resalte', x: 2, y: 1, width: 24, height: 14 }));

    return V.lamina(paso, h('div', { class: 'ta-hueco' },
      h('div', { class: 'ta-rc-pila' },
        G.leyenda([{ nodo: muestraMarco, texto: tx.masBaja }]),
        h('div', { class: 'desliza ta-rc-caja' }, tabla))));
  });

  /* ---------- Cambio de F1 por clase: mapa de calor de 3 arquitecturas × 8 clases ---------- */
  var T_MAX = 0.7;   /* opacidad del tono en el extremo de la escala: el texto blanco sigue leyéndose */

  V.registrar('anexo-f1clase', function (paso) {
    var tx = paso.lamina.textos;
    var arqs = D.pares.map(function (p) { return G.arq(p.arq); });
    var clases = D.clases;

    /* El cambio se calcula con los F1 por clase de cada par (cuatro decimales). D.cambioF1Clase guarda
       tres y, al redondear otra vez a dos, una celda quedaría mal (+0,785 daría «+0,79»; es +0,7849). */
    var cambiosDe = {};
    arqs.forEach(function (a) {
      var par = G.par(a.id);
      cambiosDe[a.id] = par.con.f1Clase.map(function (v, i) { return v - par.sin.f1Clase[i]; });
    });

    /* Escala divergente simétrica: de −máximo a +máximo, con el cero en gris neutro */
    var maximo = 0;
    arqs.forEach(function (a) {
      cambiosDe[a.id].forEach(function (v) { maximo = Math.max(maximo, Math.abs(v)); });
    });
    function tono(el, v) {
      el.classList.add(v < 0 ? 'ta-fc--baja' : 'ta-fc--sube');
      el.style.setProperty('--t', (T_MAX * Math.min(1, Math.abs(v) / maximo)).toFixed(3));
      return el;
    }
    function coloca(el, f, c) {
      if (f !== null) el.style.setProperty('--f', f);
      if (c !== null) el.style.setProperty('--c', c);
      return el;
    }

    var mapa = h('div', { class: 'ta-fc', role: 'group', 'aria-label': paso.lamina.bajada });
    clases.forEach(function (c, i) {
      mapa.appendChild(coloca(h('span', { class: 'ta-fc__clase', 'aria-hidden': 'true', text: c.nombre }), null, i));
    });

    var filaResalte = 0;
    var masBajan = -1;
    arqs.forEach(function (a, f) {
      var cambios = cambiosDe[a.id];
      var bajan = cambios.filter(function (v) { return v < 0; }).length;
      if (bajan > masBajan) { masBajan = bajan; filaResalte = f; }
      mapa.appendChild(coloca(h('span', { class: 'ta-fc__arq', 'aria-hidden': 'true', text: a.nombre }), f, null));

      var par = G.par(a.id);
      cambios.forEach(function (v, i) {
        var c = clases[i];
        /* Un cambio que se redondea a cero se da con tres decimales en la pista */
        var fino = Math.abs(v) < 0.005 ? G.pp(v, 3) : G.pp(v);
        var celda = tono(coloca(h('span', { class: 'ta-fc__celda', text: G.signo(v) }), f, i), v);
        G.pista(celda, [
          a.nombre + ', ' + c.nombre.toLowerCase(),
          [TEXTOS.sin, G.pct(par.sin.f1Clase[i])],
          [TEXTOS.con, G.pct(par.con.f1Clase[i])],
          [TEXTOS.cambio, fino]
        ], a.nombre + ', ' + c.nombre.toLowerCase() + ': ' + fino);
        mapa.appendChild(G.surge(celda, i + f * 2));
      });
    });

    /* Lo principal: la fila de la arquitectura en la que más clases bajan (CBAM) */
    mapa.appendChild(coloca(h('span', { class: 'ta-fc__resalte', 'aria-hidden': 'true' }, marco(11)), filaResalte, null));

    /* Clave de color: de «Baja» a «Sube», con el punto medio neutro */
    var pasosClave = [-1, -2 / 3, -1 / 3, 0, 1 / 3, 2 / 3, 1];
    var clave = h('div', { class: 'leyenda-g ta-fc-clave', 'aria-hidden': 'true' },
      h('span', { text: tx.baja }),
      h('span', { class: 'ta-fc-clave__rampa' }, pasosClave.map(function (k) {
        return tono(h('span', { class: 'ta-fc-clave__paso' }), k * maximo);
      })),
      h('span', { text: tx.sube }));

    var tabla = G.tablaOculta(paso.lamina.titulo,
      [TEXTOS.arquitectura].concat(clases.map(function (c) { return c.nombre; })),
      arqs.map(function (a) {
        return [a.nombre].concat(cambiosDe[a.id].map(function (v) { return G.pp(v); }));
      }));

    return V.lamina(paso, h('div', { class: 'ta-hueco' },
      h('div', { class: 'ta-fc-pila' }, clave, mapa, tabla)));
  });

  /* ---------- Aciertos pareados: qué modelo de cada par acierta cada imagen ---------- */
  /* Dos geometrías del mismo dibujo. La ancha lleva las columnas de cifras a los lados del gráfico;
     la compacta (pantallas estrechas) deja solo el gráfico, con el nombre encima de cada par de barras,
     y las demás cifras van en una tabla debajo. */
  var PA_ANCHA = {
    clase: 'ta-pa ta-pa--ancha', ancho: 1100, alto: 376,
    centro: 550, lado: 190,                     /* cero de la escala y largo de cada lado */
    yCabeza: 18, yRegla: 44, yFilas: [108, 198, 288], yEje: 342,
    xAmbos: 300, xFallan: 884, xCambio: 1100,   /* borde derecho de las columnas de cifras */
    columnas: true, subeNombre: 0, semiResalte: 26
  };
  var PA_COMPACTA = {
    clase: 'ta-pa ta-pa--compacta', ancho: 500, alto: 352,
    centro: 250, lado: 190,
    yCabeza: 16, yRegla: 40, yFilas: [112, 198, 284], yEje: 320,
    columnas: false, subeNombre: 40, semiResalte: 23
  };
  var PA_GROSOR = 12;   /* alto interior de las barras */

  function graficoPareados(paso, g) {
    var col = paso.lamina.textos.columnas;
    var efectos = D.efecto;
    var primero = efectos[0];

    /* Los dos lados comparten escala; el tope es la primera veintena que cubre el dato mayor */
    var mayor = 0;
    efectos.forEach(function (e) { mayor = Math.max(mayor, e.soloSinGuia, e.soloConGuia); });
    var tope = Math.ceil(mayor / 20) * 20;
    var x = G.escala(-tope, tope, g.centro - g.lado, g.centro + g.lado);

    var svg = G.lienzo(g.ancho, g.alto,
      paso.lamina.bajada + ' En ' + G.arq(primero.arq).nombre + ', ' + G.n(primero.soloSinGuia, 0) +
      ' imágenes solo las acierta el modelo sin guía y ' + G.n(primero.soloConGuia, 0) + ' solo el modelo con guía.',
      g.clase);

    /* Escala: imágenes hacia cada lado del cero */
    var marcas = [];
    for (var v = -tope; v <= tope; v += 20) marcas.push({ v: v, t: G.n(Math.abs(v), 0) });
    svg.appendChild(G.ejeX({ escala: x, y: g.yEje, rejilla: [g.yRegla + 12, g.yEje], marcas: marcas, separacion: 24 }));

    /* Cabecera. Las dos mitades del gráfico llevan, junto al cero, la muestra de su barra. */
    function cabecera(xPos, texto, ancla) {
      return G.texto(xPos, g.yCabeza, texto, { class: 'ta-pa__cab', 'text-anchor': ancla, 'dominant-baseline': 'central' });
    }
    svg.appendChild(cabecera(g.centro - 38, col[1], 'end'));
    svg.appendChild(s('rect', { class: 'ta-pa__sin', x: g.centro - 29, y: g.yCabeza - 6, width: 17, height: 12 }));
    svg.appendChild(s('rect', { class: 'ta-pa__muestra-con', x: g.centro + 11, y: g.yCabeza - 7, width: 19, height: 14 }));
    svg.appendChild(cabecera(g.centro + 38, col[2], 'start'));
    if (g.columnas) {
      svg.appendChild(cabecera(g.xAmbos, col[0], 'end'));
      svg.appendChild(cabecera(g.xFallan, col[3], 'end'));
      svg.appendChild(cabecera(g.xCambio, col[4], 'end'));
    }
    svg.appendChild(G.linea(0, g.yRegla, g.ancho, g.yRegla, 'ta-pa__regla'));

    var semi = PA_GROSOR / 2;
    function cifra(xPos, y, texto, clase, ancla) {
      return G.texto(xPos, y, texto, { class: clase, 'text-anchor': ancla, 'dominant-baseline': 'central' });
    }
    efectos.forEach(function (e, k) {
      var a = G.arq(e.arq);
      var y = g.yFilas[k];
      var xSin = x(-e.soloSinGuia);
      var xCon = x(e.soloConGuia);
      var fila = s('g', { class: 'ta-pa__fila' });

      fila.appendChild(G.texto(0, y - g.subeNombre, a.nombre, { class: 'ta-pa__arq', 'dominant-baseline': 'central' }));
      if (g.columnas) {
        fila.appendChild(cifra(g.xAmbos, y, G.n(e.ambasAciertan, 0), 'ta-pa__dato', 'end'));
        fila.appendChild(cifra(g.xFallan, y, G.n(e.ambasFallan, 0), 'ta-pa__dato', 'end'));
        fila.appendChild(cifra(g.xCambio, y, G.signo(e.cambioExactitud), 'ta-pa__cambio', 'end'));
      }

      /* Solo acierta sin guía: barra hueca hacia la izquierda. Solo acierta con guía: barra llena hacia la derecha. */
      var barraSin = s('path', {
        class: 'ta-pa__sin',
        d: 'M' + g.centro + ' ' + (y - semi) + 'H' + xSin.toFixed(1) + 'V' + (y + semi) + 'H' + g.centro
      });
      var barraCon = G.linea(g.centro, y, xCon.toFixed(1), y, 'ta-pa__con');
      fila.appendChild(G.crea(barraSin, k * 2));
      fila.appendChild(G.crea(barraCon, k * 2 + 3));
      fila.appendChild(G.surge(cifra(xSin - 11, y, G.n(e.soloSinGuia, 0), 'ta-pa__conteo', 'end'), k * 2 + 4));
      fila.appendChild(G.surge(cifra(xCon + 11, y, G.n(e.soloConGuia, 0), 'ta-pa__conteo', 'start'), k * 2 + 7));
      svg.appendChild(fila);
    });

    /* El cero, por encima de las barras */
    svg.appendChild(G.linea(g.centro, g.yRegla + 12, g.centro, g.yEje, 'ta-pa__cero'));

    /* Lo principal: los dos conteos del primer par (los del título) */
    var anchoCifra = function (n) { return String(n).length * 13; };
    var izq = x(-primero.soloSinGuia) - 11 - anchoCifra(primero.soloSinGuia) - 12;
    var der = x(primero.soloConGuia) + 11 + anchoCifra(primero.soloConGuia) + 12;
    svg.appendChild(G.crea(s('rect', {
      class: 'resalte', x: izq.toFixed(1), y: g.yFilas[0] - g.semiResalte, width: (der - izq).toFixed(1), height: g.semiResalte * 2
    }), 12));

    /* Zona sensible de cada fila, con el detalle exacto */
    var sinPp = col[4].replace(/\s*\(pp\)\s*$/, '');
    efectos.forEach(function (e, k) {
      var a = G.arq(e.arq);
      var arriba = g.yFilas[k] - g.subeNombre - (g.subeNombre ? 16 : 38);
      var zona = s('rect', { class: 'ta-pa__zona', x: 0, y: arriba, width: g.ancho, height: g.yFilas[k] + 38 - arriba });
      G.pista(zona, [
        a.nombre,
        [col[0], G.n(e.ambasAciertan, 0)],
        [col[1], G.n(e.soloSinGuia, 0)],
        [col[2], G.n(e.soloConGuia, 0)],
        [col[3], G.n(e.ambasFallan, 0)],
        [sinPp, G.pp(e.cambioExactitud)]
      ], a.nombre + ': ' + G.n(e.soloSinGuia, 0) + ' imágenes solo las acierta el modelo sin guía y ' +
        G.n(e.soloConGuia, 0) + ' solo el modelo con guía');
      svg.appendChild(zona);
    });
    return svg;
  }

  V.registrar('anexo-pareados', function (paso) {
    var col = paso.lamina.textos.columnas;
    var efectos = D.efecto;

    /* Cifras que en pantallas estrechas no caben junto al gráfico */
    var tablaEstrecha = h('table', { class: 'tabla ta-pa-tabla' },
      h('thead', null, h('tr', null,
        h('th', { scope: 'col' }, h('span', { class: 'solo-lector', text: TEXTOS.arquitectura })),
        [col[0], col[3], col[4]].map(function (c) { return h('th', { scope: 'col', text: c }); }))),
      h('tbody', null, efectos.map(function (e) {
        return h('tr', null,
          h('th', { scope: 'row', text: G.arq(e.arq).nombre }),
          h('td', { text: G.n(e.ambasAciertan, 0) }),
          h('td', { text: G.n(e.ambasFallan, 0) }),
          h('td', { text: G.signo(e.cambioExactitud) }));
      })));

    var tabla = G.tablaOculta(paso.lamina.titulo,
      [TEXTOS.arquitectura].concat(col),
      efectos.map(function (e) {
        return [G.arq(e.arq).nombre, G.n(e.ambasAciertan, 0), G.n(e.soloSinGuia, 0), G.n(e.soloConGuia, 0),
          G.n(e.ambasFallan, 0), G.signo(e.cambioExactitud)];
      }));

    return V.lamina(paso, h('div', { class: 'ta-pa-pila' },
      graficoPareados(paso, PA_ANCHA),
      graficoPareados(paso, PA_COMPACTA),
      tablaEstrecha,
      tabla));
  });
})();
