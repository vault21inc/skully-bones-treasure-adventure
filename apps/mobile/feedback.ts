import { useRef } from "react";
import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import type { Cue, Voyage } from "./voyage";

const samples: Record<string, Record<Exclude<Cue, "hint">, number>> = {
  level_0001: {
    mark: require("./assets/01-mark.wav"),
    found: require("./assets/01-found.wav"),
    miss: require("./assets/01-miss.wav"),
    win: require("./assets/01-win.wav"),
  },
  level_0015: {
    mark: require("./assets/15-mark.wav"),
    found: require("./assets/15-found.wav"),
    miss: require("./assets/15-miss.wav"),
    win: require("./assets/15-win.wav"),
  },
  level_0025: {
    mark: require("./assets/25-mark.wav"),
    found: require("./assets/25-found.wav"),
    miss: require("./assets/25-miss.wav"),
    win: require("./assets/25-win.wav"),
  },
};

export function useFeedback({ active, sound, haptics }: Voyage) {
  const track = samples[active];
  const players = {
    mark: useAudioPlayer(track.mark),
    found: useAudioPlayer(track.found),
    miss: useAudioPlayer(track.miss),
    win: useAudioPlayer(track.win),
  };
  const lastMark = useRef(0);

  return (cue: Cue) => {
    if (cue === "mark") {
      const now = Date.now();
      if (now - lastMark.current < 65) return;
      lastMark.current = now;
    }
    if (haptics) {
      const effect =
        cue === "miss" || cue === "win"
          ? Haptics.notificationAsync(
              cue === "win"
                ? Haptics.NotificationFeedbackType.Success
                : Haptics.NotificationFeedbackType.Warning,
            )
          : cue === "found"
            ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
            : Haptics.selectionAsync();
      void effect.catch(() => {});
    }
    if (sound && cue !== "hint") {
      const player = players[cue];
      void player
        .seekTo(0)
        .then(() => player.play())
        .catch(() => {});
    }
  };
}
