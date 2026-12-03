import { describe, expect, it } from "vitest";
import { hashPin, isValidPin, verifyPin } from "./pin";
import { signValue, verifySignedValue } from "./signed-cookie";

describe("PIN", () => {
  it("4-6 haneli rakamları kabul eder", () => {
    expect(isValidPin("1234")).toBe(true);
    expect(isValidPin("123456")).toBe(true);
    expect(isValidPin("123")).toBe(false);
    expect(isValidPin("1234567")).toBe(false);
    expect(isValidPin("12a4")).toBe(false);
  });

  it("hash doğru PIN ile doğrulanır, yanlışla doğrulanmaz", () => {
    const stored = hashPin("4821");
    expect(stored).not.toContain("4821");
    expect(verifyPin("4821", stored)).toBe(true);
    expect(verifyPin("4822", stored)).toBe(false);
    expect(verifyPin("4821", null)).toBe(false);
    expect(verifyPin("4821", "bozuk")).toBe(false);
  });

  it("aynı PIN her seferinde farklı tuzla saklanır", () => {
    expect(hashPin("1111")).not.toBe(hashPin("1111"));
  });
});

describe("imzalı cookie", () => {
  const secret = "test-secret";

  it("imzalı değeri geri verir", () => {
    expect(verifySignedValue(signValue("salon-1", secret), secret)).toBe("salon-1");
  });

  it("değiştirilmiş değeri veya imzayı reddeder", () => {
    const signed = signValue("salon-1", secret);
    expect(verifySignedValue(signed.replace("salon-1", "salon-2"), secret)).toBeNull();
    expect(verifySignedValue(`${signed}x`, secret)).toBeNull();
    expect(verifySignedValue("salon-1", secret)).toBeNull();
    expect(verifySignedValue(undefined, secret)).toBeNull();
  });

  it("farklı anahtarla imzalanmış değeri reddeder", () => {
    expect(verifySignedValue(signValue("salon-1", "baska"), secret)).toBeNull();
  });
});
