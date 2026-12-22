"use strict";

const fs = require("fs");

const requiredFiles = ["index.html", "styles.css", "game.js", "README.md"];
for (const file of requiredFiles) {
  if (!fs.existsSync(file)) throw new Error(`Missing required file: ${file}`);
}

const html = fs.readFileSync("index.html", "utf8");
const js = fs.readFileSync("game.js", "utf8");

if (!html.includes('<canvas id="game"')) throw new Error("Canvas is missing");
if (!js.includes("const workers")) throw new Error("Worker AI is missing");
if (!js.includes("const cameras")) throw new Error("Security camera system is missing");
if (!js.includes("const hazards")) throw new Error("Dynamic hazards are missing");
if (!js.includes("repairTargets")) throw new Error("Repair mechanics are missing");
if (!js.includes("LEVEL 5") && !js.includes("name: \"Core Control\"")) {
  throw new Error("Five-level content is incomplete");
}

console.log("Silent Mechanic static tests passed.");
