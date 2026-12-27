
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const player = { x: 375, y: 550, w: 50, h: 20, speed: 5, bullets: [], lives: 3 };
let keys = {};
let enemies = [];
let enemyDirection = 1;
let enemySpeed = 1;
let enemyBullets = [];
let score = 0;
let wave = 1;
let boss = null;
let bossIntro = 0;
let intermission = 0;
let waveDamage = 0;
let pickupSequence = 0;
let pickups = [];
// Variation repeats every five waves; the fifth remains a boss.
let wavePattern = "classic";
let waveClock = 0;
let survivalTime = 0;
let bubbleTime = 0;
// Two upgrades only: timed double cannon and a one-hit shield.
let doubleTime = 0;
let practiceMode = false;
const weaponNames = { cannon: "KANON", double: "DUBBEL" };
let runBest = 0;
let stats = { kills: 0, bosses: 0, bonuses: 0 };
let toast = { text: "", color: "#6ee6ff", time: 0 };
function notify(text, color = "#6ee6ff") { toast = { text, color, time: 2.2 }; }
const pickupTypes = ["double", "bubble"];
const pickupColors = { double:"#ffce7b", bubble:"#77efc2" };
const pickupLabels = { double:"DUBBELKANON", bubble:"SKYDDSBUBBLA" };
let bestScore = 0;
try { bestScore = Number(localStorage.getItem("spaceShooterAdventureBest")) || 0; } catch (_) {}
const MAX_LIVES = 5;
const FIRST_EXTRA_LIFE_SCORE = 30000;
const EXTRA_LIFE_SCORE_STEP = 50000;
let nextExtraLifeScore = FIRST_EXTRA_LIFE_SCORE;
function checkExtraLives() {
  while (score >= nextExtraLifeScore) {
    nextExtraLifeScore += EXTRA_LIFE_SCORE_STEP;
    if (player.lives < MAX_LIVES) {
      player.lives++;
      notify("EXTRA SKEPP!", "#77efc2");
    }
  }
}
function recordScore() {
  checkExtraLives();
  if (!practiceMode && score > bestScore) {
    bestScore = score;
    try { localStorage.setItem("spaceShooterAdventureBest", String(bestScore)); } catch (_) {}
  }
}
let state = "ready";
let cooldown = 0;
let invulnerable = 0;
let accumulator = 0;
let lastTime = null;
const STEP = 1 / 60;
const overlay = document.getElementById("overlay");
const message = document.getElementById("message");
const pauseButton = document.getElementById("pauseButton");
const playButton = document.getElementById("playButton");
const pointers = new Map();
function clearInput() {
  keys = {};
  pointers.clear();
  document.querySelectorAll(".controls button").forEach(b => b.classList.remove("active"));
}
function setState(value) {
  state = value;
  clearInput();
  accumulator = 0;
  lastTime = null;
  overlay.hidden = value === "playing";
  overlay.setAttribute("data-mode", value);
  pauseButton.disabled = value !== "playing";
  const results = document.getElementById("results");
  results.hidden = value !== "over";
  document.getElementById("overlaySubtitle").textContent = value === "paused" ? "Ditt uppdrag väntar. Fortsätt när du är redo." : "Håll linjen. Stoppa invasionen.";
  if (value === "paused") { message.textContent = "Paus"; playButton.textContent = "Fortsätt"; }
  if (value === "over") {
    recordScore();
    message.textContent = practiceMode ? "Bossträning avslutad" : score > runBest ? "Nytt rekord!" : "Uppdrag avslutat";
    document.getElementById("overlaySubtitle").textContent = "En ny omgång. Ett nytt försök att rädda jorden.";
    for (const [id, val] of Object.entries({ resultScore: score, resultBest: bestScore, resultWave: wave, resultKills: stats.kills, resultBosses: stats.bosses, resultBonuses: stats.bonuses })) document.getElementById(id).textContent = val;
    playButton.textContent = "Spela igen";
  }
  syncMusic();
}
function restart(training = false) {
  practiceMode = training;
  Object.assign(player, { x: 375, bullets: [], lives: 3 });
  enemyBullets = [];
  boss = null; bossIntro = 0; intermission = 0; waveDamage = 0;
  pickups = []; pickupSequence = 0; bubbleTime = 0; doubleTime = 0;
  stats = { kills: 0, bosses: 0, bonuses: 0 }; runBest = bestScore;
  toast.time = 0;
  score = 0; wave = 1; enemySpeed = 1; enemyDirection = 1;
  cooldown = 0; invulnerable = 0; nextExtraLifeScore = FIRST_EXTRA_LIFE_SCORE;
  particles.length = 0; waveFlash = 2;
  startWave(training ? 5 : 1); setState("playing");
}

const enemyColors = ["#68e3ff", "#d094ff", "#ffcb77"];

function createEnemies() {
  enemies = [];
  const rows = 3;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < 8; j++) {
      const type = i % 3;
      const x = 95 + j * 75, y = 72 + i * 52;
      enemies.push({ x, y, baseX: x, baseY: y, col: j, row: i,
        w: 30, h: 20, type, hp: type === 1 ? 3 : 1, alive: true,
        diving: false, hitFlash: 0, diveTime: 0, warning: 0,
        diveCooldown: 2.5 + j * .65 });
    }
  }
}
function startWave(number) {
  wave = number; waveDamage = 0; intermission = 0; waveClock = 0;
  wavePattern = wave % 5 === 0 ? "boss" : ["classic", "weave", "split", "survival"][(wave - 1) % 5];
  survivalTime = wavePattern === "survival" ? 25 : 0;
  player.bullets = []; enemyBullets = []; enemyDirection = 1;
  // From wave 8 onward, variety replaces further speed increases.
  enemySpeed = Math.min(2.15, 1 + (wave - 1) * .165);
  waveFlash = 2;
  boss = null; bossIntro = 0;
  if (wavePattern === "boss") {
    enemies = [];
    const hp = 32 + (wave / 5 - 1) * 12;
    boss = { x: 310, y: 82, w: 180, h: 64, hp, maxHp: hp, age: 0, fireTimer: .8, hitFlash: 0, warning: null };
    bossIntro = 2.2;
    notify("ALERT · VÄKTAREN NÄRMAR SIG", "#ff93a3");
  } else {
    createEnemies();
    const instructions = {
      classic: "SPANARE · PANSAR · ANFALLARE",
      weave: "SICKSACK · RÖRLIGA FORMATIONER",
      split: "TVÅ FLOTTOR · MOTSATTA RIKTNINGAR",
      survival: "ÖVERLEVNAD · HÅLL UT I 25 SEKUNDER"
    };
    notify(instructions[wavePattern]);
  }
}
function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + (a.w || 4) > b.x && a.y < b.y + b.h && a.y + (a.h || 10) > b.y;
}
function dropPickup(x, y, forcedType) {
  const type = forcedType || pickupTypes[pickupSequence++ % pickupTypes.length];
  pickups.push({ x: x - 14, y, w: 28, h: 28, type, age: 0 });
}
function collectPickup(pickup) {
  const type = pickup.type;
  if (type === "bubble") bubbleTime = 15;
  else if (type === "double") doubleTime = 12;
  else return;
  stats.bonuses++;
  notify(pickupLabels[type] + " AKTIVERAD", pickupColors[type]);
  burst(player.x + 25, player.y, pickupColors[type], 22);
  effect(hitSound);
}
function hitPlayer() {
  if (state !== "playing" || invulnerable > 0) return;
  if (bubbleTime > 0) {
    bubbleTime = 0; invulnerable = .6;
    notify("SKYDDSBUBBLAN TOG TRÄFFEN", "#77efc2");
    burst(player.x + 25, player.y, "#77efc2", 24); effect(shieldHitSound);
    return;
  }
  invulnerable = 1.2; player.lives--; waveDamage++;
  burst(player.x + 25, player.y, "#77e8ff", 24);
  effect(lifeLostSound);
  doubleTime = 0;
  if (player.lives <= 0) setState("over");
}
function hitEnemy(enemy) {
  if (!enemy.alive) return;
  enemy.hp--; enemy.hitFlash = .12;
  effect(hitSound);
  if (enemy.hp > 0) { burst(enemy.x + 15, enemy.y + 10, "#ffffff", 5); return; }
  enemy.alive = false; stats.kills++;
  score += (enemy.diving ? 250 : enemy.type === 1 ? 200 : 100) * wave;
  recordScore(); burst(enemy.x + 15, enemy.y + 10, enemyColors[enemy.type]); playExplosion();
  // Alternating drops every four kills make both upgrades easy to try.
  if (stats.kills % 4 === 0) dropPickup(enemy.x + 15, enemy.y + 20);
}
function hitBoss() {
  if (!boss || bossIntro > 0) return;
  boss.hp--; boss.hitFlash = .09; effect(hitSound);
  burst(boss.x + boss.w / 2, boss.y + boss.h, "#ffcc7f", 3);
  if (boss.hp <= 0) {
    const x = boss.x, y = boss.y;
    for (let i = 0; i < 5; i++) burst(x + 20 + i * 35, y + 30, i % 2 ? "#ff93a3" : "#ffce7b", 20);
    stats.bosses++; stats.kills++; score += 2500 * wave; recordScore();
    dropPickup(x + 90, y + 65); boss = null; playExplosion();
    notify("VÄKTAREN BESEGRAD", "#ffce7b");
  }
}
function finishWave() {
  if (state !== "playing" || intermission > 0) return;
  const bonus = (waveDamage === 0 ? 500 : 200) * wave;
  score += bonus; recordScore();
  if (wavePattern === "survival") {
    // The timer, not the kill count, ends this mission. Remove survivors
    // immediately so they cannot appear frozen while the boss approaches.
    const remaining = enemies.filter(e => e.alive);
    for (const e of remaining) burst(e.x + e.w / 2, e.y + e.h / 2, "#6ee6ff", 4);
    enemies = [];
    notify("ÖVERLEVNAD KLAR" + (remaining.length ? " · " + remaining.length + " FIENDER RETIRERAR" : "") + " · +" + bonus, "#77efc2");
  } else {
    notify((waveDamage === 0 ? "PERFEKT VÅG" : "VÅG KLAR") + " · +" + bonus, "#77efc2");
  }
  if (practiceMode) { setState("over"); message.textContent = "Boss besegrad!"; return; }
  intermission = 2.4; enemyBullets = []; player.bullets = [];
}
function moveBoss() {
  if (!boss) return;
  boss.hitFlash = Math.max(0, boss.hitFlash - STEP);
  if (bossIntro > 0) { bossIntro = Math.max(0, bossIntro - STEP); return; }
  // Hold position throughout the warning: guide lines show the actual shot paths.
  if (boss.warning) {
    boss.warning.time -= STEP;
    if (boss.warning.time <= 0) {
      const attack = boss.warning;
      for (const v of attack.vectors) enemyBullets.push({ x: attack.x, y: attack.y, ...v });
      boss.warning = null;
      boss.fireTimer = boss.hp <= boss.maxHp / 2 ? .85 : 1.3;
    }
    return;
  }
  boss.age += STEP;
  boss.x = 310 + Math.sin(boss.age * .8) * 245;
  boss.y = 82 + Math.sin(boss.age * 1.6) * 14;
  boss.fireTimer -= STEP;
  if (boss.fireTimer > 0) return;
  const furious = boss.hp <= boss.maxHp / 2;
  const x = boss.x + boss.w / 2, y = boss.y + boss.h;
  const dx = player.x + 25 - x, dy = player.y - y, length = Math.hypot(dx, dy) || 1;
  const vectors = furious ? [-2.4,-1.2,0,1.2,2.4].map(vx => ({vx, vy:3.1}))
    : [{vx: dx / length * 3.4, vy: dy / length * 3.4}];
  boss.warning = { x, y, vectors, time: .9 };
  notify(furious ? "VARNING · SPRIDNINGSANFALL" : "VARNING · RIKTAT SKOTT", "#ff93a3");
}

createEnemies();

const gameKeys = new Set(["ArrowLeft", "ArrowRight", "KeyA", "KeyD", "Space", "KeyP", "Escape"]);
document.addEventListener("keydown", e => {
  if (/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName) || (e.target.tagName === "BUTTON" && e.code === "Space")) return;
  if (!gameKeys.has(e.code)) return;
  e.preventDefault();
  if (e.code === "KeyP" || e.code === "Escape") {
    if (!e.repeat && (state === "playing" || state === "paused")) { resumeGameAudio(); setState(state === "playing" ? "paused" : "playing"); }
  } else if (state === "playing") keys[e.code] = true;
});
document.addEventListener("keyup", e => { delete keys[e.code]; });
for (const [id, action] of [["leftButton", "left"], ["rightButton", "right"], ["fireButton", "fire"]]) {
  const button = document.getElementById(id);
  button.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    if (state !== "playing") return;
    if ((soundsEnabled || musicEnabled) && (!audioContext || audioContext.state !== "running")) resumeGameAudio();
    button.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, action);
    button.classList.add("active");
  });
  const release = e => {
    pointers.delete(e.pointerId);
    if (![...pointers.values()].includes(action)) button.classList.remove("active");
  };
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
  button.addEventListener("contextmenu", e => e.preventDefault());
}
function held(action) { return [...pointers.values()].includes(action); }
playButton.addEventListener("click", () => {
  const audioReady = resumeGameAudio(state !== "paused");
  state === "paused" ? setState("playing") : restart(practiceMode);
  playButton.blur();
  return audioReady;
});
pauseButton.addEventListener("click", () => setState("paused"));
document.getElementById("bossPracticeButton").addEventListener("click", e => {
  resumeGameAudio(true); restart(true); e.currentTarget.blur();
});
document.getElementById("restartButton").addEventListener("click", e => { resumeGameAudio(true); restart(); e.currentTarget.blur(); });
window.addEventListener("blur", () => { if (state === "playing") setState("paused"); else clearInput(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && state === "playing") setState("paused"); });
function fire() {
  if (cooldown > 0 || intermission > 0 || bossIntro > 0) return;
  cooldown = .24;
  for (const offset of doubleTime > 0 ? [8,38] : [23])
    player.bullets.push({ x: player.x + offset, y: player.y });
  effect(shootSound);
}
function movePlayerProjectiles() {
  for (const b of player.bullets) b.y -= 7;
  player.bullets = player.bullets.filter(b => !b.dead && b.y > -18);
}
function enemyFire() {
  if (Math.random() >= .017) return;
  const shooters = enemies.filter(e => e.alive && !e.warning);
  if (!shooters.length) return;
  const e = shooters[Math.floor(Math.random() * shooters.length)];
  const x = e.x + e.w / 2, y = e.y + e.h;
  if (e.type === 0) {
    const dx = player.x + 25 - x, dy = player.y - y, length = Math.hypot(dx,dy) || 1;
    enemyBullets.push({ x, y, vx:dx / length * 2.9, vy:dy / length * 2.9 });
  } else enemyBullets.push({ x, y, vy: e.type === 1 ? 2.6 : 3.4 });
}

function moveEnemies() {
  let hitEdge = false;
  let divers = enemies.filter(e => e.alive && (e.diving || e.warning > 0)).length;
  enemies.forEach(e => {
    if (!e.alive) return;
    e.hitFlash = Math.max(0, e.hitFlash - STEP);
    if (e.warning > 0) {
      e.warning = Math.max(0, e.warning - STEP);
      if (e.warning === 0) {
        e.diving = true; e.homeX = e.x; e.homeY = e.y;
        e.diveVx = Math.max(-1.4, Math.min(1.4, (player.x - e.x) / 130));
      }
      return;
    }
    if (e.diving) {
      e.diveTime += STEP;
      e.y += 3.2;
      e.x = Math.max(0, Math.min(770, e.x + e.diveVx + Math.sin(e.diveTime * 6) * .9));
      if (overlaps(e, player)) { hitPlayer(); e.y = 620; }
      if (e.y > 610) { e.diving = false; e.x = e.homeX; e.y = e.homeY; e.diveTime = 0; e.diveCooldown = 5; }
    } else {
      if (wavePattern === "split") {
        // Left and right formations sweep inward and outward in counter-motion.
        e.x = e.baseX + (e.col < 4 ? 1 : -1) * Math.sin(waveClock * 1.6) * 28;
        e.y = e.baseY + Math.floor(waveClock / 9) * 11;
      } else {
        e.x += enemyDirection * enemySpeed * (e.type === 0 ? 1.45 : e.type === 1 ? .7 : 1);
        if (wavePattern === "weave")
          e.y = e.baseY + Math.sin(waveClock * 2 + e.col * .6 + e.row * .3) * 10;
        if (e.x < 0 || e.x + e.w > canvas.width) hitEdge = true;
      }
      if (e.type === 2) e.diveCooldown -= STEP;
      if (e.type === 2 && divers < 2 && e.y < 330 && e.diveCooldown <= 0) {
        divers++; e.warning = .75;
      }
    }
  });
  if (hitEdge) {
    enemyDirection *= -1;
    enemies.forEach(e => { if (e.alive && !e.diving) {
      e.x = Math.max(0, Math.min(770, e.x));
      e.y += 10; e.baseY += 10;
    } });
  }
}
function checkCollisions() {
  for (const b of player.bullets) {
    for (const e of enemies) if (!b.dead && e.alive && overlaps(b,e)) {
      b.dead = true; hitEnemy(e);
    }
    if (!b.dead && boss && overlaps(b,boss)) {
      b.dead = true; hitBoss();
    }
  }
  for (const b of enemyBullets) {
    if (!b.dead && overlaps(b, player)) { b.dead = true; hitPlayer(); }
  }
  player.bullets = player.bullets.filter(b => !b.dead);
  enemyBullets = enemyBullets.filter(b => !b.dead);
}
function update() {
  cooldown = Math.max(0, cooldown - STEP);
  invulnerable = Math.max(0, invulnerable - STEP);
  bubbleTime = Math.max(0, bubbleTime - STEP);
  doubleTime = Math.max(0, doubleTime - STEP); toast.time = Math.max(0, toast.time - STEP);
  if (keys["ArrowLeft"] || keys["KeyA"] || held("left")) player.x -= player.speed;
  if (keys["ArrowRight"] || keys["KeyD"] || held("right")) player.x += player.speed;
  player.x = Math.max(0, Math.min(canvas.width - player.w, player.x));
  for (const pickup of pickups) {
    pickup.y += 2; pickup.age += STEP;
    if (overlaps(pickup, player)) { collectPickup(pickup); pickup.collected = true; }
  }
  pickups = pickups.filter(p => !p.collected && p.y < 600);
  if (intermission > 0) {
    intermission = Math.max(0, intermission - STEP);
    if (intermission === 0) startWave(wave + 1);
    return;
  }
  waveClock += STEP;
  if (wavePattern === "survival") survivalTime = Math.max(0, survivalTime - STEP);
  if (keys["Space"] || held("fire")) fire();
  movePlayerProjectiles();
  enemyBullets.forEach(b => { b.y += b.vy ?? 4; b.x += b.vx || 0; });
  enemyBullets = enemyBullets.filter(b => b.y < 600 && b.x > -4 && b.x < 800);
  if (boss) moveBoss(); else moveEnemies();
  checkCollisions();
  if (enemies.some(e => e.alive && !e.diving && e.y + e.h >= player.y)) setState("over");
  if (state !== "playing") return;
  if (!boss && (enemies.every(e => !e.alive) ||
      (wavePattern === "survival" && survivalTime === 0))) finishWave();
  else if (!boss) enemyFire();
}

function gameLoop(timestamp) {
  if (lastTime === null) lastTime = timestamp;
  if (state === "playing") {
    accumulator += Math.min((timestamp - lastTime) / 1000, 0.1);
    while (accumulator + 1e-9 >= STEP && state === "playing") {
      accumulator -= STEP;
      update();
    }
  }
  lastTime = timestamp;
  drawScene(timestamp);
  requestAnimationFrame(gameLoop);
}
drawScene(0);
requestAnimationFrame(gameLoop);
