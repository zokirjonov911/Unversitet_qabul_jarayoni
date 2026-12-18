/* ==========================================================================
   CYPRUS INTERNATIONAL UNIVERSITY — INTERACTIONS
   Vanilla JavaScript, no dependencies.

   Modules:
     01. Shared helpers
     02. Sticky header state
     03. Mobile navigation
     04. Smooth in-page scrolling
     05. Active navigation link
     06. Scroll-reveal animations
     07. Animated statistics
     08. Testimonial carousel
     09. Footer year
   ========================================================================== */
(function () {
  'use strict';

  /* ==========================================================================
     01. SHARED HELPERS
     ========================================================================== */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var header = document.querySelector('[data-header]');
  var nav = document.querySelector('[data-nav]');
  var navToggle = document.querySelector('[data-nav-toggle]');

  /* ==========================================================================
     02. STICKY HEADER STATE
     Adds a shadow once the page has scrolled away from the top.
     ========================================================================== */
  if (header) {
    var scrollTicking = false;

    var updateHeader = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 10);
      scrollTicking = false;
    };

    window.addEventListener(
      'scroll',
      function () {
        if (!scrollTicking) {
          scrollTicking = true;
          window.requestAnimationFrame(updateHeader);
        }
      },
      { passive: true }
    );

    updateHeader();
  }

  /* ==========================================================================
     03. MOBILE NAVIGATION
     Toggles the menu, locks page scroll, traps focus and supports Escape.
     ========================================================================== */
  if (header && nav && navToggle) {
    var menuOpen = false;
    var desktopQuery = window.matchMedia('(min-width: 981px)');

    var setMenu = function (open, restoreFocus) {
      if (open === menuOpen) return;

      menuOpen = open;
      header.classList.toggle('is-menu-open', open);
      document.body.classList.toggle('is-menu-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');

      if (open) {
        // Move focus into the menu for keyboard and screen-reader users.
        window.requestAnimationFrame(function () {
          var firstLink = nav.querySelector('a[href]');
          if (firstLink) firstLink.focus({ preventScroll: true });
        });
      } else if (restoreFocus) {
        navToggle.focus({ preventScroll: true });
      }
    };

    navToggle.addEventListener('click', function () {
      setMenu(!menuOpen);
    });

    // Close the menu when a menu link is used and return focus to the toggle.
    header.addEventListener('click', function (event) {
      if (event.target.closest('a') && menuOpen) setMenu(false, true);
    });

    // Escape closes the menu; Tab is kept inside the header while it is open.
    document.addEventListener('keydown', function (event) {
      if (!menuOpen) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        setMenu(false, true);
        return;
      }

      if (event.key !== 'Tab') return;

      var focusable = Array.prototype.filter.call(
        header.querySelectorAll('a[href], button:not([disabled])'),
        function (element) {
          return element.offsetWidth > 0 || element.offsetHeight > 0;
        }
      );

      if (!focusable.length) return;

      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      var active = document.activeElement;

      if (event.shiftKey && (active === first || !header.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !header.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    });

    // Returning to desktop widths should always reset the mobile menu.
    var handleDesktopChange = function (event) {
      if (event.matches) setMenu(false);
    };

    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', handleDesktopChange);
    } else if (typeof desktopQuery.addListener === 'function') {
      desktopQuery.addListener(handleDesktopChange);
    }
  }

  /* ==========================================================================
     04. SMOOTH IN-PAGE SCROLLING
     Handles every same-page anchor and offsets the sticky header via
     CSS scroll-padding. External links, mailto and tel links are untouched.
     ========================================================================== */
  var pageLinks = document.querySelectorAll('a[href*="#"]');

  pageLinks.forEach(function (link) {
    var rawHref = link.getAttribute('href');
    if (!rawHref || rawHref === '#') return;

    var url;
    try {
      url = new URL(link.href, window.location.href);
    } catch (error) {
      return;
    }

    // Only intercept links that point to the current document.
    if (url.pathname !== window.location.pathname || url.search !== window.location.search) {
      return;
    }

    var targetId = decodeURIComponent(url.hash.replace('#', ''));
    if (!targetId) return;

    var target = document.getElementById(targetId);
    if (!target) return;

    link.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      event.preventDefault();

      // Note: menu links inside the header are closed by the header's own
      // click handler before this runs, keeping the menu state in sync.
      target.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start'
      });

      if (window.history && window.history.pushState) {
        try {
          window.history.pushState(null, '', '#' + targetId);
        } catch (error) {
          // Some browsers restrict history updates on local file URLs.
        }
      }
    });
  });

  /* ==========================================================================
     05. ACTIVE NAVIGATION LINK
     Watches the major sections and highlights the matching nav item.
     ========================================================================== */
  var navLinks = document.querySelectorAll('.nav-link');
  var navSections = ['home', 'about', 'universities', 'register']
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(Boolean);

  var setActiveNav = function (id) {
    navLinks.forEach(function (link) {
      var isActive = link.getAttribute('href') === '#' + id;
      link.classList.toggle('is-active', isActive);

      if (isActive) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  if ('IntersectionObserver' in window && navSections.length) {
    var navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActiveNav(entry.target.id);
        });
      },
      {
        rootMargin: '-42% 0px -52% 0px',
        threshold: 0
      }
    );

    navSections.forEach(function (section) {
      navObserver.observe(section);
    });
  }

  /* ==========================================================================
     06. SCROLL-REVEAL ANIMATIONS
     Elements with .reveal fade up when they enter the viewport.
     ========================================================================== */
  var revealElements = document.querySelectorAll('.reveal');

  if (!('IntersectionObserver' in window) || reduceMotion) {
    revealElements.forEach(function (element) {
      element.classList.add('is-visible');
    });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.14,
        rootMargin: '0px 0px -60px 0px'
      }
    );

    revealElements.forEach(function (element) {
      revealObserver.observe(element);
    });
  }

  /* ==========================================================================
     07. ANIMATED STATISTICS
     Counts from zero to the target number when the stat is first seen.
     ========================================================================== */
  var counters = document.querySelectorAll('[data-counter]');

  var runCounter = function (element) {
    var target = parseInt(element.getAttribute('data-target'), 10) || 0;
    var suffix = element.getAttribute('data-suffix') || '';

    if (reduceMotion) {
      element.textContent = target + suffix;
      return;
    }

    var duration = 1500;
    var startTime = null;

    var tick = function (timestamp) {
      if (startTime === null) startTime = timestamp;

      var progress = Math.min((timestamp - startTime) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      var value = Math.round(target * eased);

      element.textContent = value + suffix;

      if (progress < 1) {
        window.requestAnimationFrame(tick);
      } else {
        element.textContent = target + suffix;
      }
    };

    window.requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window) {
    var counterObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          runCounter(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );

    counters.forEach(function (counter) {
      counterObserver.observe(counter);
    });
  } else {
    counters.forEach(runCounter);
  }

  /* ==========================================================================
     08. TESTIMONIAL CAROUSEL
     Responsive carousel: 3 cards on desktop, 2 on tablet, 1 on mobile.
     Supports arrows, generated dots, swipe, autoplay and keyboard-friendly
     controls. Autoplay pauses on hover, focus and hidden tabs.
     ========================================================================== */
  var testimonialSection = document.getElementById('testimonials');
  var slider = document.querySelector('[data-testimonial-slider]');

  if (testimonialSection && slider) {
    var track = slider.querySelector('[data-slider-track]');
    var cards = track ? Array.prototype.slice.call(track.children) : [];
    var dotsWrapper = slider.querySelector('[data-slider-dots]');
    var prevButton = testimonialSection.querySelector('[data-slider-prev]');
    var nextButton = testimonialSection.querySelector('[data-slider-next]');

    if (track && cards.length && dotsWrapper) {
      track.id = 'testimonial-track';

      var currentPage = 0;
      var renderedPages = 0;
      var dotButtons = [];
      var autoplayTimer = null;
      var resizeTimer = null;
      var swipeStart = null;

      // Announce page changes to assistive technology.
      var liveRegion = document.createElement('p');
      liveRegion.className = 'sr-only';
      liveRegion.setAttribute('role', 'status');
      liveRegion.setAttribute('aria-live', 'polite');
      slider.appendChild(liveRegion);

      var getPerView = function () {
        if (window.matchMedia('(max-width: 640px)').matches) return 1;
        if (window.matchMedia('(max-width: 980px)').matches) return 2;
        return 3;
      };

      var getPageCount = function () {
        return Math.max(1, cards.length - getPerView() + 1);
      };

      var getGap = function () {
        var styles = window.getComputedStyle(track);
        var gap = parseFloat(styles.columnGap || styles.gap);
        return Number.isNaN(gap) ? 0 : gap;
      };

      var updateDots = function () {
        dotButtons.forEach(function (dot, index) {
          var isActive = index === currentPage;
          dot.classList.toggle('is-active', isActive);

          if (isActive) {
            dot.setAttribute('aria-current', 'true');
          } else {
            dot.removeAttribute('aria-current');
          }
        });
      };

      var renderDots = function () {
        var pageCount = getPageCount();

        // Rebuild only when the responsive page count changes.
        if (pageCount !== renderedPages) {
          dotsWrapper.innerHTML = '';
          dotButtons = [];
          renderedPages = pageCount;

          if (pageCount <= 1) {
            dotsWrapper.hidden = true;
            return;
          }

          dotsWrapper.hidden = false;

          for (var page = 0; page < pageCount; page += 1) {
            (function (pageIndex) {
              var dot = document.createElement('button');
              dot.type = 'button';
              dot.className = 'slider-dot';
              dot.setAttribute('aria-label', 'Show testimonial page ' + (pageIndex + 1) + ' of ' + pageCount);
              dot.setAttribute('aria-controls', 'testimonial-track');

              dot.addEventListener('click', function () {
                goToPage(pageIndex);
                restartAutoplay();
              });

              dotsWrapper.appendChild(dot);
              dotButtons.push(dot);
            })(page);
          }
        }

        updateDots();
      };

      var goToPage = function (page, focusDot) {
        var pageCount = getPageCount();

        // Clamp/wrap the page index.
        currentPage = ((page % pageCount) + pageCount) % pageCount;

        var cardWidth = cards[0].getBoundingClientRect().width;
        var offset = -(currentPage * (cardWidth + getGap()));

        track.style.transform = 'translate3d(' + offset + 'px, 0, 0)';
        updateDots();

        liveRegion.textContent =
          'Testimonial page ' + (currentPage + 1) + ' of ' + pageCount;

        if (focusDot && dotButtons[currentPage]) {
          dotButtons[currentPage].focus({ preventScroll: true });
        }
      };

      var stopAutoplay = function () {
        if (autoplayTimer !== null) {
          window.clearInterval(autoplayTimer);
          autoplayTimer = null;
        }
      };

      var canAutoplay = function () {
        return !reduceMotion && !document.hidden && cards.length > getPerView();
      };

      var startAutoplay = function () {
        stopAutoplay();
        if (!canAutoplay()) return;

        autoplayTimer = window.setInterval(function () {
          goToPage(currentPage + 1);
        }, 6500);
      };

      var restartAutoplay = function () {
        startAutoplay();
      };

      // Arrows
      if (prevButton) {
        prevButton.addEventListener('click', function () {
          goToPage(currentPage - 1);
          restartAutoplay();
        });
      }

      if (nextButton) {
        nextButton.addEventListener('click', function () {
          goToPage(currentPage + 1);
          restartAutoplay();
        });
      }

      // Pause autoplay while the visitor is interacting with the section.
      testimonialSection.addEventListener('pointerenter', stopAutoplay);
      testimonialSection.addEventListener('pointerleave', startAutoplay);
      testimonialSection.addEventListener('focusin', stopAutoplay);
      testimonialSection.addEventListener('focusout', function (event) {
        if (!testimonialSection.contains(event.relatedTarget)) startAutoplay();
      });

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          stopAutoplay();
        } else {
          startAutoplay();
        }
      });

      // Lightweight touch/pen swipe support.
      track.addEventListener('pointerdown', function (event) {
        if (event.pointerType === 'mouse') return;
        swipeStart = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY
        };
      });

      track.addEventListener('pointerup', function (event) {
        if (!swipeStart || event.pointerId !== swipeStart.id) return;

        var deltaX = event.clientX - swipeStart.x;
        var deltaY = event.clientY - swipeStart.y;
        swipeStart = null;

        if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
          goToPage(currentPage + (deltaX < 0 ? 1 : -1));
          restartAutoplay();
        }
      });

      track.addEventListener('pointercancel', function () {
        swipeStart = null;
      });

      // Keep the carousel aligned after viewport or font changes.
      var handleResize = function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(function () {
          currentPage = Math.min(currentPage, getPageCount() - 1);
          renderDots();
          goToPage(currentPage);
          startAutoplay();
        }, 150);
      };

      window.addEventListener('resize', handleResize);

      // Initial paint
      renderDots();
      window.requestAnimationFrame(function () {
        goToPage(0);
        startAutoplay();
      });

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
          goToPage(currentPage);
        });
      }

      window.addEventListener('load', function () {
        goToPage(currentPage);
      });
    }
  }

  /* Ro'yxatdan o'tish formasi (ma'lumot brauzerda saqlanadi) */
  var regForm = document.getElementById('register-form');
  if (regForm) {
    var regMsg = document.getElementById('register-msg');
    regForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      Array.prototype.forEach.call(regForm.elements, function (f) {
        if (!f.name) return;
        var bad = !f.value.trim() || (f.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.value)) ||
          (f.type === 'tel' && f.value.replace(/\D/g, '').length < 9) || (f.type === 'password' && f.value.length < 6);
        f.classList.toggle('is-invalid', bad);
        if (bad) ok = false;
      });
      regMsg.classList.remove('is-ok');
      if (!ok) { regMsg.textContent = 'Iltimos, barcha maydonlarni to‘g‘ri to‘ldiring.'; return; }
      var data = {};
      Array.prototype.forEach.call(regForm.elements, function (f) { if (f.name && f.name !== 'parol') data[f.name] = f.value; });
      try {
        var list = JSON.parse(localStorage.getItem('abituriyentlar') || '[]');
        list.push(data);
        localStorage.setItem('abituriyentlar', JSON.stringify(list));
      } catch (err) {}
      regMsg.classList.add('is-ok');
      regMsg.textContent = 'Rahmat, ' + data.ism + '! Ro‘yxatdan muvaffaqiyatli o‘tdingiz. Tez orada siz bilan bog‘lanamiz.';
      regForm.reset();
    });
  }

  /* ==========================================================================
     09. FOOTER YEAR
     ========================================================================== */
  var yearElements = document.querySelectorAll('[data-year]');
  var currentYear = String(new Date().getFullYear());

  yearElements.forEach(function (element) {
    element.textContent = currentYear;
  });
})();
