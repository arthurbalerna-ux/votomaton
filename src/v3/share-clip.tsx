import React, { useEffect, useRef, useState } from "react";
import { Alert, View } from "react-native";
import { Reveal } from "./reveal";
import {
  captureFrame,
  assembleClip,
  shareClip,
  saveClip,
} from "../lib/reel-export";
import { B, T, yellow, mint, white } from "../ui";
import { discard } from "../photo";

export function ShareClip({
  selfie,
  winner,
  percent,
  reduce,
  onBack,
}: {
  selfie?: string;
  winner: string;
  percent: number;
  reduce: boolean;
  onBack: () => void;
}) {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const frames = useRef<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(reduce);
  const [note, setNote] = useState(
    reduce
      ? "Animations réduites : on exporte l’image finale 9:16."
      : "La roue tourne en 9:16…",
  );
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => {
      void captureFrame(ref)
        .then((uri) => {
          frames.current.push(uri);
        })
        .catch(() => {});
    }, 140);
    return () => clearInterval(id);
  }, [reduce]);
  async function finish() {
    setReady(true);
    if (reduce) {
      try {
        const uri = await captureFrame(ref);
        frames.current = [uri];
      } catch {
        setNote("Capture impossible ici. Filme l’écran pendant la roue.");
      }
    }
  }
  async function send(save: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      if (!frames.current.length) {
        const uri = await captureFrame(ref);
        frames.current = [uri];
      }
      const clip = await assembleClip(frames.current);
      if (!clip.ok) {
        Alert.alert("Export 9:16", clip.reason);
        return;
      }
      if (clip.kind === "image")
        setNote(
          "Vidéo native indisponible ici. Image 9:16 prête. Sur iPhone, relance l’export ou filme l’écran.",
        );
      if (save) {
        await saveClip(clip.uri);
        Alert.alert("Clip enregistré");
      } else await shareClip(clip.uri, clip.kind);
    } catch (error) {
      Alert.alert(
        "Export 9:16",
        error instanceof Error
          ? error.message
          : "Réessaie, ou filme l’écran pendant la roue.",
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(
    () => () => {
      frames.current.forEach(discard);
    },
    [],
  );
  return (
    <>
      <T bold size={28}>
        Clip 9:16
      </T>
      <View
        ref={ref}
        collapsable={false}
        style={{
          width: "100%",
          aspectRatio: 9 / 16,
          backgroundColor: yellow,
          padding: 12,
          justifyContent: "center",
          gap: 10,
        }}
      >
        <T center bold size={26}>
          VOTOMATON
        </T>
        <Reveal
          selfie={selfie}
          winner={winner}
          percent={percent}
          reduce={reduce}
          sound={false}
          haptic={false}
          end={() => {
            void finish();
          }}
        />
        <T center size={12}>
          🔍 Votomaton sur l’App Store
        </T>
      </View>
      <T center size={14}>
        {note}
      </T>
      <B
        bg={mint}
        disabled={busy || !ready}
        label={busy ? "Export…" : "Partager le clip 9:16"}
        on={() => void send(false)}
      />
      <B
        bg={white}
        disabled={busy || !ready}
        label="Enregistrer le clip"
        on={() => void send(true)}
      />
      <B small label="← Résultat" on={onBack} />
    </>
  );
}
