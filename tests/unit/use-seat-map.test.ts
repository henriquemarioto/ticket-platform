import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSeatMap } from "@/hooks/use-seat-map";

const hooks = vi.hoisted(() => ({
  states: [] as unknown[],
  cleanups: [] as Array<() => void>,
}));

vi.mock("react", () => ({
  useState: (initial: unknown) => {
    const index = hooks.states.push(initial) - 1;
    return [initial, (value: unknown) => (hooks.states[index] = value)];
  },
  useRef: (current: unknown) => ({ current }),
  useCallback: (callback: unknown) => callback,
  useEffect: (effect: () => void | (() => void)) => {
    const cleanup = effect();
    if (cleanup) hooks.cleanups.push(cleanup);
  },
}));
vi.mock("@/components/ui/toast", () => ({ useToast: () => ({ warning: vi.fn() }) }));

const SEATS = [{ id: "a1", status: "AVAILABLE" }];

describe("Consulta periódica do mapa (UC28)", () => {
  const fetchMock = vi.fn();

  const respondAfter = (latency: number, ok = true) =>
    fetchMock.mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () => resolve({ ok, json: async () => ({ sectors: [{ id: "setor", seats: SEATS }] }) }),
            latency
          )
        )
    );

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", fetchMock.mockReset());
    vi.stubGlobal("document", {
      visibilityState: "visible",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    hooks.states.length = 0;
  });

  afterEach(() => {
    hooks.cleanups.splice(0).forEach((cleanup) => cleanup());
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("carrega o mapa mesmo quando a API demora mais que o intervalo", async () => {
    respondAfter(6000);
    useSeatMap("evento", "setor");
    await vi.advanceTimersByTimeAsync(7000);

    expect(hooks.states[0]).toEqual(SEATS);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("avisa a falha de uma API lenta e continua tentando", async () => {
    respondAfter(6000, false);
    useSeatMap("evento", "setor");
    await vi.advanceTimersByTimeAsync(12000);

    expect(hooks.states[1]).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("consulta de novo na hora quando a atualização é forçada", async () => {
    respondAfter(1000);
    const { refresh } = useSeatMap("evento", "setor");
    refresh();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
