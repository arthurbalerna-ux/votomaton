import React, { useState } from "react";
import { View, Pressable } from "react-native";

import { B, T, white, mint, blue, Shot, row } from "./ui";
import { ClanRoom, leaveDirectory } from "./clan-room";
import { all } from "./model";
import { useProfile } from "./profile";

const clans = all.filter((c) => c.active_for_scoring);
export function useClan() {
  return useProfile(({ p }) => clans.find((c) => c.tribe_id === p.clanId));
}

export function ClanBadge({
  open,
  selfie,
  welcome = false,
}: {
  open: () => void;
  selfie?: string;
  welcome?: boolean;
}) {
  const clan = useClan();
  const [room, show] = useState(false);
  if (!clan) return null;
  return (
    <View
      style={{ ...row, backgroundColor: mint, borderRadius: 18, padding: 10 }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Voir les membres de mon clan"
        style={{ ...row, flex: 1 }}
        onPress={() => show(true)}
      >
        {selfie && <Shot uri={selfie} size={52} />}
        <View style={{ flex: 1 }}>
          <T mono size={11}>
            {welcome ? "BIENVENUE DANS TON CLAN" : "MON CLAN · MEMBRES ›"}
          </T>
          <T bold size={16}>
            {clan.emoji} {clan.tribe_name}
          </T>
        </View>
      </Pressable>
      {room && (
        <ClanRoom
          clan={clan}
          close={() => show(false)}
          change={() => {
            show(false);
            open();
          }}
        />
      )}
      <B small bg={white} label="Changer" on={open} />
    </View>
  );
}

export function ClanList({
  select,
}: {
  select: (c: (typeof all)[number]) => void;
}) {
  const current = useClan();
  return (
    <>
      <T bold size={32}>
        {current ? "Changer de clan" : "Les clans du labo"}
      </T>
      {clans.map((c) => (
        <B
          key={c.id}
          small
          bg={current === c ? mint : white}
          label={(current === c ? "✓ " : "") + c.emoji + " " + c.tribe_name}
          on={() => select(c)}
        />
      ))}
    </>
  );
}

export function TribeMembership({
  id,
  done,
}: {
  id: string;
  done: () => void;
}) {
  const current = useClan();
  const save = useProfile((state) => state.save);
  const [room, show] = useState(false);
  if (!current)
    return (
      <T>
        Termine ton premier scan pour recevoir ton clan. Tu pourras ensuite en
        changer ici.
      </T>
    );
  if (current.tribe_id === id)
    return (
      <>
        <T bold center>
          ✓ Ton clan actuel
        </T>
        <B label="Voir les membres" bg={mint} on={() => show(true)} />
        {room && <ClanRoom clan={current} close={() => show(false)} />}
      </>
    );
  return (
    <B
      bg={blue}
      label="Rejoindre ce clan"
      on={async () => {
        if (!(await leaveDirectory())) return;
        save({ clanId: id });
        done();
      }}
    />
  );
}
