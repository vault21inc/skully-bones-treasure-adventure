import { memo, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from "react-native";
import { finished, state } from "../../src/game.ts";
import { junkNames } from "../../src/core/junk.ts";
import { islandColors } from "../../src/islandColors.ts";
import type { previews } from "./preview";
import type { useVoyage } from "./useVoyage";

const ink = "#032b40";
const gold = "#ffcf57";

type Props = {
  map: (typeof previews)[number];
  game: ReturnType<typeof useVoyage>;
  width: number;
  scrolling: (enabled: boolean) => void;
};

export function Chart({ map, game, width, scrolling }: Props) {
  const { touch, pending, command, voyage } = game;
  const { run } = voyage.attempts[map.id];
  const done = finished(run);
  const { clue } = run;
  const origin = useRef({ x: 0, y: 0 });
  const point = ({ nativeEvent: e }: GestureResponderEvent) => ({
    x: e.pageX - origin.current.x,
    y: e.pageY - origin.current.y,
  });
  const unit = (width - 20) / map.size;
  return (
    <View style={[styles.frame, { width }]}>
      <View style={styles.chart}>
        {map.rows.map((row, y) => (
          <View key={y} style={styles.row}>
            {row.map((_, x) => {
              const cell = y * map.size + x;

              return (
                <Square
                  key={cell}
                  map={map}
                  cell={cell}
                  kind={state(run, cell)}
                  done={done}
                  unit={unit}
                  command={command}
                  tapped={pending === cell}
                  target={
                    clue?.squares.includes(cell)
                      ? clue.family
                        ? "mark"
                        : "dig"
                      : undefined
                  }
                  evidence={clue?.evidence?.includes(cell)}
                  junk={run.junkByCell[cell]}
                />
              );
            })}
          </View>
        ))}
        {/* A single hit surface keeps coordinates relative to the grid, including
            when a finger crosses a text glyph or leaves and re-enters the map. */}
        <View
          accessible={false}
          importantForAccessibility="no"
          style={StyleSheet.absoluteFill}
          onLayout={({ nativeEvent: { layout } }) =>
            touch.resize(layout.width, map.size)
          }
          onStartShouldSetResponder={() => !done}
          onResponderGrant={(event) => {
            scrolling(false);
            const { pageX, pageY, locationX, locationY, touches } =
              event.nativeEvent;
            origin.current = { x: pageX - locationX, y: pageY - locationY };
            if (touches.length === 1)
              touch.start(point(event), event.nativeEvent.timestamp);
          }}
          onResponderStart={(event) => {
            if (event.nativeEvent.touches.length > 1) touch.interrupt();
          }}
          onResponderMove={(event) => touch.move(point(event))}
          onResponderTerminationRequest={() => false}
          onResponderTerminate={() => {
            touch.interrupt();
            scrolling(true);
          }}
          onResponderRelease={(event) => {
            touch.end(point(event), event.nativeEvent.timestamp);
            scrolling(true);
          }}
        />
      </View>
    </View>
  );
}

// A sweep changes only a few squares per frame, even on the 12×12 board.
const Square = memo(function Square({
  map,
  cell,
  kind,
  done,
  unit,
  command,
  tapped,
  target,
  evidence,
  junk,
}: {
  map: Props["map"];
  cell: number;
  kind: ReturnType<typeof state>;
  done: boolean;
  unit: number;
  command: Props["game"]["command"];
  tapped: boolean;
  target?: "mark" | "dig";
  evidence?: boolean;
  junk?: number;
}) {
  const y = Math.floor(cell / map.size),
    x = cell % map.size;
  const row = map.rows[y];
  const island = row[x];
  const open = !done && (kind === "empty" || kind === "mark");
  const icon = Math.max(13, Math.floor(unit * 0.77));
  const letter = String.fromCharCode(65 + island);
  const label =
    kind === "token"
      ? "coin"
      : kind === "seal"
        ? "ruled out"
        : kind === "miss"
          ? junkNames[junk!]
          : kind;
  const hint = target
    ? target === "mark"
      ? ", mark here"
      : ", dig here"
    : evidence
      ? ", possible coin"
      : "";
  const mark = () =>
    command({
      type: kind === "mark" ? "erase" : "mark",
      cells: [cell],
    });
  return (
    <View
      accessible
      accessibilityRole={open ? "button" : "text"}
      accessibilityLabel={`Row ${y + 1}, column ${x + 1}, island ${letter}, ${label}${hint}`}
      accessibilityHint={
        open
          ? kind === "mark"
            ? "Erase mark"
            : "Mark square. Use the Dig action to dig."
          : undefined
      }
      accessibilityActions={
        open
          ? [
              { name: "activate" },
              ...(kind === "empty" ? [{ name: "dig", label: "Dig" }] : []),
            ]
          : undefined
      }
      onAccessibilityAction={
        open
          ? ({ nativeEvent: { actionName } }) => {
              if (actionName === "activate") mark();
              if (actionName === "dig") command({ type: "dig", cell });
            }
          : undefined
      }
      style={[
        styles.cell,
        {
          backgroundColor: islandColors[island],
          borderLeftWidth: x && row[x - 1] !== island ? 2.5 : x ? 0.6 : 0,
          borderTopWidth:
            y && map.rows[y - 1][x] !== island ? 2.5 : y ? 0.6 : 0,
          borderLeftColor: x && row[x - 1] !== island ? ink : "#032b4050",
          borderTopColor:
            y && map.rows[y - 1][x] !== island ? ink : "#032b4050",
        },
      ]}
    >
      {kind === "token" || kind === "miss" ? (
        <View
          style={[
            styles.disc,
            {
              width: icon,
              height: icon,
              backgroundColor: kind === "token" ? gold : "#b02835",
            },
          ]}
        >
          <Text
            allowFontScaling={false}
            style={{
              color: kind === "token" ? "#803900" : "white",
              fontWeight: "900",
              fontSize: icon * 0.6,
              lineHeight: icon * 0.76,
              includeFontPadding: false,
            }}
          >
            {kind === "token" ? "★" : "!"}
          </Text>
        </View>
      ) : (
        <Text
          allowFontScaling={false}
          style={[
            styles.symbol,
            {
              fontSize:
                kind === "empty"
                  ? Math.min(14, unit * 0.37)
                  : kind === "mark"
                    ? icon
                    : icon * 0.51,
              lineHeight: icon * 1.1,
            },
            (kind === "empty" || kind === "seal") && styles.faint,
          ]}
        >
          {kind === "empty" ? letter : kind === "seal" ? "•" : "×"}
        </Text>
      )}
      {tapped && <View style={styles.pending} />}
      {target && (
        <View style={[styles.ring, target === "dig" && styles.dig]}>
          <View
            style={[styles.outline, target === "dig" && styles.digOutline]}
          />
        </View>
      )}
      {evidence && <View style={styles.evidence} />}
    </View>
  );
});

const styles = StyleSheet.create({
  frame: {
    padding: 5,
    backgroundColor: gold,
    borderRadius: 15,
    borderWidth: 3,
    borderColor: ink,
  },
  chart: {
    aspectRatio: 1,
    borderColor: ink,
    borderWidth: 2,
    borderRadius: 7,
    overflow: "hidden",
  },
  row: { flex: 1, flexDirection: "row" },
  cell: { flex: 1, alignItems: "center", justifyContent: "center" },
  symbol: { fontWeight: "900", color: ink, includeFontPadding: false },
  faint: { opacity: 0.64, fontWeight: "700" },
  disc: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 50,
    borderColor: ink,
    borderWidth: 1.6,
  },
  pending: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#ffffff91",
    borderWidth: 2,
    borderColor: "white",
  },
  ring: {
    ...StyleSheet.absoluteFill,
    borderWidth: 1.5,
    borderColor: ink,
    borderRadius: 5,
  },
  outline: { flex: 1, borderWidth: 3, borderColor: "#fff534", borderRadius: 3 },
  dig: { borderRadius: 50 },
  digOutline: { borderRadius: 50, borderColor: "#19ff6b" },
  evidence: {
    position: "absolute",
    backgroundColor: "#0054da",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "white",
    width: 9,
    height: 9,
    top: 1,
    right: 1,
  },
});
