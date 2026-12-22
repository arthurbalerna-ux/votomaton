import React from "react";
import { Text, View, useWindowDimensions } from "react-native";
import Animated, { FadeInRight } from "react-native-reanimated";
import { candidate } from "../model";
import tags from "../../data/roast-tags.json";
import {
  Bar,
  T,
  blue,
  digit,
  ink,
  mint,
  row,
  title,
  white,
  yellow,
} from "../ui";
import type { Result } from "./engine";
import { Head } from "./portraits";

type Line = Result["lines"][number];
const percent = (line: Line) => line.percent.toLocaleString("fr-FR") + " %";
export const roastTag = (id: string) =>
  tags.tags[id as keyof typeof tags.tags] ?? {
    emoji: "🗳️",
    tag: "Hors cadre",
  };

export function RankingRow({
  line,
  rank,
  delay,
  reduce,
}: {
  line: Line;
  rank: number;
  delay: number;
  reduce: boolean;
}) {
  const tag = roastTag(line.id);
  return (
    <Animated.View
      entering={reduce ? undefined : FadeInRight.delay(delay).duration(360)}
      style={{ gap: 4 }}
    >
      <View style={row}>
        <T mono size={13}>
          {rank}
        </T>
        <Head id={line.id} size={38} />
        <View style={{ flex: 1 }}>
          <Bar
            n={line.percent}
            label={candidate(line.id).name}
            reduce={reduce}
            delay={delay}
          />
        </View>
      </View>
      {rank >= 2 && rank <= 5 && (
        <T size={13}>
          {tag.emoji} {tag.tag}
        </T>
      )}
    </Animated.View>
  );
}

export function SharePoster({
  lines,
  story,
  guess,
}: {
  lines: Line[];
  story: boolean;
  guess: boolean;
}) {
  const width = Math.min(useWindowDimensions().width - 42, 508);
  const unit = width / 360;
  const first = lines[0];
  const colors = [mint, yellow, "#FFA1C2", "#B2A7FF"];
  function label(value: string, size: number, color = ink, mono = false) {
    return (
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          fontFamily: mono ? digit : title,
          fontSize: size * unit,
          color,
          textAlign: "center",
          letterSpacing: mono ? 0 : -size * unit * 0.035,
        }}
      >
        {value}
      </Text>
    );
  }
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: yellow,
        paddingHorizontal: 16 * unit,
        paddingTop: (story ? 70 : 10) * unit,
        paddingBottom: (story ? 88 : 10) * unit,
        justifyContent: "space-between",
      }}
    >
      <View
        style={{
          backgroundColor: ink,
          borderRadius: 14 * unit,
          paddingVertical: 8 * unit,
          paddingHorizontal: 10 * unit,
        }}
      >
        {label("VOTOMATON", story ? 28 : 24, yellow)}
        {label("SATIRE  ·  2027  ·  100 % PARODIQUE", 10, white, true)}
      </View>
      {story && label(guess ? "Devine mon n° 1" : "Mon double politique", 26)}
      <View
        style={{
          ...row,
          backgroundColor: ink,
          borderRadius: 18 * unit,
          padding: 12 * unit,
        }}
      >
        {guess ? (
          <View
            style={{
              width: 68 * unit,
              height: 68 * unit,
              borderRadius: 40 * unit,
              backgroundColor: mint,
              justifyContent: "center",
            }}
          >
            {label("?", 46)}
          </View>
        ) : (
          <Head share id={first.id} size={(story ? 92 : 68) * unit} />
        )}
        <View style={{ flex: 1 }}>
          {label(
            guess ? "Qui se cache ici ?" : candidate(first.id).name,
            22,
            white,
          )}
          {label(percent(first), story ? 37 : 30, yellow, true)}
        </View>
      </View>
      {lines.slice(1, 5).map((line, i) => {
        const tag = roastTag(line.id);
        return (
          <View
            key={line.id}
            style={{
              ...row,
              gap: 6 * unit,
              backgroundColor: white,
              borderRadius: 12 * unit,
              borderWidth: 2,
              borderColor: ink,
              paddingHorizontal: 9 * unit,
              minHeight: (story ? 52 : 40) * unit,
              paddingVertical: 4 * unit,
            }}
          >
            <View
              style={{
                width: 22 * unit,
                borderRadius: 5,
                backgroundColor: colors[i],
              }}
            >
              {label(String(i + 2), 14, ink, true)}
            </View>
            <View style={{ flex: 1 }}>
              {label(candidate(line.id).name, 15)}
              {label(tag.emoji + " " + tag.tag, 11, ink, true)}
            </View>
            {label(percent(line), 14, ink, true)}
          </View>
        );
      })}
      <View
        style={{
          backgroundColor: blue,
          paddingVertical: 8 * unit,
          borderRadius: 12 * unit,
        }}
      >
        {label(
          guess ? "Devine mon n° 1 en DM 👀" : "À toi ! Envoie-moi ton top 5.",
          16,
          white,
        )}
      </View>
      <View
        style={{
          backgroundColor: white,
          borderRadius: 999,
          borderWidth: 2,
          borderColor: ink,
          paddingVertical: 7 * unit,
          paddingHorizontal: 10 * unit,
        }}
      >
        {label("🔍  Votomaton sur l’App Store", 13, ink, true)}
      </View>
    </View>
  );
}
