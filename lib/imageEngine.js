// Free image engine. Two tiers:
// 1) Pollinations.ai — free AI image generation (no key), highly contextual
// 2) LoremFlickr — Creative Commons photos from Flickr by tags (no key)
// Plus avatar service.

export function imageUrl(query, width = 1600, height = 900, seed) {
  const q = (query || 'business').trim();
  const s = (seed || Math.floor(Math.random() * 1000000)).toString();
  // Pollinations: free AI image gen, returns a unique relevant image per prompt
  const prompt = encodeURIComponent(q + ' professional photography editorial high quality');
  return `https://image.pollinations.ai/prompt/${prompt}?width=${width}&height=${height}&nologo=true&seed=${s}&model=flux`;
}

export function imageUrlFallback(query, width = 1600, height = 900, seed) {
  // LoremFlickr — searches Flickr CC by comma-separated tags (no key required)
  const tags = (query || 'business').trim().toLowerCase().replace(/\s+/g, ',');
  const lock = (seed || Math.floor(Math.random() * 100000)).toString();
  return `https://loremflickr.com/${width}/${height}/${encodeURIComponent(tags)}?lock=${lock}`;
}

export function avatarUrl(seed) {
  return `https://i.pravatar.cc/200?u=${encodeURIComponent(seed || Math.random())}`;
}

// Curated free video URLs (verified working).
// Cloudinary demo CDN has a small but stable set of CC videos.
// For categories without a video, the renderer uses an animated CSS mesh gradient instead.
const VIDEO_LIBRARY = {
  nature: 'https://res.cloudinary.com/demo/video/upload/elephants.mp4',
  wildlife: 'https://res.cloudinary.com/demo/video/upload/elephants.mp4',
  ocean: 'https://res.cloudinary.com/demo/video/upload/sea_turtle.mp4',
  sea: 'https://res.cloudinary.com/demo/video/upload/sea_turtle.mp4',
  pets: 'https://res.cloudinary.com/demo/video/upload/dog.mp4',
  dog: 'https://res.cloudinary.com/demo/video/upload/dog.mp4',
};

export function videoUrl(category) {
  if (!category) return null;
  const c = String(category).toLowerCase().trim();
  if (VIDEO_LIBRARY[c]) return VIDEO_LIBRARY[c];
  // Substring match
  for (const k of Object.keys(VIDEO_LIBRARY)) {
    if (c.includes(k) || k.includes(c)) return VIDEO_LIBRARY[k];
  }
  return null;
}
