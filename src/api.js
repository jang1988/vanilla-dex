const BASE_URL = 'https://pokeapi.co/api/v2';

// ──── EVOLUTION CACHE ─────────────────────────────────────────
const evolutionCache = new Map();

export async function fetchPokemonList(limit = 20, offset = 0) {
  const res = await fetch(`${BASE_URL}/pokemon?limit=${limit}&offset=${offset}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return data.results;
}

export async function fetchPokemonDetails(urlOrId) {
  const url = typeof urlOrId === 'string' && urlOrId.startsWith('http')
    ? urlOrId
    : `${BASE_URL}/pokemon/${urlOrId}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchEvolutionChain(speciesUrl) {
  if (evolutionCache.has(speciesUrl)) return evolutionCache.get(speciesUrl);

  const speciesRes = await fetch(speciesUrl);
  if (!speciesRes.ok) throw new Error(`HTTP ${speciesRes.status}`);
  const speciesData = await speciesRes.json();

  const evoRes = await fetch(speciesData.evolution_chain.url);
  if (!evoRes.ok) throw new Error(`HTTP ${evoRes.status}`);
  const evoData = await evoRes.json();

  evolutionCache.set(speciesUrl, evoData.chain);
  return evoData.chain;
}

// ──── BATCH FETCH с ограничением параллельности ───────────────
export async function fetchBatch(items, fetcher, concurrency = 6) {
  const results = [];
  for (let i = 0; i < items.length; i += concurrency) {
    const chunk = items.slice(i, i + concurrency);
    const chunkResults = await Promise.all(chunk.map(fetcher));
    results.push(...chunkResults);
  }
  return results;
}