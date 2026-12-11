/* Láminas del grupo «curvas»: el caso de CBAM época por época y las curvas de
   validación de las siete configuraciones. */
(function () {
  'use strict';

  var D = window.DATOS;
  var G = window.G;
  var V = window.Vista;
  var h = window.Motor.h;
  var s = window.Motor.s;

  /* Cadenas que no están en el guion. */
  var TEXTOS = {
    sin: 'Sin guía',
    con: 'Con guía',
    epocas: 'épocas',
    rango: function (a, b) { return 'de ' + a + ' a ' + b; },   /* tramo del eje vertical que se muestra */
    sinDato: '—',
    pp: 'pp',
    entreEpocas: 'cambio medio entre épocas',
    alAnadir: 'cambio al añadir la guía',
    /* Descripciones de los gráficos para lectores de pantalla */
    descCbam: function (d) {
      return d.eje + ' de ' + d.arq + ' por época. Con guía se detiene en la época ' + d.parada +
        ', con un mejor valor de ' + d.mejorCon + '. Sin guía sigue hasta la época ' + d.fin +
        ' y llega a ' + d.mejorSin + ' en la época ' + d.epocaMejorSin +
        '; hasta la época ' + d.parada + ' su mejor valor es ' + d.mismas + '.';
    },
    descSerie: function (d) {
      return d.condicion + ': ' + d.epocas + ' épocas, mejor valor ' + d.mejor + ' en la época ' + d.epocaMejor + '.';
    },
    descPanel: function (d) { return d.arq + ': ' + d.eje + ' por época. ' + d.series; }
  };

  /* Las dos láminas muestran el mismo tramo del eje vertical: las primeras épocas quedan por debajo. */
  var PISO = 84;
  var TECHO = 98;
  var MARCAS_Y = [];
  for (var marca = PISO; marca <= TECHO; marca += 2) MARCAS_Y.push(marca);

  function condicion(m) { return m.guia ? TEXTOS.con : TEXTOS.sin; }
  function tituloEje(tx) { return tx.ejeY + ', ' + TEXTOS.rango(G.n(PISO, 0), G.n(TECHO, 0)); }
  /* La serie por época viene con tres decimales. En la mejor época se usa el valor completo
     del modelo para no redondear dos veces (97,3746 es 97,37, no 97,38). */
  function f1En(m, e) { return e === m.mejorEpoca ? m.f1Val : m.f1ValEpoca[e - 1]; }
  function valorEn(m, e) { return e <= m.epocas ? G.pct(f1En(m, e)) : TEXTOS.sinDato; }

  /* Trazo de una serie por época (índice 0 = época 1), recortado en el piso del eje:
     lo que queda por debajo no se dibuja y la línea nace en el borde. */
  function trazo(valores, x, y) {
    var d = '';
    var previoDentro = false;
    function punto(letra, px, py) { d += letra + px.toFixed(1) + ' ' + py.toFixed(1); }
    valores.forEach(function (v, i) {
      var dentro = v >= PISO;
      if (i > 0 && dentro !== previoDentro) {
        var v0 = valores[i - 1];
        var cruce = x(i) + (PISO - v0) / (v - v0) * (x(i + 1) - x(i));
        punto(dentro ? 'M' : 'L', cruce, y(PISO));
      }
      if (dentro) punto(d === '' ? 'M' : 'L', x(i + 1), y(v));
      previoDentro = dentro;
    });
    return d;
  }
  function curva(m, x, y, clase) {
    return s('path', { class: 'curva curva--' + (m.guia ? 'con' : 'sin') + (clase ? ' ' + clase : ''), d: trazo(m.f1ValEpoca, x, y) });
  }

  /* Rejilla horizontal con las cifras del eje vertical. */
  function ejeVertical(x, y, rotulo) {
    return G.ejeY({
      escala: y, x: x.rango[0], rejilla: [x.rango[0], x.rango[1]],
      marcas: MARCAS_Y.map(function (v) { return { v: v, t: rotulo ? rotulo(v) : G.n(v, 0) }; })
    });
  }
  /* Eje de épocas: línea de base, rayitas y cifras. `fuertes` son las épocas que la lámina quiere destacar. */
  function ejeEpocas(x, yBase, marcas, fuertes) {
    var g = s('g', { class: 'eje eje--x' });
    g.appendChild(G.linea(x.rango[0], yBase, x.rango[1], yBase, 'eje__linea'));
    marcas.forEach(function (e) {
      var fuerte = fuertes && fuertes.indexOf(e) >= 0;
      g.appendChild(G.linea(x(e), yBase, x(e), yBase + 5, 'eje__linea'));
      g.appendChild(G.texto(x(e), yBase + 24, G.n(e, 0), {
        class: 'eje__texto' + (fuerte ? ' cu-eje--fuerte' : ''), 'text-anchor': 'middle', 'dominant-baseline': 'central'
      }));
    });
    return g;
  }

  /* Franja sensible de una época: muestra la pista con las series y, mientras tanto,
     una línea de pelo y los puntos de esa época. */
  function franja(e, x, y, yTecho, yBase, series, contenido, etiqueta) {
    var medio = (x(2) - x(1)) / 2;
    var g = s('g', { class: 'cu-epoca' });
    g.appendChild(G.linea(x(e), yTecho, x(e), yBase, 'cu-epoca__guia'));
    series.forEach(function (m) {
      if (e > m.epocas || m.f1ValEpoca[e - 1] < PISO) return;
      var punto = (m.guia ? G.marcaCon : G.marcaSin)(x(e), y(m.f1ValEpoca[e - 1]), 4.5);
      punto.classList.add('cu-epoca__punto');
      g.appendChild(punto);
    });
    var izq = Math.max(x(e) - medio, x.rango[0] - 6);
    var der = Math.min(x(e) + medio, x.rango[1] + 6);
    var zona = s('rect', { class: 'cu-zona', 'data-epoca': e, x: izq.toFixed(1), y: yTecho, width: (der - izq).toFixed(1), height: yBase - yTecho });
    G.pista(zona, contenido, etiqueta);
    g.appendChild(zona);
    return g;
  }

  /* ---------- CBAM: sin guía entrenó 38 épocas; con guía, 19 ---------- */
  var CB = { ancho: 820, alto: 388, x0: 36, x1: 728, yTecho: 34, yBase: 348 };

  V.registrar('cbam', function (paso) {
    var tx = paso.lamina.textos;
    var c = D.cbam;
    var sin = G.modelo('cbam_sin');
    var con = G.modelo('cbam_con');
    var x = G.escala(1, c.epocasSinGuia, CB.x0, CB.x1);
    var y = G.escala(PISO, TECHO, CB.yBase, CB.yTecho);
    var xParada = x(c.epocasConGuia);
    function epoca(e) { return tx.ejeX.toLowerCase() + G.NBSP + e; }

    /* Las tres cifras, de mayor a menor: así quedan en el mismo orden que en el gráfico. */
    var cifras = [
      { serie: sin, dato: c.mejorSinGuia, rotulo: tx.mejorSin },
      { serie: sin, dato: c.mejorSinGuiaMismasEpocas, rotulo: tx.mismasEpocas },
      { serie: con, dato: c.mejorConGuia, rotulo: tx.mejorCon }
    ];

    var svg = G.lienzo(CB.ancho, CB.alto, TEXTOS.descCbam({
      eje: tx.ejeY, arq: G.arq(sin.arq).nombre, parada: c.epocasConGuia, fin: c.epocasSinGuia,
      mejorCon: G.pct(c.mejorConGuia.f1), mejorSin: G.pct(c.mejorSinGuia.f1), epocaMejorSin: c.mejorSinGuia.epoca,
      mismas: G.pct(c.mejorSinGuiaMismasEpocas.f1)
    }), 'cu-lienzo cu-lienzo--cbam');

    svg.appendChild(G.texto(0, 14, tituloEje(tx), { class: 'eje__titulo', 'dominant-baseline': 'central' }));
    svg.appendChild(ejeVertical(x, y));
    svg.appendChild(ejeEpocas(x, CB.yBase, [1, 5, 10, 15, c.epocasConGuia, 25, 30, 35, c.epocasSinGuia], [c.epocasConGuia, c.epocasSinGuia]));
    svg.appendChild(G.texto(CB.x1 + 22, CB.yBase + 24, tx.ejeX, { class: 'eje__titulo', 'dominant-baseline': 'central' }));

    /* Las dos curvas */
    svg.appendChild(G.crea(curva(sin, x, y), 0));
    svg.appendChild(G.crea(curva(con, x, y), 3));

    /* Donde se detiene el entrenamiento con guía */
    var parada = s('g', { class: 'cu-parada' },
      G.linea(xParada, CB.yTecho - 8, xParada, CB.yBase, 'cu-parada__linea'),
      G.texto(xParada + 12, y(c.mejorConGuia.f1) + 31, tx.parada, { class: 'cu-parada__texto', 'dominant-baseline': 'central' }));
    svg.appendChild(G.surge(parada, 8));

    /* Rótulo directo al final de la curva sin guía */
    var yFin = y(sin.f1ValEpoca[sin.epocas - 1]);
    svg.appendChild(G.surge(s('text', { class: 'cu-fin', x: CB.x1 + 12, y: yFin - 5 },
      s('tspan', { x: CB.x1 + 12 }, TEXTOS.sin),
      s('tspan', { class: 'cu-fin__detalle', x: CB.x1 + 12, dy: 22 }, G.n(c.epocasSinGuia, 0) + ' ' + TEXTOS.epocas)), 8));

    /* Las tres marcas con su valor */
    cifras.forEach(function (f, i) {
      var cx = x(f.dato.epoca);
      var cy = y(f.serie.f1ValEpoca[f.dato.epoca - 1]);
      var g = s('g', { class: 'cu-hito' },
        (f.serie.guia ? G.marcaCon : G.marcaSin)(cx, cy, 7),
        G.texto(cx, cy - 20, G.n(f.dato.f1), { class: 'cu-hito__valor', 'text-anchor': 'middle', 'dominant-baseline': 'central' }));
      svg.appendChild(G.surge(g, 10 + i));
    });

    /* Una franja por época, con las dos series en la pista */
    for (var e = 1; e <= c.epocasSinGuia; e++) {
      (function (ep) {
        var filas = [tx.ejeX + ' ' + ep, [TEXTOS.sin, valorEn(sin, ep)], [TEXTOS.con, valorEn(con, ep)]];
        cifras.forEach(function (f) { if (f.dato.epoca === ep) filas.push([f.rotulo, G.pct(f.dato.f1)]); });
        svg.appendChild(franja(ep, x, y, CB.yTecho, CB.yBase, [sin, con], filas,
          tx.ejeX + ' ' + ep + ': ' + TEXTOS.sin.toLowerCase() + ', ' + valorEn(sin, ep) +
          (ep <= con.epocas ? '; ' + TEXTOS.con.toLowerCase() + ', ' + valorEn(con, ep) : '')));
      })(e);
    }

    /* Al lado: las tres cifras y, como una resta, la diferencia con las mismas épocas */
    var lista = cifras.map(function (f, i) {
      return G.surge(h('li', { class: 'cu-cifra' },
        h('span', { class: 'cu-cifra__marca' }, G.muestra(f.serie.guia ? 'con' : 'sin')),
        h('span', { class: 'cu-cifra__valor', text: G.pct(f.dato.f1) }),
        h('span', { class: 'cu-cifra__epoca', text: epoca(f.dato.epoca) }),
        h('span', { class: 'cu-cifra__rotulo', text: f.rotulo })), 4 + i * 2);
    });
    var diferencia = h('span', { class: 'cu-cifra__valor cu-cifra__valor--principal', text: G.pp(c.diferenciaMismasEpocas) });
    lista.push(G.surge(h('li', { class: 'cu-cifra cu-cifra--diferencia' },
      diferencia,
      h('span', { class: 'cu-cifra__rotulo', text: tx.diferencia })), 10));

    var filasTabla = [];
    for (var k = 1; k <= c.epocasSinGuia; k++) filasTabla.push([k, valorEn(sin, k), valorEn(con, k)]);
    var tabla = G.tablaOculta(paso.lamina.titulo, [tx.ejeX, sin.nombre, con.nombre], filasTabla);

    /* La celda mide el hueco; la leyenda y el gráfico forman un bloque que cabe entero en ella. */
    return V.lamina(paso, h('div', { class: 'cu-cbam' },
      h('div', { class: 'cu-celda cu-celda--cbam' },
        h('div', { class: 'pila' },
          G.leyenda([{ tipo: 'linea-sin', texto: TEXTOS.sin }, { tipo: 'linea-con', texto: TEXTOS.con }]),
          h('div', { class: 'desliza cu-caja' }, svg))),
      h('ul', { class: 'cu-cifras' }, lista),
      tabla));
  });

  /* ---------- Anexo: las curvas de validación de las siete configuraciones ---------- */
  var AN = { ancho: 292, alto: 368, x0: 54, x1: 286, yTecho: 30, yBase: 336 };
  /* Arquitecturas que cita la nota: en ellas se dibuja, a la escala del eje, cuánto oscila
     la curva y cuánto cambia el F1 macro con la guía. */
  var CON_REGLA = ['self', 'cross'];

  V.registrar('anexo-curvas', function (paso) {
    var tx = paso.lamina.textos;
    var maxEpocas = Math.max.apply(null, D.modelos.map(function (m) { return m.epocas; }));
    var x = G.escala(1, maxEpocas, AN.x0, AN.x1);
    var y = G.escala(PISO, TECHO, AN.yBase, AN.yTecho);
    var porPunto = (AN.yBase - AN.yTecho) / (TECHO - PISO);   /* unidades del lienzo por punto porcentual */
    function epoca(e) { return tx.ejeX.toLowerCase() + G.NBSP + e; }

    /* Dos segmentos a la escala del eje: el cambio medio entre épocas y el cambio con la guía. */
    function regla(efecto) {
      var xViga = AN.x0 + 24;
      var xTexto = xViga + 14;
      var g = s('g', { class: 'cu-regla' });
      [
        { alto: D.oscilacion.desdeEpoca6, valor: G.n(D.oscilacion.desdeEpoca6) + G.NBSP + TEXTOS.pp, texto: TEXTOS.entreEpocas, yc: 254 },
        { alto: Math.abs(efecto.delta), valor: G.pp(efecto.delta), texto: TEXTOS.alAnadir, yc: 302 }
      ].forEach(function (f) {
        var y0 = (f.yc - f.alto * porPunto / 2).toFixed(1);
        var y1 = (f.yc + f.alto * porPunto / 2).toFixed(1);
        g.appendChild(s('path', {
          class: 'cu-regla__viga',
          d: 'M' + (xViga - 4) + ' ' + y0 + 'H' + (xViga + 4) + 'M' + xViga + ' ' + y0 + 'V' + y1 + 'M' + (xViga - 4) + ' ' + y1 + 'H' + (xViga + 4)
        }));
        g.appendChild(s('text', { class: 'cu-regla__texto', x: xTexto, y: f.yc - 4 },
          s('tspan', { x: xTexto }, f.valor),
          s('tspan', { class: 'cu-regla__detalle', x: xTexto, dy: 20 }, f.texto)));
      });
      return g;
    }

    var paneles = D.arquitecturas.map(function (a, k) {
      var series = D.modelos.filter(function (m) { return m.arq === a.id; });   /* sin guía y, si la hay, con guía */
      var ultima = Math.max.apply(null, series.map(function (m) { return m.epocas; }));
      var svg = G.lienzo(AN.ancho, AN.alto, TEXTOS.descPanel({
        arq: a.nombre, eje: tx.ejeY,
        series: series.map(function (m) {
          return TEXTOS.descSerie({ condicion: condicion(m), epocas: m.epocas, mejor: valorEn(m, m.mejorEpoca), epocaMejor: m.mejorEpoca });
        }).join(' ')
      }), 'cu-lienzo cu-lienzo--panel');

      svg.appendChild(G.texto(AN.x0, 13, a.nombre, { class: 'cu-panel__titulo', 'dominant-baseline': 'central' }));
      svg.appendChild(ejeVertical(x, y, function (v) { return v === TECHO ? G.pct(v, 0) : G.n(v, 0); }));
      svg.appendChild(ejeEpocas(x, AN.yBase, [1, 10, 20, 30, 40]));
      svg.appendChild(G.texto(AN.x0 - 12, AN.yBase + 24, tx.ejeX, { class: 'eje__titulo', 'text-anchor': 'end', 'dominant-baseline': 'central' }));

      series.forEach(function (m, i) { svg.appendChild(G.crea(curva(m, x, y, 'cu-curva--fina'), k + i * 2)); });

      /* Rombo en la mejor época de cada curva */
      series.forEach(function (m, i) {
        var cx = x(m.mejorEpoca);
        var cy = y(m.f1ValEpoca[m.mejorEpoca - 1]);
        svg.appendChild(G.surge(s('path', {
          class: 'marca-mejor',
          d: 'M' + cx.toFixed(1) + ' ' + (cy - 7.5).toFixed(1) + 'l5.5 7.5l-5.5 7.5l-5.5 -7.5Z'
        }), 9 + k + i));
      });

      if (CON_REGLA.indexOf(a.id) >= 0) {
        var efecto = D.efecto.filter(function (f) { return f.arq === a.id; })[0];
        svg.appendChild(G.surge(regla(efecto), 13));
      }

      for (var e = 1; e <= ultima; e++) {
        (function (ep) {
          var filas = [a.nombre + ', ' + epoca(ep)];
          series.forEach(function (m) { filas.push([condicion(m), valorEn(m, ep)]); });
          series.forEach(function (m) { if (m.mejorEpoca === ep) filas.push([tx.mejor, condicion(m).toLowerCase()]); });
          svg.appendChild(franja(ep, x, y, AN.yTecho, AN.yBase, series, filas,
            a.nombre + ', ' + epoca(ep) + ': ' + series.filter(function (m) { return ep <= m.epocas; }).map(function (m) {
              return condicion(m).toLowerCase() + ', ' + valorEn(m, ep);
            }).join('; ')));
        })(e);
      }
      return svg;
    });

    var filasTabla = [];
    function filaTabla(e) { return [e].concat(D.modelos.map(function (m) { return valorEn(m, e); })); }
    for (var e = 1; e <= maxEpocas; e++) filasTabla.push(filaTabla(e));
    var tabla = G.tablaOculta(paso.lamina.titulo, [tx.ejeX].concat(D.modelos.map(function (m) { return m.nombre; })), filasTabla);

    return V.lamina(paso, h('div', { class: 'cu-celda cu-celda--anexo' },
      h('div', { class: 'pila' },
        h('div', { class: 'cu-cabeza' },
          h('p', { class: 'cu-cabeza__eje', text: tituloEje(tx) }),
          G.leyenda([
            { tipo: 'linea-sin', texto: TEXTOS.sin },
            { tipo: 'linea-con', texto: TEXTOS.con },
            { tipo: 'mejor', texto: tx.mejor }
          ])),
        h('div', { class: 'cu-paneles' }, paneles)),
      tabla));
  });
})();
