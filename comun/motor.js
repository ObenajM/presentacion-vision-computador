/* Navegación por pasos: rutas en el hash, teclado, deslizador y gestos.
   vista.js aporta la función `pintar`, que dibuja cada lámina. */
(function () {
  'use strict';

  var P = window.PRESENTACION;

  /* ---------- Pasos ---------- */
  var pasos = [];
  P.secciones.forEach(function (sec, si) {
    sec.laminas.forEach(function (lam, li) {
      pasos.push({
        indice: pasos.length,
        seccion: sec,
        si: si,
        lamina: lam,
        li: li,
        ruta: sec.laminas.length > 1 ? sec.id + '/' + (li + 1) : sec.id
      });
    });
  });

  function primerPaso(idSeccion) {
    if (P.alias && P.alias[idSeccion]) idSeccion = P.alias[idSeccion];
    for (var i = 0; i < pasos.length; i++) {
      if (pasos[i].seccion.id === idSeccion) return i;
    }
    return -1;
  }

  function indiceDeHash(hash) {
    var limpio = decodeURIComponent((hash || '').replace(/^#\/?/, '')).trim();
    if (!limpio || limpio === 'inicio') return 0;
    var partes = limpio.split('/');
    var base = primerPaso(partes[0]);
    if (base < 0) return 0;
    var total = pasos[base].seccion.laminas.length;
    var n = parseInt(partes[1], 10);
    if (isNaN(n)) n = 1;
    n = Math.min(Math.max(n, 1), total);
    return base + n - 1;
  }

  /* ---------- Utilidad para crear nodos ---------- */
  function h(etiqueta, attrs) {
    var el = document.createElement(etiqueta);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      });
    }
    for (var i = 2; i < arguments.length; i++) agregar(el, arguments[i]);
    return el;
  }
  function agregar(el, hijo) {
    if (hijo === null || hijo === undefined || hijo === false) return;
    if (Array.isArray(hijo)) { hijo.forEach(function (x) { agregar(el, x); }); return; }
    el.appendChild(typeof hijo === 'string' ? document.createTextNode(hijo) : hijo);
  }

  var SVG_NS = 'http://www.w3.org/2000/svg';
  function s(etiqueta, attrs) {
    var el = document.createElementNS(SVG_NS, etiqueta);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (attrs[k] !== null && attrs[k] !== undefined) el.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var hijo = arguments[i];
      if (hijo === null || hijo === undefined) continue;
      el.appendChild(typeof hijo === 'string' ? document.createTextNode(hijo) : hijo);
    }
    return el;
  }

  /* Texto en nodos, con las palabras que llevan guion (Self-Attention) sin partir entre líneas. */
  function frase(t) {
    var nodos = [];
    palabras(t).forEach(function (trozo) {
      if (/\S-\S/.test(trozo)) nodos.push(h('span', { class: 'junto', text: trozo }));
      else nodos.push(document.createTextNode(trozo));
    });
    return nodos;
  }
  /* Parte un texto en palabras y espacios. El punto medio queda pegado a la palabra
     anterior para que nunca empiece una línea. */
  function palabras(t) {
    return String(t).replace(/ \u00B7 /g, '\u00A0\u00B7 ').split(/([ \t\n]+)/).filter(function (x) { return x; });
  }

  function tituloDePaso(paso) {
    var l = paso.lamina;
    if (l.tipo === 'portada') return P.titulo;
    if (l.tipo === 'conclusion') return 'Conclusiones: ' + l.corto;
    return l.titulo;
  }

  /* ---------- Arranque ---------- */
  function iniciar(opciones) {
    var escena = document.getElementById('escena');
    var btnAnt = document.getElementById('anterior');
    var btnSig = document.getElementById('siguiente');
    var cuenta = document.getElementById('cuenta');
    var deslizador = document.getElementById('deslizador');
    var ruta = document.getElementById('ruta');
    var ayuda = document.getElementById('ayuda');
    var btnAyuda = document.getElementById('btn-ayuda');
    var btnPantalla = document.getElementById('btn-pantalla');

    var actual = -1;

    /* Ruta de secciones en la barra superior */
    var enlacesRuta = [];
    if (ruta) {
      var lista = h('ol', { class: 'ruta__lista' });
      P.secciones.forEach(function (sec, si) {
        if (sec.enRuta === false) return;
        var a = h('a', { href: '#' + sec.id, class: 'ruta__enlace', text: sec.nombre });
        enlacesRuta.push({ a: a, si: si });
        lista.appendChild(h('li', { class: 'ruta__item' }, a));
      });
      ruta.appendChild(lista);
    }

    if (deslizador) {
      deslizador.min = 1;
      deslizador.max = pasos.length;
      deslizador.step = 1;
      deslizador.addEventListener('input', function () {
        ir(parseInt(deslizador.value, 10) - 1);
      });
    }

    function ir(i) {
      i = Math.min(Math.max(i, 0), pasos.length - 1);
      if (i === actual) return;
      var destino = '#' + pasos[i].ruta;
      if (location.hash === destino) mostrar(i);
      else location.hash = destino;
    }

    function mostrar(i) {
      var previo = actual;
      actual = i;
      var paso = pasos[i];
      var info = {
        primera: previo < 0,
        direccion: previo < 0 ? 0 : (i > previo ? 1 : -1),
        total: pasos.length,
        ir: ir,
        irASeccion: function (id) { var k = primerPaso(id); if (k >= 0) ir(k); }
      };

      opciones.pintar(paso, info);

      document.title = tituloDePaso(paso) + ' | ' + P.grupo;
      document.documentElement.setAttribute('data-lamina', paso.lamina.tipo);
      if (cuenta) cuenta.textContent = 'Paso ' + (i + 1) + ' de ' + pasos.length;
      if (deslizador) {
        deslizador.value = i + 1;
        deslizador.setAttribute('aria-valuetext', 'Paso ' + (i + 1) + ' de ' + pasos.length + ': ' + tituloDePaso(paso));
        deslizador.style.setProperty('--avance', pasos.length > 1 ? (i / (pasos.length - 1)) : 0);
      }
      if (btnAnt) btnAnt.disabled = i === 0;
      if (btnSig) btnSig.disabled = i === pasos.length - 1;
      enlacesRuta.forEach(function (e) {
        var estado = e.si === paso.si ? 'actual' : (e.si < paso.si ? 'hecha' : 'pendiente');
        e.a.setAttribute('data-estado', estado);
        if (estado === 'actual') {
          e.a.setAttribute('aria-current', 'step');
          if (e.a.scrollIntoView && !info.primera) e.a.scrollIntoView({ block: 'nearest', inline: 'center' });
        } else e.a.removeAttribute('aria-current');
      });
      if (escena && !info.primera) escena.scrollTop = 0;
    }

    function desdeHash() { mostrar(indiceDeHash(location.hash)); }
    window.addEventListener('hashchange', function () {
      var i = indiceDeHash(location.hash);
      if (i !== actual) mostrar(i);
    });

    if (btnAnt) btnAnt.addEventListener('click', function () { ir(actual - 1); });
    if (btnSig) btnSig.addEventListener('click', function () { ir(actual + 1); });

    /* Teclado */
    function pantallaCompleta() {
      var d = document;
      if (d.fullscreenElement) { if (d.exitFullscreen) d.exitFullscreen(); }
      else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(function () {});
    }
    function abrirAyuda() {
      if (!ayuda) return;
      if (ayuda.open) ayuda.close();
      else if (ayuda.showModal) ayuda.showModal();
    }
    if (btnPantalla) {
      if (!document.documentElement.requestFullscreen) btnPantalla.hidden = true;
      btnPantalla.addEventListener('click', pantallaCompleta);
    }
    if (btnAyuda) btnAyuda.addEventListener('click', abrirAyuda);
    if (ayuda) {
      ayuda.addEventListener('click', function (e) { if (e.target === ayuda) ayuda.close(); });
    }

    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (ayuda && ayuda.open) return;
      var t = e.target;
      var etiqueta = t && t.tagName ? t.tagName.toLowerCase() : '';
      if (etiqueta === 'input' || etiqueta === 'select' || etiqueta === 'textarea') return;
      var enControl = etiqueta === 'button' || etiqueta === 'a';
      switch (e.key) {
        case 'ArrowRight': case 'PageDown': ir(actual + 1); break;
        case 'ArrowLeft': case 'PageUp': ir(actual - 1); break;
        case ' ': case 'Spacebar':
          if (enControl) return;
          ir(actual + (e.shiftKey ? -1 : 1)); break;
        case 'Home': ir(0); break;
        case 'End': ir(pasos.length - 1); break;
        case 'f': case 'F': pantallaCompleta(); break;
        case '?': abrirAyuda(); break;
        default:
          if (opciones.tecla && opciones.tecla(e)) break;
          return;
      }
      e.preventDefault();
    });

    /* Gesto de deslizar en pantallas táctiles */
    if (escena) {
      var x0 = null, y0 = null;
      escena.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1) { x0 = null; return; }
        /* Dentro de una figura que se desplaza de lado, el gesto es de la figura. */
        var caja = e.target.closest ? e.target.closest('.desliza') : null;
        if (caja && caja.scrollWidth > caja.clientWidth + 2) { x0 = null; return; }
        x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
      }, { passive: true });
      escena.addEventListener('touchend', function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0;
        var dy = e.changedTouches[0].clientY - y0;
        x0 = null;
        if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) ir(actual + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }

    desdeHash();
  }

  window.Motor = {
    pasos: pasos,
    iniciar: iniciar,
    h: h,
    s: s,
    frase: frase,
    palabras: palabras,
    primerPaso: primerPaso,
    sinMovimiento: function () {
      return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  };
})();
