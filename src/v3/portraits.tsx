import React from "react";
import { View, Linking } from "react-native";
import { Image } from "expo-image";
import photos from "../../data/photos.json";
import { heads } from "./head-assets";
import { T, B, white, ink } from "../ui";
import { candidate } from "../model";
type Entry = {
  name: string;
  has_photo: boolean;
  credit_line?: string;
  file_page?: string;
  licence_url?: string;
  identity_check?: unknown;
  conditional?: boolean;
  personality_rights_flag?: boolean;
};
export const credits: Record<string, Entry> = photos.candidates;
export function Head({
  id,
  size = 48,
  share = false,
}: {
  id: string;
  size?: number;
  share?: boolean;
}) {
  const entry = credits[id],
    c = candidate(id),
    show =
      heads[id] != null &&
      entry?.has_photo &&
      !entry.identity_check &&
      (__DEV__ || !entry.conditional) &&
      !(share && (entry.conditional || entry.personality_rights_flag));
  return (
    <View
      style={{
        width: size,
        height: size,
        alignSelf: "center",
        justifyContent: "center",
        borderRadius: size / 2,
        backgroundColor: white,
        borderWidth: 2,
        borderColor: ink,
      }}
    >
      {show ? (
        <Image
          source={heads[id]}
          contentFit="cover"
          contentPosition="top"
          accessibilityLabel={entry.name}
          style={{ width: "100%", height: "100%", borderRadius: size / 2 }}
        />
      ) : (
        <T size={size * 0.48} center>
          {c.emoji}
        </T>
      )}
      {show && size >= 48 && (
        <View
          style={{
            position: "absolute",
            bottom: 0,
            right: -3,
            backgroundColor: ink,
            paddingHorizontal: 3,
          }}
        >
          <T size={size > 70 ? 11 : 8} color={white}>
            SATIRE
          </T>
        </View>
      )}
    </View>
  );
}
export function PhotoCredits() {
  return (
    <>
      <T size={30} bold>
        Crédits photos
      </T>
      {Object.entries(credits)
        .filter(([, p]) => p.has_photo && (__DEV__ || !p.conditional))
        .map(([id, p]) => (
          <View key={id} style={{ gap: 5 }}>
            <T bold>{p.name}</T>
            <T size={14}>{p.credit_line}</T>
            {p.file_page && (
              <B
                small
                label="Voir la source du portrait"
                bg={white}
                on={() => Linking.openURL(p.file_page!)}
              />
            )}
          </View>
        ))}
    </>
  );
}
