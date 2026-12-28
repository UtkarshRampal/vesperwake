import { readFileSync, writeFileSync } from "node:fs";
const paths = [
  "three",
  "@dimforge/rapier3d-compat",
  "@fontsource/cinzel",
  "@fontsource/manrope",
];
writeFileSync(
  "public/notices.txt",
  [
    "Vesperwake — The Drowned Choir",
    "Based on themes in the public-domain Beowulf. J. Lesslie Hall translation, 1892.",
    "Environment maps by Poly Haven contributors under CC0: mossy_cobblestone, castle_brick_07, rock_face_03, rusty_metal_02, qwantani_dusk_2_puresky, pine_tree_01 (twig colour and mask). https://polyhaven.com/license",
    "Original music, sea and speaking performances generated with OpenAI Sound. Title art generated with OpenAI Image.",
    ...paths.map(
      (p) => p + "\n" + readFileSync("node_modules/" + p + "/LICENSE", "utf8"),
    ),
  ].join("\n\n"),
);
