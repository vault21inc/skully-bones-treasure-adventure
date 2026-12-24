import { useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { junkNames } from "../../src/core/junk.ts";
import { finished, rating, type Run } from "../../src/game.ts";
import { previewLayout, previews } from "./preview";
import { Chart } from "./Chart";
import { useVoyage } from "./useVoyage";

const scenes: Record<string, number> = {
  easy: require("../../public/lagoon.webp"),
  hard: require("../../public/cove.webp"),
  master: require("../../public/moonlight.webp"),
};
const skelly = {
  ready: require("../../public/skelly/r0.webp"),
  clue: require("../../public/skelly/e01.webp"),
  found: require("../../public/skelly/e07.webp"),
  win: require("../../public/skelly/e09.webp"),
  miss: require("../../public/skelly/e02.webp"),
};

function guidance(run: Run, reaction: "found" | "miss" | undefined) {
  const { clue, marks, misses } = run;
  if (clue?.squares.length) {
    if (clue.family)
      return clue.squares.every(
        (cell) => marks.includes(cell) || misses.includes(cell),
      )
        ? "Ask Clack again · Free"
        : "Mark yellow · Blue dots show options";
    return marks.includes(clue.squares[0])
      ? "Erase the X in the green ring first"
      : "Double-tap the green ring to dig";
  }
  if (reaction === "miss") {
    const junk = junkNames[run.junkByCell[misses.at(-1)!]];
    return "Dug up " + (/^[aeiou]/.test(junk) ? "an " : "a ") + junk + "!";
  }
  if (reaction === "found") return "Another coin for the crew!";
  return "Tap or drag to mark · Double-tap to dig";
}

function Guide({
  game,
  close,
}: {
  game: ReturnType<typeof useVoyage>;
  close: () => void;
}) {
  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <SafeAreaView style={styles.shade}>
        <View style={styles.sheet}>
          <ScrollView contentContainerStyle={styles.guide}>
            <Text style={styles.chapter} accessibilityRole="header">
              How to play
            </Text>
            <Text style={styles.body}>
              Find one coin in each row, column and lettered island. Coins can’t
              touch, even at corners.
            </Text>
            <Text style={styles.body}>
              Tap once to mark or erase an X. Drag from an empty square to mark
              a trail, or from an X to erase. Undo changes one square at a time.
              Dots are already ruled out.
            </Text>
            <Text style={styles.body}>
              Double-tap an empty square to dig. A miss costs one heart. Finds
              refill your hearts on Map 01. On Maps 15 and 25, you get no
              refills.
            </Text>
            <Text style={styles.body}>
              Ask Clack for help. Follow-ups are free until your next find.
              He’ll never take your last heart.
            </Text>
            {(["sound", "haptics"] as const).map((key) => {
              const name = key === "sound" ? "Sound effects" : "Haptics";
              return (
                <View key={key} style={styles.setting}>
                  <Text style={styles.body}>{name}</Text>
                  <Switch
                    accessibilityLabel={name}
                    value={game.voyage[key]}
                    onValueChange={() => game.toggle(key)}
                    trackColor={{ true: "#0cb592", false: "#597884" }}
                  />
                </View>
              );
            })}
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            onPress={close}
            style={[styles.button, styles.selected]}
          >
            <Text style={styles.number}>Back to the map</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

export default function App() {
  const game = useVoyage();
  const { voyage, reaction, warning, touch } = game;
  const map = previews.find((m) => m.id === voyage.active)!;
  const { run, best, gain } = voyage.attempts[map.id];
  const over = finished(run);
  const stars = rating(run);
  const [showGuide, guide] = useState(false);
  const [scrollEnabled, scrolling] = useState(true);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const { sideBySide, chartWidth, gap, padding } = previewLayout(
    viewport.width,
    viewport.height,
  );
  const compact = sideBySide || viewport.height < 740;
  const chart = chartWidth > 20 && (
    <Chart
      key={map.id}
      map={map}
      game={game}
      width={chartWidth}
      scrolling={scrolling}
    />
  );
  const pose = stars
    ? skelly.win
    : !run.lives || reaction === "miss"
      ? skelly.miss
      : run.clue
        ? skelly.clue
        : reaction
          ? skelly.found
          : skelly.ready;
  const tip = guidance(run, reaction);
  const undo = !run.undo.length && game.pending === undefined;
  return (
    <SafeAreaProvider>
      <View style={styles.screen}>
        <Image
          style={styles.scene}
          source={scenes[map.band]}
          resizeMode="cover"
          accessible={false}
        />
        <View style={styles.tint} />
        <SafeAreaView style={{ flex: 1 }}>
          <StatusBar barStyle="light-content" />
          <ScrollView
            scrollEnabled={scrollEnabled}
            bounces={false}
            onLayout={({ nativeEvent: { layout } }) => setViewport(layout)}
            contentContainerStyle={[
              styles.page,
              { gap, padding, flexDirection: sideBySide ? "row" : "column" },
            ]}
          >
            <View
              style={[
                styles.panel,
                { gap: compact ? 6 : 12 },
                sideBySide && styles.sidebar,
              ]}
            >
              <View style={styles.header}>
                <Image
                  source={pose}
                  style={compact ? styles.small : styles.skelly}
                  resizeMode="contain"
                  accessible={false}
                />
                <View style={styles.heading}>
                  <Text
                    style={[styles.title, compact && styles.smallTitle]}
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    accessibilityRole="header"
                  >
                    Skully Bones
                  </Text>
                  <Text
                    style={styles.kicker}
                    adjustsFontSizeToFit
                    numberOfLines={1}
                  >
                    TREASURE ADVENTURE
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="How to play and settings"
                  onPress={() => {
                    touch.interrupt();
                    guide(true);
                  }}
                  style={({ pressed }) => [
                    styles.help,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.question}>?</Text>
                </Pressable>
              </View>
              <View style={styles.row}>
                {previews.map((option) => (
                  <Pressable
                    key={option.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: option === map }}
                    onPress={() => game.select(option.id)}
                    style={({ pressed }) => [
                      styles.button,
                      styles.flex,
                      option === map && styles.selected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.number}>Map {option.number}</Text>
                    <Text style={styles.dimensions}>
                      {option.size} × {option.size}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.hud} accessibilityLiveRegion="polite">
                <View style={styles.flex}>
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={styles.chapter}
                  >
                    {map.chapter}
                  </Text>
                  <Text style={styles.info}>
                    {map.band} · {run.tokens.length}/{map.size} coins
                  </Text>
                </View>
                <Text
                  allowFontScaling={false}
                  style={styles.hearts}
                  accessibilityLabel={`${run.lives} of ${map.hearts} hearts`}
                >
                  {"♥".repeat(run.lives)}
                  <Text style={{ color: "#8da6ab" }}>
                    {"♡".repeat(map.hearts - run.lives)}
                  </Text>
                </Text>
              </View>
              {!sideBySide && chart}
              {over ? (
                <View style={styles.results} accessibilityLiveRegion="polite">
                  <Text style={styles.chapter}>
                    {stars
                      ? "Map cleared!  " + "★".repeat(stars)
                      : "Out of hearts"}
                  </Text>
                  <Text style={styles.resultText}>
                    {run.mistakes} {run.mistakes === 1 ? "miss" : "misses"} · +
                    {gain} coins · Best {best}/3{" "}
                    {run.assisted ? "· Assisted" : ""}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={game.restart}
                    style={[styles.button, styles.selected]}
                  >
                    <Text style={styles.number}>
                      {stars ? "Play again" : "Try again"}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  <View style={styles.row}>
                    <Pressable
                      accessibilityRole="button"
                      disabled={undo}
                      accessibilityState={{ disabled: undo }}
                      onPress={() => game.command({ type: "undo" })}
                      style={({ pressed }) => [
                        styles.button,
                        styles.flex,
                        undo && styles.disabled,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.number}>Undo</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={game.ask}
                      style={({ pressed }) => [
                        styles.button,
                        styles.ask,
                        styles.selected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.clack}>
                        <Image
                          accessible={false}
                          style={styles.sprite}
                          resizeMode="stretch"
                          source={require("../../public/clack.webp")}
                        />
                      </View>
                      <View style={{ alignItems: "center" }}>
                        <Text style={styles.number}>Clack</Text>
                        <Text style={styles.dimensions}>
                          {run.clue ? "Free hint" : "1 heart"}
                        </Text>
                      </View>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={game.restart}
                      style={({ pressed }) => [
                        styles.button,
                        styles.flex,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.number}>Restart</Text>
                    </Pressable>
                  </View>
                  <Text accessibilityLiveRegion="polite" style={styles.tip}>
                    {tip}
                  </Text>
                </>
              )}
              {warning && (
                <Text accessibilityRole="alert" style={styles.warning}>
                  Saving unavailable. Keep the game open.
                </Text>
              )}
            </View>
            {sideBySide && chart}
          </ScrollView>
          {showGuide && <Guide game={game} close={() => guide(false)} />}
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const ink = "#032b40";
const gold = "#ffcf57";
const cream = "#fff6d9";
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#064958" },
  scene: { position: "absolute", width: "100%", height: "100%" },
  tint: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(1,31,55,0.36)" },
  page: { flexGrow: 1, justifyContent: "center", alignItems: "center" },
  panel: { width: "100%", maxWidth: 552 },
  sidebar: { flex: 1, maxWidth: 370 },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    paddingHorizontal: 8,
  },
  skelly: { width: 82, height: 92 },
  small: { width: 48, height: 56 },
  heading: { flexShrink: 1, alignItems: "center" },
  title: {
    fontSize: 34,
    fontWeight: "900",
    color: cream,
    textShadowColor: ink,
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 3 },
  },
  smallTitle: { fontSize: 26 },
  kicker: {
    fontWeight: "900",
    color: gold,
    fontSize: 12,
    letterSpacing: 1.5,
    textShadowColor: ink,
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 1 },
  },
  help: {
    backgroundColor: ink,
    width: 44,
    height: 44,
    borderWidth: 2,
    borderRadius: 22,
    borderColor: gold,
    alignItems: "center",
    justifyContent: "center",
  },
  question: { color: cream, fontWeight: "900", fontSize: 24 },
  row: { flexDirection: "row", gap: 7 },
  button: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    padding: 4,
    borderRadius: 14,
    backgroundColor: "#bcf4ec",
    borderColor: ink,
    borderWidth: 2,
    borderBottomWidth: 5,
  },
  selected: { backgroundColor: gold },
  pressed: { opacity: 0.78 },
  disabled: { backgroundColor: "#b0cacc" },
  number: { fontSize: 16, fontWeight: "900", color: ink },
  dimensions: { fontSize: 12, fontWeight: "700", color: ink },
  ask: { flex: 1.5, flexDirection: "row", gap: 4 },
  clack: { width: 37, height: 37, overflow: "hidden" },
  sprite: { width: 111, height: 74 },
  hud: {
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 14,
    backgroundColor: ink,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  chapter: { fontSize: 19, fontWeight: "900", color: cream },
  info: {
    fontSize: 14,
    fontWeight: "700",
    color: "#acebe4",
    textTransform: "capitalize",
  },
  hearts: {
    color: "#ff7583",
    fontWeight: "800",
    fontSize: 28,
    letterSpacing: 1,
  },
  tip: {
    alignSelf: "center",
    backgroundColor: "#032b40ee",
    borderRadius: 16,
    overflow: "hidden",
    paddingVertical: 7,
    paddingHorizontal: 12,
    color: cream,
    textAlign: "center",
    fontWeight: "700",
    fontSize: 14,
  },
  warning: {
    textAlign: "center",
    padding: 6,
    color: "white",
    backgroundColor: "#8f132f",
  },
  results: {
    backgroundColor: ink,
    borderRadius: 14,
    padding: 8,
    gap: 5,
    alignItems: "center",
  },
  resultText: { color: gold, fontWeight: "700", textAlign: "center" },
  shade: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#001c32b0",
  },
  sheet: {
    maxHeight: "92%",
    width: "92%",
    maxWidth: 460,
    backgroundColor: ink,
    borderRadius: 20,
    padding: 18,
    gap: 10,
    borderColor: gold,
    borderWidth: 2,
  },
  guide: { gap: 14 },
  body: { color: cream, fontSize: 16, lineHeight: 22, fontWeight: "500" },
  setting: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
});
