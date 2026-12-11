/* Piezas comunes de las figuras: formato de cifras, escalas, ejes, marcas,
   leyenda, tabla para lectores de pantalla y la etiqueta flotante (pista). */
(function () {
  'use strict';

  var M = window.Motor;
  var D = window.DATOS;
  var P = window.PRESENTACION;
  var h = M.h;
  var s = M.s;
  var MENOS = '−';
  var NBSP = ' ';

  /* ---------- Cifras en español: coma decimal, punto de millar, signo menos tipográfico ---------- */
  function redondea(v, d) {
    var f = Math.pow(10, d);
    return Math.round((Math.abs(v) + 1e-9) * f) / f;
  }
  function miles(entero) {
    return String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  /* n(96.0246) → "96,02"; n(11951, 0) → "11.951" */
  /* Un valor que redondea a cero se escribe sin signo: nunca «−0,00». */
  function n(v, d) {
    if (d === undefined) d = 2;
    var r = redondea(v, d);
    var partes = r.toFixed(d).split('.');
    return (v < 0 && r > 0 ? MENOS : '') + miles(partes[0]) + (partes[1] ? ',' + partes[1] : '');
  }
  /* signo(-1.9133) → "−1,91"; signo(0.2118) → "+0,21" */
  function signo(v, d) {
    if (d === undefined) d = 2;
    var r = redondea(v, d);
    var partes = r.toFixed(d).split('.');
    return (r === 0 ? '' : (v < 0 ? MENOS : '+')) + miles(partes[0]) + (partes[1] ? ',' + partes[1] : '');
  }
  function pct(v, d) { return n(v, d) + NBSP + '%'; }
  function pp(v, d) { return signo(v, d) + NBSP + 'pp'; }

  /* ---------- Consultas a los datos ---------- */
  var porId = {};
  D.modelos.forEach(function (m) { porId[m.id] = m; });
  var arqPorId = {};
  D.arquitecturas.forEach(function (a) { arqPorId[a.id] = a; });
  var regionPorId = {};
  P.regiones.forEach(function (r) { regionPorId[r.id] = r; });

  function modelo(id) { return porId[id]; }
  function arq(id) { return arqPorId[id]; }
  function region(id) { return regionPorId[id]; }
  function par(idArq) {
    return { sin: porId[idArq + '_sin'], con: porId[idArq + '_con'] };
  }

  /* ---------- Escala lineal ---------- */
  function escala(d0, d1, r0, r1) {
    var f = function (v) { return r0 + (v - d0) / (d1 - d0) * (r1 - r0); };
    f.dominio = [d0, d1];
    f.rango = [r0, r1];
    return f;
  }

  /* ---------- Lienzo SVG ---------- */
  /* El lienzo llena la zona de la figura y conserva su proporción. `descripcion`
     es lo que oye quien usa lector de pantalla. */
  function lienzo(ancho, alto, descripcion, clase) {
    var svg = s('svg', {
      class: 'lienzo' + (clase ? ' ' + clase : ''),
      viewBox: '0 0 ' + ancho + ' ' + alto,
      role: 'img',
      'aria-label': descripcion
    });
    svg.style.aspectRatio = ancho + ' / ' + alto;
    return svg;
  }
  function grupo(clase, hijos) {
    var g = s('g', { class: clase || null });
    (hijos || []).forEach(function (x) { if (x) g.appendChild(x); });
    return g;
  }
  function texto(x, y, contenido, attrs) {
    var a = { x: x, y: y };
    if (attrs) Object.keys(attrs).forEach(function (k) { a[k] = attrs[k]; });
    return s('text', a, String(contenido));
  }
  function linea(x1, y1, x2, y2, clase) {
    return s('line', { x1: x1, y1: y1, x2: x2, y2: y2, class: clase || null });
  }

  /* Eje horizontal con marcas, y líneas de guía si se da `rejilla: [yArriba, yAbajo]`. */
  function ejeX(op) {
    var g = s('g', { class: 'eje eje--x' });
    var e = op.escala;
    if (op.rejilla) {
      op.marcas.forEach(function (m) {
        g.appendChild(linea(e(m.v), op.rejilla[0], e(m.v), op.rejilla[1], 'eje__guia'));
      });
    }
    if (op.linea !== false) g.appendChild(linea(e.rango[0], op.y, e.rango[1], op.y, 'eje__linea'));
    op.marcas.forEach(function (m) {
      g.appendChild(texto(e(m.v), op.y + (op.separacion || 22), m.t, { class: 'eje__texto', 'text-anchor': 'middle' }));
    });
    if (op.titulo) {
      g.appendChild(texto((e.rango[0] + e.rango[1]) / 2, op.y + (op.separacionTitulo || 50), op.titulo, { class: 'eje__titulo', 'text-anchor': 'middle' }));
    }
    return g;
  }
  /* Eje vertical: solo marcas y líneas de guía, sin línea de eje. */
  function ejeY(op) {
    var g = s('g', { class: 'eje eje--y' });
    var e = op.escala;
    op.marcas.forEach(function (m) {
      if (op.rejilla) g.appendChild(linea(op.rejilla[0], e(m.v), op.rejilla[1], e(m.v), 'eje__guia'));
      g.appendChild(texto(op.x - (op.separacion || 10), e(m.v), m.t, { class: 'eje__texto', 'text-anchor': 'end', 'dominant-baseline': 'central' }));
    });
    return g;
  }

  /* ---------- Marcas de las dos condiciones ---------- */
  /* Sin guía: anillo hueco. Con guía: punto lleno. La forma acompaña siempre al color. */
  function marcaSin(cx, cy, r) {
    return s('circle', { class: 'marca marca--sin', cx: cx, cy: cy, r: r || 7 });
  }
  function marcaCon(cx, cy, r) {
    return s('circle', { class: 'marca marca--con', cx: cx, cy: cy, r: r || 7 });
  }

  /* ---------- Leyenda ---------- */
  /* items: [{ tipo: 'sin' | 'con' | 'uniforme' | 'linea-sin' | 'linea-con' | 'mejor', texto }] o { nodo, texto } */
  function muestra(tipo) {
    var svg = s('svg', { class: 'leyenda-g__muestra', viewBox: '0 0 28 16', 'aria-hidden': 'true' });
    if (tipo === 'sin') svg.appendChild(marcaSin(14, 8, 5.5));
    else if (tipo === 'con') svg.appendChild(marcaCon(14, 8, 5.5));
    else if (tipo === 'uniforme') svg.appendChild(linea(14, 1, 14, 15, 'marca-uniforme'));
    else if (tipo === 'linea-sin') svg.appendChild(linea(1, 8, 27, 8, 'curva curva--sin'));
    else if (tipo === 'linea-con') svg.appendChild(linea(1, 8, 27, 8, 'curva curva--con'));
    else if (tipo === 'mejor') svg.appendChild(s('path', { class: 'marca-mejor', d: 'M14 2 L19 8 L14 14 L9 8 Z' }));
    return svg;
  }
  function leyenda(items) {
    return h('ul', { class: 'leyenda-g' }, items.map(function (it) {
      return h('li', { class: 'leyenda-g__item' }, it.nodo || muestra(it.tipo), h('span', { text: it.texto }));
    }));
  }

  /* ---------- Tabla equivalente para lectores de pantalla ---------- */
  function tablaOculta(titulo, cabeceras, filas) {
    /* La caja es la que se oculta: una tabla no respeta un ancho menor que su contenido. */
    return h('div', { class: 'solo-lector' }, h('table', null,
      h('caption', { text: titulo }),
      h('thead', null, h('tr', null, cabeceras.map(function (c) { return h('th', { scope: 'col', text: c }); }))),
      h('tbody', null, filas.map(function (f) {
        return h('tr', null, f.map(function (c, i) {
          return i === 0 ? h('th', { scope: 'row', text: String(c) }) : h('td', { text: String(c) });
        }));
      }))));
  }

  /* ---------- Pista: etiqueta flotante al pasar el cursor o al enfocar con el teclado ---------- */
  var caja = null;
  function cajaPista() {
    if (!caja) {
      caja = h('div', { class: 'pista', role: 'status', 'aria-live': 'polite' });
      caja.hidden = true;
      document.body.appendChild(caja);
    }
    return caja;
  }
  function llenar(contenido) {
    var c = cajaPista();
    var v = typeof contenido === 'function' ? contenido() : contenido;
    if (typeof v === 'string') c.replaceChildren(document.createTextNode(v));
    else if (Array.isArray(v)) {
      /* [título, [etiqueta, valor], [etiqueta, valor]…] */
      var nodos = [h('strong', { class: 'pista__titulo', text: v[0] })];
      v.slice(1).forEach(function (fila) {
        nodos.push(h('span', { class: 'pista__fila' },
          h('span', { class: 'pista__etiqueta', text: fila[0] }),
          h('span', { class: 'pista__valor', text: fila[1] })));
      });
      c.replaceChildren.apply(c, nodos);
    } else c.replaceChildren(v);
  }
  function colocar(x, y) {
    var c = cajaPista();
    c.hidden = false;
    var r = c.getBoundingClientRect();
    var ancho = document.documentElement.clientWidth;
    var alto = document.documentElement.clientHeight;
    var izq = Math.min(Math.max(8, x + 14), ancho - r.width - 8);
    var arriba = y + 18;
    if (arriba + r.height > alto - 8) arriba = Math.max(8, y - r.height - 12);
    c.style.left = izq + 'px';
    c.style.top = arriba + 'px';
  }
  function ocultarPista() { if (caja) caja.hidden = true; }
  /* Asocia una pista a un elemento. `contenido`: texto, lista [título, [etiqueta, valor]…]
     o una función que devuelve una de las dos cosas. El elemento queda enfocable con Tab. */
  function pista(el, contenido, etiqueta) {
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    if (etiqueta) el.setAttribute('aria-label', etiqueta);
    el.classList.add('con-pista');
    el.addEventListener('pointerenter', function (e) { llenar(contenido); colocar(e.clientX, e.clientY); });
    el.addEventListener('pointermove', function (e) { if (caja && !caja.hidden) colocar(e.clientX, e.clientY); });
    el.addEventListener('pointerleave', ocultarPista);
    el.addEventListener('focus', function () {
      var r = el.getBoundingClientRect();
      llenar(contenido);
      colocar(r.left + r.width / 2, r.bottom - 6);
    });
    el.addEventListener('blur', ocultarPista);
    return el;
  }
  window.addEventListener('hashchange', ocultarPista);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') ocultarPista(); });

  /* ---------- Animación de entrada ---------- */
  /* crea(el, i): el trazo se dibuja (ShowCreation). surge(el, i): aparece subiendo un poco.
     `i` escalona el arranque. Con movimiento reducido no hacen nada. */
  function crea(el, i) {
    el.setAttribute('pathLength', '1');
    el.classList.add('crea');
    el.style.setProperty('--i', i || 0);
    return el;
  }
  function surge(el, i) {
    el.classList.add('surge');
    el.style.setProperty('--i', i || 0);
    return el;
  }

  /* Foto del conjunto de datos. */
  function foto(src, alt, clase) {
    return h('img', { class: 'foto' + (clase ? ' ' + clase : ''), src: src, alt: alt, decoding: 'async', draggable: 'false' });
  }

  window.G = {
    n: n, signo: signo, pct: pct, pp: pp, MENOS: MENOS, NBSP: NBSP,
    modelo: modelo, arq: arq, region: region, par: par,
    escala: escala, lienzo: lienzo, grupo: grupo, texto: texto, linea: linea, ejeX: ejeX, ejeY: ejeY,
    marcaSin: marcaSin, marcaCon: marcaCon, leyenda: leyenda, muestra: muestra,
    tablaOculta: tablaOculta, pista: pista, ocultarPista: ocultarPista,
    crea: crea, surge: surge, foto: foto
  };
})();
