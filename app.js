
'use strict';

/* =========================================
   НАСТРОЙКИ ПРОЕКТА
========================================= */

const CONFIG = {
  repository: 'vibecodingman/new-year-tree.github.io',
  toysUrl: './toys.json',
  messagesUrl: './messages.json',
  refreshInterval: 30000
};

const BRANCHES = [
  {
    id: 1,
    title: '🌟 Верхушка мечтателей',
    shortTitle: 'Мечтатели',
    description: 'Место для планов, надежд и больших мечтаний.'
  },
  {
    id: 2,
    title: '💻 Уголок фронтенда',
    shortTitle: 'Фронтенд',
    description: 'Для тех, кто создаёт красоту из кода.'
  },
  {
    id: 3,
    title: '⚙️ Берлога бэкенда',
    shortTitle: 'Бэкенд',
    description: 'Техническое сердце нашей ёлки.'
  },
  {
    id: 4,
    title: '☕ Ламповый чилл',
    shortTitle: 'Чилл',
    description: 'Уютное место для отдыха и общения.'
  },
  {
    id: 5,
    title: '🎁 Подарки и тосты',
    shortTitle: 'Подарки',
    description: 'Пожелания, поздравления и новогоднее настроение.'
  }
];

const TOY_TYPES = {
  'red-ball': {
    emoji: '🔴',
    name: 'Рубиновый шар'
  },
  'gold-ball': {
    emoji: '🟡',
    name: 'Золотой шар'
  },
  'blue-ball': {
    emoji: '🔵',
    name: 'Сапфировый шар'
  },
  star: {
    emoji: '⭐',
    name: 'Звезда'
  },
  gingerbread: {
    emoji: '🍪',
    name: 'Пряник'
  },
  candy: {
    emoji: '🍬',
    name: 'Леденец'
  }
};

let toys = [];
let messages = [];
let currentBranch = null;
let selectedToyType = 'red-ball';
let selectedPosition = { x: 50, y: 50 };
let popupTimer = null;
let refreshTimer = null;

let audioContext = null;
let masterGain = null;
let musicTimer = null;
let musicStep = 0;
let nextNoteTime = 0;
let soundEnabled = false;


/* =========================================
   ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
========================================= */

const $ = (id) => document.getElementById(id);

function safeText(value, fallback = '') {
  if (value === undefined || value === null) return fallback;
  return String(value);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function getBranch(branchId) {
  return BRANCHES.find(branch => branch.id === Number(branchId))
    || BRANCHES[0];
}

function getToyType(type) {
  return TOY_TYPES[type] || TOY_TYPES['red-ball'];
}

function showToast(message) {
  const toast = $('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add('visible');

  clearTimeout(showToast.timer);

  showToast.timer = setTimeout(() => {
    toast.classList.remove('visible');
  }, 3500);
}

function formatDate(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString('ru-RU');
}

async function loadJson(url) {
  const separator = url.includes('?') ? '&' : '?';

  const response = await fetch(
    `${url}${separator}v=${Date.now()}`,
    { cache: 'no-store' }
  );

  if (!response.ok) {
    throw new Error(`Не удалось загрузить ${url}: ${response.status}`);
  }

  const data = await response.json();

  return Array.isArray(data) ? data : [];
}


/* =========================================
   ЗАГРУЗКА ДАННЫХ
========================================= */

async function loadData() {
  try {
    const [loadedToys, loadedMessages] = await Promise.all([
      loadJson(CONFIG.toysUrl),
      loadJson(CONFIG.messagesUrl)
    ]);

    toys = loadedToys;
    messages = loadedMessages;

    renderTree();
    updateStatistics();

    if (currentBranch !== null) {
      renderBranch(currentBranch);
    }

  } catch (error) {
    console.error('Ошибка загрузки данных:', error);
    showToast('Не удалось загрузить данные. Попробуй обновить страницу.');
  }
}


/* =========================================
   СТАТИСТИКА
========================================= */

function updateStatistics() {
  if ($('toyTotal')) {
    $('toyTotal').textContent = toys.length;
  }

  if ($('messageTotal')) {
    $('messageTotal').textContent = messages.length;
  }

  if (currentBranch !== null) {
    const count = toys.filter(
      toy => Number(toy.branch) === currentBranch
    ).length;

    if ($('branchToyCount')) {
      $('branchToyCount').textContent = `${count} игрушек`;
    }
  }
}


/* =========================================
   ГЛАВНАЯ ЁЛКА
========================================= */

function renderTree() {
  const container = $('mainOrnaments');
  const pinsContainer = $('branchPins');

  if (!container || !pinsContainer) return;

  container.replaceChildren();
  pinsContainer.replaceChildren();

  // Все игрушки из toys.json отображаются на общей ёлке.
  toys.forEach((toy, index) => {
    const type = getToyType(toy.type);

    const ornament = document.createElement('button');

    ornament.type = 'button';
    ornament.className = `main-ornament toy-${toy.type || 'red-ball'}`;
    ornament.textContent = type.emoji;
    ornament.title = safeText(toy.text, type.name);
    ornament.setAttribute(
      'aria-label',
      `${type.name}: ${safeText(toy.text, 'Пожелание')}`
    );

    const x = clamp(Number(toy.x) || 50, 8, 92);
    const y = clamp(Number(toy.y) || 50, 20, 85);

    ornament.style.left = `${x}%`;
    ornament.style.top = `${y}%`;

    ornament.style.animationDelay = `${(index % 10) * 0.12}s`;

    ornament.addEventListener('click', (event) => {
      event.stopPropagation();
      showWish(toy);
    });

    container.appendChild(ornament);
  });

  // Пять интерактивных веток.
  const positions = [
    { left: 50, top: 16 },
    { left: 28, top: 34 },
    { left: 72, top: 34 },
    { left: 35, top: 58 },
    { left: 65, top: 58 }
  ];

  BRANCHES.forEach((branch, index) => {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'branch-pin';
    button.textContent = branch.title.split(' ')[0];
    button.title = branch.title;
    button.setAttribute('aria-label', `Открыть: ${branch.title}`);

    button.style.left = `${positions[index].left}%`;
    button.style.top = `${positions[index].top}%`;

    button.addEventListener('click', () => {
      openBranch(branch.id);
    });

    pinsContainer.appendChild(button);
  });
}


/* =========================================
   ПОЖЕЛАНИЯ ИГРУШЕК
========================================= */

function showWish(toy) {
  const popup = $('wishPopup');
  const content = $('wishPopupContent');

  if (!popup || !content) return;

  const type = getToyType(toy.type);
  const branch = getBranch(toy.branch);

  content.replaceChildren();

  const emoji = document.createElement('div');
  emoji.className = 'wish-emoji';
  emoji.textContent = type.emoji;

  const title = document.createElement('h3');
  title.textContent = type.name;

  const wish = document.createElement('p');
  wish.textContent = safeText(toy.text, 'С Новым годом!');

  const author = document.createElement('div');
  author.className = 'wish-author';
  author.textContent = `Автор: ${safeText(toy.author, 'Аноним')}`;

  const branchName = document.createElement('div');
  branchName.className = 'wish-branch';
  branchName.textContent = branch.title;

  content.append(emoji, title, wish, author, branchName);

  popup.classList.add('visible');

  clearTimeout(popupTimer);

  popupTimer = setTimeout(() => {
    popup.classList.remove('visible');
  }, 7000);
}

function closeWishPopup() {
  const popup = $('wishPopup');

  if (popup) {
    popup.classList.remove('visible');
  }

  clearTimeout(popupTimer);
}


/* =========================================
   ПЕРЕКЛЮЧЕНИЕ ВЕТОК
========================================= */

function openBranch(branchId) {
  currentBranch = Number(branchId);

  const mainView = $('mainView');
  const branchView = $('branchView');

  if (mainView) mainView.hidden = true;
  if (branchView) branchView.hidden = false;

  renderBranch(currentBranch);

  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
}

function backToTree() {
  currentBranch = null;

  if ($('branchView')) $('branchView').hidden = true;
  if ($('mainView')) $('mainView').hidden = false;

  renderTree();
  updateStatistics();

  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
}


/* =========================================
   СОДЕРЖИМОЕ ВЕТКИ
========================================= */

function renderBranch(branchId) {
  const branch = getBranch(branchId);

  if ($('currentBranchTitle')) {
    $('currentBranchTitle').textContent = branch.title;
  }

  renderBranchToys(branchId);
  renderMessages(branchId);
  updateStatistics();
}

function renderBranchToys(branchId) {
  const container = $('ornamentsContainer');

  if (!container) return;

  container.replaceChildren();

  const branchToys = toys.filter(
    toy => Number(toy.branch) === Number(branchId)
  );

  const instruction = $('stageInstruction');

  if (instruction) {
    instruction.style.display = branchToys.length ? 'none' : '';
  }

  branchToys.forEach((toy, index) => {
    const type = getToyType(toy.type);

    const ornament = document.createElement('button');

    ornament.type = 'button';
    ornament.className = `ornament toy-${toy.type || 'red-ball'}`;
    ornament.textContent = type.emoji;
    ornament.title = safeText(toy.text, type.name);

    const x = clamp(Number(toy.x) || 50, 8, 92);
    const y = clamp(Number(toy.y) || 50, 20, 85);

    ornament.style.left = `${x}%`;
    ornament.style.top = `${y}%`;
    ornament.style.animationDelay = `${(index % 8) * 0.15}s`;

    ornament.addEventListener('click', (event) => {
      event.stopPropagation();
      showWish(toy);
    });

    container.appendChild(ornament);
  });
}


/* =========================================
   ЧАТ ВЕТОК
========================================= */

function renderMessages(branchId) {
  const container = $('chatMessages');

  if (!container) return;

  container.replaceChildren();

  const branchMessages = messages.filter(
    message => Number(message.branch) === Number(branchId)
  );

  if (!branchMessages.length) {
    const empty = document.createElement('div');

    empty.className = 'chat-empty';
    empty.textContent = 'Здесь пока тихо. Напиши первое сообщение!';

    container.appendChild(empty);
    return;
  }

  branchMessages.forEach(message => {
    const item = document.createElement('article');
    item.className = 'chat-message';

    const header = document.createElement('div');
    header.className = 'chat-message-header';

    const author = document.createElement('strong');
    author.textContent = safeText(message.author, 'Аноним');

    const time = document.createElement('time');
    time.textContent = safeText(message.time, '');

    header.append(author, time);

    const body = document.createElement('p');
    body.textContent = safeText(message.text);

    item.append(header, body);
    container.appendChild(item);
  });

  container.scrollTop = container.scrollHeight;
}


/* =========================================
   СОЗДАНИЕ GITHUB ISSUE
========================================= */

function createIssue(title, data) {
  const body = [
    'Новогодняя публикация',
    '',
    '```json',
    JSON.stringify(data, null, 2),
    '```'
  ].join('\n');

  const url = new URL(
    `https://github.com/${CONFIG.repository}/issues/new`
  );

  url.searchParams.set('title', title);
  url.searchParams.set('body', body);

  return url.toString();
}


/* =========================================
   ДОБАВЛЕНИЕ ИГРУШКИ
========================================= */

function openAddModal(position) {
  if (!currentBranch) return;

  selectedPosition = position || { x: 50, y: 50 };

  selectedToyType = 'red-ball';

  document.querySelectorAll('.toy-option').forEach(button => {
    button.classList.toggle(
      'active',
      button.dataset.type === selectedToyType
    );
  });

  if ($('wishText')) {
    $('wishText').value = '';
  }

  const modal = $('addModal');

  if (modal) {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }
}

function closeAddModal() {
  const modal = $('addModal');

  if (modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }
}

function selectToyType(type) {
  if (!TOY_TYPES[type]) return;

  selectedToyType = type;

  document.querySelectorAll('.toy-option').forEach(button => {
    button.classList.toggle(
      'active',
      button.dataset.type === type
    );
  });
}

function submitToy() {
  if (!currentBranch) return;

  const wish = safeText($('wishText')?.value).trim();

  if (!wish) {
    showToast('Сначала напиши пожелание!');
    $('wishText')?.focus();
    return;
  }

  const data = {
    branch: currentBranch,
    x: Math.round(clamp(selectedPosition.x, 8, 92)),
    y: Math.round(clamp(selectedPosition.y, 20, 85)),
    type: selectedToyType,
    text: wish
  };

  const issueUrl = createIssue('Add Toy — Новогодняя игрушка', data);

  closeAddModal();

  showToast('Открой GitHub и подтверди публикацию игрушки.');

  window.open(issueUrl, '_blank', 'noopener,noreferrer');
}


/* =========================================
   ДОБАВЛЕНИЕ СООБЩЕНИЯ
========================================= */

function submitMessage() {
  if (!currentBranch) return;

  const input = $('chatInput');
  if (!input) return;

  const message = input.value.trim();

  if (!message) {
    showToast('Напиши что-нибудь перед отправкой.');
    input.focus();
    return;
  }

  if (message.length > 200) {
    showToast('Сообщение слишком длинное.');
    return;
  }

  const data = {
    branch: currentBranch,
    text: message
  };

  const issueUrl = createIssue('Add Msg — Новогоднее сообщение', data);

  input.value = '';

  showToast('Открой GitHub и подтверди отправку сообщения.');

  window.open(issueUrl, '_blank', 'noopener,noreferrer');
}


/* =========================================
   СНЕГОПАД
========================================= */

function createSnow() {
  const container = $('snowLayer');

  if (!container) return;

  container.replaceChildren();

  const amount = window.innerWidth < 600 ? 35 : 65;

  for (let i = 0; i < amount; i++) {
    const snowflake = document.createElement('span');

    snowflake.className = 'snowflake';
    snowflake.textContent = Math.random() > 0.7 ? '✦' : '•';

    snowflake.style.left = `${Math.random() * 100}%`;
    snowflake.style.opacity = `${0.2 + Math.random() * 0.65}`;
    snowflake.style.fontSize = `${3 + Math.random() * 8}px`;
    snowflake.style.animationDuration = `${8 + Math.random() * 15}s`;
    snowflake.style.animationDelay = `${-Math.random() * 20}s`;

    container.appendChild(snowflake);
  }
}


/* =========================================
   ОРИГИНАЛЬНАЯ НОВОГОДНЯЯ МЕЛОДИЯ
========================================= */

// Последовательность нот оригинальной мелодии.
// Частоты указаны в герцах.

const melody = [
  523.25, 659.25, 783.99, 659.25,
  587.33, 698.46, 880.00, 698.46,

  523.25, 659.25, 783.99, 1046.50,
  880.00, 783.99, 659.25, 587.33,

  523.25, 587.33, 659.25, 783.99,
  698.46, 659.25, 587.33, 523.25
];

function playMusicNote(frequency, time, duration, volume = 0.055) {
  if (!audioContext || !masterGain) return;

  const oscillator = audioContext.createOscillator();
  const noteGain = audioContext.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, time);

  noteGain.gain.setValueAtTime(0.0001, time);
  noteGain.gain.exponentialRampToValueAtTime(
    volume,
    time + 0.035
  );
  noteGain.gain.exponentialRampToValueAtTime(
    0.0001,
    time + duration
  );

  oscillator.connect(noteGain);
  noteGain.connect(masterGain);

  oscillator.start(time);
  oscillator.stop(time + duration + 0.04);

  oscillator.addEventListener('ended', () => {
    oscillator.disconnect();
    noteGain.disconnect();
  }, { once: true });
}

function scheduleMusic() {
  if (!audioContext || !masterGain) return;

  while (nextNoteTime < audioContext.currentTime + 0.15) {
    const note = melody[musicStep % melody.length];

    // Основная мелодия — мягкие колокольчики.
    playMusicNote(note, nextNoteTime, 0.38, 0.065);

    // Низкий аккомпанемент.
    if (musicStep % 4 === 0) {
      playMusicNote(note / 2, nextNoteTime, 0.65, 0.025);
    }

    // Дополнительная высокая нота для праздничного звучания.
    if (musicStep % 8 === 4) {
      playMusicNote(
        note * 2,
        nextNoteTime,
        0.22,
        0.012
      );
    }

    nextNoteTime += 0.42;
    musicStep++;
  }
}

async function startAmbientSound() {
  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    showToast('Звуки не поддерживаются этим браузером.');
    return false;
  }

  try {
    if (!audioContext) {
      audioContext = new AudioContextClass();

      masterGain = audioContext.createGain();
      masterGain.gain.value = 0.7;

      masterGain.connect(audioContext.destination);
    }

    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }

    if (musicTimer) {
      return true;
    }

    musicStep = 0;
    nextNoteTime = audioContext.currentTime + 0.05;

    // Запускаем планировщик мелодии.
    scheduleMusic();

    musicTimer = setInterval(scheduleMusic, 80);

    return true;

  } catch (error) {
    console.error('Ошибка запуска музыки:', error);
    showToast('Не удалось включить музыку.');
    return false;
  }
}

function stopAmbientSound() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }

  if (masterGain && audioContext) {
    masterGain.gain.setTargetAtTime(
      0.0001,
      audioContext.currentTime,
      0.15
    );
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;

  if (soundEnabled) {
    startAmbientSound().then(started => {
      if (!started) {
        soundEnabled = false;
        updateSoundButton();
      }
    });
  } else {
    stopAmbientSound();
  }

  updateSoundButton();
}

function updateSoundButton() {
  const button = $('soundToggle');
  const icon = $('soundIcon');
  const label = $('soundLabel');

  if (button) {
    button.setAttribute(
      'aria-label',
      soundEnabled ? 'Выключить музыку' : 'Включить музыку'
    );
  }

  if (icon) {
    icon.textContent = soundEnabled ? '♫' : '♪';
  }

  if (label) {
    label.textContent = soundEnabled
      ? 'Музыка включена'
      : 'Музыка выключена';
  }
}


/* =========================================
   ОБРАБОТЧИКИ СОБЫТИЙ
========================================= */

function setupEvents() {
  $('homeBrand')?.addEventListener('click', event => {
    event.preventDefault();
    backToTree();
  });

  $('backToTree')?.addEventListener('click', backToTree);

  $('soundToggle')?.addEventListener('click', toggleSound);

  $('closeWishPopup')?.addEventListener('click', closeWishPopup);

  $('cancelModal')?.addEventListener('click', closeAddModal);
  $('cancelModalBottom')?.addEventListener('click', closeAddModal);
  $('modalBackdrop')?.addEventListener('click', closeAddModal);

  $('confirmToy')?.addEventListener('click', submitToy);

  $('toySelector')?.addEventListener('click', event => {
    const button = event.target.closest('.toy-option');

    if (!button) return;

    selectToyType(button.dataset.type);
  });

  $('sendChatBtn')?.addEventListener('click', submitMessage);

  $('chatInput')?.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitMessage();
    }
  });

  $('wishText')?.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitToy();
    }
  });

  // Нажатие на сцену комнаты выбирает место для игрушки.
  $('branchStage')?.addEventListener('click', event => {
    if (!currentBranch) return;

    if (event.target.closest('.ornament')) return;

    const stage = $('branchStage');
    const rect = stage.getBoundingClientRect();

    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    openAddModal({
      x: clamp(x, 8, 92),
      y: clamp(y, 20, 85)
    });
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      closeAddModal();
      closeWishPopup();
    }
  });
}


/* =========================================
   ЗАПУСК ПРИЛОЖЕНИЯ
========================================= */

async function initApp() {
  setupEvents();
  createSnow();

  await loadData();

  clearInterval(refreshTimer);

  refreshTimer = setInterval(() => {
    loadData();
  }, CONFIG.refreshInterval);
}

document.addEventListener('DOMContentLoaded', initApp);
