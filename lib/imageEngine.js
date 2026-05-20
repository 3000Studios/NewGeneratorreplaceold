// Free CC images via LoremFlickr (no API key). Deterministic via 'lock' seed.
export function imageUrl(query, width = 1600, height = 900, seed) {
  const q = encodeURIComponent((query || 'business').replace(/\s+/g, ','));
  const lock = seed || Math.floor(Math.random() * 100000);
  return `https://loremflickr.com/${width}/${height}/${q}?lock=${lock}`;
}

export function avatarUrl(seed) {
  return `https://i.pravatar.cc/200?u=${encodeURIComponent(seed || Math.random())}`;
}
