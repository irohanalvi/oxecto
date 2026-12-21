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
  const draft = form.querySelector('#draft-link');
  const fallback = form.querySelector('#draft-text');
  const help = form.querySelector('#email-help');
  const status = form.querySelector('#form-status');
  const recipient = draft.href;
  const question = form.querySelector('#service-question');
  const heading = document.querySelector('#assessment-title');
  const description = document.querySelector('#assessment-description');
  const standardHeading = heading.textContent;
  const directEmail = form.querySelector('.direct-email');
  const standardHint = question.placeholder;
  const standardDescription = description.textContent;
  const sector = document.querySelector('[data-sector-name]');
  const topics = [...document.querySelectorAll('.check-item input')];
  const summary = document.querySelector('#review-topics');
  let quoting = false;
  let suggestion = '';
  let extraContext = '';

  function chosenTopics() {
    return topics.filter(box => box.checked).map(box => box.value);
  }

  function refreshTopics() {
    const selected = chosenTopics();
    const count = selected.length;
    document.querySelector('#chosen-checks').textContent = count ?
      count + (count === 1 ? ' topic' : ' topics') + ' selected' : 'No topics selected';
    summary.hidden = !count;
    summary.querySelector('p').textContent = 'Website review · ' + selected.join(', ');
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
    const { interest, topic } = form.dataset;
    const title = quoting ? 'Quote request' : 'Free assessment';
    const subject = interest === 'unsure' ? title : title + ' · ' + topic;
    const fields = [];
    for (const [id, label] of [['business', 'Business'], ['name', 'Name'], ['email', 'Email'], ['phone', 'Phone']]) {
      const value = form.querySelector('#' + id).value.trim();
      if (value) fields.push(label + ': ' + value);
    }
    if (interest !== 'unsure') fields.push('Interest: ' + topic);
    if (sector) fields.push('Industry: ' + sector.dataset.sectorName);
    if (extraContext) fields.push('Priority: ' + extraContext);
    const selected = chosenTopics();
    if (selected.length) fields.push('Website topics to review: ' + selected.join(', '));
    const request = quoting ? 'Please send me a quote for the work below.' :
      'I’d like to arrange a free 30-minute assessment.';
    const message = ['Hi Oxecto,', request, fields.join('\n'), question.value.trim()]
      .filter(Boolean).join('\n\n');

    // Only the fixed recipient and page-defined subject can be mail headers.
    draft.href = recipient + '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(message.replaceAll('\n', '\r\n'));
    fallback.value = message;
    fallback.hidden = help.hidden = true;
    status.textContent = '';
  }

  const fields = form.querySelectorAll('.request-fields input, .request-fields textarea');
  function validate(field) {
    const value = field.value;
    let error = '';
    if (value && !value.trim()) error = 'Please enter a value.';
    else if (field.type === 'tel' && value && value.replace(/\D/g, '').length < 6) {
      error = 'Enter a phone number including the area code if needed.';
    }
    field.setCustomValidity(error);
  }
  fields.forEach(field => field.addEventListener('input', () => validate(field)));
  question.addEventListener('input', () => { suggestion = extraContext = ''; });
  form.addEventListener('input', updateDraft);
  form.addEventListener('change', updateDraft);
  form.addEventListener('submit', event => {
    event.preventDefault();
    fields.forEach(validate);
    if (!form.reportValidity()) return;
    updateDraft();
    help.hidden = false;
    status.textContent = 'Select Send in your email app. If it didn’t open, choose Copy request for webmail.';
    draft.click();
    status.scrollIntoView({ block: 'nearest' });
  });

  form.querySelector('#copy-request').addEventListener('click', async () => {
    fields.forEach(validate);
    if (!form.reportValidity()) return;
    updateDraft();
    help.hidden = false;
    const message = fallback.value;
    try {
      await navigator.clipboard.writeText(message);
      if (message !== fallback.value) return;
      status.textContent = 'Copied. Paste into a new email to ' + recipient.slice(7) + '.';
    } catch {
      if (message !== fallback.value) return;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      status.textContent = 'Copy the selected text into a new email to ' + recipient.slice(7) + '.';
    }
    (fallback.hidden ? status : fallback).scrollIntoView({ block: 'nearest' });
  });

  const defaultTopic = form.dataset.topic;
  const defaultInterest = form.dataset.interest;
  let opener;
  document.querySelectorAll('[data-assessment]').forEach(trigger => {
    trigger.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = trigger;
      quoting = trigger.hasAttribute('data-quote');
      heading.textContent = quoting ? 'Request a quote' : standardHeading;
      description.textContent = quoting ?
        'Send your draft from your email app or copy it into webmail. We’ll reply about your quote.' : standardDescription;

      const chosen = trigger.dataset.assessment;
      form.dataset.interest = chosen === 'unsure' ? defaultInterest : chosen;
      form.dataset.topic = chosen === 'unsure' ? defaultTopic : trigger.dataset.topic;
      directEmail.href = quoting ? trigger.href : recipient + '?subject=' +
        encodeURIComponent('Free assessment' + (form.dataset.interest === 'unsure' ? '' : ' · ' + form.dataset.topic));
      const alternate = { seo: 'Which service and suburb should customers find on Google?',
        ads: 'Which jobs would you advertise first, and where?',
        both: 'Which service would you like to promote over six months?',
        'website-development': 'What should be easier to do on your website?',
        'multi-location-seo': 'Which branch needs more bookings, and for which service?',
        'conversion-tracking': 'Which enquiries are missing from your records?' };
      const hint = chosen !== 'unsure' && chosen !== defaultInterest ? alternate[chosen] : '';
      question.placeholder = quoting ? 'Which services and locations should we include in your quote?' : hint || standardHint;
      const goalText = trigger.closest('.recommend') ? goal.selectedOptions[0].textContent : '';
      const context = trigger.dataset.brief || goalText;
      // Replace only a previous suggestion. Keep a visitor’s own words on reopen.
      if (!question.value || question.value === suggestion) {
        suggestion = trigger.dataset.brief ? 'I’d like help with ' + context + '.' : context;
        question.value = suggestion;
        validate(question);
        extraContext = '';
      } else {
        extraContext = context && !question.value.includes(context) ? context : '';
      }
      updateDraft();
      if (modal) {
        modal.showModal();
        modal.scrollTop = 0;
      } else {
        form.querySelector('#business').focus({ preventScroll: true });
        document.querySelector('#request').scrollIntoView({block: 'start'});
      }
    });
  });
  updateDraft();
  form.hidden = false;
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
  const fee = document.querySelector('#other-cost');
  const combined = document.querySelector('#combined-cost');
  const calculation = document.querySelector('#combined-maths');
  const row = document.querySelector('#combined-row');
  const dollars = new Intl.NumberFormat('en-AU', {style: 'currency', currency: 'AUD'});
  function calculateUnitCost() {
    const spent = cost.valueAsNumber;
    const outcomes = count.valueAsNumber;
    const fees = fee.valueAsNumber;
    const currencyOK = input => input.validity.valid &&
      (!input.value || Number.isSafeInteger(Math.round(input.valueAsNumber * 100)));
    const spendOK = currencyOK(cost);
    const countOK = count.validity.valid && (!count.value || Number.isSafeInteger(outcomes));
    const feeOK = currencyOK(fee);
    for (const [field,valid] of [[cost,spendOK],[count,countOK],[fee,feeOK]]) {
      field.setAttribute('aria-invalid',String(!valid));
    }
    let error = '';
    if (!spendOK) error = 'Check the ad spend. Use a non-negative amount in dollars and cents.';
    else if (outcomes === 0) error = 'With zero results there’s no cost per result yet. Record the spend and check which enquiries are still open.';
    else if (!countOK) error = 'Enter a positive whole number of results.';
    const ready = !error && Number.isFinite(spent) && Number.isFinite(outcomes);
    result.value = ready ? dollars.format(spent / outcomes) : '—';
    help.textContent = error || note;
    row.hidden = !fee.value && feeOK;
    const showTotal = ready && feeOK && !!fee.value;
    combined.value = showTotal ? dollars.format((spent + fees) / outcomes) : '—';
    calculation.textContent = !feeOK ? 'Check the fees. Use a non-negative amount in dollars and cents.'
      : showTotal ? '(' + dollars.format(spent) + ' + ' + dollars.format(fees) + ') ÷ ' + outcomes.toLocaleString('en-AU')
      : 'Enter the spend and result count above.';
  }
  for (const control of [cost,count,fee]) control.addEventListener('input', calculateUnitCost);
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
  const whole = new Intl.NumberFormat('en-AU', {style:'currency',currency:'AUD',maximumFractionDigits:0});
  const decimals = new Intl.NumberFormat('en-AU', {style:'currency',currency:'AUD'});
  const money = {format:amount => Number.isInteger(amount) ? whole.format(amount) : decimals.format(amount)};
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
    const equation = card.querySelector('#estimate-equation');
    const sample = inputs.every(el => el.value === el.defaultValue);
    card.querySelector('.maths-top .kicker').textContent = sample ? 'Example · AUD' : 'Your figures · AUD';
    equation.textContent = message ? '' : money.format(sale) + ' × ' + margin + '% × ' + rate + '% = ' + value;
    note.textContent = message || (rate === 0 || margin === 0 || sale === 0
      ? 'At these figures the work leaves nothing to cover advertising. Check each input before setting a budget.'
      : original);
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
    '.work-inclusions article', '.work-line li', '.work-table', '.offer-next', '.offer-cards', '.sector-plan', '.roadmap li', '.examples [aria-live]', '.faq-list details', '.path-picker', '.client-card', '.client-cover', '.client-trail li', '.ox-project', '.ox-studio', '.ox-reading', '.ox-chart'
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

// Anonymous planning tools. None of these inputs are part of an enquiry.
(() => {
  const print = document.querySelector('[data-print-plan]');
  if (print) {
    print.hidden = false;
    print.addEventListener('click', () => window.print());
  }

  const format = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' });
  const money = cents => format.format(cents / 100).replace(/\.00$/, '');
  const stageNames = ['Outside your scope', 'Suitable but no offer', 'Offered but unbooked'];
  const checks = [
    'Separate jobs outside your area from jobs you declined because the diary was full. Those call for different changes to your ads.',
    'Check when you first replied. Did the customer reach a person who could offer a time or arrange a quote?',
    'Read the offer on a phone. Could the customer see the full cost, an available date and how to accept? Ask which detail held them back.'
  ];
  function showStages([total, suitable, offered, won], show) {
    if (suitable > total || offered > suitable || won > offered) {
      show('Check the order', 'Each count must be equal to or smaller than the one above it. Use the same group at every step.');
      return;
    }
    if (!total) {
      show('No enquiries to compare', 'Check the phone and form routes, then try a longer period with at least one genuine enquiry.');
      return;
    }
    const drops = [total - suitable, suitable - offered, offered - won];
    const max = Math.max(...drops);
    const focus = drops.map((n, i) => n === max ? i : -1).filter(i => i >= 0);
    const rate = (100 * won / total).toLocaleString('en-AU', {maximumFractionDigits: 1});
    show(won + ' of ' + total + ' booked (' + rate + '%)',
      drops.map((n, i) => stageNames[i] + ' · ' + n).join('\n'),
      ...(!max ? ['Every enquiry in this group booked. Check the cost and the work you have room for before increasing spend.'] :
        [focus.length === 1 ? 'Largest drop · ' + stageNames[focus[0]].toLowerCase() : 'Several stages have the same largest drop.',
         ...focus.map(i => checks[i]), 'These counts show where to look. Some declined jobs may have been the right ones to turn down.']));
  }

  function showQuotes([months, ...values], show) {
    const cents = values.map(n => Math.round(n * 100));
    function sum(offset) {
      const [setup, service, software, ads] = cents.slice(offset, offset + 4);
      const fees = setup + months * (service + software);
      return {fees, media: months * ads, total: fees + months * ads};
    }
    const a = sum(0), b = sum(4);
    const diff = a.total - b.total;
    const term = months + (months === 1 ? ' month' : ' months');
    function line(label, costs) {
      return 'Quote ' + label + ' · ' + money(costs.total) + '\n' +
        money(costs.fees) + ' for setup, management and tools + ' + money(costs.media) + ' for ads';
    }
    show(diff === 0 ? 'Same total over ' + term :
      'Quote ' + (diff > 0 ? 'A' : 'B') + ' costs ' + money(Math.abs(diff)) + ' more over ' + term,
      line('A', a), line('B', b),
      a.media === b.media ? 'The ad budgets match. Compare the work included in each fee.' :
        'The ad budgets differ by ' + money(Math.abs(a.media - b.media)) + '. Check what each budget is expected to cover.');
  }

  for (const panel of document.querySelectorAll('[data-tool]')) {
    const inputs = Array.from(panel.querySelectorAll('input'));
    const output = panel.querySelector('[data-findings]');
    const prompt = output.textContent;
    function show(...lines) {
      output.replaceChildren(...lines.map((line, i) => {
        const el = document.createElement(i ? 'p' : 'strong');
        el.textContent = line;
        return el;
      }));
    }
    function update() {
      const bad = inputs.find(input => !input.validity.valid && !input.validity.valueMissing);
      if (bad) {
        const label = bad.closest('label').querySelector('span').textContent;
        show('Check ' + label.toLowerCase(), bad.name === 'months' ? 'Use 1 to 120 whole months.' :
          panel.dataset.tool === 'quotes' ? 'Enter an amount from $0 to $10,000,000 with up to two decimal places.' :
          'Use a whole number from 0 to 1,000,000.');
      } else if (inputs.some(input => !input.validity.valid)) {
        output.textContent = prompt;
      } else {
        const calculate = panel.dataset.tool === 'quotes' ? showQuotes : showStages;
        calculate(inputs.map(input => input.valueAsNumber), show);
      }
    }
    panel.hidden = false;
    panel.addEventListener('input', update);
    update();
  }
})();

// A static document shows both concepts and every metric without JavaScript.
(() => {
  for (const group of document.querySelectorAll('[data-switch]')) {
    const controls = group.querySelector('.ox-toggle');
    const choices = [...controls.querySelectorAll('button')];
    function select(active) {
      for (const choice of choices) {
        const selected = choice === active;
        choice.setAttribute('aria-pressed', String(selected));
        document.getElementById(choice.getAttribute('aria-controls')).hidden = !selected;
      }
    }
    for (const choice of choices) choice.addEventListener('click', () => select(choice));
    select(choices.find(button => button.getAttribute('aria-pressed') === 'true'));
    controls.hidden = false;
    group.classList.add('ox-ready');
  }
  const download = document.querySelector('[data-save-report]');
  if (download) {
    download.hidden = false;
    download.addEventListener('click', () => {
      const rows = [['FICTIONAL SAMPLE ONLY - Vellin Electrical', '1-28 Apr 2026', '29 Apr-26 May 2026'],
        ['Days to count a booking from initial enquiry', '45', '45'], ['Currency', 'AUD', 'AUD']];
      for (const row of document.querySelectorAll('.ox-ledger tbody tr')) {
        rows.push(Array.from(row.cells, c => c.textContent.trim().replace(/[$,]/g, '')));
      }
      const csv = rows.map(row => row.join(',')).join('\r\n') + '\r\n';
      const file = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
      const a = document.createElement('a');
      a.href = file;
      a.download = 'oxecto-fictional-bookings-report.csv';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(file), 30000);
    });
  }
  const gallery = document.querySelector('.client-concepts');
  if (gallery) {
    const showGallery = () => {
      if (location.hash === '#portfolio') gallery.open = true;
    };
    showGallery();
    window.addEventListener('hashchange', showGallery);
  }
  const sample = document.querySelector('details.ox-sector');
  if (sample) {
    function openSample() {
      if (location.hash === '#sample') sample.open = true;
    }
    openSample();
    window.addEventListener('hashchange', openSample);
  }
})();

;
;(() => {
  const archive = document.querySelector('.client-archive');
  const controls = archive?.querySelector('[data-case-controls]');
  if (controls) {
    const cards = [...archive.querySelectorAll('[data-case-goal]')];
    const options = controls.querySelectorAll('[data-case-choice]');
    const count = controls.querySelector('[data-case-count]');
    const select = choice => {
      let total = 0;
      for (const card of cards) {
        card.hidden = choice !== 'all' && card.dataset.caseGoal !== choice;
        if (!card.hidden) total++;
      }
      options.forEach(option => option.setAttribute('aria-pressed', String(option.dataset.caseChoice === choice)));
      count.textContent = 'Showing ' + total + ' of ' + cards.length + ' client briefs';
    };
    options.forEach(option => option.addEventListener('click', () => select(option.dataset.caseChoice)));
    select('all');
    controls.hidden = false;
  }

  const calculator = document.querySelector('[data-case-maths]');
  if (!calculator) return;
  const start = calculator.querySelector('#case-start');
  const end = calculator.querySelector('#case-end');
  const output = calculator.querySelector('output');
  const initial = output.textContent;
  const rate = new Intl.NumberFormat('en-AU', { style: 'percent', maximumFractionDigits: 1 });
  function calculate() {
    const a = start.valueAsNumber;
    const b = end.valueAsNumber;
    if (!start.validity.valid || !end.validity.valid) {
      output.textContent = 'Use whole numbers up to 10,000,000. The first total must be at least one.';
    } else if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) {
      output.textContent = initial;
    } else if (b > a) {
      output.textContent = 'Check your totals. The second number cannot exceed the first.';
    } else {
      const sample = start.value === start.dataset.sample && end.value === end.dataset.sample;
      output.textContent = (sample ? 'Sample B · ' : '') + b + ' of ' + a + ' = ' + rate.format(b / a);
    }
  }
  calculator.addEventListener('input', calculate);
  calculator.querySelector('[data-case-load]').addEventListener('click', () => {
    start.value = start.dataset.sample;
    end.value = end.dataset.sample;
    calculate();
  });
  calculator.querySelector('[data-case-clear]').addEventListener('click', () => {
    start.value = end.value = '';
    calculate();
    start.focus();
  });
  calculator.hidden = false;
})();

;
// Every comparison remains readable if the script cannot run.
;(() => {
  const report = document.getElementById('campaign-report');
  if (!report) return;
  const controls = report.querySelector('.cr-switch');
  const options = [...controls.querySelectorAll('[data-cost-basis]')];
  const show = button => {
    for (const option of options) {
      const active = option === button;
      option.setAttribute('aria-pressed', String(active));
      document.getElementById(option.getAttribute('aria-controls')).hidden = !active;
    }
  };
  for (const option of options) option.addEventListener('click', () => show(option));
  show(options[0]);
  controls.hidden = false;
})();

;
(() => {
  const guide = document.querySelector('.ox-joint');
  if (!guide) return;
  const choices = guide.querySelectorAll('[data-joint-select]');
  const panels = guide.querySelectorAll('[data-joint-panel]');
  function showTeam(key) {
    choices.forEach(choice => choice.setAttribute('aria-pressed', String(choice.dataset.jointSelect === key)));
    panels.forEach(panel => { panel.hidden = panel.dataset.jointPanel !== key; });
  }
  choices.forEach(choice => choice.addEventListener('click', () => showTeam(choice.dataset.jointSelect)));
  const linkedPanel = Array.from(panels).find(panel => '#' + panel.id === location.hash);
  showTeam(linkedPanel ? linkedPanel.dataset.jointPanel : choices[0].dataset.jointSelect);
  guide.querySelector('.joint-picker').hidden = false;

  guide.querySelectorAll('[data-joint-save]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      const brief = button.closest('.joint-note').querySelector('.joint-letter').innerText;
      const template = brief + '\n\nPage address\n\nApproved by\n\nReply by\n';
      const file = new Blob([template], {type: 'text/plain;charset=utf-8'});
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = 'oxecto-' + button.dataset.jointSave + '-brief.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    });
  });
})();

;
// Keep this checklist local. It never becomes part of the assessment email.
(() => {
  const list = document.querySelector('#quote-checks');
  if (!list) return;
  const groups = [...list.querySelectorAll('details')];
  const boxes = [...list.querySelectorAll('input[type="checkbox"]')];
  const output = list.querySelector('[data-qc-tally]');
  const print = list.querySelector('[data-qc-print]');
  function update() {
    output.textContent = boxes.filter(box => box.checked).length + ' / ' + boxes.length + ' confirmed';
  }
  list.addEventListener('change', update);
  window.addEventListener('pageshow', update);
  update();
  print.hidden = false;
  print.addEventListener('click', () => {
    const opened = groups.filter(group => !group.open);
    document.body.classList.add('print-quote');
    for (const group of opened) group.open = true;
    window.addEventListener('afterprint', () => {
      document.body.classList.remove('print-quote');
      for (const group of opened) group.open = false;
    }, { once: true });
    window.print();
  });
})();

document.querySelectorAll('[data-fee-demo]').forEach(demo => {
  const panels = demo.querySelectorAll('[data-fee-frame]');
  const next = demo.querySelector('button');
  const labels = ['Show months 1–3 →', 'Show month 4 →', 'Restart example ↺'];
  let index = 0;
  next.addEventListener('click', () => {
    index = (index + 1) % panels.length;
    panels.forEach((panel, i) => { panel.hidden = i !== index; });
    next.textContent = labels[index];
  });
  demo.hidden = false;
});

;
// Expand supporting material for a bookmarked section or its older anchor.
(() => {
  const folds = [...document.querySelectorAll('details.reading-choice')];
  if (!folds.length) return;
  function showTarget(hash) {
    const target = document.getElementById(hash.slice(1));
    const fold = target?.closest('details.reading-choice');
    if (fold && !fold.open) fold.open = true;
  }
  showTarget(location.hash);
  window.addEventListener('hashchange', () => showTarget(location.hash));
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', () => showTarget(a.hash));
  });
  let printOpened = [];
  window.addEventListener('beforeprint', () => {
    printOpened = folds.filter(fold => !fold.open);
    printOpened.forEach(fold => { fold.open = true; });
  });
  window.addEventListener('afterprint', () => printOpened.forEach(fold => { fold.open = false; }));
})();
