/* Láminas del grupo «modulos-atencion»: cómo funcionan Self-Attention y Cross-Attention.
   Las dos comparten la geometría: solo cambia de dónde salen consultas, claves y valores. */
(function () {
  'use strict';

  var G = window.G;
  var V = window.Vista;
  var P = window.PRESENTACION;
  var h = window.Motor.h;
  var s = window.Motor.s;
  var HE = P.hechos;
  var NBSP = G.NBSP;

  /* Cadenas cortas que el guion no trae. */
  var TEXTOS = {
    softmax: 'softmax',
    pesosPor: 'pesos · ',
    forma: 'Forma',
    parametros: 'Parámetros',
    entra: 'Entra',
    sale: 'Sale',
    cabezas: 'Cabezas',
    componentes: 'componentes',
    posiciones: 'posiciones',
    rasgos: 'Rasgos por posición',
    fijos: 'senos y cosenos fijos',
    noSeEntrena: 'ninguno; no se entrena',
    seSumaA: 'Se suma a',
    consultasYClaves: 'consultas y claves',
    noValores: 'consultas y claves, no a los valores',
    cadaFila: 'Cada fila',
    sumaUno: 'suma 1',
    porCabeza: 'por cabeza',
    comun: 'común a los cuatro modelos',
    proyeccion: 'Proyección de salida',
    total: 'Total del módulo',
    modelo: 'Modelo completo',
    orienta: 'Se orienta hacia',
    mapaGuia: 'Mapa de la guía',
    medidas: 'Consultas medidas',
    hasta: 'hasta',
    porImagen: 'por imagen',
    cuando: 'Cuándo actúa',
    soloEntrenar: 'solo al entrenar',
    formula: 'Fórmula',
    etapa: 'Etapa',
    formaDatos: 'Forma de los datos',
    tablaSelf: 'Etapas de Self-Attention',
    tablaCross: 'Etapas de Cross-Attention',
    proyectadaDesde: 'proyectada desde',
    delBloque: 'del bloque',
    conGuia: 'Con guía',
    cabezasFrase: 'las cabezas 1 a 3 se orientan cada una hacia una región; la 4 queda libre',
    cuatroCabezas: 'Cuatro cabezas, una detrás de otra',
    libre: 'libre',
    guiaSobre: 'Actúa sobre',
    guiaPesos: 'los pesos de las cabezas 1, 2 y 3',
    guiaMascaras: 'Pseudo-máscaras',
    secuencia: 'El mapa aplanado: una fila de rasgos por posición',
    salenDeAqui: 'Salen de aquí',
    qkv: 'consultas, claves y valores',
    haciaQ: 'Hacia las consultas',
    haciaK: 'Hacia las claves',
    descSelf: 'Diagrama de Self-Attention. A la izquierda, una foto real de un eosinófilo con una retícula ilustrativa de 45 × 45 posiciones: una consulta marcada y los pesos que da al resto del mapa. El mapa profundo de 64 × 45 × 45 se aplana en una columna de 2.025 posiciones de 64 rasgos, de la que salen las consultas, las claves y los valores. A las consultas y a las claves se les suma la fila y la columna; a los valores no. Los pesos de atención, softmax de Q por K transpuesta entre raíz de 16, forman una matriz de 2.025 × 2.025 por cabeza y multiplican a los valores. Con guía, las cabezas 1, 2 y 3 se orientan hacia núcleo, citoplasma y contorno; la 4 queda libre. Las cuatro cabezas se concatenan y se proyectan a 2.025 × 64, se suman a las posiciones de partida y pasan al clasificador, que da 8 clases.',
    descCross: 'Diagrama de Cross-Attention multiescala. A la izquierda, la misma foto real de un eosinófilo con dos retículas ilustrativas: la gruesa del bloque 3, de 45 × 45, con una consulta marcada, y la fina del bloque 2, de 90 × 90, con los pesos que esa consulta da a sus posiciones. Las consultas salen del mapa profundo del bloque 3 y las claves y los valores del mapa intermedio del bloque 2. A las consultas se les suma una fila y columna de 45 × 45 y a las claves otra de 90 × 90; a los valores, ninguna. Los pesos de atención, softmax de Q por K transpuesta entre raíz de 16, forman una matriz de 2.025 × 8.100 por cabeza y multiplican a los valores. Con guía, las cabezas 1, 2 y 3 se orientan hacia núcleo, citoplasma y contorno sobre el mapa del bloque 2; la 4 queda libre. Las cuatro cabezas se concatenan y se proyectan a 2.025 × 64, se suman al mapa profundo y pasan al clasificador, que da 8 clases.'
  };

  var FOTO = 'img/mascara-imagen.jpg';

  /* ---------- Geometría común (unidades del viewBox) ---------- */
  var W = 1150;
  var H = 318;
  var Y_SUP = 12;                     /* por donde viaja la suma residual */
  var Y_Q = 88;
  var Y_K = 172;
  var Y_V = 238;
  var Y_P = (Y_Q + Y_K) / 2;          /* centro de los pesos y de lo que sigue */
  var X_POS = 388;                    /* sumas de fila y columna */
  var R_SUMA = 10;
  /* Caja de fila y columna, de una sola línea, centrada entre las dos sumas: x, y, ancho, alto. */
  var POS_CAJA = [313, Y_P - 22, 150, 44];
  var COL = [240, 254, 60, 254];      /* Self: columna de posiciones (x0, x1, y0, y1) */
  var QKV = [438, 550];               /* cajas de Q, K y V */
  var QKV_ALTO = 36;
  var PESOS = [576, Y_Q - 32, 772, Y_K + 34];    /* x0, y0, x1, y1 */
  var CAPA = 6;                       /* desplazamiento de cada cabeza apilada detrás */
  var Y_GUIA = 268;                   /* punto de «con guía», debajo de la línea de V */
  var X_GUIA = (PESOS[0] + PESOS[2]) / 2 + 26;
  var BLOQUE_INTERMEDIO = 2;          /* índice de HE.lados y HE.canales */
  var BLOQUE_PROFUNDO = 3;
  var X_POR = 810;                    /* pesos · V */
  var R_POR = 12;
  var COMB = [852, Y_P - 50, 977, Y_P + 50];
  var X_RES = 1004;                   /* suma residual */
  var R_RES = 11;
  var CLAS = [1030, Y_P - 34, W, Y_P + 34];
  var X_CLAS = (CLAS[0] + CLAS[2]) / 2;

  var idRecorte = 0;

  /* ---------- Piezas de dibujo ---------- */
  function texto(x, y, contenido, clase, ancla) {
    return G.texto(x, y, contenido, { class: clase || 'ma-t', 'text-anchor': ancla || 'middle' });
  }
  function lineas(x, y, lista, clase, ancla, salto) {
    return lista.map(function (l, i) { return texto(x, y + i * (salto || 20), l, clase, ancla); });
  }
  /* Parte un texto en líneas de hasta `max` caracteres. */
  function envolver(t, max) {
    var res = [];
    var actual = '';
    String(t).split(' ').forEach(function (p) {
      if (actual && (actual + ' ' + p).length > max) { res.push(actual); actual = p; }
      else actual = actual ? actual + ' ' + p : p;
    });
    if (actual) res.push(actual);
    return res;
  }
  /* Grupo SVG; acepta listas anidadas de nodos. */
  function grupo(clase, hijos) {
    var plano = [];
    (function aplana(x) { if (Array.isArray(x)) x.forEach(aplana); else if (x) plano.push(x); })(hijos);
    return G.grupo(clase, plano);
  }

  function punta(x, y, dir) {
    var L = 9, A = 4.5, d;
    if (dir === 'der') d = 'M' + (x - L) + ' ' + (y - A) + 'L' + x + ' ' + y + 'L' + (x - L) + ' ' + (y + A) + 'Z';
    else if (dir === 'abajo') d = 'M' + (x - A) + ' ' + (y - L) + 'L' + x + ' ' + y + 'L' + (x + A) + ' ' + (y - L) + 'Z';
    else d = 'M' + (x - A) + ' ' + (y + L) + 'L' + x + ' ' + y + 'L' + (x + A) + ' ' + (y + L) + 'Z';
    return s('path', { class: 'ma-punta', d: d });
  }
  /* Trazo con punta de flecha al final; se dibuja con la animación de entrada. */
  function camino(puntos, clase, i, sinPunta) {
    var n = puntos.length;
    var a = puntos[n - 2];
    var b = puntos[n - 1];
    var dir = b[0] > a[0] ? 'der' : (b[1] > a[1] ? 'abajo' : 'arriba');
    var fin = b;
    if (!sinPunta) {
      fin = dir === 'der' ? [b[0] - 8, b[1]] : dir === 'abajo' ? [b[0], b[1] - 8] : [b[0], b[1] + 8];
    }
    var d = 'M' + puntos[0][0] + ' ' + puntos[0][1];
    for (var k = 1; k < n - 1; k++) d += 'L' + puntos[k][0] + ' ' + puntos[k][1];
    d += 'L' + fin[0] + ' ' + fin[1];
    var g = s('g', { class: 'ma-camino' + (clase ? ' ' + clase : '') });
    g.appendChild(G.crea(s('path', { class: 'ma-linea', d: d }), i));
    /* La punta aparece mientras el trazo llega (todo termina antes de 2,5 s). */
    if (!sinPunta) g.appendChild(G.surge(punta(b[0], b[1], dir), i + 4));
    return g;
  }
  /* Nodo circular: suma (+) o producto (×). */
  function nodo(x, y, r, signo, clase) {
    var g = s('g', { class: 'ma-nodo' + (clase ? ' ' + clase : '') });
    g.appendChild(s('circle', { class: 'ma-nodo__aro', cx: x, cy: y, r: r }));
    var k = r * 0.55;
    var d = signo === '+'
      ? 'M' + (x - k) + ' ' + y + 'H' + (x + k) + 'M' + x + ' ' + (y - k) + 'V' + (y + k)
      : 'M' + (x - k * 0.75) + ' ' + (y - k * 0.75) + 'L' + (x + k * 0.75) + ' ' + (y + k * 0.75) +
        'M' + (x + k * 0.75) + ' ' + (y - k * 0.75) + 'L' + (x - k * 0.75) + ' ' + (y + k * 0.75);
    g.appendChild(s('path', { class: 'ma-nodo__signo', d: d }));
    return g;
  }
  function caja(x0, y0, x1, y1, clase) {
    return s('rect', { class: clase || 'ma-caja', x: x0, y: y0, width: x1 - x0, height: y1 - y0 });
  }
  /* Zona transparente que recibe la pista. */
  function zona(x0, y0, x1, y1, contenido, etiqueta) {
    return G.pista(s('rect', { class: 'ma-zona', x: x0, y: y0, width: x1 - x0, height: y1 - y0 }), contenido, etiqueta);
  }
  /* Zona con forma libre (unión de rectángulos [x0, y0, x1, y1]). */
  function zonaUnion(rects, contenido, etiqueta) {
    var d = rects.map(function (r) { return 'M' + r[0] + ' ' + r[1] + 'H' + r[2] + 'V' + r[3] + 'H' + r[0] + 'Z'; }).join('');
    return G.pista(s('path', { class: 'ma-zona', d: d }), contenido, etiqueta);
  }

  /* softmax(Q Kᵀ / √16), escrita como una fracción de LaTeX. (cx, y): centro de la raya de fracción. */
  function formula(cx, y) {
    var raiz = String(HE.componentesPorCabeza);
    var g = s('g', { class: 'ma-formula', 'aria-hidden': 'true' });
    /* Los paréntesis dejan aire a la T del superíndice. */
    g.appendChild(texto(cx - 39, y + 7, TEXTOS.softmax, 'ma-f', 'end'));
    g.appendChild(s('path', { class: 'ma-f__trazo', d: 'M' + (cx - 28) + ' ' + (y - 27) + 'Q' + (cx - 37) + ' ' + y + ' ' + (cx - 28) + ' ' + (y + 27) }));
    g.appendChild(s('path', { class: 'ma-f__trazo', d: 'M' + (cx + 28) + ' ' + (y - 27) + 'Q' + (cx + 37) + ' ' + y + ' ' + (cx + 28) + ' ' + (y + 27) }));
    g.appendChild(s('text', { class: 'ma-f', x: cx, y: y - 8, 'text-anchor': 'middle' },
      s('tspan', { class: 'ma-it' }, 'Q'), s('tspan', { class: 'ma-it', dx: 1 }, 'K'),
      s('tspan', { class: 'ma-f__sup', dy: -9 }, 'T')));
    g.appendChild(s('line', { class: 'ma-f__trazo', x1: cx - 21, y1: y, x2: cx + 21, y2: y }));
    /* √16: el «16» mide 1 em (cifras de ancho fijo); la raíz se dibuja con un trazo. */
    g.appendChild(texto(cx + 6, y + 24, raiz, 'ma-f ma-f--den', 'middle'));
    g.appendChild(s('path', { class: 'ma-f__trazo', d: 'M' + (cx - 16) + ' ' + (y + 15) + 'L' + (cx - 12.5) + ' ' + (y + 13) +
      'L' + (cx - 7.5) + ' ' + (y + 27) + 'L' + (cx - 3) + ' ' + (y + 6) + 'L' + (cx + 18) + ' ' + (y + 6) }));
    return g;
  }

  /* Peso ilustrativo de la consulta (no es un dato): casi todo va al núcleo, algo al resto de la célula
     y muy poco al fondo. Coordenadas relativas a la foto (0 a 1). */
  function campana(u, v) {
    function lobulo(cu, cv, ru, rv) { var du = (u - cu) / ru, dv = (v - cv) / rv; return Math.exp(-(du * du + dv * dv)); }
    var dc = Math.hypot(u - 0.515, v - 0.525);
    var celula = 1 / (1 + Math.exp((dc - 0.2) / 0.02));
    var nucleo = Math.max(lobulo(0.5, 0.42, 0.11, 0.065), lobulo(0.42, 0.6, 0.09, 0.08));
    return 0.04 + 0.24 * celula + 0.72 * nucleo;
  }

  /* Pesos ilustrativos en una cuadrícula de n × n posiciones, normalizados para que el mayor valga 1. */
  function pesosIlustrativos(n) {
    var w = [];
    var maximo = 0;
    for (var j = 0; j < n; j++) {
      for (var i = 0; i < n; i++) {
        var v = campana((i + 0.5) / n, (j + 0.5) / n);
        w.push(v);
        if (v > maximo) maximo = v;
      }
    }
    return w.map(function (v) { return v / maximo; });
  }
  /* El mapa de pesos como imagen: blanco con opacidad según el peso (un solo tono). */
  function imagenPesos(n, w) {
    var lienzo = document.createElement('canvas');
    lienzo.width = n;
    lienzo.height = n;
    var ctx = lienzo.getContext && lienzo.getContext('2d');
    if (!ctx) return null;
    var datos = ctx.createImageData(n, n);
    for (var k = 0; k < n * n; k++) {
      datos.data[4 * k] = 255;
      datos.data[4 * k + 1] = 255;
      datos.data[4 * k + 2] = 255;
      datos.data[4 * k + 3] = Math.round(255 * 0.62 * w[k]);
    }
    ctx.putImageData(datos, 0, 0);
    try { return lienzo.toDataURL('image/png'); } catch (e) { return null; }
  }

  /* Foto real con una retícula encima. `celdas`: celdas dibujadas por lado (cada una agrupa varias
     posiciones); `resolucion`: posiciones por lado del mapa de pesos, si lo lleva. */
  function reticula(op) {
    var n = op.celdas;
    var c = op.lado / n;
    var id = 'ma-recorte-' + (++idRecorte);
    var g = s('g', { class: 'ma-reticula' });
    g.appendChild(s('defs', null, s('clipPath', { id: id }, s('rect', { x: op.x, y: op.y, width: op.lado, height: op.lado }))));
    var dentro = s('g', { 'clip-path': 'url(#' + id + ')' });
    /* La foto va atenuada; la animación de entrada se aplica al grupo para no pisar esa opacidad. */
    dentro.appendChild(G.surge(s('g', null, s('image', {
      class: 'ma-foto', href: FOTO, x: op.x, y: op.y, width: op.lado, height: op.lado, preserveAspectRatio: 'xMidYMid slice'
    })), op.i));
    var res = op.resolucion || n;
    var w = op.pesos ? pesosIlustrativos(res) : null;
    if (w) {
      var url = imagenPesos(res, w);
      if (url) {
        dentro.appendChild(G.surge(s('g', null, s('image', {
          class: 'ma-pesos', href: url, x: op.x, y: op.y, width: op.lado, height: op.lado, preserveAspectRatio: 'none'
        })), op.i + 3));
      }
    }
    var d = '';
    for (var k = 1; k < n; k++) {
      d += 'M' + (op.x + k * c).toFixed(2) + ' ' + op.y + 'v' + op.lado + 'M' + op.x + ' ' + (op.y + k * c).toFixed(2) + 'h' + op.lado;
    }
    dentro.appendChild(G.crea(s('path', { class: 'ma-rejilla' + (op.fina ? ' ma-rejilla--fina' : ''), d: d }), op.i + 1));
    g.appendChild(dentro);
    g.appendChild(s('rect', { class: 'ma-borde', x: op.x, y: op.y, width: op.lado, height: op.lado }));
    function punto(u, v) { return [op.x + u * op.lado, op.y + v * op.lado]; }
    return {
      g: g,
      centro: function (i, j) { return [op.x + (i + 0.5) * c, op.y + (j + 0.5) * c]; },
      celda: c,
      /* Posiciones de más peso, separadas entre sí, y unas pocas lejanas, de peso casi nulo,
         para trazar líneas hacia ellas: cada consulta mira todo el mapa. */
      destacadas: function (cuantas, evita) {
        var orden = w.map(function (v, k) { return { k: k, w: v }; }).sort(function (a, b) { return b.w - a.w; });
        var elegidas = [];
        orden.forEach(function (p) {
          if (elegidas.length >= cuantas) return;
          var u = (p.k % res + 0.5) / res, v = (Math.floor(p.k / res) + 0.5) / res;
          if (evita && Math.hypot(u - evita[0], v - evita[1]) < 0.09) return;
          var lejos = elegidas.every(function (e) { return Math.hypot(e.u - u, e.v - v) > 0.1; });
          if (lejos) elegidas.push({ u: u, v: v, w: p.w });
        });
        [[0.12, 0.14], [0.87, 0.2], [0.14, 0.86], [0.86, 0.84]].forEach(function (e) {
          var i = Math.floor(e[0] * res), j = Math.floor(e[1] * res);
          elegidas.push({ u: (i + 0.5) / res, v: (j + 0.5) / res, w: w[j * res + i] });
        });
        return elegidas.map(function (e) { var q = punto(e.u, e.v); return { x: q[0], y: q[1], w: e.w }; });
      }
    };
  }
  /* La celda de consulta: borde y relleno del color de Q. */
  function celdaConsulta(r, i, j, k) {
    var p = r.centro(i, j);
    var m = r.celda / 2;
    return G.surge(s('rect', { class: 'ma-consulta', x: p[0] - m, y: p[1] - m, width: 2 * m, height: 2 * m }), k);
  }
  /* `atenua`: rectángulo [x, y, lado] donde los rayos solo pasan, atenuados (en Cross, sobre el bloque 3). */
  function rayos(desde, hacia, k, atenua) {
    var g = s('g', { class: 'ma-rayos' });
    if (atenua) {
      var id = 'ma-mascara-' + (++idRecorte);
      g.appendChild(s('defs', null, s('mask', { id: id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H },
        s('rect', { class: 'ma-mascara__pasa', x: 0, y: 0, width: W, height: H }),
        s('rect', { class: 'ma-mascara__atenua', x: atenua[0], y: atenua[1], width: atenua[2], height: atenua[2] }))));
      g.setAttribute('mask', 'url(#' + id + ')');
    }
    hacia.forEach(function (p, n) {
      var l = G.linea(desde[0], desde[1], p.x, p.y, 'ma-rayo');
      l.style.strokeOpacity = (0.22 + 0.68 * p.w).toFixed(2);
      g.appendChild(G.crea(l, k + n * 0.3));
    });
    return g;
  }

  /* ---------- Las cuatro cabezas con la guía (HTML, debajo del diagrama) ---------- */
  /* Una frase en su propia línea y, debajo, las cuatro cabezas con la muestra del color de su marco. */
  function filaCabezas(tx, mapa) {
    var frase = tx.cabezas.titulo + ': ' + TEXTOS.cabezasFrase;
    var items = [h('li', { class: 'ma-cabezas__titulo' }, G.muestra('con'), h('span', { text: frase }))];
    ['nucleo', 'citoplasma', 'contorno', null].forEach(function (rid, k) {
      var nombre = tx.cabezas.nombre + NBSP + (k + 1);
      var li;
      if (rid) {
        var reg = G.region(rid);
        li = h('li', { class: 'ma-cabezas__item' },
          h('span', { class: 'ma-muestra ma-muestra--' + rid, 'aria-hidden': 'true' }),
          h('span', { text: nombre + ' · ' + reg.nombre }));
        G.pista(li, [nombre,
          [TEXTOS.orienta, reg.nombre],
          [TEXTOS.mapaGuia, mapa],
          [TEXTOS.medidas, TEXTOS.hasta + ' ' + HE.consultasMedidas + ' ' + TEXTOS.porImagen],
          [TEXTOS.cuando, TEXTOS.soloEntrenar]], nombre + ': ' + reg.nombre);
      } else {
        li = h('li', { class: 'ma-cabezas__item ma-cabezas__item--libre' },
          h('span', { class: 'ma-muestra ma-muestra--libre', 'aria-hidden': 'true' }),
          h('span', { text: nombre + ' · ' + tx.cabezas.libre }));
      }
      items.push(G.surge(li, 12 + k * 0.5));
    });
    return h('ul', { class: 'ma-cabezas', 'aria-label': frase }, G.surge(items[0], 11.5), items.slice(1));
  }

  /* Las cuatro cabezas apiladas detrás de los pesos: la de delante (gris) es la libre; detrás, las tres
     que la guía orienta, con el color de su región. Se devuelven antes que la caja para quedar detrás. */
  function capasCabezas(k) {
    return ['nucleo', 'citoplasma', 'contorno'].map(function (rid, n) {
      var d = CAPA * (n + 1);
      return G.crea(caja(PESOS[0], PESOS[1] - d, PESOS[2], PESOS[3] - d, 'ma-caja ma-capa ma-capa--' + rid), k + n * 0.3);
    }).reverse();
  }

  /* La guía, como en CBAM: punto de «con guía» y línea amarilla que llega a los pesos de atención.
     Cruza la línea de V por encima, con un corte negro a cada lado. */
  function marcaGuia(k) {
    var g = s('g', { class: 'ma-guia' },
      s('line', { class: 'ma-guia__puente', x1: X_GUIA, y1: Y_V - 6, x2: X_GUIA, y2: Y_V + 6 }),
      s('path', { class: 'ma-guia__linea', d: 'M' + X_GUIA + ' ' + (Y_GUIA - 8) + 'V' + (PESOS[3] + 8) }),
      punta(X_GUIA, PESOS[3] + 1, 'arriba'),
      G.marcaCon(X_GUIA, Y_GUIA, 7),
      texto(X_GUIA + 15, Y_GUIA + 6, TEXTOS.conGuia, 'ma-t', 'start'));
    return G.surge(g, k);
  }

  /* ---------- Diagrama común ---------- */
  function construir(paso, modo) {
    var tx = paso.lamina.textos;
    var cruz = modo === 'cross';
    var pm = HE.parametrosModulo[modo];
    var extra = G.arq(modo).parametros - G.arq('cnn').parametros;
    var x = ' × ';
    var n3 = G.n(HE.posicionesProfundas, 0);
    var n2 = G.n(HE.posicionesIntermedias, 0);
    var nClaves = cruz ? n2 : n3;
    var d = HE.dimension;
    var forma3 = n3 + x + d;                                   /* 2.025 × 64 */
    var formaClaves = nClaves + x + d;
    var porCabeza = HE.cabezas + ' ' + TEXTOS.cabezas.toLowerCase() + ' de ' + HE.componentesPorCabeza + ' ' + TEXTOS.componentes;
    var lado3 = HE.lados[3] + x + HE.lados[3];
    var lado2 = HE.lados[2] + x + HE.lados[2];

    var svg = G.lienzo(W, H, cruz ? TEXTOS.descCross : TEXTOS.descSelf, 'ma-lienzo');
    var k = 0;    /* orden de entrada: el que siguen los datos */

    /* ----- Entradas: la retícula (o las dos) sobre la misma célula ----- */
    var salidaQ, salidaKV, origenResidual, resalte;
    if (!cruz) {
      var r = reticula({ x: 18, y: 60, lado: 194, celdas: 15, pesos: true, resolucion: HE.lados[3], i: 0 });
      svg.appendChild(r.g);
      var q = r.centro(7, 6);
      var hacia = r.destacadas(4, [0.5, 0.433]);
      svg.appendChild(rayos(q, hacia, 3));
      svg.appendChild(celdaConsulta(r, 7, 6, 3));
      svg.appendChild(G.surge(grupo('ma-rotulo', [
        texto(18, 24, tx.entrada, 'ma-t', 'start'),
        texto(18, 45, tx.entradaDetalle, 'ma-t2', 'start')
      ]), 0));
      svg.appendChild(G.surge(grupo('ma-rotulo', [
        texto(222, Y_P - 8, tx.posiciones, 'ma-t', 'start'),
        texto(222, Y_P + 14, tx.posicionesDetalle, 'ma-t2', 'start')
      ]), 4));
      svg.appendChild(G.surge(texto(115, 277, G.n(HE.lados[3], 0) + x + G.n(HE.lados[3], 0) + ' = ' + n3, 'ma-t2'), 2));
      svg.appendChild(G.surge(texto(18, 308, tx.esquema, 'ma-t2 ma-it', 'start'), 4));
      salidaQ = 212;
      salidaKV = 212;
      origenResidual = [180, 60];
      resalte = [13, 55, 204, 204];
      svg.appendChild(zona(18, 60, 212, 254, [tx.entrada,
        [TEXTOS.forma, tx.entradaDetalle],
        [tx.posiciones, lado3 + ' = ' + n3],
        [TEXTOS.rasgos, String(d)]], tx.entrada + ', ' + tx.entradaDetalle));
    } else {
      var r1 = reticula({ x: 18, y: 24, lado: 124, celdas: 15, pesos: false, i: 0 });
      var r2 = reticula({ x: 18, y: 160, lado: 124, celdas: 30, pesos: true, resolucion: HE.lados[2], i: 0.6, fina: true });
      svg.appendChild(r1.g);
      svg.appendChild(r2.g);
      var q1 = r1.centro(7, 6);
      var hacia2 = r2.destacadas(4);
      svg.appendChild(rayos(q1, hacia2, 3));
      svg.appendChild(celdaConsulta(r1, 7, 6, 3));
      var pq = r1.centro(7, 6), mq = r1.celda / 2 + 5;
      svg.appendChild(G.surge(s('rect', { class: 'ma-consulta ma-consulta--anillo', x: pq[0] - mq, y: pq[1] - mq, width: 2 * mq, height: 2 * mq }), 3));
      svg.appendChild(G.surge(grupo('ma-rotulo', [
        texto(152, 47, tx.profundo, 'ma-t', 'start'),
        texto(152, 68, tx.profundoDetalle, 'ma-t2', 'start'),
        texto(152, 114, tx.consultas, 'ma-t2', 'start')
      ]), 0));
      svg.appendChild(G.surge(grupo('ma-rotulo', [
        texto(152, 201, tx.intermedio, 'ma-t', 'start'),
        texto(152, 222, tx.intermedioDetalle, 'ma-t2', 'start'),
        texto(152, 264, tx.claves, 'ma-t2', 'start')
      ]), 1));
      svg.appendChild(G.surge(texto(18, 308, tx.esquema, 'ma-t2 ma-it', 'start'), 4));
      salidaQ = 142;
      salidaKV = 142;
      origenResidual = [80, 24];
      resalte = [13, 19, 134, 270];
      svg.appendChild(zona(18, 24, 142, 148, [tx.profundo,
        [TEXTOS.forma, tx.profundoDetalle],
        [tx.consulta, n3 + ' ' + TEXTOS.posiciones]], tx.profundo + ', ' + tx.profundoDetalle));
      svg.appendChild(zona(18, 160, 142, 284, [tx.intermedio,
        [TEXTOS.forma, tx.intermedioDetalle],
        [tx.clave + ' y ' + tx.valor.toLowerCase(), n2 + ' ' + TEXTOS.posiciones]], tx.intermedio + ', ' + tx.intermedioDetalle));
    }
    svg.appendChild(G.crea(s('rect', { class: 'resalte', x: resalte[0], y: resalte[1], width: resalte[2], height: resalte[3] }), 5));

    /* ----- Q, K y V: la fila y la columna solo se suman a Q y a K ----- */
    k = 4;
    svg.appendChild(camino([[salidaQ, Y_Q], [X_POS - R_SUMA, Y_Q]], 'ma-camino--q', k, true));
    svg.appendChild(camino([[salidaKV, Y_K], [X_POS - R_SUMA, Y_K]], 'ma-camino--k', k, true));
    svg.appendChild(camino([[salidaKV, Y_V], [QKV[0], Y_V]], 'ma-camino--v', k));
    svg.appendChild(camino([[X_POS + R_SUMA, Y_Q], [QKV[0], Y_Q]], 'ma-camino--q', k + 2));
    svg.appendChild(camino([[X_POS + R_SUMA, Y_K], [QKV[0], Y_K]], 'ma-camino--k', k + 2));

    var pc = POS_CAJA;
    var posLineas = [tx.posicion, cruz ? lado3 + ' y ' + lado2 : lado3];
    svg.appendChild(G.surge(grupo('ma-pos', [
      nodo(X_POS, Y_Q, R_SUMA, '+'),
      nodo(X_POS, Y_K, R_SUMA, '+'),
      caja(pc[0], pc[1], pc[0] + pc[2], pc[1] + pc[3], 'ma-caja ma-caja--pos'),
      lineas(X_POS, pc[1] + pc[3] / 2 - (posLineas.length - 1) * 9 + 5, posLineas, 'ma-t2', 'middle', 18)
    ]), k + 1));
    svg.appendChild(camino([[X_POS, pc[1]], [X_POS, Y_Q + R_SUMA]], 'ma-camino--pos', k + 1.5));
    svg.appendChild(camino([[X_POS, pc[1] + pc[3]], [X_POS, Y_K - R_SUMA]], 'ma-camino--pos', k + 1.5));
    svg.appendChild(zona(pc[0], pc[1], pc[0] + pc[2], pc[1] + pc[3], [tx.posicion,
      [TEXTOS.forma, cruz ? n3 + x + d + ' y ' + n2 + x + HE.canales[2] : forma3],
      [TEXTOS.seSumaA, TEXTOS.noValores],
      [TEXTOS.parametros, TEXTOS.noSeEntrena]], tx.posicion));

    k = 6;
    var letras = [
      { y: Y_Q, letra: 'Q', nombre: tx.consulta, clase: 'q', forma: forma3, param: pm.consulta,
        entra: cruz ? tx.profundo + ' + ' + tx.posicion.toLowerCase() : tx.posiciones + ' + ' + tx.posicion.toLowerCase() },
      { y: Y_K, letra: 'K', nombre: tx.clave, clase: 'k', forma: formaClaves, param: pm.clave,
        entra: cruz ? tx.intermedio + ' + ' + tx.posicion.toLowerCase() : tx.posiciones + ' + ' + tx.posicion.toLowerCase() },
      { y: Y_V, letra: 'V', nombre: tx.valor, clase: 'v', forma: formaClaves, param: pm.valor,
        entra: cruz ? tx.intermedio : tx.posiciones }
    ];
    letras.forEach(function (L, n) {
      var y0 = L.y - QKV_ALTO / 2;
      svg.appendChild(G.surge(grupo('ma-qkv ma-qkv--' + L.clase, [
        caja(QKV[0], y0, QKV[1], y0 + QKV_ALTO, 'ma-caja ma-caja--' + L.clase),
        texto(QKV[0] + 16, L.y + 8, L.letra, 'ma-letra ma-it', 'middle'),
        texto(QKV[0] + 33, L.y + 6, L.nombre, 'ma-t', 'start')
      ]), k + n * 0.4));
      var filas = [L.nombre + ' (' + L.letra + ')', [TEXTOS.entra, L.entra], [TEXTOS.forma, L.forma], [TEXTOS.cabezas, porCabeza],
        [TEXTOS.parametros, G.n(L.param, 0)]];
      if (cruz && L.clase !== 'q') filas.splice(3, 0, ['', TEXTOS.proyectadaDesde + ' ' + HE.canales[2] + ' rasgos']);
      svg.appendChild(zona(QKV[0], y0, QKV[1], y0 + QKV_ALTO, filas, L.nombre + ', ' + L.forma));
    });
    svg.appendChild(G.surge(texto((QKV[0] + QKV[1]) / 2, Y_V + QKV_ALTO / 2 + 20, tx.porCabeza, 'ma-t2'), k + 1.2));

    /* ----- Pesos de atención ----- */
    k = 7.5;
    svg.appendChild(camino([[QKV[1], Y_Q], [PESOS[0], Y_Q]], 'ma-camino--q', k));
    svg.appendChild(camino([[QKV[1], Y_K], [PESOS[0], Y_K]], 'ma-camino--k', k));
    var pcx = (PESOS[0] + PESOS[2]) / 2;
    var detalle = String(tx.pesosDetalle).split('; ');
    if (detalle.length === 2) detalle[0] += ';';
    svg.appendChild(G.crea(caja(PESOS[0], PESOS[1], PESOS[2], PESOS[3], 'ma-caja ma-caja--pesos'), k));
    svg.appendChild(G.surge(grupo('ma-pesos-texto', [
      texto(pcx, PESOS[1] + 27, tx.pesos, 'ma-t'),
      formula(pcx + 40, PESOS[1] + 70),
      lineas(pcx, PESOS[3] - 31, detalle, 'ma-t2', 'middle', 19)
    ]), k + 1));
    svg.appendChild(zona(PESOS[0], PESOS[1], PESOS[2], PESOS[3], [tx.pesos,
      [TEXTOS.formula, 'softmax(QKᵀ / √' + HE.componentesPorCabeza + ')'],
      [TEXTOS.forma, n3 + x + nClaves + ' ' + TEXTOS.porCabeza],
      [TEXTOS.cadaFila, TEXTOS.sumaUno],
      [TEXTOS.parametros, '0']], tx.pesos + ': softmax de Q por K transpuesta entre raíz de ' + HE.componentesPorCabeza));

    /* ----- pesos · V ----- */
    k = 9;
    svg.appendChild(camino([[PESOS[2], Y_P], [X_POR - R_POR, Y_P]], null, k));
    svg.appendChild(camino([[QKV[1], Y_V], [X_POR, Y_V], [X_POR, Y_P + R_POR]], 'ma-camino--v', k - 1));
    svg.appendChild(G.surge(grupo(null, [
      nodo(X_POR, Y_P, R_POR, '×'),
      s('text', { class: 'ma-t2', x: X_POR, y: Y_P - R_POR - 9, 'text-anchor': 'middle' }, TEXTOS.pesosPor, s('tspan', { class: 'ma-it' }, 'V'))
    ]), k));
    svg.appendChild(zona(X_POR - 16, Y_P - 40, X_POR + 16, Y_P + 16, [TEXTOS.pesosPor + 'V',
      [TEXTOS.forma, n3 + x + HE.componentesPorCabeza + ' ' + TEXTOS.porCabeza]], TEXTOS.pesosPor + 'V'));

    /* ----- Cuatro cabezas concatenadas y proyectadas ----- */
    k = 10;
    svg.appendChild(camino([[X_POR + R_POR, Y_P], [COMB[0], Y_P]], null, k));
    var combLineas = envolver(tx.combinar, 14);
    var ccx = (COMB[0] + COMB[2]) / 2;
    svg.appendChild(G.crea(caja(COMB[0], COMB[1], COMB[2], COMB[3]), k));
    svg.appendChild(G.surge(grupo(null, [
      lineas(ccx, COMB[1] + 28, combLineas, 'ma-t', 'middle', 20),
      texto(ccx, COMB[1] + 28 + combLineas.length * 20 + 4, tx.combinarDetalle, 'ma-t2')
    ]), k + 0.5));
    svg.appendChild(zona(COMB[0], COMB[1], COMB[2], COMB[3], [tx.combinar,
      [TEXTOS.entra, HE.cabezas + x + n3 + x + HE.componentesPorCabeza],
      [TEXTOS.sale, tx.combinarDetalle],
      [TEXTOS.proyeccion, G.n(pm.salida, 0) + ' ' + TEXTOS.parametros.toLowerCase()]], tx.combinar + ', ' + tx.combinarDetalle));

    /* ----- Suma residual y clasificador ----- */
    k = 11;
    svg.appendChild(camino([[COMB[2], Y_P], [X_RES - R_RES, Y_P]], null, k));
    svg.appendChild(camino([origenResidual, [origenResidual[0], Y_SUP], [X_RES, Y_SUP], [X_RES, Y_P - R_RES]], 'ma-camino--res', 2));
    svg.appendChild(G.surge(texto(X_RES - 12, Y_SUP + 21, tx.residual, 'ma-t2', 'end'), 7));
    svg.appendChild(G.surge(nodo(X_RES, Y_P, R_RES, '+'), k));
    svg.appendChild(zona(X_RES - 14, Y_P - 14, X_RES + 14, Y_P + 14, [tx.residual,
      [TEXTOS.forma, forma3], [TEXTOS.parametros, '0']], tx.residual));

    var clasLineas = envolver(tx.clasificador, 11);
    svg.appendChild(camino([[X_RES + R_RES, Y_P], [CLAS[0], Y_P]], null, k + 0.5));
    svg.appendChild(G.crea(caja(CLAS[0], CLAS[1], CLAS[2], CLAS[3]), k + 0.5));
    svg.appendChild(G.surge(grupo(null,
      lineas(X_CLAS, Y_P - (clasLineas.length - 1) * 9.5 + 5, clasLineas, 'ma-t', 'middle', 19)), k + 1));
    svg.appendChild(camino([[X_CLAS, CLAS[3]], [X_CLAS, CLAS[3] + 26]], null, k + 1.2));
    svg.appendChild(G.surge(texto(X_CLAS, CLAS[3] + 46, tx.salida, 'ma-t'), k + 1.5));
    svg.appendChild(zona(CLAS[0], CLAS[1], CLAS[2], CLAS[3] + 52, [tx.clasificador,
      [TEXTOS.entra, forma3], [TEXTOS.sale, tx.salida], [TEXTOS.parametros, TEXTOS.comun]], tx.clasificador));

    /* ----- Parámetros del módulo ----- */
    var param = s('text', { class: 'ma-param', x: W, y: 308, 'text-anchor': 'end' },
      s('tspan', { class: 'ma-param__valor' }, G.signo(extra, 0)),
      s('tspan', { class: 'ma-param__unidad' }, ' ' + tx.parametros));
    svg.appendChild(G.surge(param, 12));
    var filasParam = [TEXTOS.total + ': ' + G.n(extra, 0),
      [tx.consulta, G.n(pm.consulta, 0)], [tx.clave, G.n(pm.clave, 0)], [tx.valor, G.n(pm.valor, 0)],
      [TEXTOS.proyeccion, G.n(pm.salida, 0)],
      [TEXTOS.modelo, G.n(G.arq(modo).parametros, 0)], [G.arq('cnn').nombre, G.n(G.arq('cnn').parametros, 0)]];
    svg.appendChild(zona(W - 340, 286, W, 316, filasParam, G.signo(extra, 0) + ' ' + tx.parametros));

    /* ----- Tabla equivalente ----- */
    var filas = cruz ? [
      [tx.profundo, tx.profundoDetalle + ' → ' + forma3, '—'],
      [tx.intermedio, tx.intermedioDetalle + ' → ' + n2 + x + HE.canales[2], '—'],
      [tx.posicion + ' (solo ' + TEXTOS.consultasYClaves + ')', forma3 + ' y ' + n2 + x + HE.canales[2], '0'],
      [tx.consulta + ' (Q)', forma3, G.n(pm.consulta, 0)],
      [tx.clave + ' (K)', formaClaves, G.n(pm.clave, 0)],
      [tx.valor + ' (V)', formaClaves, G.n(pm.valor, 0)],
      [tx.pesos + ', softmax(QKᵀ / √' + HE.componentesPorCabeza + ')', n3 + x + n2 + ' ' + TEXTOS.porCabeza, '0'],
      [TEXTOS.pesosPor + 'V', n3 + x + HE.componentesPorCabeza + ' ' + TEXTOS.porCabeza, '0'],
      [tx.combinar, tx.combinarDetalle, G.n(pm.salida, 0)],
      [tx.residual, forma3, '0'],
      [tx.clasificador, tx.salida, TEXTOS.comun],
      [TEXTOS.total, '', G.n(extra, 0)]
    ] : [
      [tx.entrada, tx.entradaDetalle, '—'],
      [tx.posiciones, tx.posicionesDetalle, '0'],
      [tx.posicion + ' (solo ' + TEXTOS.consultasYClaves + ')', forma3, '0'],
      [tx.consulta + ' (Q)', forma3, G.n(pm.consulta, 0)],
      [tx.clave + ' (K)', forma3, G.n(pm.clave, 0)],
      [tx.valor + ' (V)', forma3, G.n(pm.valor, 0)],
      [tx.pesos + ', softmax(QKᵀ / √' + HE.componentesPorCabeza + ')', n3 + x + n3 + ' ' + TEXTOS.porCabeza, '0'],
      [TEXTOS.pesosPor + 'V', n3 + x + HE.componentesPorCabeza + ' ' + TEXTOS.porCabeza, '0'],
      [tx.combinar, tx.combinarDetalle, G.n(pm.salida, 0)],
      [tx.residual, forma3, '0'],
      [tx.clasificador, tx.salida, TEXTOS.comun],
      [TEXTOS.total, '', G.n(extra, 0)]
    ];
    var tabla = G.tablaOculta(cruz ? TEXTOS.tablaCross : TEXTOS.tablaSelf, [TEXTOS.etapa, TEXTOS.formaDatos, TEXTOS.parametros], filas);

    var mapa = cruz ? lado2 + ' (' + tx.intermedio.split(':')[0].toLowerCase() + ')' : lado3;
    return V.lamina(paso, h('div', { class: 'ma-pila' },
      h('div', { class: 'desliza ma-caja-svg' }, svg),
      filaCabezas(tx, mapa, cruz),
      tabla));
  }

  V.registrar('modulo-self', function (paso) { return construir(paso, 'self'); });
  V.registrar('modulo-cross', function (paso) { return construir(paso, 'cross'); });
})();
