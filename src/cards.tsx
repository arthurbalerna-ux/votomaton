import { festiveRoast, notice, reveillonId } from "./lib/pack";
import { shop } from "./lib/monetization";
import * as Links from "expo-linking";
import React, { useState, useRef } from "react";
import {
  View,
  Text,
  Alert,
  Share,
  useWindowDimensions,
  PixelRatio,
  Platform,
} from "react-native";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import * as Clipboard from "expo-clipboard";
import * as Library from "expo-media-library";
import QR from "react-native-qrcode-svg";
import {
  T,
  B,
  Check,
  Shot,
  ink,
  blue,
  yellow,
  mint,
  pink,
  white,
  paper,
  body,
  title,
  digit,
  row,
  Field,
} from "./ui";
import {
  type Verdict,
  type Mode,
  type feast,
  blocked,
  candidate,
} from "./model";
import { type Score } from "./play";
import { type Photo, discard } from "./photo";
import { grid, aliasOK } from "./lib/game";
import { brand } from "./config/brand";
import { silence } from "./config/dates";
export const warning = "100 % PARODIQUE — PAS UN SONDAGE";
type Info = {
  v?: Verdict;
  mode: Mode;
  photo?: Photo;
  table?: ReturnType<typeof feast>;
  score?: Score;
  name: string;
  secret: boolean;
};
type Data = Info & {
  festive?: boolean;
  story: boolean;
  show: boolean;
  hide: boolean;
  link: string;
};
export function Art({
  v,
  mode,
  photo,
  table,
  score,
  name,
  secret,
  story,
  festive = false,
  show,
  hide,
  link,
}: Data) {
  const duel = !!score?.moves.length,
    group = !!table?.length,
    uncle = mode === "Oncle";
  const band = (
    <View
      style={{
        backgroundColor: ink,
        paddingVertical: 4,
        alignSelf: "stretch",
        borderRadius: 6,
      }}
    >
      <Text
        allowFontScaling={false}
        style={{
          textAlign: "center",
          fontFamily: digit,
          fontSize: 12,
          color: white,
        }}
      >
        {warning}
      </Text>
    </View>
  );
  const line = (s: string, size: number, n = 1, font = title) => (
    <Text
      allowFontScaling={false}
      numberOfLines={n}
      adjustsFontSizeToFit
      minimumFontScale={0.55}
      style={{
        textAlign: "center",
        fontFamily: font,
        fontSize: size,
        lineHeight: Math.ceil(size * 1.1),
        color: ink,
        maxWidth: 327,
      }}
    >
      {s}
    </Text>
  );
  return (
    <View
      style={{
        width: 360,
        height: story ? 640 : 360,
        backgroundColor: festive
          ? "#B9ECD0"
          : duel
            ? pink
            : group
              ? mint
              : yellow,
        paddingTop: story ? 85 : 8,
        paddingBottom: story ? 115 : 8,
        paddingHorizontal: 12,
      }}
    >
      <View
        style={{
          flex: 1,
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {band}
        {festive && line("🎄  ÉDITION RÉVEILLON  🎄", 14)}
        {line("VOTOMATON", 22)}
        {line(
          brand +
            "   ✦   " +
            (group
              ? "PALMARÈS DU RÉVEILLON"
              : duel
                ? "DUEL DE CLASHS"
                : score
                  ? "QUI VOTE QUOI ?"
                  : uncle
                    ? "AVIS DE RECHERCHE"
                    : secret
                      ? "DEVINE MA TRIBU"
                      : "VERDICT DU LABO"),
          16,
        )}
        {!group && (
          <View
            style={{
              ...row,
              padding: 5,
              backgroundColor: paper,
              borderRadius: 9,
              borderWidth: 2,
              borderColor: ink,
            }}
          >
            {[0, 1, 2].map((i) => (
              <Shot
                key={i}
                size={story ? 85 : 58}
                uri={show ? photo?.uri : undefined}
                frame={photo?.frame}
                pose={i}
              />
            ))}
          </View>
        )}
        {group && table ? (
          <>
            {line("Qui va gâcher le réveillon ?", 21)}
            {line(table[0].phrase, 16, 2)}
            {table.map((a, i) => (
              <View key={i} style={{ width: "100%" }}>
                {line(
                  i + 1 + ". " + a.name + " · " + a.r.c.emoji + " " + a.title,
                  story ? 14 : 12,
                  1,
                  body,
                )}
              </View>
            ))}
          </>
        ) : score ? (
          <>
            {line(
              duel
                ? score.score + " points"
                : score.hits.filter(Boolean).length + "/10",
              42,
            )}
            {line(duel ? "À toi de répondre 🔥" : grid(score.hits), 23)}
            {line(
              duel
                ? "Le perdant fait la vaisselle."
                : "Tu fais mieux que mes " + score.score + " points ?",
              18,
            )}
          </>
        ) : secret ? (
          <>
            {line("?", 62)}
            {line(name + " te défie. Tu me classes où ?", 21, 2)}
          </>
        ) : (
          v && (
            <>
              {line(
                (uncle
                  ? name + " • "
                  : mode === "Moi"
                    ? "Je vote "
                    : "Le labo dit ") +
                  (hide ? "" : v.lines[0].percent + " % · ") +
                  v.c.name,
                22,
              )}
              {line(v.c.emoji + " " + v.c.tribe_name, 16)}
              {!hide &&
                v.lines.slice(0, 3).map((l) => (
                  <View key={l.candidateId} style={{ ...row, width: "97%" }}>
                    <View style={{ width: 140 }}>
                      {line(candidate(l.candidateId).name, 12, 1, body)}
                    </View>
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: white,
                        borderRadius: 8,
                      }}
                    >
                      <View
                        style={{
                          height: 8,
                          borderRadius: 8,
                          width: l.percent + "%",
                          backgroundColor: candidate(l.candidateId).color,
                        }}
                      />
                    </View>
                    {line(l.percent + "%", 12)}
                  </View>
                ))}
              {line(
                festive
                  ? festiveRoast(v.key)
                  : uncle && !hide
                    ? notice(
                        v.key,
                        name,
                        v.lines[0].percent,
                        v.c.name,
                        v.c.tribe_name,
                        v.joke,
                      ).slice(0, 100)
                    : v.joke.length > 100
                      ? v.joke.slice(0, 99) + "…"
                      : v.joke,
                15,
                2,
              )}
            </>
          )
        )}
        <View
          style={{
            ...row,
            backgroundColor: white,
            borderRadius: 9,
            padding: 4,
          }}
        >
          {!!link && <QR value={link} size={story ? 73 : 60} quietZone={2} />}
          <View style={{ maxWidth: 231 }}>
            {line(
              link ? "Scanne et relève le défi →" : "À ton tour de jouer !",
              16,
            )}
            {line("🔍 Votomaton sur l’App Store", 12, 1, digit)}
          </View>
        </View>
        {band}
      </View>
    </View>
  );
}
export function Cards(
  props: Info & {
    makeLink: (s: string) => string;
    allowed: () => boolean;
    shared: () => void;
  },
) {
  const [story, setStory] = useState(true),
    [show, setShow] = useState(props.mode === "Moi"),
    [hide, setHide] = useState(false),
    [festive, setFestive] = useState(false),
    [alias, setAlias] = useState("Mystère"),
    [busy, setBusy] = useState(false);
  const ref = useRef<React.ComponentRef<typeof View>>(null),
    scale = Math.min(1, (useWindowDimensions().width - 48) / 360),
    height = story ? 640 : 360;
  const valid = aliasOK(alias, blocked),
    link = valid && !hide ? props.makeLink(alias) : "";
  const data = {
    ...props,
    festive,
    story,
    show,
    hide,
    link: hide ? "" : props.secret ? link : Links.createURL("/"),
    name: props.secret ? alias : props.name,
  };
  const caption =
    (props.secret && !props.score
      ? "Devine ma tribu !"
      : props.score?.moves.length
        ? "Je t’ai clashé. À toi de répondre 🔥"
        : props.score
          ? "Qui vote quoi ? " + grid(props.score.hits)
          : props.table?.length
            ? "Qui va gâcher le réveillon ?"
            : props.mode === "Moi" && !hide
              ? "Le labo dit que je vote à " +
                props.v?.lines[0].percent +
                " % pour " +
                props.v?.c.name +
                ". Il a tort, mais ça pique 😂"
              : "Verdict du labo !") +
    " · " +
    brand +
    " · 100 % parodique " +
    link;
  async function send(target: string) {
    if (busy || silence() || (!valid && !hide) || (link && !props.allowed()))
      return;
    setBusy(true);
    let file = "";
    try {
      if (target === "copy") {
        await Clipboard.setStringAsync(caption);
        Alert.alert("Défi copié", "Colle le texte dans ta conversation.");
      } else if (target === "link") {
        const r = await Share.share({ message: caption });
        if (r.action === Share.dismissedAction) return;
      } else {
        file = await captureRef(ref, {
          format: "png",
          quality: 1,
          width: 1080 / (Platform.OS === "ios" ? PixelRatio.get() : 1),
          height:
            (story ? 1920 : 1080) /
            (Platform.OS === "ios" ? PixelRatio.get() : 1),
          result: "tmpfile",
        });
        if (silence()) return;
        if (target === "save") {
          if (!(await Library.requestPermissionsAsync(true)).granted)
            return Alert.alert("Autorise l’enregistrement dans Photos.");
          await Library.Asset.create(file);
          Alert.alert("Carte enregistrée !");
        } else
          await Sharing.shareAsync(file, {
            mimeType: "image/png",
            UTI: "public.png",
          });
      }
      props.shared();
    } catch {
      Alert.alert(
        "Carte indisponible",
        "Réessaie après le chargement de la photo.",
      );
    } finally {
      if (file) discard(file);
      setBusy(false);
    }
  }
  return (
    <>
      <View style={row}>
        <B
          flex
          label="Story 9:16"
          small
          bg={story ? yellow : white}
          on={() => setStory(true)}
        />
        <B
          flex
          label="Carré 1:1"
          small
          bg={!story ? yellow : white}
          on={() => setStory(false)}
        />
      </View>
      <View
        style={{
          alignSelf: "center",
          height: height * scale,
          width: 360,
          transformOrigin: "top center",
          transform: [{ scale }],
        }}
      >
        <Art {...data} />
      </View>
      <View
        pointerEvents="none"
        style={{ position: "absolute", left: -4000, top: 0 }}
      >
        <View ref={ref} collapsable={false}>
          <Art {...data} />
        </View>
      </View>
      {shop.owned.has(reveillonId) && (
        <Check
          label="Cadre et vanne du Réveillon"
          value={festive}
          on={setFestive}
        />
      )}
      {props.secret && !props.score && (
        <>
          <T>Envoie ce défi. Ton pote devine ta tribu, puis fait son scan.</T>
          <Field hint="Ton surnom" value={alias} on={setAlias} />
          {!valid && <T>Choisis un surnom sans nom de star.</T>}
        </>
      )}
      {props.photo && (
        <Check
          label="Montrer la photo sur la carte"
          value={show}
          on={setShow}
        />
      )}
      {props.v && !props.table && !props.secret && (
        <Check
          value={hide}
          on={setHide}
          label="Masquer les pourcentages et le lien"
        />
      )}
      {props.secret && !!link && (
        <T size={13}>
          Le défi contient le tirage ou le score, sans photo. En test, les deux
          appareils doivent être sur le même Wi-Fi.
        </T>
      )}
      {props.secret && (
        <B
          disabled={busy || !link}
          label="Envoyer le défi →"
          on={() => send("link")}
          bg={blue}
        />
      )}
      <B
        disabled={busy || !valid}
        label="Partager la carte"
        on={() => send("png")}
      />
      <View style={row}>
        <B
          flex
          disabled={busy || !valid}
          small
          label="Enregistrer"
          bg={white}
          on={() => send("save")}
        />
        {props.secret && !!link && (
          <B
            flex
            disabled={busy}
            small
            label="Copier le défi"
            bg={mint}
            on={() => send("copy")}
          />
        )}
      </View>
    </>
  );
}
