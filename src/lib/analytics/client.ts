import { backend, backendEnabled } from "../backend";
import { useProfile } from "../../profile";
export function countEvent(name: string) {
  if (!backendEnabled || !useProfile.getState().p.analytics) return;
  void backend.metric(name).catch(() => undefined);
}
