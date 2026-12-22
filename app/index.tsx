import { leaveDirectory } from "../src/clan-room";
import { randomUUID } from "expo-crypto";
import { PoliticalQuiz } from "../src/v3/quiz";
import { countEvent } from "../src/lib/analytics/client";
import { reveillonId } from "../src/lib/pack";
import { backend, backendEnabled } from "../src/lib/backend";
import {
  TribeMembership,
  ClanList,
  ClanBadge,
  useClan,
} from "../src/tribe-membership";
import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Alert,
  AppState,
  useWindowDimensions,
  type ScrollView,
  AccessibilityInfo,
  Text,
  Pressable,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import * as Linking from "expo-linking";
import { useFonts } from "expo-font";
import { BricolageGrotesque_800ExtraBold } from "@expo-google-fonts/bricolage-grotesque";
import { DMSans_600SemiBold } from "@expo-google-fonts/dm-sans";
import { SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk";
import {
  T,
  B,
  Page,
  Panel,
  Mascot,
  MovingMascot,
  Bar,
  Stamp,
  Shot,
  Check,
  Field,
  white,
  ink,
  paper,
  yellow,
  pink,
  blue,
  orange,
  mint,
  row,
  tap,
  box,
} from "../src/ui";
import {
  all,
  candidate,
  qs,
  result,
  feast,
  blocked,
  type Mode,
  type Verdict,
} from "../src/model";
import { useProfile } from "../src/profile";
import { day, silence } from "../src/config/dates";
import {
  aliasOK,
  tableOK,
  shuffle,
  grid,
  labels,
  families,
  seed,
  newsletter,
} from "../src/lib/game";
import { pack, unpack, type Challenge } from "../src/lib/links";
import { session } from "../src/lib/session";
import { compatibility, compareRoast } from "../src/lib/viral";
import { shop, ads } from "../src/lib/monetization";
import type { Answer } from "../src/lib/result/engine";
import { Camera, purge, type Photo } from "../src/photo";
import { Question, Scan, Confetti } from "../src/scan";
import { Quiz, Duel, type Score } from "../src/play";
import { Cards } from "../src/cards";
import xmas from "../data/christmas-mode.json";
import uncle from "../data/denonce-ton-oncle.json";
import tribes from "../data/tribus.json";
import clashes from "../data/duel-clashs.json";
const policy =
  "15 ans minimum. 100 % parodique, pas un sondage. Ta photo reste sur le téléphone. Pas de photo de star, de moins de 15 ans, ni prise à l’insu.";
const refusal =
  "On ne dénonce que les gens de la famille. Les stars, elles, ont des avocats.";
const blank = () => Array<string>(6).fill("");
const menu = [
  ["📸", "Scanner ma tête", "Moi"],
  ["🤳", "Scanner un pote", "Un pote"],
  ["🎄", "Repas de Noël", "Noël"],
  ["🕵️", "Dénonce ton oncle", "Oncle"],
  ["🔥", "Duel de clashs", "duel"],
  ["🎯", "Qui vote quoi ?", "quiz"],
];
export default function App() {
  const [fonts, error] = useFonts({
    BricolageGrotesque_800ExtraBold,
    DMSans_600SemiBold,
    SpaceGrotesk_700Bold,
  });
  const { p, save, load, erase } = useProfile();
  const params = useLocalSearchParams<{ kind?: string; code?: string }>();
  const { height, width } = useWindowDimensions();
  const quizScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [games, showGames] = useState(false);
  const [screen, go] = useState("splash"),
    [ok, check] = useState(false),
    [name, setName] = useState(""),
    [names, setNames] = useState(blank),
    [mode, setMode] = useState<Mode>("Moi"),
    [pace, setPace] = useState<"full" | "express">("full");
  const [photo, setPhoto] = useState<Photo>(),
    [questions, setQ] = useState(qs),
    [answers, setA] = useState<Answer[]>([]),
    [v, setV] = useState<Verdict>(),
    [roll, setRoll] = useState(0),
    [table, seat] = useState<ReturnType<typeof feast>>([]);
  const [daily, setDaily] = useState(true),
    [timed, timer] = useState(true),
    [score, setScore] = useState<Score>(),
    [secret, mask] = useState(false),
    [email, setEmail] = useState(""),
    [opt, agree] = useState(false),
    [muted, mute] = useState(silence()),
    [system, setSystem] = useState(false),
    [busy, wait] = useState(false);
  const [incoming, receive] = useState<Challenge | null>(),
    [guess, choose] = useState(-1),
    [origin, from] = useState("home"),
    [returnTo, comeBack] = useState("home");
  const clan = useClan();
  const [browsedTribe, selectTribe] = useState(all[0]);
  const last = useRef(""),
    ready = useRef(false),
    reduce = p.reduce || system;
  useEffect(() => {
    purge();
    let active = true;
    Promise.all([load(), new Promise((r) => setTimeout(r, 1050))]).then(() => {
      if (active) {
        ready.current = true;
        countEvent("app_open");
        go(useProfile.getState().p.adult ? "home" : "gate");
      }
    });
    AccessibilityInfo.isReduceMotionEnabled().then(setSystem);
    const a = AccessibilityInfo.addEventListener(
        "reduceMotionChanged",
        setSystem,
      ),
      b = AppState.addEventListener("change", () => mute(silence())),
      id = setInterval(() => mute(silence()), 1000);
    return () => {
      active = false;
      a.remove();
      b.remove();
      clearInterval(id);
    };
  }, [load]);
  useEffect(() => {
    if (params.kind && params.code && last.current !== params.code) {
      last.current = params.code;
      countEvent("challenge_open");
      receive(
        unpack(
          params.kind,
          params.code,
          all.map((c) => c.id),
          blocked,
        ),
      );
      choose(-1);
      if (ready.current && useProfile.getState().p.adult) go("invite");
    }
  }, [params.kind, params.code]);

  useEffect(() => {
    const events: Record<string, string> = {
      scan: "scan_start",
      result: "result_view",
      cards: "share_open",
      tribe: "tribe_view",
      play: "quiz_start",
      duel: "duel_start",
      shop: "paywall_view",
    };
    if (events[screen]) countEvent(events[screen]);
  }, [screen]);

  function reset() {
    showGames(false);
    purge();
    setV(undefined);
    setPhoto(undefined);
    setName("");
    setNames(blank());
    check(false);
    setA([]);
    seat([]);
    setScore(undefined);
    setRoll(0);
    setEmail("");
    agree(false);
    mask(false);
    receive(undefined);
    choose(-1);
    setMode("Moi");
  }
  function home() {
    reset();
    go("home");
  }
  function begin(m: Mode) {
    setMode(m);
    check(false);
    setName("");
    setNames(blank());
    go(m === "Moi" ? "camera" : "consent");
  }
  function enterLab() {
    save({
      adult: true,
      analytics: false,
      analyticsAsked: false,
      consents: [...p.consents, "AGE_V2 " + new Date().toISOString() + " 15+"],
    });
    countEvent("onboarding_complete");
    go("home");
  }
  function askAnalytics(yes: boolean) {
    save({
      analytics: yes,
      analyticsAsked: true,
      consents: [
        ...p.consents,
        "ANALYTICS_V1 " + new Date().toISOString() + " " + yes,
      ],
    });
  }
  function start(a: Answer[], ph: Photo, r = 0) {
    if (r > 0) countEvent("reroll");
    else if (a.length === 4) countEvent("questions_complete");
    setA(a);
    setRoll(r);
    setV(
      result(
        mode === "Un pote" ? randomUUID().replace(/-/g, "") : ph.hash,
        a,
        r,
      ),
    );
    go("scan");
  }
  function got(ph: Photo) {
    countEvent("camera_shot");
    setPhoto(ph);
    if (mode === "Un pote") start([], ph);
    else if (mode === "Noël") go("table");
    else if (mode === "Oncle")
      start([{ questionId: "oncle", choiceId: name }], ph);
    else {
      setQ(shuffle(qs).slice(0, 4));
      go("question");
    }
  }
  function log(label: string, badge: string, extra = 0) {
    save({
      points: p.points + extra,
      badges: [...new Set([...p.badges, badge])],
      history: [day() + " · " + label, ...p.history].slice(0, 12),
    });
  }
  function finish(s: Score) {
    setScore(s);
    countEvent(s.moves.length ? "duel_complete" : "quiz_complete");
    const duel = s.moves.length > 0,
      again = s.daily && p.date === day();
    log(
      (duel ? "Duel" : "Quiz") + " · " + s.score + " pts",
      duel
        ? s.score >= 9
          ? "Champion du clash"
          : "Petite étincelle"
        : s.hits.every(Boolean)
          ? "Sans faute"
          : "Détective",
      again ? 0 : s.score,
    );
    if (s.daily && !again)
      save({
        date: day(),
        streak:
          p.date === day(new Date(Date.now() - 86400000)) ? p.streak + 1 : 1,
      });
    go("score");
  }
  function cards(hidden = false) {
    mask(hidden);
    go("cards");
  }
  function pay() {
    from(screen);
    go("shop");
  }
  function gazette() {
    comeBack(screen);
    agree(false);
    setEmail("");
    go("mail");
  }
  function makeLink(alias: string) {
    if (score && !score.moves.length) return "";
    const c: Challenge | undefined = score
      ? { kind: "duel", moves: score.moves, score: score.score }
      : v && !table.length
        ? { kind: "d", alias, lines: v.lines, guess }
        : undefined;
    return c ? Linking.createURL(c.kind + "/" + pack(c)) : "";
  }
  const newsletterEnabled =
    backendEnabled && process.env.EXPO_PUBLIC_NEWSLETTER === "true";
  const friend = incoming?.kind === "d" ? incoming : undefined;
  const versus = incoming?.kind === "vs" ? incoming : undefined;
  const clanInvite = incoming?.kind === "clan" ? incoming : undefined;
  const time = day(),
    used = p.challengeDay === time ? p.challenges : 0,
    unlimited =
      !__DEV__ ||
      shop.hasEntitlement("potes_illimites") ||
      shop.hasEntitlement("saison");
  function page(
    children: React.ReactNode,
    bg = paper,
    back?: () => void,
    exit = true,
  ) {
    return (
      <Page
        scrollRef={screen === "v3" ? quizScroll : undefined}
        key={screen}
        reduce={reduce}
        home={exit ? home : undefined}
        back={back}
        bg={bg}
      >
        {children}
      </Page>
    );
  }
  if (muted)
    return page(
      <>
        <Mascot />
        <T bold size={36}>
          On se tait, on va voter. Revenez demain.
        </T>
      </>,
      yellow,
      undefined,
      false,
    );
  if ((!fonts && !error) || screen === "splash")
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: yellow,
          justifyContent: "center",
          alignItems: "center",
          gap: 18,
        }}
      >
        <MovingMascot size={230} intro reduce={reduce} />
        <Text style={{ fontWeight: "900", fontSize: 42, color: ink }}>
          Votomaton
        </Text>
      </View>
    );
  if (screen === "gate" || screen === "intro" || screen === "age")
    return page(
      <>
        <Mascot size={180} />
        <T bold size={36}>
          Ta tête à l’Élysée ?
        </T>
        <T>
          Un selfie, trois questions express ou dix pour le scan complet.
          Verdict parodique, zéro sondage.
        </T>
        <T size={14}>{policy}</T>
        <B label="J’ai 15 ans ou plus" bg={blue} on={enterLab} />
        <T size={13} center>
          Un tap. Tu arrives direct au scan.
        </T>
      </>,
      yellow,
      undefined,
      false,
    );
  if (screen === "v3")
    return page(
      <PoliticalQuiz
        scrollRef={quizScroll}
        reduce={reduce}
        pace={pace}
        friend={() => begin("Un pote")}
        onUnlock={() => save({ bonus: true, invites: p.invites + 1 })}
      />,
    );
  if (screen === "home" && incoming === undefined)
    return page(
      <>
        <View style={{ ...row, justifyContent: "space-between" }}>
          <T mono>ÉDITION 2027</T>
          <B
            label={"Profil · " + p.points + " pts"}
            small
            bg={white}
            on={() => go("profile")}
          />
        </View>
        <ClanBadge open={() => go("tribes")} />
        {versus && session.top.length >= 3 && (
          <Panel bg={mint}>
            <T bold size={22}>
              Toi vs {versus.alias}
            </T>
            <T>
              {
                compatibility(
                  session.top.map((l) => ({ id: l.id, percent: l.percent })),
                  versus.lines.map((l) => ({
                    id: l.candidateId,
                    percent: l.percent,
                  })),
                ).score
              }{" "}
              % de compatibilité de dîner
            </T>
            <T>
              {compareRoast(
                compatibility(
                  session.top.map((l) => ({ id: l.id, percent: l.percent })),
                  versus.lines.map((l) => ({
                    id: l.candidateId,
                    percent: l.percent,
                  })),
                ).score,
                session.top[0]?.id === versus.lines[0]?.candidateId,
              )}
            </T>
            {session.top.slice(0, 5).map((l, i) => (
              <T key={l.id} size={14}>
                Toi #{i + 1} {candidate(l.id).name} · Pote #
                {versus.lines[i]
                  ? candidate(versus.lines[i].candidateId).name
                  : "—"}
              </T>
            ))}
          </Panel>
        )}
        {!p.analyticsAsked && p.opens > 1 && (
          <Panel bg={white}>
            <T size={14}>
              Stats anonymes facultatives, sans photo ni résultat. Tu peux
              zapper.
            </T>
            <View style={row}>
              <B flex small label="OK" on={() => askAnalytics(true)} />
              <B
                flex
                small
                bg={white}
                label="Plus tard"
                on={() => askAnalytics(false)}
              />
            </View>
          </Panel>
        )}
        <View
          style={{
            ...box,
            backgroundColor: yellow,
            flexGrow: games ? 0 : 1,
            justifyContent: "space-evenly",
            padding: 18,
            gap: 12,
          }}
        >
          <T center size={games ? 25 : Math.min(46, width * 0.112)} bold>
            Ta tête à l’Élysée ?
          </T>
          {!games && (
            <MovingMascot
              reduce={reduce}
              size={Math.min(width * 0.63, height * (clan ? 0.19 : 0.28), 280)}
            />
          )}
          {!games && (
            <T center size={17}>
              Un selfie, un verdict. Express en 15 secondes, ou 10 questions.
            </T>
          )}
          <B
            label="Scan Express ⚡"
            bg={blue}
            on={() => {
              setPace("express");
              go("v3");
            }}
          />
          <B
            label="Scan complet · 10 questions"
            bg={white}
            on={() => {
              setPace("full");
              go("v3");
            }}
          />
          {!games && (
            <T center size={13}>
              Ton selfie reste sur ton téléphone. Tes réponses font le
              classement.
            </T>
          )}
        </View>
        <B
          small
          label={games ? "Fermer les jeux ↑" : "Jouer entre amis ↓"}
          on={() => showGames(!games)}
          bg={white}
        />
        {games && (
          <>
            <B
              label="🎲  Tirer le double de mon pote"
              on={() => begin("Un pote")}
              bg={white}
            />
            {[2, 4].map((a) => (
              <View key={a} style={{ ...row, alignItems: "stretch" }}>
                {menu.slice(a, a + 2).map(([emoji, label, m], i) => (
                  <Pressable
                    accessibilityLabel={label}
                    accessibilityRole="button"
                    key={m}
                    onPress={() => {
                      tap();
                      if (m === "quiz" || m === "duel") go(m);
                      else if (
                        m === "Oncle" &&
                        !(p.bonus || p.shares > 0 || p.invites > 0)
                      )
                        go("gatebonus");
                      else begin(m as Mode);
                    }}
                    style={({ pressed }) => ({
                      ...box,
                      flex: 1,
                      backgroundColor: [mint, pink, orange, "#C3B6FF"][
                        a + i - 2
                      ],
                      padding: 14,
                      opacity: pressed ? 0.72 : 1,
                      borderBottomWidth: pressed ? 3 : 7,
                    })}
                  >
                    <T size={30}>{emoji}</T>
                    <T bold size={20}>
                      {label}
                    </T>
                  </Pressable>
                ))}
              </View>
            ))}
          </>
        )}
      </>,
      paper,
      undefined,
      false,
    );
  if (screen === "consent")
    return page(
      <>
        <T size={60}>
          {mode === "Noël" ? "🎄" : mode === "Oncle" ? "🕵️" : "🤳"}
        </T>
        <T bold size={33}>
          {mode === "Noël"
            ? "Toute la table est partante ?"
            : mode === "Oncle"
              ? "Dénonce ton oncle"
              : "Ton pote est au courant ?"}
        </T>
        <T>
          {mode === "Un pote"
            ? "Une photo avec son accord. On tire un double politique au hasard, puis tu peux lui envoyer la carte."
            : policy}
        </T>
        {mode === "Oncle" && (
          <>
            <Field hint="Surnom du suspect" value={name} on={setName} />
            {!!name && !aliasOK(name, blocked) && <T>{refusal}</T>}
          </>
        )}
        <Check
          label={
            mode === "Noël"
              ? xmas.consent_checkbox
              : mode === "Oncle"
                ? uncle.consent_checkbox
                : "Oui, il/elle est d’accord pour se faire clasher."
          }
          value={ok}
          on={check}
        />
        <B
          label="Continuer →"
          disabled={!ok || (mode === "Oncle" && !aliasOK(name, blocked))}
          on={() => {
            save({
              consents: [
                ...p.consents,
                "PHOTO_V1 " + new Date().toISOString() + " oui",
              ].slice(-50),
            });
            go("camera");
          }}
        />
      </>,
    );
  if (screen === "camera")
    return page(
      <Camera
        mode={mode}
        done={got}
        switchMode={() => begin(mode === "Moi" ? "Un pote" : "Moi")}
      />,
    );
  if (screen === "table" && photo)
    return page(
      <>
        <T size={32} bold>
          Vous êtes combien ?
        </T>
        <View style={{ ...row, justifyContent: "space-around" }}>
          <B
            label="−"
            on={() => setNames(names.slice(0, -1))}
            disabled={names.length <= 2}
          />
          <T size={34} mono>
            {names.length}
          </T>
          <B
            label="+"
            on={() => setNames([...names, ""])}
            disabled={names.length >= 12}
          />
        </View>
        <T>Surnoms facultatifs. Pas de noms de stars.</T>
        {names.map((s, i) => (
          <Field
            key={i}
            hint={"Convive " + (i + 1)}
            value={s}
            on={(t) => setNames(names.map((x, j) => (i === j ? t : x)))}
          />
        ))}
        {!tableOK(names, ok, blocked) && <T>{refusal}</T>}
        <B
          label="Scanner la tablée"
          disabled={!tableOK(names, ok, blocked)}
          on={() => {
            const list = feast(
              photo.hash,
              names.map((s, i) => s || "Convive " + (i + 1)),
            );
            seat(list);
            setV(list[0].r);
            go("scan");
          }}
        />
      </>,
    );
  if (screen === "question" && photo) {
    const q = questions[answers.length];
    return page(
      <Question
        key={q.id}
        q={q}
        n={answers.length}
        choose={(i) => {
          const a = [
            ...answers,
            { questionId: q.id, choiceId: q.choices[i].id },
          ];
          if (a.length === 4) start(a, photo);
          else setA(a);
        }}
      />,
    );
  }
  if (screen === "scan" && photo && v)
    return page(
      <Scan
        v={v}
        p={photo}
        reduce={reduce}
        group={!!table.length}
        end={() => {
          if (mode === "Noël") countEvent("christmas_mode_result");
          if (mode === "Oncle") countEvent("denounce_create");
          tap();
          log(
            mode === "Noël" ? "Réveillon" : "Scan du labo",
            mode === "Oncle"
              ? "Dénonciateur officiel"
              : mode === "Noël"
                ? "Chef de table"
                : "Premier roast",
          );
          go("result");
        }}
      />,
      mint,
    );
  if (screen === "result" && table.length)
    return page(
      <>
        {!reduce && <Confetti />}
        <Stamp>PALMARÈS DU RÉVEILLON</Stamp>
        <T bold size={34}>
          Qui va gâcher le réveillon ?
        </T>
        <Panel bg={pink}>
          <T bold size={26}>
            {table[0].phrase}
          </T>
        </Panel>
        <B label="Partager le palmarès →" on={() => cards()} />
        {table.map(({ name, title, r }, i) => (
          <Panel key={i}>
            <T bold size={22}>
              {i + 1}. {name}
            </T>
            <T>{title}</T>
            <T mono size={14}>
              {r.c.emoji} {r.c.tribe_name}
            </T>
            {r.lines.map((l) => (
              <T key={l.candidateId} size={13}>
                {l.percent} % · {candidate(l.candidateId).name}
              </T>
            ))}
          </Panel>
        ))}
      </>,
    );
  if (screen === "result" && v && photo)
    return page(
      <>
        {!reduce && <Confetti />}
        <Stamp>
          {mode === "Oncle" ? "AVIS DE RECHERCHE" : "VERDICT DU LABO"}
        </Stamp>
        <Panel
          bg={
            v.rarity === "Mythique"
              ? yellow
              : v.rarity === "Rare"
                ? "#D8CFFF"
                : white
          }
        >
          <View style={row}>
            <Shot uri={photo.uri} size={91} frame={photo.frame} />
            <View style={{ flex: 1 }}>
              <T mono size={12}>
                {mode === "Oncle" ? name + " · " : ""}
                {v.rarity.toUpperCase()} · {v.lines[0].percent} %
              </T>
              <T bold size={27}>
                {v.c.name}
              </T>
              <T size={14}>
                {mode === "Un pote"
                  ? "Ton binôme de campagne, tiré au sort."
                  : "Désolé."}
              </T>
            </View>
          </View>
          <T bold size={18}>
            {v.c.emoji} {v.c.tribe_name}
          </T>
          <T>{v.roast}</T>
          {v.lines.map((l) => (
            <Bar
              key={l.candidateId}
              reduce={reduce}
              label={candidate(l.candidateId).name}
              n={l.percent}
              color={candidate(l.candidateId).color}
            />
          ))}
        </Panel>
        <T size={13} center>
          100 % parodique. 0 % sondage.
        </T>
        {friend && (
          <Panel bg={mint}>
            <T bold size={21}>
              Avec {friend.alias} ·{" "}
              {Math.floor(seed(v.key + friend.lines[0].candidateId)() * 101)} %
              de compatibilité de dîner
            </T>
            <T>
              {friend.alias} ·{" "}
              {candidate(friend.lines[0].candidateId).tribe_name}
            </T>
            <T>
              Toi {guess}/1{" "}
              {friend.guess !== -1
                ? " · Adversaire " + friend.guess + "/1"
                : " · Renvoie le défi pour comparer."}
            </T>
          </Panel>
        )}
        <View style={row}>
          <B flex label="Partager" bg={blue} on={() => cards()} />
          <B flex label="Défier" on={() => cards(true)} />
        </View>
        <Panel>
          <T bold size={22}>
            Les dosages du labo
          </T>
          {Object.values(v.meters).map((n, i) => (
            <Bar
              key={i}
              reduce={reduce}
              label={
                ["Mauvaise foi", "Talent pour la dispute", "Envie de fromage"][
                  i
                ]
              }
              n={n}
            />
          ))}
        </Panel>
        <B label="Voir ce clan" bg={mint} on={() => go("tribe")} />
        <B
          label={"Relancer le scan" + (p.reroll !== time ? " · gratuit" : "")}
          disabled={busy}
          on={() => {
            if (
              !__DEV__ ||
              p.reroll !== time ||
              shop.hasEntitlement("saison")
            ) {
              save({ reroll: time });
              start(answers, photo, roll + 1);
            } else if (p.opens > 1) go("reward");
            else if (p.shares > 0) pay();
            else
              Alert.alert(
                "Relance utilisée",
                "Ta prochaine relance gratuite sera disponible demain.",
              );
          }}
        />
        <B
          label="Dénonce ton oncle"
          bg={white}
          on={() => {
            reset();
            if (p.bonus || p.shares > 0 || p.invites > 0) begin("Oncle");
            else go("gatebonus");
          }}
        />
        <B
          small
          label="Signaler"
          on={() => {
            from(screen);
            go("report");
          }}
        />
      </>,
    );
  if (screen === "tribes")
    return page(
      <ClanList
        select={(c) => {
          selectTribe(c);
          go("tribeDetail");
        }}
      />,
      paper,
      () => go("profile"),
    );
  if ((screen === "tribe" && v) || screen === "tribeDetail") {
    const member = screen === "tribeDetail" ? browsedTribe : v!.c;
    const tribe = tribes[member.tribe_id as keyof typeof tribes];
    return page(
      <>
        <T size={53}>{member.emoji}</T>
        <T bold size={34}>
          {member.tribe_name}
        </T>
        <T>{member.name}</T>
        <TribeMembership
          id={member.tribe_id}
          done={() => go(screen === "tribe" ? "result" : "profile")}
        />
        <Panel bg={mint}>
          <T bold size={23}>
            {member.tribe_slogan}
          </T>
          <T>{member.tribe_rule}</T>
          <T>🎵 {tribe?.hymne}</T>
        </Panel>
        <T bold size={22}>
          Défi de la semaine
        </T>
        <T>{tribe?.defi}</T>
        <T bold size={24}>
          Le mur des clashs
        </T>
        {member.roast_lines.map((l) => (
          <Panel key={l}>
            <T>{l}</T>
          </Panel>
        ))}
      </>,
      paper,
      () => go(screen === "tribeDetail" ? "tribes" : "result"),
    );
  }
  if (screen === "cards")
    return page(
      <Cards
        v={v}
        mode={mode}
        photo={photo}
        table={table.length ? table : undefined}
        score={score}
        name={name}
        secret={secret}
        makeLink={makeLink}
        allowed={() => {
          if (secret && !unlimited && used >= 3) {
            pay();
            return false;
          }
          return true;
        }}
        shared={() => {
          countEvent("share_complete");
          save({
            shares: p.shares + 1,
            ...(secret ? { challenges: used + 1, challengeDay: time } : {}),
          });
          if (newsletterEnabled && p.shares === 2) gazette();
        }}
      />,
      paper,
      () => go(score ? "score" : "result"),
    );
  if (screen === "gatebonus")
    return page(
      <>
        <T bold size={32}>
          Mode bonus verrouillé
        </T>
        <T>
          Le scan principal reste gratuit. Dénonce ton oncle et le Roast sans
          filtre se débloquent en invitant 1 pote, ou pour 1,99 €.
        </T>
        <B
          label="Inviter 1 pote"
          bg={blue}
          on={() => {
            save({ invites: p.invites + 1, bonus: true });
            begin("Oncle");
          }}
        />
        <B
          label="Débloquer · 1,99 €"
          on={async () => {
            const bought = await shop.purchase("votomaton.roast.sansfiltre");
            if (bought.success) {
              save({ bonus: true });
              begin("Oncle");
            } else
              Alert.alert(
                "Achat indisponible",
                "Produit à créer : votomaton.roast.sansfiltre",
              );
          }}
        />
        <B small label="Retour" on={home} />
      </>,
    );
  if (screen === "invite" || screen === "home") {
    if (!incoming)
      return page(
        <>
          <Mascot />
          <T bold size={32}>
            Ce lien a fait trop de raclette.
          </T>
        </>,
      );
    if (clanInvite)
      return page(
        <>
          <T bold size={32}>
            Un clan t’attend
          </T>
          <T>
            Code {clanInvite.code}. Rejoins le QG, fais ton scan, ramène tes
            potes.
          </T>
          <B
            label="Entrer dans le clan"
            bg={blue}
            on={() => {
              save({ clanId: clanInvite.tribe, invites: p.invites + 1 });
              receive(undefined);
              go("tribes");
            }}
          />
        </>,
      );
    if (versus)
      return page(
        <>
          <T bold size={32}>
            {versus.alias} veut comparer
          </T>
          <T>Fais ton scan, puis on pose les deux Top 5 côte à côte.</T>
          {versus.lines.map((l) => (
            <T key={l.candidateId}>
              {l.percent} % · {candidate(l.candidateId).name}
            </T>
          ))}
          <B
            label="Faire mon scan pour comparer"
            bg={blue}
            on={() => {
              setPace("express");
              go("v3");
            }}
          />
        </>,
      );
    if (!friend)
      return page(
        <>
          <T bold size={36}>
            On t’a clashé !
          </T>
          <T>3 manches. Qui fait la vaisselle ?</T>
          <B label="Répliquer 🔥" on={() => go("duel")} />
        </>,
      );
    const c = candidate(friend.lines[0].candidateId),
      rnd = seed(friend.alias);
    const options = shuffle(
      [
        c.family,
        ...shuffle(
          families.filter((f) => f !== c.family),
          rnd,
        ).slice(0, 3),
      ],
      rnd,
    );
    return page(
      <>
        <T bold size={36}>
          {friend.alias} t’a défié !
        </T>
        <T>100 % parodique. Devine la famille tirée par le labo.</T>
        {guess === -1 ? (
          options.map((f) => (
            <B
              key={f}
              label={labels[families.indexOf(f)]}
              on={() => choose(Number(f === c.family))}
            />
          ))
        ) : (
          <>
            <Panel bg={mint}>
              <T size={25} bold>
                {guess ? "Bien joué !" : "Raté !"} {c.emoji} {c.tribe_name}
              </T>
            </Panel>
            <B label="Mon scan pour comparer" on={() => begin("Moi")} />
          </>
        )}
      </>,
    );
  }
  if (screen === "quiz")
    return page(
      <>
        <T bold size={39}>
          Qui vote quoi ?
        </T>
        <Mascot size={150} />
        <T>
          10 personnages fictifs. Devine leur famille avec 3 indices et une
          promesse absurde.
        </T>
        <T>
          +10 par bonne réponse. Double dès 3 d’affilée, triple dès 5. +2 en
          moins de 5 secondes.
        </T>
        <Check value={timed} on={timer} label="Chrono de 12 secondes" />
        <B
          label={p.date === time ? "Rejouer le quiz du jour" : "Quiz du jour"}
          on={() => {
            setDaily(true);
            go("play");
          }}
        />
        <B
          label="Entraînement"
          bg={white}
          on={() => {
            setDaily(false);
            go("play");
          }}
        />
      </>,
      mint,
    );
  if (screen === "play")
    return page(<Quiz daily={daily} timed={timed} finish={finish} />);
  if (screen === "duel")
    return page(
      <Duel
        rival={incoming?.kind === "duel" ? incoming : undefined}
        finish={finish}
      />,
    );
  if (screen === "score" && score)
    return page(
      <>
        {!reduce && <Confetti />}
        <Stamp>{score.moves.length ? "FIN DU DUEL" : "QUI VOTE QUOI ?"}</Stamp>
        <T center bold size={52}>
          {score.score} pts
        </T>
        {score.moves.length ? (
          <>
            <T center bold size={26}>
              {score.rival === undefined
                ? "À ton pote de répondre."
                : score.score === score.rival
                  ? "Égalité. Un lave, l’autre essuie."
                  : score.score > score.rival
                    ? "Tu échappes à la vaisselle !"
                    : "À toi la vaisselle !"}{" "}
              {score.rival !== undefined
                ? "(" + score.rival + " pts en face)"
                : ""}
            </T>
            {score.moves.map((i) => (
              <Panel key={i}>
                <T>{[...clashes.clashes, ...clashes.replies][i]}</T>
              </Panel>
            ))}
          </>
        ) : (
          <>
            <T center size={32} bold>
              {score.hits.filter(Boolean).length}/10
            </T>
            <T center>{grid(score.hits)}</T>
            <T center>🔥 Série quotidienne · {p.streak}</T>
          </>
        )}
        <B
          label={score.moves.length ? "Envoyer le duel" : "Partager ma grille"}
          on={() => cards(!!score.moves.length)}
        />
        <B
          label="Rejouer"
          bg={white}
          on={() => go(score.moves.length ? "duel" : "quiz")}
        />
      </>,
      yellow,
    );
  if (screen === "privacy")
    return page(
      <>
        <T size={32} bold>
          Confidentialité
        </T>
        <T>
          Les photos restent sur ton téléphone. Le quiz utilise tes réponses
          pour établir le classement. Les tirages entre amis sont parodiques.
          Les cartes que tu partages peuvent contenir une photo et un résultat.
        </T>
        <T>
          Le profil, les réglages et le clan sont conservés sur cet appareil. Si
          tu rejoins l’annuaire, le serveur conserve ton clan, un identifiant
          pseudonyme et la date d’inscription. Les membres inscrits voient ton
          pseudo.
        </T>
        <T>
          Dans le quartier général, « Retirer mon pseudo » efface ton
          inscription. « Supprimer mes données » dans Mon labo efface également
          le profil local. Une connexion est nécessaire pour retirer une
          inscription en ligne.
        </T>
        <T>
          Les signalements transmettent leur catégorie. Avec ton accord, des
          compteurs journaliers mesurent les actions de jeu. Le serveur limite
          les requêtes à partir d’une empreinte de l’adresse réseau.
        </T>
        {process.env.EXPO_PUBLIC_PRIVACY_URL && (
          <B
            label="Politique complète"
            on={() =>
              void Linking.openURL(process.env.EXPO_PUBLIC_PRIVACY_URL!)
            }
          />
        )}
        {process.env.EXPO_PUBLIC_CONTACT_EMAIL && (
          <B
            label="Contacter l’équipe"
            on={() =>
              void Linking.openURL(
                "mailto:" + process.env.EXPO_PUBLIC_CONTACT_EMAIL,
              )
            }
          />
        )}
      </>,
      paper,
      () => go("profile"),
    );
  if (screen === "profile")
    return page(
      <>
        <T bold size={38}>
          Mon labo
        </T>
        {clan ? (
          <ClanBadge open={() => go("tribes")} />
        ) : (
          <B label="Découvrir les clans" on={() => go("tribes")} bg={mint} />
        )}
        <Panel bg={mint}>
          <T bold size={24}>
            {p.points} points · 🔥 {p.streak} jour(s)
          </T>
          <T>{p.badges.join("  •  ") || "Ton premier badge t’attend."}</T>
        </Panel>
        <Check
          label="Réduire les animations"
          value={p.reduce}
          on={(reduce) => save({ reduce })}
        />
        <Check
          label="Statistiques anonymes"
          value={p.analytics}
          on={(consentValue) =>
            save({
              analytics: consentValue,
              consents: [
                ...p.consents,
                "ANALYTICS_V1 " + new Date().toISOString() + " " + consentValue,
              ],
            })
          }
        />
        <Check
          label="Son de la révélation"
          value={p.revealSound}
          on={(revealSound) => save({ revealSound })}
        />
        <Check
          label="Vibrations de la révélation"
          value={p.revealHaptic}
          on={(revealHaptic) => save({ revealHaptic })}
        />

        <B
          small
          label="Confidentialité et assistance"
          on={() => go("privacy")}
          bg={white}
        />
        {newsletterEnabled && <B label="La Gazette du dîner" on={gazette} />}
        {__DEV__ && <B label="Pass et achats · démo" bg={white} on={pay} />}
        <B
          small
          label="Signaler"
          on={() => {
            from(screen);
            go("report");
          }}
        />
        <B
          bg={pink}
          label="Supprimer mes données"
          on={() =>
            Alert.alert(
              "Tout effacer sur cet appareil ?",
              "Historique, consentements et préférences seront effacés.",
              [
                { text: "Annuler" },
                {
                  text: "Effacer",
                  style: "destructive",
                  onPress: async () => {
                    if (!(await leaveDirectory())) return;
                    reset();
                    shop.rights.clear();
                    shop.owned.clear();
                    await erase();
                    go("gate");
                  },
                },
              ],
            )
          }
        />
      </>,
    );
  if (screen === "mail")
    return page(
      <>
        <T bold size={34}>
          La Gazette du dîner
        </T>
        {backendEnabled ? (
          <>
            <T>
              Un e-mail de confirmation valide ton inscription. Tu peux te
              désinscrire depuis le lien reçu.
            </T>
            <Field email value={email} on={setEmail} hint="ton@email.fr" />
            <Check
              value={opt}
              on={agree}
              label="Je veux recevoir la Gazette du dîner (1 mail/semaine)"
            />
            <B
              label={busy ? "Envoi…" : "Recevoir le lien de confirmation"}
              disabled={busy || !newsletter(email, opt)}
              on={async () => {
                wait(true);
                try {
                  await backend.subscribe(email, opt);
                  setEmail("");
                  agree(false);
                  Alert.alert(
                    "Vérifie ta boîte mail",
                    "Si l’adresse est nouvelle, tu recevras un lien de confirmation.",
                  );
                } catch (error) {
                  Alert.alert(
                    "Inscription indisponible",
                    error instanceof Error
                      ? error.message
                      : "Réessaie plus tard.",
                  );
                } finally {
                  wait(false);
                }
              }}
            />
          </>
        ) : (
          <T>Les inscriptions à la Gazette ouvriront bientôt.</T>
        )}
      </>,
      paper,
      () => {
        setEmail("");
        agree(false);
        go(returnTo);
      },
    );
  if (screen === "report")
    return page(
      <>
        <T bold size={35}>
          Signaler un souci
        </T>
        <T>
          {backendEnabled
            ? "Seul le motif est envoyé à l’équipe."
            : "Le motif sera enregistré sur cet appareil."}
        </T>
        {[
          ["Photo sans accord", "photo_sans_accord"],
          ["Personnalité publique", "personnalite"],
          ["Blague déplacée", "contenu_blessant"],
          ["Autre problème", "autre"],
        ].map(([label, reason]) => (
          <B
            label={label}
            key={reason}
            disabled={busy}
            on={async () => {
              wait(true);
              try {
                if (backendEnabled) await backend.report(reason);
                else save({ reports: [...p.reports, reason] });
                Alert.alert(
                  backendEnabled
                    ? "Signalement reçu"
                    : "Motif enregistré localement",
                );
              } catch (error) {
                Alert.alert(
                  "Envoi indisponible",
                  error instanceof Error
                    ? error.message
                    : "Réessaie plus tard.",
                );
              } finally {
                wait(false);
              }
            }}
          />
        ))}
      </>,
      paper,
      () => go(origin),
    );
  if (!__DEV__) return page(<B label="Accueil" on={home} />);
  if (screen === "reward" && photo)
    return page(
      <>
        <T bold size={34}>
          Encore un verdict ?
        </T>
        <T>Publicité simulée de 2 secondes. Aucun suivi ni annonce réelle.</T>
        <B
          disabled={busy}
          label={busy ? "Patiente…" : "Accepter la démo et relancer"}
          on={async () => {
            wait(true);
            await ads.init({ personalized: false });
            const reward = await ads.showRewarded();
            wait(false);
            if (reward.rewarded) start(answers, photo, roll + 1);
          }}
        />
        <B label="Découvrir les pass" on={pay} />
      </>,
      paper,
      busy ? undefined : () => go("result"),
      !busy,
    );
  return page(
    <>
      <T bold size={37}>
        La boutique test
      </T>
      <Panel>
        <T>
          Simulation uniquement. Aucun débit, aucun renouvellement. Les accès
          durent le temps de ce test.
        </T>
      </Panel>
      {[
        { id: reveillonId, label: "Pack Réveillon · 1,99 €" },
        {
          id: "votomaton.potes.lifetime",
          label: "Potes illimités · 4,99 € à vie",
        },
        {
          id: "votomaton.roast.sansfiltre",
          label: "Roast sans filtre · 1,99 €",
        },
      ].map(({ id, label }) => (
        <B
          key={id}
          disabled={shop.owned.has(id)}
          label={shop.owned.has(id) ? label + " ✓" : label}
          on={async () => {
            const result = await shop.purchase(id);
            if (result.success) {
              countEvent("purchase_success");
              Alert.alert(
                "Accès test activé",
                id === reveillonId
                  ? "Choisis le cadre Réveillon dans l’aperçu de ta prochaine carte."
                  : "Tes défis sont illimités pour cette session.",
              );
              go(origin);
            }
          }}
        />
      ))}
      <T>
        Le pack ajoute un cadre de Noël et des vannes sur les cartes. Le pass
        débloque les défis illimités.
      </T>
      <B
        bg={white}
        label="Restaurer mes achats"
        on={async () =>
          Alert.alert(
            (await shop.restore()).entitlements.length
              ? "Accès test restaurés"
              : "Aucun achat test",
          )
        }
      />
    </>,
    paper,
    () => go(origin),
  );
}
