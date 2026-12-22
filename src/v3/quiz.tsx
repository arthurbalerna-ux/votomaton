import React, { useState, useRef } from "react";
import {
  View,
  Linking,
  Alert,
  PixelRatio,
  type ScrollView,
} from "react-native";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import * as Library from "expo-media-library";
import Animated, { FadeInRight, FadeInDown } from "react-native-reanimated";
import questions from "../../data/quiz-10.json";
import matrix from "../../data/quiz-matrix.json";
import calibration from "../../data/calibration.json";
import jokes from "../../data/photo-roasts.json";
import spicy from "../../data/roast-sans-filtre.json";
import { countEvent } from "../lib/analytics/client";
import { calculate, type Answer, type Result } from "./engine";
import { Head, PhotoCredits, credits } from "./portraits";
import { RankingRow, SharePoster } from "./ranking";
import { Reveal } from "./reveal";
import { ShareClip } from "./share-clip";
import { candidate } from "../model";
import { Camera, purge, discard, type Photo } from "../photo";
import {
  ClanBadge,
  ClanList,
  useClan,
  TribeMembership,
} from "../tribe-membership";
import { useProfile } from "../profile";
import { B, T, Panel, Shot, row, white, mint, yellow, blue, pink } from "../ui";
import { silence } from "../config/dates";
import { bonusUnlocked, roastPrice, roastProductId } from "../lib/viral";
import { shop } from "../lib/monetization";
import { rememberTop } from "../lib/session";
const questionsList = questions.questions;
const expressIndex = [0, 2, 7];

function resultRoast(winnerId: string, answers: Answer[]) {
  const lines = candidate(winnerId).user_roasts;
  const pick =
    lines[(answers.filter(Boolean).length + winnerId.length) % lines.length];
  return pick;
}
function source(url: string) {
  if (/^https:\/\//.test(url))
    void Linking.openURL(url).catch(() => Alert.alert("Ouverture impossible"));
}
export function PoliticalQuiz({
  scrollRef,
  reduce,
  friend,
  pace = "full",
  onUnlock,
}: {
  reduce: boolean;
  scrollRef: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
  friend: () => void;
  pace?: "full" | "express";
  onUnlock?: () => void;
}) {
  const clan = useClan();
  const [welcome, setWelcome] = useState(false);
  const [selected, select] = useState<ReturnType<typeof candidate>>();
  const [stage, go] = useState("photo"),
    [i, setI] = useState(0),
    [a, setA] = useState<Answer[]>(() => Array(10).fill(null)),
    [photo, setPhoto] = useState<Photo>(),
    [r, setResult] = useState<Result>(),
    [tags, setTags] = useState<string[]>([]),
    [hidden, hide] = useState<string[]>([]),
    [allLines, expand] = useState(false),
    [guess, setGuess] = useState(true),
    [story, setStory] = useState(true),
    [working, wait] = useState(false);
  const deck =
    pace === "express"
      ? expressIndex.map((n) => questionsList[n])
      : questionsList;
  React.useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [stage, i, scrollRef]);
  const { p, save } = useProfile(),
    ref = useRef<React.ComponentRef<typeof View>>(null);
  const q = deck[i],
    answered = a.filter(Boolean).length;
  function answer(option: number) {
    const next = [...a];
    const slot = pace === "express" ? expressIndex[i] : i;
    next[slot] = { o: option };
    setA(next);
    if (i < deck.length - 1) {
      setI(i + 1);
      return;
    }
    const result = calculate({
      matrix,
      calib: calibration,
      answers: next,
      priorities: next.map(() => false),
    });
    countEvent("quiz_complete");
    setResult(result);
    setWelcome(!clan);
    if (!clan) save({ clanId: candidate(result.winner).tribe_id });
    rememberTop(
      result.lines
        .filter((l) => !l.unranked)
        .slice(0, 5)
        .map((l) => ({ id: l.id, percent: l.percent })),
    );
    go("reveal");
  }
  function restart() {
    purge();
    setA(Array(10).fill(null));
    setI(0);
    setPhoto(undefined);
    setResult(undefined);
    setTags([]);
    hide([]);
    expand(false);
    go("photo");
  }
  const footer = (
    <T center size={13}>
      Parodie · Affinités calculées à partir de tes réponses.
    </T>
  );
  if (stage === "photo")
    return (
      <Camera
        mode="Moi"
        switchMode={friend}
        done={(ph) => {
          countEvent("camera_shot");
          countEvent("quiz_start");
          setPhoto(ph);
          go("quiz");
        }}
      />
    );
  if (stage === "quiz")
    return (
      <Animated.View
        key={i}
        entering={reduce ? undefined : FadeInRight.duration(215)}
        style={{ gap: 13 }}
      >
        <View style={row}>
          {photo && <Shot uri={photo.uri} size={54} frame={photo.frame} />}
          <View style={{ flex: 1, gap: 8 }}>
            <T mono size={13}>
              {pace === "express" ? "EXPRESS · " : ""}
              {i + 1}/{deck.length} · {q.label}
            </T>
            <View
              style={{ height: 7, backgroundColor: "#DED9CF", borderRadius: 8 }}
            >
              <View
                style={{
                  height: 7,
                  width: (((i + 1) / deck.length) * 100 + "%") as `${number}%`,
                  backgroundColor: blue,
                  borderRadius: 8,
                }}
              />
            </View>
          </View>
        </View>
        <T bold size={26}>
          {q.prompt}
        </T>
        {q.options.map((o) => (
          <B
            key={o.option_index}
            small
            bg={a[i]?.o === o.option_index ? mint : white}
            label={o.text}
            on={() => answer(o.option_index)}
          />
        ))}
        <B
          small
          label={i ? "← Question précédente" : "← Reprendre la photo"}
          on={() => {
            if (i) setI(i - 1);
            else restart();
          }}
        />
      </Animated.View>
    );
  const categories = jokes.categories.filter((c) =>
    ["tenue", "fond", "lumiere", "angle_selfie"].includes(c.id),
  );
  if (stage === "details")
    return (
      <>
        <T bold size={30}>
          Qu’y a-t-il sur ton selfie ?
        </T>
        {photo && <Shot uri={photo.uri} size={100} />}
        <T>Choisis un détail par catégorie pour tes quatre vannes.</T>
        {categories.map((c, k) => (
          <Panel key={c.id}>
            <T bold>{c.label}</T>
            {Object.keys(c.tags).map((t) => (
              <B
                key={t}
                small
                bg={tags[k] === t ? mint : white}
                label={t.replaceAll("_", " ")}
                on={() => {
                  const next = [...tags];
                  next[k] = t;
                  setTags(next);
                }}
              />
            ))}
          </Panel>
        ))}
        <B
          label="Voir les vannes"
          disabled={tags.filter(Boolean).length !== 4}
          on={() => go("jokes")}
        />
        <B label="Retour au résultat" on={() => go("result")} />
      </>
    );
  if (stage === "jokes")
    return (
      <>
        <T bold size={30}>
          Les notes du labo
        </T>
        {categories.map((c, k) => {
          const joke = (c.tags as Record<string, string[] | undefined>)[
            tags[k]
          ]?.[0];
          return joke && !hidden.includes(joke) ? (
            <Panel key={c.id}>
              <T>{joke}</T>
              <B
                small
                label="Signaler et masquer"
                on={() => {
                  hide([...hidden, joke]);
                  save({
                    reports: [
                      ...p.reports,
                      "Vanne V3 · " + c.id + "/" + tags[k],
                    ],
                  });
                }}
              />
            </Panel>
          ) : null;
        })}
        <B label="Retour au résultat" on={() => go("result")} />
      </>
    );
  if (!r) return null;
  const winner = candidate(r.winner),
    top = r.lines.find((l) => l.id === r.winner)!;
  if (stage === "reveal")
    return (
      <Reveal
        selfie={photo?.uri}
        winner={r.winner}
        percent={top.percent}
        reduce={reduce}
        sound={p.revealSound}
        haptic={p.revealHaptic}
        end={() => {
          countEvent("result_view");
          go("result");
        }}
      />
    );
  if (stage === "clans")
    return (
      <>
        <B small label="← Mon résultat" on={() => go("result")} />
        <ClanList
          select={(c) => {
            select(c);
            go("clanDetail");
          }}
        />
      </>
    );
  if (stage === "clanDetail" && selected)
    return (
      <>
        <B small label="← Tous les clans" on={() => go("clans")} />
        <Panel bg={mint}>
          <Head id={selected.id} size={90} />
          <T center>{selected.name}</T>
          <T center bold size={26}>
            {selected.emoji} {selected.tribe_name}
          </T>
          <T center>{selected.tribe_slogan}</T>
          <T>{selected.tribe_rule}</T>
        </Panel>
        <TribeMembership
          id={selected.tribe_id}
          done={() => {
            setWelcome(false);
            go("result");
          }}
        />
      </>
    );
  if (stage === "credits")
    return (
      <>
        <B label="← Résultat" on={() => go("result")} />
        <PhotoCredits />
      </>
    );
  if (stage === "why") {
    const best = r.matches.filter((d) => d.score > 0).slice(0, 3),
      gap = [...r.matches]
        .filter((d) => d.score < 1)
        .sort((a, b) => a.score - b.score)[0];
    return (
      <>
        <T bold size={32}>
          Pourquoi {winner.name} ?
        </T>
        <T>
          {r.common} thèmes documentés en commun sur {answered} réponses.
        </T>
        {[
          ...best.map((d) => ({ d, title: "Point de rapprochement" })),
          ...(gap ? [{ d: gap, title: "Plus grand écart" }] : []),
        ].map(({ d, title }) => (
          <Panel key={title + d.q}>
            <T mono size={13}>
              {title.toUpperCase()}
            </T>
            <T bold>{questionsList[d.q - 1].label}</T>
            <T>Ton choix · {questionsList[d.q - 1].options[d.option].short}</T>
            {d.cell.measures?.map((m, k) => (
              <T key={k} size={15}>
                {m.title}
                {m.date ? " · " + m.date : " · date non précisée"}
              </T>
            ))}
            <T mono size={12}>
              {d.cell.confidence === "low"
                ? "Position interprétée, à vérifier"
                : d.cell.confidence === "high"
                  ? "Confiance élevée"
                  : "Confiance moyenne"}
            </T>
            {d.cell.source_url && (
              <B
                small
                label="Consulter la source ↗"
                on={() => source(d.cell.source_url!)}
              />
            )}
          </Panel>
        ))}
        <T>
          Les positions sont résumées depuis des programmes et déclarations
          publics. Vérifie à la source.
        </T>
        <B
          label="Signaler une erreur de source"
          on={() => {
            const email = process.env.EXPO_PUBLIC_CONTACT_EMAIL;
            if (email)
              void Linking.openURL(
                "mailto:" +
                  email +
                  "?subject=" +
                  encodeURIComponent("Votomaton — source de " + winner.name),
              );
            else {
              save({ reports: [...p.reports, "Source V3 · " + r.winner] });
              Alert.alert("Signalement enregistré sur cet appareil");
            }
          }}
        />
        <B label="Retour au résultat" on={() => go("result")} />
      </>
    );
  }
  const ranked = r.lines.filter((line) => !line.unranked);
  const surprise = r.lines.find((line) => line.unranked);
  async function card(saveFile: boolean) {
    if (working || silence()) return;
    wait(true);
    let file = "";
    try {
      file = await captureRef(ref, {
        format: "png",
        result: "tmpfile",
        width: 1080 / PixelRatio.get(),
        height: (story ? 1920 : 1080) / PixelRatio.get(),
      });
      if (silence()) return;
      if (saveFile) {
        if (!(await Library.requestPermissionsAsync(true)).granted) return;
        await Library.Asset.create(file);
        Alert.alert("Carte enregistrée");
      } else
        await Sharing.shareAsync(file, {
          mimeType: "image/png",
          UTI: "public.png",
        });
    } catch {
      Alert.alert(
        "Carte indisponible",
        "Réessaie après le chargement du portrait.",
      );
    } finally {
      if (file) discard(file);
      wait(false);
    }
  }
  if (stage === "card")
    return (
      <>
        <View style={row}>
          <B
            flex
            small
            label="Story"
            bg={story ? yellow : white}
            disabled={working}
            on={() => setStory(true)}
          />
          <B
            flex
            small
            label="Message"
            bg={!story ? yellow : white}
            disabled={working}
            on={() => setStory(false)}
          />
        </View>
        <View
          ref={ref}
          collapsable={false}
          style={{ width: "100%", aspectRatio: story ? 9 / 16 : 1 }}
        >
          <SharePoster lines={ranked} story={story} guess={guess} />
        </View>
        <B
          small
          disabled={working}
          label={
            guess ? "Montrer la réponse" : "Story devinette · cacher mon n° 1"
          }
          bg={guess ? mint : white}
          on={() => setGuess(!guess)}
        />
        <B
          bg={blue}
          label={guess ? "Partager le défi" : "Partager mon top 5"}
          disabled={working}
          on={() => card(false)}
        />
        <B
          label="Enregistrer dans Photos"
          disabled={working}
          on={() => card(true)}
        />
        <B
          bg={blue}
          label="Exporter la roue 9:16"
          disabled={working}
          on={() => go("clip")}
        />
        <B small label="← Résultat" on={() => go("result")} />
      </>
    );
  if (stage === "clip")
    return (
      <ShareClip
        selfie={photo?.uri}
        winner={r.winner}
        percent={top.percent}
        reduce={reduce}
        onBack={() => go("card")}
      />
    );
  if (stage === "filtre") {
    const unlocked = bonusUnlocked(p);
    const line =
      spicy.lines[r.winner as keyof typeof spicy.lines] ??
      spicy.lines.autres_declares;
    return (
      <>
        <T bold size={30}>
          Roast sans filtre
        </T>
        {unlocked ? (
          <Panel bg={pink}>
            <T bold size={22}>
              {winner.emoji} {winner.name}
            </T>
            <T size={18}>{line}</T>
            <T size={13}>100 % parodique. 0 % sondage.</T>
          </Panel>
        ) : (
          <Panel bg={yellow}>
            <T>{spicy.locked_tease}</T>
            <B
              label="Inviter 1 pote"
              bg={blue}
              on={() => {
                save({ invites: p.invites + 1, bonus: true });
                onUnlock?.();
              }}
            />
            <B
              label={"Débloquer · " + roastPrice}
              on={async () => {
                const bought = await shop.purchase(roastProductId);
                if (bought.success) save({ bonus: true });
                else
                  Alert.alert(
                    "Achat indisponible",
                    "Crée le produit votomaton.roast.sansfiltre dans App Store Connect.",
                  );
              }}
            />
          </Panel>
        )}
        <B small label="← Résultat" on={() => go("result")} />
      </>
    );
  }
  return (
    <>
      <Panel bg={yellow} p={14}>
        <T center mono size={13}>
          TON DOUBLE POLITIQUE
        </T>
        <Animated.View
          entering={reduce ? undefined : FadeInDown.duration(320)}
          style={{ ...row, justifyContent: "center" }}
        >
          <Head id={r.winner} size={80} />
        </Animated.View>
        <T bold center size={28}>
          {winner.name}
        </T>
        <T bold center size={32}>
          {top.percent.toLocaleString("fr-FR")} %
        </T>
        <ClanBadge
          welcome={welcome}
          selfie={photo?.uri}
          open={() => go("clans")}
        />
        <View
          style={{
            backgroundColor: white,
            borderRadius: 16,
            gap: 11,
            padding: 12,
          }}
        >
          {ranked.slice(1, 5).map((line, i) => (
            <RankingRow
              key={line.id}
              line={line}
              rank={i + 2}
              delay={350 + i * 240}
              reduce={reduce}
            />
          ))}
        </View>
        <T center size={16} bold>
          {resultRoast(r.winner, a)}
        </T>
        {credits[r.winner]?.credit_line && (
          <T size={10} center>
            {credits[r.winner].credit_line}
          </T>
        )}
      </Panel>
      <B
        label="Partager mon top 5"
        on={() => {
          countEvent("share_open");
          go("card");
        }}
        bg={blue}
      />
      <B
        small
        label={
          allLines ? "Réduire le classement ↑" : "Voir tout le classement ↓"
        }
        on={() => expand(!allLines)}
        bg={white}
      />
      {allLines && (
        <>
          {ranked.slice(5).map((line, i) => (
            <RankingRow
              key={line.id}
              line={line}
              rank={i + 6}
              delay={i * 100}
              reduce={reduce}
            />
          ))}
          {surprise && (
            <T center size={14}>
              Hors classement · {candidate(surprise.id).name} ·{" "}
              {surprise.percent.toLocaleString("fr-FR")} % de bonus aléatoire
            </T>
          )}
          <B small label="Revoir la roue" on={() => go("reveal")} />
          <B small label="Crédits photos" on={() => go("credits")} />
          <B small label="Vannes sur mon selfie" on={() => go("details")} />
        </>
      )}
      <B label="Pourquoi ce résultat ?" on={() => go("why")} bg={mint} />
      <B label="Roast sans filtre" bg={pink} on={() => go("filtre")} />
      {footer}
      <B label="Nouveau scan" on={restart} />
    </>
  );
}
