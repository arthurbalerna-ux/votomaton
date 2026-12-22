import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Pressable,
  Alert,
  ScrollView,
  StyleSheet,
  Linking,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Picker from "expo-image-picker";
import { File, Paths, Directory } from "expo-file-system";
import * as Crypto from "expo-crypto";
import { B, T, row, ink, white, yellow, box, Stamp, tap } from "./ui";
import { frames, type Mode } from "./model";
export const dir = () => new Directory(Paths.cache, "votomaton");
export function purge() {
  const d = dir();
  if (d.exists) d.delete();
}
export function discard(uri: string) {
  if (uri.startsWith(Paths.cache.uri)) {
    const f = new File(uri);
    if (f.exists) f.delete();
  }
}
export type Photo = { hash: string; uri: string; frame: string };
export function Camera({
  mode,
  switchMode,
  done,
}: {
  mode: Mode;
  switchMode: () => void;
  done: (p: Photo) => void;
}) {
  const [perm, ask] = useCameraPermissions(),
    cam = useRef<CameraView>(null),
    [front, setFront] = useState(true),
    [frame, set] = useState(""),
    [busy, wait] = useState(false),
    [ready, readySet] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function shoot(gallery: boolean) {
    if (busy) return;
    wait(true);
    let uri = "";
    try {
      if (gallery) {
        const p = await Picker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          quality: 0.85,
        });
        if (p.canceled) return;
        uri = p.assets[0].uri;
      } else {
        const p = await cam.current?.takePictureAsync({ quality: 0.82 });
        if (!p) return;
        uri = p.uri;
      }
      if (!mounted.current) return;
      const d = dir();
      d.create({ idempotent: true, intermediates: true });
      const f = new File(uri),
        target = new File(
          d,
          Crypto.randomUUID() + "." + (f.extension.replace(".", "") || "jpg"),
        );
      f.copySync(target);
      const bytes = await target.bytes();
      const hash = Array.from(
        new Uint8Array(
          await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, bytes),
        ),
      )
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      if (!mounted.current) {
        discard(target.uri);
        return;
      }
      tap();
      done({ uri: target.uri, hash, frame });
    } catch {
      if (mounted.current)
        Alert.alert("La cabine a toussé", "Réessaie avec une autre photo.");
    } finally {
      if (uri) discard(uri);
      if (mounted.current) wait(false);
    }
  }
  return (
    <>
      <T bold size={28}>
        Prends ton air le plus innocent.
      </T>
      <T>Ça ne marchera pas. · {mode}</T>
      <View
        style={{
          ...box,
          backgroundColor: ink,
          height: 375,
          overflow: "hidden",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {perm?.granted ? (
          <CameraView
            ref={cam}
            style={StyleSheet.absoluteFill}
            facing={front ? "front" : "back"}
            mirror={front}
            onMountError={() =>
              Alert.alert(
                "Caméra indisponible",
                "Choisis une photo dans la galerie.",
              )
            }
            onCameraReady={() => readySet(true)}
          />
        ) : (
          <View style={{ padding: 25, gap: 20 }}>
            <T color={white} center>
              Il nous faut ta caméra. On ne garde rien, même pas ton meilleur
              profil.
            </T>
            <B
              label="Activer la caméra"
              on={() =>
                perm?.canAskAgain === false ? Linking.openSettings() : ask()
              }
            />
          </View>
        )}
        {perm?.granted && !!frame && (
          <View
            pointerEvents="none"
            style={{ position: "absolute", top: frame === "🥽" ? 100 : 20 }}
          >
            {frame === "SUSPECT" ? (
              <Stamp>SUSPECT</Stamp>
            ) : (
              <T size={110}>{frame}</T>
            )}
          </View>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 9, padding: 5 }}
      >
        {frames.map((f) => (
          <B
            key={f}
            label={f || "Nature"}
            small
            bg={frame === f ? yellow : white}
            on={() => set(f)}
          />
        ))}
      </ScrollView>
      <View style={{ ...row, justifyContent: "space-between" }}>
        <B
          small
          label="Galerie"
          disabled={busy}
          on={() => shoot(true)}
          bg={white}
        />
        <Pressable
          disabled={!ready || busy}
          accessibilityLabel="Prendre la photo"
          accessibilityRole="button"
          onPress={() => shoot(false)}
          style={{
            width: 83,
            height: 83,
            borderRadius: 45,
            backgroundColor: ready ? yellow : white,
            borderWidth: 6,
            borderColor: ink,
            justifyContent: "center",
          }}
        >
          <T center bold size={24}>
            {busy ? "…" : "●"}
          </T>
        </Pressable>
        <B small label="Retourner" on={() => setFront(!front)} bg={white} />
      </View>
      {(mode === "Moi" || mode === "Un pote") && (
        <B
          disabled={busy}
          label={mode === "Moi" ? "Scanner un pote" : "Me scanner"}
          small
          on={switchMode}
        />
      )}
      <T size={13} center>
        Photo locale uniquement. Pas de personnalité publique, de moins de 15
        ans ni de photo sans accord.
      </T>
    </>
  );
}
