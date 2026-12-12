// Shared navigation, examples and email requests. All choices stay on this page.
(() => {
  'use strict';

  const nav = document.querySelector('#main-nav');
  const menu = document.querySelector('#menu-toggle');
  const groups = [...nav.querySelectorAll('.disclose')];
  const desktop = window.matchMedia('(min-width: 1000px)');

  function disclose(button, open) {
    button.setAttribute('aria-expanded', String(open));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
  }

  function collapse() {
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
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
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
      collapse();
      openGroup.focus();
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
    const sector = document.querySelector('[data-sector-name]');
    if (sector) fields.unshift('Industry: ' + sector.dataset.sectorName);
    const paragraphs = ['Hi Oxecto,', intro[interest.value], fields.join('\n'),
      'Could we arrange a 30-minute call to go through the priorities?'];
    const message = paragraphs.filter(Boolean).join('\n\n');
    const subject = 'Free assessment · ' + interest.selectedOptions[0].textContent;
    draft.href = recipient + '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(message.replaceAll('\n', '\r\n'));
    fallback.value = message;
    status.textContent = '';
    fallback.hidden = true;
  }

  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', updateDraft);
  form.addEventListener('change', updateDraft);
  updateDraft();
  form.querySelector('#copy-request').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(fallback.value);
      status.textContent = 'Copied. Paste into your email app and send to ' + recipient.slice(7) + '.';
    } catch {
      fallback.hidden = false;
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
      if (trigger.dataset.brief) form.querySelector('#job').value = trigger.dataset.brief;
      if (trigger.dataset.assessment !== 'unsure') interest.value = trigger.dataset.assessment;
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
    modal.addEventListener('close', () => opener?.focus({ preventScroll: true }));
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
