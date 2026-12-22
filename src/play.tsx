import React, { useState, useRef, useEffect } from "react";
import { View } from "react-native";
import {
  B,
  T,
  Panel,
  mint,
  pink,
  blue,
  yellow,
  white,
  row,
  orange,
  tap,
} from "./ui";
import {
  shuffle,
  points,
  grid,
  seed,
  labels,
  families,
  clashScore,
} from "./lib/game";
import { day } from "./config/dates";
import quiz from "../data/quiz-cards.json";
import duel from "../data/duel-clashs.json";
import type { Challenge } from "./lib/links";
export type Score = {
  score: number;
  hits: boolean[];
  daily: boolean;
  moves: number[];
  rival?: number;
};
export function Quiz({
  daily,
  timed,
  finish,
}: {
  daily: boolean;
  timed: boolean;
  finish: (score: Score) => void;
}) {
  const [deck] = useState(() =>
    shuffle(
      quiz.cards.filter((c) => !("review" in c) || c.review === "ok"),
      daily ? seed(day()) : Math.random,
    ).slice(0, 10),
  );
  const [hits, setHits] = useState<boolean[]>([]),
    [n, next] = useState(0),
    [run, setRun] = useState(0),
    [score, setScore] = useState(0),
    [left, setLeft] = useState(12);
  const start = useRef(0);
  useEffect(() => {
    start.current = Date.now();
  }, []);
  const lock = useRef(false),
    c = deck[n],
    answer = families.indexOf(c.family),
    shown = hits.length > n;
  function pick(i: number) {
    if (lock.current) return;
    lock.current = true;
    const t = (Date.now() - start.current) / 1000,
      ok = i === answer && (!timed || t < 12),
      r = ok ? run + 1 : 0;
    setRun(r);
    setScore(score + points(r, t));
    setHits([...hits, ok]);
    tap();
  }
  useEffect(() => {
    if (!timed || shown) return;
    const id = setInterval(() => {
      const t = 12 - Math.floor((Date.now() - start.current) / 1000);
      setLeft(t);
      if (t <= 0) pick(-1);
    }, 180);
    return () => clearInterval(id);
  });
  return (
    <>
      <View style={{ ...row, justifyContent: "space-between" }}>
        <T mono>CARTE {n + 1}/10</T>
        <T mono>
          {timed ? left + " s · " : ""}🔥 {run} · {score} pts
        </T>
      </View>
      <Panel bg={shown ? (hits[n] ? mint : pink) : white}>
        <View style={row}>
          <T size={44}>{["🧑‍🍳", "🦸", "🕵️", "🧑‍🎨", "🧑‍🚀"][n % 5]}</T>
          <View style={{ flex: 1 }}>
            <T size={26} bold>
              {c.firstName}, {c.age} ans
            </T>
            <T size={14}>{c.job}</T>
          </View>
        </View>
        <T size={12} mono>
          PERSONNAGE FICTIF
        </T>
        {c.clues.map((a) => (
          <T key={a} size={15}>
            • {a}
          </T>
        ))}
        <T bold size={21}>
          « {c.proposal} »
        </T>
      </Panel>
      {shown ? (
        <>
          <T bold size={25}>
            {hits[n] ? "Dans le mille !" : "Le labo te retire ton micro."}{" "}
            {labels[answer]}
          </T>
          <T>{grid(hits)}</T>
          <B
            label={n === 9 ? "Voir mon score" : "Carte suivante →"}
            on={() => {
              if (n === 9) return finish({ hits, score, daily, moves: [] });
              start.current = Date.now();
              lock.current = false;
              setLeft(12);
              next(n + 1);
            }}
          />
        </>
      ) : (
        labels
          .slice(0, 5)
          .map((l, i) => (
            <B key={l} small label={l} bg={yellow} on={() => pick(i)} />
          ))
      )}
    </>
  );
}
export function Duel({
  rival,
  finish,
}: {
  rival?: Extract<Challenge, { kind: "duel" }>;
  finish: (s: Score) => void;
}) {
  const [moves, change] = useState<number[]>([]),
    [score, set] = useState(0),
    start = useRef(0);
  useEffect(() => {
    start.current = Date.now();
  }, []);
  const [rounds] = useState(() => {
    const pool = Array.from({ length: 18 }, (_, i) => i);
    return [0, 1, 2].map((n) =>
      shuffle(
        [0, 1, 2]
          .map(
            (k) =>
              shuffle(
                pool.filter((i) => i % 3 === k),
                seed(String(k) + day()),
              )[n],
          )
          .concat(rival ? [18 + n * 2, 19 + n * 2] : []),
      ),
    );
  });
  const n = moves.length,
    texts = [...duel.clashes, ...duel.replies];
  return (
    <>
      <T size={37} bold>
        Duel de clashs
      </T>
      <T mono>
        MANCHE {n + 1}/3 • {score} POINTS
      </T>
      <Panel bg={orange}>
        <T bold size={21}>
          {rival ? "« " + texts[rival.moves[n]] + " »" : duel.intro}
        </T>
      </Panel>
      <T>Une flamme vaut un point. +1 en moins de 5 s.</T>
      {rounds[n].map((i) => (
        <B
          key={i}
          bg={white}
          label={"🔥".repeat((i % 3) + 1) + "  " + texts[i]}
          on={() => {
            const s = score + clashScore(i, Date.now() - start.current < 5000),
              m = [...moves, i];
            if (n === 2)
              return finish({
                score: s,
                hits: [],
                moves: m,
                daily: false,
                rival: rival?.score,
              });
            change(m);
            set(s);
            start.current = Date.now();
          }}
        />
      ))}
      <T color={blue} center>
        Le perdant fait la vaisselle.
      </T>
    </>
  );
}
