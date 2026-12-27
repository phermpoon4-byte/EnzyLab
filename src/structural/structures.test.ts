import { afterEach, expect, test, vi } from "vitest";
import { readFileSync } from "node:fs";
import { loadStructure } from "./structures";
import { groups } from "../data/ga3Sdf";
afterEach(() => vi.unstubAllGlobals());
test("embedded conformer preserves one-based functional group atom serials", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  const { data, live } = await loadStructure(
    "ga3",
    new AbortController().signal,
  );
  expect(live).toBe(false);
  const atoms = data.split("\n").slice(4, 51);
  const elements = (serials: readonly number[]) =>
    serials.map((n) => atoms[n - 1].slice(31, 34).trim()).join("");
  expect(elements(groups.carboxyl.serials)).toBe("COOH");
  expect(elements(groups.hydroxyl.serials)).toBe("OHOHCC");
  expect(elements(groups.lactone.serials)).toBe("OOCCCC");
});
test("local PDB fallback has both chains and intact GA3", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(new Response("offline", { status: 503 }))
      .mockResolvedValueOnce(
        new Response(readFileSync("public/fallback/2zsh-lite.pdb", "utf8")),
      ),
  );
  const { data, live } = await loadStructure(
    "complex",
    new AbortController().signal,
  );
  expect(live).toBe(false);
  expect(data.match(/^HETATM.*GA3/gm)).toHaveLength(25);
});
test.each([200, 404])(
  "error page with HTTP %i never reaches the PDB parser",
  async (status) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<html>Missing</html>", { status })),
    );
    await expect(
      loadStructure("complex", new AbortController().signal),
    ).rejects.toThrow();
  },
);

const hangingRequest = (_url: string, { signal }: { signal: AbortSignal }) =>
  new Promise<Response>((_, reject) =>
    signal.addEventListener("abort", () => reject(signal.reason), {
      once: true,
    }),
  );
test.each([
  ["ga3", 5500],
  ["complex", 6500],
] as const)("a slow %s request falls back after %i ms", async (mode, limit) => {
  vi.useFakeTimers();
  try {
    const fetcher = vi.fn(hangingRequest);
    if (mode === "complex")
      fetcher
        .mockImplementationOnce(hangingRequest)
        .mockResolvedValueOnce(
          new Response(readFileSync("public/fallback/2zsh-lite.pdb", "utf8")),
        );
    vi.stubGlobal("fetch", fetcher);
    const pending = loadStructure(mode, new AbortController().signal);
    const signal = fetcher.mock.calls[0][1].signal;
    await vi.advanceTimersByTimeAsync(limit - 1);
    expect(signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(signal.aborted).toBe(true);
    expect((await pending).live).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(mode === "complex" ? 2 : 1);
  } finally {
    vi.useRealTimers();
  }
});
test("changing models aborts the old request without a second fallback fetch", async () => {
  const fetcher = vi.fn(hangingRequest);
  vi.stubGlobal("fetch", fetcher);
  const controller = new AbortController();
  const pending = loadStructure("complex", controller.signal);
  controller.abort();
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  expect(fetcher).toHaveBeenCalledTimes(1);
});
