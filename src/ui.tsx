import React, { useEffect, useState } from "react";
import {
  Text,
  View,
  ScrollView,
  Pressable,
  Image,
  TextInput,
  Animated,
  StyleSheet,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { G, Path, Rect, Circle, Ellipse } from "react-native-svg";
import * as H from "expo-haptics";
import { brand } from "./config/brand";
export const ink = "#14121F",
  paper = "#FFF6E5",
  yellow = "#FFD60A",
  pink = "#FF3D81",
  blue = "#3A2BFF",
  mint = "#2EE6A6",
  orange = "#FF8A2B",
  white = "#FFFFFF";
export const title = "BricolageGrotesque_800ExtraBold",
  body = "DMSans_600SemiBold",
  digit = "SpaceGrotesk_700Bold";
export const row = {
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: 9,
};
export const box = { borderWidth: 3, borderColor: ink, borderRadius: 24 };
type Kids = { children: React.ReactNode };
export function T({
  children,
  size = 16,
  color = ink,
  bold = false,
  center = false,
  mono = false,
}: {
  size?: number;
  color?: string;
  bold?: boolean;
  center?: boolean;
  mono?: boolean;
} & Kids) {
  return (
    <Text
      style={{
        fontFamily: mono ? digit : bold ? title : body,
        fontSize: size,
        color,
        textAlign: center ? "center" : "left",
        letterSpacing: bold ? -size * 0.038 : 0,
        lineHeight: Math.ceil(size * (bold ? 1.09 : 1.32)),
      }}
    >
      {children}
    </Text>
  );
}
export function Stamp({ children }: Kids) {
  return (
    <View
      style={{
        alignSelf: "center",
        borderWidth: 3,
        borderRadius: 6,
        borderColor: "#BF222E",
        transform: [{ rotate: "-6deg" }],
        paddingHorizontal: 10,
        paddingVertical: 3,
      }}
    >
      <Text
        style={{
          fontFamily: Platform.OS === "ios" ? "Courier-Bold" : "monospace",
          color: "#BF222E",
          fontSize: 16,
          fontWeight: "900",
        }}
      >
        {children}
      </Text>
    </View>
  );
}
export function Panel({
  children,
  bg = white,
  p = 16,
}: { bg?: string; p?: number } & Kids) {
  return (
    <View
      style={{
        backgroundColor: ink,
        borderRadius: 25,
        marginBottom: 4,
        marginRight: 3,
      }}
    >
      <View
        style={{
          ...box,
          backgroundColor: bg,
          padding: p,
          top: -4,
          left: -3,
          gap: 10,
        }}
      >
        {children}
      </View>
    </View>
  );
}
export function tap() {
  void H.selectionAsync().catch(() => {});
}
export function B({
  label,
  on,
  bg = yellow,
  disabled = false,
  small = false,
  flex = false,
}: {
  label: string;
  on: () => void;
  bg?: string;
  disabled?: boolean;
  small?: boolean;
  flex?: boolean;
}) {
  return (
    <View
      style={{
        backgroundColor: ink,
        borderRadius: 19,
        opacity: disabled ? 0.42 : 1,
        flex: flex ? 1 : undefined,
        marginBottom: 3,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        onPress={() => {
          tap();
          on();
        }}
        style={({ pressed }) => ({
          ...box,
          borderRadius: 19,
          paddingHorizontal: small ? 8 : 13,
          paddingVertical: small ? 10 : 14,
          justifyContent: "center",
          minHeight: small ? 46 : 58,
          backgroundColor: bg,
          top: pressed ? 0 : -4,
          left: pressed ? 0 : -2,
        })}
      >
        <T
          size={small ? 16 : 21}
          bold
          color={bg === blue || bg === ink ? white : ink}
          center
        >
          {label}
        </T>
      </Pressable>
    </View>
  );
}
export function Field({
  value,
  on,
  hint,
  num = false,
  email = false,
}: {
  value: string;
  on: (v: string) => void;
  hint: string;
  num?: boolean;
  email?: boolean;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={on}
      placeholder={hint}
      placeholderTextColor="#655F6D"
      accessibilityLabel={hint}
      keyboardType={num ? "number-pad" : email ? "email-address" : "default"}
      autoCapitalize={email ? "none" : "words"}
      maxLength={num ? 4 : email ? 180 : 20}
      style={{
        ...box,
        borderRadius: 15,
        padding: 13,
        backgroundColor: white,
        fontFamily: body,
        fontSize: 18,
        color: ink,
      }}
    />
  );
}
export function Check({
  value,
  on,
  label,
}: {
  value: boolean;
  on: (b: boolean) => void;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => on(!value)}
      style={{ ...row, minHeight: 48 }}
    >
      <View
        style={{
          ...box,
          borderRadius: 8,
          width: 29,
          height: 29,
          backgroundColor: value ? mint : white,
        }}
      >
        <T center bold size={20}>
          {value ? "✓" : ""}
        </T>
      </View>
      <View style={{ flex: 1 }}>
        <T>{label}</T>
      </View>
    </Pressable>
  );
}
export function Page({
  scrollRef,
  children,
  home,
  bg = paper,
  tag = "100 % PARODIQUE",
  back,
  reduce = false,
}: {
  scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>>;
  home?: () => void;
  bg?: string;
  tag?: string;
  back?: () => void;
  reduce?: boolean;
} & Kids) {
  const [anim] = useState(() => new Animated.Value(reduce ? 1 : 0));
  useEffect(() => {
    if (!reduce)
      Animated.spring(anim, {
        toValue: 1,
        tension: 95,
        friction: 9,
        useNativeDriver: true,
      }).start();
    else anim.setValue(1);
  }, [anim, reduce]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 21,
          paddingVertical: 12,
          flexGrow: 1,
          width: "100%",
          maxWidth: 550,
          alignSelf: "center",
        }}
      >
        <View style={{ ...row, marginBottom: 19 }}>
          {back && <B small label="←" on={back} bg={white} />}
          <View style={{ flex: 1 }}>
            <T bold size={24}>
              {brand}
            </T>
            <T mono size={11}>
              {tag}
            </T>
          </View>
          {home && <B label="Accueil" small bg={white} on={home} />}
        </View>
        <Animated.View
          style={{
            flexGrow: 1,
            gap: 14,
            transform: [
              {
                translateY: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0],
                }),
              },
            ],
          }}
        >
          {children}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
export function MovingMascot({
  size,
  reduce,
  intro = false,
}: {
  size: number;
  reduce: boolean;
  intro?: boolean;
}) {
  const [pose] = useState(() => new Animated.Value(0));
  useEffect(() => {
    pose.setValue(0);
    if (reduce) return;
    const move = Animated.loop(
      Animated.sequence(
        [1, 0].map((toValue) =>
          Animated.timing(pose, {
            toValue,
            duration: intro ? 380 : 1000,
            useNativeDriver: true,
            isInteraction: false,
          }),
        ),
      ),
    );
    move.start();
    return () => move.stop();
  }, [pose, reduce, intro]);
  return (
    <Animated.View
      style={{
        transform: [
          {
            translateY: pose.interpolate({
              inputRange: [0, 1],
              outputRange: [0, intro ? -14 : -6],
            }),
          },
          {
            rotate: pose.interpolate({
              inputRange: [0, 1],
              outputRange: ["0deg", intro ? "8deg" : "3deg"],
            }),
          },
        ],
      }}
    >
      <Mascot size={size} />
    </Animated.View>
  );
}
export function Mascot({ size = 200 }: { size?: number }) {
  return (
    <View
      accessible
      accessibilityLabel="La cabine du savant fou"
      style={{ alignSelf: "center" }}
    >
      <Svg width={size} height={size} viewBox="0 0 220 220">
        <Ellipse cx={111} cy={198} rx={78} ry={9} fill={ink} />
        <G
          stroke={ink}
          strokeWidth={5}
          strokeLinejoin="round"
          strokeLinecap="round"
          rotation={-6}
          origin="110,110"
        >
          <Path
            d="M75 162v26H57q-15 0-12 9h43v-35m47 0v34h44q0-12-24-11v-23"
            fill={blue}
          />
          <Path
            d="M53 125Q5 145 33 170M164 125q35 9 32-35"
            fill="none"
            strokeWidth={12}
          />
          <Rect x={43} y={31} width={132} height={143} rx={19} fill={yellow} />
          <Rect x={54} y={41} width={110} height={27} rx={9} fill={white} />
          <Path d="M68 54h54" strokeWidth={7} />
          <Circle cx={147} cy={54} r={6} fill={pink} />
          <Path
            d="M58 75v62m16-62v62m16-62v62m18-62v62m18-62v62m18-62v62m16-62v62"
            stroke="#ECA205"
          />
          <Path
            d="M44 127l39 6 25 36 26-36 41-6v37q0 12-15 12H58q-14 0-14-12Z"
            fill={white}
          />
          <Path d="m81 132-12 13 36 27m29-40 12 13-34 27" fill={mint} />
          <Path d="M139 156h19" stroke={blue} />
          <Path d="M44 94h130" strokeWidth={10} />
          {[80, 136].map((x) => (
            <G key={x}>
              <Circle cx={x} cy={94} r={26} fill={white} />
              <Circle cx={x + 5} cy={95} r={11} fill={ink} />
              <Circle cx={x + 8} cy={91} r={3} stroke="none" fill={white} />
            </G>
          ))}
          <Path d="M92 124q15 32 33 0Z" fill={pink} />
          <Path d="M187 72V54h15v18l12 20q4 8-7 8h-25q-11 0-6-9Z" fill={mint} />
          <Circle cx={193} cy={39} r={6} fill={mint} />
          <Circle cx={206} cy={23} r={4} fill={mint} />
          <Path d="M23 17v29M9 32h28M8 80h18M17 71v18" stroke={ink} />
        </G>
      </Svg>
    </View>
  );
}
export function Shot({
  uri,
  size = 86,
  frame = "",
  pose = 0,
}: {
  uri?: string;
  size?: number;
  frame?: string;
  pose?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: [yellow, mint, pink][pose],
        borderWidth: 2,
        borderColor: ink,
        overflow: "hidden",
        borderRadius: 10,
        justifyContent: "center",
      }}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{
            ...StyleSheet.absoluteFill,
            transform: [
              { scale: 1 + pose * 0.18 },
              { rotate: [0, -9, 8][pose] + "deg" },
            ],
          }}
        />
      ) : (
        <View style={{ transform: [{ rotate: [0, -12, 14][pose] + "deg" }] }}>
          <Mascot size={size * 0.88} />
        </View>
      )}
      {!!frame && (
        <View
          style={{
            position: "absolute",
            top: frame === "🥽" ? size * 0.27 : 0,
            alignSelf: "center",
            backgroundColor: frame === "SUSPECT" ? yellow : "transparent",
          }}
        >
          <T bold size={frame === "SUSPECT" ? size * 0.18 : size * 0.38}>
            {frame}
          </T>
        </View>
      )}
    </View>
  );
}
export function Bar({
  label,
  n,
  color = blue,
  reduce = false,
  delay = 0,
}: {
  label: string;
  n: number;
  color?: string;
  reduce?: boolean;
  delay?: number;
}) {
  const [a] = useState(() => new Animated.Value(reduce ? n : 0));
  useEffect(() => {
    if (reduce) a.setValue(n);
    else {
      const fill = Animated.spring(a, {
        delay,
        toValue: n,
        useNativeDriver: false,
        overshootClamping: true,
      });
      fill.start();
      return () => fill.stop();
    }
  }, [a, n, reduce, delay]);
  return (
    <View style={{ gap: 4 }}>
      <View style={row}>
        <View style={{ flex: 1 }}>
          <T size={14}>{label}</T>
        </View>
        <T mono>{n.toLocaleString("fr-FR")} %</T>
      </View>
      <View
        style={{
          backgroundColor: "#EAE6DF",
          borderRadius: 10,
          height: 11,
          overflow: "hidden",
        }}
      >
        <Animated.View
          style={{
            height: 11,
            borderRadius: 10,
            backgroundColor: color,
            width: a.interpolate({
              inputRange: [0, 100],
              outputRange: ["0%", "100%"],
            }),
          }}
        />
      </View>
    </View>
  );
}
