// Shared navigation, examples and email requests. All choices stay on this page.
(() => {
  'use strict';

  const nav = document.querySelector('#main-nav');
  const menu = document.querySelector('#menu-toggle');
  const groups = [...nav.querySelectorAll('.disclose')];
  const desktop = window.matchMedia('(min-width: 1000px)');
  let hoverOpened = null;
  let closeTimer;
  let switchTimer;

  function disclose(button, open) {
    if (!open && hoverOpened === button) hoverOpened = null;
    button.setAttribute('aria-expanded', String(open));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
  }

  function collapse() {
    clearTimeout(closeTimer);
    clearTimeout(switchTimer);
    groups.forEach(button => disclose(button, false));
  }

  function setMenu(open) {
    collapse();
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) nav.querySelector('a').focus();
  }

  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  desktop.addEventListener('change', () => setMenu(false));
  groups.forEach(button => {
    const group = button.parentElement;
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    function openOnHover() {
      collapse();
      disclose(button, true);
      hoverOpened = button;
    }
    function onHover(event) {
      if (!desktop.matches || event.pointerType !== 'mouse') return;
      // Keep keyboard users in their current submenu until focus moves.
      if (nav.querySelector('.submenu:focus-within')) return;
      if (!panel.hidden) {
        clearTimeout(closeTimer);
        return;
      }
      // A diagonal path into the wide Services panel can cross the Plans label.
      clearTimeout(switchTimer);
      if (nav.querySelector('.disclose[aria-expanded="true"]')) {
        switchTimer = setTimeout(openOnHover, 150);
      } else {
        openOnHover();
      }
    }
    group.querySelector('.nav-link').addEventListener('pointerenter', onHover);
    button.addEventListener('pointerenter', onHover);
    panel.addEventListener('pointerenter', () => clearTimeout(closeTimer));
    group.addEventListener('pointerleave', event => {
      if (!desktop.matches || event.pointerType !== 'mouse') return;
      clearTimeout(switchTimer);
      if (panel.hidden) return;
      // Allow the pointer to cross the gap while the panel slides into place.
      closeTimer = setTimeout(() => {
        if (!panel.contains(document.activeElement)) disclose(button, false);
      }, 200);
    });
    button.addEventListener('click', event => {
      // A mouse click immediately following hover should still open the menu.
      const open = panel.hidden || (event.detail > 0 && hoverOpened === button);
      collapse();
      disclose(button, open);
    });
  });

  document.addEventListener('click', e => {
    if (menu.contains(e.target)) return;
    if (e.target.closest('a') || !nav.contains(e.target)) setMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (!nav.contains(e.target) && !menu.contains(e.target)) setMenu(false);
    groups.forEach(button => {
      if (!button.parentElement.contains(e.target)) disclose(button, false);
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const openGroup = groups.find(button => button.getAttribute('aria-expanded') === 'true');
    if (openGroup) {
      const restoreFocus = openGroup.parentElement.contains(document.activeElement);
      collapse();
      if (restoreFocus) openGroup.focus();
    } else if (nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });

  const goal = document.querySelector('#goal');
  if (goal) {
    const views = document.querySelectorAll('[data-recommendation]');
    function recommend() {
      views.forEach(view => { view.hidden = view.dataset.recommendation !== goal.value; });
    }
    goal.addEventListener('change', recommend);
    window.addEventListener('pageshow', recommend);
    recommend();
  }

  const examples = [...document.querySelectorAll('[data-example]')];
  examples.forEach(button => button.addEventListener('click', () => {
    examples.forEach(item => {
      item.setAttribute('aria-pressed', String(item === button));
      document.getElementById(item.getAttribute('aria-controls')).hidden = item !== button;
    });
  }));

  const modal = document.querySelector('#assessment-dialog');
  const form = document.querySelector('#assessment-form');
  const interest = form.querySelector('#interest');
  const draft = form.querySelector('#draft-link');
  const fallback = form.querySelector('#draft-text');
  const status = form.querySelector('#form-status');
  const recipient = draft.href.split('?')[0];

  let quoting = false;
  const preview = form.querySelector('#preview-request');
  const questionField = form.querySelector('#service-question');
  const heading = document.querySelector('#assessment-title');
  const description = document.querySelector('#assessment-description');
  const standardHeading = heading.innerHTML;
  const standardDescription = description.textContent;
  let suggestedQuestion = '';
  let finderGoal = '';

  function displayMessage(open) {
    fallback.hidden = !open;
    preview.setAttribute('aria-expanded', String(open));
    preview.textContent = open ? 'Hide message' : 'Preview message';
  }
  preview.addEventListener('click', () => {
    displayMessage(fallback.hidden);
    if (!fallback.hidden) fallback.scrollIntoView({block: 'nearest'});
  });
  // Only topic names chosen on this page can accompany a request.
  const topics = [...document.querySelectorAll('.check-item input')];
  const summary = document.querySelector('#review-topics');
  function chosenTopics() {
    return topics.filter(box => box.checked).map(box => box.value);
  }
  function refreshTopics() {
    const chosen = chosenTopics();
    const number = chosen.length;
    const label = number === 1 ? 'topic' : 'topics';
    document.querySelector('#chosen-checks').textContent = number ? number + ' ' + label + ' selected' : 'No topics selected';
    summary.hidden = number === 0;
    summary.querySelector('p').textContent = 'Website review · ' + chosen.join(', ');
    updateDraft();
  }
  if (summary && topics.length) {
    topics.forEach(box => {
      box.hidden = false;
      box.addEventListener('change', refreshTopics);
    });
    document.querySelector('[data-check-guide]').hidden = false;
    document.querySelector('.review-choice').hidden = false;
    summary.querySelector('button').addEventListener('click', () => {
      topics.forEach(box => { box.checked = false; });
      refreshTopics();
      form.querySelector('#business').focus();
    });
    window.addEventListener('pageshow', refreshTopics);
    refreshTopics();
  }

  function updateDraft() {
    const intro = {
      unsure: 'I’d like a free assessment to help me choose a starting point.',
      seo: 'I’d like a free assessment of my local SEO.',
      ads: 'I’d like a free assessment for Google Ads.',
      both: 'I’d like to discuss the six-month SEO and Google Ads plan.'
    };
    const fields = [
      ['business', 'Business or website'],
      ['job', 'Work I want more of'],
      ['area', 'Service area']
    ].map(([id, label]) => {
      const value = form.querySelector('#' + id).value.trim();
      return value ? label + ': ' + value : '';
    }).filter(Boolean);
    const question = questionField.value.trim();
    if (finderGoal && !suggestedQuestion && question !== finderGoal) fields.push('Main concern: ' + finderGoal);
    if (question) fields.push('For our call: ' + question);
    const sector = document.querySelector('[data-sector-name]');
    if (sector) fields.unshift('Industry: ' + sector.dataset.sectorName);
    const selected = chosenTopics();
    if (selected.length) fields.push('Website topics to review: ' + selected.join(', '));
    const request = quoting ? 'I’d like a quote following a free assessment. Please separate management, setup and ad spend.' : (intro[interest.value] || 'I’d like a free assessment to discuss ' + interest.selectedOptions[0].textContent + '.');
    if (quoting) fields.unshift('Interest: ' + interest.selectedOptions[0].textContent);
    const paragraphs = ['Hi Oxecto,', request, fields.join('\n'),
      'Could we arrange a 30-minute call to go through the priorities?'];
    const message = paragraphs.filter(Boolean).join('\n\n');
    const subject = (quoting ? 'Quote request · ' : 'Free assessment · ') + interest.selectedOptions[0].textContent;
    draft.href = recipient + '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(message.replaceAll('\n', '\r\n'));
    fallback.value = message;
    status.textContent = '';

  }

  form.addEventListener('submit', event => event.preventDefault());
  questionField.addEventListener('input', () => { finderGoal = ''; suggestedQuestion = ''; });
  form.addEventListener('input', updateDraft);
  form.addEventListener('change', updateDraft);
  updateDraft();
  form.querySelector('#copy-request').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(fallback.value);
      status.textContent = 'Copied. Paste into your email app and send to ' + recipient.slice(7) + '.';
    } catch {
      displayMessage(true);
      fallback.focus();
      fallback.select();
      status.textContent = 'Select and copy the request above, then paste it into your email app.';
    }
  });
  draft.addEventListener('click', () => {
    status.textContent = 'Send the draft in your email app. If it didn’t open, choose Copy request.';
  });

  let opener;
  document.querySelectorAll('[data-assessment]').forEach(trigger => {
    trigger.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = trigger;
      quoting = trigger.hasAttribute('data-quote');
      if (modal) {
        const chosen = trigger.dataset.assessment;
        const label = [...interest.options].find(item => item.value === chosen)?.textContent;
        modal.querySelector('.kicker').textContent = quoting ? 'Pricing' :
          (chosen && chosen !== 'unsure' && label ? label : 'Free assessment');
        heading.innerHTML = quoting ? 'Request a <em>quote</em>' : standardHeading;
        description.textContent = quoting ?
          'Tell us what you need. Send the draft to arrange a free call and a quote with costs listed separately.' : standardDescription;
        displayMessage(false);
      }
      finderGoal = trigger.closest('.recommend') ? goal.selectedOptions[0].textContent : '';
      if (!questionField.value || questionField.value === suggestedQuestion) {
        suggestedQuestion = finderGoal;
        questionField.value = finderGoal;
      } else {
        suggestedQuestion = '';
      }
      if (trigger.dataset.brief) form.querySelector('#job').value = trigger.dataset.brief;
      if (trigger.dataset.assessment !== 'unsure' || trigger.closest('.recommend')) {
        interest.value = trigger.dataset.assessment;
      }
      updateDraft();
      if (modal) {
        modal.showModal();
        modal.scrollTop = 0;
      } else {
        document.querySelector('#request').scrollIntoView({ block: 'center' });
        form.querySelector('input').focus({ preventScroll: true });
      }
    });
  });
  if (modal) {
    modal.querySelector('.dialog-close').addEventListener('click', () => modal.close());
    // The native dialog restores focus before dispatching close. Preserve any
    // newer keyboard focus, including when someone has already moved on.
    modal.addEventListener('close', () => {
      if (!modal.open && document.activeElement === document.body) {
        opener?.focus({ preventScroll: true });
      }
    });
    modal.addEventListener('click', event => {
      if (event.target !== modal) return;
      const {left, right, top, bottom} = modal.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right ||
          event.clientY < top || event.clientY > bottom) modal.close();
    });
  }
  document.documentElement.classList.add('enhanced');
})();

// Every industry link and search example is available without JavaScript.
(() => {
  'use strict';
  const search = document.querySelector('#industry-search');
  if (search) {
    const cards = [...document.querySelectorAll('a[data-industry]')];
    const groups = document.querySelectorAll('.industry-group');
    const clear = document.querySelector('#industry-clear');
    const normalise = s => s.toLowerCase().replace(/[-&]/g, ' ').trim();
    function filterIndustries() {
      const words = normalise(search.value).split(/\s+/);
      let count = 0;
      for (const card of cards) {
        const name = normalise(card.dataset.industry);
        card.hidden = !words.every(word => name.includes(word));
        if (!card.hidden) count++;
      }
      for (const group of groups) group.hidden = !group.querySelector('[data-industry]:not([hidden])');
      clear.hidden = !search.value;
      document.querySelector('#industry-empty').hidden = count !== 0;
      document.querySelector('#industry-count').textContent = count === 1 ? '1 industry' : count + ' industries';
    }
    search.addEventListener('input', filterIndustries);
    clear.addEventListener('click', () => {
      search.value = '';
      filterIndustries();
      search.focus();
    });
    filterIndustries();
    document.querySelector('.directory-tools').hidden = false;
  }

  const options = [...document.querySelectorAll('button[data-route]')];
  if (!options.length) return;
  function selectPath(selected) {
    for (const opt of options) {
      opt.setAttribute('aria-pressed', String(opt === selected));
      const panel = document.getElementById(opt.getAttribute('aria-controls'));
      panel.hidden = opt !== selected;
      panel.querySelector('[data-brief]').hidden = false;
    }
  }
  options.forEach(option => option.addEventListener('click', () => selectPath(option)));
  selectPath(options[0]);
  document.querySelector('.path-picker').hidden = false;

  const cost = document.querySelector('#cost-input');
  const count = document.querySelector('#count-input');
  const result = document.querySelector('#unit-result');
  const help = document.querySelector('#cost-help');
  const note = help.textContent;
  const dollars = new Intl.NumberFormat('en-AU', {style: 'currency', currency: 'AUD'});
  function calculateUnitCost() {
    let error = '';
    if (!cost.validity.valid) error = 'Enter a non-negative spend in dollars and cents.';
    else if (!count.validity.valid) error = 'Enter a whole number of results above zero.';
    const amount = cost.valueAsNumber / count.valueAsNumber;
    result.value = !error && Number.isFinite(amount) ? dollars.format(amount) : '—';
    help.textContent = error || note;
  }
  cost.addEventListener('input', calculateUnitCost);
  count.addEventListener('input', calculateUnitCost);
  calculateUnitCost();
  document.querySelector('.unit-fields').hidden = false;
})();

// Keep the calculation local. The worked example remains legible without JS.
(() => {
  const card = document.querySelector('.maths');
  if (!card) return;
  const inputs = [...card.querySelectorAll('input')];
  const reset = card.querySelector('#reset-maths');
  const result = card.querySelector('#estimate');
  const note = card.querySelector('#estimate-note');
  const original = note.textContent;
  const money = new Intl.NumberFormat('en-AU', {style:'currency',currency:'AUD', minimumFractionDigits:0,maximumFractionDigits:2});
  function calculate() {
    let message = '';
    for (const input of inputs) {
      const invalid = !input.value || !input.validity.valid;
      input.setAttribute('aria-invalid', String(invalid));
      if (invalid && !message) message = input === inputs[0]
        ? 'Enter a sale between $0 and $999,999,999, in dollars and cents.'
        : 'Enter a margin and win rate between 0 and 100, with up to two decimal places.';
    }
    const [sale, margin, rate] = inputs.map(el => el.valueAsNumber);
    const value = message ? '—' : money.format(sale * margin * rate / 10000);
    if (result.value !== value) result.value = value;
    note.textContent = message || original;
  }
  for (const input of inputs) {
    input.disabled = false;
    input.setAttribute('aria-describedby', 'estimate-note');
    input.addEventListener('input', calculate);
  }
  reset.hidden = false;
  reset.addEventListener('click', () => {
    inputs.forEach(input => input.value = input.defaultValue);
    calculate();
  });
  calculate();
})();

// Each group enters only once. Content starts visible and stays so on old
// browsers, on direct fragment visits and when motion is turned off.
(() => {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting, boundingClientRect} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (boundingClientRect.top < 0 || target.matches(':focus-within, :target, :target *')) continue;
      target.classList.add('arrive');
      // Release the animation class, so focus cannot replay an entrance.
      setTimeout(() => target.classList.remove('arrive'), 1100);
    }
  },{rootMargin:'0px 0px -3% 0px'});
  const targets = [
    '.section:not(.tier-hero,.start-here) .section-head.centre',
    '.cards > article', '.section:not(.start-here) .pair > div',
    '.editorial-section .section-intro', '.industry-group h2',
    '.industry-grid > a', '.industry-list > a', '.steps article', '.closing > .container',
    '.work-inclusions article', '.work-line li', '.work-table', '.offer-next', '.offer-cards', '.sector-plan', '.roadmap li', '.examples [aria-live]', '.faq-list details', '.path-picker'
  ];
  for (const element of document.querySelectorAll(targets.join(','))) {
    if (element.matches('.pair > div') && element.querySelector('.maths, .roadmap, .faq-list')) {
      if (element.querySelector('.maths')) observer.observe(element.querySelector('.maths'));
      continue;
    }
    const siblings = element.parentElement;
    if (siblings.matches('.steps,.cards,.industry-grid,.industry-list,.pair,.faq-list,.roadmap,.work-inclusions,.work-line')) {
      const i = Array.prototype.indexOf.call(siblings.children, element);
      element.style.setProperty('--lag', Math.min(i, 3) * (siblings.matches('.steps') ? 130 : 58) + 'ms');
    }
    observer.observe(element);
  }
  preference.addEventListener('change', () => observer.disconnect(), {once:true});
})();

// The cover and play button are local. YouTube starts only after activation.
(() => {
  const film = document.querySelector('.intro-film');
  if (!film) return;
  const play = film.querySelector('[data-video-play]');
  const end = film.querySelector('.film-end');
  const error = film.querySelector('.film-error');
  const host = 'https://www.youtube-nocookie.com';
  let player;
  let activeFrame;

  function start() {
    if (activeFrame) return;
    play.hidden = true;
    end.hidden = true;
    film.setAttribute('aria-busy', 'true');

    const frame = document.createElement('iframe');
    activeFrame = frame;
    frame.id = 'oxecto-player';
    frame.title = 'Introduction to Oxecto';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    const url = new URL('/embed/' + film.dataset.youtubeId, host);
    url.search = new URLSearchParams({
      rel: '0', playsinline: '1', enablejsapi: '1', autoplay: '1', origin: location.origin
    });
    frame.src = url.href;
    film.append(frame);
    frame.focus({preventScroll: true});

    // rel=0 still allows same-channel suggestions. Remove the actual iframe
    // and leave the assessment and replay controls in the same 16:9 space.
    function finish(panel) {
      if (frame !== activeFrame) return;
      const hasFocus = document.activeElement === frame;
      activeFrame = null;
      clearTimeout(timeout);
      film.removeAttribute('aria-busy');
      panel.hidden = false;
      frame.hidden = true;
      player?.destroy?.();
      frame.remove();
      player = null;
      if (hasFocus) panel.querySelector('a').focus({preventScroll: true});
    }
    const timeout = setTimeout(() => finish(error), 20000);
    function connect() {
      if (frame !== activeFrame) return;
      try {
        player = new YT.Player(frame, {
          host,
          events: {
            onReady(event) {
              if (frame !== activeFrame) return;
              clearTimeout(timeout);
              film.removeAttribute('aria-busy');
              if (document.querySelector('#assessment-dialog[open]')) event.target.pauseVideo();
            },
            onStateChange(event) {
              if (event.data === YT.PlayerState.ENDED) finish(end);
            },
            onError() { finish(error); }
          }
        });
      } catch {
        finish(error);
      }
    }
    if (window.YT?.Player) {
      connect();
    } else {
      window.onYouTubeIframeAPIReady = connect;
      const api = document.createElement('script');
      api.src = 'https://www.youtube.com/iframe_api';
      api.onerror = () => finish(error);
      document.head.append(api);
    }
  }

  play.hidden = false;
  play.addEventListener('click', start);
  end.querySelector('[data-video-replay]').addEventListener('click', start);
  const assessment = document.querySelector('#assessment-dialog');
  new MutationObserver(() => {
    if (assessment.open) player?.pauseVideo?.();
  }).observe(assessment, {attributes: true, attributeFilter: ['open']});
})();

// A finite tour. A single CSS progress line times the photo and link, so
// pausing or scrolling away never skips to another example in the background.
(() => {
  const story = document.querySelector('.story');
  if (!story) return;
  const controls = story.querySelector('.story-controls');
  const toggle = story.querySelector('.story-toggle');
  const scenes = [...story.querySelectorAll('[data-scene]')];
  const images = [...story.querySelectorAll('.story-frame img')];
  const links = [...story.querySelectorAll('.sample-query')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let remaining = scenes.length;
  let visible = true;
  let overLink = false;
  let paused = reduced.matches;

  function setPaused(value) {
    paused = value;
    story.classList.toggle('stopped', value);
    toggle.setAttribute('aria-label', value ? 'Play examples' : 'Pause examples');
  }
  function show(next) {
    current = next;
    scenes.forEach((button, i) => {
      const inactive = i !== next;
      button.setAttribute('aria-pressed', String(!inactive));
      images[i].setAttribute('aria-hidden', String(inactive));
      links[i].hidden = inactive;
    });
  }
  function suspend() {
    story.classList.toggle('sleeping', !visible || document.hidden ||
      Boolean(document.querySelector('dialog[open]')) || overLink);
  }
  function respectPreference() {
    toggle.hidden = reduced.matches;
    setPaused(reduced.matches);
  }
  respectPreference();
  controls.hidden = false;
  reduced.addEventListener('change', respectPreference);
  toggle.addEventListener('click', () => {
    if (paused) remaining = scenes.length;
    setPaused(!paused);
  });
  scenes.forEach((button, i) => button.addEventListener('click', () => {
    setPaused(true);
    show(i);
  }));
  story.addEventListener('focusin', event => {
    if (event.target !== toggle || event.target.matches(':focus-visible')) setPaused(true);
  });
  story.addEventListener('animationend', event => {
    if (event.animationName !== 'line-in' || !scenes[current].contains(event.target) || paused) return;
    show((current + 1) % scenes.length);
    if (--remaining === 0) setPaused(true);
  });
  const caption = story.querySelector('.story-links');
  caption.addEventListener('pointerenter', event => {
    overLink = event.pointerType === 'mouse';
    suspend();
  });
  caption.addEventListener('pointerleave', () => {
    overLink = false;
    suspend();
  });
  document.addEventListener('visibilitychange', suspend);
  const dialog = document.querySelector('#assessment-dialog');
  if (dialog) new MutationObserver(suspend).observe(dialog, {attributes:true, attributeFilter:['open']});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .35;
      suspend();
    },{threshold:.35}).observe(story);
  }
  suspend();
})();

// All service links stay available when scripts are disabled.
(() => {
  const cards = [...document.querySelectorAll('.offer-cards .service-card')];
  const filters = [...document.querySelectorAll('[data-group-filter]')];
  if (cards.length && filters.length) {
    const counter = document.querySelector('#offer-count');
    filters.forEach(button => button.addEventListener('click', () => {
      const group = button.dataset.groupFilter;
      filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      cards.forEach(card => card.hidden = group !== 'all' && card.dataset.group !== group);
      counter.textContent = cards.filter(card => !card.hidden).length + ' services shown';
    }));
    filters[0].parentElement.hidden = false;
  }
})();
