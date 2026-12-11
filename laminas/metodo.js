/* Láminas del grupo «metodo»: los cuatro modelos y el protocolo de entrenamiento. */
(function () {
  'use strict';

  var D = window.DATOS;
  var G = window.G;
  var V = window.Vista;
  var P = window.PRESENTACION;
  var M = window.Motor;
  var h = M.h;
  var s = M.s;
  var HE = P.hechos;

  /* Cadenas cortas que el guion no trae. */
  var TEXTOS = {
    /* modelos */
    extractor: 'Extractor común',
    canales: 'canales',
    posiciones: 'posiciones',
    cbamHace: 'pondera canales y posiciones',
    selfHace: 'posiciones entre sí',
    crossHace: 'posiciones consultan',
    entra: 'Entrada',
    sale: 'Salida',
    numPosiciones: 'Posiciones',
    comunes: 'Extractor y clasificador',
    delModulo: 'Parámetros del módulo',
    cabezas: 'Cabezas',
    componentes: 'componentes',
    canal: 'Atención de canal',
    espacial: 'Atención espacial',
    reduccion: 'reducción',
    convolucion: 'convolución de',
    consulta: 'Consulta',
    claveValor: 'Clave y valor',
    consultaClaveValor: 'Consulta, clave y valor',
    grupoModelos: 'Modelos. Elige uno para ver qué cambia en el esquema.',
    descEsquema: 'Camino común de los cuatro modelos: la imagen pasa por tres bloques convolucionales, por el módulo de atención, que es lo único que cambia, y por el clasificador.',
    tablaEsquema: 'Etapas del camino común',
    etapa: 'Etapa',
    seMuestra: 'Se muestra',
    /* protocolo */
    sin: 'Sin guía',
    con: 'Con guía',
    entrenadas: 'Épocas entrenadas',
    tiempo: 'Tiempo de entrenamiento',
    min: 'min',
    configuracion: 'Configuración',
    descEpocas: 'Épocas entrenadas por cada una de las siete configuraciones, con la mejor época de validación marcada.'
  };

  function mayuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function minuscula(t) { return t.charAt(0).toLowerCase() + t.slice(1); }

  /* Parte un texto en líneas de hasta `max` caracteres sin separar «3 × 3». */
  function envolver(t, max) {
    var lineas = [];
    var actual = '';
    String(t).replace(/ × /g, G.NBSP + '×' + G.NBSP).split(' ').forEach(function (p) {
      if (actual && (actual + ' ' + p).length > max) { lineas.push(actual); actual = p; }
      else actual = actual ? actual + ' ' + p : p;
    });
    if (actual) lineas.push(actual);
    return lineas;
  }

  /* ================= Los cuatro modelos ================= */

  var EW = 464;      /* viewBox del esquema */
  var EH = 454;
  var CX = 266;      /* eje del camino */
  var BW = 190;      /* cajas de los bloques */
  var BH = 54;
  var MW = 270;      /* hueco del módulo */
  var MH = 56;
  var CW = 318;      /* clasificador */
  var CH = 38;
  var Y_ENTRADA = 12;
  var Y_BLOQUE = [48, 122, 210];
  var Y_MODULO = 298;
  var Y_CLASIF = 374;
  var Y_SALIDA = 441;
  var X_ROTULO = CX + 13;   /* nombres de los mapas, a la derecha del camino */
  var X_RAMA = EW - 10;     /* por donde baja el mapa intermedio en Cross-Attention */

  var CENTRO = { 'text-anchor': 'middle', 'dominant-baseline': 'central' };

  function forma(i) {
    return G.n(HE.canales[i], 0) + ' ' + TEXTOS.canales + ' · ' + HE.lados[i] + ' × ' + HE.lados[i];
  }
  function attrs(base, extra) {
    var a = {};
    Object.keys(base).forEach(function (k) { a[k] = base[k]; });
    Object.keys(extra).forEach(function (k) { a[k] = extra[k]; });
    return a;
  }
  /* Flecha vertical hacia abajo, con punta llena. */
  function flecha(y1, y2) {
    return s('g', null,
      G.linea(CX, y1, CX, y2 - 7, 'me-flecha'),
      s('path', { class: 'me-punta', d: 'M' + (CX - 4.5) + ' ' + (y2 - 8) + 'L' + (CX + 4.5) + ' ' + (y2 - 8) + 'L' + CX + ' ' + y2 + 'Z' }));
  }
  function caja(ancho, y, alto, clase) {
    return s('rect', { class: clase, x: CX - ancho / 2, y: y, width: ancho, height: alto });
  }
  function zona(ancho, y, alto) {
    return s('rect', { class: 'me-zona', x: CX - ancho / 2, y: y, width: ancho, height: alto });
  }
  /* Llave que abraza por la izquierda el tramo y1–y2 (Brace de Manim). */
  function llave(x, y1, y2) {
    var m = x - 7, p = x - 14, ym = (y1 + y2) / 2, r = 9;
    return s('path', {
      class: 'me-llave',
      d: 'M' + x + ' ' + y1 + 'Q' + m + ' ' + y1 + ' ' + m + ' ' + (y1 + r) +
        'L' + m + ' ' + (ym - r) + 'Q' + m + ' ' + ym + ' ' + p + ' ' + ym +
        'Q' + m + ' ' + ym + ' ' + m + ' ' + (ym + r) +
        'L' + m + ' ' + (y2 - r) + 'Q' + m + ' ' + y2 + ' ' + x + ' ' + y2
    });
  }

  function crearEsquema(tx, modelos) {
    var e = tx.esquema;
    var base = G.arq('cnn').parametros;
    var porArq = {};
    modelos.forEach(function (m) { porArq[m.arq] = m; });
    var svg = G.lienzo(EW, EH, TEXTOS.descEsquema, 'me-lienzo');
    var paso = 0;
    function etapa(nodos) {
      var g = G.surge(G.grupo('me-etapa', nodos), paso);
      paso += 1.4;
      svg.appendChild(g);
      return g;
    }

    /* Rama del mapa intermedio: solo se dibuja con Cross-Attention. */
    var gRama = s('g', { class: 'me-ramas' });
    svg.appendChild(gRama);

    /* Entrada */
    etapa([G.texto(CX, Y_ENTRADA, e.entrada, attrs(CENTRO, { class: 'me-t' }))]);

    /* Tres bloques convolucionales */
    var yPrevio = Y_ENTRADA + 13;
    Y_BLOQUE.forEach(function (y, i) {
      var k = i + 1;
      var lado = HE.lados[k];
      var z = zona(BW, y, BH);
      G.pista(z, [
        e.bloque + ' ' + k,
        [TEXTOS.entra, forma(k - 1)],
        [TEXTOS.sale, forma(k)],
        [TEXTOS.numPosiciones, G.n(lado * lado, 0)]
      ], e.bloque + ' ' + k + ': de ' + forma(k - 1) + ' a ' + forma(k));
      etapa([
        flecha(yPrevio, y - 3),
        caja(BW, y, BH, 'me-caja'),
        G.texto(CX, y + 17, e.bloque + ' ' + k, attrs(CENTRO, { class: 'me-t' })),
        G.texto(CX, y + 38, forma(k), attrs(CENTRO, { class: 'me-t2' })),
        z
      ]);
      yPrevio = y + BH + 2;
    });

    /* Nombres de los dos mapas que usa la atención, junto a la flecha por la que viajan */
    var yInter = Y_BLOQUE[1] + BH + 13;
    var yProf = Y_BLOQUE[2] + BH + 13;
    var rotInter = G.texto(X_ROTULO, yInter, e.mapaIntermedio, { class: 'me-t2 me-mapa', 'dominant-baseline': 'central' });
    var rotProf = G.texto(X_ROTULO, yProf, e.mapaProfundo, { class: 'me-t2 me-mapa', 'dominant-baseline': 'central' });
    svg.appendChild(G.surge(rotInter, 5));
    svg.appendChild(G.surge(rotProf, 6.4));

    /* Llave del extractor, con lo que hace cada bloque */
    var yLlave1 = Y_BLOQUE[0];
    var yLlave2 = Y_BLOQUE[2] + BH;
    var xLlave = CX - BW / 2 - 8;
    svg.appendChild(G.crea(llave(xLlave, yLlave1, yLlave2), 5));
    var lineas = envolver(e.operacion, 16);
    var entre = 22;
    var alto = 27 + (lineas.length - 1) * entre;
    var y0 = (yLlave1 + yLlave2) / 2 - alto / 2;
    var pie = s('g', { class: 'me-pie' });
    pie.appendChild(G.texto(xLlave - 22, y0, TEXTOS.extractor, { class: 'me-t', 'text-anchor': 'end', 'dominant-baseline': 'central' }));
    lineas.forEach(function (l, i) {
      pie.appendChild(G.texto(xLlave - 22, y0 + 27 + i * entre, l, { class: 'me-t2 tx--it', 'text-anchor': 'end', 'dominant-baseline': 'central' }));
    });
    svg.appendChild(G.surge(pie, 8));

    /* Módulo de atención: el hueco que cambia de un modelo a otro */
    var gModulo = s('g', { class: 'me-modulo' });
    var zModulo = zona(MW, Y_MODULO, MH);
    var mostrado = null;
    function extra(id) { return G.arq(id).parametros - base; }
    function pistaModulo() {
      var m = porArq[mostrado];
      if (!m) {
        return [e.modulo].concat(modelos.map(function (x) {
          var mas = extra(x.arq);
          return [G.arq(x.arq).nombre, mas ? G.signo(mas, 0) + ' ' + tx.parametros : minuscula(e.sinModulo)];
        }));
      }
      var filas = [m.nombre];
      if (m.arq === 'cnn') filas.push([e.modulo, minuscula(e.sinModulo)]);
      if (m.arq === 'cbam') {
        filas.push([TEXTOS.canal, TEXTOS.reduccion + ' ' + HE.cbamReduccion]);
        filas.push([TEXTOS.espacial, TEXTOS.convolucion + ' ' + HE.cbamNucleoEspacial + ' × ' + HE.cbamNucleoEspacial]);
      }
      if (m.arq === 'self' || m.arq === 'cross') {
        filas.push([TEXTOS.cabezas, HE.cabezas + ', de ' + HE.componentesPorCabeza + ' ' + TEXTOS.componentes]);
      }
      if (m.arq === 'self') filas.push([TEXTOS.consultaClaveValor, G.n(HE.posicionesProfundas, 0) + ' ' + TEXTOS.posiciones]);
      if (m.arq === 'cross') {
        filas.push([TEXTOS.consulta, G.n(HE.posicionesProfundas, 0) + ' ' + TEXTOS.posiciones]);
        filas.push([TEXTOS.claveValor, G.n(HE.posicionesIntermedias, 0) + ' ' + TEXTOS.posiciones]);
      }
      if (m.arq !== 'cnn') filas.push([TEXTOS.delModulo, G.n(extra(m.arq), 0)]);
      return filas;
    }
    G.pista(zModulo, pistaModulo, e.modulo);
    etapa([flecha(yPrevio, Y_MODULO - 3), gModulo, zModulo]);

    /* Clasificador y salida */
    var zClasif = zona(CW, Y_CLASIF, CH);
    G.pista(zClasif, [e.clasificador, [TEXTOS.entra, forma(3)], [TEXTOS.sale, e.salida]],
      e.clasificador + ': de ' + forma(3) + ' a ' + e.salida);
    etapa([
      flecha(Y_MODULO + MH + 2, Y_CLASIF - 3),
      caja(CW, Y_CLASIF, CH, 'me-caja'),
      G.texto(CX, Y_CLASIF + CH / 2, e.clasificador, attrs(CENTRO, { class: 'me-t' })),
      zClasif
    ]);
    etapa([
      flecha(Y_CLASIF + CH + 2, Y_SALIDA - 14),
      G.texto(CX, Y_SALIDA, e.salida, attrs(CENTRO, { class: 'me-t' }))
    ]);

    function describe(m) {
      if (!m) return TEXTOS.descEsquema;
      return TEXTOS.descEsquema + ' ' + TEXTOS.seMuestra + ' ' + m.nombre + ': ' + m.detalle;
    }

    /* Dibuja el hueco para un modelo (o el hueco genérico si id es nulo). */
    function muestra(id, primera) {
      if (!primera && id === mostrado) return;
      mostrado = id;
      var m = porArq[id];
      var yc = Y_MODULO + MH / 2;
      var nodos = [];
      var vacio = !m || id === 'cnn';
      nodos.push(caja(MW, Y_MODULO, MH, 'resalte me-hueco' + (vacio ? ' me-hueco--vacio' : '')));
      if (!m) {
        nodos.push(G.texto(CX, yc, e.modulo, attrs(CENTRO, { class: 'me-t me-t--modulo' })));
      } else if (id === 'cnn') {
        /* Sin módulo: el mapa profundo pasa de largo. */
        nodos.push(G.linea(CX, Y_MODULO - 3, CX, Y_MODULO + MH + 2, 'me-flecha'));
        nodos.push(G.texto(CX + 16, yc, e.sinModulo, { class: 'me-t me-t--modulo', 'dominant-baseline': 'central' }));
      } else {
        var hace = id === 'cbam' ? TEXTOS.cbamHace
          : id === 'self' ? G.n(HE.posicionesProfundas, 0) + ' ' + TEXTOS.selfHace
            : G.n(HE.posicionesProfundas, 0) + ' ' + TEXTOS.crossHace + ' ' + G.n(HE.posicionesIntermedias, 0);
        nodos.push(G.texto(CX, Y_MODULO + 18, G.arq(id).nombre, attrs(CENTRO, { class: 'me-t me-t--modulo' })));
        nodos.push(G.texto(CX, Y_MODULO + 40, hace, attrs(CENTRO, { class: 'me-t2' })));
      }
      if (!primera) nodos.forEach(function (n) { n.classList.add('me-cambia'); });
      gModulo.replaceChildren.apply(gModulo, nodos);

      /* Cross-Attention: además entra el mapa intermedio, que sale del bloque 2. */
      var rama = [];
      if (id === 'cross') {
        var largo = rotInter.getComputedTextLength();
        var x0 = Math.min(X_ROTULO + (largo > 20 ? largo : 122) + 8, X_RAMA - 12);
        var xFin = CX + MW / 2 + 3;
        rama.push(s('path', {
          class: 'me-rama', pathLength: 1,
          d: 'M' + CX + ' ' + yInter + 'H' + (X_ROTULO - 5) +
            'M' + x0 + ' ' + yInter + 'H' + X_RAMA + 'V' + yc + 'H' + (xFin + 7)
        }));
        rama.push(s('path', { class: 'me-rama-punta', d: 'M' + (xFin + 8) + ' ' + (yc - 4.5) + 'L' + (xFin + 8) + ' ' + (yc + 4.5) + 'L' + xFin + ' ' + yc + 'Z' }));
        rama.push(s('circle', { class: 'me-toma', cx: CX, cy: yInter, r: 3.5 }));
      }
      gRama.replaceChildren.apply(gRama, rama);
      rotInter.classList.toggle('me-mapa--activo', id === 'cross');
      rotProf.classList.toggle('me-mapa--activo', !!m && id !== 'cnn');
      svg.setAttribute('aria-label', describe(m));
      zModulo.setAttribute('aria-label', m ? m.nombre : e.modulo);
    }
    muestra(null, true);

    var tabla = G.tablaOculta(TEXTOS.tablaEsquema, [TEXTOS.etapa, TEXTOS.sale], [
      [e.entrada, forma(0)],
      [e.bloque + ' 1', forma(1)],
      [e.bloque + ' 2', e.mapaIntermedio + ': ' + forma(2)],
      [e.bloque + ' 3', e.mapaProfundo + ': ' + forma(3)],
      [e.modulo, modelos.map(function (m) { return m.nombre; }).join('; ')],
      [e.clasificador, e.salida]
    ]);

    return {
      nodo: h('figure', { class: 'me-esquema' }, h('div', { class: 'desliza me-es-caja' }, svg), tabla),
      muestra: muestra
    };
  }

  V.registrar('modelos', function (paso) {
    var tx = paso.lamina.textos;
    var modelos = tx.modelos;
    var base = G.arq('cnn').parametros;
    var esquema = crearEsquema(tx, modelos);

    var fijo = null;      /* modelo elegido con un clic */
    var previa = null;    /* modelo bajo el cursor */
    var mudo = false;     /* tras un clic no se previsualiza hasta salir de la fila */
    var filas = [];
    var lista = h('div', { class: 'selector me-lista', role: 'group', 'aria-label': TEXTOS.grupoModelos });

    function pinta() {
      var id = previa || fijo;
      filas.forEach(function (f) {
        f.boton.setAttribute('aria-pressed', f.id === fijo ? 'true' : 'false');
        if (f.id === id) f.fila.setAttribute('data-activa', '');
        else f.fila.removeAttribute('data-activa');
      });
      if (id) lista.setAttribute('data-elegido', id);
      else lista.removeAttribute('data-elegido');
      esquema.muestra(id);
    }

    modelos.forEach(function (m, i) {
      var a = G.arq(m.arq);
      var mas = a.parametros - base;
      var boton = h('button', { type: 'button', class: 'selector__boton me-modelo', 'aria-pressed': 'false' },
        h('span', { class: 'me-modelo__vineta', 'aria-hidden': 'true' }),
        h('span', { class: 'me-modelo__nombre' }, M.frase(m.nombre)),
        h('span', { class: 'me-modelo__detalle' }, M.frase(m.detalle)));
      var param = h('span', { class: 'me-param' },
        h('span', { class: 'me-param__valor', text: G.n(a.parametros, 0) }),
        h('span', { class: 'me-param__unidad', text: tx.parametros }));
      var pista = [m.nombre, [mayuscula(tx.parametros), G.n(a.parametros, 0)]];
      if (mas) {
        pista.push([TEXTOS.comunes, G.n(base, 0)]);
        pista.push([tx.esquema.modulo, G.signo(mas, 0) + ' (' + G.signo(mas / base * 100, 1) + G.NBSP + '%)']);
      } else {
        pista.push([tx.esquema.modulo, minuscula(tx.esquema.sinModulo)]);
      }
      G.pista(param, pista, m.nombre + ': ' + G.n(a.parametros, 0) + ' ' + tx.parametros);

      var fila = G.surge(h('div', { class: 'me-fila' }, boton, param), i * 1.5);
      fila.addEventListener('click', function () {
        fijo = fijo === m.arq ? null : m.arq;
        previa = null;
        mudo = true;
        pinta();
      });
      fila.addEventListener('pointerenter', function (ev) {
        if (ev.pointerType !== 'mouse' || mudo) return;
        previa = m.arq;
        pinta();
      });
      fila.addEventListener('pointerleave', function () {
        mudo = false;
        if (previa === null) return;
        previa = null;
        pinta();
      });
      filas.push({ id: m.arq, fila: fila, boton: boton });
      lista.appendChild(fila);
    });

    return V.lamina(paso, h('div', { class: 'me-modelos' }, lista, esquema.nodo));
  });

  /* ================= Protocolo: épocas entrenadas y ajustes comunes ================= */

  var P_TOPE = 45;                  /* fin del eje, en épocas */
  var P_ESTRECHA = '(max-width: 620px)';
  /* En pantallas estrechas el nombre de la arquitectura pasa a encabezar su grupo,
     y así el gráfico cabe sin desplazarse de lado. */
  var P_ANCHA = { ancho: 660, x0: 232, x1: 622, xCond: 146, y0: 20, fila: 32, grupo: 14, cabecera: 0 };
  var P_COMPACTA = { ancho: 440, x0: 76, x1: 402, xCond: 0, y0: 12, fila: 30, grupo: 16, cabecera: 28 };

  function muestraBarra(conGuia) {
    var svg = s('svg', { class: 'leyenda-g__muestra', viewBox: '0 0 28 16', 'aria-hidden': 'true' });
    svg.appendChild(conGuia
      ? s('rect', { class: 'me-barra me-barra--con', x: 1, y: 3, width: 26, height: 10 })
      : s('rect', { class: 'me-barra me-barra--sin', x: 2, y: 4, width: 24, height: 8 }));
    return svg;
  }

  function dibujaEpocas(tx, L) {
    var x = G.escala(0, P_TOPE, L.x0, L.x1);

    /* Filas: una por configuración, agrupadas por arquitectura. */
    var filas = [];
    var cabeceras = [];
    var y = L.y0;
    D.arquitecturas.forEach(function (a, ia) {
      if (ia) y += L.grupo;
      if (L.cabecera) { cabeceras.push({ a: a, y: y }); y += L.cabecera; }
      D.modelos.filter(function (m) { return m.arq === a.id; }).forEach(function (m, k) {
        filas.push({ m: m, a: a, primera: k === 0, y: y });
        y += L.fila;
      });
    });
    var yEje = y - L.fila + 24;
    var alto = yEje + 60;

    var svg = G.lienzo(L.ancho, alto, TEXTOS.descEpocas, 'me-lienzo');
    svg.appendChild(G.ejeX({
      escala: x, y: yEje, rejilla: [filas[0].y - 16, yEje],
      marcas: [0, 10, 20, 30, 40].map(function (v) { return { v: v, t: G.n(v, 0) }; }),
      titulo: mayuscula(tx.epocas), separacionTitulo: 48
    }));
    cabeceras.forEach(function (c) {
      svg.appendChild(G.texto(0, c.y, c.a.nombre, { class: 'me-arq', 'dominant-baseline': 'central' }));
    });

    filas.forEach(function (f, i) {
      var m = f.m;
      var g = s('g', { class: 'me-config' });
      if (f.primera && !L.cabecera) g.appendChild(G.texto(0, f.y, f.a.nombre, { class: 'me-arq', 'dominant-baseline': 'central' }));
      g.appendChild(G.texto(L.xCond, f.y, m.guia ? TEXTOS.con : TEXTOS.sin, { class: 'tx--2 tx--s', 'dominant-baseline': 'central' }));

      var xf = x(m.epocas);
      var barra = m.guia
        ? G.linea(L.x0, f.y, xf, f.y, 'me-barra me-barra--con-l')
        : s('rect', { class: 'me-barra me-barra--sin', x: L.x0, y: f.y - 6, width: xf - L.x0, height: 12 });
      g.appendChild(G.crea(barra, i));

      var xm = x(m.mejorEpoca);
      g.appendChild(G.surge(s('path', {
        class: 'marca-mejor',
        d: 'M' + xm + ' ' + (f.y - 10) + 'L' + (xm + 6.5) + ' ' + f.y + 'L' + xm + ' ' + (f.y + 10) + 'L' + (xm - 6.5) + ' ' + f.y + 'Z'
      }), 7 + i));
      g.appendChild(G.surge(G.texto(xf + 12, f.y, G.n(m.epocas, 0), { class: 'me-epocas', 'dominant-baseline': 'central' }), 7 + i));

      var z = s('rect', { class: 'me-zona', x: 0, y: f.y - L.fila / 2, width: L.ancho, height: L.fila });
      G.pista(z, [
        m.nombre,
        [TEXTOS.entrenadas, G.n(m.epocas, 0)],
        [tx.mejor, G.n(m.mejorEpoca, 0)],
        [TEXTOS.tiempo, G.n(m.minutos, 0) + G.NBSP + TEXTOS.min],
        [mayuscula(tx.parametros), G.n(m.parametros, 0)]
      ], m.nombre + ': ' + G.n(m.epocas, 0) + ' ' + tx.epocas + '; ' + minuscula(tx.mejor) + ', la ' + G.n(m.mejorEpoca, 0));
      g.appendChild(z);
      svg.appendChild(g);
    });

    /* El par más desigual: CBAM entrenó 38 épocas sin guía y 19 con guía. */
    var desigual = null;
    D.pares.forEach(function (p) {
      var d = Math.abs(G.modelo(p.sin).epocas - G.modelo(p.con).epocas);
      if (!desigual || d > desigual.d) desigual = { d: d, arq: p.arq };
    });
    var delPar = filas.filter(function (f) { return f.a.id === desigual.arq; });
    if (delPar.length) {
      var ya = delPar[0].y - 16;
      var yb = delPar[delPar.length - 1].y + 16;
      var xb = Math.max.apply(null, delPar.map(function (f) { return x(f.m.epocas); })) + 46;
      svg.appendChild(G.crea(s('rect', { class: 'resalte', x: L.x0 - 9, y: ya, width: xb - (L.x0 - 9), height: yb - ya }), 12));
    }

    return { svg: svg, razon: L.ancho / alto };
  }

  V.registrar('protocolo', function (paso) {
    var tx = paso.lamina.textos;

    var caja = h('div', { class: 'desliza me-pr-caja' });
    var estrecha = window.matchMedia(P_ESTRECHA);
    function dibuja() {
      var compacta = estrecha.matches;
      var d = dibujaEpocas(tx, compacta ? P_COMPACTA : P_ANCHA);
      caja.replaceChildren(d.svg);
      caja.style.setProperty('--me-razon', d.razon.toFixed(4));
      caja.classList.toggle('me-pr-caja--compacta', compacta);
    }
    function alCambiar() {
      if (!caja.isConnected) { estrecha.removeEventListener('change', alCambiar); return; }
      dibuja();
    }
    dibuja();
    if (estrecha.addEventListener) estrecha.addEventListener('change', alCambiar);

    var tabla = G.tablaOculta(paso.lamina.titulo,
      [TEXTOS.configuracion, TEXTOS.entrenadas, tx.mejor, TEXTOS.tiempo],
      D.modelos.map(function (m) {
        return [m.nombre, G.n(m.epocas, 0), G.n(m.mejorEpoca, 0), G.n(m.minutos, 0) + G.NBSP + TEXTOS.min];
      }));

    var grafico = h('div', { class: 'pila me-pr-grafico' },
      G.leyenda([
        { nodo: muestraBarra(false), texto: TEXTOS.sin },
        { nodo: muestraBarra(true), texto: TEXTOS.con },
        { tipo: 'mejor', texto: tx.mejor }
      ]),
      caja,
      tabla);

    var ajustes = h('dl', { class: 'me-ajustes' }, tx.ajustes.map(function (par, i) {
      return G.surge(h('div', { class: 'me-ajuste' },
        h('dt', { text: par[0] }),
        h('dd', null, M.frase(par[1]))), 2 + i * 1.5);
    }));

    return V.lamina(paso, h('div', { class: 'me-protocolo' }, grafico, ajustes));
  });
})();
