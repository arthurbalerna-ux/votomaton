import { PixelRatio } from "react-native";
import { captureRef } from "react-native-view-shot";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as Library from "expo-media-library";
import { muxMjpegAvi } from "./avi";

export type ClipResult =
  | { ok: true; uri: string; kind: "video" | "image" }
  | { ok: false; reason: string };

export { muxMjpegAvi };

export async function captureFrame(ref: Parameters<typeof captureRef>[0]) {
  return captureRef(ref, {
    format: "jpg",
    quality: 0.7,
    result: "tmpfile",
    width: 1080 / PixelRatio.get(),
    height: 1920 / PixelRatio.get(),
  });
}

export async function assembleClip(frames: string[]): Promise<ClipResult> {
  if (!frames.length)
    return { ok: false, reason: "Aucune image capturée pendant la roue." };
  try {
    const bytes = await Promise.all(frames.map((uri) => new File(uri).bytes()));
    if (bytes.some((b) => b.length < 32))
      return {
        ok: true,
        uri: frames[frames.length - 1],
        kind: "image",
      };
    const avi = muxMjpegAvi(bytes, 1080, 1920, 8);
    const out = new File(Paths.cache, "votomaton-roue-9x16.avi");
    if (out.exists) out.delete();
    out.create({ overwrite: true });
    await out.write(avi);
    return { ok: true, uri: out.uri, kind: "video" };
  } catch {
    return {
      ok: true,
      uri: frames[frames.length - 1],
      kind: "image",
    };
  }
}

export async function shareClip(uri: string, kind: "video" | "image") {
  if (!(await Sharing.isAvailableAsync()))
    throw new Error("Le partage n’est pas dispo sur cet appareil.");
  await Sharing.shareAsync(uri, {
    mimeType: kind === "video" ? "video/x-msvideo" : "image/jpeg",
    UTI: kind === "video" ? "public.avi" : "public.jpeg",
  });
}

export async function saveClip(uri: string) {
  if (!(await Library.requestPermissionsAsync(true)).granted)
    throw new Error("Autorise l’enregistrement dans Photos.");
  await Library.Asset.create(uri);
}
