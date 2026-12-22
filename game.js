"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const WIDTH = 960;
const HEIGHT = 540;
let lastTime = 0;

function clearCanvas() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#090b0d";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function update(deltaTime) {
  // Gameplay systems are added in subsequent phases.
}

function draw() {
  clearCanvas();
  ctx.fillStyle = "#8cc9c5";
  ctx.font = "700 28px Segoe UI";
  ctx.textAlign = "center";
  ctx.fillText("SILENT MECHANIC", WIDTH / 2, HEIGHT / 2 - 12);
  ctx.fillStyle = "#71878c";
  ctx.font = "16px Segoe UI";
  ctx.fillText("Canvas rendering and game loop initialized", WIDTH / 2, HEIGHT / 2 + 24);
}

function frame(time) {
  const deltaTime = Math.min((time - lastTime) / 1000 || 0, 0.05);
  lastTime = time;
  update(deltaTime);
  draw();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

