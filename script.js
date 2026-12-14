/* ==========================================================================
   PwnMyBot — vanilla JS
   Mobile menu, navbar scroll state, scroll-reveal, icons, and contact form.
   Everything here is progressive enhancement: the page works without JS.
   ========================================================================== */

(function () {
  'use strict';

  // Flag that JS is running. styles.css only hides `.reveal` elements when
  // <html> has this class, so content stays visible if JS fails to load.
  document.documentElement.classList.add('js');

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     Navbar: add `.scrolled` (blur + shadow) once the page is scrolled
     ------------------------------------------------------------------ */
  function initNavbar() {
    var header = document.getElementById('site-header');
    if (!header) return;

    var update = function () {
      header.classList.toggle('scrolled', window.scrollY > 8);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  /* ------------------------------------------------------------------
     Mobile menu: toggle visibility, aria-expanded, and icon
     ------------------------------------------------------------------ */
  function initMobileMenu() {
    var toggle = document.getElementById('menu-toggle');
    var menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;

    var setExpanded = function (expanded) {
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.setAttribute('aria-label', expanded ? 'Close menu' : 'Open menu');
      menu.classList.toggle('hidden', !expanded);
      // Swap the hamburger for an X
      var icon = toggle.querySelector('[data-lucide]');
      if (icon) {
        icon.setAttribute('data-lucide', expanded ? 'x' : 'menu');
        if (window.lucide) window.lucide.createIcons({ attrs: { 'stroke-width': 2 } });
      }
    };

    toggle.addEventListener('click', function () {
      setExpanded(toggle.getAttribute('aria-expanded') !== 'true');
    });

    // Close when a link is chosen or when focus leaves the menu
    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setExpanded(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setExpanded(false);
        toggle.focus();
      }
    });
  }

  /* ------------------------------------------------------------------
     Scroll reveal: IntersectionObserver adds `.revealed`
     ------------------------------------------------------------------ */
  function initReveal() {
    var items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('revealed'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    items.forEach(function (el) { observer.observe(el); });
  }

  /* ------------------------------------------------------------------
     Contact form: Formspree AJAX with inline validation
     ------------------------------------------------------------------ */
  function initContactForm() {
    var form = document.getElementById('contact-form');
    if (!form) return;

    var formId = 'mkjbbjdz';
    var submitBtn = form.querySelector('[data-fs-submit-btn]');
    var errorBox = form.querySelector('[data-fs-error]');
    var successBox = form.querySelector('[data-fs-success]');
    var honeypot = form.querySelector('.hp-field input');

    // Show a message under a field and mark the input invalid
    var showFieldError = function (input, message) {
      var errorEl = document.getElementById(input.id + '-error');
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.add('is-visible');
      }
      input.setAttribute('aria-invalid', 'true');
    };

    var clearFieldError = function (input) {
      var errorEl = document.getElementById(input.id + '-error');
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.remove('is-visible');
      }
      input.removeAttribute('aria-invalid');
    };

    var clearAllErrors = function () {
      form.querySelectorAll('[aria-invalid]').forEach(clearFieldError);
      if (errorBox) {
        errorBox.textContent = '';
        errorBox.classList.remove('is-visible');
      }
      if (successBox) successBox.classList.remove('is-visible');
    };

    var showFormError = function (message) {
      if (errorBox) {
        errorBox.textContent = message;
        errorBox.classList.add('is-visible');
      }
    };

    var setLoading = function (loading) {
      if (submitBtn) {
        submitBtn.classList.toggle('is-loading', loading);
        submitBtn.disabled = loading;
      }
    };

    // Inline validation: required fields + email format
    var validate = function () {
      var valid = true;
      var firstInvalid = null;

      form.querySelectorAll('[required]').forEach(function (input) {
        var value = input.value.trim();
        var message = '';
        if (!value) {
          message = 'This field is required.';
        } else if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          message = 'Please enter a valid email address.';
        }
        if (message) {
          showFieldError(input, message);
          valid = false;
          if (!firstInvalid) firstInvalid = input;
        } else {
          clearFieldError(input);
        }
      });

      if (firstInvalid) firstInvalid.focus();
      return valid;
    };

    // Clear a field's error as soon as the user fixes it
    form.addEventListener('input', function (event) {
      var input = event.target;
      if (input.matches('[required]') && input.getAttribute('aria-invalid') === 'true') {
        var value = input.value.trim();
        var ok = value && !(input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
        if (ok) clearFieldError(input);
      }
    });

    // If Formspree's library didn't load, let the form post natively (it will
    // redirect to Formspree's thank-you page). Validation still runs first.
    if (!window.formspree) {
      form.addEventListener('submit', function () {
        if (!validate()) event.preventDefault();
      });
      return;
    }

    window.formspree('initForm', {
      formElement: form,
      formId: formId,
      useDefaultStyles: false,

      onSubmit: function () {
        clearAllErrors();
        setLoading(true);
      },

      onSuccess: function () {
        setLoading(false);
        form.reset();
        if (successBox) {
          successBox.classList.add('is-visible');
          successBox.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
        }
      },

      onError: function (ctx, error) {
        setLoading(false);
        // getAllFieldErrors() returns [fieldName, [errors]] entries (a Map entry array)
        error.getAllFieldErrors().forEach(function (entry) {
          var fieldName = entry[0];
          var errors = entry[1];
          var input = form.elements[fieldName];
          if (input && errors.length) showFieldError(input, errors[0].message);
        });
        var formErrors = error.getFormErrors();
        if (formErrors.length) showFormError(formErrors[0].message);
      },

      onFailure: function () {
        setLoading(false);
        showFormError('Something went wrong sending your message. Please try again, or email us directly.');
      }
    });

    // Client-side validation + honeypot check before Formspree's handler runs
    form.addEventListener('submit', function (event) {
      if (honeypot && honeypot.value) {
        event.preventDefault(); // bot filled the hidden field: silently drop
        event.stopPropagation();
        return;
      }
      if (!validate()) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true); // capture phase so this runs before Formspree's submit listener
  }

  /* ------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------ */
  function init() {
    initNavbar();
    initMobileMenu();
    initReveal();
    initContactForm();

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
