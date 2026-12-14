// Sem JavaScript, os três exemplos continuam visíveis e os links funcionam como âncoras.
(() => {
  const links = [...document.querySelectorAll('.tr-options a')];
  const examples = links.map(a => document.querySelector(a.hash));
  const show = (index) => {
    links.forEach((link, i) => {
      link.setAttribute('aria-current', String(i === index));
      examples[i].hidden = i !== index;
    });
  };
  const fromHash = () => {
    const index = links.findIndex(a => a.hash === location.hash);
    if (index >= 0) show(index);
  };
  show(0);
  fromHash();
  window.addEventListener('hashchange', fromHash);
  links.forEach((link,i) => {
    link.setAttribute('aria-controls', examples[i].id);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      show(i);
      if (matchMedia('(min-width: 961px)').matches) {
        event.preventDefault();
        history.replaceState(null, '', link.hash);
      }
    });
  });
  document.querySelectorAll('.tr-more[href^="#"]').forEach(a => {
    a.addEventListener('click', () => show(links.findIndex(link => link.hash === a.hash)));
  });

  // Atribuição de venda do site. Consentimento é gerido em consentimento.js.
  window.tnPixelLigar = function () {
    if (window.tnTeste || window.fbq) return;
    const fb = window.fbq = function () {
      if (fb.callMethod) fb.callMethod.apply(fb, arguments);
      else fb.queue.push(arguments);
    };
    fb.push = fb;
    fb.loaded = true;
    fb.version = '2.0';
    fb.queue = [];
    window._fbq = fb;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
    fb('init', '839957353977860');
    fb('track', 'PageView');
    fb('track', 'ViewContent', {content_name: 'comparar-trilhas'});
  };
  const test = new URLSearchParams(location.search).get('tn_teste');
  window.tnTeste = test === '1';
  try {
    if (test === '0' || test === '1') localStorage.setItem('tn_teste', test);
    window.tnTeste = localStorage.getItem('tn_teste') === '1';
  } catch {}
  for (const a of document.querySelectorAll('[data-course]')) {
    a.addEventListener('click', () => {
      if (window.fbq && !window.tnTeste && window.tnConsentimento?.() === 'sim') {
        window.fbq('track', 'InitiateCheckout', {
          content_name: a.dataset.course, cta: 'comparar-trilhas'
        });
      }
    });
  }
})();
