export interface MapItemInput {
  nombre?: string;
  ubicacion?: string;
  mapEmbedUrl?: string;
  mapsQuery?: string;
  lat?: number | string | null;
  lng?: number | string | null;
}

export function extractIframeSrc(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string' || !raw.trim()) {
    return null;
  }
  const texto = raw.trim();
  const srcMatch = texto.match(/src=["']([^"']+)["']/i);
  const candidate = srcMatch ? srcMatch[1].trim() : texto;

  if (
    /google\.com\/maps\/embed/i.test(candidate) ||
    /output=embed/i.test(candidate)
  ) {
    return candidate;
  }

  const atCoords = candidate.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atCoords) {
    return `https://maps.google.com/maps?q=${atCoords[1]},${atCoords[2]}&z=15&output=embed`;
  }

  const qMatch = candidate.match(/[?&](?:q|query|destination)=([^&]+)/i);
  if (qMatch) {
    return `https://maps.google.com/maps?q=${qMatch[1]}&z=15&output=embed`;
  }

  const placeMatch = candidate.match(/google\.[^/]+\/maps\/place\/([^/?#]+)/i);
  if (placeMatch) {
    return `https://maps.google.com/maps?q=${placeMatch[1]}&z=15&output=embed`;
  }

  if (/^https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(candidate)) {
    return null;
  }

  if (/^https?:\/\//i.test(candidate)) {
    if (
      /google\.[^/]+\/maps/i.test(candidate) &&
      !candidate.includes('output=embed')
    ) {
      const sep = candidate.includes('?') ? '&' : '?';
      return `${candidate}${sep}output=embed`;
    }
    return candidate;
  }

  return `https://maps.google.com/maps?q=${encodeURIComponent(
    candidate
  )}&hl=es&z=15&output=embed`;
}

export function getGoogleMapsEmbedUrl(
  item?: MapItemInput | null,
  options?: { preferNameQuery?: boolean }
): string {
  const customEmbed = extractIframeSrc(item?.mapEmbedUrl);
  if (customEmbed) return customEmbed;

  const latNum = Number(item?.lat);
  const lngNum = Number(item?.lng);
  const hasCoords =
    item?.lat !== '' &&
    item?.lat != null &&
    item?.lng !== '' &&
    item?.lng != null &&
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum);

  if (hasCoords && !options?.preferNameQuery) {
    return `https://maps.google.com/maps?q=${latNum},${lngNum}&hl=es&z=15&output=embed`;
  }

  const queryText =
    item?.mapsQuery?.trim() ||
    `${item?.nombre || 'Celendín'}, ${
      item?.ubicacion || 'Celendín'
    }, Cajamarca, Perú`;
  return `https://maps.google.com/maps?q=${encodeURIComponent(
    queryText
  )}&hl=es&z=15&output=embed`;
}

export function buildMapIframeHtml(embedSrc: string): string {
  return `<!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
        <style>
          html, body { margin: 0; padding: 0; height: 100%; width: 100%; background: #F4F6F5; overflow: hidden; }
          iframe { width: 100%; height: 100%; border: 0; }
        </style>
      </head>
      <body>
        <iframe
          src="${embedSrc}"
          allowfullscreen=""
          loading="lazy"
          referrerpolicy="strict-origin-when-cross-origin">
        </iframe>
      </body>
    </html>`;
}
