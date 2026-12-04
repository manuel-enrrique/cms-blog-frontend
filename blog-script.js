/* blog: filtros, buscador, modal de lectura y conexión con CMS API */

(function () {
  'use strict';

  document.documentElement.classList.add('js');

  /* qué está filtrado ahora */
  var state = { category: 'all', query: '' };

  var posts = Array.prototype.slice.call(document.querySelectorAll('.post'));
  var filters = Array.prototype.slice.call(document.querySelectorAll('.filter'));
  var emptyEl = document.querySelector('[data-empty]');
  var resultsEl = document.querySelector('[data-results]');

  /* oculta los posts que no coinciden con categoría o búsqueda */
  function applyFilters() {
    var visible = 0;
    var query = state.query.trim().toLowerCase();

    posts.forEach(function (post) {
      var matchCategory =
        state.category === 'all' || post.getAttribute('data-category') === state.category;

      var matchQuery = !query || post.textContent.toLowerCase().indexOf(query) !== -1;

      var show = matchCategory && matchQuery;
      post.classList.toggle('is-hidden', !show);
      if (show) visible++;
    });

    if (emptyEl) emptyEl.hidden = visible !== 0;

    if (resultsEl) {
      resultsEl.textContent =
        visible === 0
          ? 'Sin artículos que coincidan'
          : visible === 1
          ? '1 artículo publicado'
          : visible + ' artículos publicados';
    }
  }

  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filters.forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');

      state.category = btn.getAttribute('data-filter') || 'all';
      applyFilters();
    });
  });

  /* panel del buscador */
  var searchToggle = document.querySelector('[data-search-toggle]');
  var searchPanel = document.querySelector('[data-search-panel]');
  var searchInput = document.querySelector('[data-search-input]');
  var searchClose = document.querySelector('[data-search-close]');

  function openSearch() {
    if (!searchPanel) return;
    searchPanel.classList.add('is-open');
    if (searchToggle) searchToggle.setAttribute('aria-expanded', 'true');
    if (searchInput) searchInput.focus();
  }

  function closeSearch() {
    if (!searchPanel) return;
    searchPanel.classList.remove('is-open');
    if (searchToggle) searchToggle.setAttribute('aria-expanded', 'false');
    if (searchInput) {
      searchInput.value = '';
      state.query = '';
      applyFilters();
    }
  }

  if (searchToggle) {
    searchToggle.addEventListener('click', function () {
      var isOpen = searchPanel && searchPanel.classList.contains('is-open');
      isOpen ? closeSearch() : openSearch();
    });
  }

  if (searchClose) searchClose.addEventListener('click', closeSearch);

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      state.query = searchInput.value;
      applyFilters();
    });

    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSearch();
    });
  }

  /* botón de "ver todo": limpia filtros y búsqueda */
  var resetBtn = document.querySelector('[data-reset]');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      closeSearch();
      filters.forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-filter') === 'all');
      });
      state.category = 'all';
      applyFilters();
    });
  }

  /* modal: el texto de cada post está en los <template> de abajo */
  var modal = document.querySelector('[data-modal]');
  var modalBody = document.querySelector('[data-modal-body]');
  var modalTag = document.querySelector('[data-modal-tag]');
  var modalMeta = document.querySelector('[data-modal-meta]');
  var lastFocused = null;

  function openModal(slug, trigger) {
    if (!modal || !modalBody) return;

    var template = document.getElementById('post-' + slug);
    if (!template) return;

    var post = trigger ? trigger.closest('.post') : null;

    modalBody.innerHTML = '';
    modalBody.appendChild(template.content.cloneNode(true));
    modalBody.scrollTop = 0;

    if (modalTag && post) {
      var tagEl = post.querySelector('.badge');
      modalTag.textContent = tagEl ? tagEl.textContent : 'DEV.BLOG';
    }
    if (modalMeta && post) {
      var metaEl = post.querySelector('.post__meta');
      modalMeta.textContent = metaEl ? metaEl.textContent.replace(/\s+/g, ' ').trim() : '';
    }

    lastFocused = trigger || document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    var closeBtn = modal.querySelector('.modal__close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (modalBody) modalBody.innerHTML = '';
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  document.querySelectorAll('[data-post]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openModal(btn.getAttribute('data-post'), btn);
    });
  });

  document.querySelectorAll('[data-modal-close]').forEach(function (el) {
    el.addEventListener('click', closeModal);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
  });

  /* sombra en el header cuando bajo un poco */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* los .reveal aparecen cuando entran en pantalla */
  var revealEls = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach(function (el) { observer.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* primera pasada al cargar */
  applyFilters();

  /* integración con Builder API, CMS API y Metrics API */
  var API_BASE = window.location.origin + "/api/v1";
  var feedEl = document.querySelector("[data-feed]");
  var catMap = {
    "Web & Spring Boot": "spring",
    "Android / Kotlin": "android",
    "Proyectos & Caso ModaSystem": "modasystem",
    "Algoritmos / C++": "cpp"
  };

  // 1. Registrar visita en Metrics API
  fetch(API_BASE + "/metrics/hit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ruta: "/blog.html" })
  }).catch(function () {});

  // 2. Renderizar estructura + posts publicados desde Builder API (comunicada con CMS y Metrics)
  if (feedEl) {
    fetch(API_BASE + "/builder/render")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (payload) {
        if (!payload) return;

        // Aplicar configuración del Builder al encabezado del blog
        if (payload.estructura) {
          var titleEl = document.getElementById("blog-title");
          var subEl = document.querySelector(".hero-blog__sub");
          if (titleEl && payload.estructura.titulo_sitio) {
            titleEl.textContent = payload.estructura.titulo_sitio;
          }
          if (subEl && payload.estructura.subtitulo_sitio) {
            subEl.textContent = payload.estructura.subtitulo_sitio;
          }
        }

        var apiPosts = payload.feed || [];
        var vistasMap = (payload.metricas_en_vivo && payload.metricas_en_vivo.vistas_por_post) || {};

        apiPosts.slice().reverse().forEach(function (p) {
          var slugKey = "api-" + p.id;
          var catSlug = catMap[p.categoria] || "spring";
          var fecha = new Date(p.fecha_creacion).toLocaleDateString("es-MX", { month: "long", year: "numeric" });
          var lecturas = vistasMap[String(p.id)] || 0;

          var article = document.createElement("article");
          article.className = "post reveal is-visible";
          article.setAttribute("data-category", catSlug);
          article.innerHTML =
            "<div class=\"post__top\">" +
              "<span class=\"badge badge--neon\">" + p.categoria + "</span>" +
              "<span class=\"badge badge--muted\">CMS · " + lecturas + " vistas</span>" +
            "</div>" +
            "<p class=\"post__meta mono\"><time>" + fecha + "</time><span class=\"post__sep\">•</span><span class=\"post__read\">3 min de lectura</span></p>" +
            "<h3 class=\"post__title\">" + p.titulo + "</h3>" +
            "<p class=\"post__excerpt\">" + p.contenido.slice(0, 150) + (p.contenido.length > 150 ? "…" : "") + "</p>" +
            "<button class=\"post__link\" type=\"button\" data-post=\"" + slugKey + "\">Leer artículo completo <span class=\"post__arrow\">→</span></button>";

          var tpl = document.createElement("template");
          tpl.id = "post-" + slugKey;
          tpl.innerHTML = "<article class=\"reader\"><h1 class=\"reader__title\">" + p.titulo + "</h1><p>" + p.contenido.replace(/\n/g, "</p><p>") + "</p></article>";
          document.body.appendChild(tpl);

          article.querySelector("[data-post]").addEventListener("click", function () {
            fetch(API_BASE + "/metrics/hit", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ruta: "/blog.html", post_id: p.id })
            }).catch(function () {});
            openModal(slugKey, this);
          });

          feedEl.prepend(article);
          posts.unshift(article);
        });

        applyFilters();
      })
      .catch(function () {});
  }
})();
