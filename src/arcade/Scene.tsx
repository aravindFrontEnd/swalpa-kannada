import { useEffect, useState, type ReactNode } from "react";
import type { StageView } from "./three/Stage3D";
import type { SpokenClip } from "./voiceShape";

type Loaded = typeof import("./three/Stage3D").Stage3D;
/** Loads the 3D scene on demand. Keeps the 2D scene where 3D cannot run. */
export function Scene({
  fallback,
  ...stage
}: {
  scenario: number;
  view: StageView;
  voice: { current: SpokenClip | undefined };
  label: string;
  fallback: ReactNode;
}) {
  const [Stage3D, load] = useState<Loaded>(),
    [flat, setFlat] = useState(false);
  useEffect(() => {
    let alive = true;
    import("./three/Stage3D").then(
      (part) => alive && load(() => part.Stage3D),
      () => alive && setFlat(true),
    );
    return () => {
      alive = false;
    };
  }, []);
  if (flat) return fallback;
  if (!Stage3D) return <div className="stage" />;
  return <Stage3D {...stage} onFail={() => setFlat(true)} />;
}
