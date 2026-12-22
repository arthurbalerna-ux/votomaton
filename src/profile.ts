import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
export const initial = {
  adult: false,
  analytics: false,
  reduce: false,
  revealSound: true,
  revealHaptic: true,
  streak: 0,
  date: "",
  points: 0,
  reroll: "",
  challenges: 0,
  challengeDay: "",
  shares: 0,
  badges: [] as string[],
  history: [] as string[],
  consents: [] as string[],
  clanId: "",
  directoryToken: "",
  joinedTribes: [] as string[],
  reports: [] as string[],
  opens: 0,
  invites: 0,
  bonus: false,
  analyticsAsked: false,
};
export type Profile = typeof initial;
const key = "votomaton.v1";
export const useProfile = create<{
  p: Profile;
  save: (patch: Partial<Profile>) => void;
  erase: () => Promise<void>;
  load: () => Promise<void>;
}>((set, get) => ({
  p: initial,
  save(patch) {
    const p = { ...get().p, ...patch };
    set({ p });
    void AsyncStorage.setItem(key, JSON.stringify(p)).catch(() => {});
  },
  async erase() {
    set({ p: initial });
    await AsyncStorage.removeItem(key);
  },
  async load() {
    try {
      const p = {
        ...initial,
        ...JSON.parse((await AsyncStorage.getItem(key)) || "{}"),
      };
      get().save({ ...p, opens: p.opens + 1 });
    } catch {
      set({ p: initial });
    }
  },
}));
