export type VideoPlatform = "youtube" | "instagram";

export interface VideoEmbedInfo {
  platform: VideoPlatform;
  aspect: "16/9" | "9/16";
  // YouTube: video id, kullanılıp otomatik oynatma/loop parametreleriyle iframe src'i oluşturulacak.
  youtubeId?: string;
  // Instagram: kanonik permalink — resmi embed.js (data-instgrm-permalink) bunu bekliyor;
  // /embed sonlu ham iframe URL'i DEĞİL, çünkü Instagram'ın boyutlandırması sadece embed.js
  // üzerinden (postMessage ile) doğru çalışıyor.
  permalink?: string;
}

// Ham YouTube/Instagram linkini (paylaş linki, kısa link, vb.) VideoEmbed'in
// ihtiyaç duyduğu platform-özel bilgiye çevirir. Tanımayan bir host/URL için null döner.
export function parseVideoEmbed(url: string): VideoEmbedInfo | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, "");

  if (host === "youtu.be") {
    const id = parsed.pathname.split("/").filter(Boolean)[0];
    if (!id) return null;
    return { platform: "youtube", youtubeId: id, aspect: "16/9" };
  }

  if (host === "youtube.com" || host === "m.youtube.com") {
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (parsed.pathname === "/watch") {
      const id = parsed.searchParams.get("v");
      if (!id) return null;
      return { platform: "youtube", youtubeId: id, aspect: "16/9" };
    }
    if (segments[0] === "shorts" && segments[1]) {
      return { platform: "youtube", youtubeId: segments[1], aspect: "9/16" };
    }
    if (segments[0] === "embed" && segments[1]) {
      return { platform: "youtube", youtubeId: segments[1], aspect: "16/9" };
    }
    return null;
  }

  if (host === "instagram.com") {
    const segments = parsed.pathname.split("/").filter(Boolean);
    const [kind, id] = segments;
    if ((kind === "p" || kind === "reel" || kind === "reels" || kind === "tv") && id) {
      const normalizedKind = kind === "reels" ? "reel" : kind;
      return {
        platform: "instagram",
        permalink: `https://www.instagram.com/${normalizedKind}/${id}/`,
        aspect: kind === "p" ? "16/9" : "9/16",
      };
    }
    return null;
  }

  return null;
}

export function isSupportedVideoUrl(url: string): boolean {
  return parseVideoEmbed(url) !== null;
}
