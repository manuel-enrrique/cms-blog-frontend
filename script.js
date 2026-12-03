/* portafolio: copiar correo, scroll suave y extras */

(function () {
  'use strict';

  // si no hay JS, los reveal no se animan
  document.documentElement.classList.add('js');

  var EMAIL = '253709@it2id.upchiapas.edu.mx';

  /* aviso que aparece abajo */
  var toastEl = document.querySelector('[data-toast]');
  var toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2200);
  }

  /* copia el texto; si no hay clipboard uso el truco del textarea */
  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }

    // fallback: textarea oculto + execCommand
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '-9999px';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(area);
        ok ? resolve() : reject(new Error('copy-failed'));
      } catch (err) {
        reject(err);
      }
    });
  }

  /* el botón dice "¡Copiado!" 2 s y vuelve a la normal */
  var copyBtn = document.querySelector('.btn-copy');

  if (copyBtn) {
    var label = copyBtn.querySelector('[data-copy-label]');
    var resetTimer = null;

    copyBtn.addEventListener('click', function () {
      var text = copyBtn.getAttribute('data-copy') || EMAIL;

      copyToClipboard(text)
        .then(function () {
          if (!label) return;

          // si lo aprietan seguido, el timer se reinicia
          clearTimeout(resetTimer);
          copyBtn.classList.add('is-copied');
          label.textContent = '¡Copiado!';
          showToast('✓ Correo copiado al portapapeles');

          resetTimer = setTimeout(function () {
            copyBtn.classList.remove('is-copied');
            label.textContent = 'Copiar';
          }, 2000);
        })
        .catch(function () {
          showToast('✕ No se pudo copiar. Selecciona el correo manualmente.');
        });
    });
  }

  /* scroll a los enlaces #id, dejando hueco para el header */
  var HEADER_OFFSET = 64 + 16; // 64 del header + 16 de aire

  function smoothScrollTo(target) {
    var top = target.getBoundingClientRect().top + window.pageYOffset - HEADER_OFFSET;
    var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.scrollTo({
      top: Math.max(top, 0),
      behavior: prefersReduced ? 'auto' : 'smooth'
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      var id = link.getAttribute('href');
      if (!id || id === '#') {
        // enlaces decorativos, no hago nada
        event.preventDefault();
        return;
      }

      var target = document.querySelector(id);
      if (!target) return;

      event.preventDefault();
      smoothScrollTo(target);
    });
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

  /* compartir: nativo si existe, si no copio el enlace */
  var shareBtn = document.querySelector('[data-share]');

  if (shareBtn) {
    shareBtn.addEventListener('click', function () {
      var shareData = {
        title: 'MANUEL CHACÓN · PORTFOLIO.FEED',
        text: 'Estudiante de Ingeniería & Dev Móvil / Web',
        url: window.location.href
      };

      if (navigator.share) {
        navigator.share(shareData).catch(function () { /* el usuario canceló */ });
      } else {
        copyToClipboard(window.location.href)
          .then(function () { showToast(' Enlace copiado'); })
          .catch(function () { showToast(' No se pudo compartir'); });
      }
    });
  }
})();
