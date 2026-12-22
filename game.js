"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const WIDTH = 960;
const HEIGHT = 540;
let lastTime = 0;
let gameState = "menu";
let selectedLevel = 1;
let mouse = { x: 0, y: 0, down: false };
const keys = new Set();
const player = { x: 80, y: 270, radius: 14, speed: 150, facing: 1 };
const walls = [
  { x: 220, y: 85, w: 24, h: 370 },
  { x: 430, y: 0, w: 24, h: 210 },
  { x: 430, y: 330, w: 24, h: 210 },
];
const factoryProps = [
  { x: 40, y: 80, w: 130, h: 55, label: "INTAKE" },
  { x: 280, y: 420, w: 120, h: 60, label: "PRESS" },
  { x: 500, y: 80, w: 150, h: 65, label: "ASSEMBLY" },
  { x: 730, y: 390, w: 130, h: 70, label: "STORAGE" },
];
const repairTargets = [
  { x: 620, y: 240, r: 24, progress: 0, repaired: false },
];
const workers = [
  { x: 300, y: 180, vx: 35, route: [300, 390], size: 12 },
  { x: 760, y: 300, vx: -30, route: [680, 840], size: 12 },
];
let hidden = false;
let detection = 0;
let elapsedTime = 0;
let audioContext = null;
let lastRepairedCount = 0;

function playTone(frequency, duration = 0.08) {
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.value = 0.025;
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (_) {
    // Browser audio is optional.
  }
}
const exitZone = { x: 875, y: 250, w: 70, h: 90 };
const hazards = [
  { x: 250, y: 210, w: 260, h: 10, phase: 0 },
  { x: 520, y: 390, w: 220, h: 10, phase: 1.5 },
];
const cameras = [
  { x: 480, y: 60, angle: 0.4, range: 150 },
  { x: 820, y: 90, angle: 2.4, range: 170 },
];
const levelThemes = [
  null,
  { floor: "#101719", accent: "#57c7a5", name: "Intake Wing" },
  { floor: "#111317", accent: "#6aa6c8", name: "Boiler Hall" },
  { floor: "#161310", accent: "#c29a52", name: "Heat Division" },
  { floor: "#101514", accent: "#85a78a", name: "Cold Storage" },
  { floor: "#151116", accent: "#b37d9f", name: "Core Control" },
];

function configureLevel(level) {
  selectedLevel = level;
  player.x = 80;
  player.y = 270;
  detection = 0;
  repairTargets.splice(0, repairTargets.length);
  const count = 1 + Math.floor((level - 1) / 2);
  for (let i = 0; i < count; i++) {
    repairTargets.push({
      x: 620 - i * 180,
      y: 180 + i * 140,
      r: 24,
      progress: 0,
      repaired: false,
    });
  }
  if (level === 3) {
    workers.push({ x: 520, y: 260, vx: 42, route: [470, 650], size: 12 });
  }
  if (level === 4) {
    workers.push(
      { x: 520, y: 260, vx: 42, route: [470, 650], size: 12 },
      { x: 350, y: 430, vx: -38, route: [320, 560], size: 12 }
    );
  }
  if (level === 5) {
    workers.push(
      { x: 520, y: 260, vx: 48, route: [470, 650], size: 12 },
      { x: 350, y: 430, vx: -42, route: [320, 560], size: 12 },
      { x: 760, y: 150, vx: 45, route: [700, 850], size: 12 }
    );
  }
  if (level >= 2) {
    factoryProps[0].label = levelThemes[level].name.toUpperCase();
  }
  workers.splice(0, workers.length);
  workers.push(
    { x: 300, y: 180, vx: 35, route: [300, 390], size: 12 },
    { x: 760, y: 300, vx: -30, route: [680, 840], size: 12 }
  );
}

const menuButtons = [
  { label: "START LEVEL 1", level: 1, y: 310 },
  { label: "LEVELS 1-5", level: 1, y: 355 },
];

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);
  if (key === "r") configureLevel(selectedLevel);
  if (key === "escape") {
    if (gameState === "playing") gameState = "paused";
    else if (gameState === "paused") gameState = "playing";
  }
  if (gameState === "menu" && (key === "enter" || key === " ")) gameState = "playing";
  if (gameState === "complete" && (key === "enter" || key === " ")) {
    configureLevel(Math.min(5, selectedLevel + 1));
    gameState = "playing";
  }
});

window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

canvas.addEventListener("mousemove", (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) * (WIDTH / rect.width);
  mouse.y = (event.clientY - rect.top) * (HEIGHT / rect.height);
});

canvas.addEventListener("mousedown", () => { mouse.down = true; });
window.addEventListener("mouseup", () => { mouse.down = false; });

function clearCanvas() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#090b0d";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function update(deltaTime) {
  elapsedTime += deltaTime;
  if (gameState === "menu") {
    if (!mouse.down) return;
    for (const button of menuButtons) {
      if (mouse.x >= 350 && mouse.x <= 610 && mouse.y >= button.y - 24 && mouse.y <= button.y + 16) {
        selectedLevel = button.level || 1;
        configureLevel(selectedLevel);
        gameState = "playing";
        mouse.down = false;
      }
    }
    return;
  }
  if (gameState !== "playing") return;
  hidden = keys.has("h");

  let dx = 0;
  let dy = 0;
  if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
  if (keys.has("d") || keys.has("arrowright")) dx += 1;
  if (keys.has("w") || keys.has("arrowup")) dy -= 1;
  if (keys.has("s") || keys.has("arrowdown")) dy += 1;
  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;
    const nextX = player.x + dx * player.speed * deltaTime;
    if (!collides(nextX, player.y)) player.x = Math.max(player.radius, Math.min(WIDTH - player.radius, nextX));
    const nextY = player.y + dy * player.speed * deltaTime;
    if (!collides(player.x, nextY)) player.y = Math.max(player.radius, Math.min(HEIGHT - player.radius, nextY));
    if (dx) player.facing = Math.sign(dx);
  }
  if (keys.has("e")) {
    for (const target of repairTargets) {
      if (Math.hypot(player.x - target.x, player.y - target.y) < target.r + 38 && !target.repaired) {
        target.progress = Math.min(1, target.progress + deltaTime * 0.7);
        if (target.progress >= 1) target.repaired = true;
      }
    }
    for (const worker of workers) {
      let speedScale = 1 + (selectedLevel - 1) * 0.12;
      if (!hidden && Math.hypot(player.x - worker.x, player.y - worker.y) < 150) {
        worker.vx = player.x > worker.x ? 58 * speedScale : -58 * speedScale;
      } else if (Math.abs(worker.vx) > 45) {
        worker.vx = worker.vx > 0 ? 35 * speedScale : -35 * speedScale;
      }
      worker.x += worker.vx * deltaTime;
      if (worker.x <= worker.route[0] || worker.x >= worker.route[1]) worker.vx *= -1;
      const distance = Math.hypot(player.x - worker.x, player.y - worker.y);
      if (!hidden && distance < 110) detection = Math.min(1, detection + deltaTime * 0.55);
      else detection = Math.max(0, detection - deltaTime * 0.35);
    }
    if (detection >= 1) gameState = "failed";
    for (const hazard of hazards) {
      const active = Math.sin(elapsedTime * 1.8 + hazard.phase) > 0.15;
      if (active && selectedLevel >= 3 &&
          player.x + player.radius > hazard.x && player.x - player.radius < hazard.x + hazard.w &&
          player.y + player.radius > hazard.y && player.y - player.radius < hazard.y + hazard.h) {
        detection = Math.min(1, detection + deltaTime * 0.9);
      }
    }
    if (selectedLevel >= 4) {
      for (const camera of cameras) {
        camera.angle += deltaTime * 0.35;
        const dx = player.x - camera.x;
        const dy = player.y - camera.y;
        const distance = Math.hypot(dx, dy);
        const viewAngle = Math.atan2(dy, dx);
        let difference = Math.atan2(Math.sin(viewAngle - camera.angle), Math.cos(viewAngle - camera.angle));
        if (!hidden && distance < camera.range && Math.abs(difference) < 0.42) {
          detection = Math.min(1, detection + deltaTime * 0.7);
        }
      }
    }
    const repairedCount = repairTargets.filter((target) => target.repaired).length;
    if (repairedCount > lastRepairedCount) playTone(520);
    lastRepairedCount = repairedCount;
    if (repairTargets.every((target) => target.repaired) &&
        player.x > exitZone.x && player.y > exitZone.y && player.y < exitZone.y + exitZone.h) {
      gameState = "complete";
    }
  }
}

function collides(x, y) {
  return walls.some((wall) =>
    x + player.radius > wall.x &&
    x - player.radius < wall.x + wall.w &&
    y + player.radius > wall.y &&
    y - player.radius < wall.y + wall.h
  );
}

function draw() {
  clearCanvas();
  if (gameState === "menu") {
    drawMenu();
    return;
  }
  drawPlaceholderLevel();
  if (gameState === "paused") {
    ctx.fillStyle = "rgba(9,11,13,0.82)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#d8e5e4";
    ctx.font = "700 36px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText("PAUSED", WIDTH / 2, HEIGHT / 2);
  }
  if (gameState === "complete" || gameState === "failed") {
    ctx.fillStyle = "rgba(9,11,13,0.88)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = gameState === "complete" ? "#57c7a5" : "#d27467";
    ctx.font = "700 36px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText(gameState === "complete" ? "LEVEL COMPLETE" : "DETECTED", WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = "#d8e5e4";
    ctx.font = "16px Segoe UI";
    ctx.fillText("PRESS ENTER / SPACE TO CONTINUE", WIDTH / 2, HEIGHT / 2 + 40);
  }
}

function drawMenu() {
  ctx.fillStyle = "#8cc9c5";
  ctx.font = "700 38px Segoe UI";
  ctx.textAlign = "center";
  ctx.fillText("SILENT MECHANIC", WIDTH / 2, 210);
  ctx.fillStyle = "#71878c";
  ctx.font = "16px Segoe UI";
  ctx.fillText("THE LAST REPAIR", WIDTH / 2, 242);
  for (const button of menuButtons) {
    const hover = mouse.x >= 350 && mouse.x <= 610 && mouse.y >= button.y - 24 && mouse.y <= button.y + 16;
    ctx.fillStyle = hover ? "#1c3438" : "#11191c";
    ctx.fillRect(350, button.y - 24, 260, 40);
    ctx.strokeStyle = hover ? "#8cc9c5" : "#405157";
    ctx.strokeRect(350, button.y - 24, 260, 40);
    ctx.fillStyle = "#d8e5e4";
    ctx.font = "600 16px Segoe UI";
    ctx.fillText(button.label, WIDTH / 2, button.y + 2);
  }
  ctx.fillStyle = "#71878c";
  ctx.font = "13px Segoe UI";
  ctx.fillText("ENTER / SPACE - Start", WIDTH / 2, 430);
}

function drawPlaceholderLevel() {
  ctx.fillStyle = levelThemes[selectedLevel]?.floor || "#101719";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = levelThemes[selectedLevel]?.accent || "#57c7a5";
  ctx.font = "700 14px Segoe UI";
  ctx.textAlign = "right";
  ctx.fillText(`LEVEL ${selectedLevel} - ${levelThemes[selectedLevel]?.name || "Factory"}`, WIDTH - 24, 32);
  ctx.fillStyle = "#1f4a43";
  ctx.fillRect(exitZone.x, exitZone.y, exitZone.w, exitZone.h);
  ctx.fillStyle = "#8cc9c5";
  ctx.textAlign = "center";
  ctx.font = "700 12px Segoe UI";
  ctx.fillText("EXIT", exitZone.x + exitZone.w / 2, exitZone.y + exitZone.h / 2);
  if (selectedLevel >= 3) {
    for (const hazard of hazards) {
      const active = Math.sin(elapsedTime * 1.8 + hazard.phase) > 0.15;
      ctx.fillStyle = active ? "rgba(210,116,103,0.7)" : "rgba(210,116,103,0.12)";
      ctx.fillRect(hazard.x, hazard.y, hazard.w, hazard.h);
    }
  }
  if (selectedLevel >= 4) {
    for (const camera of cameras) {
      ctx.fillStyle = "#d8e5e4";
      ctx.fillRect(camera.x - 8, camera.y - 5, 16, 10);
      ctx.strokeStyle = "rgba(210,116,103,0.32)";
      ctx.beginPath();
      ctx.moveTo(camera.x, camera.y);
      ctx.arc(camera.x, camera.y, camera.range, camera.angle - 0.42, camera.angle + 0.42);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.strokeStyle = "#182225";
  ctx.lineWidth = 1;
  for (let x = 0; x < WIDTH; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke();
  }
  for (let y = 0; y < HEIGHT; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke();
  }
  ctx.fillStyle = "#19272b";
  for (const prop of factoryProps) ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
  ctx.fillStyle = "#71878c";
  ctx.font = "700 12px Segoe UI";
  ctx.textAlign = "left";
  for (const prop of factoryProps) ctx.fillText(prop.label, prop.x + 12, prop.y + 22);
  ctx.fillStyle = "#27343a";
  for (const wall of walls) ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
  for (const target of repairTargets) {
    ctx.fillStyle = target.repaired ? "#57c7a5" : "#c29a52";
    ctx.beginPath();
    ctx.arc(target.x, target.y, target.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d8e5e4";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(target.x, target.y, target.r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * target.progress);
    ctx.stroke();
  }
  for (const worker of workers) {
    ctx.fillStyle = "rgba(210,116,103,0.08)";
    ctx.beginPath();
    ctx.moveTo(worker.x, worker.y);
    ctx.arc(worker.x, worker.y, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d27467";
    ctx.beginPath();
    ctx.arc(worker.x, worker.y, worker.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe0ad";
    ctx.fillRect(worker.x - 3, worker.y - worker.size - 4, 6, 4);
  }
  ctx.fillStyle = "#11191c";
  ctx.fillRect(24, 24, 180, 12);
  ctx.fillStyle = detection >= 0.8 ? "#d27467" : "#c29a52";
  ctx.fillRect(24, 24, 180 * detection, 12);
  ctx.fillStyle = "#71878c";
  ctx.font = "12px Segoe UI";
  ctx.textAlign = "left";
  ctx.fillText(hidden ? "HIDDEN" : "DETECTION", 24, 52);
  const repaired = repairTargets.filter((target) => target.repaired).length;
  ctx.fillStyle = "#d8e5e4";
  ctx.font = "600 12px Segoe UI";
  ctx.fillText(`REPAIRS ${repaired}/${repairTargets.length}`, 24, HEIGHT - 24);
  ctx.fillStyle = "#71878c";
  ctx.fillText("WASD MOVE  E REPAIR  H HIDE  ESC PAUSE  R RESTART", 180, HEIGHT - 24);
  ctx.fillStyle = "#8cc9c5";
  ctx.font = "700 30px Segoe UI";
  ctx.textAlign = "center";
  ctx.fillText(`LEVEL ${selectedLevel}`, WIDTH / 2, 80);
  ctx.fillStyle = "#71878c";
  ctx.font = "16px Segoe UI";
  ctx.fillText(gameState === "paused" ? "PAUSED - ESC TO RESUME" : "FACTORY OPERATIONS ACTIVE", WIDTH / 2, HEIGHT / 2);
  ctx.fillStyle = hidden ? "#3f6f68" : "#57c7a5";
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d8e5e4";
  ctx.beginPath();
  ctx.arc(player.x + player.facing * 7, player.y - 4, 3, 0, Math.PI * 2);
  ctx.fill();
}

function frame(time) {
  const deltaTime = Math.min((time - lastTime) / 1000 || 0, 0.05);
  lastTime = time;
  update(deltaTime);
  draw();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

