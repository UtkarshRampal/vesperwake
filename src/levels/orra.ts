export const gates = [32, 58];
export const stops = [0, 0, 35, 61, 78];
export const items = [
  { x: -2.7, s: 2, label: "Speak to Pell", kind: "pell" },
  { x: -6, s: 21, label: "Sound the west bell  ·  I", kind: "low" },
  { x: 6, s: 25, label: "Sound the east bell  ·  II", kind: "high" },
  { x: 6, s: 6, label: "Take wage check", kind: "token" },
  { x: -6, s: 43, label: "Take wage check", kind: "token" },
  { x: 6, s: 67, label: "Take wage check", kind: "token" },
  { x: 0, s: 86, label: "Take the bell rope", kind: "choice" },
];
export const enemies = [
  { x: 0, s: 13, type: "watch", name: "Harbour watch", hp: 52 },
  { x: 1, s: 24, type: "watch", name: "Chain guard", hp: 70 },
  { x: 0, s: 49, type: "knocker", name: "The Knocker", hp: 180 },
  { x: 0, s: 78, type: "maud", name: "Maud, the Salvager", hp: 285 },
] as const;
export const casks = [
  [-4, 8],
  [3.8, 18],
  [4.7, 18.6],
  [-4.8, 40],
  [4.4, 55],
  [-5, 69],
];
export const sidePosts = [-3, 5, 13, 29, 38, 46, 54, 62, 71, 81, 89];
