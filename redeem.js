(() => {
  const store = window.CoffeeStore;
  if (!store) return;

  const gridEl = document.getElementById('redeem-bean-grid');
  const selectEl = document.getElementById('order-bean');
  const hintEl = document.getElementById('order-hint');
  const submitBtn = document.getElementById('submit-order-btn');
  const formEl = document.getElementById('order-form');
  const confirmEl = document.getElementById('order-confirmation');
  const summaryEl = document.getElementById('order-summary-body');
  const historyWrap = document.getElementById('orders-history');
  const historyList = document.getElementById('orders-history-list');

  function renderCards() {
    const balance = store.getBalance();
    gridEl.innerHTML = '';

    store.BEANS.forEach((bean) => {
      const affordable = balance >= bean.price;
      const li = document.createElement('li');
      li.className = 'bean-card';

      const diff = bean.price - balance;
      li.innerHTML = `
        <div>
          <p class="bean-card__eyebrow">${bean.roast}・每包 ${bean.weight}</p>
          <h3 class="bean-card__title">${bean.name}</h3>
          <p class="bean-card__notes">${bean.notes}</p>
          <p class="bean-card__fit">適合喝法：${bean.fit}</p>
        </div>
        <div class="bean-card__footer">
          <div>
            <p class="bean-card__price tabular-nums">NT$${bean.price}</p>
            <p class="bean-card__weight">${affordable ? '餘額足夠' : `尚差 ${diff} 元`}</p>
          </div>
          <button
            type="button"
            class="${affordable ? 'btn-primary' : 'btn-secondary'}"
            data-select-bean="${bean.id}"
            ${affordable ? '' : 'disabled'}
          >${affordable ? '選擇此豆款' : '餘額不足'}</button>
        </div>
      `;

      const btn = li.querySelector('button[data-select-bean]');
      if (btn && affordable) {
        btn.addEventListener('click', () => {
          selectEl.value = bean.id;
          updateHint();
          document.getElementById('order-section').scrollIntoView({ behavior: 'smooth' });
          store.showToast(`已帶入「${bean.name}」，請填寫取貨或收件資料。`);
        });
      }

      gridEl.appendChild(li);
    });
  }

  function updateHint() {
    const balance = store.getBalance();
    const product = store.BEANS.find((b) => b.id === selectEl.value);
    if (!product) return;

    hintEl.classList.remove('is-ready', 'is-short');
    if (balance >= product.price) {
      hintEl.textContent = `目前餘額 ${balance} 元，可模擬兌換「${product.name}」（扣除 ${product.price} 元）。`;
      hintEl.classList.add('is-ready');
      submitBtn.disabled = false;
    } else {
      hintEl.textContent = `餘額不足：尚差 ${product.price - balance} 元才能兌換「${product.name}」。`;
      hintEl.classList.add('is-short');
      submitBtn.disabled = true;
    }
  }

  function renderHistory() {
    const orders = store.getOrders();
    if (!orders.length) {
      historyWrap.classList.add('is-hidden');
      return;
    }
    historyWrap.classList.remove('is-hidden');
    historyList.innerHTML = '';

    orders.forEach((o) => {
      const li = document.createElement('li');
      li.className = 'orders-history__item';
      li.innerHTML = `
        <span><strong>${o.beanName}</strong>（${o.weight}）— ${o.name}</span>
        <span class="tabular-nums" style="color:var(--color-muted);">${o.price} 元｜${o.time}</span>
      `;
      historyList.appendChild(li);
    });
  }

  selectEl.addEventListener('change', updateHint);

  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const balance = store.getBalance();
    const product = store.BEANS.find((b) => b.id === selectEl.value);
    const name = document.getElementById('order-name').value.trim();
    const phone = document.getElementById('order-phone').value.trim();
    const address = document.getElementById('order-address').value.trim();

    if (!product || balance < product.price) {
      store.showToast('可兌換金額不足，請先前往採收遊戲累積。');
      return;
    }

    const remaining = store.setBalance(balance - product.price);
    const now = new Date();
    const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    store.addOrder({
      beanName: product.name,
      weight: product.weight,
      price: product.price,
      name,
      phone,
      address,
      time: timeStr
    });

    summaryEl.innerHTML = `
      <p><strong>兌換豆款：</strong>${product.name}（每包 ${product.weight}）— NT$${product.price}</p>
      <p><strong>取貨／收件姓名：</strong>${escapeHtml(name)}</p>
      <p><strong>聯絡電話：</strong>${escapeHtml(phone)}</p>
      <p><strong>取貨方式或地址：</strong>${escapeHtml(address)}</p>
      <p><strong>剩餘可兌換餘額：</strong>${remaining} 元</p>
    `;
    confirmEl.classList.remove('is-hidden');
    formEl.reset();
    selectEl.value = product.id;

    renderCards();
    updateHint();
    renderHistory();
    store.showToast('模擬兌換單已送出。');
  });

  function escapeHtml(str) {
    return str
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  // Apply ?bean=... query param from index.html
  const params = new URLSearchParams(window.location.search);
  const preselect = params.get('bean');
  if (preselect && store.BEANS.some((b) => b.id === preselect)) {
    selectEl.value = preselect;
  }

  store.syncBalanceDisplays();
  renderCards();
  updateHint();
  renderHistory();
})();
