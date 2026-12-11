/* Láminas del grupo «sintesis»: la atención frente al F1 macro, y el alcance de los resultados. */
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
    intervalo: 'Intervalo del 95 %',
    incluyeCero: 'incluye el cero',
    incluyenCero: 'incluyen el cero',
    bajoCero: 'por debajo de cero',
    sobreCero: 'por encima de cero',
    sin: 'Sin guía',
    con: 'Con guía',
    cambio: 'Cambio',
    suben: 'Imágenes en que sube',
    de: 'de',
    a: 'a',
    arquitectura: 'Arquitectura',
    arquitecturaRegion: 'Arquitectura y región'
  };

  /* ---------- Síntesis: dos gráficos alineados por arquitectura ---------- */
  var ANCHO = 1100;
  var ALTO = 346;
  var AX0 = 160, AX1 = 590;     /* escala del cambio de atención, de 0 a 35 pp */
  var FX0 = 652, FX1 = 932;     /* escala del cambio de F1 macro, de −3 a +1 pp */
  var X_ESTADO = 950;           /* rótulos a la derecha del segundo gráfico */
  var Y_TITULO = 14;
  var Y_ARRIBA = 36;            /* borde superior de las guías */
  var Y_FILA0 = 90;
  var PASO_FILA = 88;
  var Y_EJE = 312;
  var R = 7;

  function marcaDe(v) { return v === 0 ? '0' : G.signo(v, 0); }

  function muestraRegion(id) {
    var svg = s('svg', { class: 'leyenda-g__muestra si-muestra', viewBox: '0 0 16 16', 'aria-hidden': 'true' });
    svg.appendChild(s('circle', { class: 'si-punto si-punto--' + id, cx: 8, cy: 8, r: 5.5 }));
    return svg;
  }
  function muestraIntervalo() {
    var svg = s('svg', { class: 'leyenda-g__muestra', viewBox: '0 0 28 16', 'aria-hidden': 'true' });
    svg.appendChild(s('path', { class: 'si-intervalo', d: 'M2 3V13M2 8H26M26 3V13' }));
    svg.appendChild(s('circle', { class: 'si-delta', cx: 14, cy: 8, r: 4.5 }));
    return svg;
  }

  V.registrar('sintesis', function (paso) {
    var tx = paso.lamina.textos;
    var xa = G.escala(0, 35, AX0, AX1);
    var xf = G.escala(-3, 1, FX0, FX1);
    var filas = D.efecto.map(function (e, i) {
      return {
        arq: G.arq(e.arq),
        efecto: e,
        par: G.par(e.arq),
        puntos: D.atencion.filter(function (f) { return f.arq === e.arq; }),
        y: Y_FILA0 + i * PASO_FILA,
        estado: e.sup < 0 ? 'bajo' : (e.inf > 0 ? 'sobre' : 'cero')
      };
    });

    var cambios = D.atencion.map(function (f) { return f.cambio; });
    var svg = G.lienzo(ANCHO, ALTO,
      'Dos gráficos alineados por arquitectura. A la izquierda, el cambio de atención dentro de cada región al añadir la guía: es positivo en las ' +
      cambios.length + ' mediciones, entre ' + G.pp(Math.min.apply(null, cambios)) + ' y ' + G.pp(Math.max.apply(null, cambios)) +
      '. A la derecha, el cambio de F1 macro en prueba con su intervalo del 95 %: ' +
      filas.map(function (f) { return G.pp(f.efecto.delta) + ' en ' + f.arq.nombre; }).join(', ') + '.',
      'si-lienzo');

    /* Títulos de los dos gráficos */
    svg.appendChild(G.texto((AX0 + AX1) / 2, Y_TITULO, tx.atencion, { class: 'si-panel', 'text-anchor': 'middle', 'dominant-baseline': 'central' }));
    svg.appendChild(G.texto((FX0 + FX1) / 2, Y_TITULO, tx.f1, { class: 'si-panel', 'text-anchor': 'middle', 'dominant-baseline': 'central' }));

    /* Ejes: cada gráfico tiene el suyo */
    svg.appendChild(G.ejeX({
      escala: xa, y: Y_EJE, rejilla: [Y_ARRIBA, Y_EJE],
      marcas: [0, 5, 10, 15, 20, 25, 30, 35].map(function (v) { return { v: v, t: marcaDe(v) }; })
    }));
    svg.appendChild(G.ejeX({
      escala: xf, y: Y_EJE, rejilla: [Y_ARRIBA, Y_EJE],
      marcas: [-3, -2, -1, 0, 1].map(function (v) { return { v: v, t: marcaDe(v) }; })
    }));

    /* Una guía de pelo por fila une los dos gráficos */
    filas.forEach(function (f) {
      svg.appendChild(G.linea(AX0, f.y, FX1, f.y, 'si-guia'));
    });
    /* La línea del cero, igual en los dos */
    svg.appendChild(G.linea(xa(0), Y_ARRIBA, xa(0), Y_EJE, 'si-cero'));
    svg.appendChild(G.linea(xf(0), Y_ARRIBA, xf(0), Y_EJE, 'si-cero'));

    var orden = 0;
    filas.forEach(function (f, i) {
      var y = f.y;
      var fila = s('g', { class: 'si-fila' });
      fila.appendChild(G.texto(0, y, f.arq.nombre, { class: 'si-arq', 'dominant-baseline': 'central' }));

      /* --- Izquierda: cambio de atención, un punto por región --- */
      var maximo = Math.max.apply(null, f.puntos.map(function (p) { return p.cambio; }));
      fila.appendChild(G.crea(G.linea(xa(0), y, xa(maximo), y, 'si-tallo'), i));

      /* Los rótulos se alternan arriba y abajo, del cambio mayor al menor, para que no se encimen. */
      var porCambio = f.puntos.slice().sort(function (a, b) { return b.cambio - a.cambio; });
      var zonas = [];
      f.puntos.forEach(function (p) {
        var reg = G.region(p.region);
        var arriba = porCambio.indexOf(p) % 2 === 0;
        var cx = xa(p.cambio);
        var marca = s('g', { class: 'si-marca' });
        marca.appendChild(s('circle', { class: 'si-punto si-punto--' + p.region, cx: cx, cy: y, r: R }));
        marca.appendChild(G.texto(cx, y + (arriba ? -24 : 25), G.signo(p.cambio), {
          class: 'si-valor', 'text-anchor': 'middle', 'dominant-baseline': 'central'
        }));
        fila.appendChild(G.surge(marca, 2 + orden));
        orden += 1;

        var zona = s('circle', { class: 'si-zona', cx: cx, cy: y, r: 12 });
        G.pista(zona, [
          f.arq.nombre + ', ' + reg.nombre.toLowerCase(),
          [TEXTOS.sin, G.pct(p.sinGuia)],
          [TEXTOS.con, G.pct(p.conGuia)],
          [TEXTOS.cambio, G.pp(p.cambio)],
          [TEXTOS.suben, p.suben + ' ' + TEXTOS.de + ' ' + p.n]
        ], f.arq.nombre + ', ' + reg.nombre.toLowerCase() + ': la atención cambia ' + G.pp(p.cambio) + ' con guía');
        zonas.push(zona);
      });

      /* --- Derecha: cambio de F1 macro con su intervalo del 95 % --- */
      var e = f.efecto;
      var x1 = xf(e.inf), x2 = xf(e.sup), xd = xf(e.delta);
      fila.appendChild(G.crea(s('path', {
        class: 'si-intervalo',
        d: 'M' + x1 + ' ' + (y - 7) + 'V' + (y + 7) + 'M' + x1 + ' ' + y + 'H' + x2 + 'M' + x2 + ' ' + (y - 7) + 'V' + (y + 7)
      }), 8 + i));
      var delta = s('g', { class: 'si-marca' });
      delta.appendChild(s('circle', { class: 'si-delta', cx: xd, cy: y, r: R }));
      /* El rótulo se aparta de la línea del cero para no taparla. */
      delta.appendChild(G.texto(e.delta < 0 ? xd + R : xd - R, y - 24, G.signo(e.delta), {
        class: 'si-valor', 'text-anchor': e.delta < 0 ? 'end' : 'start', 'dominant-baseline': 'central'
      }));
      fila.appendChild(G.surge(delta, 11 + i));

      /* La zona sensible abarca el intervalo y su rótulo. */
      var zonaF1 = s('rect', { class: 'si-zona', x: x1 - 10, y: y - 36, width: x2 - x1 + 20, height: 52 });
      G.pista(zonaF1, [
        f.arq.nombre + ', ' + tx.f1.replace(/\s*\(pp\)$/, ''),
        [TEXTOS.sin, G.pct(f.par.sin.f1)],
        [TEXTOS.con, G.pct(f.par.con.f1)],
        [TEXTOS.cambio, G.pp(e.delta)],
        [TEXTOS.intervalo, TEXTOS.de + ' ' + G.signo(e.inf) + ' ' + TEXTOS.a + ' ' + G.signo(e.sup)]
      ], f.arq.nombre + ': el F1 macro cambia ' + G.pp(e.delta) + ' con guía; intervalo del 95 % de ' + G.signo(e.inf) + ' a ' + G.signo(e.sup));
      zonas.push(zonaF1);

      zonas.forEach(function (z) { fila.appendChild(z); });
      svg.appendChild(fila);
    });

    /* --- Qué dice cada intervalo: debajo de cero, o lo incluye (recuadro) --- */
    var k = 0;
    while (k < filas.length) {
      var f0 = filas[k];
      if (f0.estado !== 'cero') {
        svg.appendChild(G.surge(G.texto(X_ESTADO, f0.y, f0.estado === 'bajo' ? TEXTOS.bajoCero : TEXTOS.sobreCero, {
          class: 'si-estado', 'dominant-baseline': 'central'
        }), 13));
        k += 1;
        continue;
      }
      var j = k;
      while (j + 1 < filas.length && filas[j + 1].estado === 'cero') j += 1;
      var grupo = filas.slice(k, j + 1);
      var izq = Math.min.apply(null, grupo.map(function (g) { return xf(g.efecto.inf); })) - 14;
      var der = Math.max.apply(null, grupo.map(function (g) { return xf(g.efecto.sup); })) + 14;
      var arriba = grupo[0].y - 42;
      var abajo = grupo[grupo.length - 1].y + 22;
      svg.appendChild(G.crea(s('rect', { class: 'resalte', x: izq, y: arriba, width: der - izq, height: abajo - arriba }), 11));
      svg.appendChild(G.surge(G.texto(X_ESTADO, (arriba + abajo) / 2, grupo.length > 1 ? TEXTOS.incluyenCero : TEXTOS.incluyeCero, {
        class: 'si-estado', 'dominant-baseline': 'central'
      }), 13));
      k = j + 1;
    }

    var regiones = window.PRESENTACION.regiones.filter(function (r) {
      return D.atencion.some(function (f) { return f.region === r.id; });
    });
    var leyenda = G.leyenda(regiones.map(function (r) {
      return { nodo: muestraRegion(r.id), texto: r.corto };
    }).concat([{ nodo: muestraIntervalo(), texto: TEXTOS.intervalo }]));

    var tablaAtencion = G.tablaOculta(tx.atencion,
      [TEXTOS.arquitecturaRegion, TEXTOS.sin, TEXTOS.con, TEXTOS.cambio],
      D.atencion.map(function (p) {
        return [G.arq(p.arq).nombre + ', ' + G.region(p.region).nombre.toLowerCase(), G.pct(p.sinGuia), G.pct(p.conGuia), G.pp(p.cambio)];
      }));
    var tablaF1 = G.tablaOculta(tx.f1,
      [TEXTOS.arquitectura, TEXTOS.sin, TEXTOS.con, TEXTOS.cambio, TEXTOS.intervalo],
      filas.map(function (f) {
        return [f.arq.nombre, G.pct(f.par.sin.f1), G.pct(f.par.con.f1), G.pp(f.efecto.delta),
          TEXTOS.de + ' ' + G.signo(f.efecto.inf) + ' ' + TEXTOS.a + ' ' + G.signo(f.efecto.sup)];
      }));

    return V.lamina(paso, h('div', { class: 'pila' },
      leyenda,
      h('div', { class: 'desliza si-caja' }, svg),
      tablaAtencion,
      tablaF1));
  });

  /* ---------- Alcance: seis límites, cifra grande y nota debajo ---------- */
  V.registrar('alcance', function (paso) {
    var tx = paso.lamina.textos;
    var items = tx.limites.map(function (l, i) {
      var valor = h('span', { class: 'si-limite__valor', text: l.valor });
      /* Recuadro alrededor del primer límite, el que nombra el título. Sin viewBox: el
         rectángulo mide lo que la caja, así el trazo no se deforma y se dibuja entero. */
      if (i === 0) {
        valor.appendChild(s('svg', { class: 'si-marco', 'aria-hidden': 'true' },
          G.crea(s('rect', { class: 'resalte', width: '100%', height: '100%' }), 10)));
      }
      return G.surge(h('li', { class: 'si-limite' },
        valor,
        h('span', { class: 'si-limite__nota' }, M.frase(l.nota))), i * 2);
    });
    return V.lamina(paso, h('ul', { class: 'si-limites' }, items));
  });
})();
