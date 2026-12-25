// Tile legend:
// . = grass, , = flower, F = forest, ~ = water, M = mountain, B = bridge
// P = path, T = town icon, C = cave icon, S = sign, E = exit arrow
// W = stone wall, _ = wood floor, R = carpet, # = cave wall, : = cave floor
// D = stairs down, U = stairs up

export const WALKABLE = new Set([".", ",", "F", "B", "P", "T", "C", "E", "_", "R", ":", "D", "U"]);
export const ENCOUNTER_TILES = new Set([".", ",", "F", ":"]);

function parseGrid(lines) {
  return lines.map((line) => line.split(""));
}

export const MAPS = {
  village: {
    id: "village",
    name: "风语村",
    bgType: "grass",
    encounterTable: null,
    grid: parseGrid([
      "WWWWWWWWWWWWWWWW",
      "W____W_RR_W____W",
      "W____W_RR_W____W",
      "W__WW__RR__WW__W",
      "W______PP______W",
      "W...,,,PP,,,...W",
      "W..F...PP...F..W",
      "W..F.S.PP......W",
      "W......PP..F...W",
      "W......PP......W",
      "WWWWWWWEEWWWWWWW",
    ]),
    warps: [
      { x: 7, y: 10, targetMap: "world", targetX: 4, targetY: 8 },
      { x: 8, y: 10, targetMap: "world", targetX: 4, targetY: 8 },
    ],
    npcs: [
      {
        id: "elder",
        x: 7,
        y: 2,
        sprite: "elder",
        name: "村长奥尔登",
        type: "elder",
      },
      {
        id: "shopkeeper",
        x: 2,
        y: 2,
        sprite: "shop",
        name: "武器道具商",
        type: "shop",
      },
      {
        id: "innkeeper",
        x: 13,
        y: 2,
        sprite: "inn",
        name: "旅店老板娘",
        type: "inn",
      },
      {
        id: "villager_guard",
        x: 10,
        y: 6,
        sprite: "guard",
        name: "巡逻卫兵",
        type: "talk",
        lines: [
          "往南走出村子，穿过河上的木桥，就能看到东北方的【幽暗洞窟】。",
          "如果受伤了，记得回来找旅店老板娘休息（只需 20 金币）。",
        ],
      },
    ],
    chests: [
      { id: "village_chest_1", x: 1, y: 8, item: "potion", qty: 2, label: "恢复药 ×2" },
    ],
    signs: [
      { x: 5, y: 7, text: "【风语村】\n向南前往艾瑟尔大陆 · 东北方是幽暗洞窟。" },
    ],
  },

  world: {
    id: "world",
    name: "艾瑟尔大陆",
    bgType: "grass",
    encounterTable: "world",
    encounterRate: 0.085,
    grid: parseGrid([
      "MMMMMMMMMMMMMMMMMMMM",
      "MM..FF...~~~~...MMMM",
      "M..FFFF..~~~~..C..MM",
      "M..FF.F..~~~~..P..MM",
      "M..,,,...~~~~..P..MM",
      "M..PPPP..~~~~..P..MM",
      "M..P..PBBBBBBPPP..MM",
      "M..PT.P..~~~~.....MM",
      "M..PPPP..~~~~..F..MM",
      "M...,,...~~~~..FF.MM",
      "M..FFF...~~~~..FF.MM",
      "MM..FF..~~~~~~...MMM",
      "MMMMMMMMMMMMMMMMMMMM",
    ]),
    warps: [
      { x: 4, y: 7, targetMap: "village", targetX: 7, targetY: 9 },
      { x: 15, y: 2, targetMap: "cave1", targetX: 2, targetY: 9 },
    ],
    npcs: [],
    chests: [
      { id: "world_chest_1", x: 17, y: 4, item: "ether", qty: 1, label: "以太 ×1" },
    ],
    signs: [],
  },

  cave1: {
    id: "cave1",
    name: "幽暗洞窟 B1F",
    bgType: "cave",
    encounterTable: "cave1",
    encounterRate: 0.1,
    grid: parseGrid([
      "################",
      "#:::::::##::::D#",
      "#::###::##::##:#",
      "#::###::::::##:#",
      "#::::::###:::::#",
      "#####::###::####",
      "#::::::##::::::#",
      "#::##::##::##::#",
      "#::##::::::##::#",
      "#U:::::::::::::#",
      "################",
    ]),
    warps: [
      { x: 1, y: 9, targetMap: "world", targetX: 15, targetY: 3 },
      { x: 14, y: 1, targetMap: "cave2", targetX: 2, targetY: 8 },
    ],
    npcs: [],
    chests: [
      { id: "cave1_chest_1", x: 14, y: 6, item: "hiPotion", qty: 1, label: "高级药 ×1" },
      { id: "cave1_chest_2", x: 1, y: 1, item: "ironSword", qty: 1, label: "铁剑 ×1" },
    ],
    signs: [],
  },

  cave2: {
    id: "cave2",
    name: "幽暗洞窟 B2F（星晶祭坛）",
    bgType: "cave",
    encounterTable: "cave2",
    encounterRate: 0.08,
    grid: parseGrid([
      "################",
      "######::::######",
      "#####::::::#####",
      "#####::RR::#####",
      "######:RR:######",
      "###::::RR::::###",
      "###:##:RR:##:###",
      "###::::::::::###",
      "#U:::::##::::::#",
      "################",
    ]),
    warps: [
      { x: 1, y: 8, targetMap: "cave1", targetX: 13, targetY: 1 },
    ],
    npcs: [
      {
        id: "wind_crystal",
        x: 8,
        y: 2,
        sprite: "crystal",
        name: "风之星晶",
        type: "crystalBoss",
      },
    ],
    chests: [
      { id: "cave2_chest_1", x: 3, y: 5, item: "phoenix", qty: 1, label: "复苏羽 ×1" },
      { id: "cave2_chest_2", x: 12, y: 5, item: "ether", qty: 1, label: "以太 ×1" },
    ],
    signs: [],
  },
};
