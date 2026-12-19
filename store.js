(() => {
  const BALANCE_KEY = 'bbtown_coffee_balance_v1';
  const ORDERS_KEY = 'bbtown_coffee_orders_v1';

  const BEANS = [
    {
      id: 'daily-blend',
      name: '小鎮日常｜綜合豆',
      weight: '200 克',
      price: 380,
      roast: '中深焙',
      notes: '堅果、黑巧克力、焦糖・中深焙',
      fit: '加牛奶做拿鐵',
      fitKey: 'latte',
      specs: { ratio: '1 : 14', temp: '88°C', grind: '中偏細' }
    },
    {
      id: 'yirgacheffe',
      name: '衣索比亞 耶加雪菲',
      weight: '200 克',
      price: 480,
      roast: '淺焙',
      notes: '茉莉花、檸檬、紅茶・淺焙',
      fit: '喜歡花香與清爽果酸的手沖',
      fitKey: 'pour-over',
      specs: { ratio: '1 : 16', temp: '92°C', grind: '中細' }
    },
    {
      id: 'colombia-huila',
      name: '哥倫比亞 薇拉',
      weight: '200 克',
      price: 420,
      roast: '中焙',
      notes: '蘋果、蔗糖、牛奶巧克力・中焙',
      fit: '第一次挑單品豆',
      fitKey: 'beginner',
      specs: { ratio: '1 : 15', temp: '90°C', grind: '中等' }
    }
  ];

  function getBalance() {
    try {
      const raw = localStorage.getItem(BALANCE_KEY);
      const val = Number.parseInt(raw || '0', 10);
      return Number.isFinite(val) && val >= 0 ? val : 0;
    } catch {
      return 0;
    }
  }

  function setBalance(amount) {
    const safe = Math.max(0, Math.round(Number(amount) || 0));
    try {
      localStorage.setItem(BALANCE_KEY, String(safe));
    } catch {
      // ignore storage errors in restricted contexts
    }
    syncBalanceDisplays();
    return safe;
  }

  function addBalance(delta) {
    return setBalance(getBalance() + (Number(delta) || 0));
  }

  function getOrders() {
    try {
      const raw = localStorage.getItem(ORDERS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function addOrder(order) {
    const list = getOrders();
    list.unshift(order);
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(list.slice(0, 10)));
    } catch {
      // ignore storage errors
    }
    return list;
  }

  function syncBalanceDisplays() {
    const bal = getBalance();
    document.querySelectorAll('[data-balance]').forEach((el) => {
      el.textContent = String(bal);
    });
  }

  function getOpenStatus(now = new Date()) {
    // 週一至週五 10:00–18:00；週六 11:00–17:00；週日公休
    const day = now.getDay(); // 0=Sun, 6=Sat
    const minutes = now.getHours() * 60 + now.getMinutes();
    if (day === 0) {
      return { open: false, label: '今日公休', detail: '週一 10:00 營業' };
    }
    if (day >= 1 && day <= 5) {
      const open = minutes >= 600 && minutes < 1080;
      return {
        open,
        label: open ? '營業中' : '非營業時段',
        detail: '今日 10:00–18:00'
      };
    }
    const open = minutes >= 660 && minutes < 1020;
    return {
      open,
      label: open ? '營業中' : '非營業時段',
      detail: '今日 11:00–17:00'
    };
  }

  function renderOpenStatus() {
    const status = getOpenStatus();
    document.querySelectorAll('[data-store-status]').forEach((el) => {
      el.textContent = status.label;
      el.classList.toggle('is-open', status.open);
      el.classList.toggle('is-closed', !status.open);
    });
    document.querySelectorAll('[data-store-status-detail]').forEach((el) => {
      el.textContent = status.detail;
    });
  }

  function showToast(message) {
    let toast = document.getElementById('site-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'site-toast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2400);
  }

  function initDrawer() {
    const drawer = document.getElementById('store-drawer');
    if (!drawer) return;
    const backdrop = document.getElementById('store-drawer-backdrop');
    const closeBtn = document.getElementById('store-drawer-close');
    const openers = document.querySelectorAll('[data-open-drawer]');
    let lastTrigger = null;

    function openDrawer(trigger) {
      lastTrigger = trigger || document.activeElement;
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      if (backdrop) backdrop.classList.add('is-open');
      document.body.classList.add('drawer-open');
      if (closeBtn) closeBtn.focus();
    }

    function closeDrawer() {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      if (backdrop) backdrop.classList.remove('is-open');
      document.body.classList.remove('drawer-open');
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }

    openers.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openDrawer(btn);
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (backdrop) backdrop.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        closeDrawer();
      }
    });
  }

  window.CoffeeStore = {
    BEANS,
    getBalance,
    setBalance,
    addBalance,
    getOrders,
    addOrder,
    syncBalanceDisplays,
    getOpenStatus,
    showToast
  };

  document.addEventListener('DOMContentLoaded', () => {
    syncBalanceDisplays();
    renderOpenStatus();
    initDrawer();
  });
})();
