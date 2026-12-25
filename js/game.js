import { audio } from "./audio.js";
import { createSpriteSheet } from "./sprites.js";
import {
  SKILLS,
  ITEMS,
  INITIAL_PARTY,
  ENEMIES,
  ENCOUNTER_TABLES,
  SHOP_STOCK,
  getHeroStats,
} from "./data.js";
import { MAPS, WALKABLE, ENCOUNTER_TILES } from "./maps.js";

const SAVE_KEY = "star_crystal_chronicles_save_v1";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const { tiles, sprites, TILE_SIZE } = createSpriteSheet();

// DOM references
const el = {
  topBar: document.getElementById("top-bar"),
  locationLabel: document.getElementById("location-label"),
  btnSound: document.getElementById("btn-sound"),
  btnMenu: document.getElementById("btn-menu"),
  titleScreen: document.getElementById("title-screen"),
  btnContinue: document.getElementById("btn-continue"),
  fade: document.getElementById("fade-overlay"),
  dialogueBox: document.getElementById("dialogue-box"),
  dialogueSpeaker: document.getElementById("dialogue-speaker"),
  dialogueText: document.getElementById("dialogue-text"),
  choiceBox: document.getElementById("choice-box"),
  battleUI: document.getElementById("battle-ui"),
  battleTurnOrder: document.getElementById("battle-turn-order"),
  battleMessage: document.getElementById("battle-message"),
  battleParty: document.getElementById("battle-party"),
  battleCommand: document.getElementById("battle-command"),
  battleSubmenu: document.getElementById("battle-submenu"),
  campMenu: document.getElementById("camp-menu"),
  campNav: document.getElementById("camp-nav"),
  campContent: document.getElementById("camp-content"),
  campInfo: document.getElementById("camp-info"),
  shopUI: document.getElementById("shop-ui"),
  shopTitle: document.getElementById("shop-title"),
  shopGold: document.getElementById("shop-gold"),
  shopList: document.getElementById("shop-list"),
  shopDetail: document.getElementById("shop-detail"),
  shopBuyTab: document.getElementById("shop-buy-tab"),
  shopSellTab: document.getElementById("shop-sell-tab"),
  shopClose: document.getElementById("shop-close"),
  toast: document.getElementById("toast"),
  endScreen: document.getElementById("end-screen"),
  endTitle: document.getElementById("end-title"),
  endDesc: document.getElementById("end-desc"),
  btnEndRestart: document.getElementById("btn-end-restart"),
  btnEndContinue: document.getElementById("btn-end-continue"),
};

// Game state
let state = {
  mode: "title", // title | explore | dialogue | menu | shop | battle | end
  mapId: "village",
  px: 7,
  py: 4,
  facing: "down",
  party: [],
  gold: 120,
  inventory: { potion: 4, ether: 2, phoenix: 1 },
  openedChests: {},
  flags: {
    elderTalked: false,
    bossDefeated: false,
  },
  steps: 0,
  playTime: 0,
};

// Animation & runtime
let moveCooldown = 0;
let heldDir = null;
let animTime = 0;
let toastTimer = null;
let screenShake = 0;
let currentCampTab = "status";
let shopMode = "buy";
let selectedShopItem = null;

// Dialogue queue
let dialogueQueue = [];
let dialogueOnDone = null;
let choiceCallback = null;

// Battle state
let battle = null;

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function showToast(msg, ms = 1900) {
  el.toast.textContent = msg;
  el.toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.add("hidden"), ms);
}

function fadeTransition(fn) {
  el.fade.classList.add("active");
  setTimeout(() => {
    fn();
    setTimeout(() => el.fade.classList.remove("active"), 80);
  }, 240);
}

function updateSaveButton() {
  const raw = localStorage.getItem(SAVE_KEY);
  el.btnContinue.disabled = !raw;
}

function saveGame() {
  const data = {
    mapId: state.mapId,
    px: state.px,
    py: state.py,
    facing: state.facing,
    party: state.party,
    gold: state.gold,
    inventory: state.inventory,
    openedChests: state.openedChests,
    flags: state.flags,
    steps: state.steps,
    playTime: state.playTime,
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  updateSaveButton();
  audio.confirm();
  showToast("冒险进度已保存！");
}

function loadGame() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return false;
  try {
    const data = JSON.parse(raw);
    Object.assign(state, data);
    state.mode = "explore";
    return true;
  } catch {
    return false;
  }
}

function newGame() {
  state = {
    mode: "explore",
    mapId: "village",
    px: 7,
    py: 4,
    facing: "down",
    party: clone(INITIAL_PARTY),
    gold: 120,
    inventory: { potion: 4, ether: 2, phoenix: 1 },
    openedChests: {},
    flags: { elderTalked: false, bossDefeated: false },
    steps: 0,
    playTime: 0,
  };
  el.titleScreen.classList.add("hidden");
  el.topBar.classList.remove("hidden");
  el.endScreen.classList.add("hidden");
  updateTopBar();
  audio.confirm();
  // Intro dialogue
  startDialogue(
    [
      {
        speaker: "旁白",
        text: "风语村赖以庇护的【风之星晶】被魔物夺走了……",
      },
      {
        speaker: "亚历克斯",
        text: "我们先去北边大厅找村长问问情况，再去村里的道具屋补给一下吧！",
      },
    ],
    () => {}
  );
}

function updateTopBar() {
  const map = MAPS[state.mapId];
  el.locationLabel.textContent = map ? map.name : "";
}

function addItem(itemId, qty = 1) {
  state.inventory[itemId] = (state.inventory[itemId] || 0) + qty;
}

function removeItem(itemId, qty = 1) {
  if (!state.inventory[itemId]) return false;
  state.inventory[itemId] -= qty;
  if (state.inventory[itemId] <= 0) delete state.inventory[itemId];
  return true;
}

// --- DIALOGUE & CHOICE ---
function startDialogue(lines, onDone = null) {
  state.mode = "dialogue";
  dialogueQueue = lines.map((l) => (typeof l === "string" ? { speaker: "", text: l } : l));
  dialogueOnDone = onDone;
  el.dialogueBox.classList.remove("hidden");
  el.choiceBox.classList.add("hidden");
  showNextDialogue();
}

function showNextDialogue() {
  if (dialogueQueue.length === 0) {
    el.dialogueBox.classList.add("hidden");
    state.mode = "explore";
    const cb = dialogueOnDone;
    dialogueOnDone = null;
    if (cb) cb();
    return;
  }
  const line = dialogueQueue.shift();
  if (line.speaker) {
    el.dialogueSpeaker.textContent = line.speaker;
    el.dialogueSpeaker.classList.remove("hidden");
  } else {
    el.dialogueSpeaker.classList.add("hidden");
  }
  el.dialogueText.textContent = line.text;
}

function showChoices(options, onSelect) {
  choiceCallback = onSelect;
  el.choiceBox.innerHTML = "";
  options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.className = "menu-item" + (idx === 0 ? " active" : "");
    btn.textContent = opt.label;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      audio.confirm();
      el.choiceBox.classList.add("hidden");
      el.dialogueBox.classList.add("hidden");
      state.mode = "explore";
      const cb = choiceCallback;
      choiceCallback = null;
      if (cb) cb(opt.value);
    });
    el.choiceBox.appendChild(btn);
  });
  el.choiceBox.classList.remove("hidden");
}

el.dialogueBox.addEventListener("click", () => {
  if (state.mode !== "dialogue") return;
  if (!el.choiceBox.classList.contains("hidden")) return;
  audio.cursor();
  showNextDialogue();
});

// --- EXPLORATION ---
function getTileAt(map, x, y) {
  if (y < 0 || y >= map.grid.length) return "M";
  if (x < 0 || x >= map.grid[0].length) return "M";
  return map.grid[y][x];
}

function getBlockingEntity(map, x, y) {
  const npc = map.npcs.find((n) => n.x === x && n.y === y);
  if (npc) {
    if (npc.type === "crystalBoss" && state.flags.bossDefeated) {
      return npc; // crystal stays visible
    }
    return npc;
  }
  const chest = map.chests.find((c) => c.x === x && c.y === y);
  if (chest) return chest;
  return null;
}

function tryMove(dir) {
  if (state.mode !== "explore" || moveCooldown > 0) return;
  state.facing = dir;
  let nx = state.px;
  let ny = state.py;
  if (dir === "up") ny -= 1;
  if (dir === "down") ny += 1;
  if (dir === "left") nx -= 1;
  if (dir === "right") nx += 1;

  const map = MAPS[state.mapId];
  const tile = getTileAt(map, nx, ny);
  if (!WALKABLE.has(tile) || getBlockingEntity(map, nx, ny)) {
    return;
  }

  state.px = nx;
  state.py = ny;
  state.steps += 1;
  moveCooldown = 0.14;
  audio.step();

  // Check warp
  const warp = map.warps.find((w) => w.x === nx && w.y === ny);
  if (warp) {
    audio.door();
    fadeTransition(() => {
      state.mapId = warp.targetMap;
      state.px = warp.targetX;
      state.py = warp.targetY;
      updateTopBar();
    });
    return;
  }

  // Random encounter
  if (map.encounterTable && ENCOUNTER_TILES.has(tile)) {
    const rate = tile === "F" ? map.encounterRate * 1.45 : map.encounterRate;
    if (Math.random() < rate) {
      const table = ENCOUNTER_TABLES[map.encounterTable];
      const group = table[Math.floor(Math.random() * table.length)];
      startBattle(group, map.bgType, false);
    }
  }
}

function interact() {
  if (state.mode === "dialogue") {
    if (el.choiceBox.classList.contains("hidden")) {
      audio.cursor();
      showNextDialogue();
    }
    return;
  }
  if (state.mode !== "explore") return;

  let tx = state.px;
  let ty = state.py;
  if (state.facing === "up") ty -= 1;
  if (state.facing === "down") ty += 1;
  if (state.facing === "left") tx -= 1;
  if (state.facing === "right") tx += 1;

  const map = MAPS[state.mapId];

  // Check chest
  const chest = map.chests.find((c) => c.x === tx && c.y === ty);
  if (chest) {
    if (state.openedChests[chest.id]) {
      audio.cursor();
      startDialogue(["宝箱是空的。"]);
    } else {
      state.openedChests[chest.id] = true;
      addItem(chest.item, chest.qty);
      audio.chest();
      startDialogue([`打开了宝箱！获得了 【${chest.label}】！`]);
    }
    return;
  }

  // Check sign
  const sign = map.signs.find((s) => s.x === tx && s.y === ty);
  if (sign) {
    audio.confirm();
    startDialogue([sign.text]);
    return;
  }

  // Check NPC
  const npc = map.npcs.find((n) => n.x === tx && n.y === ty);
  if (npc) {
    audio.confirm();
    if (npc.type === "elder") {
      if (state.flags.bossDefeated) {
        startDialogue([
          { speaker: npc.name, text: "光之战士啊！风之星晶的光辉重新照耀了风语村！" },
          { speaker: npc.name, text: "不过大陆的另外三颗星晶仍在沉睡，你们的传奇才刚刚开始……" },
        ]);
      } else {
        state.flags.elderTalked = true;
        startDialogue([
          { speaker: npc.name, text: "亚历克斯，莉娜，雷恩！感谢你们赶回来。" },
          { speaker: npc.name, text: "昨夜魔物突袭，将【风之星晶】掠往东北方的【幽暗洞窟】深处。" },
          { speaker: npc.name, text: "请务必夺回星晶！记得在左边的商店买些补给品和装备。" },
        ]);
      }
    } else if (npc.type === "shop") {
      openShop();
    } else if (npc.type === "inn") {
      startDialogue(
        [{ speaker: npc.name, text: "欢迎来到风语旅店！住一晚恢复全员 HP/MP 只需 20 金币，要休息吗？" }],
        () => {}
      );
      showChoices(
        [
          { label: "休息 (20G)", value: "yes" },
          { label: "不用了", value: "no" },
        ],
        (val) => {
          if (val === "yes") {
            if (state.gold < 20) {
              audio.error();
              startDialogue([{ speaker: npc.name, text: "哎呀，金币不够呢。" }]);
            } else {
              state.gold -= 20;
              audio.heal();
              fadeTransition(() => {
                state.party.forEach((h) => {
                  h.hp = h.maxHp;
                  h.mp = h.maxMp;
                });
                startDialogue([{ speaker: npc.name, text: "祝你们旅途平安！（全员 HP/MP 已完全恢复）" }]);
              });
            }
          }
        }
      );
    } else if (npc.type === "crystalBoss") {
      if (state.flags.bossDefeated) {
        startDialogue(["风之星晶正散发着温暖而纯净的光芒。"]);
      } else {
        startDialogue(
          [
            { speaker: "暗影巨魔", text: "吼哈哈！想拿回风之星晶？先过我这一关吧！" },
            { speaker: "莉娜", text: "小心，它擅长群体暗影震击！注意保持全员血量！" },
          ],
          () => {
            startBattle(["bossOgre"], "boss", true);
          }
        );
      }
    } else if (npc.lines) {
      startDialogue(npc.lines.map((t) => ({ speaker: npc.name, text: t })));
    }
  }
}

// --- CAMP MENU ---
function openCampMenu() {
  if (state.mode !== "explore") return;
  audio.confirm();
  state.mode = "menu";
  el.campMenu.classList.remove("hidden");
  renderCampTab("status");
}

function closeCampMenu() {
  audio.cancel();
  el.campMenu.classList.add("hidden");
  state.mode = "explore";
}

function renderCampTab(tab) {
  currentCampTab = tab;
  el.campNav.querySelectorAll(".menu-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
  });

  const mins = Math.floor(state.playTime / 60);
  const secs = Math.floor(state.playTime % 60);
  el.campInfo.innerHTML = `<span>金币: <strong style="color:var(--ff-gold)">${state.gold} G</strong></span><span>步数: ${state.steps}</span><span>时长: ${mins}:${String(secs).padStart(2, "0")}</span>`;

  if (tab === "close") {
    closeCampMenu();
    return;
  }

  if (tab === "save") {
    saveGame();
    el.campContent.innerHTML = `<div style="padding:14px;text-align:center;">
      <p style="color:var(--ff-gold);font-size:15px;margin-bottom:8px;">✓ 存档成功！</p>
      <p style="color:var(--ff-muted)">当前位置：${MAPS[state.mapId].name}</p>
      <p style="color:var(--ff-muted);margin-top:6px;">下次打开游戏点击「继续冒险」即可读档。</p>
    </div>`;
    return;
  }

  if (tab === "status") {
    el.campContent.innerHTML = state.party
      .map((h) => {
        const s = getHeroStats(h);
        const w = h.weapon ? ITEMS[h.weapon].name : "无";
        const a = h.armor ? ITEMS[h.armor].name : "无";
        return `<div class="stat-card">
          <div class="stat-card-head"><span>${h.name} · ${h.jobName}</span><span>Lv.${h.level}</span></div>
          <div>HP: <span style="color:var(--ff-hp)">${h.hp}/${h.maxHp}</span></div>
          <div>MP: <span style="color:var(--ff-mp)">${h.mp}/${h.maxMp}</span></div>
          <div>攻击: ${s.atk}</div>
          <div>防御: ${s.def}</div>
          <div>魔力: ${s.mag}</div>
          <div>速度: ${s.spd}</div>
          <div>武器: ${w}</div>
          <div>防具: ${a}</div>
          <div style="grid-column:1/-1;color:var(--ff-muted)">经验: ${h.exp} / ${h.nextExp}</div>
        </div>`;
      })
      .join("");
    return;
  }

  if (tab === "items") {
    const entries = Object.entries(state.inventory);
    if (entries.length === 0) {
      el.campContent.innerHTML = `<p style="padding:10px;color:var(--ff-muted)">背包空空如也。</p>`;
      return;
    }
    el.campContent.innerHTML = "";
    entries.forEach(([id, qty]) => {
      const it = ITEMS[id];
      const row = document.createElement("div");
      row.className = "list-row";
      row.innerHTML = `<div><strong>${it.name}</strong> ×${qty}<div style="font-size:10px;color:var(--ff-muted)">${it.desc}</div></div>`;
      if (it.type === "consumable") {
        const btn = document.createElement("button");
        btn.className = "mini-btn";
        btn.textContent = "使用";
        btn.onclick = () => {
          // use on most needy hero
          const target =
            it.effect === "revive"
              ? state.party.find((h) => h.hp <= 0)
              : it.effect === "healMp"
              ? [...state.party].sort((a, b) => a.mp / a.maxMp - b.mp / b.maxMp)[0]
              : [...state.party].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
          if (!target) {
            audio.error();
            showToast("没有需要复苏的队友");
            return;
          }
          if (it.effect === "healHp") {
            if (target.hp <= 0 || target.hp >= target.maxHp) {
              audio.error();
              showToast("HP 已满或需要复苏羽");
              return;
            }
            target.hp = Math.min(target.maxHp, target.hp + it.value);
            audio.heal();
            showToast(`${target.name} 恢复了 HP`);
          } else if (it.effect === "healMp") {
            if (target.mp >= target.maxMp) {
              audio.error();
              showToast("MP 已满");
              return;
            }
            target.mp = Math.min(target.maxMp, target.mp + it.value);
            audio.heal();
            showToast(`${target.name} 恢复了 MP`);
          } else if (it.effect === "revive") {
            target.hp = Math.floor(target.maxHp * it.value);
            audio.heal();
            showToast(`${target.name} 已复苏！`);
          }
          removeItem(id, 1);
          renderCampTab("items");
        };
        row.appendChild(btn);
      }
      el.campContent.appendChild(row);
    });
    return;
  }

  if (tab === "equip") {
    const equipEntries = Object.entries(state.inventory).filter(
      ([id]) => ITEMS[id].type === "weapon" || ITEMS[id].type === "armor"
    );
    el.campContent.innerHTML = `<div style="margin-bottom:6px;color:var(--ff-gold)">点击装备可直接给适配职业换装：</div>`;
    if (equipEntries.length === 0) {
      el.campContent.innerHTML += `<p style="color:var(--ff-muted)">背包中没有闲置装备。</p>`;
      return;
    }
    equipEntries.forEach(([id, qty]) => {
      const it = ITEMS[id];
      const row = document.createElement("div");
      row.className = "list-row";
      row.innerHTML = `<div><strong>${it.name}</strong> ×${qty}<div style="font-size:10px;color:var(--ff-muted)">${it.desc}</div></div>`;
      const btn = document.createElement("button");
      btn.className = "mini-btn";
      btn.textContent = "装备";
      btn.onclick = () => {
        const hero = state.party.find((h) => it.jobs.includes(h.job));
        if (!hero) {
          audio.error();
          showToast("没有可装备的职业");
          return;
        }
        const slot = it.type === "weapon" ? "weapon" : "armor";
        const old = hero[slot];
        if (old) addItem(old, 1);
        hero[slot] = id;
        removeItem(id, 1);
        audio.confirm();
        showToast(`${hero.name} 装备了 ${it.name}！`);
        renderCampTab("equip");
      };
      row.appendChild(btn);
      el.campContent.appendChild(row);
    });
    return;
  }

  if (tab === "magic") {
    el.campContent.innerHTML = "";
    state.party.forEach((h) => {
      const box = document.createElement("div");
      box.className = "stat-card";
      box.innerHTML = `<div class="stat-card-head"><span>${h.name}</span><span style="color:var(--ff-mp)">MP ${h.mp}/${h.maxMp}</span></div>`;
      h.skills.forEach((sid) => {
        const sk = SKILLS[sid];
        const row = document.createElement("div");
        row.style.gridColumn = "1 / -1";
        row.className = "list-row";
        row.innerHTML = `<div><strong>${sk.name}</strong> <span style="color:var(--ff-mp)">${sk.mp}MP</span><div style="font-size:10px;color:var(--ff-muted)">${sk.desc}</div></div>`;
        if (sk.usableOutOfBattle) {
          const btn = document.createElement("button");
          btn.className = "mini-btn";
          btn.textContent = "施放";
          btn.onclick = () => {
            if (h.hp <= 0 || h.mp < sk.mp) {
              audio.error();
              showToast("MP 不足或已倒下");
              return;
            }
            if (sk.type === "heal") {
              const target = [...state.party]
                .filter((p) => p.hp > 0)
                .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
              if (!target || target.hp >= target.maxHp) {
                audio.error();
                showToast("全员 HP 已满");
                return;
              }
              h.mp -= sk.mp;
              const amt = sk.power + getHeroStats(h).mag;
              target.hp = Math.min(target.maxHp, target.hp + amt);
              audio.heal();
              showToast(`${target.name} 恢复了 ${amt} HP`);
            } else if (sk.type === "healAll") {
              h.mp -= sk.mp;
              const amt = sk.power + Math.floor(getHeroStats(h).mag * 0.8);
              state.party.forEach((p) => {
                if (p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + amt);
              });
              audio.heal();
              showToast(`全员恢复了约 ${amt} HP`);
            }
            renderCampTab("magic");
          };
          row.appendChild(btn);
        }
        box.appendChild(row);
      });
      el.campContent.appendChild(box);
    });
  }
}

el.campNav.querySelectorAll(".menu-item").forEach((btn) => {
  btn.addEventListener("click", () => renderCampTab(btn.dataset.tab));
});

// --- SHOP ---
function openShop() {
  state.mode = "shop";
  shopMode = "buy";
  selectedShopItem = SHOP_STOCK[0];
  el.shopUI.classList.remove("hidden");
  renderShop();
}

function closeShop() {
  audio.cancel();
  el.shopUI.classList.add("hidden");
  state.mode = "explore";
}

function renderShop() {
  el.shopGold.textContent = `金币: ${state.gold} G`;
  el.shopList.innerHTML = "";
  const list =
    shopMode === "buy"
      ? SHOP_STOCK.map((id) => ({ id, qty: null }))
      : Object.entries(state.inventory).map(([id, qty]) => ({ id, qty }));

  if (list.length === 0) {
    el.shopList.innerHTML = `<div style="padding:8px;color:var(--ff-muted)">没有可出售的物品。</div>`;
    el.shopDetail.innerHTML = "";
    return;
  }

  if (!list.find((e) => e.id === selectedShopItem)) {
    selectedShopItem = list[0].id;
  }

  list.forEach(({ id, qty }) => {
    const it = ITEMS[id];
    const price = shopMode === "buy" ? it.price : Math.floor(it.price * 0.5);
    const btn = document.createElement("button");
    btn.className = "menu-item" + (id === selectedShopItem ? " active" : "");
    btn.style.display = "flex";
    btn.style.justifyContent = "space-between";
    btn.innerHTML = `<span>${it.name}${qty !== null ? ` ×${qty}` : ""}</span><span style="color:var(--ff-gold)">${price}G</span>`;
    btn.onclick = () => {
      audio.cursor();
      selectedShopItem = id;
      renderShop();
    };
    el.shopList.appendChild(btn);
  });

  const cur = ITEMS[selectedShopItem];
  const price = shopMode === "buy" ? cur.price : Math.floor(cur.price * 0.5);
  const owned = state.inventory[selectedShopItem] || 0;
  el.shopDetail.innerHTML = `
    <div style="color:var(--ff-gold);font-size:14px;font-weight:700;margin-bottom:4px;">${cur.name}</div>
    <div style="margin-bottom:6px;">${cur.desc}</div>
    <div style="color:var(--ff-muted);margin-bottom:10px;">持有数量：${owned}</div>
    <button class="mini-btn" id="shop-confirm-btn" style="padding:6px 14px;">${shopMode === "buy" ? `购买 (${price}G)` : `出售 (+${price}G)`}</button>
  `;
  document.getElementById("shop-confirm-btn").onclick = () => {
    if (shopMode === "buy") {
      if (state.gold < price) {
        audio.error();
        showToast("金币不足！");
        return;
      }
      state.gold -= price;
      addItem(selectedShopItem, 1);
      audio.confirm();
      showToast(`购买了 ${cur.name}！`);
    } else {
      removeItem(selectedShopItem, 1);
      state.gold += price;
      audio.confirm();
      showToast(`出售了 ${cur.name} (+${price}G)`);
    }
    renderShop();
  };
}

el.shopBuyTab.onclick = () => {
  shopMode = "buy";
  audio.cursor();
  renderShop();
};
el.shopSellTab.onclick = () => {
  shopMode = "sell";
  audio.cursor();
  renderShop();
};
el.shopClose.onclick = closeShop;

// --- BATTLE SYSTEM (Side-View FF Style) ---
function startBattle(enemyIds, bgType, isBoss) {
  state.mode = "battle";
  audio.encounter();

  const enemies = enemyIds.map((id, i) => {
    const def = ENEMIES[id];
    const count = enemyIds.length;
    const xBase = isBoss ? 120 : 88 + (i % 2) * 58;
    const yBase = isBoss ? 116 : 92 + (i - (count - 1) / 2) * 44;
    return {
      uid: `e_${i}`,
      isEnemy: true,
      ...clone(def),
      maxHp: def.hp,
      hp: def.hp,
      x: xBase,
      y: Math.max(76, Math.min(182, yBase)),
      flash: 0,
      lunge: 0,
      alpha: 1,
      dead: false,
    };
  });

  const allies = state.party.map((h, i) => ({
    uid: h.id,
    isEnemy: false,
    ref: h,
    x: 342 + i * 24,
    y: 96 + i * 44,
    flash: 0,
    lunge: 0,
    defending: false,
    ironWall: 0,
  }));

  battle = {
    bgType,
    isBoss,
    enemies,
    allies,
    queue: [],
    current: null,
    waitingInput: false,
    floats: [],
    vfx: [],
    msgTimer: null,
    ended: false,
  };

  el.battleUI.classList.remove("hidden");
  el.battleCommand.classList.add("hidden");
  el.battleSubmenu.classList.add("hidden");
  setBattleMessage(isBoss ? "强敌【暗影巨魔】出现了！" : "遭遇魔物！");
  renderBattleParty();
  buildTurnQueue();
  setTimeout(nextTurn, 750);
}

function setBattleMessage(msg) {
  el.battleMessage.textContent = msg;
  el.battleMessage.classList.remove("hidden");
  clearTimeout(battle?.msgTimer);
  if (battle) {
    battle.msgTimer = setTimeout(() => {
      el.battleMessage.classList.add("hidden");
    }, 1500);
  }
}

function buildTurnQueue() {
  const units = [
    ...battle.allies.filter((a) => a.ref.hp > 0).map((a) => ({ unit: a, spd: getHeroStats(a.ref).spd + Math.random() * 4 })),
    ...battle.enemies.filter((e) => !e.dead).map((e) => ({ unit: e, spd: e.spd + Math.random() * 4 })),
  ];
  units.sort((a, b) => b.spd - a.spd);
  battle.queue = units.map((u) => u.unit);
  renderTurnOrder();
}

function renderTurnOrder() {
  if (!battle) return;
  const list = battle.current ? [battle.current, ...battle.queue] : battle.queue;
  el.battleTurnOrder.innerHTML =
    `<span style="color:var(--ff-gold);margin-right:2px;">顺序:</span>` +
    list
      .slice(0, 6)
      .map((u, i) => {
        const name = u.isEnemy ? u.name : u.ref.name;
        const cls = `turn-chip ${u.isEnemy ? "enemy" : "ally"}${i === 0 ? " current" : ""}`;
        return `<span class="${cls}">${name}</span>`;
      })
      .join("");
}

function renderBattleParty() {
  if (!battle) return;
  el.battleParty.innerHTML = battle.allies
    .map((a) => {
      const h = a.ref;
      const hpPct = Math.max(0, Math.round((h.hp / h.maxHp) * 100));
      const mpPct = Math.max(0, Math.round((h.mp / h.maxMp) * 100));
      const isActive = battle.current === a && battle.waitingInput;
      return `<div class="party-row${isActive ? " active-turn" : ""}${h.hp <= 0 ? " dead" : ""}">
        <div class="p-name">${h.name}</div>
        <div class="bar-wrap">
          <div class="bar-label"><span>HP</span><span>${h.hp}</span></div>
          <div class="bar-track"><div class="bar-fill hp${hpPct < 30 ? " danger" : ""}" style="width:${hpPct}%"></div></div>
        </div>
        <div class="bar-wrap">
          <div class="bar-label"><span>MP</span><span>${h.mp}</span></div>
          <div class="bar-track"><div class="bar-fill mp" style="width:${mpPct}%"></div></div>
        </div>
      </div>`;
    })
    .join("");
}

function spawnFloat(x, y, text, color = "#fff") {
  battle.floats.push({ x, y, text, color, life: 0.95, vy: -28 });
}

function spawnVfx(type, x, y) {
  battle.vfx.push({ type, x, y, life: 0.42, maxLife: 0.42 });
}

function checkBattleEnd() {
  const allEnemiesDead = battle.enemies.every((e) => e.dead);
  const allAlliesDead = battle.allies.every((a) => a.ref.hp <= 0);

  if (allEnemiesDead) {
    battle.ended = true;
    el.battleCommand.classList.add("hidden");
    el.battleSubmenu.classList.add("hidden");
    audio.victory();

    let totalExp = 0;
    let totalGold = 0;
    battle.enemies.forEach((e) => {
      totalExp += e.exp;
      totalGold += e.gold;
    });
    state.gold += totalGold;

    let levelMessages = [];
    battle.allies.forEach((a) => {
      const h = a.ref;
      if (h.hp <= 0) return;
      h.exp += totalExp;
      while (h.exp >= h.nextExp) {
        h.exp -= h.nextExp;
        h.level += 1;
        h.nextExp = Math.round(h.nextExp * 1.45);
        h.maxHp += h.growth.hp;
        h.maxMp += h.growth.mp;
        h.atk += h.growth.atk;
        h.def += h.growth.def;
        h.mag += h.growth.mag;
        h.spd += h.growth.spd;
        h.hp = h.maxHp;
        h.mp = h.maxMp;
        levelMessages.push(`${h.name} 升到了 Lv.${h.level}！`);
      }
    });

    if (levelMessages.length > 0) {
      setTimeout(() => audio.levelUp(), 450);
    }

    setBattleMessage(`战斗胜利！获得 ${totalExp} 经验，${totalGold} 金币`);
    const wasBoss = battle.isBoss;
    setTimeout(() => {
      el.battleUI.classList.add("hidden");
      battle = null;
      if (wasBoss) {
        state.flags.bossDefeated = true;
        saveGame();
        state.mode = "end";
        el.endTitle.textContent = "序章完成：风之星晶归位！";
        el.endDesc.textContent =
          "你击败了暗影巨魔，夺回了风之星晶！\n" +
          (levelMessages.length ? levelMessages.join(" ") + "\n" : "") +
          "（本原型展示了核心循环：探索、对话、商店、旅店、迷宫、回合制战斗、升级与存档。下一步即可扩展火/水/土三大章节至 5 小时完整流程！）";
        el.btnEndContinue.classList.remove("hidden");
        el.endScreen.classList.remove("hidden");
      } else {
        state.mode = "explore";
        if (levelMessages.length > 0) {
          showToast(levelMessages.join(" "), 2600);
        }
      }
    }, 1500);
    return true;
  }

  if (allAlliesDead) {
    battle.ended = true;
    el.battleCommand.classList.add("hidden");
    el.battleSubmenu.classList.add("hidden");
    setBattleMessage("全员力竭倒下了……");
    setTimeout(() => {
      el.battleUI.classList.add("hidden");
      battle = null;
      state.mode = "end";
      el.endTitle.textContent = "冒险中断";
      el.endDesc.textContent = "全军覆没……你可以返回标题读取存档，或在风语村旅店恢复后再挑战。";
      el.btnEndContinue.classList.add("hidden");
      el.endScreen.classList.remove("hidden");
    }, 1300);
    return true;
  }
  return false;
}

function nextTurn() {
  if (!battle || battle.ended) return;
  if (checkBattleEnd()) return;

  // pull next living unit
  while (battle.queue.length > 0) {
    const u = battle.queue.shift();
    if (u.isEnemy && !u.dead) {
      battle.current = u;
      break;
    }
    if (!u.isEnemy && u.ref.hp > 0) {
      battle.current = u;
      break;
    }
  }

  if (!battle.current) {
    buildTurnQueue();
    nextTurn();
    return;
  }

  renderTurnOrder();
  renderBattleParty();

  if (battle.current.isEnemy) {
    battle.waitingInput = false;
    el.battleCommand.classList.add("hidden");
    el.battleSubmenu.classList.add("hidden");
    setTimeout(enemyAct, 480);
  } else {
    battle.current.defending = false;
    if (battle.current.ironWall > 0) battle.current.ironWall -= 1;
    battle.waitingInput = true;
    openBattleCommands();
  }
}

function openBattleCommands() {
  el.battleSubmenu.classList.add("hidden");
  el.battleCommand.innerHTML = "";
  const cmds = [
    { label: "攻击", action: () => chooseEnemyTarget((t) => heroAttack(battle.current, t)) },
    { label: "魔法/技", action: () => openSkillSubmenu() },
    { label: "道具", action: () => openItemSubmenu() },
    { label: "防御", action: () => heroDefend(battle.current) },
    { label: "逃跑", action: () => tryEscape() },
  ];
  cmds.forEach((c, i) => {
    const btn = document.createElement("button");
    btn.className = "menu-item" + (i === 0 ? " active" : "");
    btn.textContent = c.label;
    btn.onclick = () => {
      audio.confirm();
      c.action();
    };
    el.battleCommand.appendChild(btn);
  });
  el.battleCommand.classList.remove("hidden");
  renderBattleParty();
}

function chooseEnemyTarget(cb) {
  const living = battle.enemies.filter((e) => !e.dead);
  if (living.length === 1) {
    cb(living[0]);
    return;
  }
  el.battleSubmenu.innerHTML = "";
  living.forEach((e, i) => {
    const btn = document.createElement("button");
    btn.className = "menu-item" + (i === 0 ? " active" : "");
    btn.innerHTML = `<span>${e.name}</span><span class="sub-qty">${e.hp}HP</span>`;
    btn.onclick = () => {
      audio.confirm();
      el.battleSubmenu.classList.add("hidden");
      cb(e);
    };
    el.battleSubmenu.appendChild(btn);
  });
  const back = document.createElement("button");
  back.className = "menu-item";
  back.textContent = "返回";
  back.onclick = () => {
    audio.cancel();
    el.battleSubmenu.classList.add("hidden");
  };
  el.battleSubmenu.appendChild(back);
  el.battleSubmenu.classList.remove("hidden");
}

function chooseAllyTarget(includeDead, cb) {
  const candidates = battle.allies.filter((a) => (includeDead ? true : a.ref.hp > 0));
  el.battleSubmenu.innerHTML = "";
  candidates.forEach((a, i) => {
    const btn = document.createElement("button");
    btn.className = "menu-item" + (i === 0 ? " active" : "");
    btn.innerHTML = `<span>${a.ref.name}</span><span class="sub-qty">${a.ref.hp}/${a.ref.maxHp}</span>`;
    btn.onclick = () => {
      audio.confirm();
      el.battleSubmenu.classList.add("hidden");
      cb(a);
    };
    el.battleSubmenu.appendChild(btn);
  });
  el.battleSubmenu.classList.remove("hidden");
}

function openSkillSubmenu() {
  const h = battle.current.ref;
  el.battleSubmenu.innerHTML = "";
  h.skills.forEach((sid, i) => {
    const sk = SKILLS[sid];
    const btn = document.createElement("button");
    btn.className = "menu-item" + (i === 0 ? " active" : "");
    btn.disabled = h.mp < sk.mp;
    btn.innerHTML = `<span>${sk.name}</span><span class="sub-cost">${sk.mp}MP</span>`;
    btn.onclick = () => {
      audio.confirm();
      if (sk.target === "enemy") {
        chooseEnemyTarget((t) => useSkill(battle.current, sk, t));
      } else if (sk.target === "ally") {
        chooseAllyTarget(false, (t) => useSkill(battle.current, sk, t));
      } else {
        useSkill(battle.current, sk, null);
      }
    };
    el.battleSubmenu.appendChild(btn);
  });
  const back = document.createElement("button");
  back.className = "menu-item";
  back.textContent = "返回";
  back.onclick = () => {
    audio.cancel();
    el.battleSubmenu.classList.add("hidden");
  };
  el.battleSubmenu.appendChild(back);
  el.battleSubmenu.classList.remove("hidden");
}

function openItemSubmenu() {
  const consumables = Object.entries(state.inventory).filter(([id]) => ITEMS[id].type === "consumable");
  el.battleSubmenu.innerHTML = "";
  if (consumables.length === 0) {
    el.battleSubmenu.innerHTML = `<div style="padding:6px;font-size:12px;color:var(--ff-muted)">没有可用道具</div>`;
  } else {
    consumables.forEach(([id, qty], i) => {
      const it = ITEMS[id];
      const btn = document.createElement("button");
      btn.className = "menu-item" + (i === 0 ? " active" : "");
      btn.innerHTML = `<span>${it.name}</span><span class="sub-qty">×${qty}</span>`;
      btn.onclick = () => {
        audio.confirm();
        chooseAllyTarget(it.effect === "revive", (ally) => useBattleItem(battle.current, it, ally));
      };
      el.battleSubmenu.appendChild(btn);
    });
  }
  const back = document.createElement("button");
  back.className = "menu-item";
  back.textContent = "返回";
  back.onclick = () => {
    audio.cancel();
    el.battleSubmenu.classList.add("hidden");
  };
  el.battleSubmenu.appendChild(back);
  el.battleSubmenu.classList.remove("hidden");
}

function endHeroAction() {
  battle.waitingInput = false;
  battle.current = null;
  el.battleCommand.classList.add("hidden");
  el.battleSubmenu.classList.add("hidden");
  renderBattleParty();
  setTimeout(nextTurn, 520);
}

function calcDamage(atk, def, mult = 1) {
  const raw = (atk * 1.55 - def * 0.72) * mult;
  const variance = 0.88 + Math.random() * 0.24;
  return Math.max(4, Math.round(raw * variance));
}

function applyEnemyDamage(enemy, dmg, isWeak = false) {
  enemy.hp = Math.max(0, enemy.hp - dmg);
  enemy.flash = 0.22;
  screenShake = isWeak ? 6 : 3;
  spawnFloat(enemy.x, enemy.y - 18, isWeak ? `${dmg}!` : `${dmg}`, isWeak ? "#ffd86b" : "#ffffff");
  if (enemy.hp <= 0) {
    enemy.dead = true;
    setBattleMessage(`${enemy.name} 被击败了！`);
  }
}

function heroAttack(actor, target) {
  const s = getHeroStats(actor.ref);
  actor.lunge = -22;
  const dmg = calcDamage(s.atk, target.def);
  audio.attack();
  spawnVfx("slash", target.x, target.y);
  setBattleMessage(`${actor.ref.name} 攻击了 ${target.name}！`);
  applyEnemyDamage(target, dmg);
  endHeroAction();
}

function heroDefend(actor) {
  actor.defending = true;
  setBattleMessage(`${actor.ref.name} 进入了防御姿态。`);
  spawnFloat(actor.x, actor.y - 16, "防御", "#9fd4ff");
  endHeroAction();
}

function useSkill(actor, sk, target) {
  const h = actor.ref;
  const s = getHeroStats(h);
  h.mp = Math.max(0, h.mp - sk.mp);
  actor.lunge = -14;

  if (sk.type === "physical") {
    const dmg = calcDamage(s.atk, target.def, sk.power);
    audio.attack();
    spawnVfx("slash", target.x, target.y);
    setBattleMessage(`${h.name} 施展了【${sk.name}】！`);
    applyEnemyDamage(target, dmg, true);
  } else if (sk.type === "buff") {
    actor.ironWall = 2;
    audio.heal();
    spawnVfx("heal", actor.x, actor.y);
    setBattleMessage(`${h.name} 展开了铁壁守护！`);
    spawnFloat(actor.x, actor.y - 18, "铁壁", "#ffd86b");
  } else if (sk.type === "heal") {
    const amt = sk.power + s.mag;
    target.ref.hp = Math.min(target.ref.maxHp, target.ref.hp + amt);
    audio.heal();
    spawnVfx("heal", target.x, target.y);
    setBattleMessage(`${h.name} 为 ${target.ref.name} 施放了【${sk.name}】`);
    spawnFloat(target.x, target.y - 18, `+${amt}`, "#6cf08a");
  } else if (sk.type === "healAll") {
    const amt = sk.power + Math.floor(s.mag * 0.8);
    audio.heal();
    setBattleMessage(`${h.name} 施放了【${sk.name}】！`);
    battle.allies.forEach((a) => {
      if (a.ref.hp > 0) {
        a.ref.hp = Math.min(a.ref.maxHp, a.ref.hp + amt);
        spawnVfx("heal", a.x, a.y);
        spawnFloat(a.x, a.y - 18, `+${amt}`, "#6cf08a");
      }
    });
  } else if (sk.type === "magic") {
    const isWeak = target.weakness === sk.element;
    const dmg = Math.round((sk.power + s.mag * 1.4) * (isWeak ? 1.45 : 1) * (0.9 + Math.random() * 0.2));
    audio.magic(sk.element);
    spawnVfx(sk.element, target.x, target.y);
    setBattleMessage(`${h.name} 咏唱了【${sk.name}】${isWeak ? "（弱点！）" : ""}`);
    applyEnemyDamage(target, dmg, isWeak);
  } else if (sk.type === "magicAll") {
    audio.magic(sk.element);
    setBattleMessage(`${h.name} 召唤了【${sk.name}】！`);
    battle.enemies.forEach((e) => {
      if (e.dead) return;
      const isWeak = e.weakness === sk.element;
      const dmg = Math.round((sk.power + s.mag * 1.15) * (isWeak ? 1.4 : 1) * (0.9 + Math.random() * 0.2));
      spawnVfx(sk.element, e.x, e.y);
      applyEnemyDamage(e, dmg, isWeak);
    });
  }
  endHeroAction();
}

function useBattleItem(actor, item, target) {
  removeItem(item.id, 1);
  audio.heal();
  if (item.effect === "healHp") {
    if (target.ref.hp > 0) {
      target.ref.hp = Math.min(target.ref.maxHp, target.ref.hp + item.value);
      spawnFloat(target.x, target.y - 18, `+${item.value}`, "#6cf08a");
      spawnVfx("heal", target.x, target.y);
      setBattleMessage(`${actor.ref.name} 使用了 ${item.name}！`);
    }
  } else if (item.effect === "healMp") {
    target.ref.mp = Math.min(target.ref.maxMp, target.ref.mp + item.value);
    spawnFloat(target.x, target.y - 18, `+${item.value}MP`, "#79c8ff");
    setBattleMessage(`${actor.ref.name} 使用了 ${item.name}！`);
  } else if (item.effect === "revive") {
    const amt = Math.floor(target.ref.maxHp * item.value);
    target.ref.hp = Math.max(1, amt);
    spawnFloat(target.x, target.y - 18, `复苏!`, "#ffd86b");
    spawnVfx("heal", target.x, target.y);
    setBattleMessage(`${target.ref.name} 重新站了起来！`);
  }
  endHeroAction();
}

function tryEscape() {
  if (battle.isBoss) {
    audio.error();
    setBattleMessage("无法从 Boss 战中逃跑！");
    return;
  }
  if (Math.random() < 0.72) {
    audio.door();
    battle.ended = true;
    setBattleMessage("成功逃脱了！");
    el.battleCommand.classList.add("hidden");
    setTimeout(() => {
      el.battleUI.classList.add("hidden");
      battle = null;
      state.mode = "explore";
    }, 600);
  } else {
    audio.error();
    setBattleMessage("逃跑失败！");
    endHeroAction();
  }
}

function enemyAct() {
  if (!battle || battle.ended) return;
  const enemy = battle.current;
  const aliveAllies = battle.allies.filter((a) => a.ref.hp > 0);
  if (aliveAllies.length === 0) {
    checkBattleEnd();
    return;
  }
  enemy.lunge = 22;

  if (enemy.specialSkill && Math.random() < 0.35) {
    audio.magic("thunder");
    setBattleMessage(`${enemy.name} 发动了【${enemy.specialSkill.name}】！`);
    screenShake = 8;
    aliveAllies.forEach((ally) => {
      const s = getHeroStats(ally.ref);
      let dmg = calcDamage(enemy.atk, s.def, enemy.specialSkill.power);
      if (ally.defending || ally.ironWall > 0) dmg = Math.max(2, Math.round(dmg * 0.45));
      ally.ref.hp = Math.max(0, ally.ref.hp - dmg);
      ally.flash = 0.25;
      spawnVfx("dark", ally.x, ally.y);
      spawnFloat(ally.x, ally.y - 18, `-${dmg}`, "#ff7a7a");
    });
  } else {
    const target = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
    const s = getHeroStats(target.ref);
    let dmg = calcDamage(enemy.atk, s.def);
    if (target.defending || target.ironWall > 0) dmg = Math.max(2, Math.round(dmg * 0.42));
    target.ref.hp = Math.max(0, target.ref.hp - dmg);
    target.flash = 0.22;
    screenShake = 4;
    audio.hit();
    spawnVfx("slash", target.x, target.y);
    spawnFloat(target.x, target.y - 18, `-${dmg}`, "#ff9494");
    setBattleMessage(`${enemy.name} 攻击了 ${target.ref.name}！`);
  }

  battle.current = null;
  renderBattleParty();
  setTimeout(nextTurn, 620);
}

// --- RENDERING ---
function renderMap() {
  const map = MAPS[state.mapId];
  const mapW = map.grid[0].length * TILE_SIZE;
  const mapH = map.grid.length * TILE_SIZE;

  let camX = state.px * TILE_SIZE + TILE_SIZE / 2 - canvas.width / 2;
  let camY = state.py * TILE_SIZE + TILE_SIZE / 2 - canvas.height / 2;
  camX = Math.max(0, Math.min(Math.max(0, mapW - canvas.width), camX));
  camY = Math.max(0, Math.min(Math.max(0, mapH - canvas.height), camY));

  const offX = mapW < canvas.width ? Math.floor((canvas.width - mapW) / 2) : -Math.floor(camX);
  const offY = mapH < canvas.height ? Math.floor((canvas.height - mapH) / 2) : -Math.floor(camY);

  ctx.fillStyle = map.bgType === "cave" ? "#16111e" : "#153d22";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const tileMap = {
    ".": tiles.grass,
    ",": tiles.flower,
    F: tiles.forest,
    "~": tiles.water,
    M: tiles.mountain,
    B: tiles.bridge,
    P: tiles.path,
    T: tiles.town,
    C: tiles.caveIcon,
    W: tiles.stoneWall,
    _: tiles.woodFloor,
    R: tiles.carpet,
    "#": tiles.caveWall,
    ":": tiles.caveFloor,
    D: tiles.stairsDown,
    U: tiles.stairsUp,
    S: tiles.sign,
    E: tiles.exit,
  };

  for (let y = 0; y < map.grid.length; y++) {
    for (let x = 0; x < map.grid[0].length; x++) {
      const ch = map.grid[y][x];
      const img = tileMap[ch] || tiles.grass;
      ctx.drawImage(img, offX + x * TILE_SIZE, offY + y * TILE_SIZE);
    }
  }

  // Chests
  map.chests.forEach((c) => {
    const img = state.openedChests[c.id] ? sprites.chestOpen : sprites.chestClosed;
    ctx.drawImage(img, offX + c.x * TILE_SIZE, offY + c.y * TILE_SIZE);
  });

  // NPCs
  const bob = Math.sin(animTime * 4) > 0 ? -1 : 0;
  map.npcs.forEach((n) => {
    const img = sprites[n.sprite];
    if (img) {
      ctx.drawImage(img, offX + n.x * TILE_SIZE, offY + n.y * TILE_SIZE + (n.sprite === "crystal" ? Math.sin(animTime * 3) * 3 : bob));
    }
  });

  // Player
  ctx.drawImage(sprites.alex, offX + state.px * TILE_SIZE, offY + state.py * TILE_SIZE + (heldDir ? bob * 2 : 0));

  // Subtle world label hint
  if (state.mapId === "world") {
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillText("风语村", offX + 4 * TILE_SIZE + 16, offY + 7 * TILE_SIZE - 4);
    ctx.fillText("幽暗洞窟", offX + 15 * TILE_SIZE + 16, offY + 2 * TILE_SIZE - 4);
    ctx.fillStyle = "#ffe680";
    ctx.fillText("风语村", offX + 4 * TILE_SIZE + 16, offY + 7 * TILE_SIZE - 5);
    ctx.fillText("幽暗洞窟", offX + 15 * TILE_SIZE + 16, offY + 2 * TILE_SIZE - 5);
  }
}

function renderBattle(dt) {
  ctx.save();
  if (screenShake > 0.2) {
    ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
    screenShake *= 0.84;
  } else {
    screenShake = 0;
  }

  // Background
  if (battle.bgType === "boss") {
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, "#190c2e");
    g.addColorStop(0.55, "#3d1b59");
    g.addColorStop(1, "#1e1626");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Glowing crystal behind boss
    ctx.drawImage(sprites.crystal, 54, 62, 52, 52);
  } else if (battle.bgType === "cave") {
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, "#171324");
    g.addColorStop(0.55, "#2f2740");
    g.addColorStop(1, "#3d334c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, "#4e89d6");
    g.addColorStop(0.45, "#9fd3ff");
    g.addColorStop(0.46, "#3c853b");
    g.addColorStop(1, "#255726");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Ground horizon strip
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(0, 185, canvas.width, 135);

  // Enemies
  battle.enemies.forEach((e) => {
    if (e.dead && e.alpha <= 0) return;
    if (e.dead) e.alpha = Math.max(0, e.alpha - dt * 2.5);
    e.lunge *= 0.8;
    if (e.flash > 0) e.flash -= dt;

    ctx.save();
    ctx.globalAlpha = e.alpha;
    const sp = sprites[e.sprite];
    const w = e.isBoss ? 104 : 58;
    const h = e.isBoss ? 104 : 58;
    const bob = Math.sin(animTime * 4 + e.x) * 2;
    ctx.drawImage(sp, e.x + e.lunge - w / 2, e.y - h / 2 + bob, w, h);
    if (e.flash > 0) {
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.fillRect(e.x + e.lunge - w / 2, e.y - h / 2 + bob, w, h);
    }
    if (!e.dead) {
      // Mini HP bar above enemy
      const bw = e.isBoss ? 86 : 44;
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(e.x - bw / 2, e.y - h / 2 - 9, bw, 5);
      ctx.fillStyle = e.isBoss ? "#ff7a7a" : "#6cf08a";
      ctx.fillRect(e.x - bw / 2 + 1, e.y - h / 2 - 8, (bw - 2) * (e.hp / e.maxHp), 3);
    }
    ctx.restore();
  });

  // Allies
  battle.allies.forEach((a) => {
    a.lunge *= 0.8;
    if (a.flash > 0) a.flash -= dt;
    ctx.save();
    const isActive = battle.current === a && battle.waitingInput;
    const stepForward = isActive ? -14 : 0;
    if (a.ref.hp <= 0) ctx.globalAlpha = 0.35;
    // ground shadow
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(a.x + stepForward + a.lunge, a.y + 18, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sprites[a.ref.sprite], a.x + stepForward + a.lunge - 20, a.y - 24, 40, 40);
    if (a.flash > 0) {
      ctx.fillStyle = "rgba(255,100,100,0.6)";
      ctx.fillRect(a.x + stepForward + a.lunge - 20, a.y - 24, 40, 40);
    }
    ctx.restore();
  });

  // VFX
  for (let i = battle.vfx.length - 1; i >= 0; i--) {
    const v = battle.vfx[i];
    v.life -= dt;
    const p = 1 - v.life / v.maxLife;
    ctx.save();
    if (v.type === "slash") {
      ctx.strokeStyle = `rgba(255,255,255,${1 - p})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(v.x - 18, v.y - 18);
      ctx.lineTo(v.x - 18 + 38 * p, v.y - 18 + 38 * p);
      ctx.stroke();
    } else if (v.type === "fire") {
      ctx.fillStyle = `rgba(255,110,40,${0.9 - p * 0.8})`;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 10 + p * 26, 0, Math.PI * 2);
      ctx.fill();
    } else if (v.type === "ice") {
      ctx.fillStyle = `rgba(120,220,255,${0.9 - p * 0.8})`;
      ctx.beginPath();
      ctx.moveTo(v.x, v.y - 24 * (1 - p * 0.2));
      ctx.lineTo(v.x + 18 * p + 6, v.y);
      ctx.lineTo(v.x, v.y + 24 * (1 - p * 0.2));
      ctx.lineTo(v.x - 18 * p - 6, v.y);
      ctx.closePath();
      ctx.fill();
    } else if (v.type === "thunder") {
      ctx.strokeStyle = `rgba(255,240,120,${1 - p})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(v.x + 6, 0);
      ctx.lineTo(v.x - 10, v.y * 0.5);
      ctx.lineTo(v.x + 10, v.y * 0.72);
      ctx.lineTo(v.x, v.y);
      ctx.stroke();
    } else if (v.type === "holy") {
      ctx.fillStyle = `rgba(255,248,180,${0.9 - p * 0.8})`;
      ctx.fillRect(v.x - 12 * (1 - p * 0.5), 0, 24 * (1 - p * 0.5), v.y + 20);
    } else if (v.type === "heal") {
      ctx.strokeStyle = `rgba(108,240,138,${1 - p})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 8 + p * 24, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v.type === "dark") {
      ctx.fillStyle = `rgba(155,70,220,${0.85 - p * 0.8})`;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 12 + p * 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (v.life <= 0) battle.vfx.splice(i, 1);
  }

  // Floating numbers
  for (let i = battle.floats.length - 1; i >= 0; i--) {
    const f = battle.floats[i];
    f.life -= dt;
    f.y += f.vy * dt;
    f.vy *= 0.92;
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#000";
    ctx.fillText(f.text, f.x + 1, f.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    if (f.life <= 0) battle.floats.splice(i, 1);
  }

  ctx.restore();
}

// --- MAIN LOOP ---
let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  animTime += dt;

  if (state.mode !== "title") {
    state.playTime += dt;
  }

  if (moveCooldown > 0) moveCooldown -= dt;
  if (state.mode === "explore" && heldDir) {
    tryMove(heldDir);
  }

  if (state.mode === "battle" && battle) {
    renderBattle(dt);
  } else if (state.mode !== "title") {
    renderMap();
  }

  requestAnimationFrame(loop);
}

// --- INPUT HANDLING ---
const dirMap = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
};

window.addEventListener("keydown", (e) => {
  if (dirMap[e.code]) {
    e.preventDefault();
    heldDir = dirMap[e.code];
    if (state.mode === "explore") tryMove(heldDir);
  } else if (e.code === "Enter" || e.code === "Space" || e.code === "KeyZ") {
    e.preventDefault();
    if (state.mode === "title") {
      newGame();
    } else if (state.mode === "explore" || state.mode === "dialogue") {
      interact();
    }
  } else if (e.code === "Escape" || e.code === "KeyX") {
    e.preventDefault();
    if (state.mode === "explore") openCampMenu();
    else if (state.mode === "menu") closeCampMenu();
    else if (state.mode === "shop") closeShop();
  }
});

window.addEventListener("keyup", (e) => {
  if (dirMap[e.code] && heldDir === dirMap[e.code]) {
    heldDir = null;
  }
});

// Touch / D-pad controls
document.querySelectorAll(".dpad-btn").forEach((btn) => {
  const dir = btn.dataset.dir;
  const start = (e) => {
    e.preventDefault();
    heldDir = dir;
    tryMove(dir);
  };
  const end = (e) => {
    e.preventDefault();
    if (heldDir === dir) heldDir = null;
  };
  btn.addEventListener("pointerdown", start);
  btn.addEventListener("pointerup", end);
  btn.addEventListener("pointerleave", end);
  btn.addEventListener("pointercancel", end);
});

document.getElementById("touch-a").addEventListener("click", () => {
  if (state.mode === "title") newGame();
  else interact();
});

document.getElementById("touch-b").addEventListener("click", () => {
  if (state.mode === "explore") openCampMenu();
  else if (state.mode === "menu") closeCampMenu();
  else if (state.mode === "shop") closeShop();
});

// Title & top bar buttons
document.querySelector('[data-action="new-game"]').addEventListener("click", newGame);
el.btnContinue.addEventListener("click", () => {
  if (loadGame()) {
    audio.confirm();
    el.titleScreen.classList.add("hidden");
    el.topBar.classList.remove("hidden");
    updateTopBar();
    showToast("已读取存档！");
  }
});

el.btnSound.addEventListener("click", () => {
  const on = audio.toggle();
  el.btnSound.textContent = on ? "♪ 开" : "♪ 关";
});

el.btnMenu.addEventListener("click", () => {
  if (state.mode === "explore") openCampMenu();
  else if (state.mode === "menu") closeCampMenu();
});

el.btnEndRestart.addEventListener("click", () => {
  el.endScreen.classList.add("hidden");
  el.topBar.classList.add("hidden");
  el.titleScreen.classList.remove("hidden");
  updateSaveButton();
  state.mode = "title";
});

el.btnEndContinue.addEventListener("click", () => {
  el.endScreen.classList.add("hidden");
  state.mode = "explore";
});

updateSaveButton();
requestAnimationFrame(loop);
