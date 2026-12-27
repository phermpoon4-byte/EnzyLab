import { GA3_OFFLINE_SDF } from "../data/ga3Sdf";
export type Structure = "ga3" | "complex";
export const sources = {
  ga3: "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/6466/SDF?record_type=3d",
  complex: "https://files.rcsb.org/download/2ZSH.pdb",
};
async function read(url: string, mode: Structure, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Structure unavailable");
  const data = await response.text();
  const valid =
    mode === "ga3"
      ? /^6466\s/.test(data) &&
        /^\s*47\s+51.*V2000/m.test(data) &&
        data.includes("M  END")
      : /^ATOM  .{15}A/m.test(data) &&
        /^ATOM  .{15}B/m.test(data) &&
        /^HETATM.{11}GA3 /m.test(data);
  if (!valid) throw new Error("Invalid structure");
  return data;
}
export async function loadStructure(mode: Structure, signal: AbortSignal) {
  const request = new AbortController();
  const cancel = () => request.abort();
  signal.throwIfAborted();
  signal.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(cancel, mode === "ga3" ? 5500 : 6500);
  try {
    const data = await read(sources[mode], mode, request.signal);
    return { data, live: true };
  } catch {
    signal.throwIfAborted();
    const data =
      mode === "ga3"
        ? GA3_OFFLINE_SDF
        : await read(
            import.meta.env.BASE_URL + "fallback/2zsh-lite.pdb",
            mode,
            signal,
          );
    return { data, live: false };
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener("abort", cancel);
  }
}
