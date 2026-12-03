import { describe, expect, it } from "vitest";
import { slugify, validateSlug, SLUG_REGEX, RESERVED_SLUGS } from "./slug";

describe("slugify", () => {
  it("Türkçe karakterleri sadeleştirir", () => {
    expect(slugify("Ayşe Güzellik Salonu")).toBe("ayse-guzellik-salonu");
    expect(slugify("Çiçek Kuaför & Güzellik")).toBe("cicek-kuafor-guzellik");
  });

  it("baştaki/sondaki tireleri temizler", () => {
    expect(slugify("--Merhaba--")).toBe("merhaba");
  });

  it("63 karakterden uzunsa kısaltır", () => {
    const long = "a".repeat(100);
    expect(slugify(long).length).toBeLessThanOrEqual(63);
  });

  it("ürettiği slug her zaman SLUG_REGEX'i geçer", () => {
    const result = slugify("Ayşe'nin Şık Kuaförü!!! 123");
    expect(SLUG_REGEX.test(result)).toBe(true);
  });
});

describe("validateSlug", () => {
  it("geçerli bir slug'ı kabul eder", () => {
    expect(validateSlug("ayse-kuafor")).toBeNull();
  });

  it("büyük harf veya geçersiz karakter içeren slug'ı reddeder", () => {
    expect(validateSlug("Ayse_Kuafor")).not.toBeNull();
  });

  it("tire ile başlayan/biten slug'ı reddeder", () => {
    expect(validateSlug("-ayse")).not.toBeNull();
    expect(validateSlug("ayse-")).not.toBeNull();
  });

  it("rezerve edilmiş slug'ı reddeder", () => {
    for (const reserved of RESERVED_SLUGS) {
      expect(validateSlug(reserved)).not.toBeNull();
    }
  });
});
