import React, { useEffect, useRef, useState } from "react";
import { View, PanResponder, Animated } from "react-native";
import { useAudioPlayer } from "expo-audio";
import {
  Panel,
  Stamp,
  T,
  Bar,
  B,
  Shot,
  row,
  yellow,
  mint,
  blue,
  pink,
  orange,
  tap,
} from "./ui";
import { type Verdict, qs } from "./model";
import type { Photo } from "./photo";
export function Question({
  q,
  n,
  choose,
}: {
  q: (typeof qs)[number];
  n: number;
  choose: (i: number) => void;
}) {
  const drag = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) =>
      Math.abs(g.dx) > 18 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) > 55) choose(g.dx < 0 ? 0 : 1);
    },
  });
  return (
    <>
      <T mono>QUESTION 0{n + 1} / 04</T>
      <View style={row}>
        {qs.slice(0, 4).map((a, i) => (
          <View
            key={a.id}
            style={{
              flex: 1,
              height: 9,
              borderRadius: 6,
              backgroundColor: i <= n ? blue : "#D9D4CA",
            }}
          />
        ))}
      </View>
      <View {...drag.panHandlers}>
        <Panel bg={yellow} p={24}>
          <T center size={64}>
            {["🥐", "⏰", "🎄", "🎁", "🧀", "🤐", "📸", "🦃"][qs.indexOf(q)]}{" "}
            {["🍫", "🏃", "⚖️", "🤫", "🫕", "📢", "😴", "🍰"][qs.indexOf(q)]}
          </T>
          <T bold center size={35}>
            {q.text}
          </T>
          <T center>← Glisse ou touche une réponse →</T>
        </Panel>
      </View>
      {q.choices.map((a, i) => (
        <B
          key={a.id}
          label={(i ? "" : "←  ") + a.label + (i ? "  →" : "")}
          bg={i ? mint : pink}
          on={() => choose(i)}
        />
      ))}
      <T center>
        4 questions absurdes. Aucune n’est scientifique. Toutes sont décisives.
      </T>
    </>
  );
}
export function Scan({
  v,
  p,
  group,
  end,
  reduce,
}: {
  v: Verdict;
  p: Photo;
  group: boolean;
  end: () => void;
  reduce: boolean;
}) {
  const [n, set] = useState(0),
    player = useAudioPlayer(require("../assets/bip.wav")),
    cb = useRef(end);
  useEffect(() => {
    cb.current = end;
  }, [end]);
  useEffect(() => {
    const id = setTimeout(
      () => (n === 5 ? cb.current() : set(n + 1)),
      n === 5 ? 500 : 900,
    );
    if (!reduce) {
      tap();
      player
        .seekTo(0)
        .then(() => player.play())
        .catch(() => {});
    }
    return () => clearTimeout(id);
  }, [n, player, reduce]);
  return (
    <>
      <T mono center>
        100 % parodique. 0 % science.
      </T>
      <View style={{ alignSelf: "center" }}>
        <Shot uri={p.uri} frame={p.frame} size={157} />
        {!reduce && (
          <View
            style={{
              position: "absolute",
              top: 20 + n * 23,
              height: 5,
              width: "100%",
              backgroundColor: mint,
            }}
          />
        )}
      </View>
      {n === 5 ? (
        <Stamp>ANALYSÉ • LABO VOTOMATON</Stamp>
      ) : (
        <T center bold size={23}>
          {group && n === 0
            ? "Détection du taux de tonton par mètre carré…"
            : v.steps[n]}
        </T>
      )}
      <Panel>
        {v.gauges.map((g, i) => (
          <Bar
            key={g.label}
            label={g.label}
            n={i <= n ? g.n : 0}
            color={[blue, pink, orange, mint, blue][i]}
            reduce={reduce}
          />
        ))}
      </Panel>
      <T center size={13}>
        Jauges inventées. Aucune mesure sur la photo.
      </T>
      {n >= 2 && <B small label="Passer →" on={end} />}
    </>
  );
}
export function Confetti() {
  const [a] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(a, {
      toValue: 1,
      duration: 1450,
      useNativeDriver: true,
    }).start();
  }, [a]);
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", width: "100%", zIndex: 12 }}
    >
      {Array.from({ length: 28 }, (_, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute",
            left: ((i * 37) % 100) + "%",
            width: 8,
            height: 14,
            opacity: a.interpolate({
              inputRange: [0, 0.7, 1],
              outputRange: [1, 1, 0],
            }),
            backgroundColor: [yellow, mint, pink, blue][i % 4],
            transform: [
              {
                translateY: a.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-90 - i * 7, 470 + i * 13],
                }),
              },
              {
                rotate: a.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0deg", i * 65 + "deg"],
                }),
              },
            ],
          }}
        />
      ))}
    </View>
  );
}
