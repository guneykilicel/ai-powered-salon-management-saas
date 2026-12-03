import { afterEach, describe, expect, it, vi } from "vitest";
import {
  extractPlatformSubdomainSlug,
  getPlatformSubdomainHost,
  getPlatformSubdomainUrl,
} from "./subdomain";

describe("extractPlatformSubdomainSlug", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("localhost:3000 kök domaininde slug'ı çıkarır", () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN", "localhost:3000");
    expect(extractPlatformSubdomainSlug("test-salonu.localhost:3000")).toBe("test-salonu");
  });

  it("gerçek prod kök domaininde slug'ı çıkarır", () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN", "igncreative.com");
    expect(extractPlatformSubdomainSlug("test-salonu.igncreative.com")).toBe("test-salonu");
  });

  it("kök domainin kendisini (subdomain yok) reddeder", () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN", "igncreative.com");
    expect(extractPlatformSubdomainSlug("igncreative.com")).toBeNull();
  });

  it("birden fazla etiketli prefix'i reddeder", () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN", "igncreative.com");
    expect(extractPlatformSubdomainSlug("foo.bar.igncreative.com")).toBeNull();
  });

  it("nokta içeren bir prefix'i reddeder (gerçek custom domain'lerle karışmasın)", () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN", "igncreative.com");
    expect(extractPlatformSubdomainSlug("musteri.sitesi.com")).toBeNull();
  });

  it("başka bir root domaine ait host'u reddeder", () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN", "igncreative.com");
    expect(extractPlatformSubdomainSlug("test-salonu.example.com")).toBeNull();
  });
});

describe("getPlatformSubdomainHost", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("env değişkeni yoksa localhost:3000'e düşer", () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN", undefined);
    expect(getPlatformSubdomainHost("test-salonu")).toBe("test-salonu.localhost:3000");
  });

  it("prod kök domainiyle host üretir", () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN", "igncreative.com");
    expect(getPlatformSubdomainHost("test-salonu")).toBe("test-salonu.igncreative.com");
  });
});

describe("getPlatformSubdomainUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("localhost kök domaininde http protokolü kullanır", () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN", "localhost:3000");
    expect(getPlatformSubdomainUrl("test-salonu")).toBe("http://test-salonu.localhost:3000");
  });

  it("gerçek kök domainde https protokolü kullanır", () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN", "igncreative.com");
    expect(getPlatformSubdomainUrl("test-salonu")).toBe("https://test-salonu.igncreative.com");
  });

  it("path parametresini sona ekler", () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN", "igncreative.com");
    expect(getPlatformSubdomainUrl("test-salonu", "/panel")).toBe(
      "https://test-salonu.igncreative.com/panel",
    );
  });
});
