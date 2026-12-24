import { useEffect, useRef, useState } from "react";

type Heard = Event & { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> };
type Recognition = EventTarget & { lang: string; continuous: boolean; start: () => void; stop: () => void; abort: () => void };
type Maker = new () => Recognition;

const maker = () => {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export function useDictation(lang: string, onWords: (words: string) => void) {
  const [state, setState] = useState<"off" | "on" | "blocked">("off");
  const live = useRef<Recognition | null>(null);
  const heard = useRef(onWords);
  useEffect(() => {
    heard.current = onWords;
  });
  useEffect(() => () => live.current?.abort(), []);
  const toggle = () => {
    if (live.current) return live.current.stop();
    const Make = maker();
    if (!Make) return;
    const r = new Make();
    r.lang = lang;
    // Chrome on Android repeats what it heard when it listens on
    r.continuous = !/Android/i.test(navigator.userAgent);
    r.addEventListener("result", (e) => {
      const { resultIndex, results } = e as Heard;
      for (let i = resultIndex; i < results.length; i++) if (results[i].isFinal) heard.current(results[i][0].transcript.trim());
    });
    r.addEventListener("error", (e) => (e as Event & { error?: string }).error === "not-allowed" && setState("blocked"));
    r.addEventListener("end", () => {
      live.current = null;
      setState((s) => (s === "blocked" ? s : "off"));
    });
    live.current = r;
    setState("on");
    r.start();
  };
  return { supported: !!maker(), state, toggle };
}
