import { advance, fresh, snapshot, type Settings } from "../science/model";
export type Reading = ReturnType<typeof snapshot>;
export const treatments = [
  "Serial dilution",
  "Positive control",
  "Negative control",
  "Sample blank",
] as const;
export type Treatment = (typeof treatments)[number];
export type Plan = {
  groups: Treatment[];
  seconds: number;
  replicates: number;
  factor: number;
};
export type Row = Reading & {
  batch: string;
  treatment: Treatment | "Manual";
  replicate: number;
};
export function series(p: Settings, plan: Plan) {
  const tubes: { treatment: Treatment; p: Settings }[] = [];
  for (const treatment of plan.groups) {
    if (treatment === "Serial dilution") {
      for (let i = 0; i < 5; i++)
        tubes.push({
          treatment,
          p: { ...p, substrate: p.substrate / plan.factor ** i },
        });
    } else if (treatment === "Positive control") {
      tubes.push({ treatment, p: { ...p, mode: "None", inhibitor: 0 } });
    } else
      tubes.push({
        treatment,
        p: {
          ...p,
          enzyme: 0,
          substrate: treatment === "Sample blank" ? 0 : p.substrate,
        },
      });
  }
  return tubes;
}
export function runProtocol(p: Settings, plan: Plan): Row[] {
  const batch = new Date().toISOString();
  return series(p, plan).flatMap(({ p, treatment }) =>
    Array.from({ length: plan.replicates }, (_, i) => ({
      ...snapshot(p, advance(p, fresh(p), plan.seconds)),
      batch,
      treatment,
      replicate: i + 1,
    })),
  );
}
function csvField(value: Row[keyof Row]) {
  const text = String(value ?? "");
  return /[,"\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}
export function csv(rows: Row[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]) as (keyof Row)[];
  return [
    keys.map(csvField).join(","),
    ...rows.map((row) => keys.map((key) => csvField(row[key])).join(",")),
  ].join("\r\n");
}
export function download(rows: Row[], format: "csv" | "json") {
  const file = new Blob(
    [format === "csv" ? csv(rows) : JSON.stringify(rows, null, 2)],
    { type: format === "csv" ? "text/csv;charset=utf-8" : "application/json" },
  );
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.download =
    "EnzyLab-" + new Date().toISOString().slice(0, 10) + "." + format;
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
