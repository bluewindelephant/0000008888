(() => {
  const ROUND_SECONDS = 60;
  const TRUCK_CAPACITY = 18;
  const ROUND_EARN_CAP = 200;

  // 9x7 迷宮：0=道路, 1=林木, 2=岩石, 3=坡地, S=起點(莊園), G=終點(淡大店)
  const MAZE_MAP = [
    ['S', 0, 1, 0, 0, 0, 2, 0, 0],
    [1, 0, 1, 0, 3, 0, 0, 0, 1],
    [0, 0, 0, 0, 3, 1, 2, 0, 0],
    [0, 2, 1, 0, 0, 0, 0, 1, 0],
    [0, 0, 0, 1, 2, 0, 3, 0, 0],
    [3, 1, 0, 0, 0, 0, 1, 0, 2],
    [0, 0, 0, 2, 1, 0, 0, 0, 'G']
  ];

  const ICONS = {
    truck: '<svg viewBox="0 0 32 32" aria-label="貨車"><rect x="3" y="9" width="17" height="13" rx="2" fill="#8B5E3C"/><path d="M20 13 H26 L29 17 V22 H20 Z" fill="#475569"/><circle cx="9.5" cy="23.5" r="3" fill="#0F172A"/><circle cx="24" cy="23.5" r="3" fill="#0F172A"/></svg>',
    tree: '<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,4 7,22 25,22" fill="#5D7360"/><rect x="14.5" y="22" width="3" height="6" fill="#6E5A47"/></svg>',
    rock: '<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="7,24 10,12 20,9 26,18 24,24" fill="#94A3B8"/></svg>',
    hill: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 24 L13 10 L21 19 L25 14 L29 24 Z" fill="#64748B"/></svg>',
    start: '<svg viewBox="0 0 32 32" aria-label="起點莊園"><path d="M5 16 L16 6 L27 16 V26 H5 Z" fill="none" stroke="#8B5E3C" stroke-width="2.4" stroke-linejoin="round"/><rect x="13" y="18" width="6" height="8" fill="#8B5E3C"/></svg>',
    goal: '<svg viewBox="0 0 32 32" aria-label="終點藍白小鎮淡大店"><rect x="5" y="10" width="22" height="16" fill="none" stroke="#1D4ED8" stroke-width="2.4"/><path d="M4 10 H28 L26 6 H6 Z" fill="#1D4ED8"/><rect x="13" y="18" width="6" height="8" fill="#1D4ED8"/></svg>'
  };

  const state = {
    roundActive: false,
    timeLeft: ROUND_SECONDS,
    timerId: null,
    spawnId: null,
    rafId: null,
    lastFrameTime: 0,
    basketXPercent: 50,
    basketCount: 0,
    basketValue: 0,
    truckCount: 0,
    truckValue: 0,
    beans: [],
    nextBeanId: 1,
    keys: { left: false, right: false },
    mazePos: { r: 0, c: 0 },
    inMaze: false
  };

  const timerDisplayEl = document.getElementById('timer-display');
  const basketCountEl = document.getElementById('basket-count');
  const basketBadgeEl = document.getElementById('basket-badge');
  const panelBasketCountEl = document.getElementById('panel-basket-count');
  const panelBasketValueEl = document.getElementById('panel-basket-value');
  const truckCountEl = document.getElementById('truck-count');
  const truckProgressBarEl = document.getElementById('truck-progress-bar');
  const truckProgressbarEl = document.getElementById('truck-progressbar');
  const truckProgressTextEl = document.getElementById('truck-progress-text');
  const truckStatusTagEl = document.getElementById('truck-status-tag');
  const roundValueEl = document.getElementById('round-value');
  const loadTruckBtn = document.getElementById('load-truck-btn');
  const goMarketBtn = document.getElementById('go-market-btn');
  const harvestStage = document.getElementById('harvest-stage');
  const playerBasket = document.getElementById('player-basket');
  const stageOverlay = document.getElementById('stage-overlay');
  const phaseBadge = document.getElementById('phase-badge');
  const phaseTitleText = document.getElementById('phase-title-text');
  const phase1Container = document.getElementById('phase-1-container');
  const phase2Container = document.getElementById('phase-2-container');
  const mazeGrid = document.getElementById('maze-grid');
  const mazeCargoCount = document.getElementById('maze-cargo-count');
  const mazeCargoValue = document.getElementById('maze-cargo-value');
  const settlementModal = document.getElementById('settlement-modal');

  function notify(msg) {
    if (window.CoffeeStore) window.CoffeeStore.showToast(msg);
  }

  function spawnFloatingText(xPercent, yPercent, text, color) {
    const el = document.createElement('div');
    el.className = 'floating-score';
    el.textContent = text;
    el.style.left = `${xPercent}%`;
    el.style.top = `${yPercent}%`;
    el.style.color = color || '#211D17';
    harvestStage.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  function updateUI() {
    const cappedTotalRound = Math.min(ROUND_EARN_CAP, state.basketValue + state.truckValue);
    timerDisplayEl.textContent = `${Math.max(0, state.timeLeft)}s`;

    basketCountEl.textContent = state.basketCount;
    basketBadgeEl.textContent = `${state.basketCount} 顆`;
    panelBasketCountEl.textContent = state.basketCount;
    panelBasketValueEl.textContent = state.basketValue;

    truckCountEl.textContent = state.truckCount;
    const pct = Math.min(100, Math.round((state.truckCount / TRUCK_CAPACITY) * 100));
    truckProgressBarEl.style.width = `${pct}%`;
    truckProgressbarEl.setAttribute('aria-valuenow', String(state.truckCount));
    truckProgressTextEl.textContent = `${state.truckCount} / ${TRUCK_CAPACITY} 顆（${pct}%）`;
    roundValueEl.textContent = cappedTotalRound;

    loadTruckBtn.disabled = state.basketCount === 0 || state.truckCount >= TRUCK_CAPACITY;
    const canGoMarket =
      state.truckCount >= TRUCK_CAPACITY ||
      (!state.roundActive && state.timeLeft === 0 && state.truckCount > 0);
    goMarketBtn.disabled = !canGoMarket;

    truckStatusTagEl.classList.remove('is-open', 'is-closed');
    if (state.truckCount >= TRUCK_CAPACITY) {
      truckStatusTagEl.textContent = '已裝滿，可出發';
      truckStatusTagEl.classList.add('is-open');
    } else if (state.truckCount > 0) {
      truckStatusTagEl.textContent = '裝載中';
    } else {
      truckStatusTagEl.textContent = '等待裝載';
    }

    if (window.CoffeeStore) window.CoffeeStore.syncBalanceDisplays();
  }

  function clearBeans() {
    state.beans.forEach((b) => b.el.remove());
    state.beans = [];
  }

  function addHarvestValue(amount, count = 1) {
    state.basketCount += count;
    const roomLeft = Math.max(0, ROUND_EARN_CAP - (state.basketValue + state.truckValue));
    const actualAdd = Math.min(amount, roomLeft);
    state.basketValue += actualAdd;
    updateUI();
    return actualAdd;
  }

  function removeBean(id) {
    const idx = state.beans.findIndex((b) => b.id === id);
    if (idx !== -1) {
      state.beans[idx].el.remove();
      state.beans.splice(idx, 1);
    }
  }

  function spawnBean() {
    if (!state.roundActive || state.beans.length >= 9) return;
    const x = 24 + Math.random() * 52;
    const y = 18 + Math.random() * 34;

    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'cherry-node cherry-node--unripe';
    el.textContent = '🫘';
    el.style.left = `${x}%`;
    el.style.top = `${y}%`;
    el.setAttribute('aria-label', '未熟咖啡果實');

    const bean = {
      id: state.nextBeanId++,
      el,
      x,
      y,
      age: 0,
      stage: 'unripe',
      falling: false,
      fallSpeed: 26 + Math.random() * 14
    };

    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (!state.roundActive) return;
      let value = 3;
      let label = '+3';
      let color = '#4A5D47';

      if (bean.stage === 'ripe') {
        value = 12;
        label = '+12';
        color = '#8B5E3C';
      } else if (bean.stage === 'overripe') {
        value = 5;
        label = '+5';
        color = '#4A3B31';
      }

      const earned = addHarvestValue(value, 1);
      spawnFloatingText(bean.x, bean.y, earned > 0 ? label : '達上限', color);
      removeBean(bean.id);
    });

    harvestStage.appendChild(el);
    state.beans.push(bean);
  }

  function gameLoop(timestamp) {
    if (!state.roundActive) return;
    if (!state.lastFrameTime) state.lastFrameTime = timestamp;
    const dt = (timestamp - state.lastFrameTime) / 1000;
    state.lastFrameTime = timestamp;

    if (state.keys.left) {
      state.basketXPercent = Math.max(8, state.basketXPercent - 58 * dt);
    }
    if (state.keys.right) {
      state.basketXPercent = Math.min(92, state.basketXPercent + 58 * dt);
    }
    playerBasket.style.left = `${state.basketXPercent}%`;

    for (let i = state.beans.length - 1; i >= 0; i--) {
      const b = state.beans[i];
      b.age += dt;

      if (b.stage === 'unripe' && b.age >= 1.5) {
        b.stage = 'ripe';
        b.el.className = 'cherry-node cherry-node--ripe';
        b.el.setAttribute('aria-label', '熟成紅果（12 元）');
      } else if (b.stage === 'ripe' && b.age >= 4.0) {
        b.stage = 'overripe';
        b.falling = true;
        b.el.className = 'cherry-node cherry-node--overripe';
        b.el.setAttribute('aria-label', '過熟掉落果實');
      }

      if (b.falling) {
        b.y += b.fallSpeed * dt;
        b.el.style.top = `${b.y}%`;

        if (b.y >= 80 && b.y <= 95 && Math.abs(b.x - state.basketXPercent) <= 10.5) {
          const catchVal = b.stage === 'unripe' ? 2 : b.stage === 'ripe' ? 6 : 5;
          const earned = addHarvestValue(catchVal, 1);
          spawnFloatingText(b.x, 78, earned > 0 ? `+${earned}` : '達上限', '#1D4ED8');
          removeBean(b.id);
          continue;
        }

        if (b.y > 106) {
          removeBean(b.id);
        }
      }
    }

    state.rafId = requestAnimationFrame(gameLoop);
  }

  function stopHarvestTimers() {
    clearInterval(state.timerId);
    clearInterval(state.spawnId);
    cancelAnimationFrame(state.rafId);
    state.timerId = null;
    state.spawnId = null;
    state.rafId = null;
  }

  function startNewRound() {
    stopHarvestTimers();
    clearBeans();
    state.inMaze = false;
    state.roundActive = true;
    state.timeLeft = ROUND_SECONDS;
    state.basketCount = 0;
    state.basketValue = 0;
    state.truckCount = 0;
    state.truckValue = 0;
    state.basketXPercent = 50;
    state.lastFrameTime = 0;

    phase1Container.classList.remove('is-hidden');
    phase2Container.classList.add('is-hidden');
    phaseBadge.textContent = '第一階段';
    phaseTitleText.textContent = '咖啡果實採收';
    stageOverlay.classList.add('is-hidden');
    playerBasket.style.left = '50%';

    updateUI();
    spawnBean();

    state.spawnId = setInterval(spawnBean, 1050);
    state.timerId = setInterval(() => {
      state.timeLeft -= 1;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.roundActive = false;
        stopHarvestTimers();
        if (state.basketCount > 0 && state.truckCount < TRUCK_CAPACITY) {
          notify('時間結束，請點選「裝載上車」將果實裝入貨斗。');
        } else if (state.truckCount > 0) {
          notify('時間結束，請點選「出發送往淡大店」。');
        } else {
          notify('時間結束，本局尚未採收果實，可重新開始。');
        }
      }
      updateUI();
    }, 1000);

    state.rafId = requestAnimationFrame(gameLoop);
  }

  function resetAll() {
    stopHarvestTimers();
    clearBeans();
    state.roundActive = false;
    state.inMaze = false;
    state.timeLeft = ROUND_SECONDS;
    state.basketCount = 0;
    state.basketValue = 0;
    state.truckCount = 0;
    state.truckValue = 0;
    phase1Container.classList.remove('is-hidden');
    phase2Container.classList.add('is-hidden');
    phaseBadge.textContent = '第一階段';
    phaseTitleText.textContent = '咖啡果實採收';
    stageOverlay.classList.remove('is-hidden');
    updateUI();
  }

  function renderMaze() {
    mazeGrid.innerHTML = '';
    for (let r = 0; r < MAZE_MAP.length; r++) {
      for (let c = 0; c < MAZE_MAP[r].length; c++) {
        const tile = MAZE_MAP[r][c];
        const cell = document.createElement('div');
        cell.className = 'maze-cell';
        const isPlayer = state.mazePos.r === r && state.mazePos.c === c;

        if (tile === 1 || tile === 2 || tile === 3) {
          cell.classList.add('maze-cell--wall');
          cell.innerHTML = tile === 1 ? ICONS.tree : tile === 2 ? ICONS.rock : ICONS.hill;
        } else if (tile === 'S') {
          cell.classList.add('maze-cell--start');
          cell.innerHTML = isPlayer ? ICONS.truck : ICONS.start;
        } else if (tile === 'G') {
          cell.classList.add('maze-cell--goal');
          cell.innerHTML = isPlayer ? ICONS.truck : ICONS.goal;
        } else if (isPlayer) {
          cell.innerHTML = ICONS.truck;
        }
        mazeGrid.appendChild(cell);
      }
    }
  }

  function moveTruckInMaze(dir) {
    if (!state.inMaze) return;
    let nr = state.mazePos.r;
    let nc = state.mazePos.c;
    if (dir === 'up') nr -= 1;
    if (dir === 'down') nr += 1;
    if (dir === 'left') nc -= 1;
    if (dir === 'right') nc += 1;

    if (nr < 0 || nr >= MAZE_MAP.length || nc < 0 || nc >= MAZE_MAP[0].length) return;
    const target = MAZE_MAP[nr][nc];
    if (target === 1 || target === 2 || target === 3) {
      notify('前方為障礙物，請繞道前進。');
      return;
    }

    state.mazePos = { r: nr, c: nc };
    renderMaze();

    if (target === 'G') {
      finishDelivery();
    }
  }

  function finishDelivery() {
    state.inMaze = false;
    const earned = Math.min(ROUND_EARN_CAP, state.truckValue);
    const total = window.CoffeeStore ? window.CoffeeStore.addBalance(earned) : earned;

    document.getElementById('modal-cargo-count').textContent = state.truckCount;
    document.getElementById('modal-earned').textContent = earned;
    document.getElementById('modal-total-balance').textContent = total;

    state.truckCount = 0;
    state.truckValue = 0;
    state.basketCount = 0;
    state.basketValue = 0;
    updateUI();

    settlementModal.classList.remove('is-hidden');
  }

  loadTruckBtn.addEventListener('click', () => {
    if (state.basketCount === 0 || state.truckCount >= TRUCK_CAPACITY) return;
    const space = TRUCK_CAPACITY - state.truckCount;
    const moveCount = Math.min(space, state.basketCount);
    const ratio = moveCount / state.basketCount;
    const moveValue = Math.round(state.basketValue * ratio);

    state.truckCount += moveCount;
    state.truckValue = Math.min(ROUND_EARN_CAP, state.truckValue + moveValue);
    state.basketCount -= moveCount;
    state.basketValue = Math.max(0, state.basketValue - moveValue);

    notify(`已裝載 ${moveCount} 顆果實上車。`);
    if (state.truckCount >= TRUCK_CAPACITY) {
      state.roundActive = false;
      stopHarvestTimers();
      notify('貨斗已滿，請點選「出發送往淡大店」。');
    }
    updateUI();
  });

  goMarketBtn.addEventListener('click', () => {
    if (state.truckCount <= 0) return;
    state.roundActive = false;
    stopHarvestTimers();
    state.inMaze = true;
    state.mazePos = { r: 0, c: 0 };

    phase1Container.classList.add('is-hidden');
    phase2Container.classList.remove('is-hidden');
    phaseBadge.textContent = '第二階段';
    phaseTitleText.textContent = '路線運送至淡大店';

    mazeCargoCount.textContent = state.truckCount;
    mazeCargoValue.textContent = Math.min(ROUND_EARN_CAP, state.truckValue);
    renderMaze();
  });

  harvestStage.addEventListener('pointermove', (e) => {
    if (!state.roundActive) return;
    const rect = harvestStage.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    state.basketXPercent = Math.min(92, Math.max(8, pct));
    playerBasket.style.left = `${state.basketXPercent}%`;
  });

  const leftBtn = document.getElementById('move-left-btn');
  const rightBtn = document.getElementById('move-right-btn');
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((evt) => {
    leftBtn.addEventListener(evt, () => { state.keys.left = false; });
    rightBtn.addEventListener(evt, () => { state.keys.right = false; });
  });
  leftBtn.addEventListener('pointerdown', () => { state.keys.left = true; });
  rightBtn.addEventListener('pointerdown', () => { state.keys.right = true; });

  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    btn.addEventListener('click', () => moveTruckInMaze(btn.dataset.dir));
  });

  window.addEventListener('keydown', (e) => {
    if (state.inMaze) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowUp') moveTruckInMaze('up');
      if (e.key === 'ArrowDown') moveTruckInMaze('down');
      if (e.key === 'ArrowLeft') moveTruckInMaze('left');
      if (e.key === 'ArrowRight') moveTruckInMaze('right');
      return;
    }

    if (state.roundActive) {
      if (e.key === 'ArrowLeft') state.keys.left = true;
      if (e.key === 'ArrowRight') state.keys.right = true;
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft') state.keys.left = false;
    if (e.key === 'ArrowRight') state.keys.right = false;
  });

  document.getElementById('start-round-btn').addEventListener('click', startNewRound);
  document.getElementById('overlay-start-btn').addEventListener('click', startNewRound);
  document.getElementById('reset-round-btn').addEventListener('click', resetAll);
  document.getElementById('modal-play-again').addEventListener('click', () => {
    settlementModal.classList.add('is-hidden');
    startNewRound();
  });

  updateUI();
})();
