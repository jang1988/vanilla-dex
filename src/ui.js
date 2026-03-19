export const typeColors = {
  fire:     { bg: '#FF9741', text: '#fff', light: '#FFE4C0' },
  water:    { bg: '#4FC1E8', text: '#fff', light: '#DDEEFF' },
  grass:    { bg: '#5DC24A', text: '#fff', light: '#D9F2D0' },
  electric: { bg: '#F7D02C', text: '#333', light: '#FFF9C4' },
  poison:   { bg: '#B567CE', text: '#fff', light: '#EDD9F7' },
  ground:   { bg: '#C88B4A', text: '#fff', light: '#F5E6D0' },
  flying:   { bg: '#89AAE3', text: '#fff', light: '#DCE8FF' },
  bug:      { bg: '#83C300', text: '#fff', light: '#E5F5C0' },
  psychic:  { bg: '#F95587', text: '#fff', light: '#FFD6E4' },
  rock:     { bg: '#8E8EA2', text: '#fff', light: '#E0E0EC' },
  ghost:    { bg: '#5269AC', text: '#fff', light: '#D8DFFF' },
  ice:      { bg: '#76D8D8', text: '#fff', light: '#D8F8F8' },
  dragon:   { bg: '#6A5DF7', text: '#fff', light: '#E0DEFF' },
  dark:     { bg: '#4A4A72', text: '#fff', light: '#D0D0E8' },
  steel:    { bg: '#95A3B3', text: '#fff', light: '#E4E8EF' },
  fairy:    { bg: '#F9A8C9', text: '#333', light: '#FFE6F3' },
  normal:   { bg: '#9DA0AA', text: '#fff', light: '#E8E9EC' },
  fighting: { bg: '#CE4069', text: '#fff', light: '#FFD6DF' },
};

export function getTypeColor(type) {
  return typeColors[type] || typeColors.normal;
}

// ──── SKELETON ────────────────────────────────────────────────
export function createSkeletonCards(count = 20) {
  return Array.from({ length: count }, () => `
    <div class="pokemon-card skeleton-card">
      <div class="sk sk-img"></div>
      <div class="sk sk-title"></div>
      <div class="sk sk-sub"></div>
      <div class="sk-types">
        <div class="sk sk-badge"></div>
        <div class="sk sk-badge"></div>
      </div>
    </div>
  `).join('');
}

// ──── POKEMON CARD ────────────────────────────────────────────
export function createPokemonCard(pokemon, isFav = false) {
  const primaryType = pokemon.types[0].type.name;
  const color = getTypeColor(primaryType);
  const imgUrl = pokemon.sprites.other['official-artwork'].front_default
    || pokemon.sprites.front_default
    || '';
  return `
    <div class="pokemon-card" data-id="${pokemon.id}" style="--card-bg:${color.bg};--card-light:${color.light};--card-text:${color.text}">
      <label class="compare-label" title="Сравнить">
        <input type="checkbox" class="compare-checkbox" data-id="${pokemon.id}"/>
        <span class="compare-icon">⚖️</span>
      </label>
      <button class="favorite-btn ${isFav ? 'is-fav' : ''}" data-id="${pokemon.id}" aria-label="В избранное">♥</button>
      <div class="card-img-wrap">
        <img class="card-img" src="${imgUrl}" alt="${pokemon.name}" loading="lazy" />
      </div>
      <div class="card-body">
        <p class="card-num">#${pokemon.id.toString().padStart(3,'0')}</p>
        <h3 class="card-name">${pokemon.name}</h3>
        <div class="card-types">
          ${pokemon.types.map(t => `<span class="type-badge" style="background:${getTypeColor(t.type.name).bg};color:${getTypeColor(t.type.name).text}">${t.type.name}</span>`).join('')}
        </div>
      </div>
    </div>
  `;
}

// ──── MODAL DETAIL ────────────────────────────────────────────
export function createModalContent(pokemon, evolutionChain) {
  const primaryType = pokemon.types[0].type.name;
  const color = getTypeColor(primaryType);
  const imgUrl = pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default || '';
  const statMax = 255;
  const statEmoji = { hp:'❤️', attack:'⚔️', defense:'🛡️', 'special-attack':'✨', 'special-defense':'💫', speed:'⚡' };

  return `
    <div class="modal-detail">
      <div class="modal-header" style="background:${color.light}">
        <img class="modal-img" src="${imgUrl}" alt="${pokemon.name}" />
        <div class="modal-title-block">
          <p class="modal-num">#${pokemon.id.toString().padStart(3,'0')}</p>
          <h2 class="modal-name">${pokemon.name}</h2>
          <div class="modal-types">
            ${pokemon.types.map(t => `<span class="type-badge lg" style="background:${getTypeColor(t.type.name).bg};color:${getTypeColor(t.type.name).text}">${t.type.name}</span>`).join('')}
          </div>
          <div class="modal-meta">
            <span>📏 ${(pokemon.height / 10).toFixed(1)} m</span>
            <span>⚖️ ${(pokemon.weight / 10).toFixed(1)} kg</span>
          </div>
        </div>
      </div>

      <div class="modal-section">
        <h3 class="section-title">Базовые статы</h3>
        ${pokemon.stats.map(s => `
          <div class="stat-row">
            <span class="stat-icon">${statEmoji[s.stat.name] || '📊'}</span>
            <span class="stat-name">${s.stat.name}</span>
            <span class="stat-val">${s.base_stat}</span>
            <div class="stat-bar-track">
              <div class="stat-bar-fill" style="background:${color.bg}" data-val="${Math.round(s.base_stat / statMax * 100)}"></div>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="modal-section">
        <h3 class="section-title">Способности</h3>
        <div class="abilities-list">
          ${pokemon.abilities.map(a => `
            <span class="ability-pill ${a.is_hidden ? 'hidden-ability' : ''}">${a.ability.name}${a.is_hidden ? ' 🔒' : ''}</span>
          `).join('')}
        </div>
      </div>

      <div class="modal-section">
        <h3 class="section-title">Эволюция</h3>
        <div class="evo-chain">
          ${getEvolutionImages(evolutionChain)}
        </div>
      </div>
    </div>
  `;
}

// ──── COMPARE MODAL ───────────────────────────────────────────
export function createCompareContent(p1, p2) {
  const stats = ['hp','attack','defense','special-attack','special-defense','speed'];
  const statEmoji = { hp:'❤️', attack:'⚔️', defense:'🛡️', 'special-attack':'✨', 'special-defense':'💫', speed:'⚡' };
  const c1 = getTypeColor(p1.types[0].type.name);
  const c2 = getTypeColor(p2.types[0].type.name);

  const getVal = (p, stat) => (p.stats.find(s => s.stat.name === stat) || {}).base_stat || 0;
  const total1 = stats.reduce((s, k) => s + getVal(p1, k), 0);
  const total2 = stats.reduce((s, k) => s + getVal(p2, k), 0);

  return `
    <div class="compare-wrap">
      <h2 class="compare-title">Сравнение</h2>

      <div class="compare-heads">
        <div class="compare-head" style="--hc:${c1.light}">
          <img src="${p1.sprites.other['official-artwork'].front_default || p1.sprites.front_default}" alt="${p1.name}" />
          <p class="compare-head-num">#${p1.id.toString().padStart(3,'0')}</p>
          <p class="compare-head-name">${p1.name}</p>
        </div>
        <div class="compare-vs">VS</div>
        <div class="compare-head" style="--hc:${c2.light}">
          <img src="${p2.sprites.other['official-artwork'].front_default || p2.sprites.front_default}" alt="${p2.name}" />
          <p class="compare-head-num">#${p2.id.toString().padStart(3,'0')}</p>
          <p class="compare-head-name">${p2.name}</p>
        </div>
      </div>

      <div class="compare-stats">
        ${stats.map(stat => {
          const v1 = getVal(p1, stat), v2 = getVal(p2, stat);
          const max = Math.max(v1, v2, 1);
          const win1 = v1 > v2, win2 = v2 > v1;
          return `
            <div class="compare-stat-row">
              <span class="csr-val ${win1 ? 'winner' : ''}" style="${win1 ? `color:${c1.bg}` : ''}">${v1}</span>
              <div class="csr-bars">
                <div class="csr-bar left">
                  <div class="csr-fill" style="background:${c1.bg}" data-w="${Math.round(v1/max*100)}"></div>
                </div>
                <span class="csr-label">${statEmoji[stat]} ${stat}</span>
                <div class="csr-bar right">
                  <div class="csr-fill" style="background:${c2.bg}" data-w="${Math.round(v2/max*100)}"></div>
                </div>
              </div>
              <span class="csr-val ${win2 ? 'winner' : ''}" style="${win2 ? `color:${c2.bg}` : ''}">${v2}</span>
            </div>
          `;
        }).join('')}
      </div>

      <div class="compare-total">
        <span class="${total1 > total2 ? 'total-win' : ''}" style="${total1>total2?`color:${c1.bg}`:''}">Сумма: ${total1}</span>
        <span class="total-label">Итог</span>
        <span class="${total2 > total1 ? 'total-win' : ''}" style="${total2>total1?`color:${c2.bg}`:''}">Сумма: ${total2}</span>
      </div>
    </div>
  `;
}

// ──── EVOLUTION HELPERS ───────────────────────────────────────
function getEvolutionImages(chain) {
  const evolutions = [];
  function traverse(node) {
    const id = getIdFromUrl(node.species.url);
    evolutions.push(`
      <div class="evo-item">
        <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png"
             onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png'"
             alt="${node.species.name}" loading="lazy" />
        <span>${node.species.name}</span>
      </div>
    `);
    if (node.evolves_to.length) {
      evolutions.push(`<span class="evo-arrow">→</span>`);
      traverse(node.evolves_to[0]);
    }
  }
  traverse(chain);
  return evolutions.join('');
}

function getIdFromUrl(url) {
  const parts = url.split('/');
  return parts[parts.length - 2];
}