type Right = "potes_illimites" | "saison" | "packs" | "bonus";
type Offering = { id: string; price: string; right: Right };
const products: Offering[] = [
  ["potes.lifetime", "4,99 € à vie", "potes_illimites"],
  ["saison.noel2027", "4,99 € la saison", "saison"],
  ["potes.monthly", "1,99 €/mois", "potes_illimites"],
  ["pack.famille", "1,99 €", "packs"],
  ["pack.reveillon", "1,99 €", "packs"],
  ["roast.sansfiltre", "1,99 €", "bonus"],
].map(([id, price, right]) => ({
  id: "votomaton." + id,
  price,
  right: right as Right,
}));
export interface PurchasesAdapter {
  init(): Promise<void>;
  getOfferings(): Promise<Offering[]>;
  purchase(id: string): Promise<{ success: boolean; entitlements: string[] }>;
  restore(): Promise<{ entitlements: string[] }>;
  hasEntitlement(id: Right): boolean;
}
export interface AdsAdapter {
  init(consent: { personalized: boolean }): Promise<void>;
  loadRewarded(placement: string): Promise<void>;
  showRewarded(placement: string): Promise<{ rewarded: boolean }>;
}
export class MockPurchasesAdapter implements PurchasesAdapter {
  rights = new Set<Right>();
  owned = new Set<string>();
  async init() {}
  async getOfferings() {
    return products;
  }
  async purchase(id: string) {
    const p = products.find((a) => a.id === id);
    if (p) {
      this.rights.add(p.right);
      this.owned.add(p.id);
    }
    return { success: !!p, entitlements: [...this.rights] };
  }
  async restore() {
    return { entitlements: [...this.rights] };
  }
  hasEntitlement(id: Right) {
    return this.rights.has(id);
  }
}
export class MockAdsAdapter implements AdsAdapter {
  async init(consent: { personalized: boolean }) {
    if (consent.personalized) throw Error("Mode test");
  }
  async loadRewarded() {}
  async showRewarded() {
    await new Promise((r) => setTimeout(r, 2000));
    return { rewarded: true };
  }
}
export const shop = new MockPurchasesAdapter(),
  ads = new MockAdsAdapter();
