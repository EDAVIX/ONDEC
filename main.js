(function () {
  "use strict";

  var data = window.__BRAND__ || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function safe(fn, name) {
    try { fn(); } catch (e) { console.warn("[" + name + "] falló:", e); }
  }

  /* ---------- Navegación: sombra al hacer scroll ---------- */
  function initNav() {
    var nav = $("[data-nav]");
    if (!nav) return;
    var onScroll = function () { nav.classList.toggle("is-scrolled", window.scrollY > 10); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Menú móvil y submenús ---------- */
  function initMenu() {
    var burger = $("[data-burger]");
    var menu = $("[data-menu]");
    if (!burger || !menu) return;

    function setOpen(open) {
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      menu.classList.toggle("is-open", open);
      document.body.style.overflow = open ? "hidden" : "";
    }
    burger.addEventListener("click", function () {
      setOpen(burger.getAttribute("aria-expanded") !== "true");
    });

    $$(".has-sub > .menu-link", menu).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var li = btn.parentElement;
        var open = !li.classList.contains("is-open");
        $$(".has-sub.is-open", menu).forEach(function (o) {
          if (o !== li) { o.classList.remove("is-open"); $(".menu-link", o).setAttribute("aria-expanded", "false"); }
        });
        li.classList.toggle("is-open", open);
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });

    // Cerrar al elegir un enlace interno
    $$("a", menu).forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
    // Cerrar submenús al hacer clic fuera (escritorio)
    document.addEventListener("click", function (e) {
      if (!menu.contains(e.target)) {
        $$(".has-sub.is-open", menu).forEach(function (o) {
          o.classList.remove("is-open"); $(".menu-link", o).setAttribute("aria-expanded", "false");
        });
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
  }

  /* ---------- Acceso privado: no redirige (salvo que se configure en manifest.js) ---------- */
  function initPrivate() {
    $$("[data-private]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        if (data.privateAccessUrl) window.location.href = data.privateAccessUrl;
      });
    });
  }

  /* ---------- Revelado al hacer scroll ---------- */
  function initReveals() {
    var els = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.05, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (el) { io.observe(el); });
    // Red de seguridad: a los 6 s todo queda visible
    setTimeout(function () { els.forEach(function (el) { el.classList.add("is-in"); }); }, 6000);
  }

  /* ---------- Contadores ---------- */
  function initCounters() {
    var els = $$("[data-count]");
    if (!els.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var el = en.target;
        var end = parseInt(el.getAttribute("data-count"), 10);
        var suffix = el.getAttribute("data-suffix") || "";
        var start = end > 1000 ? end - 60 : 0;
        var t0 = null, dur = 1400;
        function step(t) {
          if (!t0) t0 = t;
          var p = Math.min((t - t0) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(start + (end - start) * eased) + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Carrusel de destacados ---------- */
  function initRail() {
    var rail = $("[data-rail]");
    if (!rail) return;
    var step = function () {
      var s = $(".slide", rail);
      return s ? s.getBoundingClientRect().width + 22 : 400;
    };
    var prev = $("[data-rail-prev]"), next = $("[data-rail-next]");
    if (prev) prev.addEventListener("click", function () { rail.scrollBy({ left: -step(), behavior: "smooth" }); });
    if (next) next.addEventListener("click", function () { rail.scrollBy({ left: step(), behavior: "smooth" }); });

    // Arrastrar con el mouse (en táctil el scroll nativo ya funciona)
    var down = false, startX = 0, startLeft = 0, moved = false;
    rail.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse") return;
      down = true; moved = false; startX = e.clientX; startLeft = rail.scrollLeft;
    });
    window.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 5) { moved = true; rail.style.scrollSnapType = "none"; }
      rail.scrollLeft = startLeft - dx;
    });
    window.addEventListener("pointerup", function () {
      if (!down) return;
      down = false; rail.style.scrollSnapType = "";
    });
    rail.addEventListener("click", function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
    rail.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }

  /* ---------- Videos: carga YouTube solo al hacer clic ---------- */
  function initVideos() {
    $$("[data-video]").forEach(function (btn) {
      var thumb = $("img", btn);
      if (thumb) thumb.addEventListener("error", function () { thumb.remove(); });
      btn.addEventListener("click", function () {
        if ($("iframe", btn)) return;
        var id = btn.getAttribute("data-video");
        var f = document.createElement("iframe");
        f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0";
        f.title = btn.getAttribute("aria-label") || "Video de ONDEC";
        f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
        f.allowFullscreen = true;
        btn.appendChild(f);
      });
    });
  }

  /* ---------- Formulario: arma el mensaje y abre WhatsApp ---------- */
  function initForm() {
    var form = $("[data-form]");
    if (!form) return;
    var note = $("[data-form-note]", form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      $$("[required]", form).forEach(function (f) {
        var valid = f.value.trim() !== "" && (f.type !== "email" || /.+@.+\..+/.test(f.value));
        f.classList.toggle("is-invalid", !valid);
        if (!valid) ok = false;
      });
      if (!ok) { note.textContent = "Por favor completa tu nombre, correo, celular y mensaje."; return; }
      var v = function (n) { return (form.elements[n] && form.elements[n].value || "").trim(); };
      var text =
        "Hola ONDEC, les escribo desde la página web.\n\n" +
        "*Nombre:* " + v("nombre") + "\n" +
        "*Correo:* " + v("correo") + "\n" +
        "*Celular:* " + v("celular") + "\n" +
        "*Soy:* " + v("perfil") + "\n\n" +
        "*Mensaje:*\n" + v("mensaje");
      var num = (data.contact && data.contact.whatsapp) || "51962970224";
      var url = "https://wa.me/" + num + "?text=" + encodeURIComponent(text);
      var w = window.open(url, "_blank", "noopener");
      if (!w) window.location.href = url;
      note.textContent = "Abrimos WhatsApp con tu mensaje listo. Solo presiona Enviar.";
      form.reset();
    });
  }

  /* ---------- Parallax suave del hero (GSAP) ---------- */
  /* ---------- Portada: carrusel de 3 portadas con fundido ---------- */
  function initHeroSlider() {
    var hero = $("[data-hero]");
    if (!hero) return;
    var slides = hero.querySelectorAll("[data-hero-slide]");
    var imgs = hero.querySelectorAll("[data-hero-img]");
    var dots = hero.querySelectorAll("[data-hero-dot]");
    var num = hero.querySelector("[data-hero-num]");
    var n = slides.length, cur = 0, timer = null, DELAY = 4000;
    if (n < 2) return;
    hero.style.setProperty("--hero-delay", DELAY + "ms");

    function go(i) {
      i = (i + n) % n;
      if (i === cur) return;
      [slides, imgs, dots].forEach(function (list) {
        if (list[cur]) list[cur].classList.remove("is-active");
      });
      slides[cur].setAttribute("aria-hidden", "true");
      slides[cur].querySelectorAll("a").forEach(function (a) { a.setAttribute("tabindex", "-1"); });
      dots[cur].setAttribute("aria-selected", "false");
      cur = i;
      imgs[cur].removeAttribute("loading");
      // reinicia las animaciones (Ken Burns y barra de progreso)
      void imgs[cur].offsetWidth;
      slides[cur].classList.add("is-active"); imgs[cur].classList.add("is-active"); dots[cur].classList.add("is-active");
      slides[cur].removeAttribute("aria-hidden");
      slides[cur].querySelectorAll("a").forEach(function (a) { a.removeAttribute("tabindex"); });
      dots[cur].setAttribute("aria-selected", "true");
      if (num) num.textContent = ("0" + (cur + 1)).slice(-2);
      hero.setAttribute("data-current", cur);
    }
    function restart() {
      clearInterval(timer);
      var d = dots[cur]; d.classList.remove("is-active"); void d.offsetWidth; d.classList.add("is-active");
      timer = setInterval(function () { if (!hero.classList.contains("is-paused")) go(cur + 1); }, DELAY);
    }
    hero.querySelector("[data-hero-prev]").addEventListener("click", function () { go(cur - 1); restart(); });
    hero.querySelector("[data-hero-next]").addEventListener("click", function () { go(cur + 1); restart(); });
    dots.forEach(function (d, i) { d.addEventListener("click", function () { go(i); restart(); }); });

    // deslizar con el dedo en el celular
    var x0 = null;
    hero.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) { go(cur + (dx < 0 ? 1 : -1)); restart(); }
    }, { passive: true });

    // pausa cuando la pestaña no está visible
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) clearInterval(timer); else restart();
    });
    restart();
  }

  function initHeroParallax() {
    var img = $("[data-parallax]");
    if (!img) return;
    gsap.to(img, {
      yPercent: 12, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
    });
  }

  /* ---------- Calendario litúrgico (se calcula solo, cada día) ---------- */
  function initLiturgy() {
    var root = $("[data-liturgy]");
    if (!root) return;

    var DAY = 86400000;
    var COL = {
      morado: { hex: "#6b3f8f", name: "Morado", m: "Espera, conversión y penitencia." },
      blanco: { hex: "#efe6cf", name: "Blanco", m: "Alegría, pureza y gloria de la Resurrección." },
      verde:  { hex: "#2e9a4a", name: "Verde", m: "Esperanza y crecimiento en la vida cristiana." },
      rojo:   { hex: "#b3262e", name: "Rojo", m: "La Pasión del Señor, el Espíritu Santo y los mártires." },
      rosa:   { hex: "#d98aa6", name: "Rosa", m: "Alegría en medio de la espera y la penitencia." }
    };
    function D(y, m, d) { return new Date(y, m - 1, d, 12); }
    function add(d, n) { return new Date(d.getTime() + n * DAY); }
    function diff(a, b) { return Math.round((a - b) / DAY); }
    function same(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
    function roman(n) {
      var r = "", v = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
      v.forEach(function (p) { while (n >= p[0]) { r += p[1]; n -= p[0]; } });
      return r;
    }
    function easter(Y) {
      var a = Y % 19, b = Math.floor(Y / 100), c = Y % 100, d = Math.floor(b / 4), e = b % 4,
        f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
        i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
        month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
      return D(Y, month, day);
    }
    function advent1(Y) { var x = D(Y, 12, 25), w = x.getDay() || 7; return add(x, -w - 21); }
    function epiphany(Y) { for (var d = 2; d <= 8; d++) { var x = D(Y, 1, d); if (x.getDay() === 0) return x; } }
    function baptism(Y) { var e = epiphany(Y); return e.getDate() >= 7 ? add(e, 1) : add(e, 7); }
    function holyFamily(Y) { // domingo dentro de la octava de Navidad, o 30 de diciembre
      for (var d = 26; d <= 31; d++) { var x = D(Y, 12, d); if (x.getDay() === 0) return x; }
      return D(Y, 12, 30);
    }

    // Año litúrgico que termina en el año civil E
    function year(E) {
      var ea = easter(E), pent = add(ea, 49);
      return {
        E: E, start: advent1(E - 1), xmas: D(E - 1, 12, 25), bap: baptism(E), ash: add(ea, -46),
        palm: add(ea, -7), easter: ea, pent: pent, king: add(advent1(E), -7), end: advent1(E)
      };
    }

    // Traslados de San José y la Anunciación según las normas litúrgicas
    function joseph(Y) {
      var d = D(Y.E, 3, 19);
      if (d >= Y.palm && d < add(Y.easter, 8)) return add(Y.palm, -1);
      if (d.getDay() === 0) return add(d, 1);
      return d;
    }
    function annunciation(Y) {
      var d = D(Y.E, 3, 25);
      if (d >= Y.palm && d < add(Y.easter, 8)) return add(Y.easter, 8);
      if (d.getDay() === 0) return add(d, 1);
      return d;
    }

    function events(E) {
      var Y = year(E), list = [
        ["Primer Domingo de Adviento", Y.start, "morado"],
        ["Inmaculada Concepción de María", D(E - 1, 12, 8), "blanco"],
        ["Natividad del Señor", Y.xmas, "blanco"],
        ["Sagrada Familia", holyFamily(E - 1), "blanco"],
        ["Santa María, Madre de Dios", D(E, 1, 1), "blanco"],
        ["Epifanía del Señor", epiphany(E), "blanco"],
        ["Bautismo del Señor", Y.bap, "blanco"],
        ["Presentación del Señor", D(E, 2, 2), "blanco"],
        ["Miércoles de Ceniza", Y.ash, "morado"],
        ["San José, esposo de la Virgen María", joseph(Y), "blanco"],
        ["Anunciación del Señor", annunciation(Y), "blanco"],
        ["Domingo de Ramos", Y.palm, "rojo"],
        ["Jueves Santo", add(Y.easter, -3), "blanco"],
        ["Viernes Santo", add(Y.easter, -2), "rojo"],
        ["Domingo de Resurrección", Y.easter, "blanco"],
        ["Santo Toribio de Mogrovejo", D(E, 4, 27), "blanco"],
        ["Pentecostés", Y.pent, "rojo"],
        ["Santísima Trinidad", add(Y.pent, 7), "blanco"],
        ["Sagrado Corazón de Jesús", add(Y.pent, 19), "blanco"],
        ["San Pedro y San Pablo", D(E, 6, 29), "rojo"],
        ["Asunción de la Virgen María", D(E, 8, 15), "blanco"],
        ["Santa Rosa de Lima", D(E, 8, 30), "blanco"],
        ["Todos los Santos", D(E, 11, 1), "blanco"],
        ["Fieles Difuntos", D(E, 11, 2), "morado"],
        ["San Martín de Porres", D(E, 11, 3), "blanco"],
        ["Jesucristo, Rey del Universo", Y.king, "blanco"]
      ];
      return list.map(function (e) { return { name: e[0], date: e[1], color: e[2] }; });
    }

    function season(d, Y) {
      var w;
      if (d < Y.xmas) {
        w = Math.floor(diff(d, Y.start) / 7) + 1;
        return { key: "adviento", name: "Tiempo de Adviento", week: roman(w) + " semana de Adviento",
          color: same(d, add(Y.start, 14)) ? "rosa" : "morado" };
      }
      if (d <= Y.bap) return { key: "navidad", name: "Tiempo de Navidad", week: d < D(Y.E, 1, 1) ? "Octava de Navidad" : "Tiempo de Navidad", color: "blanco" };
      if (d < Y.ash) {
        w = Math.floor(diff(d, Y.bap) / 7) + 1;
        return { key: "ordinario", name: "Tiempo Ordinario", week: roman(w) + " semana del Tiempo Ordinario", color: "verde" };
      }
      if (d < Y.palm) {
        var lent1 = add(Y.ash, 4);
        w = d < lent1 ? 0 : Math.floor(diff(d, lent1) / 7) + 1;
        return { key: "cuaresma", name: "Tiempo de Cuaresma", week: w ? roman(w) + " semana de Cuaresma" : "Ceniza y días siguientes",
          color: same(d, add(lent1, 21)) ? "rosa" : "morado" };
      }
      if (d < Y.easter) {
        var n = diff(d, Y.palm), c = n === 0 || n === 5 ? "rojo" : n === 4 ? "blanco" : "morado";
        return { key: "santa", name: "Semana Santa", week: n >= 4 ? "Triduo Pascual" : "Semana Santa", color: c };
      }
      if (d <= Y.pent) {
        w = Math.floor(diff(d, Y.easter) / 7) + 1;
        return { key: "pascua", name: "Tiempo de Pascua", week: same(d, Y.pent) ? "Domingo de Pentecostés" : w === 1 ? "Octava de Pascua" : roman(w) + " semana de Pascua",
          color: same(d, Y.pent) ? "rojo" : "blanco" };
      }
      var sun = add(d, -d.getDay());
      w = 34 - Math.round(diff(Y.king, sun) / 7);
      return { key: "ordinario", name: "Tiempo Ordinario", week: roman(w) + " semana del Tiempo Ordinario", color: "verde" };
    }

    var today = new Date(); today = D(today.getFullYear(), today.getMonth() + 1, today.getDate());
    var q = location.search.match(/fecha=(\d{4})-(\d{2})-(\d{2})/); // para revisar otra fecha: ?fecha=2027-04-04
    if (q) today = D(+q[1], +q[2], +q[3]);
    var E = today >= advent1(today.getFullYear()) ? today.getFullYear() + 1 : today.getFullYear();
    var Y = year(E), S = season(today, Y);
    var all = events(E).concat(events(E + 1));
    var feast = null;
    all.forEach(function (e) { if (same(e.date, today)) feast = e; });
    var color = COL[feast ? feast.color : S.color];
    var fmt = function (d, opt) { var t = d.toLocaleDateString("es-PE", opt); return t.charAt(0).toUpperCase() + t.slice(1); };

    function set(sel, txt) { var el = $(sel, root); if (el) el.textContent = txt; }
    set("[data-lit-date]", fmt(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
    set("[data-lit-season]", S.name);
    set("[data-lit-week]", S.week);
    var fe = $("[data-lit-feast]", root);
    if (fe) { if (feast) { fe.hidden = false; fe.textContent = "Hoy celebramos: " + feast.name; } else fe.hidden = true; }
    set("[data-lit-color]", color.name);
    set("[data-lit-meaning]", color.m);
    var sw = $("[data-lit-swatch]", root); if (sw) sw.style.setProperty("--c", color.hex);
    set("[data-lit-cycle]", { 1: "A", 2: "B", 0: "C" }[E % 3]);
    set("[data-lit-ferial]", E % 2 ? "Año I" : "Año II");
    set("[data-lit-year]", (E - 1) + " – " + E);

    // Próximas celebraciones
    var list = $("[data-lit-list]", root);
    if (list) {
      var next = all.filter(function (e) { return e.date > today; })
        .sort(function (a, b) { return a.date - b.date; }).slice(0, 5);
      list.innerHTML = next.map(function (e) {
        return '<li><span class="lit-dot" style="--c:' + COL[e.color].hex + '"></span><div><strong>' + e.name +
          "</strong><span>" + fmt(e.date, { weekday: "long", day: "numeric", month: "long" }) + "</span></div></li>";
      }).join("");
    }

    // Rueda del año litúrgico
    var svg = $("[data-lit-wheel]", root);
    if (!svg) return;
    var NS = "http://www.w3.org/2000/svg", R = 128, C = 160, total = diff(Y.end, Y.start);
    var segs = [
      ["adviento", "Adviento", Y.start, Y.xmas, COL.morado.hex],
      ["navidad", "Navidad", Y.xmas, add(Y.bap, 1), COL.blanco.hex],
      ["ordinario", "Tiempo Ordinario", add(Y.bap, 1), Y.ash, COL.verde.hex],
      ["cuaresma", "Cuaresma", Y.ash, Y.palm, COL.morado.hex],
      ["santa", "Semana Santa", Y.palm, Y.easter, COL.rojo.hex],
      ["pascua", "Pascua", Y.easter, add(Y.pent, 1), COL.blanco.hex],
      ["ordinario", "Tiempo Ordinario", add(Y.pent, 1), Y.end, COL.verde.hex]
    ];
    function pt(frac, r) {
      var a = frac * 2 * Math.PI - Math.PI / 2;
      return [C + r * Math.cos(a), C + r * Math.sin(a)];
    }
    while (svg.lastChild && svg.lastChild.nodeName !== "title") svg.removeChild(svg.lastChild);
    var hint = $("[data-lit-hint]", root), hintDefault = "Hoy: " + S.name;
    if (hint) hint.textContent = hintDefault;
    segs.forEach(function (sg) {
      var f0 = diff(sg[2], Y.start) / total, f1 = diff(sg[3], Y.start) / total;
      var gap = 0.004, p0 = pt(f0 + gap, R), p1 = pt(f1 - gap, R), large = (f1 - f0) > 0.5 ? 1 : 0;
      var path = document.createElementNS(NS, "path");
      path.setAttribute("d", "M" + p0[0] + " " + p0[1] + " A" + R + " " + R + " 0 " + large + " 1 " + p1[0] + " " + p1[1]);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", sg[4]);
      path.setAttribute("stroke-width", "34");
      path.setAttribute("class", "seg" + (sg[0] === S.key && today >= sg[2] && today < sg[3] ? " is-active" : ""));
      var t = document.createElementNS(NS, "title");
      var label = sg[1] + ": " + fmt(sg[2], { day: "numeric", month: "short" }) + " – " + fmt(add(sg[3], -1), { day: "numeric", month: "short" });
      t.textContent = label;
      path.appendChild(t);
      path.addEventListener("mouseenter", function () { if (hint) hint.textContent = label; });
      path.addEventListener("mouseleave", function () { if (hint) hint.textContent = hintDefault; });
      svg.appendChild(path);
    });
    var ft = diff(today, Y.start) / total, mp = pt(ft, R);
    var pulse = document.createElementNS(NS, "circle");
    pulse.setAttribute("cx", mp[0]); pulse.setAttribute("cy", mp[1]); pulse.setAttribute("r", "9");
    pulse.setAttribute("fill", "#fff"); pulse.setAttribute("class", "marker-pulse");
    var dot = document.createElementNS(NS, "circle");
    dot.setAttribute("cx", mp[0]); dot.setAttribute("cy", mp[1]); dot.setAttribute("r", "9");
    dot.setAttribute("fill", "#fff"); dot.setAttribute("stroke", color.hex); dot.setAttribute("stroke-width", "4");
    dot.setAttribute("class", "marker");
    svg.appendChild(pulse); svg.appendChild(dot);
  }

  /* ---------- Calendario: animación al hacer scroll (GSAP + ScrollTrigger) ---------- */
  function initLiturgyScroll() {
    var root = $("[data-liturgy]");
    if (!root) return;
    var bg = $("[data-lit-bg]", root);
    var today = $(".lit-today", root), next = $(".lit-next", root), wheel = $(".lit-wheel", root);
    var segs = $$(".seg", root), markers = $$(".marker, .marker-pulse", root);
    var items = $$(".lit-list li", root), center = $(".lit-wheel-center", root), legend = $$(".lit-legend span", root);
    var mobile = window.matchMedia("(max-width: 760px)").matches;

    // Fondo con parallax suave durante todo el recorrido de la sección
    if (bg) {
      gsap.fromTo(bg, { yPercent: -8, scale: 1.08 }, {
        yPercent: 8, scale: 1, ease: "none",
        scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true }
      });
    }

    // Preparar los arcos de la rueda para "dibujarse"
    segs.forEach(function (p) {
      var len = p.getTotalLength();
      p.style.strokeDasharray = len + " " + len;
      p.dataset.len = len;
    });

    var tl = gsap.timeline({
      defaults: { ease: "power2.out" },
      scrollTrigger: {
        trigger: root,
        start: mobile ? "top 85%" : "top 75%",
        end: mobile ? "top 5%" : "top 15%",
        scrub: 0.8
      }
    });
    if (wheel) tl.fromTo(wheel, { autoAlpha: 0, scale: .85, rotate: -40 }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 1 }, .1);
    segs.forEach(function (p, i) {
      tl.fromTo(p, { strokeDashoffset: +p.dataset.len }, { strokeDashoffset: 0, duration: .45, ease: "none" }, .25 + i * .14);
    });
    if (center) tl.fromTo(center, { autoAlpha: 0 }, { autoAlpha: 1, duration: .4 }, .6);
    if (markers.length) tl.fromTo(markers, { autoAlpha: 0 }, { autoAlpha: 1, duration: .25 }, 1.2);
    if (legend.length) tl.fromTo(legend, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .3, stagger: .06 }, 1.1);
    if (today) tl.fromTo(today, { autoAlpha: 0, x: mobile ? 0 : -70, y: mobile ? 40 : 0 }, { autoAlpha: 1, x: 0, y: 0, duration: .8 }, .35);
    if (next) tl.fromTo(next, { autoAlpha: 0, x: mobile ? 0 : 70, y: mobile ? 40 : 0 }, { autoAlpha: 1, x: 0, y: 0, duration: .8 }, .45);
    if (items.length) tl.fromTo(items, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .35, stagger: .1 }, .8);

    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  }

  function initYear() {
    var y = $("[data-year]");
    if (y) y.textContent = new Date().getFullYear();
  }

  function boot() {
    safe(initNav, "initNav");
    safe(initMenu, "initMenu");
    safe(initPrivate, "initPrivate");
    safe(initReveals, "initReveals");
    safe(initCounters, "initCounters");
    safe(initRail, "initRail");
    safe(initVideos, "initVideos");
    safe(initForm, "initForm");
    safe(initHeroSlider, "initHeroSlider");
    safe(initLiturgy, "initLiturgy");
    safe(initYear, "initYear");

    if (window.gsap && window.ScrollTrigger) {
      try { gsap.registerPlugin(ScrollTrigger); } catch (_) {}
      safe(initHeroParallax, "initHeroParallax");
      safe(initLiturgyScroll, "initLiturgyScroll");
    }
    document.documentElement.classList.add("is-ready");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
