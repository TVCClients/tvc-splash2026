// Link-based navigation and email requests work without this enhancement.
(() => {
  const menu = document.querySelector('.tvc-head details');
  const toggle = menu.querySelector('summary');
  document.addEventListener('click', event => {
    if (event.target.closest('a') || !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (menu.open && event.key === 'Escape') {
      menu.open = false;
      toggle.focus();
    }
  });

  // Hooks are deliberately limited to the public page, topic and action.
  // Free text stays out of measurement events.
  function measure(action, topic) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({event:'tvc_action', action, topic, page:location.pathname});
  }
  document.addEventListener('click', event => {
    const a = event.target.closest('a[href]');
    if (!a) return;
    const topic = a.closest('.response')?.id || 'general';
    if (a.matches('.slot')) measure('open_booking',topic);
    else if (a.protocol === 'mailto:') measure('open_email',topic);
    else if (a.protocol === 'tel:') measure('open_phone',topic);
    else if (a.hostname === 'teams.microsoft.com') measure('open_teams',topic);
  });
  const topics = [...document.querySelectorAll('.topics a')];
  if (!topics.length) return;
  const panels = topics.map(a => document.getElementById(a.hash.slice(1)));
  function show(i) {
    topics.forEach((link, index) => {
      if (i === index) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
      panels[index].hidden = i !== index;
    });
  }
  function byHash() {
    const i = topics.findIndex(a=>a.hash === location.hash);
    if(i >= 0) {
      show(i);
      panels[i].scrollIntoView({block:'nearest'});
    }
  }
  show(0);
  byHash();
  window.addEventListener('hashchange',byHash);
  topics.forEach((link,i) => {
    const panel = panels[i];
    link.addEventListener('click', event=>{
      if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(i);
      measure('select_topic',panel.id);
      if (location.hash && topics.some(a=>a.hash===location.hash)) history.replaceState(null,'',link.hash);
      if (matchMedia('(max-width:840px)').matches || event.detail === 0) {
        panel.focus({preventScroll:true});
        panel.scrollIntoView({block:'start'});
      }
    });
    const field = panel.querySelector('textarea');
    const email = panel.querySelector('.draft');
    const base = new URL(email.href);
    const note = base.searchParams.get('body');
    const status = panel.querySelector('.status');
    const copy = panel.querySelector('.copy');
    const message = () => note + (field.value.trim()?'\r\n\r\n'+field.value.trim():'');
    function refresh() {
      status.textContent = '';
      email.href = 'mailto:michaelk@tvcconsulting.com?subject='+encodeURIComponent(base.searchParams.get('subject'))+'&body='+encodeURIComponent(message());
    }
    field.hidden = false;
    field.labels[0].hidden = false;
    field.addEventListener('input',refresh);
    email.addEventListener('click',refresh);
    if(navigator.clipboard) {
      copy.hidden = false;
      copy.addEventListener('click',async()=>{
        try {
          await navigator.clipboard.writeText(message());
          status.textContent = 'Message copied. Send it to michaelk@tvcconsulting.com.';
          measure('copy_request',panel.id);
        } catch {
          status.textContent = 'Copy or send your note to michaelk@tvcconsulting.com.';
        }
      });
    }
  });
})();
