
// Physics experiments 02 (football throw) and 03 (Huygens parachute drop).
// Wrapped in a function so these names never clash with physics.js.
(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const reduceMotionPref = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Surface conditions for each world.
  const WORLDS = {
    earth: { label: "Earth", gravity: 9.81, airDensity: 1.225 }, // kg/m³ at sea level
    titan: { label: "Titan", gravity: 1.352, airDensity: 5.3 }, // kg/m³ at the surface
  };

  const COLORS = {
    earth: { skyTop: "#142d47", skyBottom: "#101820", ground: "#142722", groundAlt: "#1a3329", line: "#77a88c", text: "#c5d8e5", accent: "#a9c5d5" },
    titan: { skyTop: "#482718", skyBottom: "#21150f", ground: "#38251a", groundAlt: "#442e20", line: "#d08a54", text: "#eed0b4", accent: "#e0b48d" },
  };

  const MPS_TO_MPH = 2.23694;
  const YARD = 0.9144; // meters

  function el(tag, attrs = {}, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (parent) parent.appendChild(node);
    return node;
  }

  function addSky(svg, key, width, height) {
    const c = COLORS[key];
    const defs = el("defs", {}, svg);
    const grad = el("linearGradient", { id: `${svg.id}-sky`, x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": c.skyTop }, grad);
    el("stop", { offset: 1, "stop-color": c.skyBottom }, grad);
    el("rect", { width, height, rx: 18, fill: `url(#${svg.id}-sky)` }, svg);
    for (const [cx, cy, r] of [[347, 40, 2], [291, 78, 1.5], [374, 110, 1.5], [120, 52, 1.2]]) {
      el("circle", { cx, cy, r, fill: c.text, opacity: 0.6 }, svg);
    }
  }

  // Steps a moving object forward with gravity and quadratic air drag.
  // drag force = ½ · ρ · Cd · A · v², pointing against the motion.
  function simulateFlight({ gravity, airDensity }, { mass, dragCoefficient, area }, start, dt = 0.002) {
    const k = (0.5 * airDensity * dragCoefficient * area) / mass;
    let { x, y, vx, vy } = start;
    let t = 0;
    let peak = y;
    const samples = [{ t, x, y, vx, vy }];
    while (y > 0 && t < 600) {
      const speed = Math.hypot(vx, vy);
      vx += -k * speed * vx * dt;
      vy += (-gravity - k * speed * vy) * dt;
      const nx = x + vx * dt;
      const ny = y + vy * dt;
      t += dt;
      if (ny <= 0) {
        // Land exactly on the ground instead of slightly below it.
        const f = y / (y - ny);
        x += (nx - x) * f;
        t -= dt * (1 - f);
        y = 0;
      } else {
        x = nx;
        y = ny;
      }
      peak = Math.max(peak, y);
      samples.push({ t, x, y, vx, vy });
    }
    return { samples, duration: t, range: x, peak, landingSpeed: Math.hypot(vx, vy), dt };
  }

  function sampleAt(flight, time) {
    const i = Math.min(flight.samples.length - 1, Math.floor(time / flight.dt));
    return flight.samples[i];
  }

  // Runs several animations on one shared clock. `speed` is how much faster
  // than real time the simulation plays.
  function runAnimation({ duration, speed, onFrame, onDone }) {
    let frame = 0;
    if (reduceMotionPref) {
      onFrame(duration);
      onDone();
      return () => {};
    }
    const startTime = performance.now();
    function tick(now) {
      const simTime = Math.max(0, ((now - startTime) / 1000) * speed);
      onFrame(Math.min(simTime, duration));
      if (simTime >= duration) {
        frame = 0;
        onDone();
        return;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => frame && cancelAnimationFrame(frame);
  }

  // ---------------------------------------------------------------------------
  // Experiment 02: a football thrown at 60 mph
  // ---------------------------------------------------------------------------
  const FOOTBALL = {
    launchSpeed: 60 / MPS_TO_MPH, // 60 mph ≈ 26.8 m/s
    mass: 0.41, // kg, regulation ball (14–15 oz)
    dragCoefficient: 0.15, // tight spiral flying nose-first (estimate)
    area: Math.PI * 0.085 ** 2, // m², nose-on cross-section (ball is ~17 cm wide)
    releaseHeight: 2, // m, about where a quarterback lets go
  };
  const THROW_PLAYBACK_SPEED = 2; // plays at 2× real time

  // Field drawing: same scale in x and y, and the same for both worlds.
  const FIELD = { width: 420, height: 300, groundY: 268, minYard: -5, maxYard: 112 };
  const PX_PER_YARD = FIELD.width / (FIELD.maxYard - FIELD.minYard);
  const fx = (meters) => (meters / YARD - FIELD.minYard) * PX_PER_YARD;
  const fy = (meters) => FIELD.groundY - (meters / YARD) * PX_PER_YARD;

  function buildField(svg, key) {
    const c = COLORS[key];
    addSky(svg, key, FIELD.width, FIELD.height);

    // Turf band with 10-yard stripes, then yard numbers.
    for (let yd = -10; yd < 120; yd += 10) {
      const x = (yd - FIELD.minYard) * PX_PER_YARD;
      el("rect", { x, y: FIELD.groundY, width: 10 * PX_PER_YARD, height: FIELD.height - FIELD.groundY, fill: (yd / 10) % 2 ? c.groundAlt : c.ground }, svg);
    }
    el("line", { x1: 0, x2: FIELD.width, y1: FIELD.groundY, y2: FIELD.groundY, stroke: c.line, "stroke-opacity": 0.6, "stroke-width": 2 }, svg);
    for (let yd = 0; yd <= 100; yd += 10) {
      const x = fx(yd * YARD);
      el("line", { x1: x, x2: x, y1: FIELD.groundY, y2: FIELD.groundY + 6, stroke: c.line, "stroke-opacity": 0.8 }, svg);
      const label = yd === 0 || yd === 100 ? "G" : String(yd <= 50 ? yd : 100 - yd);
      const text = el("text", { x, y: FIELD.groundY + 20, fill: c.text, "font-size": 10, "font-family": "system-ui, sans-serif", "text-anchor": "middle", opacity: 0.8 }, svg);
      text.textContent = label;
    }

    // Goalpost at the back of the far end zone: 10 ft crossbar, 35 ft uprights.
    const postX = fx(110 * YARD);
    el("path", {
      d: `M${postX} ${FIELD.groundY} V${fy(3.05)} M${postX - 9} ${fy(3.05)} H${postX + 9} M${postX - 9} ${fy(3.05)} V${fy(10.7)} M${postX + 9} ${fy(3.05)} V${fy(10.7)}`,
      stroke: "#f2d36b", "stroke-width": 2, fill: "none", "stroke-linecap": "round", opacity: 0.85,
    }, svg);

    // A 1.8 m quarterback at the goal line (to scale, so he's small).
    const qx = fx(0);
    const head = fy(1.7);
    el("circle", { cx: qx, cy: head, r: 1.6, fill: c.text }, svg);
    el("path", { d: `M${qx} ${head + 1.5} V${fy(0.85)} L${qx - 2} ${FIELD.groundY} M${qx} ${fy(0.85)} L${qx + 2} ${FIELD.groundY} M${qx} ${fy(1.35)} L${qx + 3} ${fy(FOOTBALL.releaseHeight)}`, stroke: c.text, "stroke-width": 1.2, fill: "none", "stroke-linecap": "round" }, svg);

    const scene = {
      preview: el("path", { fill: "none", stroke: c.accent, "stroke-opacity": 0.35, "stroke-width": 1.5, "stroke-dasharray": "4 6" }, svg),
      trail: el("path", { fill: "none", stroke: "#f3a75d", "stroke-width": 2, "stroke-linecap": "round" }, svg),
      landing: el("g", { opacity: 0 }, svg),
      ball: el("ellipse", { rx: 6, ry: 3.5, fill: "#b5653a", stroke: "#ffe0ad", "stroke-width": 1.2 }, svg),
    };
    el("line", { x1: 0, x2: 0, y1: -10, y2: 0, stroke: "#ffe0ad", "stroke-width": 1.5 }, scene.landing);
    scene.landingText = el("text", { x: 0, y: -14, fill: "#ffe0ad", "font-size": 11, "font-weight": 600, "font-family": "system-ui, sans-serif", "text-anchor": "middle" }, scene.landing);
    return scene;
  }

  function pathFrom(samples, upTo = Infinity, step = 4) {
    let d = "";
    for (let i = 0; i < samples.length; i += step) {
      if (samples[i].t > upTo) break;
      d += `${d ? "L" : "M"}${fx(samples[i].x).toFixed(1)} ${fy(samples[i].y).toFixed(1)}`;
    }
    return d;
  }

  function placeBall(scene, s) {
    const angle = (-Math.atan2(s.vy, s.vx) * 180) / Math.PI; // nose follows the flight path
    scene.ball.setAttribute("transform", `translate(${fx(s.x).toFixed(1)} ${fy(s.y).toFixed(1)}) rotate(${angle.toFixed(1)})`);
  }

  function initThrow() {
    const section = document.getElementById("throw-experiment");
    if (!section) return;
    const slider = document.getElementById("throwAngle");
    const angleOut = document.getElementById("throwAngleValue");
    const button = document.getElementById("throwReplay");
    const status = document.getElementById("throwStatus");

    const throws = ["earth", "titan"].map((key) => ({
      key,
      world: WORLDS[key],
      scene: buildField(document.getElementById(`${key}-throw-scene`), key),
      out: {
        distance: document.getElementById(`${key}-throw-distance`),
        peak: document.getElementById(`${key}-throw-peak`),
        time: document.getElementById(`${key}-throw-time`),
      },
    }));

    let stop = () => {};

    function compute() {
      const angle = Number(slider.value);
      angleOut.textContent = `${angle}°`;
      const rad = (angle * Math.PI) / 180;
      for (const th of throws) {
        th.flight = simulateFlight(th.world, FOOTBALL, {
          x: 0,
          y: FOOTBALL.releaseHeight,
          vx: FOOTBALL.launchSpeed * Math.cos(rad),
          vy: FOOTBALL.launchSpeed * Math.sin(rad),
        });
        th.out.distance.textContent = `${(th.flight.range / YARD).toFixed(1)} yd`;
        th.out.peak.textContent = `${th.flight.peak.toFixed(1)} m`;
        th.out.time.textContent = `${th.flight.duration.toFixed(2)} s`;
        th.scene.preview.setAttribute("d", pathFrom(th.flight.samples));
        th.scene.trail.setAttribute("d", "");
        th.scene.landing.setAttribute("opacity", 0);
        placeBall(th.scene, th.flight.samples[0]);
      }
    }

    function showLanding(th) {
      const yards = th.flight.range / YARD;
      th.scene.landing.setAttribute("transform", `translate(${fx(th.flight.range).toFixed(1)} ${FIELD.groundY})`);
      th.scene.landingText.textContent = `${yards.toFixed(1)} yd`;
      th.scene.landing.setAttribute("opacity", 1);
    }

    function throwBalls() {
      stop();
      compute();
      button.disabled = true;
      button.textContent = "In the air…";
      status.textContent = `Both footballs are in the air at ${slider.value}°. Playing at ${THROW_PLAYBACK_SPEED}× speed.`;
      const longest = Math.max(...throws.map((th) => th.flight.duration));
      stop = runAnimation({
        duration: longest,
        speed: THROW_PLAYBACK_SPEED,
        onFrame(time) {
          for (const th of throws) {
            const t = Math.min(time, th.flight.duration);
            placeBall(th.scene, sampleAt(th.flight, t));
            th.scene.trail.setAttribute("d", pathFrom(th.flight.samples, t, 2));
            if (time >= th.flight.duration) showLanding(th);
          }
        },
        onDone() {
          button.disabled = false;
          button.textContent = "Throw again";
          const [earth, titan] = throws;
          status.textContent =
            `At ${slider.value}°, the Earth throw went ${(earth.flight.range / YARD).toFixed(1)} yards in ` +
            `${earth.flight.duration.toFixed(1)} s; the Titan throw went ${(titan.flight.range / YARD).toFixed(1)} yards in ` +
            `${titan.flight.duration.toFixed(1)} s.`;
        },
      });
    }

    slider.addEventListener("input", () => {
      stop();
      button.disabled = false;
      button.textContent = "Throw";
      compute();
      status.textContent = "Dashed lines show where each ball will go. Let go of the slider or press Throw.";
    });
    slider.addEventListener("change", throwBalls);
    button.addEventListener("click", throwBalls);
    throwBalls();
  }

  // ---------------------------------------------------------------------------
  // Experiment 03: Huygens probe under its parachute
  // ---------------------------------------------------------------------------
  const HUYGENS = {
    mass: 200, // kg, descent module after the heat shield dropped away (approx.)
    dragCoefficient: 0.65, // probe + canopy (estimate; gives Huygens' real ~4.5–5 m/s landing on Titan)
    area: Math.PI * (3.03 / 2) ** 2, // m², the 3.03 m stabilizer parachute it landed under
  };
  const DROP_ALTITUDE = 1000; // m
  const DROP_PLAYBACK_SPEED = 25; // plays at 25× real time

  const CHUTE = { width: 420, height: 320, groundY: 282, topY: 96, probeX: 250 };
  const cy = (alt) => CHUTE.groundY - 7 - (alt / DROP_ALTITUDE) * (CHUTE.groundY - 7 - CHUTE.topY);

  function buildDropScene(svg, key) {
    const c = COLORS[key];
    addSky(svg, key, CHUTE.width, CHUTE.height);
    el("path", { d: `M0 ${CHUTE.groundY} Q105 ${CHUTE.groundY - 8} 210 ${CHUTE.groundY + 1} T420 ${CHUTE.groundY - 2} V320 H0Z`, fill: c.ground }, svg);
    el("path", { d: `M0 ${CHUTE.groundY} Q105 ${CHUTE.groundY - 8} 210 ${CHUTE.groundY + 1} T420 ${CHUTE.groundY - 2}`, fill: "none", stroke: c.line, "stroke-opacity": 0.6, "stroke-width": 2 }, svg);

    // Altitude scale.
    const axisX = 62;
    el("line", { x1: axisX, x2: axisX, y1: cy(DROP_ALTITUDE), y2: cy(0), stroke: c.accent, "stroke-opacity": 0.7, "stroke-width": 1.5 }, svg);
    for (let alt = 0; alt <= DROP_ALTITUDE; alt += 250) {
      el("line", { x1: axisX - 5, x2: axisX + 5, y1: cy(alt), y2: cy(alt), stroke: c.accent, "stroke-opacity": 0.7, "stroke-width": 1.5 }, svg);
      const t = el("text", { x: axisX - 9, y: cy(alt) + 4, fill: c.text, "font-size": 11, "font-family": "system-ui, sans-serif", "text-anchor": "end" }, svg);
      t.textContent = `${alt} m`;
    }
    el("path", { d: `M${CHUTE.probeX} ${cy(DROP_ALTITUDE) + 8}V${CHUTE.groundY - 12}`, stroke: "#f3a75d", "stroke-opacity": 0.22, "stroke-width": 2, "stroke-dasharray": "4 7" }, svg);

    // Probe under its canopy (drawn bigger than scale so you can see it).
    const probe = el("g", {}, svg);
    el("path", { d: "M-26 -50 C-26 -82 26 -82 26 -50 Q13 -55 0 -50 Q-13 -55 -26 -50Z", fill: "#e9e2d6", stroke: "#f3a75d", "stroke-width": 1.5 }, probe);
    el("path", { d: "M-26 -50 L-5 -8 M26 -50 L5 -8 M-9 -52 L-2 -8 M9 -52 L2 -8", stroke: c.text, "stroke-opacity": 0.75, "stroke-width": 1 }, probe);
    el("path", { d: "M-11 -4 Q0 -10 11 -4 L8 4 Q0 7 -8 4Z", fill: "#c9c2b5", stroke: "#ffe0ad", "stroke-width": 1.2 }, probe);
    el("ellipse", { cx: 0, cy: -4, rx: 11, ry: 3, fill: "#f3a75d", opacity: 0.8 }, probe);
    return { probe };
  }

  function initParachute() {
    const section = document.getElementById("parachute-experiment");
    if (!section) return;
    const button = document.getElementById("parachuteReplay");
    const status = document.getElementById("parachuteStatus");

    const drops = ["earth", "titan"].map((key) => {
      const flight = simulateFlight(WORLDS[key], HUYGENS, { x: 0, y: DROP_ALTITUDE, vx: 0, vy: 0 });
      const drop = {
        key,
        flight,
        scene: buildDropScene(document.getElementById(`${key}-parachute-scene`), key),
        clock: document.getElementById(`${key}-parachute-clock`),
        out: {
          time: document.getElementById(`${key}-parachute-time`),
          speed: document.getElementById(`${key}-parachute-speed`),
        },
      };
      drop.out.time.textContent = formatDuration(flight.duration);
      drop.out.speed.textContent = `${flight.landingSpeed.toFixed(1)} m/s (${Math.round(flight.landingSpeed * MPS_TO_MPH)} mph)`;
      return drop;
    });

    function formatDuration(seconds) {
      if (seconds < 60) return `${seconds.toFixed(1)} s`;
      const m = Math.floor(seconds / 60);
      const s = Math.round(seconds % 60);
      return `${m} min ${String(s).padStart(2, "0")} s`;
    }

    function place(drop, time) {
      const s = sampleAt(drop.flight, time);
      drop.scene.probe.setAttribute("transform", `translate(${CHUTE.probeX} ${cy(s.y).toFixed(1)})`);
      drop.clock.textContent = `${formatDuration(time)} · ${Math.round(s.y)} m up · ${Math.abs(s.vy).toFixed(1)} m/s`;
    }

    let stop = () => {};
    function dropProbes() {
      stop();
      button.disabled = true;
      button.textContent = "Descending…";
      status.textContent = `Both probes are descending. Playing at ${DROP_PLAYBACK_SPEED}× speed.`;
      const longest = Math.max(...drops.map((d) => d.flight.duration));
      stop = runAnimation({
        duration: longest,
        speed: DROP_PLAYBACK_SPEED,
        onFrame(time) {
          for (const d of drops) place(d, Math.min(time, d.flight.duration));
        },
        onDone() {
          button.disabled = false;
          button.textContent = "Drop again";
          const [earth, titan] = drops;
          status.textContent =
            `Earth: down in ${formatDuration(earth.flight.duration)}, hitting at ${Math.round(earth.flight.landingSpeed * MPS_TO_MPH)} mph. ` +
            `Titan: down in ${formatDuration(titan.flight.duration)}, touching down at ${Math.round(titan.flight.landingSpeed * MPS_TO_MPH)} mph.`;
        },
      });
    }

    button.addEventListener("click", dropProbes);
    dropProbes();
  }

  initThrow();
  initParachute();
})();
