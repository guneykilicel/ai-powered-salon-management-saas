export type ItemPrices = {
  system_price: number | string | null;
  staff_price: number | string;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

// Bir adisyonun (veya kalem kümesinin) fiyat özetleri.
// - systemTotal: sistem fiyatı olan kalemlerin sistem fiyatı toplamı
// - staffTotal: çalışanın girdiği fiyatların toplamı (kasada varsayılan tutar)
// - staffDiscount: sistem fiyatı olan kalemlerde çalışanın yaptığı indirim
//   (negatifse çalışan sistem fiyatının üstünde fiyat girmiş demektir)
export function visitTotals(items: ItemPrices[]) {
  let systemTotal = 0;
  let staffTotal = 0;
  let staffTotalWithSystem = 0;
  let hasSystemPrice = false;

  for (const item of items) {
    const staff = Number(item.staff_price);
    staffTotal += staff;
    if (item.system_price !== null && item.system_price !== "") {
      hasSystemPrice = true;
      systemTotal += Number(item.system_price);
      staffTotalWithSystem += staff;
    }
  }

  return {
    systemTotal: round2(systemTotal),
    staffTotal: round2(staffTotal),
    staffDiscount: round2(systemTotal - staffTotalWithSystem),
    hasSystemPrice,
  };
}

export type PaymentInput = { method: "cash" | "card" | "transfer"; amount: number };

// Kasada girilen ödemeleri doğrular: toplam alınan tutara eşit olmalı.
export function validatePayments(paidTotal: number, payments: PaymentInput[]): string | null {
  if (!Number.isFinite(paidTotal) || paidTotal < 0) return "Alınan tutar geçersiz.";
  const positive = payments.filter((p) => p.amount > 0);
  const sum = round2(positive.reduce((s, p) => s + p.amount, 0));
  if (paidTotal > 0 && positive.length === 0) return "Ödeme yöntemi seçin.";
  if (sum !== round2(paidTotal)) {
    return `Ödemelerin toplamı (${sum}) alınan tutara (${round2(paidTotal)}) eşit olmalı.`;
  }
  return null;
}
