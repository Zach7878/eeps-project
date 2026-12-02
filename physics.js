const DROP_HEIGHT_METERS = 1.4;
const BALL_START_Y = 139;
const BALL_GROUND_Y = 263;
const GRAVITY_WORLDS = [
  { name: "Earth", gravity: 9.81, ball: "earth-ball", time: "earth-time" },
  { name: "Titan", gravity: 1.352, ball: "titan-ball", time: "titan-time" },
];

const replayButton = document.getElementById("gravityReplay");
const gravityStatus = document.getElementById("gravityStatus");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const dropTimes = new Map();
let animationFrame = 0;

for (const world of GRAVITY_WORLDS) {
  world.ballElement = document.getElementById(world.ball);
  world.timeElement = document.getElementById(world.time);
  world.fallTime = Math.sqrt((2 * DROP_HEIGHT_METERS) / world.gravity);
  world.timeElement.textContent = `${world.fallTime.toFixed(2)} s`;
  dropTimes.set(world.name, world.fallTime.toFixed(2));
}

function setDropProgress(world, progress) {
  const clampedProgress = Math.min(1, Math.max(0, progress));
  const y = BALL_START_Y + (BALL_GROUND_Y - BALL_START_Y) * clampedProgress ** 2;
  world.ballElement.setAttribute("cy", y.toFixed(2));
}

function finishDrop() {
  animationFrame = 0;
  replayButton.disabled = false;
  replayButton.textContent = "Drop again";
  gravityStatus.textContent =
    `Both drops complete. Earth: ${dropTimes.get("Earth")} seconds; Titan: ${dropTimes.get("Titan")} seconds.`;
}

function dropBalls() {
  if (animationFrame) cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  replayButton.disabled = true;
  replayButton.textContent = "Dropping…";
  gravityStatus.textContent = "Both balls are dropping together. Watch how long Titan’s takes.";

  for (const world of GRAVITY_WORLDS) setDropProgress(world, 0);

  if (reduceMotion) {
    for (const world of GRAVITY_WORLDS) setDropProgress(world, 1);
    finishDrop();
    return;
  }

  const startTime = performance.now();
  function animate(now) {
    let allLanded = true;
    for (const world of GRAVITY_WORLDS) {
      const progress = (now - startTime) / (world.fallTime * 1000);
      setDropProgress(world, progress);
      if (progress < 1) allLanded = false;
    }

    if (allLanded) {
      finishDrop();
      return;
    }
    animationFrame = requestAnimationFrame(animate);
  }

  animationFrame = requestAnimationFrame(animate);
}

replayButton.addEventListener("click", dropBalls);
dropBalls();
