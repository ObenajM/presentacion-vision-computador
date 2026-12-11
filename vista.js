/* Vistas base (portada, agenda, conclusiones) y marco común de las láminas con figura.
   Cada archivo de laminas/ registra aquí cómo se dibuja su tipo de lámina.
   El texto viene de comun/contenido.js y las cifras de comun/datos.js. */
(function () {
  'use strict';

  var P = window.PRESENTACION;
  var M = window.Motor;
  var C = window.CELULA;
  var h = M.h;
  var s = M.s;
  var escena = document.getElementById('escena');
  var N = 45; /* posiciones por lado del mapa profundo de la CNN */

  /* ---------- Write: el texto se escribe letra por letra ---------- */
  function escrito(etiqueta, clase, texto, extra) {
    var el = h(etiqueta, { class: clase + ' escrito' });
    if (extra) Object.keys(extra).forEach(function (k) { el.setAttribute(k, extra[k]); });
    if (M.sinMovimiento()) { M.frase(texto).forEach(function (n) { el.appendChild(n); }); return el; }

    var i = 0;
    el.setAttribute('aria-label', texto);
    M.palabras(texto).forEach(function (trozo) {
      if (/^[ \t\n]+$/.test(trozo)) { el.appendChild(document.createTextNode(' ')); return; }
      var palabra = h('span', { class: 'palabra', 'aria-hidden': 'true' });
      Array.from(trozo).forEach(function (letra) {
        var l = h('span', { class: 'letra', text: letra });
        l.style.setProperty('--i', i++);
        palabra.appendChild(l);
      });
      el.appendChild(palabra);
    });
    var lag = Math.min(0.03, 0.8 / Math.max(i, 1));
    el.style.setProperty('--lag', lag + 's');
    el.classList.add('escribe');
    /* Al terminar se deja el texto corrido, que es más simple de leer y de copiar. */
    window.setTimeout(function () {
      if (!el.isConnected) return;
      el.classList.remove('escribe');
      el.removeAttribute('aria-label');
      el.replaceChildren.apply(el, M.frase(texto));
    }, (i * lag + 0.62) * 1000 + 120);
    return el;
  }

  /* ---------- Portada: la célula llevada a la rejilla del mapa de atención ---------- */
  var cuadrosCache = null;
  var NOMBRES = { c: 'contorno', n: 'nucleo', t: 'citoplasma' };
  function cuadrosPorRegion() {
    if (cuadrosCache) return cuadrosCache;
    cuadrosCache = C.cuadros.map(function (q) { return { i: q[0], j: q[1], region: NOMBRES[q[2]] }; });
    return cuadrosCache;
  }

  function figuraRejilla(estrena) {
    var L = C.lado, lado = L / N, k;
    var svg = s('svg', {
      class: 'rejilla', viewBox: '0 0 ' + L + ' ' + L, role: 'img',
      'aria-label': 'Fotografía de un leucocito sobre una rejilla de 45 por 45 posiciones. Los cuadros de la rejilla marcan el núcleo, el citoplasma y el contorno de la célula.'
    });
    svg.appendChild(s('image', { class: 'foto', href: C.foto, x: 0, y: 0, width: L, height: L, preserveAspectRatio: 'xMidYMid slice' }));
    var menor = '', mayor = '';
    for (k = 1; k < N; k++) {
      var p = (k * lado).toFixed(2);
      var linea = 'M' + p + ' 0V' + L + 'M0 ' + p + 'H' + L;
      if (k % 5 === 0) mayor += linea; else menor += linea;
    }
    svg.appendChild(s('path', { class: 'rejilla__menor', d: menor }));
    svg.appendChild(s('path', { class: 'rejilla__mayor', d: mayor }));

    var eritrocitos = s('g', { class: 'eritrocitos' });
    C.eritrocitos.forEach(function (e) {
      eritrocitos.appendChild(s('circle', { class: 'eritro', cx: e[0], cy: e[1], r: e[2] }));
    });
    svg.appendChild(eritrocitos);

    var cuadros = s('g', { class: 'cuadros' });
    var todos = cuadrosPorRegion();
    var minimo = Infinity, maximo = -Infinity;
    todos.forEach(function (c) { var v = c.i + c.j; if (v < minimo) minimo = v; if (v > maximo) maximo = v; });
    todos.forEach(function (c) {
      var r = s('rect', {
        class: 'c c-' + c.region,
        x: (c.i * lado + 0.8).toFixed(2), y: (c.j * lado + 0.8).toFixed(2),
        width: (lado - 1.6).toFixed(2), height: (lado - 1.6).toFixed(2)
      });
      /* LaggedStart: los cuadros aparecen en diagonal */
      r.style.setProperty('--d', ((c.i + c.j - minimo) / Math.max(maximo - minimo, 1)).toFixed(3));
      cuadros.appendChild(r);
    });
    svg.appendChild(cuadros);
    svg.appendChild(s('path', { class: 'trazo', d: C.celula, pathLength: 1 }));
    svg.appendChild(s('path', { class: 'trazo', d: C.nucleo, pathLength: 1 }));

    var figura = h('figure', { class: 'figura' + (estrena && !M.sinMovimiento() ? ' figura--estrena' : '') });
    var fijo = null;
    function enfocar(id) {
      if (id) figura.setAttribute('data-foco', id);
      else figura.removeAttribute('data-foco');
    }
    var botones = P.regiones.map(function (r) {
      var b = h('button', { type: 'button', class: 'leyenda__boton leyenda__boton--' + r.id, 'aria-pressed': 'false', text: r.nombre });
      b.addEventListener('mouseenter', function () { enfocar(r.id); });
      b.addEventListener('mouseleave', function () { enfocar(fijo); });
      b.addEventListener('focus', function () { enfocar(r.id); });
      b.addEventListener('blur', function () { enfocar(fijo); });
      b.addEventListener('click', function () {
        fijo = fijo === r.id ? null : r.id;
        botones.forEach(function (otro, n) {
          otro.setAttribute('aria-pressed', P.regiones[n].id === fijo ? 'true' : 'false');
        });
        enfocar(fijo);
      });
      return b;
    });
    figura.appendChild(svg);
    figura.appendChild(h('div', { class: 'leyenda', role: 'group', 'aria-label': 'Resaltar una región' }, botones));
    figura.appendChild(h('figcaption', { class: 'figura__pie', text: P.pieFigura }));
    return figura;
  }

  function portada(paso, info) {
    return h('section', { class: 'lamina lamina--portada' },
      h('div', { class: 'portada__cabeza' },
        h('p', { class: 'portada__origen', text: P.universidad }),
        h('span', { class: 'subrayado' }, escrito('h1', 'portada__titulo', P.titulo))),
      figuraRejilla(info.primera),
      h('div', { class: 'creditos' },
        h('p', { class: 'creditos__fila', text: P.curso }),
        h('div', null,
          h('p', { class: 'creditos__grupo', text: P.grupo }),
          h('ul', { class: 'creditos__nombres' }, P.integrantes.map(function (n) { return h('li', { text: n }); }))),
        h('p', { class: 'creditos__fila' }, h('span', { class: 'creditos__rol', text: 'Profesor: ' }), P.profesor),
        h('p', { class: 'creditos__fila' }, h('span', { class: 'creditos__rol', text: 'Monitor: ' }), P.monitor)));
  }

  /* ---------- Agenda ---------- */
  function cuantas(sec) {
    var n = sec.laminas.length;
    var u = sec.unidad || ['lámina', 'láminas'];
    return n + ' ' + (n === 1 ? u[0] : u[1]);
  }
  function agenda() {
    var filas = P.secciones.filter(function (x) { return x.enAgenda; }).map(function (sec, i) {
      var li = h('li', { class: 'agenda__item' },
        h('a', { class: 'agenda__fila', href: '#' + sec.id, title: cuantas(sec) },
          h('span', { class: 'agenda__num', text: (i + 1) + '.' }),
          h('span', { class: 'agenda__nombre', text: sec.nombre }),
          h('span', { class: 'agenda__resumen' }, M.frase(sec.resumen))));
      li.style.setProperty('--i', i);
      return li;
    });
    return h('section', { class: 'lamina lamina--agenda' },
      h('span', { class: 'subrayado' }, escrito('h1', 'agenda__titulo', 'Agenda')),
      h('ol', { class: 'agenda__lista' }, filas));
  }

  /* ---------- Marco común de las láminas con figura ---------- */
  /* Afirmación arriba, figura en el centro y una nota al pie. `cuerpo` es un nodo o una lista de nodos. */
  function lamina(paso, cuerpo, opciones) {
    var l = paso.lamina;
    var t = l.titulo;
    var largo = t.length <= 58 ? 'corto' : (t.length <= 92 ? 'medio' : 'largo');
    return h('section', { class: 'lamina lamina--contenido l-' + l.tipo + (opciones && opciones.clase ? ' ' + opciones.clase : '') },
      h('header', { class: 'encabezado' },
        h('span', { class: 'subrayado' }, escrito('h1', 'afirmacion', t, { 'data-largo': largo })),
        l.bajada ? h('p', { class: 'bajada' }, M.frase(l.bajada)) : null),
      h('div', { class: 'cuerpo' }, cuerpo),
      l.nota ? h('p', { class: 'nota' }, M.frase(l.nota)) : null);
  }

  /* ---------- Conclusiones ---------- */
  /* Sin viewBox: el rectángulo mide en píxeles reales y el trazo recorre todo el perímetro. */
  function marco() {
    return s('svg', { class: 'marco', 'aria-hidden': 'true' },
      s('rect', { x: 0, y: 0, width: '100%', height: '100%', pathLength: 1 }));
  }
  function conclusion(paso) {
    var sec = paso.seccion;
    var l = paso.lamina;
    var puntos = h('ol', { class: 'puntos', 'aria-label': 'Conclusiones' }, sec.laminas.map(function (c, k) {
      var estado = k === paso.li ? 'actual' : (k < paso.li ? 'hecha' : 'pendiente');
      return h('li', null, h('a', {
        class: 'puntos__enlace', href: '#' + sec.id + '/' + (k + 1), 'data-estado': estado,
        'aria-current': estado === 'actual' ? 'step' : null,
        'aria-label': 'Conclusión ' + (k + 1) + ': ' + c.corto, title: c.corto
      }));
    }));
    return h('section', { class: 'lamina lamina--conclusion' },
      h('p', { class: 'cabecera', text: 'Conclusiones' }),
      puntos,
      h('p', { class: 'conclusion__corto', text: l.corto }),
      escrito('h1', 'conclusion__frase', l.frase),
      l.apoyo && l.apoyo.length ? h('ul', { class: 'apoyo' + (l.apoyo.length > 3 ? ' apoyo--denso' : '') }, l.apoyo.map(function (a, k) {
        var valor = h('span', { class: 'apoyo__valor', text: a.valor });
        if (k === 0) valor.appendChild(marco());
        var li = h('li', { class: 'apoyo__item' }, valor, h('span', { class: 'apoyo__nota', text: a.nota }));
        li.style.setProperty('--i', k);
        return li;
      })) : null,
      l.fotos ? h('div', { class: 'conclusion__fotos' }, l.fotos.map(function (f, k) {
        var fig = h('figure', { class: 'conclusion__foto' },
          h('img', { src: f.src, alt: 'Fotografía de microscopio: ' + f.nombre.toLowerCase(), loading: 'eager' }),
          h('figcaption', { text: f.nombre }));
        fig.style.setProperty('--i', k);
        return fig;
      })) : null,
      l.matiz ? h('p', { class: 'conclusion__matiz', text: l.matiz }) : null);
  }

  var VISTAS = { portada: portada, agenda: agenda, conclusion: conclusion };

  function pintar(paso, info) {
    var vista = VISTAS[paso.lamina.tipo];
    var nodo;
    try {
      nodo = vista ? vista(paso, info) : lamina(paso, null);
    } catch (error) {
      /* Una figura con un fallo no debe dejar la presentación sin navegación. */
      if (window.console) console.error('No se pudo dibujar la lámina «' + paso.lamina.tipo + '»', error);
      nodo = lamina(paso, null);
    }
    escena.replaceChildren(nodo);
  }

  window.Vista = {
    /* registrar(tipo, fn): fn(paso, info) devuelve la <section> de la lámina, normalmente con Vista.lamina(). */
    registrar: function (tipo, fn) { VISTAS[tipo] = fn; },
    lamina: lamina,
    escrito: escrito,
    marco: marco,
    figuraRejilla: figuraRejilla
  };

  /* Arranca cuando ya cargaron los archivos de laminas/. */
  document.addEventListener('DOMContentLoaded', function () { M.iniciar({ pintar: pintar }); });
})();
