export type Script = string[][];
export const intro: Script = [
  [
    "Pell",
    "Twelve boats out there, Iven. My boy is on the last. And somebody’s torn out the clapper.",
  ],
  ["Iven", "That suit on the bridge. I made the catch on its glove."],
  [
    "Pell",
    "Then you know where it opens. Get past the watch. One bell west, two east. In that order.",
  ],
];
export const pell: Script = [
  ["Pell", "Here. A spare flask. Keep it inside your coat or it’ll freeze."],
  ["Iven", "You used to send me up here with hot milk in one of these."],
  ["Pell", "Used to have two children to send. Bring the other one home."],
];
export const knocker: Script = [
  ["Iven", "One. Two. One. He keeps knocking on the inside of that helmet."],
  [
    "The Knocker",
    "Three knocks from inside the suit. The diver’s signal for air.",
  ],
];
export const glove: Script = [
  ["Iven", "A left-handed catch. Tom was the only lefty on my floor."],
  [
    "Iven",
    "The night the water came up, he knocked like that. I had time to open the hatch. I finished pouring instead.",
  ],
  [
    "Maud",
    "Twenty years I’ve been patching that suit. I’d like my son to lie still now.",
  ],
];
export const maud: Script = [
  [
    "Maud",
    "Every time you ring it, a little more of his name wears off the bronze.",
  ],
  [
    "Iven",
    "My brother’s coming in blind. Tell me how to get him past the rocks.",
  ],
  [
    "Maud",
    "Put a living soul on every headland, like we used to. Start with yourself.",
  ],
];
export const victory: Script = [
  [
    "Maud",
    "Go on, then. Look inside the bell. See how many letters he’s got left.",
  ],
  ["Iven", "Just the T."],
];
export const dialogue = [
  ...intro,
  ...pell,
  ...knocker,
  ...glove,
  ...maud,
  ...victory,
];
export const endingText = [
  [
    "Another Winter",
    "Twelve lamps come into harbour. At low tide Iven brings Maud the last shaving of brass. Neither woman can make out the letter.",
  ],
  [
    "Open Water",
    "The bell splits at the seam. Eleven lamps come home. Iven pushes a skiff into the dark and takes the oars herself.",
  ],
  [
    "The Relief Watch",
    "Three families answer with hand bells. Then a fourth. By the time the last boat turns in, Iven has given up her berth and begun the first watch.",
  ],
];
export const checks = [
  "Nell  ·  Paid in full, less one tin of peaches.",
  "Orris  ·  Half wages sent home every Friday.",
  "Tom  ·  Sixpence for a left-handed glove.",
];
