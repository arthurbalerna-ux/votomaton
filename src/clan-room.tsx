import React, { useEffect, useRef, useState } from "react";
import { Modal, ScrollView, View, Alert, Share } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { randomUUID } from "expo-crypto";
import * as Linking from "expo-linking";
import * as Clipboard from "expo-clipboard";
import { backend, backendEnabled, type DirectoryPage } from "./lib/backend";
import { useProfile } from "./profile";
import { B, T, Panel, blue, mint, paper, row, white, yellow } from "./ui";
import type { all } from "./model";
import { pack } from "./lib/links";
import { session } from "./lib/session";
import { candidate } from "./model";

const animals = [
  "Blaireau",
  "Panda",
  "Coq",
  "Castor",
  "Hibou",
  "Canard",
  "Chat",
  "Pigeon",
];
const titles = [
  "DuSénat",
  "EnGrève",
  "AuBalcon",
  "DuDimanche",
  "EnCostard",
  "DuBuffet",
  "EnCampagne",
  "SansFiltre",
];
const roles = [
  "🥖 Ministre de la baguette",
  "🍿 Observateur du drama",
  "🛋️ Député du canapé",
  "📣 Porte-parole du groupe WhatsApp",
  "🧀 Secrétaire d’État au fromage",
  "☕ Responsable des pauses",
  "🗳️ Scrutateur des sondages Insta",
  "🥂 Ambassadeur de l’apéro",
];
const preview: DirectoryPage = {
  me: "3100ab01",
  count: 7,
  members: [
    "00101201",
    "12201512",
    "2330bc33",
    "4540a594",
    "5650ff25",
    "77601206",
  ],
};
function Member({ code, me = false }: { code: string; me?: boolean }) {
  const suffix = code.slice(-5).toUpperCase();
  const name =
    animals[parseInt(code[0], 16) % 8] + titles[parseInt(code[1], 16) % 8];
  return (
    <View
      style={{
        backgroundColor: me ? mint : white,
        padding: 13,
        borderRadius: 16,
        gap: 4,
      }}
    >
      <View style={{ ...row, justifyContent: "space-between" }}>
        <View style={{ flex: 1 }}>
          <T bold size={18}>
            @{name}
          </T>
        </View>
        <T mono size={12}>
          {me ? "TOI · " : ""}#{suffix}
        </T>
      </View>
      <T size={14}>{roles[parseInt(code[2], 16) % 8]}</T>
    </View>
  );
}
let changing = false;
export async function leaveDirectory() {
  const { p, save } = useProfile.getState();
  if (changing) return false;
  if (!p.directoryToken) return true;
  changing = true;
  try {
    await backend.leaveDirectory(p.clanId, p.directoryToken);
    save({ directoryToken: "" });
    return true;
  } catch {
    Alert.alert(
      "Départ en attente",
      "Impossible de retirer ton pseudo. Réessaie avec une connexion.",
    );
    return false;
  } finally {
    changing = false;
  }
}
export function ClanRoom({
  clan,
  close,
  change,
}: {
  clan: (typeof all)[number];
  close: () => void;
  change?: () => void;
}) {
  const { p, save } = useProfile();
  const [page, setPage] = useState<DirectoryPage | undefined>(
    backendEnabled || !__DEV__ ? undefined : preview,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [offset, setOffset] = useState(0);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const id = clan.tribe_id;
  const initialToken = useRef(p.directoryToken);
  async function load(operation: "join" | "list", start = 0) {
    if (changing || busy) return;
    changing = true;
    setBusy(true);
    setError(false);
    try {
      const token =
        p.directoryToken || (randomUUID() + randomUUID()).replace(/-/g, "");
      if (!p.directoryToken) {
        initialToken.current = "";
        save({ directoryToken: token });
      }
      const result = await backend.directory(id, token, operation, start);
      setError(false);
      setPage(result);
      setOffset(start);
      scroll.current?.scrollTo({ y: 0, animated: false });
    } catch {
      setError(true);
    } finally {
      changing = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    const token = initialToken.current;
    if (!backendEnabled || !token || token !== p.directoryToken) return;
    let active = true;
    backend
      .directory(id, token, "list")
      .then((data) => {
        if (active) setPage(data);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [id, p.directoryToken]);
  return (
    <Modal
      animationType="slide"
      onRequestClose={() => {
        if (!busy) close();
      }}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
        <View style={{ ...row, padding: 16, justifyContent: "space-between" }}>
          <T bold size={23}>
            Quartier général
          </T>
          <B small bg={white} disabled={busy} label="Fermer" on={close} />
        </View>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingBottom: 24,
            gap: 11,
          }}
        >
          <Panel bg={yellow}>
            <T center bold size={26}>
              {clan.emoji} {clan.tribe_name}
            </T>
            {page && (
              <T center bold size={32}>
                {page.count} {page.count === 1 ? "membre" : "membres"}
                {!backendEnabled ? " fictifs" : ""}
              </T>
            )}
            <T center>{clan.tribe_slogan}</T>
          </Panel>
          {!backendEnabled && __DEV__ && (
            <T center mono size={13}>
              DÉMO · PSEUDOS ET EFFECTIF SIMULÉS
            </T>
          )}
          {!backendEnabled && !__DEV__ && (
            <T>Annuaire momentanément indisponible.</T>
          )}
          {error && <T>Annuaire indisponible. Réessaie dans un instant.</T>}
          {backendEnabled && !page && (!p.directoryToken || error) && (
            <>
              <T>
                Seuls les membres inscrits du clan verront ton pseudo généré. Tu
                peux te retirer à tout moment.
              </T>
              <B
                bg={blue}
                disabled={busy}
                label="Afficher mon pseudo et voir les membres"
                on={() => load("join")}
              />
            </>
          )}
          {backendEnabled && !page && p.directoryToken && !error && (
            <T>Appel des membres…</T>
          )}
          <B
            bg={blue}
            disabled={busy}
            label="Recruter mes potes dans le clan"
            on={async () => {
              const code = (p.directoryToken || randomUUID())
                .replace(/[^a-zA-Z0-9]/g, "")
                .slice(0, 6)
                .toUpperCase()
                .padEnd(6, "X");
              const packed = pack({ kind: "clan", tribe: id, code });
              const link = Linking.createURL("clan/" + packed);
              const message =
                "Rejoins mon clan " +
                clan.emoji +
                " " +
                clan.tribe_name +
                " sur Votomaton. Code " +
                code +
                ". 100 % parodique. " +
                link;
              save({ invites: p.invites + 1, bonus: true });
              try {
                await Share.share({ message });
              } catch {
                await Clipboard.setStringAsync(message);
                Alert.alert("Invitation copiée", "Colle-la dans ta conv.");
              }
            }}
          />
          <B
            bg={mint}
            disabled={busy}
            label="Compare ton Top 5 avec un pote"
            on={async () => {
              if (session.top.length < 3) {
                Alert.alert(
                  "Fais d’abord ton scan",
                  "Ton Top 5 sert de défi. Ensuite tu pourras comparer.",
                );
                return;
              }
              const packed = pack({
                kind: "vs",
                alias: "Pote",
                lines: session.top.map((l) => ({
                  candidateId: l.id,
                  percent: Math.round(l.percent),
                })),
              });
              const link = Linking.createURL("vs/" + packed);
              const message =
                "Compare ton Top 5 avec le mien sur Votomaton. 100 % parodique. " +
                link;
              save({ invites: p.invites + 1, bonus: true });
              try {
                await Share.share({ message });
              } catch {
                await Clipboard.setStringAsync(message);
                Alert.alert("Défi copié");
              }
            }}
          />
          {session.top[0] && (
            <T size={13}>
              Ton n° 1 actuel · {candidate(session.top[0].id).name}
            </T>
          )}
          {page && (
            <>
              <Member code={page.me} me />
              <T bold size={21}>
                {page.count === 1
                  ? "Premier arrivé, premier ministre !"
                  : "Le gouvernement du canapé"}
              </T>
              {page.members.map((code) => (
                <Member key={code} code={code} />
              ))}
              {offset > 0 && (
                <B
                  small
                  disabled={busy}
                  label="← Précédents"
                  on={() => load("list", offset - 20)}
                />
              )}
              {offset + page.members.length < page.count - 1 && (
                <B
                  small
                  disabled={busy}
                  label="Membres suivants →"
                  on={() => load("list", offset + 20)}
                />
              )}
            </>
          )}
          {change && (
            <B disabled={busy} label="Changer de clan" bg={blue} on={change} />
          )}
          {!!p.directoryToken && (
            <B
              small
              bg={white}
              disabled={busy}
              label="Retirer mon pseudo"
              on={async () => {
                if (await leaveDirectory()) {
                  setPage(undefined);
                  setError(false);
                }
              }}
            />
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
