(() => {
  // 1. 本週咖啡豆喝法篩選
  const beanButtons = document.querySelectorAll('.filter-btn[data-filter]');
  const beanCards = document.querySelectorAll('.bean-card[data-fit]');
  const statusEl = document.getElementById('filter-status');

  const messages = {
    all: '顯示本週全部 3 款咖啡豆（每包 200 克）。',
    latte: '推薦「小鎮日常｜綜合豆」：中深焙帶堅果、黑巧克力與焦糖感，加牛奶做拿鐵香濃順口。',
    'pour-over': '推薦「衣索比亞 耶加雪菲」：淺焙茉莉花香與檸檬紅茶尾韻，適合清爽手沖。',
    beginner: '推薦「哥倫比亞 薇拉」：中焙蘋果與牛奶巧克力甜感，風味均衡，適合首次挑單品豆。'
  };

  if (beanButtons.length && beanCards.length) {
    beanButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter || 'all';

        beanButtons.forEach((b) => {
          const isActive = b === btn;
          b.classList.toggle('is-active', isActive);
          b.setAttribute('aria-pressed', String(isActive));
        });

        beanCards.forEach((card) => {
          const match = filter === 'all' || card.dataset.fit === filter;
          card.classList.toggle('is-highlighted', filter !== 'all' && match);
          card.classList.toggle('is-dimmed', filter !== 'all' && !match);
        });

        if (statusEl && messages[filter]) {
          statusEl.textContent = messages[filter];
        }
      });
    });
  }

  // 2. 店內用餐菜單分類切換
  const menuTabs = document.querySelectorAll('.filter-btn[data-menu-tab]');
  const menuGroups = document.querySelectorAll('[data-menu-group]');
  const menuColumns = document.querySelector('.menu-columns');

  if (menuTabs.length && menuGroups.length) {
    menuTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.menuTab || 'all';

        menuTabs.forEach((t) => {
          const isActive = t === tab;
          t.classList.toggle('is-active', isActive);
          t.setAttribute('aria-pressed', String(isActive));
        });

        menuGroups.forEach((group) => {
          const show = target === 'all' || group.dataset.menuGroup === target;
          group.classList.toggle('is-hidden', !show);
        });

        if (menuColumns) {
          const showCols = target === 'all' || target === 'beverage' || target === 'coffee';
          menuColumns.classList.toggle('is-hidden', !showCols);
          menuColumns.style.gridTemplateColumns = target === 'all' ? '' : 'minmax(0, 1fr)';
        }
      });
    });
  }
})();
