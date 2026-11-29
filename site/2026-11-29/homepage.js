(() => {
  function init() {
    if (document.querySelector('.fc-contact-launcher')) return;
    const widget = document.createElement('details');
    widget.className = 'fc-contact-launcher';
    widget.innerHTML = `
      <summary><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>Соцсети</summary>
      <nav aria-label="Соцсети и связь с Face Clinic">
        <a href="tel:+79266568808">Позвонить</a>
        <a href="https://wa.me/79266568808" target="_blank" rel="noopener">WhatsApp</a>
        <a href="https://max.ru/u/f9LHodD0cOKE_qbu-CQIdnFhx_wTtIomF4zl6Z2usscpYO8h9_8XfTjv-y8" target="_blank" rel="noopener">MAX</a>
        <a href="https://t.me/faceclinicmoscowchannel" target="_blank" rel="noopener">Telegram</a>
        <a href="https://vk.com/faceclinicgroup" target="_blank" rel="noopener">ВКонтакте</a>
        <a href="https://faceclinicmoscow.ru/zapis">Записаться на консультацию</a>
      </nav>`;
    const slot = document.querySelector('.fc-film-social-slot');
    (slot || document.body).append(widget);
    const summary = widget.querySelector('summary');
    const panel = widget.querySelector('nav');
    const player = document.querySelector('#fc-homepage .fc-film-controls');
    if (player) {
      let frame = 0;
      const avoidPlayer = () => {
        frame = 0;
        if (widget.parentElement === slot) return;
        const controls = player.getBoundingClientRect();
        const contact = summary.getBoundingClientRect();
        const contactTop = widget.open ? panel.getBoundingClientRect().top : contact.top;
        widget.classList.toggle('fc-contact-launcher--clear-player',
          controls.height > 0 && controls.bottom + 8 > contactTop && controls.top < contact.bottom + 8);
      };
      const schedule = () => {
        if (!frame) frame = requestAnimationFrame(avoidPlayer);
      };
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
      widget.addEventListener('toggle', schedule);
      if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(player);
      if (slot && 'IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
          const destination = entry.isIntersecting ? slot : document.body;
          if (widget.parentElement === destination) return;
          const hadFocus = widget.contains(document.activeElement);
          widget.open = false;
          widget.classList.remove('fc-contact-launcher--clear-player');
          destination.append(widget);
          if (hadFocus) summary.focus({ preventScroll: true });
          schedule();
        }, { threshold: .5 }).observe(slot);
      }
      schedule();
    }
    widget.addEventListener('keydown', event => {
      if (event.key === 'Escape' && widget.open) { widget.open = false; summary.focus(); }
    });
    document.addEventListener('click', event => {
      if (!widget.contains(event.target)) widget.open = false;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();

(function () {
  'use strict';
  const root = document.getElementById('fc-homepage');
  if (!root || root.dataset.fcReady === 'true') return;
  root.dataset.fcReady = 'true';
  const methodology = root.querySelector('#fc-methodology');
  if (methodology) {
    const trigger = root.querySelector('[aria-controls="fc-methodology"]');
    const setMethodologyOpen = function (open) {
      trigger.setAttribute('aria-expanded', String(open));
      methodology.hidden = !open;
    };
    trigger.addEventListener('click', function () {
      setMethodologyOpen(methodology.hidden);
    });
    if (window.location.hash === '#fc-methodology') setMethodologyOpen(true);
  }
  const habits = root.querySelector('.fc-film-habits');
  if (habits) {
    document.addEventListener('click', function (event) {
      if (!habits.contains(event.target)) habits.open = false;
    });
    habits.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !habits.open) return;
      event.stopPropagation();
      habits.open = false;
      habits.querySelector('summary').focus();
    });
  }
  const film = root.querySelector('.fc-film-video');
  if (film) {
    const frame = film.closest('.fc-film-frame');
    const controls = frame.querySelector('.fc-film-controls');
    const soundButton = frame.querySelector('[data-fc-film-sound]');
    const playButton = frame.querySelector('[data-fc-film-play]');
    const cleanButton = frame.querySelector('[data-fc-film-clean]');
    const volume = frame.querySelector('[data-fc-film-volume]');
    const intro = frame.querySelector('.fc-film-intro');
    const keepCopy = film.hasAttribute('data-fc-keep-copy');
    const filmStatus = frame.querySelector('.fc-film-status');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileVideo = window.matchMedia('(max-width: 700px)');
    let requestedPlayback = false;
    let manuallyPaused = film.hasAttribute('data-fc-start-paused');
    let cleanView = false;
    let inViewport = !film.hasAttribute('data-fc-start-in-view') || !('IntersectionObserver' in window);
    film.muted = true;
    film.volume = .5;
    volume.parentElement.hidden = film.volume !== .5;
    film.volume = 1;
    const updateFilmControls = function () {
      const playing = !film.paused && !film.ended;
      const activeElement = root.ownerDocument.activeElement;
      if (!playing) {
        cleanView = false;
        if (activeElement === cleanButton) playButton.focus();
      }
      const hideCopy = playing && (cleanView || !keepCopy);
      const audible = !film.muted && film.volume > 0;
      soundButton.setAttribute('aria-pressed', String(audible));
      soundButton.title = audible ? 'Выключить звук' : 'Включить звук';
      volume.value = String(Math.round(film.volume * 100));
      playButton.dataset.fcPaused = String(film.paused);
      playButton.title = film.paused ? 'Воспроизвести видео' : 'Приостановить видео';
      playButton.setAttribute('aria-label', playButton.title);
      cleanButton.hidden = !playing || !keepCopy;
      cleanButton.setAttribute('aria-pressed', String(cleanView));
      cleanButton.title = cleanView ? 'Показать текст' : 'Скрыть текст';
      if (hideCopy && intro.contains(activeElement)) playButton.focus();
      intro.dataset.fcCopyHidden = String(hideCopy);
      intro.inert = hideCopy;
      frame.dataset.fcPlaying = String(playing);
    };
    const playFilm = function () {
      film.play().catch(updateFilmControls);
    };
    const syncPlayback = function () {
      const mayPlay = inViewport && !manuallyPaused && !reducedMotion.matches
        && (!mobileVideo.matches || requestedPlayback);
      if (mayPlay) playFilm();
      else film.pause();
    };
    soundButton.addEventListener('click', function () {
      film.muted = !film.muted && film.volume > 0;
      if (!film.muted && film.volume === 0) film.volume = .5;
      if (film.paused && !film.muted) {
        manuallyPaused = false;
        requestedPlayback = true;
        playFilm();
      }
      updateFilmControls();
    });
    volume.addEventListener('input', function () {
      film.volume = Number(volume.value) / 100;
      film.muted = film.volume === 0;
      updateFilmControls();
    });
    playButton.addEventListener('click', function () {
      manuallyPaused = !film.paused;
      if (manuallyPaused) film.pause();
      else {
        requestedPlayback = true;
        playFilm();
      }
    });
    cleanButton.addEventListener('click', function () {
      cleanView = !cleanView;
      updateFilmControls();
    });
    film.addEventListener('play', updateFilmControls);
    film.addEventListener('pause', updateFilmControls);
    film.addEventListener('ended', function () {
      manuallyPaused = true;
      updateFilmControls();
    });
    film.addEventListener('volumechange', updateFilmControls);
    film.addEventListener('error', function () {
      filmStatus.textContent = 'Не удалось загрузить видео. Попробуйте обновить страницу.';
      filmStatus.hidden = false;
      controls.hidden = true;
    });
    if (!film.getAttribute('src')) {
      filmStatus.textContent = 'Видеоролик ожидает загрузки на сайт.';
      filmStatus.hidden = false;
    } else {
      controls.hidden = false;
      syncPlayback();
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          inViewport = entries[0].isIntersecting;
          syncPlayback();
        }, { threshold: .1 }).observe(frame);
      }
      reducedMotion.addEventListener('change', syncPlayback);
      mobileVideo.addEventListener('change', syncPlayback);
    }
    updateFilmControls();
  }
  const diamondPhoto = root.querySelector('[data-fc-diamond]');
  const glint = root.querySelector('.fc-hero-glint');
  if (diamondPhoto && glint) {
    const [facetX, facetY] = diamondPhoto.dataset.fcDiamond.split(' ').map(Number);
    const placeGlint = function () {
      const { naturalWidth, naturalHeight, offsetWidth, offsetHeight } = diamondPhoto;
      if (!naturalWidth || !offsetWidth || !offsetHeight) return;
      // Match object-fit: cover and the responsive percentage-based object-position.
      const scale = Math.max(offsetWidth / naturalWidth, offsetHeight / naturalHeight);
      const width = naturalWidth * scale;
      const height = naturalHeight * scale;
      const [positionX, positionY] = getComputedStyle(diamondPhoto).objectPosition.split(' ').map(parseFloat);
      glint.style.left = diamondPhoto.offsetLeft + (offsetWidth - width) * positionX / 100 + width * facetX + 'px';
      glint.style.top = diamondPhoto.offsetTop + (offsetHeight - height) * positionY / 100 + height * facetY + 'px';
      glint.hidden = false;
    };
    diamondPhoto.addEventListener('load', placeGlint);
    if ('ResizeObserver' in window) new ResizeObserver(placeGlint).observe(diamondPhoto);
    placeGlint();
  }
  const videoDialog = root.querySelector('.fc-video-dialog');
  if (videoDialog && typeof videoDialog.showModal === 'function') {
    const player = videoDialog.querySelector('.fc-video-player');
    let opener;
    root.querySelectorAll('[data-fc-video-open]').forEach(function (link) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        event.stopPropagation();
        opener = link;
        videoDialog.showModal();
        if (player instanceof HTMLVideoElement) player.play().catch(function () {});
        else player.src = player.dataset.fcVideoSrc;
      });
    });
    videoDialog.addEventListener('click', function (event) {
      if (event.target === videoDialog) videoDialog.close();
    });
    videoDialog.addEventListener('close', function () {
      if (player instanceof HTMLVideoElement) player.pause();
      else player.removeAttribute('src');
      opener?.focus({ preventScroll: true });
    });
  }
  const hero = root.querySelector('.fc-hero-stage');
  const heroPhoto = root.querySelector('.fc-hero-image img');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = null;
  if (hero && heroPhoto) {
    hero.addEventListener('pointermove', function (event) {
      if (motion.matches || root.clientWidth < 1101 || event.pointerType === 'touch') return;
      if (frame !== null) window.cancelAnimationFrame(frame);
      const box = hero.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - .5;
      const y = (event.clientY - box.top) / box.height - .5;
      frame = window.requestAnimationFrame(function () {
        heroPhoto.style.transform = 'translate3d(' + (x * 3) + 'px,' + (y * 3) + 'px,0) scale(1.01)';
        frame = null;
      });
    });
    const resetCover = function () {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      heroPhoto.style.transform = '';
    };
    hero.addEventListener('pointerleave', resetCover);
    motion.addEventListener('change', resetCover);
  }
  // Argon 002: highlightMirrorPoint(), adapted to the existing photo/copy.
  // Geometry is recalculated from the real cover crop, not fixed source coordinates.
  const makeChoice = function (label) {
    const button = root.ownerDocument.createElement('button');
    button.type = 'button';
    button.append.apply(button, Array.from(label.childNodes));
    label.replaceWith(button);
    return button;
  };
  const keyboardChoices = function (group, buttons, select) {
    group.addEventListener('keydown', function (event) {
      const index = buttons.indexOf(event.target);
      if (index < 0) return;
      let next;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % buttons.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = buttons.length - 1;
      else return;
      event.preventDefault(); select(next); buttons[next].focus();
    });
  };
  const mirror = root.querySelector('.fc-mirror-image');
  if (mirror) {
    const group = mirror.querySelector('.fc-observations');
    const photo = mirror.querySelector('.fc-mirror-photo');
    const image = photo.querySelector('img');
    const map = photo.querySelector('svg');
    const points = Array.from(map.querySelectorAll('[data-fc-point]'));
    const buttons = Array.from(group.children).map(makeChoice);
    photo.id = 'fc-mirror-portrait';
    const select = function (index) {
      buttons.forEach(function (button, i) { button.setAttribute('aria-pressed', String(i === index)); });
      points.forEach(function (point, i) { point.dataset.fcActive = String(i === index); });
      mirror.dataset.fcObservation = String(index);
    };
    buttons.forEach(function (button, i) {
      button.dataset.fcObserve = String(i);
      button.setAttribute('aria-controls', photo.id);
      button.addEventListener('pointerenter', function (event) { if (event.pointerType !== 'touch') select(i); });
      button.addEventListener('focus', function () { select(i); });
      button.addEventListener('click', function () { select(i); });
    });
    keyboardChoices(group, buttons, select);
    const landmarks = [[.49,.25],[.50,.59],[.53,.46],[.51,.37],[.45,.35]];
    const draw = function () {
      const box = photo.getBoundingClientRect();
      if (!box.width || !box.height || !image.naturalWidth) return;
      const scale = Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight);
      const position = window.getComputedStyle(image).objectPosition.split(' ');
      const ox = (parseFloat(position[0]) || 0) / 100;
      const oy = (parseFloat(position[1]) || 0) / 100;
      const excessX = image.naturalWidth * scale - box.width;
      const excessY = image.naturalHeight * scale - box.height;
      map.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
      points.forEach(function (point, i) {
        const x = image.naturalWidth * landmarks[i][0] * scale - excessX * ox;
        const y = image.naturalHeight * landmarks[i][1] * scale - excessY * oy;
        const label = buttons[i].getBoundingClientRect();
        const fromLeft = label.left + label.width / 2 < box.left + x;
        const sx = (fromLeft ? label.right : label.left) - box.left;
        const sy = label.top + label.height / 2 - box.top;
        const elbow = sx + (x - sx) * .4;
        point.querySelector('path').setAttribute('d', 'M' + sx + ',' + sy + ' L' + elbow + ',' + sy + ' L' + x + ',' + y);
        point.querySelectorAll('circle').forEach(function (circle) {
          circle.setAttribute('cx', String(x)); circle.setAttribute('cy', String(y));
        });
      });
    };
    mirror.dataset.fcObservationReady = 'true';
    select(0);
    image.addEventListener('load', draw);
    if ('ResizeObserver' in window) {
      const resize = new ResizeObserver(draw);
      resize.observe(photo); resize.observe(group);
    }
    draw();
  }
  // Argon 003: same state transforms and easing; the source image never changes.
  const study = root.querySelector('.fc-expression-visual');
  if (study) {
    const group = study.querySelector('.fc-expression-words');
    const buttons = Array.from(group.children).map(makeChoice);
    const highlight = root.ownerDocument.createElement('i');
    highlight.className = 'fc-expression-highlight';
    highlight.setAttribute('aria-hidden', 'true');
    group.append(highlight);
    group.setAttribute('role', 'group');
    group.dataset.fcEnhanced = 'true';
    const select = function (index) {
      study.dataset.fcStudyState = String(index);
      group.style.setProperty('--fc-state-index', String(index));
      buttons.forEach(function (button, i) { button.setAttribute('aria-pressed', String(i === index)); });
    };
    buttons.forEach(function (button, i) {
      button.dataset.fcStudy = String(i);
      button.setAttribute('aria-controls', study.id);
      button.addEventListener('click', function () { select(i); });
    });
    keyboardChoices(group, buttons, select);
    select(0);
  }
  // Argon 007: cyclic left/center/right slots with synchronized metadata.
  const stage = root.querySelector('.fc-team-stage');
  const doctors = Array.from(root.querySelectorAll('[data-fc-doctor]'));
  const selectors = Array.from(root.querySelectorAll('[data-fc-select]'));
  const controls = root.querySelector('.fc-team-controls');
  const previousButton = stage?.querySelector('[data-fc-prev]');
  const nextButton = stage?.querySelector('[data-fc-next]');
  const status = root.querySelector('[data-fc-status]');
  const portraitButtons = [];
  const running = new Map();
  let current = 0;
  let suppressPortraitClickUntil = 0;
  const show = function (index, announce) {
    const next = (index + doctors.length) % doctors.length;
    const layered = stage.dataset.fcLayered === 'true';
    if (next === current && announce) return;
    const animated = announce && !motion.matches && typeof doctors[0].animate === 'function';
    // Sample an interrupted transition before cancelling; rapid inputs stay continuous.
    const starts = animated ? doctors.map(function (doctor) {
      return window.getComputedStyle(doctor).transform;
    }) : [];
    const previous = doctors.map(function (doctor) { return Number(doctor.dataset.fcPosition || 0); });
    running.forEach(function (animation) { animation.cancel(); });
    running.clear();
    current = next;
    const right = (current + 1) % doctors.length;
    doctors.forEach(function (doctor, i) {
      const position = i === current ? 0 : i === right ? 1 : -1;
      doctor.dataset.fcPosition = String(position);
      // Adjacent portraits are real accessible buttons, not aria-hidden click targets.
      doctor.querySelector('.fc-doctor-name').setAttribute('aria-hidden', String(position !== 0));
      doctor.querySelector('.fc-doctor-role').setAttribute('aria-hidden', String(position !== 0));
      portraitButtons[i].setAttribute('aria-pressed', String(position === 0));
      if (animated) {
        const end = window.getComputedStyle(doctor).transform;
        // Add a midpoint behind the foreground to make the wrap follow a shallow arc.
        const wrap = previous[i] !== 0 && position !== 0;
        const keyframes = [{transform:starts[i]}, {transform:end}];
        if (wrap) {
          const behind = layered ? 'translateY(-4%) scale(.64)' : 'translate3d(0,-70px,-600px) scale(.6)';
          keyframes.splice(1, 0, {transform:behind,offset:.5});
        } else if (!layered) {
          const middle = 'translate3d(' + ((previous[i] + position) * 46) + '%,-38px,-80px) scale(.92)';
          keyframes.splice(1, 0, {transform:middle,offset:.5});
        }
        const animation = doctor.animate(keyframes,{duration:850,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
        running.set(doctor, animation);
        animation.finished.then(function () {
          if (running.get(doctor) === animation) { animation.cancel(); running.delete(doctor); }
        }).catch(function () {});
      }
    });
    selectors.forEach(function (button, i) { button.setAttribute('aria-pressed', String(i === current)); });
    if (announce) status.textContent = (current + 1) + ' из ' + doctors.length + '. ' + doctors[current].querySelector('h3').textContent;
  };
  if (stage && doctors.length > 1 && controls && previousButton && nextButton) {
    doctors.forEach(function (doctor, i) {
      const figure = doctor.querySelector('.fc-doctor-portrait');
      const button = root.ownerDocument.createElement('button');
      button.type = 'button'; button.className = 'fc-doctor-pick';
      button.dataset.fcPick = String(i);
      button.setAttribute('aria-label', 'Выбрать врача: ' + doctor.querySelector('h3').textContent);
      button.append(figure.querySelector('img')); figure.append(button);
      button.addEventListener('click', function () { if (Date.now() >= suppressPortraitClickUntil) show(i, true); });
      portraitButtons.push(button);
    });
    show(0, false);
    stage.dataset.fcEnhanced = 'true';
    controls.hidden = false;
    previousButton.hidden = false;
    nextButton.hidden = false;
    previousButton.addEventListener('click', function () { show(current - 1, true); });
    nextButton.addEventListener('click', function () { show(current + 1, true); });
    selectors.forEach(function (button, i) { button.addEventListener('click', function () { show(i, true); }); });
    stage.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault(); show(current + (event.key === 'ArrowRight' ? 1 : -1), true);
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); show(event.key === 'Home' ? 0 : doctors.length - 1, true);
      }
    });
    let start = null;
    stage.addEventListener('touchstart', function (event) {
      if (event.touches.length !== 1 || event.target.closest('.fc-team-controls,.fc-arrow,a')) { start = null; return; }
      start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    }, { passive: true });
    stage.addEventListener('touchend', function (event) {
      if (!start || !event.changedTouches.length) return;
      const dx = event.changedTouches[0].clientX - start.x;
      const dy = event.changedTouches[0].clientY - start.y;
      start = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        suppressPortraitClickUntil = Date.now() + 350;
        show(current + (dx < 0 ? 1 : -1), true);
      }
    }, { passive: true });
    stage.addEventListener('touchcancel', function () { start = null; }, { passive: true });
    motion.addEventListener('change', function () {
      if (motion.matches) { running.forEach(function (animation) { animation.cancel(); }); running.clear(); }
    });
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('fc-in-view');
        if (entry.target.classList.contains('fc-team')) entry.target.querySelectorAll('img').forEach(function (img) { img.loading = 'eager'; });
        observer.unobserve(entry.target);
      });
    }, { threshold: .12 });
    root.querySelectorAll('.fc-scene').forEach(function (scene) { observer.observe(scene); });
    const scrollText = [
      '.fc-intro-content > h2',
      '.fc-intro-copy > p',
      '.fc-editorial-copy > h2',
      '.fc-editorial-copy > .fc-live-copy',
      '.fc-system-title > h2',
      '.fc-system-copy > *',
      '.fc-services-heading > h2',
      '.fc-live-service-copy',
      '.fc-video-copy > h2',
      '.fc-team > .fc-title',
      '.fc-closing-intro > h2',
      '.fc-closing-copy',
      '.fc-closing-cards h3',
      '.fc-closing-cards p',
    ].join(',');
    root.querySelectorAll(scrollText).forEach(function (element) {
      if (element.getBoundingClientRect().top < window.innerHeight) return;
      element.classList.add('fc-scroll-text');
      observer.observe(element);
    });
  }
})();

(function () {
 'use strict';
 const root = document.getElementById('fc-homepage');
 if (!root || root.dataset.fcLiveReady === 'true') return;
 root.dataset.fcLiveReady = 'true';
 const bios = root.querySelector('.fc-live-doctor-bios');
 if (bios) {
   const panels = Array.from(bios.querySelectorAll('[data-fc-bio]'));
   const sync = function () {
     const active = root.querySelector('.fc-doctor[data-fc-position="0"]');
     if (!active) return;
     const index = Number(active.dataset.fcDoctor);
     panels.forEach(function (panel, i) { panel.hidden = i !== index; });
   };
   bios.dataset.fcBiosReady = 'true';
   sync();
   const activeDoctor = root.querySelector('.fc-doctors');
   if (activeDoctor) new MutationObserver(sync).observe(activeDoctor, { attributes:true,subtree:true,attributeFilter:['data-fc-position'] });
 }
})();
