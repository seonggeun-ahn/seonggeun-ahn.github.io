// Particle systems used as Boltzmann-sampling benchmarks, drawn as SVG wireframes.
//   LJ13, LJ55: Lennard-Jones clusters in 3D, E = sum_{i<j} (1/r)^12 - 2 (1/r)^6
//   DW4: 4 particles in 2D with a pairwise double well,
//        E = sum_{i<j} b (d - d0)^2 + c (d - d0)^4  with b = -4, c = 0.9, d0 = 4
// Systems evolve with overdamped Langevin dynamics, x <- x - eps * grad E + sqrt(2 eps T) * noise,
// with the center of mass pinned at the origin. Drag or swipe to rotate the 3D systems.
//
// The energy panel beside the model shows, on one energy axis:
//   - the distribution of sampled energies at the current temperature (bars),
//   - local minima found by periodically quenching the current sample (ticks on a trunk,
//     in the spirit of a disconnectivity graph, without the barrier connections),
//   - the current energy (marker) and the known global minimum (dashed line).
(function () {
  var SVG_NS = "http://www.w3.org/2000/svg";
  var PHI = (1 + Math.sqrt(5)) / 2;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function gauss() {
    var u = 1 - Math.random();
    var v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function dist(a, b) {
    var dx = a[0] - b[0];
    var dy = a[1] - b[1];
    var dz = a[2] - b[2];
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  function copyPoints(points) {
    return points.map(function (p) {
      return p.slice();
    });
  }

  function svgEl(tag, attrs, parent) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }

  // Random positions inside a ball (or disc when dims = 2), at least minDist apart.
  function randomCloud(n, radius, minDist, dims) {
    var pts = [];
    var tries = 0;
    while (pts.length < n && tries < 100000) {
      tries++;
      var p = [(Math.random() * 2 - 1) * radius, (Math.random() * 2 - 1) * radius, dims === 3 ? (Math.random() * 2 - 1) * radius : 0];
      if (Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]) > radius) continue;
      var ok = pts.every(function (q) {
        return dist(p, q) >= minDist;
      });
      if (ok) pts.push(p);
    }
    return pts;
  }

  // ---------------------------------------------------------------------------
  // Structures
  // ---------------------------------------------------------------------------

  function icosahedronVertices(edge) {
    var v = [];
    [-1, 1].forEach(function (a) {
      [-1, 1].forEach(function (b) {
        v.push([0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]);
      });
    });
    var k = edge / 2; // the raw vertices have edge length 2
    return v.map(function (p) {
      return [p[0] * k, p[1] * k, p[2] * k];
    });
  }

  // LJ13 global minimum: a centered icosahedron.
  function icosahedron13() {
    return [[0, 0, 0]].concat(icosahedronVertices(1.05));
  }

  // LJ55 global minimum: two-shell Mackay icosahedron (center, 12, then 12 vertices + 30 edge midpoints).
  function mackay55() {
    var inner = icosahedronVertices(1.05);
    var outer = icosahedronVertices(2.1);
    var mids = [];
    for (var i = 0; i < outer.length; i++) {
      for (var j = i + 1; j < outer.length; j++) {
        if (Math.abs(dist(outer[i], outer[j]) - 2.1) < 1e-6) {
          mids.push([(outer[i][0] + outer[j][0]) / 2, (outer[i][1] + outer[j][1]) / 2, (outer[i][2] + outer[j][2]) / 2]);
        }
      }
    }
    return [[0, 0, 0]].concat(inner, outer, mids);
  }

  // ---------------------------------------------------------------------------
  // Potentials and dynamics
  // ---------------------------------------------------------------------------

  // Neighbor lines fade out between 1.15 and 1.4 instead of switching on and off at a cutoff.
  function ljBondWeight(d) {
    return Math.max(0, Math.min(1, (1.4 - d) / 0.25));
  }

  // Lennard-Jones pair term with r_m = 1, epsilon = 1: V(r) = r^-12 - 2 r^-6, minimum -1 at r = 1.
  function ljPair(r) {
    var inv6 = 1 / Math.pow(r, 6);
    return { e: inv6 * inv6 - 2 * inv6, de: (-12 * inv6 * inv6 + 12 * inv6) / r };
  }

  // DW4 pair term: b u^2 + c u^4 with u = d - d0.
  var DW = { b: -4, c: 0.9, d0: 4 };
  function dwPair(d) {
    var u = d - DW.d0;
    return { e: DW.b * u * u + DW.c * u * u * u * u, de: 2 * DW.b * u + 4 * DW.c * u * u * u };
  }

  var SYSTEMS = {
    lj13: {
      dims: 3,
      init: function () {
        return randomCloud(13, 1.7, 0.9, 3);
      },
      minimum: icosahedron13,
      pair: ljPair,
      bond: ljBondWeight,
      eps: 0.002,
      steps: 6,
      maxMove: 0.05,
      temperature: 0.05,
      anneal: { from: 0.35, frames: 900 },
      wall: 2.2,
      tMax: 0.5,
      hot: 0.3, // highest temperature rubbing reaches: melts visibly but still re-forms the icosahedron
      globalMin: -44.3268,
      axis: { min: -45, max: -33, step: 2 },
    },
    lj55: {
      dims: 3,
      init: function () {
        return randomCloud(55, 2.9, 0.9, 3);
      },
      minimum: mackay55,
      pair: ljPair,
      bond: ljBondWeight,
      surface: true, // draw only the outer shell's bonds; the full network is too dense to read
      eps: 0.001,
      steps: 8,
      maxMove: 0.05,
      temperature: 0.05,
      anneal: { from: 0.35, frames: 1800 },
      wall: 3.6,
      tMax: 0.5,
      hot: 0.4,
      globalMin: -279.248,
      axis: { min: -280, max: -250, step: 5 },
    },
    dw4: {
      dims: 2,
      init: function () {
        return randomCloud(4, 4, 1.5, 2);
      },
      pair: dwPair,
      bond: function () {
        return 1;
      },
      eps: 0.004,
      steps: 1,
      maxMove: 0.08,
      temperature: 1,
      tMax: 3,
      hot: 3,
      axis: { min: -28, max: -8, step: 4 },
    },
  };

  // Energy and gradient of a configuration.
  function forces(points, sys) {
    var n = points.length;
    var grad = [];
    var energy = 0;
    for (var i = 0; i < n; i++) grad.push([0, 0, 0]);
    for (var a = 0; a < n; a++) {
      for (var b = a + 1; b < n; b++) {
        var dx = points[a][0] - points[b][0];
        var dy = points[a][1] - points[b][1];
        var dz = points[a][2] - points[b][2];
        var d = Math.max(1e-3, Math.sqrt(dx * dx + dy * dy + dz * dz));
        var p = sys.pair(d);
        energy += p.e;
        var k = p.de / d;
        grad[a][0] += k * dx;
        grad[a][1] += k * dy;
        grad[a][2] += k * dz;
        grad[b][0] -= k * dx;
        grad[b][1] -= k * dy;
        grad[b][2] -= k * dz;
      }
    }
    return { energy: energy, grad: grad };
  }

  // One overdamped Langevin step in place; returns the energy before the step.
  // With T = 0 this is plain gradient descent.
  function langevinStep(points, sys, eps, T) {
    var f = forces(points, sys);
    var n = points.length;
    var dims = sys.dims;
    var noise = Math.sqrt(2 * eps * T);
    var com = [0, 0, 0];
    for (var m = 0; m < n; m++) {
      for (var c = 0; c < dims; c++) {
        // Clip only the drift so close encounters stay stable while the noise keeps the right temperature.
        var drift = Math.max(-sys.maxMove, Math.min(sys.maxMove, -eps * f.grad[m][c]));
        points[m][c] += drift + (T > 0 ? noise * gauss() : 0);
        com[c] += points[m][c] / n;
      }
    }
    for (var q = 0; q < n; q++) {
      for (var cc = 0; cc < dims; cc++) points[q][cc] -= com[cc];
      if (sys.wall) {
        // Hard spherical wall so hot clusters cannot evaporate.
        var r = Math.sqrt(points[q][0] * points[q][0] + points[q][1] * points[q][1] + points[q][2] * points[q][2]);
        if (r > sys.wall) for (var w = 0; w < dims; w++) points[q][w] *= sys.wall / r;
      }
    }
    return f.energy;
  }

  // Gradient descent to the nearest local minimum; returns its energy.
  function quench(points, sys, eps, maxSteps) {
    var last = Infinity;
    for (var s = 0; s < maxSteps; s++) {
      var e = langevinStep(points, sys, eps, 0);
      if (Math.abs(last - e) < 1e-7) break;
      last = e;
    }
    return forces(points, sys).energy;
  }

  var INTRO_HEAT = 0.6;
  var COOLING = 0.992; // heat kept per frame (half-life about 1.5 s)
  var RUB_GAIN = 0.0025; // heat per pixel of pointer travel

  // ---------------------------------------------------------------------------
  // One viewer per [data-molecule] scope. Tabs, slider and buttons are looked up inside
  // the scope; [data-molecule-compact] drops the energy panel for a small inline widget.
  // ---------------------------------------------------------------------------

  function mount(scope) {
    var root = scope.querySelector("[data-playground='molecule']");
    if (!root) return;
    var compact = scope.hasAttribute("data-molecule-compact");
    var fixedSystem = scope.getAttribute("data-molecule-system"); // a single system, no tabs

    var layout = document.createElement("div");
    layout.className = compact ? "molecule-layout is-compact" : "molecule-layout";
    root.appendChild(layout);

    var size = 420;
    var svg = svgEl("svg", {
      viewBox: "0 0 " + size + " " + size,
      class: "molecule-svg",
      role: "img",
      "aria-label": "Particle system wireframe. Drag to rotate.",
    });
    // The model sits in its own box with a caption underneath ("3D · 13 particles").
    var view3 = document.createElement("figure");
    view3.className = "molecule-view";
    view3.appendChild(svg);
    layout.appendChild(view3);
    var dimTag = null;
    if (!compact) {
      dimTag = document.createElement("figcaption");
      dimTag.className = "molecule-dim";
      view3.appendChild(dimTag);
    }
    var bondLayer = svgEl("g", {}, svg);
    var atomLayer = svgEl("g", {}, svg);

    var bondPool = [];
    var atomPool = [];
    function poolEl(pool, layer, tag, n) {
      while (pool.length < n) pool.push(svgEl(tag, {}, layer));
      for (var i = 0; i < pool.length; i++) pool[i].style.display = i < n ? "" : "none";
    }

    // ---------------------------------------------------------------------------
    // Energy panel
    // ---------------------------------------------------------------------------

    var PANEL = { w: 220, h: 420, top: 40, bottom: 20, axisX: 46, histW: 70, trunkX: 150 };
    var BINS = 60;
    var panel = svgEl("svg", {
      viewBox: "0 0 " + PANEL.w + " " + PANEL.h,
      class: "energy-panel",
      role: "img",
      "aria-label": "Energy axis with the sampled energy distribution and local minima found by quenching.",
    });
    if (!compact) layout.appendChild(panel);
    var axisLayer = svgEl("g", {}, panel);
    var histPath = svgEl("path", { class: "energy-hist" }, panel);
    var trunk = svgEl("line", { class: "energy-trunk" }, panel);
    var leafLayer = svgEl("g", {}, panel);
    var refLine = svgEl("line", { class: "energy-ref" }, panel);
    var refText = svgEl("text", { class: "energy-ref-label", "text-anchor": "end" }, panel);
    var markerLine = svgEl("line", { class: "energy-marker" }, panel);
    var markerDot = svgEl("circle", { class: "energy-marker-dot", r: 3.5 }, panel);
    var headText = svgEl("text", { class: "energy-head", x: PANEL.axisX, y: 13 }, panel);
    var subText = svgEl("text", { class: "energy-tick", x: PANEL.axisX, y: 27 }, panel);
    var leafPool = [];

    var hist = new Float64Array(BINS);
    var minima = {}; // key -> { e, count }
    var lastQuench = null;

    function energyToY(e) {
      var a = system.axis;
      var t = (e - a.min) / (a.max - a.min);
      t = Math.max(0, Math.min(1, t));
      return PANEL.h - PANEL.bottom - t * (PANEL.h - PANEL.top - PANEL.bottom);
    }

    function drawAxis() {
      while (axisLayer.firstChild) axisLayer.removeChild(axisLayer.firstChild);
      var a = system.axis;
      svgEl("line", { class: "energy-axis", x1: PANEL.axisX, x2: PANEL.axisX, y1: PANEL.top, y2: PANEL.h - PANEL.bottom }, axisLayer);
      for (var e = a.min; e <= a.max + 1e-9; e += a.step) {
        var y = energyToY(e);
        svgEl("line", { class: "energy-axis", x1: PANEL.axisX - 4, x2: PANEL.axisX, y1: y, y2: y }, axisLayer);
        var label = svgEl("text", { class: "energy-tick", x: PANEL.axisX - 7, y: y + 3.5, "text-anchor": "end" }, axisLayer);
        label.textContent = e.toFixed(0);
      }
      var title = svgEl(
        "text",
        { class: "energy-tick", x: 10, y: PANEL.h / 2, transform: "rotate(-90 10 " + PANEL.h / 2 + ")", "text-anchor": "middle" },
        axisLayer
      );
      title.textContent = "Energy";

      if (system.globalMin !== undefined) {
        var gy = energyToY(system.globalMin);
        refLine.setAttribute("x1", PANEL.axisX);
        refLine.setAttribute("x2", PANEL.w - 4);
        refLine.setAttribute("y1", gy);
        refLine.setAttribute("y2", gy);
        refText.setAttribute("x", PANEL.w - 4);
        refText.setAttribute("y", gy + 13);
        refText.textContent = "global min " + system.globalMin.toFixed(2);
        refLine.style.display = "";
        refText.style.display = "";
      } else {
        refLine.style.display = "none";
        refText.style.display = "none";
      }
    }

    function resetPanel() {
      if (compact) return;
      hist.fill(0);
      minima = {};
      lastQuench = null;
      drawAxis();
    }

    function recordEnergy(e) {
      for (var i = 0; i < BINS; i++) hist[i] *= 0.996; // forget slowly so the bars follow the temperature
      var a = system.axis;
      var t = (e - a.min) / (a.max - a.min);
      if (t >= 0 && t < 1) hist[Math.floor(t * BINS)] += 1;
    }

    function recordMinimum(e) {
      var key = e.toFixed(2);
      if (!minima[key]) minima[key] = { e: e, count: 0 };
      minima[key].count++;
      lastQuench = minima[key];
    }

    function drawPanel(currentEnergy) {
      if (compact) return;
      // Distribution of sampled energies, as a smooth outline growing right from the axis.
      var smooth = new Float64Array(BINS);
      var kernel = [1, 4, 6, 4, 1];
      for (var i = 0; i < BINS; i++) {
        for (var k = -2; k <= 2; k++) {
          var j = i + k;
          if (j >= 0 && j < BINS) smooth[i] += (hist[j] * kernel[k + 2]) / 16;
        }
      }
      var peak = 0;
      for (var p = 0; p < BINS; p++) peak = Math.max(peak, smooth[p]);
      var d = "M" + PANEL.axisX + "," + energyToY(system.axis.min);
      for (var b = 0; b < BINS; b++) {
        var eMid = system.axis.min + ((b + 0.5) / BINS) * (system.axis.max - system.axis.min);
        var x = PANEL.axisX + (peak > 0 ? (smooth[b] / peak) * PANEL.histW : 0);
        d += " L" + x.toFixed(1) + "," + energyToY(eMid).toFixed(1);
      }
      d += " L" + PANEL.axisX + "," + energyToY(system.axis.max) + " Z";
      histPath.setAttribute("d", d);

      // Minima found by quenching: leaves on a trunk, longer for minima visited more often.
      var list = Object.keys(minima).map(function (k) {
        return minima[k];
      });
      poolEl(leafPool, leafLayer, "line", list.length);
      var lowest = Infinity;
      list.forEach(function (m, k) {
        lowest = Math.min(lowest, m.e);
        var y = energyToY(m.e);
        var len = 6 + Math.min(40, 6 * Math.log2(1 + m.count));
        var el = leafPool[k];
        el.setAttribute("x1", PANEL.trunkX - len / 2);
        el.setAttribute("x2", PANEL.trunkX + len / 2);
        el.setAttribute("y1", y);
        el.setAttribute("y2", y);
        el.setAttribute("class", m === lastQuench ? "energy-leaf is-latest" : "energy-leaf");
      });
      if (list.length) {
        trunk.style.display = "";
        trunk.setAttribute("x1", PANEL.trunkX);
        trunk.setAttribute("x2", PANEL.trunkX);
        trunk.setAttribute("y1", PANEL.top);
        trunk.setAttribute("y2", energyToY(lowest));
      } else {
        trunk.style.display = "none";
      }

      var y = energyToY(currentEnergy);
      markerLine.setAttribute("x1", PANEL.axisX);
      markerLine.setAttribute("x2", PANEL.w - 4);
      markerLine.setAttribute("y1", y);
      markerLine.setAttribute("y2", y);
      markerDot.setAttribute("cx", PANEL.axisX);
      markerDot.setAttribute("cy", y);
      headText.textContent = "E = " + currentEnergy.toFixed(2);
      subText.textContent = list.length + (list.length === 1 ? " minimum" : " minima") + " found";
    }

    // ---------------------------------------------------------------------------
    // State and loop
    // ---------------------------------------------------------------------------

    var tempInput = scope.querySelector("[data-molecule-temperature]");
    var tempLabel = scope.querySelector("[data-molecule-temperature-value]");

    var system;
    var pos;
    var view; // what is drawn: eases toward pos so thermal jitter reads as gentle motion
    var shownEnergy = null;
    var SMOOTH = 0.08;
    var QUENCH_EVERY = 40; // frames
    var temperature = 0;
    var annealFrame = -1; // >= 0 while cooling toward the system's target temperature
    var scale = 40;
    var rotX = -0.35;
    var rotY = 0.5;
    var velX = 0;
    var velY = 0;
    var AUTO_SPIN = reduceMotion ? 0 : 0.0025;
    var dragging = false;

    // Compact viewers have no slider: rubbing the pointer over them builds up heat in [0, 1],
    // which raises the temperature toward system.hot and then cools off on its own.
    var heat = compact && !reduceMotion ? INTRO_HEAT : 0; // start warm, then settle
    var lastRub = null;
    var last = null;

    // Start from the known global minimum (relaxed by gradient descent) unless asked to scatter.
    function select(name, scatter) {
      system = SYSTEMS[name];
      var fromMinimum = system.minimum && !scatter;
      pos = fromMinimum ? system.minimum() : system.init();
      if (fromMinimum) quench(pos, system, 0.0005, 4000); // small steps settle exactly
      view = copyPoints(pos);
      shownEnergy = null;
      if (system.dims === 2) {
        rotX = 0;
        rotY = 0;
        velX = 0;
        velY = 0;
      }
      scale = targetScale();
      temperature = system.temperature || 0;
      annealFrame = system.anneal && scatter && !reduceMotion ? 0 : -1;
      if (annealFrame === 0) temperature = system.anneal.from;
      if (tempInput) {
        tempInput.max = system.tMax || 1;
        tempInput.step = (system.tMax || 1) / 100;
        tempInput.value = temperature;
        if (tempLabel) tempLabel.textContent = temperature.toFixed(2);
      }
      resetPanel();
      updateFormula();
      if (dimTag) {
        var n = pos.length;
        dimTag.innerHTML =
          '<span class="lang-en" lang="en">' +
          system.dims +
          "D · " +
          n +
          " particles</span>" +
          '<span class="lang-ko" lang="ko">' +
          system.dims +
          "D · 입자 " +
          n +
          "개</span>";
      }
    }

    // Only the energy function of the selected system is shown.
    var formulaBlocks = scope.querySelectorAll("[data-energy-formula]");
    function updateFormula() {
      var name = activeSystem();
      formulaBlocks.forEach(function (el) {
        el.hidden = el.dataset.energyFormula.split(" ").indexOf(name) === -1;
      });
    }

    function targetScale() {
      var r = 0;
      pos.forEach(function (p) {
        r = Math.max(r, Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]));
      });
      return (size * (compact ? 0.46 : 0.4)) / Math.max(r, 1); // compact viewers fill more of their box
    }

    function project(v) {
      var cy = Math.cos(rotY),
        sy = Math.sin(rotY),
        cx = Math.cos(rotX),
        sx = Math.sin(rotX);
      var x = v[0] * cy + v[2] * sy;
      var z = -v[0] * sy + v[2] * cy;
      var y = v[1] * cx - z * sx;
      z = v[1] * sx + z * cx;
      var depth = Math.max(-1, Math.min(1, (z * scale) / (size * 0.4)));
      var perspective = 1 / (1 - depth * 0.12);
      return { x: size / 2 + x * scale * perspective, y: size / 2 + y * scale * perspective, depth: depth };
    }

    // How much each atom belongs to the outer shell (0 inside, 1 on the surface), as a smooth
    // function of its distance from the center so atoms do not flicker between the two.
    function surfaceWeights() {
      var radii = view.map(function (p) {
        return Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]);
      });
      var maxR = Math.max.apply(null, radii);
      return radii.map(function (r) {
        return Math.max(0, Math.min(1, (r / maxR - 0.62) / 0.15));
      });
    }

    function render() {
      var pts = view.map(project);
      var shell = system.surface ? surfaceWeights() : null;
      var bonds = [];
      for (var i = 0; i < view.length; i++) {
        for (var j = i + 1; j < view.length; j++) {
          var w = system.bond(dist(view[i], view[j]));
          if (shell) w *= shell[i] * shell[j];
          if (w > 0.01) bonds.push([i, j, w]);
        }
      }

      poolEl(bondPool, bondLayer, "line", bonds.length);
      bonds.forEach(function (b, k) {
        var p1 = pts[b[0]];
        var p2 = pts[b[1]];
        var el = bondPool[k];
        el.setAttribute("x1", p1.x.toFixed(2));
        el.setAttribute("y1", p1.y.toFixed(2));
        el.setAttribute("x2", p2.x.toFixed(2));
        el.setAttribute("y2", p2.y.toFixed(2));
        var opacity;
        if (system.dims === 2) {
          // DW4: pairs near the short well (d ~ 2.5) solid, near the long well (d ~ 5.5) faint, blended in between.
          var t = Math.max(0, Math.min(1, (dist(view[b[0]], view[b[1]]) - 3) / 2));
          opacity = 0.85 - 0.65 * t;
        } else if (shell) {
          // Shell only: front edges clear, back edges nearly gone, so the faceted surface reads at a glance.
          var front = ((p1.depth + p2.depth) / 2 + 1) / 2;
          opacity = (0.06 + 0.8 * front * front) * b[2];
        } else {
          opacity = (0.25 + ((p1.depth + p2.depth) / 2 + 1) * 0.35) * (b[2] === undefined ? 1 : b[2]);
        }
        el.setAttribute("stroke-opacity", opacity.toFixed(2));
      });

      var radius = (system.dims === 2 ? 7 : system === SYSTEMS.lj55 ? 3.2 : 6) * (compact ? 1.4 : 1); // keep atoms visible when small
      poolEl(atomPool, atomLayer, "circle", pts.length);
      pts.forEach(function (p, k) {
        var el = atomPool[k];
        el.setAttribute("cx", p.x.toFixed(2));
        el.setAttribute("cy", p.y.toFixed(2));
        var inner = shell ? 0.3 + 0.7 * shell[k] : 1; // inner atoms drawn small and faint
        el.setAttribute("r", (radius * (0.8 + (p.depth + 1) * 0.2) * (shell ? 0.6 + 0.4 * shell[k] : 1)).toFixed(2));
        el.setAttribute("fill-opacity", ((0.35 + (p.depth + 1) * 0.325) * inner).toFixed(2));
      });
    }

    function anneal() {
      if (annealFrame < 0) return;
      var t = Math.min(1, annealFrame / system.anneal.frames);
      // Geometric cooling from anneal.from to the target temperature.
      temperature = system.anneal.from * Math.pow(system.temperature / system.anneal.from, t);
      if (tempInput) tempInput.value = temperature;
      if (tempLabel) tempLabel.textContent = temperature.toFixed(2);
      annealFrame = t >= 1 ? -1 : annealFrame + 1;
    }

    // Skip the work while the viewer is scrolled out of sight.
    var visible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      }).observe(root);
    }

    var frame = 0;
    function tick() {
      if (!visible) {
        requestAnimationFrame(tick);
        return;
      }
      anneal();
      if (compact) {
        temperature = system.temperature + (system.hot - system.temperature) * heat;
        heat *= COOLING;
        // Lines blush toward the heat color while warm and fade back to the text color as they cool.
        var tint = Math.round(Math.min(1, heat * 1.4) * 100);
        svg.style.color = tint > 0 ? "color-mix(in srgb, var(--heat-color) " + tint + "%, var(--global-text-color))" : "";
      }
      var e;
      for (var s = 0; s < system.steps; s++) e = langevinStep(pos, system, system.eps, temperature);
      recordEnergy(e);
      shownEnergy = shownEnergy === null ? e : shownEnergy + (e - shownEnergy) * 0.1;
      if (!compact && frame % QUENCH_EVERY === 0) recordMinimum(quench(copyPoints(pos), system, system.eps, 800));
      drawPanel(shownEnergy);
      for (var i = 0; i < view.length; i++) for (var c = 0; c < 3; c++) view[i][c] += (pos[i][c] - view[i][c]) * SMOOTH;
      if (system.dims === 3 && !dragging) {
        rotX += velX;
        rotY += velY;
        velX *= 0.95;
        velY = velY * 0.95 + AUTO_SPIN * 0.05;
      }
      scale += (targetScale() - scale) * 0.03; // ease the zoom as the cluster forms
      render();
      frame++;
      requestAnimationFrame(tick);
    }

    // ---------------------------------------------------------------------------
    // Controls
    // ---------------------------------------------------------------------------

    svg.addEventListener("pointerdown", function (e) {
      if (system.dims !== 3) return;
      dragging = true;
      last = { x: e.clientX, y: e.clientY };
      svg.setPointerCapture(e.pointerId);
    });
    // Rub to heat: pointer travel over the model (hovering with a mouse, or a touch drag).
    if (compact) {
      svg.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse" && !e.buttons) return; // touch counts only while pressed
        if (lastRub) heat = Math.min(1, heat + Math.hypot(e.clientX - lastRub.x, e.clientY - lastRub.y) * RUB_GAIN);
        lastRub = { x: e.clientX, y: e.clientY };
      });
      svg.addEventListener("pointerleave", function () {
        lastRub = null;
      });
    }

    svg.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - last.x;
      var dy = e.clientY - last.y;
      rotY += dx * 0.01;
      rotX += dy * 0.01;
      velY = dx * 0.01;
      velX = dy * 0.01;
      last = { x: e.clientX, y: e.clientY };
    });
    function release() {
      dragging = false;
    }
    svg.addEventListener("pointerup", release);
    svg.addEventListener("pointercancel", release);

    var tabs = scope.querySelectorAll("[data-molecule-system]");
    tabs.forEach(function (b) {
      b.addEventListener("click", function () {
        tabs.forEach(function (o) {
          o.setAttribute("aria-pressed", o === b ? "true" : "false");
        });
        select(b.dataset.moleculeSystem, false);
        if (history.replaceState) history.replaceState(null, "", "#" + b.dataset.moleculeSystem); // shareable link
      });
    });

    // A link like /molecule/#lj13 opens with that system selected.
    var wanted = (location.hash || "").slice(1);
    if (!fixedSystem && SYSTEMS[wanted]) {
      tabs.forEach(function (o) {
        o.setAttribute("aria-pressed", o.dataset.moleculeSystem === wanted ? "true" : "false");
      });
    }
    if (tempInput) {
      tempInput.addEventListener("input", function () {
        annealFrame = -1; // a manual change takes over from the cooling schedule
        temperature = parseFloat(tempInput.value);
        if (tempLabel) tempLabel.textContent = temperature.toFixed(2);
      });
    }
    function activeSystem() {
      if (fixedSystem) return fixedSystem;
      var active = scope.querySelector("[data-molecule-system][aria-pressed='true']");
      return active ? active.dataset.moleculeSystem : "dw4";
    }
    var resetButton = scope.querySelector("[data-molecule-reset]");
    if (resetButton) {
      resetButton.addEventListener("click", function () {
        select(activeSystem(), false);
      });
    }
    var scatterButton = scope.querySelector("[data-molecule-scatter]");
    if (scatterButton) {
      scatterButton.addEventListener("click", function () {
        select(activeSystem(), true);
      });
    }

    select(activeSystem(), false);
    requestAnimationFrame(tick);
  }

  document.querySelectorAll("[data-molecule]").forEach(mount);
})();
