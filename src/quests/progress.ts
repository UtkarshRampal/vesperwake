export type Save = {
  version: 1;
  stage: number;
  low: boolean;
  tokens: number[];
  pell: boolean;
  ending: string;
};
export const fresh = (): Save => ({
  version: 1,
  stage: 0,
  low: false,
  tokens: [],
  pell: false,
  ending: "",
});
export const key = "vesperwake.orra.v1";
export function read(raw: string | null): Save | null {
  try {
    const s = JSON.parse(raw || "null");
    return s?.version === 1 &&
      Number.isInteger(s.stage) &&
      s.stage >= 0 &&
      s.stage <= 4 &&
      typeof s.low === "boolean" &&
      typeof s.pell === "boolean" &&
      typeof s.ending === "string" &&
      Array.isArray(s.tokens) &&
      s.tokens.every((i: number) => [3, 4, 5].includes(i)) &&
      new Set(s.tokens).size === s.tokens.length
      ? s
      : null;
  } catch {
    return null;
  }
}
export function ring(s: Save, west: boolean) {
  if (s.stage !== 1) return "Silence the watch first";
  if (west) {
    s.low = true;
    return "One voice  ·  Now sound the east bell";
  }
  if (!s.low) return "The gears slip  ·  One before two";
  s.stage = 2;
  return "The iron gate rises";
}
export function objective(s: Save) {
  return [
    "Defeat the two harbour guards",
    s.low ? "Sound the east bell  ·  II" : "Sound the west bell  ·  I",
    "Defeat the Knocker",
    "Face Maud in the high court",
    "Take the rope beneath the great bell",
  ][s.stage];
}
export const chapters = [
  "The Silent Road",
  "The Diver’s Code",
  "The Iron Suit",
  "The Salvager",
  "An Honest Sound",
];
export const endings = (s: Save) =>
  s.tokens.length === 3
    ? ["Ring the bell", "Break the bell", "Call the relief watch"]
    : ["Ring the bell", "Break the bell"];
