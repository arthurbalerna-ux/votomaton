import type { AdsAdapter, PurchasesAdapter } from "./index";
// Injection réservée à un build natif configuré. Aucun SDK publicitaire chargé dans Expo Go.
type Client = {
  configure: (config: { apiKey: string }) => void;
  getOfferings: () => Promise<{
    current: null | {
      availablePackages: {
        product: { identifier: string; priceString: string };
      }[];
    };
  }>;
  purchasePackage: (item: unknown) => Promise<{ customerInfo: Info }>;
  restorePurchases: () => Promise<Info>;
};
type Info = { entitlements: { active: Record<string, unknown> } };
type Right = "potes_illimites" | "saison" | "packs" | "bonus";
export class RevenueCatAdapter implements PurchasesAdapter {
  private rights: string[] = [];
  private packages = new Map<string, unknown>();
  private client: Client;
  private key: string;
  constructor(client: Client, key: string) {
    this.client = client;
    this.key = key;
  }
  async init() {
    if (!this.key) throw Error("Clé absente");
    this.client.configure({ apiKey: this.key });
  }
  async getOfferings() {
    const current = (await this.client.getOfferings()).current;
    return (current?.availablePackages || [])
      .filter((p) => p.product.identifier.startsWith("votomaton."))
      .map((p) => {
        const id = p.product.identifier;
        this.packages.set(id, p);
        const right: Right = id.includes(".potes.")
          ? "potes_illimites"
          : id.includes(".saison.")
            ? "saison"
            : id.includes(".roast.")
              ? "bonus"
              : "packs";
        return { id, price: p.product.priceString, right };
      });
  }
  async purchase(id: string) {
    const item = this.packages.get(id);
    if (!item) throw Error("Offre indisponible");
    const { customerInfo } = await this.client.purchasePackage(item);
    this.rights = Object.keys(customerInfo.entitlements.active);
    return { success: this.rights.length > 0, entitlements: [...this.rights] };
  }
  async restore() {
    this.rights = Object.keys(
      (await this.client.restorePurchases()).entitlements.active,
    );
    return { entitlements: [...this.rights] };
  }
  hasEntitlement(id: Right) {
    return this.rights.includes(id);
  }
}
type RewardClient = {
  init: (config: { personalized: boolean }) => Promise<void>;
  load: (placement: string) => Promise<void>;
  show: (placement: string) => Promise<string>;
  verify: (token: string, placement: string) => Promise<boolean>;
};
export class AdMobAdapter implements AdsAdapter {
  private client: RewardClient;
  private ready = false;
  constructor(client: RewardClient) {
    this.client = client;
  }
  async init(consent: { personalized: boolean }) {
    await this.client.init(consent);
    this.ready = true;
  }
  async loadRewarded(placement: string) {
    if (!this.ready) throw Error("CMP requise");
    await this.client.load(placement);
  }
  async showRewarded(placement: string) {
    if (!this.ready) return { rewarded: false };
    const token = await this.client.show(placement);
    return {
      rewarded: !!token && (await this.client.verify(token, placement)),
    };
  }
}
