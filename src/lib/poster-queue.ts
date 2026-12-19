type Slides = { position: number; requested: number; ready: string[] };
export const initialSlides: Slides = { position: 0, requested: 0, ready: [] };

/** Keep the old poster and event together until the latest requested poster is decoded. */
export function updateSlides(state: Slides, lineup: string[], action: { step: number } | { settled: string }): Slides {
  if (!lineup.length) return initialSlides;
  const requested = (state.requested + ("step" in action ? action.step : 0) + lineup.length) % lineup.length;
  const ready = "settled" in action && !state.ready.includes(action.settled)
    ? [...state.ready, action.settled] : state.ready;
  return {
    position: ready.includes(lineup[requested]) ? requested : state.position % lineup.length,
    requested,
    ready,
  };
}

export function posterQueue<T extends string>(state: Slides, lineup: T[], idle: boolean) {
  const current = lineup[state.position % lineup.length];
  const requested = lineup[state.requested % lineup.length];
  const next = lineup[(state.position + 1) % lineup.length];
  return Array.from(new Set(lineup)).filter(art =>
    idle || art === current || art === requested || art === next || state.ready.includes(art)
  ).map(art => ({
    art,
    priority: art === current || art === requested ? "high" as const : art === next ? "auto" as const : "low" as const,
  }));
}
