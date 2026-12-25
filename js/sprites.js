// Procedural 16-bit pixel-art sprites & tile renderer
function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function drawPixels(ctx, grid, palette, scale = 1, ox = 0, oy = 0) {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
    }
  }
}

const TILE_SIZE = 32;

export function createSpriteSheet() {
  const tiles = {};
  const sprites = {};

  // --- WORLD & MAP TILES (32x32 built from crisp 16x16 pixel style x2) ---
  tiles.grass = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#3f8e3d";
    ctx.fillRect(0, 0, 32, 32);
    // grass tufts
    ctx.fillStyle = "#4fa84c";
    [[4, 6], [18, 4], [10, 18], [24, 22], [2, 26]].forEach(([x, y]) => {
      ctx.fillRect(x, y, 2, 4);
      ctx.fillRect(x + 2, y + 2, 2, 2);
    });
    ctx.fillStyle = "#2f7030";
    [[14, 10], [26, 12], [6, 24], [20, 28]].forEach(([x, y]) => {
      ctx.fillRect(x, y, 4, 2);
    });
    return c;
  })();

  tiles.flower = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.drawImage(tiles.grass, 0, 0);
    ctx.fillStyle = "#ffe66d";
    ctx.fillRect(8, 10, 4, 4);
    ctx.fillStyle = "#ff7aa2";
    ctx.fillRect(20, 20, 4, 4);
    ctx.fillStyle = "#fff";
    ctx.fillRect(9, 11, 2, 2);
    ctx.fillRect(21, 21, 2, 2);
    return c;
  })();

  tiles.forest = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#2c6d2c";
    ctx.fillRect(0, 0, 32, 32);
    // trunk
    ctx.fillStyle = "#6e4726";
    ctx.fillRect(13, 22, 6, 8);
    // layered canopy
    ctx.fillStyle = "#17461d";
    ctx.fillRect(4, 10, 24, 14);
    ctx.fillRect(8, 4, 16, 8);
    ctx.fillStyle = "#2f8034";
    ctx.fillRect(6, 10, 20, 10);
    ctx.fillRect(10, 4, 12, 8);
    ctx.fillStyle = "#4fa84c";
    ctx.fillRect(8, 8, 8, 4);
    ctx.fillRect(16, 12, 6, 4);
    return c;
  })();

  tiles.water = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#1b5eb5";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = "#2d78d6";
    ctx.fillRect(2, 6, 12, 2);
    ctx.fillRect(16, 16, 14, 2);
    ctx.fillRect(4, 24, 10, 2);
    ctx.fillStyle = "#79c2ff";
    ctx.fillRect(4, 6, 4, 2);
    ctx.fillRect(20, 16, 4, 2);
    return c;
  })();

  tiles.mountain = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.drawImage(tiles.grass, 0, 0);
    // main peak
    ctx.fillStyle = "#5c534c";
    ctx.beginPath();
    ctx.moveTo(2, 30);
    ctx.lineTo(16, 2);
    ctx.lineTo(30, 30);
    ctx.closePath();
    ctx.fill();
    // light slope
    ctx.fillStyle = "#8a7e72";
    ctx.beginPath();
    ctx.moveTo(6, 30);
    ctx.lineTo(16, 2);
    ctx.lineTo(16, 30);
    ctx.closePath();
    ctx.fill();
    // snow cap
    ctx.fillStyle = "#e8effa";
    ctx.beginPath();
    ctx.moveTo(11, 12);
    ctx.lineTo(16, 2);
    ctx.lineTo(21, 12);
    ctx.lineTo(18, 10);
    ctx.lineTo(16, 13);
    ctx.lineTo(14, 10);
    ctx.closePath();
    ctx.fill();
    return c;
  })();

  tiles.bridge = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.drawImage(tiles.water, 0, 0);
    ctx.fillStyle = "#7c4e24";
    ctx.fillRect(0, 6, 32, 20);
    ctx.fillStyle = "#a66c38";
    for (let x = 2; x < 32; x += 6) {
      ctx.fillRect(x, 8, 4, 16);
    }
    ctx.fillStyle = "#523214";
    ctx.fillRect(0, 6, 32, 2);
    ctx.fillRect(0, 24, 32, 2);
    return c;
  })();

  tiles.path = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#b5915b";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = "#caa770";
    ctx.fillRect(4, 4, 8, 4);
    ctx.fillRect(18, 14, 10, 4);
    ctx.fillRect(6, 24, 12, 4);
    ctx.fillStyle = "#916f3f";
    ctx.fillRect(22, 6, 4, 4);
    ctx.fillRect(10, 14, 4, 2);
    return c;
  })();

  tiles.town = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.drawImage(tiles.grass, 0, 0);
    // roof
    ctx.fillStyle = "#a83232";
    ctx.fillRect(4, 6, 24, 10);
    ctx.fillStyle = "#cc4747";
    ctx.fillRect(6, 8, 20, 4);
    // walls
    ctx.fillStyle = "#efe0c2";
    ctx.fillRect(6, 16, 20, 12);
    // door & windows
    ctx.fillStyle = "#5c361a";
    ctx.fillRect(13, 20, 6, 8);
    ctx.fillStyle = "#ffd966";
    ctx.fillRect(8, 18, 4, 4);
    ctx.fillRect(20, 18, 4, 4);
    return c;
  })();

  tiles.caveIcon = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.drawImage(tiles.grass, 0, 0);
    ctx.fillStyle = "#5a535e";
    ctx.fillRect(4, 8, 24, 22);
    ctx.fillStyle = "#7a7280";
    ctx.fillRect(6, 6, 20, 6);
    ctx.fillStyle = "#16111c";
    ctx.fillRect(10, 16, 12, 14);
    ctx.fillRect(12, 14, 8, 4);
    return c;
  })();

  tiles.woodFloor = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#7d512a";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = "#946234";
    for (let y = 0; y < 32; y += 8) {
      ctx.fillRect(0, y + 1, 32, 6);
      ctx.fillStyle = "#613c1d";
      ctx.fillRect(y % 16 === 0 ? 12 : 24, y, 2, 8);
      ctx.fillStyle = "#946234";
    }
    return c;
  })();

  tiles.stoneWall = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#4b4e5e";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = "#686c82";
    ctx.fillRect(2, 2, 12, 10);
    ctx.fillRect(16, 2, 14, 10);
    ctx.fillRect(2, 14, 18, 10);
    ctx.fillRect(22, 14, 8, 10);
    ctx.fillStyle = "#2d303d";
    ctx.fillRect(0, 26, 32, 6);
    return c;
  })();

  tiles.caveWall = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#2d2638";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = "#463c54";
    ctx.fillRect(2, 2, 14, 12);
    ctx.fillRect(18, 4, 12, 10);
    ctx.fillRect(4, 16, 24, 10);
    ctx.fillStyle = "#1a1521";
    ctx.fillRect(0, 28, 32, 4);
    ctx.fillRect(16, 2, 2, 14);
    return c;
  })();

  tiles.caveFloor = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#483f54";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = "#564b64";
    ctx.fillRect(4, 6, 6, 4);
    ctx.fillRect(20, 18, 8, 4);
    ctx.fillStyle = "#3a3245";
    ctx.fillRect(14, 10, 4, 4);
    ctx.fillRect(6, 24, 4, 2);
    return c;
  })();

  tiles.stairsDown = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.drawImage(tiles.caveFloor, 0, 0);
    ctx.fillStyle = "#120e18";
    ctx.fillRect(4, 4, 24, 24);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#6a5f7a" : "#4b4258";
      ctx.fillRect(6, 6 + i * 5, 20 - i * 2, 4);
    }
    return c;
  })();

  tiles.stairsUp = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.drawImage(tiles.caveFloor, 0, 0);
    ctx.fillStyle = "#262030";
    ctx.fillRect(4, 4, 24, 24);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === 0 ? "#c8d4f0" : "#807791";
      ctx.fillRect(6, 6 + i * 5, 20, 4);
    }
    return c;
  })();

  tiles.carpet = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#8a2234";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = "#b03046";
    ctx.fillRect(2, 2, 28, 28);
    ctx.fillStyle = "#e0b84c";
    ctx.fillRect(4, 4, 24, 2);
    ctx.fillRect(4, 26, 24, 2);
    return c;
  })();

  tiles.sign = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.drawImage(tiles.grass, 0, 0);
    ctx.fillStyle = "#5c3b1e";
    ctx.fillRect(14, 18, 4, 10);
    ctx.fillStyle = "#9c6d3e";
    ctx.fillRect(6, 8, 20, 12);
    ctx.fillStyle = "#d9b382";
    ctx.fillRect(8, 10, 16, 8);
    ctx.fillStyle = "#5c3b1e";
    ctx.fillRect(10, 12, 12, 2);
    ctx.fillRect(10, 15, 8, 2);
    return c;
  })();

  tiles.exit = (() => {
    const c = makeCanvas(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext("2d");
    ctx.drawImage(tiles.path, 0, 0);
    ctx.fillStyle = "#ffe58f";
    ctx.fillRect(12, 10, 8, 6);
    ctx.beginPath();
    ctx.moveTo(8, 16);
    ctx.lineTo(16, 26);
    ctx.lineTo(24, 16);
    ctx.closePath();
    ctx.fill();
    return c;
  })();

  // --- CHARACTER & OBJECT SPRITES ---
  const heroPalettes = {
    alex: { H: "#4a6cd4", h: "#6c8fff", S: "#f5cfa0", B: "#2c4fa8", G: "#ffd86b", W: "#dce8ff", D: "#262838" },
    lina: { H: "#e6edf7", h: "#ff8ba7", S: "#f7d4ae", B: "#d9e8ff", G: "#ff6b6b", W: "#ffffff", D: "#4a3048" },
    ren:  { H: "#2a2356", h: "#ffd86b", S: "#181430", B: "#3a2e7a", G: "#68c7ff", W: "#9c66ff", D: "#120d26" },
    elder:{ H: "#d9dce6", h: "#a8b0c4", S: "#ebc092", B: "#4a6b48", G: "#ffd86b", W: "#fff", D: "#333" },
    shop: { H: "#6e4020", h: "#8f5830", S: "#f2c594", B: "#2e7a5e", G: "#ffd86b", W: "#fff", D: "#2b2016" },
    inn:  { H: "#b84f39", h: "#d96b52", S: "#f5cfa0", B: "#78488c", G: "#ffe66d", W: "#fff", D: "#381c2e" },
    guard:{ H: "#7d889c", h: "#b8c4d9", S: "#f2c594", B: "#505a6e", G: "#ffd86b", W: "#fff", D: "#202430" },
  };

  const heroGrid = [
    "....HHHHHH......",
    "...HhhhhhhH.....",
    "...HSSSSSSH.....",
    "...SSDSDSS......",
    "....SSSSSS......",
    "...GBBBBBBG.....",
    "..GGBBBBBBGW....",
    "..SSBBBBBBSS....",
    "...BBBBBBBB.....",
    "...BBGGGGGB.....",
    "...BBBBBBBB.....",
    "...DD....DD.....",
    "...DD....DD.....",
    "...DD....DD.....",
    "................",
    "................",
  ];

  Object.keys(heroPalettes).forEach((key) => {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext("2d");
    drawPixels(ctx, heroGrid, heroPalettes[key], 2);
    sprites[key] = c;
  });

  // Chest closed & open
  sprites.chestClosed = (() => {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#5c3416";
    ctx.fillRect(4, 10, 24, 16);
    ctx.fillStyle = "#b07232";
    ctx.fillRect(6, 12, 20, 12);
    ctx.fillStyle = "#ffd86b";
    ctx.fillRect(4, 16, 24, 2);
    ctx.fillRect(14, 15, 4, 5);
    return c;
  })();

  sprites.chestOpen = (() => {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#3a1f0c";
    ctx.fillRect(4, 14, 24, 12);
    ctx.fillStyle = "#8a5624";
    ctx.fillRect(4, 6, 24, 8);
    ctx.fillStyle = "#241206";
    ctx.fillRect(6, 14, 20, 6);
    ctx.fillStyle = "#ffd86b";
    ctx.fillRect(4, 12, 24, 2);
    return c;
  })();

  // Wind Crystal Shrine
  sprites.crystal = (() => {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(120, 235, 255, 0.35)";
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#37b8ff";
    ctx.beginPath();
    ctx.moveTo(16, 2);
    ctx.lineTo(26, 16);
    ctx.lineTo(16, 30);
    ctx.lineTo(6, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c9fbff";
    ctx.beginPath();
    ctx.moveTo(16, 5);
    ctx.lineTo(20, 16);
    ctx.lineTo(16, 24);
    ctx.lineTo(11, 16);
    ctx.closePath();
    ctx.fill();
    return c;
  })();

  // --- MONSTER BATTLE SPRITES ---
  sprites.slime = (() => {
    const c = makeCanvas(48, 48);
    const ctx = c.getContext("2d");
    const grid = [
      "......BBBB......",
      "....BBCCCCBB....",
      "...BCCCCCCCCB...",
      "..BCCCWCCCCCB...",
      "..BCCCCCCCCCCB..",
      ".BCCCDECCDECCCB.",
      ".BCCCCCCCCCCCCB.",
      ".BCCCCCCCCCCCCB.",
      ".BBCCCCCCCCCCBB.",
      "..BBBBBBBBBBBB..",
    ];
    drawPixels(ctx, grid, { B: "#144b7a", C: "#43b0f1", W: "#bfeaff", D: "#0b192c", E: "#ffffff" }, 3, 0, 12);
    return c;
  })();

  sprites.goblin = (() => {
    const c = makeCanvas(48, 48);
    const ctx = c.getContext("2d");
    const grid = [
      "..GG..GGGG..GG..",
      "...GGGGGGGGGG...",
      "...GGRGGGGGRG...",
      "...GGGGGGGGGG...",
      "....GGDDDDGG..W.",
      "...BBBBBBBBBB.W.",
      "..GBBBBBBBBBBGW.",
      "..G.BBBBBBBB.W..",
      "....BB....BB....",
      "...DDD....DDD...",
    ];
    drawPixels(ctx, grid, { G: "#5da642", R: "#ff4f4f", D: "#3b2316", B: "#855228", W: "#cfd9e6" }, 3, 0, 10);
    return c;
  })();

  sprites.bat = (() => {
    const c = makeCanvas(48, 48);
    const ctx = c.getContext("2d");
    const grid = [
      "P..............P",
      "PP...PPPPPP...PP",
      "PPP.PPpPPpPP.PPP",
      "PPPPPPPRRPPPPPPP",
      ".PPPPPPPPPPPPPP.",
      "..PPP.PPPP.PPP..",
      "......P..P......",
    ];
    drawPixels(ctx, grid, { P: "#533575", p: "#8b5fbf", R: "#ff5c77" }, 3, 0, 12);
    return c;
  })();

  sprites.skeleton = (() => {
    const c = makeCanvas(48, 48);
    const ctx = c.getContext("2d");
    const grid = [
      "....WWWWWWWW....",
      "...WWDDWWDDWW...",
      "...WWWWWWWWWW...",
      "....WWDDDDWW...S",
      "...WWWWWWWWWW..S",
      "..W..WW..WW..W.S",
      "..W.WWWWWWWW..G.",
      "....W..WW..W....",
      "....W..WW..W....",
      "...WW..WW..WW...",
    ];
    drawPixels(ctx, grid, { W: "#e8e6dc", D: "#201e2b", S: "#a4b8d1", G: "#ffd86b" }, 3, 0, 10);
    return c;
  })();

  sprites.bossOgre = (() => {
    const c = makeCanvas(76, 76);
    const ctx = c.getContext("2d");
    const grid = [
      "....WW..HHHH..WW....",
      "...WHHHHHHHHHHHHW...",
      "...HHHRRHKKHRRHHH...",
      "...HHHHHHHHHHHHHH...",
      "..HHHHDDDDDDDDHHHH..",
      ".HHHHHHHHHHHHHHHHHH.",
      "HH..HBBBBBBBBBBH..HH",
      "HH..HBBBBBBBBBBH..HH",
      "....HBBBBBBBBBBH..S.",
      "....HBBGGGGGGGBH..S.",
      "....HHH......HHH..S.",
      "...HHHH......HHHH.S.",
      "...DDDD......DDDD...",
    ];
    drawPixels(ctx, grid, { H: "#5c2a6b", K: "#9242ab", R: "#ff425e", W: "#f2e8d5", D: "#221029", B: "#3c294a", G: "#ffd86b", S: "#b8c9e0" }, 3.8, 0, 10);
    return c;
  })();

  return { tiles, sprites, TILE_SIZE };
}
