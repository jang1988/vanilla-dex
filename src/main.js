import './style.css';
import { fetchPokemonList, fetchPokemonDetails, fetchEvolutionChain, fetchBatch } from './api.js';
import { createPokemonCard, createSkeletonCards, createModalContent, createCompareContent } from './ui.js';

// ──── DOM REFS ────────────────────────────────────────────────
const gallery      = document.getElementById('gallery');
const favGallery   = document.getElementById('favGallery');
const modal        = document.getElementById('modal');
const modalContent = document.getElementById('modalContent');
const searchInput  = document.getElementById('search');
const typeFilter   = document.getElementById('typeFilter');
const themeToggle  = document.getElementById('themeToggle');
const tabAll       = document.getElementById('tabAll');
const tabFav       = document.getElementById('tabFav');
const tabAllPanel  = document.getElementById('tabAllPanel');
const tabFavPanel  = document.getElementById('tabFavPanel');
const tabFavCount  = tabFav.querySelector('.tab-count');

// ──── STATE ───────────────────────────────────────────────────
let offset = 0;
const LIMIT = 20;
const TOTAL = 151;
let isLoading = false;
let allLoaded = false;
let activeTab = 'all'; // 'all' | 'fav'

const pokemonCache = new Map();
let favorites = new Set(JSON.parse(localStorage.getItem('favorites') || '[]'));
let compareSelection = [];

// ──── CACHE HELPERS ───────────────────────────────────────────
async function getPokemon(urlOrId) {
  const key = String(urlOrId);
  if (pokemonCache.has(key)) return pokemonCache.get(key);
  const data = await fetchPokemonDetails(urlOrId);
  pokemonCache.set(String(data.id), data);
  pokemonCache.set(data.name, data);
  return data;
}

// ──── LOAD POKEMON ────────────────────────────────────────────
async function loadPokemon() {
  if (isLoading || allLoaded) return;
  isLoading = true;

  const remaining = TOTAL - offset;
  if (remaining <= 0) { allLoaded = true; isLoading = false; return; }

  const batchSize = Math.min(LIMIT, remaining);

  const skeletonContainer = document.createElement('div');
  skeletonContainer.className = 'skeleton-batch';
  skeletonContainer.innerHTML = createSkeletonCards(batchSize);
  gallery.appendChild(skeletonContainer);

  try {
    const list = await fetchPokemonList(batchSize, offset);
    // Ограничиваем параллельность — максимум 6 одновременных запросов
    const detailedList = await fetchBatch(list, p => getPokemon(p.url), 6);

    const fragment = document.createDocumentFragment();
    detailedList.forEach(pokemon => {
      const div = document.createElement('div');
      div.innerHTML = createPokemonCard(pokemon, favorites.has(pokemon.id));
      const card = div.firstElementChild;
      // Восстанавливаем состояние сравнения сразу при создании карточки
      if (compareSelection.some(p => p.id === pokemon.id)) {
        card.classList.add('compare-selected');
        const cb = card.querySelector('.compare-checkbox');
        if (cb) cb.checked = true;
      }
      fragment.appendChild(card);
    });

    skeletonContainer.replaceWith(fragment);
    offset += batchSize;
    if (offset >= TOTAL) allLoaded = true;

    updateFavCount();
  } catch (err) {
    skeletonContainer.remove();
    console.error('Ошибка загрузки:', err);
  }

  isLoading = false;
}

loadPokemon();

// ──── INFINITE SCROLL ─────────────────────────────────────────
const sentinel = document.createElement('div');
sentinel.id = 'scroll-sentinel';
tabAllPanel.appendChild(sentinel);

const scrollObserver = new IntersectionObserver(
  (entries) => { if (entries[0].isIntersecting) loadPokemon(); },
  { rootMargin: '200px' }
);
scrollObserver.observe(sentinel);

// ──── TABS ────────────────────────────────────────────────────
tabAll.addEventListener('click', () => switchTab('all'));
tabFav.addEventListener('click', () => switchTab('fav'));

function switchTab(tab) {
  activeTab = tab;
  const isAll = tab === 'all';
  tabAll.classList.toggle('tab-active', isAll);
  tabFav.classList.toggle('tab-active', !isAll);
  tabAllPanel.classList.toggle('hidden', !isAll);
  tabFavPanel.classList.toggle('hidden', isAll);
  if (!isAll) renderFavoritesTab();
  // Применяем текущий фильтр к активной вкладке
  filterPokemon();
}

async function renderFavoritesTab() {
  if (favorites.size === 0) {
    favGallery.innerHTML = `
      <div class="empty-fav">
        <p class="empty-icon">💔</p>
        <p>Нет избранных покемонов</p>
        <p class="empty-hint">Нажми ♥ на карточке, чтобы добавить</p>
      </div>`;
    return;
  }

  // Показываем скелетоны пока грузятся некэшированные покемоны
  const uncached = [...favorites].filter(id => !pokemonCache.has(String(id)));
  if (uncached.length > 0) {
    favGallery.innerHTML = createSkeletonCards(uncached.length);
    await fetchBatch(uncached, id => getPokemon(id), 6);
  }

  const fragment = document.createDocumentFragment();
  favorites.forEach(id => {
    const pokemon = pokemonCache.get(String(id));
    if (!pokemon) return;
    const div = document.createElement('div');
    div.innerHTML = createPokemonCard(pokemon, true);
    const card = div.firstElementChild;
    if (compareSelection.some(p => p.id === pokemon.id)) {
      card.classList.add('compare-selected');
      const cb = card.querySelector('.compare-checkbox');
      if (cb) cb.checked = true;
    }
    fragment.appendChild(card);
  });

  favGallery.innerHTML = '';
  favGallery.appendChild(fragment);
  filterPokemon(); // применяем текущий фильтр
}

// ──── ПОИСК И ФИЛЬТР ─────────────────────────────────────────
let filterTimer;

function debounce(fn, delay) {
  return (...args) => {
    clearTimeout(filterTimer);
    filterTimer = setTimeout(() => fn(...args), delay);
  };
}

searchInput.addEventListener('input', debounce(filterPokemon, 150));
typeFilter.addEventListener('change', filterPokemon); // change не нужен debounce

// Кнопка сброса фильтров
const resetFiltersBtn = document.getElementById('resetFilters');
if (resetFiltersBtn) {
  resetFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    typeFilter.value = '';
    filterPokemon();
  });
}

function filterPokemon() {
  const name = searchInput.value.toLowerCase().trim();
  const type = typeFilter.value;
  const targetGallery = activeTab === 'all' ? '#gallery' : '#favGallery';

  requestAnimationFrame(() => {
    document.querySelectorAll(`${targetGallery} .pokemon-card`).forEach(card => {
      const cardName = card.querySelector('.card-name')?.textContent.toLowerCase() || '';
      const cardTypes = Array.from(card.querySelectorAll('.type-badge')).map(t => t.textContent.trim());
      const show = cardName.includes(name) && (!type || cardTypes.includes(type));
      card.style.display = show ? '' : 'none';
    });
  });
}

// ──── КЛИКИ (делегирование) ───────────────────────────────────
gallery.addEventListener('click', handleGalleryClick);
favGallery.addEventListener('click', handleGalleryClick);

async function handleGalleryClick(e) {
  if (e.target.closest('.favorite-btn')) {
    const btn = e.target.closest('.favorite-btn');
    toggleFavorite(Number(btn.dataset.id));
    return;
  }
  if (e.target.closest('.compare-label')) return;

  const card = e.target.closest('.pokemon-card');
  if (!card) return;
  openDetailModal(card.dataset.id);
}

// ──── FAVORITES ───────────────────────────────────────────────
function toggleFavorite(id) {
  if (favorites.has(id)) {
    favorites.delete(id);
  } else {
    favorites.add(id);
  }
  localStorage.setItem('favorites', JSON.stringify([...favorites]));

  // Обновляем все кнопки с этим id (в обеих галереях)
  document.querySelectorAll(`.favorite-btn[data-id="${id}"]`).forEach(b => {
    b.classList.toggle('is-fav', favorites.has(id));
  });

  updateFavCount();

  // Если удалили из избранного и мы на вкладке избранного — перерендерить
  if (activeTab === 'fav' && !favorites.has(id)) {
    renderFavoritesTab();
  }
}

function updateFavCount() {
  tabFavCount.textContent = favorites.size || '';
}

// ──── COMPARE ─────────────────────────────────────────────────
gallery.addEventListener('change', handleCompareChange);
favGallery.addEventListener('change', handleCompareChange);

async function handleCompareChange(e) {
  const cb = e.target.closest('.compare-checkbox');
  if (!cb) return;

  const id = cb.dataset.id;
  if (cb.checked) {
    if (compareSelection.length >= 2) { cb.checked = false; return; }
    const pokemon = await getPokemon(id);
    compareSelection.push(pokemon);
    cb.closest('.pokemon-card')?.classList.add('compare-selected');
  } else {
    compareSelection = compareSelection.filter(p => String(p.id) !== String(id));
    cb.closest('.pokemon-card')?.classList.remove('compare-selected');
  }

  updateCompareBar();
  if (compareSelection.length === 2) openCompareModal();
}

function updateCompareBar() {
  let bar = document.getElementById('compareBar');
  if (compareSelection.length === 0) { bar?.remove(); return; }
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'compareBar';
    document.body.appendChild(bar);
  }
  const names = compareSelection.map(p => `<b>${p.name}</b>`).join(' vs ');
  bar.innerHTML = `
    <span>⚖️ ${names}${compareSelection.length < 2 ? ' — выбери ещё одного' : ''}</span>
    <div class="bar-actions">
      ${compareSelection.length === 2 ? `<button id="showCompare" class="bar-btn primary">Сравнить</button>` : ''}
      <button id="clearCompare" class="bar-btn">✕</button>
    </div>
  `;
  document.getElementById('clearCompare')?.addEventListener('click', resetCompare);
  document.getElementById('showCompare')?.addEventListener('click', openCompareModal);
}

function openCompareModal() {
  if (compareSelection.length < 2) return;
  showModal(createCompareContent(compareSelection[0], compareSelection[1]));
  requestAnimationFrame(() => {
    const bars = document.querySelectorAll('.csr-fill');
    bars.forEach(bar => bar.style.setProperty('--target-w', (bar.dataset.w || '0') + '%'));
    requestAnimationFrame(() => bars.forEach(bar => bar.classList.add('animate-bar')));
  });
}

function resetCompare() {
  compareSelection = [];
  document.querySelectorAll('.compare-checkbox').forEach(cb => {
    cb.checked = false;
    cb.closest('.pokemon-card')?.classList.remove('compare-selected');
  });
  document.getElementById('compareBar')?.remove();
}

// ──── MODAL ───────────────────────────────────────────────────
function showModal(html) {
  // Сохраняем кнопку закрытия — она объявлена в HTML вне modalContent
  modal.classList.remove('hidden');
  modalContent.innerHTML = html;
}

function closeModal() {
  modal.classList.add('hidden');
}

// Кнопка закрытия — делегируем на modal, а не на удаляемый closeModal
modal.addEventListener('click', e => {
  if (e.target === modal || e.target.id === 'closeModal') closeModal();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ──── MODAL DETAIL ────────────────────────────────────────────
async function openDetailModal(id) {
  showModal(`<div class="modal-loading">${createSkeletonCards(1)}</div>`);

  try {
    const pokemon = await getPokemon(id);
    const evoChain = await fetchEvolutionChain(pokemon.species.url); // кэшируется в api.js
    showModal(createModalContent(pokemon, evoChain));
    requestAnimationFrame(() => {
      const bars = document.querySelectorAll('.stat-bar-fill');
      bars.forEach(bar => bar.style.setProperty('--target-w', (bar.dataset.val || '0') + '%'));
      requestAnimationFrame(() => bars.forEach(bar => bar.classList.add('animate-bar')));
    });
  } catch {
    showModal(`<p style="padding:2rem;text-align:center">Ошибка загрузки 😢</p>`);
  }
}

// ──── DARK MODE ───────────────────────────────────────────────
function applyTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  themeToggle.textContent = dark ? '☀️' : '🌙';
}

applyTheme(localStorage.getItem('theme') === 'dark');

themeToggle.addEventListener('click', () => {
  const isDark = !document.documentElement.classList.contains('dark');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  applyTheme(isDark);
});

// ──── INIT ────────────────────────────────────────────────────
updateFavCount();