import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Alert, AppState } from "react-native";
import Storage from "expo-sqlite/kv-store";
import { explainClue, finished, state } from "../../src/game.ts";
import { boardTouch } from "./touch";
import { advance, newVoyage, restore, type Move, type Voyage } from "./voyage";
import { useFeedback } from "./feedback";

const key = "skully.mobile.prototype.v1";
function load() {
  try {
    return { voyage: restore(Storage.getItemSync(key)), protectedSave: false };
  } catch {
    return { voyage: newVoyage(), protectedSave: true };
  }
}

export function useVoyage() {
  const [initial] = useState(load);
  const [voyage, render] = useState(initial.voyage);
  const [warning, setWarning] = useState(initial.protectedSave);
  const [pending, highlight] = useState<number>();
  const [reaction, react] = useState<"found" | "miss">();
  const feedback = useFeedback(voyage);
  // Native move events can arrive together before the next render.
  const latest = useRef(voyage);

  function save(next: Voyage) {
    latest.current = next;
    render(next);
    if (initial.protectedSave) return;
    try {
      Storage.setItemSync(key, JSON.stringify(next));
      setWarning(false);
    } catch {
      setWarning(true);
    }
  }

  function act(move: Move) {
    const result = advance(latest.current, move);
    const { cue, voyage: next } = result;
    const { run } = next.attempts[next.active];
    if (next !== latest.current) save(next);
    if (cue) feedback(cue);
    if (cue === "miss" || cue === "found") react(cue);
    else if (move.type === "restart" || move.type === "hint") react(undefined);
    if (move.type === "hint") {
      const clue = run.clue;
      if (!cue || !clue) {
        Alert.alert(
          "No fee today",
          "Clack has no more deductions to show. Try a different row or island.",
        );
      } else {
        Alert.alert(
          clue.family ? "Clack · Mark first" : "Clack · Safe to dig",
          (clue.family
            ? "Blue dots show the options for " + clue.group + ".\n\n"
            : "") + explainClue(clue, run).replace(" or left-click", ""),
        );
      }
    }
  }

  const dispatch = useRef(act);
  useLayoutEffect(() => {
    dispatch.current = act;
  });
  const [touch] = useState(() =>
    boardTouch(
      (cell) => {
        const { active, attempts } = latest.current;
        const { run } = attempts[active];
        return finished(run) ? "locked" : state(run, cell);
      },
      (move) => dispatch.current(move),
      highlight,
      (callback, delay) => {
        const timer = setTimeout(callback, delay);
        return () => clearTimeout(timer);
      },
    ),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (status) => {
      if (status !== "active") touch.interrupt();
    });
    return () => {
      subscription.remove();
      touch.dispose();
    };
  }, [touch]);

  function ask() {
    touch.interrupt();
    const { active, attempts } = latest.current;
    const { run } = attempts[active];
    const consult = () => act({ type: "hint" });
    if (run.clue) return consult();
    if (run.lives <= 1)
      return Alert.alert(
        "Keep that heart!",
        "Clack won’t take your last heart. Look for a row, column or island with one opening.",
      );
    Alert.alert(
      "Ask Clack?",
      "Spend one heart for help until your next find. You can still earn three stars, but this solve will count as assisted.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Spend 1 heart", onPress: consult },
      ],
    );
  }
  function restart() {
    touch.interrupt();
    const { active, attempts } = latest.current;
    const reset = () => act({ type: "restart" });
    if (finished(attempts[active].run)) return reset();
    Alert.alert(
      "Restart this map?",
      "You’ll lose this attempt. Your best score and other maps are safe.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Restart", style: "destructive", onPress: reset },
      ],
    );
  }
  function select(active: string) {
    touch.interrupt();
    if (latest.current.active === active) return;
    react(undefined);
    save({ ...latest.current, active });
  }
  function toggle(setting: "sound" | "haptics") {
    touch.interrupt();
    save({ ...latest.current, [setting]: !latest.current[setting] });
  }
  const command = useCallback(
    (move: Move) => {
      touch.interrupt();
      dispatch.current(move);
    },
    [touch],
  );

  return {
    voyage,
    warning,
    reaction,
    pending,
    touch,
    ask,
    restart,
    select,
    toggle,
    command,
  };
}
