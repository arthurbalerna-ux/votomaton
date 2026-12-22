import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  View,
  useWindowDimensions,
} from "react-native";
import { useAudioPlayer } from "expo-audio";
import * as H from "expo-haptics";
import { all, candidate } from "../model";
import { Head } from "./portraits";
import { B, T, ink, mint, yellow, Shot } from "../ui";
import { Confetti } from "../scan";
import { randomFrom } from "./engine";
export function reel(winner: string) {
  const rng = randomFrom(winner);
  return all
    .filter((c) => c.id !== winner && c.id !== "autres_declares")
    .map((c) => ({ id: c.id, n: rng() }))
    .sort((a, b) => a.n - b.n)
    .map((v) => v.id)
    .concat(winner);
}
export function Reveal({
  selfie,
  winner,
  percent,
  reduce,
  sound,
  haptic,
  end,
}: {
  selfie?: string;
  winner: string;
  percent: number;
  reduce: boolean;
  sound: boolean;
  haptic: boolean;
  end: () => void;
}) {
  const diameter = Math.min(312, useWindowDimensions().width - 72);
  const radius = diameter / 2 - 20;
  const [ids] = useState(() => reel(winner)),
    [scroll] = useState(() => new Animated.Value(0)),
    [zoom] = useState(() => new Animated.Value(reduce ? 1 : 0)),
    [landed, setLanded] = useState(reduce);
  const [count] = useState(() => new Animated.Value(0)),
    [amount, setAmount] = useState(0);
  const tick = useAudioPlayer(require("../../assets/tick.wav")),
    ding = useAudioPlayer(require("../../assets/ding.wav")),
    tada = useAudioPlayer(require("../../assets/tada.wav"));
  const done = useRef(false),
    cb = useRef(end);
  useEffect(() => {
    cb.current = end;
  }, [end]);
  const finish = React.useCallback(() => {
    if (done.current) return;
    done.current = true;
    AccessibilityInfo.announceForAccessibility(
      candidate(winner).name + ", " + percent + " pour cent, parodie",
    );
    cb.current();
  }, [winner, percent]);
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, f: () => void) => timers.push(setTimeout(f, ms));
    const play = (p: typeof tick) => {
      if (sound && !reduce)
        void p
          .seekTo(0)
          .then(() => {
            if (!done.current) p.play();
          })
          .catch(() => {});
    };
    if (!reduce) {
      at(180, () =>
        Animated.timing(scroll, {
          toValue: 3 - 1 / ids.length,
          duration: 2820,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start(),
      );
      for (let i = 0; i < 10; i++)
        at(220 + i * 245, () => {
          play(tick);
          if (haptic) void H.selectionAsync().catch(() => {});
        });
      at(3030, () => {
        setLanded(true);
        play(ding);
        if (haptic)
          void H.impactAsync(H.ImpactFeedbackStyle.Heavy).catch(() => {});
      });
      at(3150, () => {
        Animated.timing(zoom, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }).start();
        Animated.timing(count, {
          toValue: percent,
          duration: 700,
          useNativeDriver: false,
        }).start();
      });
      at(3700, () => {
        play(tada);
        if (haptic)
          void H.notificationAsync(H.NotificationFeedbackType.Success).catch(
            () => {},
          );
      });
    }
    const listener = count.addListener(({ value }) =>
      setAmount(Math.round(value)),
    );
    at(reduce ? 300 : 4150, finish);
    return () => {
      timers.forEach(clearTimeout);
      count.removeListener(listener);
      scroll.stopAnimation();
      zoom.stopAnimation();
      count.stopAnimation();
    };
  }, [
    count,
    finish,
    ding,
    haptic,
    ids,
    percent,
    reduce,
    scroll,
    sound,
    tada,
    tick,
    zoom,
    winner,
  ]);
  return (
    <>
      <T center bold size={36}>
        Le verdict…
      </T>
      <View
        style={{
          backgroundColor: ink,
          borderRadius: 24,
          height: 330,
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {landed ? (
          <>
            <Animated.View
              style={{
                transform: [
                  {
                    scale: zoom.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 2.2],
                    }),
                  },
                ],
              }}
            >
              <Head id={winner} size={86} />
            </Animated.View>
            {!reduce && <Confetti />}
          </>
        ) : (
          <View
            style={{
              width: diameter,
              height: diameter,
              alignSelf: "center",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {ids.map((id, index) => {
              const angle = (index * 2 * Math.PI) / ids.length;
              const size = Math.floor((2 * Math.PI * radius) / ids.length) - 2;
              return (
                <View
                  key={id}
                  style={{
                    position: "absolute",
                    left: diameter / 2 + radius * Math.sin(angle) - size / 2,
                    top: diameter / 2 - radius * Math.cos(angle) - size / 2,
                  }}
                >
                  <Head id={id} size={size} />
                </View>
              );
            })}
            <Animated.View
              style={{
                position: "absolute",
                width: diameter,
                height: diameter,
                alignItems: "center",
                transform: [
                  {
                    rotate: scroll.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["0deg", "360deg"],
                    }),
                  },
                ],
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  borderWidth: 4,
                  borderColor: yellow,
                }}
              />
              <T color={yellow} size={20}>
                ▲
              </T>
            </Animated.View>
            {selfie && <Shot uri={selfie} size={diameter * 0.36} />}
          </View>
        )}
      </View>
      <T center size={24} bold>
        {landed
          ? candidate(winner).name + " · " + (reduce ? percent : amount) + " %"
          : "La roue tourne…"}
      </T>
      <B label="Passer l’animation" bg={mint} on={finish} />
      <T center size={13}>
        100 % parodique · SATIRE
      </T>
    </>
  );
}
