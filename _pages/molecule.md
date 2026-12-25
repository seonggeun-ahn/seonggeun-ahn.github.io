---
layout: page
title: Molecule
permalink: /molecule/
nav: true
nav_order: 2
---

<p class="page-intro lang-en" lang="en">
  Particle systems from Boltzmann-sampling benchmarks, evolving with overdamped Langevin dynamics. Drag or swipe to rotate the 3D clusters.
</p>
<p class="page-intro lang-ko" lang="ko">
  볼츠만 분포 샘플링 벤치마크에 쓰이는 입자 시스템을 과감쇠 랑주뱅 동역학으로 움직여 보여줍니다. 3D 클러스터는 드래그하거나 스와이프해서 돌려볼 수 있습니다.
</p>

<div data-molecule>
<div class="playground-controls">
  <div class="pill-switch" role="group" aria-label="System">
    <button type="button" class="pill-switch-button" data-molecule-system="dw4" aria-pressed="true">DW4</button>
    <button type="button" class="pill-switch-button" data-molecule-system="lj13" aria-pressed="false">LJ13</button>
    <button type="button" class="pill-switch-button" data-molecule-system="lj55" aria-pressed="false">LJ55</button>
  </div>
</div>

<div class="playground-stage" data-playground="molecule"></div>

<div class="playground-controls">
  <label class="playground-range">
    Temperature <span data-molecule-temperature-value>1.00</span>
    <input type="range" min="0" max="3" step="0.03" value="1" data-molecule-temperature>
  </label>
  <button type="button" class="playground-button" data-molecule-reset>Reset</button>
  <button type="button" class="playground-button" data-molecule-scatter>Scatter</button>
</div>

<div class="energy-formula" data-energy-formula="dw4">
  <p class="lang-en" lang="en"><strong>Double well</strong> (DW4): four particles in 2D with a pairwise double-well potential.</p>
  <p class="lang-ko" lang="ko"><strong>이중 우물</strong> (DW4): 2차원의 입자 4개가 쌍마다 이중 우물 퍼텐셜로 상호작용합니다.</p>
  \[ E_{\mathrm{DW}}(x) = \sum_{i<j} \left[ b \, (d_{ij} - d_0)^2 + c \, (d_{ij} - d_0)^4 \right], \qquad b = -4,\; c = 0.9,\; d_0 = 4 \]
  <p class="lang-en" lang="en">Each pair prefers \(d_{ij} \approx 2.51\) or \(d_{ij} \approx 5.49\).</p>
  <p class="lang-ko" lang="ko">각 쌍은 \(d_{ij} \approx 2.51\) 또는 \(d_{ij} \approx 5.49\)를 선호합니다.</p>
</div>

<div class="energy-formula" data-energy-formula="lj13 lj55" hidden>
  <p class="lang-en" lang="en"><strong>Lennard-Jones</strong> (LJ13, LJ55): particles in 3D, with \(r_m = 1\) and \(\varepsilon = 1\).</p>
  <p class="lang-ko" lang="ko"><strong>레너드-존스</strong> (LJ13, LJ55): 3차원 입자계이며 \(r_m = 1\), \(\varepsilon = 1\)입니다.</p>
  \[ E_{\mathrm{LJ}}(x) = \sum_{i<j} \left[ \left( \frac{r_m}{r_{ij}} \right)^{12} - 2 \left( \frac{r_m}{r_{ij}} \right)^{6} \right] \]
  <p class="lang-en" lang="en">Global minima: \(E = -44.33\) for LJ13 (icosahedron) and \(E = -279.25\) for LJ55 (Mackay icosahedron).</p>
  <p class="lang-ko" lang="ko">전역 최솟값: LJ13은 \(E = -44.33\)(정이십면체), LJ55는 \(E = -279.25\)(Mackay 정이십면체)입니다.</p>
</div>

</div>

<div class="playground-notes lang-en" lang="en">
  <h3>Energy panel</h3>
  <p>
    The shaded profile is the distribution of sampled energies at the current temperature. Every two thirds of a second the current
    sample is quenched to its nearest local minimum, and that minimum is added as a tick on the trunk (longer ticks are visited more often).
    The marker is the current energy and the dashed line is the known global minimum. Raise the temperature or press <strong>Scatter</strong>
    to see more minima appear. The picture is inspired by disconnectivity graphs of Lennard-Jones clusters
    (<a href="https://doye.chem.ox.ac.uk/research/forest/LJ.html">Doye, Miller &amp; Wales, 1999</a>); barriers between minima are not computed here.
  </p>

  <h3>Drawing</h3>
  <p>
    LJ13 lines join neighbors closer than about \(1.4\). For LJ55 only the outer shell is drawn, with back edges faded, so the faceted
    icosahedron stays readable; the 13 inner atoms appear as faint dots. In DW4, solid lines are pairs in the short well and faint lines pairs in
    the long well.
  </p>

  <h3>Dynamics</h3>
  <p>Samples follow overdamped Langevin dynamics, whose stationary distribution is the Boltzmann distribution \(p(x) \propto e^{-E(x)/T}\):</p>
  \[ x_{t+1} = x_t - \epsilon \, \nabla E(x_t) + \sqrt{2 \epsilon T} \, \xi_t, \qquad \xi_t \sim \mathcal{N}(0, I) \]
  <p>
    The center of mass is kept at the origin. <strong>Reset</strong> starts from the global minimum; <strong>Scatter</strong> starts from random
    positions and anneals from a high temperature, which often ends in a local minimum.
  </p>
</div>

<div class="playground-notes lang-ko" lang="ko">
  <h3>에너지 패널</h3>
  <p>
    음영으로 칠한 윤곽은 현재 온도에서 샘플링된 에너지의 분포입니다. 약 0.7초마다 현재 샘플을 가장 가까운 국소 최솟값으로 이완(quench)하고,
    찾은 최솟값을 줄기 위의 가지로 표시합니다(자주 방문한 최솟값일수록 가지가 길어집니다). 가로 마커는 현재 에너지, 점선은 알려진 전역
    최솟값입니다. 온도를 올리거나 <strong>Scatter</strong>를 누르면 더 많은 최솟값이 나타납니다. 이 그림은 레너드-존스 클러스터의
    disconnectivity graph(<a href="https://doye.chem.ox.ac.uk/research/forest/LJ.html">Doye, Miller &amp; Wales, 1999</a>)에서 영감을
    받았으며, 최솟값 사이의 에너지 장벽은 계산하지 않습니다.
  </p>

  <h3>표현 방식</h3>
  <p>
    LJ13에서는 거리가 약 \(1.4\)보다 가까운 이웃끼리 선으로 잇습니다. LJ55는 바깥 껍질만 그리고 뒤쪽 선은 흐리게 처리해 면으로 이뤄진
    정이십면체가 잘 보이도록 했으며, 안쪽 13개 원자는 흐린 점으로 보입니다. DW4에서 진한 선은 짧은 우물에 있는 쌍, 흐린 선은 긴 우물에 있는
    쌍입니다.
  </p>

  <h3>동역학</h3>
  <p>샘플은 과감쇠 랑주뱅 동역학을 따르며, 그 정상 분포는 볼츠만 분포 \(p(x) \propto e^{-E(x)/T}\)입니다.</p>
  \[ x_{t+1} = x_t - \epsilon \, \nabla E(x_t) + \sqrt{2 \epsilon T} \, \xi_t, \qquad \xi_t \sim \mathcal{N}(0, I) \]
  <p>
    질량 중심은 원점에 고정합니다. <strong>Reset</strong>은 전역 최솟값에서 시작하고, <strong>Scatter</strong>는 무작위 위치에서 높은 온도로
    시작해 천천히 식히는데, 국소 최솟값에서 멈추는 경우가 많습니다.
  </p>
</div>

<script defer src="{{ '/assets/js/playground/molecule.js' | relative_url | bust_file_cache }}"></script>
