'use strict';

(() => {
  const config = window.PORTFOLIO_CONFIG || {};
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const menuToggle = $('.menu-toggle');
  const mobileNav = $('#mobile-nav');
  let lastProjectTrigger = null;
  let toastTimer;

  // Draw arrows as tiny inline vectors: consistent on Windows, Android, and Linux.
  function renderArrows(root = document.body) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (/[↗↘↖↙↑↓]/.test(node.textContent) && !['SCRIPT', 'STYLE', 'TEXTAREA'].includes(node.parentElement?.tagName)) nodes.push(node);
    }
    const angles = { '↗': 0, '↘': 90, '↙': 180, '↖': 270, '↑': -45, '↓': 135 };
    nodes.forEach(node => {
      const fragment = document.createDocumentFragment();
      node.textContent.split(/([↗↘↖↙↑↓])/).forEach(part => {
        if (angles[part] === undefined) { fragment.append(document.createTextNode(part)); return; }
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        svg.classList.add('ui-arrow');
        svg.style.transform = `rotate(${angles[part]}deg)`;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M5 19 19 5M5 5h14v14');
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', 'currentColor');
        path.setAttribute('stroke-width', '1.6');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('stroke-linejoin', 'round');
        svg.append(path); fragment.append(svg);
      });
      node.replaceWith(fragment);
    });
  }

  function notify(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 3200);
  }

  // Local time is useful for clients across time zones; it is not a response-time claim.
  function updateClock() {
    $('#pakistan-time').textContent = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hour12: false
    }).format(new Date());
  }
  updateClock();
  setInterval(updateClock, 30000);
  $('#year').textContent = new Date().getFullYear();

  function closeMenu() {
    mobileNav.hidden = true;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
  }
  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') !== 'true';
    mobileNav.hidden = !isOpen;
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
  });
  $$('a', mobileNav).forEach(link => link.addEventListener('click', closeMenu));
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });
  window.matchMedia('(min-width: 721px)').addEventListener('change', event => {
    if (event.matches) closeMenu();
  });

  let ticking = false;
  function updateProgress() {
    const available = document.documentElement.scrollHeight - window.innerHeight;
    $('.reading-progress').style.width = `${available > 0 ? Math.min(100, window.scrollY / available * 100) : 0}%`;
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(updateProgress); ticking = true; }
  }, { passive: true });
  updateProgress();

  const navObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        $$('.desktop-nav a').forEach(link => {
          if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      }
    });
  }, { rootMargin: '-15% 0px -55% 0px', threshold: 0 });
  $$('main section[id]').forEach(section => navObserver.observe(section));

  $$('.filter').forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    $$('.filter').forEach(item => {
      const selected = item === button;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    let count = 0;
    $$('.project-card').forEach(card => {
      const visible = filter === 'all' || card.dataset.category === filter;
      card.hidden = !visible;
      if (visible) count++;
    });
    $('.work-count').textContent = `${String(count).padStart(2, '0')} PROJECT${count === 1 ? '' : 'S'}`;
    updateProgress();
  }));

  if (config.github) {
    $$('a[href="https://github.com/rafayyqureshi"]').forEach(link => { link.href = config.github; });
    $('#contact-primary').firstChild.textContent = `${config.github.replace(/^https?:\/\//, '')} `;
  }
  if (config.email) {
    const contact = $('#contact-primary');
    contact.href = `mailto:${config.email}`;
    contact.removeAttribute('target');
    contact.firstChild.textContent = `${config.email} `;
    const orb = $('.contact-orb');
    orb.href = `mailto:${config.email}`;
    orb.removeAttribute('target');
    orb.setAttribute('aria-label', 'Email Muhammad Rafay Qureshi');
    $('span:last-child', orb).textContent = 'START A CONVERSATION';
  }
  renderArrows();
  $('.copy-link').addEventListener('click', async () => {
    const link = config.canonicalUrl || `${window.location.origin}${window.location.pathname}`;
    try {
      await navigator.clipboard.writeText(link);
      notify('Portfolio link copied. Ready to share.');
    } catch {
      const text = document.createElement('textarea');
      text.value = link;
      text.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.append(text);
      text.select();
      const copied = document.execCommand('copy');
      text.remove();
      notify(copied ? 'Portfolio link copied.' : `Portfolio: ${link}`);
    }
  });

  const dialog = $('#project-dialog');
  const dialogBody = $('#dialog-body');
  const projectTemplates = {
    creventa: `
      <div class="dialog-header"><p class="eyebrow">01 / CLIENT WORK · WEBSITE REDESIGN</p><h2 id="dialog-title">Creventa<span class="serif"> / a clearer experience.</span></h2><p>Frontend and website redesign work for a hospitality platform, with careful attention to typography, consistent sections, and responsive presentation.</p></div>
      <div class="dialog-content"><div class="client-preview-large"><div class="client-wordmark">creventa®</div><h3>Hospitality has people at its heart.<br><em>The website should, too.</em></h3><p>A stylized design study, not a screenshot of the live website.</p></div>
      <div class="detail-columns"><div><h3>THE WORK</h3><p>Redesigned and refined website sections, implemented HTML and CSS layouts, and aligned typography and visual details across pages.</p></div><div><h3>THE FOCUS</h3><ul><li>Consistent headline and body typography</li><li>Responsive section layouts</li><li>Brand and visual refinements</li><li>Clearer presentation of content</li></ul></div></div>
      <div class="project-tags"><span>WordPress</span><span>HTML</span><span>CSS</span><span>Responsive development</span></div><div class="dialog-footer"><span>Role: website redesign & frontend development</span><a class="button button-dark" href="https://creventa.com/" target="_blank" rel="noopener noreferrer">Visit Creventa <span aria-hidden="true">↗</span></a></div><p class="dialog-note">The live website may include later work by other contributors. This case study describes my section redesign and frontend contributions.</p></div>`,
    knowledge: `
      <div class="dialog-header"><p class="eyebrow">02 / EXPERIMENT · SUPPORT EXPERIENCE</p><h2 id="dialog-title">Context<span class="serif"> / answers with a source.</span></h2><p>A hands-on exploration of a support assistant grounded in store documentation. Try a question and inspect the source behind the answer.</p></div>
      <div class="dialog-content"><div class="demo-caption"><span><i class="status-dot"></i> INTERACTIVE LOCAL DEMO</span><span>NO LIVE AI MODEL · NO API CALLS</span></div>
      <div class="support-demo"><div class="support-demo-top"><span aria-hidden="true">✳</span><strong>context</strong><span>5 SAMPLE DOCUMENTS</span></div><div class="support-messages" id="support-messages" role="log" aria-label="Support conversation" aria-live="polite"><div class="support-message assistant">Hi! Ask me about this sample store's returns, shipping, payments, order tracking, or support. I'll show you the policy I used.</div></div><form class="support-form" id="support-form"><label class="sr-only" for="support-question">Your question about the sample store</label><input id="support-question" name="question" type="text" maxlength="400" placeholder="e.g. Can I return an item?" autocomplete="off" required><button type="submit" aria-label="Ask your question">↑</button></form></div>
      <div class="sample-questions" aria-label="Example questions"><button type="button" data-question="Can I return an item?">Return an item ↗</button><button type="button" data-question="Do you ship internationally?">International shipping ↗</button><button type="button" data-question="How do I track my order?">Track an order ↗</button><button type="button" id="reset-support">Reset chat ⟲</button></div>
      <details class="knowledge-list"><summary>Inspect the sample knowledge base (5 documents)</summary><ul id="knowledge-documents"></ul></details>
      <p class="dialog-note">This prototype uses deterministic keyword search and prepared policy answers in your browser. It illustrates a source-backed AI experience; it does not run an LLM or access real orders. Questions stay in this tab.</p><div class="detail-columns"><div><h3>THE IDEA</h3><p>Make support answers understandable and traceable. A clear source link helps the user judge an answer instead of taking a black box on trust.</p></div><div><h3>THE ENGINEERING</h3><p>Client-side document matching, safe text rendering, accessible conversation updates, and a usable fallback when no matching policy is found.</p></div></div></div>`,
    commerce: `
      <div class="dialog-header"><p class="eyebrow">03 / EXPERIMENT · COMMERCE INTERFACE</p><h2 id="dialog-title">Forma<span class="serif"> / focus on what matters.</span></h2><p>A small, interactive commerce dashboard. Change the reporting period, explore the revenue chart, and filter sample orders by payment status.</p></div>
      <div class="dialog-content"><div class="demo-caption"><span><i class="status-dot"></i> INTERACTIVE UI PROTOTYPE</span><span>ILLUSTRATIVE SAMPLE DATA</span></div><div class="dashboard-demo"><div class="dashboard-title"><strong>Store overview</strong><div class="period-switch" role="group" aria-label="Reporting period"><button data-period="week" aria-pressed="true">7 days</button><button data-period="month" aria-pressed="false">30 days</button></div></div><div class="dashboard-stats" id="dashboard-stats" aria-live="polite"></div><div class="dashboard-chart" id="dashboard-chart" role="group" aria-label="Revenue by day, sample data"></div><div class="dashboard-chart-labels" id="dashboard-chart-labels" aria-hidden="true"></div><div class="order-heading"><strong>Recent orders</strong><div class="order-filters" role="group" aria-label="Filter orders by payment status"><button data-status="all" aria-pressed="true">All</button><button data-status="Paid" aria-pressed="false">Paid</button><button data-status="Pending" aria-pressed="false">Pending</button></div></div><div class="order-table-wrap"><table class="order-table"><caption class="sr-only">Illustrative recent orders</caption><thead><tr><th scope="col">ORDER</th><th scope="col">PRODUCT</th><th scope="col">STATUS</th><th scope="col">AMOUNT</th></tr></thead><tbody id="order-rows"></tbody></table></div><p class="sr-only" id="order-summary" aria-live="polite"></p></div><p class="dialog-note">All figures and orders are illustrative sample data. This frontend prototype has no connection to a real store or payment processor.</p><div class="detail-columns"><div><h3>THE IDEA</h3><p>Help a store owner answer two questions quickly: how are sales doing, and which orders need attention?</p></div><div><h3>THE ENGINEERING</h3><p>Coherent report data, reactive chart rendering, accessible period controls, payment-status filtering, and a layout that works on a phone.</p></div></div></div>`
  };

  // The three supplied websites use genuine browser captures; the new demos
  // are original local concepts and are labeled as such throughout the UI.
  (window.PORTFOLIO_PROJECTS || []).filter(project => project.detail).forEach(project => {
    const live = project.category === 'client';
    projectTemplates[project.key] = `
      <div class="dialog-header"><p class="eyebrow">${project.kind}</p><h2 id="dialog-title">${project.name}</h2><p>${project.detail}</p></div>
      <div class="dialog-content">${live ? '' : '<div class="concept-notice"><span aria-hidden="true">✳</span> Original, working interface concept. Sample content, independent of a real client.</div>'}
      <figure class="screenshot-detail"><img src="assets/projects/${project.image}.webp" alt="${live ? 'Live website screenshot of' : 'Screenshot of the working demo for'} ${project.name}" width="1200" height="825"><figcaption><span>${live ? 'REAL PUBLIC WEBSITE CAPTURE / NOV 2026' : 'REAL BROWSER CAPTURE / ORIGINAL CONCEPT'}</span><a href="assets/projects/${project.image}.webp" target="_blank" rel="noopener noreferrer">Open screenshot ↗</a></figcaption></figure>
      <div class="detail-columns"><div><h3>${live ? 'THE WEBSITE' : 'THE CONCEPT'}</h3><p>${project.description}</p></div><div><h3>WHAT TO EXPLORE</h3><ul>${project.focus.map(item => `<li>${item}</li>`).join('')}</ul></div></div><div class="project-tags">${project.tags.map(tag => `<span>${tag}</span>`).join('')}</div>
      <div class="dialog-footer"><span>${live ? project.domain : 'Created for this portfolio / interactive frontend concept'}</span><a class="button button-dark" href="${project.url}" target="_blank" rel="noopener noreferrer">${live ? 'Visit website' : 'Launch concept'} <span aria-hidden="true">↗</span></a></div>${project.key === 'creventa' ? '<p class="dialog-note">The live website may include later work by other contributors. My contributions focus on section redesign and frontend refinements.</p>' : ''}</div>`;
  });
  $$('.featured-rail a').forEach(link => link.addEventListener('click', () => {
    const target = document.getElementById(link.hash.slice(1));
    if (target?.hidden) $('.filter[data-filter="all"]').click();
  }));

  function openProject(key, trigger) {
    if (!projectTemplates[key]) return;
    lastProjectTrigger = trigger;
    dialogBody.innerHTML = projectTemplates[key];
    renderArrows(dialogBody);
    document.body.classList.add('modal-open');
    dialog.showModal();
    dialog.scrollTop = 0;
    $('.dialog-close').focus({ preventScroll: true });
    if (key === 'knowledge') initKnowledge();
    if (key === 'commerce') initCommerce();
  }
  $$('[data-project]').forEach(trigger => trigger.addEventListener('click', () => openProject(trigger.dataset.project, trigger)));
  $('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('modal-open');
    dialogBody.replaceChildren();
    if (lastProjectTrigger?.isConnected) lastProjectTrigger.focus({ preventScroll: true });
  });

  const knowledgeDocuments = [
    { id: 'returns-policy.md', name: 'Returns & refunds', keywords: ['return', 'returns', 'refund', 'refunds', 'exchange', 'exchanges', 'damaged', 'broken', 'cancel', 'cancellation'], content: 'Unopened items can be returned within 14 days of delivery. Email the sample support team with your order number before sending anything back. Damaged items should be reported within 48 hours. Approved refunds go to the original payment method within 5–7 business days.' },
    { id: 'shipping-policy.md', name: 'Shipping & delivery', keywords: ['ship', 'shipping', 'delivery', 'deliver', 'international', 'overseas', 'country', 'countries', 'abroad', 'postage', 'courier', 'pakistan'], content: 'The sample store ships domestically and internationally. Domestic delivery takes 2–4 business days; international delivery usually takes 5–10 business days after dispatch. Shipping fees are calculated at checkout. Customs charges, if applicable, are the customer’s responsibility.' },
    { id: 'payment-methods.md', name: 'Payments', keywords: ['pay', 'payment', 'payments', 'card', 'cards', 'visa', 'mastercard', 'cash', 'cod', 'paypal', 'checkout', 'credit', 'debit'], content: 'The sample store accepts Visa and Mastercard debit or credit cards. Cash on delivery is available for domestic orders only. Prices and any delivery charges are shown before you confirm an order. This demo cannot process a payment.' },
    { id: 'order-tracking.md', name: 'Order tracking', keywords: ['track', 'tracking', 'order', 'orders', 'status', 'where', 'package', 'parcel', 'dispatch', 'shipped', 'number'], content: 'A dispatch email includes the tracking link and tracking number. Allow up to 24 hours for the courier’s first scan to appear. If an order has no update after the estimated delivery window, contact the sample support team with your order number. This demo cannot look up a real order.' },
    { id: 'contact-support.md', name: 'Customer support', keywords: ['contact', 'support', 'help', 'hours', 'human', 'agent', 'email', 'speak', 'talk', 'team', 'weekend'], content: 'The sample support team is available Monday to Friday, 9:00–17:00 PKT. Use the store’s contact form and include your order number if you have one. This is a fictional store policy for the interactive demo, not Rafay’s personal contact information.' }
  ];

  function initKnowledge() {
    const messages = $('#support-messages');
    const form = $('#support-form');
    const input = $('#support-question');
    const initialMessage = messages.firstElementChild.cloneNode(true);
    const list = $('#knowledge-documents');
    knowledgeDocuments.forEach(doc => {
      const item = document.createElement('li');
      item.id = `doc-${doc.id.replace(/[^a-z0-9]/g, '-')}`;
      const name = document.createElement('strong');
      name.textContent = doc.id;
      const body = document.createElement('span');
      body.textContent = doc.content;
      item.append(name, body);
      list.append(item);
    });

    function sendQuestion(question) {
      const query = question.trim().slice(0, 400);
      if (!query) return;
      const user = document.createElement('div');
      user.className = 'support-message user';
      user.textContent = query;
      messages.append(user);
      const terms = query.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
      const scores = knowledgeDocuments.map(doc => ({ doc, score: doc.keywords.reduce((sum, word) => sum + (terms.includes(word) ? (['international', 'refund', 'refunds', 'return', 'returns', 'track', 'tracking'].includes(word) ? 3 : 1) : 0), 0) }));
      scores.sort((a, b) => b.score - a.score);
      const best = scores[0];
      const answer = document.createElement('div');
      answer.className = 'support-message assistant';
      if (best.score > 0) {
        const text = document.createElement('div');
        text.textContent = best.doc.content;
        const source = document.createElement('button');
        source.type = 'button';
        source.className = 'message-source';
        source.textContent = `▤ ${best.doc.id} ↗`;
        source.setAttribute('aria-label', `Inspect source ${best.doc.id}`);
        source.addEventListener('click', () => {
          $('.knowledge-list').open = true;
          const documentNode = document.getElementById(`doc-${best.doc.id.replace(/[^a-z0-9]/g, '-')}`);
          documentNode.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'nearest' });
          documentNode.setAttribute('tabindex', '-1');
          documentNode.focus({ preventScroll: true });
        });
        answer.append(text, source);
        renderArrows(source);
      } else {
        answer.textContent = 'I couldn’t find a matching policy in this sample knowledge base. Try asking about returns, shipping, payments, tracking, or support. This local demo does not invent answers to questions it cannot match.';
      }
      messages.append(answer);
      // Keep the in-memory demo bounded during long visits.
      while (messages.childElementCount > 31) messages.firstElementChild.remove();
      messages.scrollTop = messages.scrollHeight;
      input.value = '';
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      sendQuestion(input.value);
      input.focus({ preventScroll: true });
    });
    $$('[data-question]', dialogBody).forEach(button => button.addEventListener('click', () => sendQuestion(button.dataset.question)));
    $('#reset-support').addEventListener('click', () => {
      messages.replaceChildren(initialMessage.cloneNode(true));
      input.value = '';
      $('.knowledge-list').open = false;
      input.focus({ preventScroll: true });
    });
  }

  const commerceData = {
    week: { revenue: 12480, orders: 156, average: 80, labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], values: [1040, 1620, 1380, 2030, 1740, 2210, 2460] },
    month: { revenue: 48600, orders: 600, average: 81, labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'], values: [10820, 12100, 13200, 12480] }
  };
  const orders = [
    { id: '#1048', product: 'Everyday tote', status: 'Paid', amount: 38 },
    { id: '#1047', product: 'Linen shirt', status: 'Pending', amount: 65 },
    { id: '#1046', product: 'Ceramic mug', status: 'Paid', amount: 24 },
    { id: '#1045', product: 'Canvas backpack', status: 'Paid', amount: 92 },
    { id: '#1044', product: 'Desk organizer', status: 'Pending', amount: 42 }
  ];
  const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
  function initCommerce() {
    function showPeriod(period) {
      const data = commerceData[period];
      $$('.period-switch button', dialogBody).forEach(button => button.setAttribute('aria-pressed', String(button.dataset.period === period)));
      const stats = $('#dashboard-stats');
      stats.replaceChildren();
      [ ['REVENUE', money(data.revenue), 'Sample gross sales'], ['ORDERS', data.orders.toLocaleString(), 'Illustrative orders'], ['AVG. ORDER', money(data.average), 'Revenue ÷ orders'] ].forEach(([label, value, note]) => {
        const stat = document.createElement('div');
        stat.className = 'dashboard-stat';
        const title = document.createElement('span'); title.textContent = label;
        const number = document.createElement('strong'); number.textContent = value;
        const small = document.createElement('small'); small.textContent = note;
        stat.append(title, number, small); stats.append(stat);
      });
      const chart = $('#dashboard-chart');
      const labels = $('#dashboard-chart-labels');
      chart.replaceChildren(); labels.replaceChildren();
      chart.setAttribute('aria-label', `Sample revenue for ${period === 'week' ? '7 days' : '30 days'}. Total ${money(data.revenue)}.`);
      const max = Math.max(...data.values);
      data.values.forEach((value, index) => {
        const column = document.createElement('div');
        column.className = 'chart-column'; column.tabIndex = 0;
        column.style.setProperty('--bar', `${value / max * 94}%`);
        column.setAttribute('role', 'img');
        column.setAttribute('aria-label', `${data.labels[index]}: ${money(value)} revenue`);
        const bar = document.createElement('span'); bar.className = 'bar'; bar.setAttribute('aria-hidden', 'true');
        const tooltip = document.createElement('span'); tooltip.className = 'chart-tooltip'; tooltip.textContent = money(value); tooltip.setAttribute('aria-hidden', 'true');
        column.append(bar, tooltip); chart.append(column);
        const label = document.createElement('span'); label.textContent = data.labels[index]; labels.append(label);
      });
    }
    function showOrders(status) {
      $$('.order-filters button', dialogBody).forEach(button => button.setAttribute('aria-pressed', String(button.dataset.status === status)));
      const list = status === 'all' ? orders : orders.filter(order => order.status === status);
      $('#order-rows').replaceChildren();
      list.forEach(order => {
        const row = document.createElement('tr');
        [order.id, order.product, order.status, money(order.amount)].forEach((value, index) => {
          const cell = document.createElement('td');
          if (index === 2) { const tag = document.createElement('span'); tag.className = value === 'Paid' ? 'paid-tag' : 'pending-tag'; tag.textContent = value; cell.append(tag); }
          else cell.textContent = value;
          row.append(cell);
        });
        $('#order-rows').append(row);
      });
      $('#order-summary').textContent = `Showing ${list.length} ${status === 'all' ? '' : status.toLowerCase() + ' '}sample orders.`;
    }
    $$('.period-switch button', dialogBody).forEach(button => button.addEventListener('click', () => showPeriod(button.dataset.period)));
    $$('.order-filters button', dialogBody).forEach(button => button.addEventListener('click', () => showOrders(button.dataset.status)));
    showPeriod('week'); showOrders('all');
  }
})();
