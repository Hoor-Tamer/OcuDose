
// =========================================================================
// REFINED TAB 1 STORY SYSTEM: FIXED MOHSEN, DRAWERS, REAL GRAPHS & DYNAMIC COLOR SCROLL
// =========================================================================

var currentTheme = document.documentElement.getAttribute('data-theme') || 'light';

function toggleTheme() {
  currentTheme = currentTheme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', currentTheme);

  const isDark = (currentTheme === 'dark');
  const themeButton = document.querySelector('.mode-toggle');
  if (themeButton) {
    const nextMode = isDark ? 'light' : 'dark';
    themeButton.setAttribute('aria-label', `Switch to ${nextMode} mode`);
    themeButton.setAttribute('title', `Switch to ${nextMode} mode`);
  }

  redrawAllStoryCanvases();
  if (typeof activeTab !== 'undefined' && activeTab === 'simulator' && typeof renderSimFrame === 'function') {
    renderSimFrame();
  }
}

let mohsenView = 'amd';
let focusMode = 'macula';
let amslerFluid = 320;
let octMode = 'leak';
let patientHighlight = 'mohsen';
let graphPatient = 'mohsen';

function setMohsenView(v) {
  mohsenView = v;
  const bAmd = document.getElementById('btnMohsenAMD');
  const bNorm = document.getElementById('btnMohsenNormal');
  if (bAmd) bAmd.classList.toggle('active', v === 'amd');
  if (bNorm) bNorm.classList.toggle('active', v === 'normal');
  drawMohsenMorning();
}

function setFocusMode(f) {
  focusMode = f;
  const bMac = document.getElementById('btnFocusMac');
  const bPer = document.getElementById('btnFocusPeriph');
  if (bMac) bMac.classList.toggle('active', f === 'macula');
  if (bPer) bPer.classList.toggle('active', f === 'periph');
  drawBullseye();
}

function updateAmslerSlider(value) {
  const parsed = Number(value);
  amslerFluid = Number.isFinite(parsed) ? Math.max(0, Math.min(600, parsed)) : 0;
  const readout = document.getElementById('amslerReadout');
  if (readout) {
    const description = amslerFluid === 0 ? 'No Fluid' : amslerFluid < 150 ? 'Mild Elevation' : 'Active Blister';
    readout.textContent = `${Math.round(amslerFluid)} ?m (${description})`;
  }
  drawAmsler();
}

function drawMohsenMorning() {
  const cvs = document.getElementById('canvasMohsenMorning');
  if (!cvs) return;
  const ctx = cvs.getContext('2d');
  const w = cvs.width, h = cvs.height;
  const isDark = (currentTheme === 'dark');
  const tableY = h - 170;

  // === BACKGROUND ===
  ctx.fillStyle = isDark ? '#25141C' : '#FFF6EB';
  ctx.fillRect(0, 0, w, h);

  // Window frame (top-left)
  ctx.strokeStyle = isDark ? '#233833' : '#D5E2DC';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 30, 100, 130);
  ctx.beginPath();
  ctx.moveTo(78, 30); ctx.lineTo(78, 160);
  ctx.moveTo(28, 95); ctx.lineTo(128, 95);
  ctx.stroke();

  // Table line
  ctx.strokeStyle = isDark ? '#2D3E3B' : '#D6C9B6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, tableY); ctx.lineTo(380, tableY);
  ctx.stroke();

  // Tea cup
  ctx.fillStyle = isDark ? '#1E3330' : '#FFFFFF';
  ctx.strokeStyle = isDark ? '#3E6660' : '#ADA19A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(260, tableY - 20);
  ctx.quadraticCurveTo(256, tableY, 264, tableY);
  ctx.quadraticCurveTo(292, tableY, 298, tableY);
  ctx.quadraticCurveTo(306, tableY, 302, tableY - 20);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Cup handle
  ctx.beginPath();
  ctx.arc(302, tableY - 10, 8, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  // Steam lines
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(272, tableY - 28); ctx.quadraticCurveTo(268, tableY - 44, 274, tableY - 58);
  ctx.moveTo(282, tableY - 28); ctx.quadraticCurveTo(284, tableY - 44, 280, tableY - 58);
  ctx.stroke();

  // ======================================================
  // MOHSEN: reference-matched portrait seated at the breakfast table.
  const bodyX = 178;
  const bodyBaseY = tableY;
  const headX = 178;
  const headY = 91;
  const ink = isDark ? '#17342F' : '#28524B';
  const skin = isDark ? '#E9AD98' : '#F4B6A0';
  // Restore the teal jacket around a light-blue button-up shirt.
  ctx.fillStyle = isDark ? '#08677A' : '#0B6878';
  ctx.beginPath();
  ctx.moveTo(96, bodyBaseY); ctx.lineTo(96, 229);
  ctx.quadraticCurveTo(101, 196, 134, 176); ctx.quadraticCurveTo(153, 165, 178, 165);
  ctx.quadraticCurveTo(207, 165, 229, 178); ctx.quadraticCurveTo(269, 199, 278, 229);
  ctx.lineTo(278, bodyBaseY); ctx.closePath(); ctx.fill();
  // Shirt panel and collar sit on top of the jacket.
  ctx.fillStyle = '#CDE0E8'; ctx.fillRect(164, 169, 30, bodyBaseY - 169);
  ctx.fillStyle = '#1C2B2A';
  [207, 226].forEach(y => { ctx.beginPath(); ctx.arc(179, y, 2.1, 0, Math.PI * 2); ctx.fill(); });

  // Simple flat geometric guide: peach head, white side hair, round glasses and moustache.
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.ellipse(128, 85, 17, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(228, 85, 17, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F4B89B';
  // Near-circular face scaled from the supplied reference (about 1:1), seated at the collar.
  ctx.beginPath(); ctx.ellipse(178, 111, 60, 61, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F4B89B';
  ctx.beginPath(); ctx.ellipse(118, 110, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(238, 110, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
  // Eyes and glasses.
  ctx.fillStyle = '#1C2B2A';
  ctx.beginPath(); ctx.arc(158, 102, 4.8, 0, Math.PI * 2); ctx.arc(198, 102, 4.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1C2B2A'; ctx.lineWidth = 3.1;
  ctx.beginPath();
  ctx.moveTo(174.5, 102); ctx.arc(158, 102, 16.5, 0, Math.PI * 2);
  ctx.moveTo(214.5, 102); ctx.arc(198, 102, 16.5, 0, Math.PI * 2);
  ctx.moveTo(174.5, 102); ctx.quadraticCurveTo(178, 94, 181.5, 102);
  ctx.moveTo(141.5, 100); ctx.lineTo(130, 96);
  ctx.moveTo(214.5, 100); ctx.lineTo(226, 96);
  ctx.stroke();
  ctx.fillStyle = '#E38A78';
  ctx.beginPath();
  ctx.moveTo(178, 109);
  ctx.quadraticCurveTo(168, 114, 169, 121);
  ctx.quadraticCurveTo(170, 128, 178, 130);
  ctx.quadraticCurveTo(186, 128, 187, 121);
  ctx.quadraticCurveTo(188, 114, 178, 109);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.ellipse(170, 132, 14, 7, -0.15, 0, Math.PI * 2); ctx.ellipse(186, 132, 14, 7, 0.15, 0, Math.PI * 2); ctx.fill();

  // Keep the dashed sight rays outside the face and glasses.
  const eyeX = 244;
  const eyeY = 108;

  // Shared gaze anchor for the newspaper focus rays drawn below.
  // === HAND holding newspaper ===
  const handX = bodyX + 48;
  const handY = bodyBaseY - 20;
  ctx.fillStyle = skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(handX, handY, 14, 10, -0.3, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // === NEWSPAPER ===
  ctx.save();
  ctx.translate(bodyX + 24, bodyBaseY - 100);
  ctx.rotate(0.14);
  ctx.fillStyle = isDark ? '#E8E8E0' : '#FFFFFF';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(0, 0, 70, 100, 4);
  ctx.fill(); ctx.stroke();

  // Header bar
  ctx.fillStyle = '#2A3835';
  ctx.fillRect(6, 10, 58, 9);

  // Text lines
  const lineColors = isDark ? '#8A9C99' : '#B2BFBC';
  ctx.fillStyle = lineColors;
  [26, 34, 42, 50, 58, 66, 74, 82].forEach((ly, i) => {
    ctx.fillRect(6, ly, i % 3 === 2 ? 40 : 58, 3);
  });
  ctx.restore();

  // Dotted line from eye to newspaper field (focus lines)
  ctx.strokeStyle = isDark ? '#3C5852' : '#94AAA4';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(eyeX + 2, eyeY + 3); ctx.lineTo(w - 250, 110);
  ctx.moveTo(eyeX + 2, eyeY + 3); ctx.lineTo(w - 250, h - 110);
  ctx.stroke();
  ctx.setLineDash([]);

  // === RIGHT SIDE: ENLARGED NEWSPAPER FIELD ===
  const px = w - 240, py = 65, pw = 220, ph = h - 130;
  ctx.fillStyle = isDark ? '#162421' : '#FFFFFF';
  ctx.strokeStyle = isDark ? '#2E4742' : '#4A1117';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 12);
  ctx.fill(); ctx.stroke();

  // Header bar
  ctx.fillStyle = isDark ? '#213833' : '#4A1117';
  ctx.beginPath();
  ctx.roundRect(px + 8, py + 10, pw - 16, 22, 5);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(mohsenView === 'amd' ? "MOHSEN'S SIGHT (WET AMD)" : "NORMAL HEALTHY SIGHT", px + pw / 2, py + 24);

  // Text lines with warp effect
  ctx.fillStyle = isDark ? '#7A9A94' : '#7A9490';
  ctx.fillRect(px + 14, py + 42, pw - 28, 10);

  const lineYStarts = [60, 76, 90, 104, 118, 132, 146, 160, 174, 188, 202];
  lineYStarts.forEach(ly => {
    const yPos = py + ly;
    if (mohsenView === 'amd' && ly >= 90 && ly <= 174) {
      ctx.strokeStyle = '#86333B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 14, yPos);
      ctx.bezierCurveTo(px + 50, yPos - 7, px + 85, yPos + 8, px + 115, yPos - 5);
      ctx.bezierCurveTo(px + 145, yPos + 7, px + 170, yPos - 4, px + pw - 14, yPos);
      ctx.stroke();
    } else {
      ctx.strokeStyle = isDark ? '#3A5852' : '#A8B8B4';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px + 14, yPos);
      ctx.lineTo(px + pw - 14, yPos);
      ctx.stroke();
    }
  });

  // Scotoma blur overlay (AMD only)
  if (mohsenView === 'amd') {
    const scX = px + pw / 2 + 10;
    const scY = py + 134;
    const grad = ctx.createRadialGradient(scX, scY, 10, scX, scY, 62);
    grad.addColorStop(0, isDark ? 'rgba(0,0,0,0.9)' : 'rgba(50,38,30,0.72)');
    grad.addColorStop(0.5, isDark ? 'rgba(10,22,20,0.55)' : 'rgba(100,80,70,0.38)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(scX, scY, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#86333B';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Central Scotoma (AMD)', px + pw / 2, py + ph - 16);
  } else {
    ctx.fillStyle = isDark ? '#E6A4A5' : '#813840';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Crisp, Clear Vision', px + pw / 2, py + ph - 16);
  }
}

// =========================================================================
// CANVAS 2: MACULAR BULLSEYE
// =========================================================================
function drawBullseye() {
  const c = document.getElementById('canvasBullseye');
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  const isDark = (currentTheme === 'dark');

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isDark ? '#0C1816' : '#FFF5F0';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2, cy = h / 2;

  // Peripheral retina ring
  ctx.fillStyle = isDark ? '#142622' : '#DEECE7';
  ctx.strokeStyle = isDark ? '#233F39' : '#B8D5CC';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 150, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Mid-periphery ring
  ctx.fillStyle = isDark ? '#1B3530' : '#CDE3DC';
  ctx.beginPath();
  ctx.arc(cx, cy, 95, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Macular Bullseye (1.5 mm target)
  const isMac = (focusMode === 'macula');
  ctx.fillStyle = isMac ? '#9F4149' : (isDark ? '#2C4942' : '#B8CFC8');
  ctx.strokeStyle = isMac ? '#86333B' : (isDark ? '#42665E' : '#9EB5AE');
  ctx.lineWidth = isMac ? 3.5 : 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Fovea center dot
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();

  // Labeled dimension calls
  ctx.fillStyle = isDark ? '#F9EBE6' : '#351319';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('1.5 mm Macula Target (\u0393_mac)', cx, cy + 54);

  ctx.font = '11px sans-serif';
  ctx.fillStyle = isDark ? '#D6B6B8' : '#6E4F51';
  ctx.fillText('90% of Sharp Central Vision Resides in This Circle', cx, cy + 70);
  ctx.fillText('Peripheral Retina (~1,000 mm\u00B2 ambient field)', cx, cy - 120);
}

// =========================================================================
// CANVAS 3: AMSLER GRID
// =========================================================================
function drawAmsler() {
  const c = document.getElementById('canvasAmsler');
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  const isDark = (currentTheme === 'dark');

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isDark ? '#0F1715' : '#FFFCF8';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2, cy = h / 2;
  const gridSize = 140;
  const step = 20;
  const warp = (amslerFluid / 600) * 42;

  ctx.strokeStyle = isDark ? '#3D5E57' : '#94ABA3';
  ctx.lineWidth = 1.8;

  for (let x = -gridSize; x <= gridSize; x += step) {
    ctx.beginPath();
    for (let y = -gridSize; y <= gridSize; y += 4) {
      const d = Math.sqrt(x * x + y * y);
      const push = warp * Math.exp(-(d * d) / (65 * 65));
      const nx = cx + x + (x !== 0 ? (x / d) * push : 0);
      const ny = cy + y;
      if (y === -gridSize) ctx.moveTo(nx, ny);
      else ctx.lineTo(nx, ny);
    }
    ctx.stroke();
  }

  for (let y = -gridSize; y <= gridSize; y += step) {
    ctx.beginPath();
    for (let x = -gridSize; x <= gridSize; x += 4) {
      const d = Math.sqrt(x * x + y * y);
      const push = warp * Math.exp(-(d * d) / (65 * 65));
      const nx = cx + x;
      const ny = cy + y + (y !== 0 ? (y / d) * push : 0);
      if (x === -gridSize) ctx.moveTo(nx, ny);
      else ctx.lineTo(nx, ny);
    }
    ctx.stroke();
  }

  // Central fixation target
  ctx.fillStyle = '#9F4149';
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();
}

// =========================================================================
// CANVAS 4: HOSPITAL OCT SCAN
// =========================================================================
function drawOCT() {
  const c = document.getElementById('canvasOCT');
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  const isDark = (currentTheme === 'dark');

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isDark ? '#1C0C13' : '#F4FAF7';
  ctx.fillRect(0, 0, w, h);

  // Choroid / Sclera Base Layer
  ctx.fillStyle = isDark ? '#231816' : '#E8DDD5';
  ctx.fillRect(0, h - 80, w, 80);

  // RPE Band (Hyperreflective)
  ctx.fillStyle = '#D99B26';
  ctx.fillRect(0, h - 90, w, 8);

  // Neurosensory Retina Contour
  ctx.fillStyle = isDark ? 'rgba(70, 140, 130, 0.42)' : 'rgba(165, 205, 195, 0.55)';
  ctx.strokeStyle = isDark ? '#E6A4A5' : '#813840';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, h - 180);

  const blisterH = (octMode === 'leak') ? 85 : 0;
  for (let x = 0; x <= w; x += 10) {
    const d = (x - w / 2) / 100;
    const pit = (octMode === 'dry') ? Math.exp(-d * d) * 35 : 0;
    const bump = (octMode === 'leak') ? Math.exp(-d * d) * blisterH : 0;
    const y = h - 180 + pit - bump;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h - 90);
  ctx.lineTo(0, h - 90);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Subretinal fluid dome
  if (octMode === 'leak') {
    ctx.fillStyle = isDark ? '#11060A' : '#FFFFFF';
    ctx.strokeStyle = '#9F4149';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 120, h - 90);
    ctx.quadraticCurveTo(w / 2, h - 90 - blisterH * 0.88, w / 2 + 120, h - 90);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#9F4149';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Trapped Subretinal Fluid Dome (Edema)', w / 2, h - 90 - blisterH * 0.45);
  } else {
    ctx.fillStyle = isDark ? '#E6A4A5' : '#813840';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Normal Smooth Foveal Depression', w / 2, h - 130);
  }

  // Dimension scale bar label
  ctx.fillStyle = isDark ? '#D6B6B8' : '#6E4F51';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('Infrared OCT Scan \u2022 CST = ' + (octMode === 'leak' ? '540 \u00B5m (Edema)' : '240 \u00B5m (Normal)'), 24, 32);
}

function setOCTMode(mode) {
  octMode = mode === 'dry' ? 'dry' : 'leak';
  const leakButton = document.getElementById('btnOctLeak');
  const dryButton = document.getElementById('btnOctDry');
  leakButton?.classList.toggle('active', octMode === 'leak');
  dryButton?.classList.toggle('active', octMode === 'dry');
  leakButton?.setAttribute('aria-pressed', octMode === 'leak' ? 'true' : 'false');
  dryButton?.setAttribute('aria-pressed', octMode === 'dry' ? 'true' : 'false');
  drawOCT();
}

// =========================================================================
// CANVAS 7: TWO PATIENTS
// =========================================================================
function drawTwoPatients() {
  const c = document.getElementById('canvasTwoPatients');
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  const isDark = (currentTheme === 'dark');

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isDark ? '#101B19' : '#FFF6EB';
  ctx.fillRect(0, 0, w, h);

  // Patient A: Mohsen
  const aX = w * 0.28;
  ctx.fillStyle = patientHighlight === 'mohsen' ? (isDark ? '#1C2E2A' : '#F3E8E2') : (isDark ? '#2A1820' : '#F1E7DF');
  ctx.beginPath(); ctx.roundRect(aX - 120, 30, 240, h - 60, 18); ctx.fill();
  ctx.strokeStyle = patientHighlight === 'mohsen' ? '#813840' : 'transparent'; ctx.lineWidth = 2.5; ctx.stroke();

  ctx.fillStyle = isDark ? '#F9EBE6' : '#41232B';
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Mohsen', aX, 65);
  ctx.font = 'bold 2rem ui-monospace, monospace'; ctx.fillStyle = '#813840';
  ctx.fillText('36 Days', aX, 130);
  ctx.font = '12px sans-serif'; ctx.fillStyle = isDark ? '#D6B6B8' : '#6E4F51';
  ctx.fillText('Dense Gel \u2022 Natural Lens', aX, 165);
  ctx.fillText('Washout Retarded', aX, 185);

  // Patient B: Neighbor
  const bX = w * 0.72;
  ctx.fillStyle = patientHighlight === 'neighbor' ? (isDark ? '#2D1F1C' : '#FBE7E2') : (isDark ? '#2A1820' : '#F1E7DF');
  ctx.beginPath(); ctx.roundRect(bX - 120, 30, 240, h - 60, 18); ctx.fill();
  ctx.strokeStyle = patientHighlight === 'neighbor' ? '#86333B' : 'transparent'; ctx.lineWidth = 2.5; ctx.stroke();

  ctx.fillStyle = isDark ? '#F9EBE6' : '#41232B';
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Neighbor', bX, 65);
  ctx.font = 'bold 2rem ui-monospace, monospace'; ctx.fillStyle = '#86333B';
  ctx.fillText('19 Days', bX, 130);
  ctx.font = '12px sans-serif'; ctx.fillStyle = isDark ? '#D6B6B8' : '#6E4F51';
  ctx.fillText('Cataract IOL \u2022 Fast Clearance', bX, 165);
  ctx.fillText('Drug Drains in Half Time', bX, 185);
}

function highlightPatient(patient) {
  patientHighlight = patient === 'neighbor' ? 'neighbor' : 'mohsen';
  const mohsenButton = document.getElementById('btnCompMohsen');
  const neighborButton = document.getElementById('btnCompNeighbor');
  mohsenButton?.classList.toggle('active', patientHighlight === 'mohsen');
  neighborButton?.classList.toggle('active', patientHighlight === 'neighbor');
  mohsenButton?.setAttribute('aria-pressed', patientHighlight === 'mohsen' ? 'true' : 'false');
  neighborButton?.setAttribute('aria-pressed', patientHighlight === 'neighbor' ? 'true' : 'false');
  drawTwoPatients();
}

// =========================================================================
// CANVAS 8: REAL INTERACTIVE CLINICAL EXPOSURE GRAPH
// =========================================================================
let hoverGraphDay = null;

function drawExposureGraph() {
  const c = document.getElementById('canvasExposureGraph');
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  const isDark = (currentTheme === 'dark');

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isDark ? '#0C1513' : '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  const padL = 60, padR = 30, padT = 40, padB = 50;
  const graphW = w - padL - padR;
  const graphH = h - padT - padB;

  function toX(day) { return padL + (day / 60) * graphW; }
  function toY(conc) { return padT + graphH - (conc / 12) * graphH; }

  const threshY = toY(0.7);

  // Shaded Therapeutic Protection Zone
  ctx.fillStyle = isDark ? 'rgba(46, 111, 101, 0.16)' : 'rgba(94, 187, 169, 0.15)';
  ctx.fillRect(padL, padT, graphW, threshY - padT);

  // Grid Lines & Labels
  ctx.strokeStyle = isDark ? '#1C2C28' : '#EEF3F0';
  ctx.lineWidth = 1;
  ctx.fillStyle = isDark ? '#76928C' : '#7D958F';
  ctx.font = '10px monospace';

  for (let d = 0; d <= 60; d += 10) {
    const x = toX(d);
    ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + graphH); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillText(`${d}d`, x, padT + graphH + 18);
  }

  for (let cVal = 0; cVal <= 12; cVal += 3) {
    const y = toY(cVal);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + graphW, y); ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(cVal.toFixed(0), padL - 8, y + 3);
  }

  // Minimum Effective Threshold Line
  ctx.strokeStyle = '#9F4149';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(padL, threshY);
  ctx.lineTo(padL + graphW, threshY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#9F4149';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Minimum Effective Threshold (C_ref = 0.05 \u00B5g/mL)', padL + graphW - 6, threshY - 6);

  // Mathematical Model Exposure Functions
  function concMohsen(d) {
    if (d <= 0) return 0;
    return 13.5 * Math.exp(-d / 9.2) * (1 - Math.exp(-d / 1.1));
  }
  function concNeighbor(d) {
    if (d <= 0) return 0;
    return 12.0 * Math.exp(-d / 4.4) * (1 - Math.exp(-d / 0.8));
  }
  function concMyope(d) {
    if (d <= 0) return 0;
    return 9.8 * Math.exp(-d / 12.8) * (1 - Math.exp(-d / 1.6));
  }

  function plotCurve(fn, color, width, dash = []) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    for (let d = 0; d <= 60; d += 0.5) {
      const x = toX(d);
      const y = toY(fn(d));
      if (d === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (graphPatient === 'all' || graphPatient === 'myope') {
    plotCurve(concMyope, '#9B51E0', graphPatient === 'myope' ? 3.5 : 2, [3, 3]);
  }
  if (graphPatient === 'all' || graphPatient === 'neighbor') {
    plotCurve(concNeighbor, '#9F4149', graphPatient === 'neighbor' ? 3.5 : 2, [5, 4]);
  }
  if (graphPatient === 'all' || graphPatient === 'mohsen') {
    plotCurve(concMohsen, '#813840', 3.8);
  }

  // Fixed 28-Day Protocol Marker Line
  const day28X = toX(28);
  ctx.strokeStyle = '#D99B26';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(day28X, padT); ctx.lineTo(day28X, padT + graphH);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#D99B26';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Fixed 28-Day Interval', day28X, padT + 14);

  // Axis Titles
  ctx.fillStyle = isDark ? '#F9EBE6' : '#351319';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Time Post-Injection (Days)', padL + graphW / 2, h - 14);

  ctx.save();
  ctx.translate(16, padT + graphH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Macular Drug Conc. (\u00B5g/mL)', 0, 0);
  ctx.restore();

  // Hover crosshair
  if (hoverGraphDay !== null && hoverGraphDay >= 0 && hoverGraphDay <= 60) {
    const hX = toX(hoverGraphDay);
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(hX, padT); ctx.lineTo(hX, padT + graphH);
    ctx.stroke();
    ctx.setLineDash([]);

    const valM = concMohsen(hoverGraphDay);
    const dotY = toY(valM);
    ctx.fillStyle = '#813840';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hX, dotY, 6, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
}

function selectGraphPatient(patient) {
  const validPatients = ['mohsen', 'neighbor', 'myope', 'all'];
  graphPatient = validPatients.includes(patient) ? patient : 'mohsen';
  const buttons = {
    mohsen: 'btnGraphMohsen',
    neighbor: 'btnGraphNeighbor',
    myope: 'btnGraphMyope',
    all: 'btnGraphAll'
  };
  for (const [key, id] of Object.entries(buttons)) {
    const button = document.getElementById(id);
    const active = key === graphPatient;
    button?.classList.toggle('active', active);
    button?.setAttribute('aria-pressed', active ? 'true' : 'false');
  }
  hoverGraphDay = null;
  document.getElementById('graphTooltip')?.style.setProperty('display', 'none');
  drawExposureGraph();
}

// Attach hover listener for Exposure Graph
function initGraphInteraction() {
  const c = document.getElementById('canvasExposureGraph');
  const tip = document.getElementById('graphTooltip');
  if (!c || !tip) return;

  c.addEventListener('mousemove', (e) => {
    const rect = c.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const padL = 60, padR = 30;
    const graphW = c.width - padL - padR;

    if (x >= padL && x <= padL + graphW) {
      hoverGraphDay = ((x - padL) / graphW) * 60;
      drawExposureGraph();

      tip.style.display = 'block';
      tip.style.left = `${e.clientX + 14}px`;
      tip.style.top = `${e.clientY - 28}px`;
      const mConc = (hoverGraphDay <= 0) ? 0 : 13.5 * Math.exp(-hoverGraphDay / 9.2) * (1 - Math.exp(-hoverGraphDay / 1.1));
      tip.innerHTML = `<strong>Day ${hoverGraphDay.toFixed(1)}</strong><br>Mohsen: ${mConc.toFixed(2)} \u00B5g/mL<br><span style="color:${mConc >= 0.7 ? '#E6A4A5' : '#FFAAA6'}">${mConc >= 0.7 ? 'Therapeutic Coverage' : 'Risk of Fluid Re-accumulation'}</span>`;
    } else {
      hoverGraphDay = null;
      tip.style.display = 'none';
      drawExposureGraph();
    }
  });

  c.addEventListener('mouseleave', () => {
    hoverGraphDay = null;
    const tip = document.getElementById('graphTooltip');
    if (tip) tip.style.display = 'none';
    drawExposureGraph();
  });
}

// =========================================================================
// DYNAMIC FULL-BLEED COLOR TRANSITION ON SCROLL
// =========================================================================
function initStoryReveal() {
  const targets = document.querySelectorAll('.story-scene');
  if (!('IntersectionObserver' in window)) {
    targets.forEach(target => target.classList.add('is-in-view'));
    return;
  }
  document.documentElement.classList.add('story-reveal-ready');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
  targets.forEach(target => observer.observe(target));
}

function initDynamicSceneScroll() {
  const scenes = Array.from(document.querySelectorAll('.story-intro, .story-scene'));
  if (!scenes.length) return;

  // Put a stationary chapter marker in each transition gap instead of keeping
  // one progress bar pinned to the top of the screen.
  const chapterScenes = Array.from(document.querySelectorAll('#tab-story .story-scene'));
  const progressTemplate = document.querySelector('#tab-story .story-progress');
  if (progressTemplate && !progressTemplate.dataset.chapterMarker) {
    chapterScenes.forEach((scene, index) => {
      const marker = index === 0 ? progressTemplate : progressTemplate.cloneNode(true);
      marker.dataset.chapterMarker = String(index + 1);
      marker.setAttribute('aria-valuenow', String(index + 1));
      const label = marker.querySelector('.story-progress-label');
      const fill = marker.querySelector('.story-progress-fill');
      if (label) {
        label.textContent = 'CHAPTER ' + String(index + 1).padStart(2, '0') + ' / 08';
        if (index > 0) label.removeAttribute('id');
      }
      if (fill) {
        fill.style.width = `${(index + 1) / chapterScenes.length * 100}%`;
        if (index > 0) fill.removeAttribute('id');
      }
      scene.parentNode.insertBefore(marker, scene);
    });
  }

  const updateActiveScene = () => {
    const isDark = (currentTheme === 'dark');
    const midpoint = window.innerHeight * 0.45;
    const colors = scenes.map(scene => isDark
      ? (scene.getAttribute('data-dark') || '#27161C')
      : (scene.getAttribute('data-bg') || '#FFF4E9'));
    const anchors = scenes.map((scene,index) => {
      const heading = scene.querySelector('.chapter-heading');
      const rect = (heading || scene).getBoundingClientRect();
      return index === 0 ? rect.top + rect.height / 2 : rect.top;
    });
    let left = 0, right = 0, amount = 0;
    const triggerStart = window.innerHeight * 0.9;
    const triggerEnd = window.innerHeight * 0.45;
    for (let i = 1; i < anchors.length; i++) {
      const chapterTop = anchors[i];
      if (chapterTop <= triggerStart) {
        left = i - 1;
        right = i;
        amount = Math.max(0, Math.min(1, (triggerStart - chapterTop) / Math.max(1, triggerStart - triggerEnd)));
        if (amount >= 1) left = right = i;
      } else {
        break;
      }
    }
    const rgb = color => {
      const hex = color.replace('#','');
      return [0,2,4].map(i => parseInt(hex.slice(i,i+2),16));
    };
    const from = rgb(colors[left]), to = rgb(colors[right]);
    const eased = amount * amount * (3 - 2 * amount);
    const bg = 'rgb(' + from.map((value,i) => Math.round(value + (to[i]-value)*eased)).join(',') + ')';
    document.documentElement.style.setProperty('--scene-active-bg', bg);
    document.body.style.backgroundColor = bg;
    document.documentElement.style.backgroundColor = bg;

  };

  if (!window.storyColorScrollHandler) {
    window.storyColorScrollHandler = () => {
      if (window.storyColorScrollFrame) return;
      window.storyColorScrollFrame = requestAnimationFrame(() => {
        window.storyColorScrollFrame = 0;
        updateActiveScene();
      });
    };
    window.addEventListener('scroll', window.storyColorScrollHandler, { passive:true });
    window.addEventListener('resize', window.storyColorScrollHandler, { passive:true });
  }
  updateActiveScene();
}

const scene6Stages = {
  0: { x:235, y:61, labelY:43, r:24, opacity:0.96, marker:6, label:'500 μg Bolus', caption:'Day 0 — The 500 μg dose enters the vitreous as a concentrated bolus.' },
  3: { x:201, y:91, labelY:73, r:67, opacity:0.82, marker:4, label:'Diffusing drug', caption:'Day 3 — Ranibizumab spreads through the vitreous and begins diffusing backward toward the macula.' },
  22:{ x:139, y:124, labelY:106, r:126, opacity:0.46, marker:2, label:'Fading concentration', caption:'Day 22 — Drug has reached the macula; meanwhile anterior outflow has drained most of the dose.' },
  38:{ x:116, y:124, labelY:106, r:126, opacity:0, marker:0, label:'Drug cleared', caption:'Day 38 — The dose has washed out; no visible drug remains in the vitreous.' }
};
let scene6AnimationFrame = null;
function setScene6Day(day, button) {
  const stage = scene6Stages[day];
  if (!stage) return;
  if (scene6AnimationFrame) cancelAnimationFrame(scene6AnimationFrame);
  const gradient = document.getElementById('s6-drug-gradient');
  const cloud = document.getElementById('s6-drug-cloud');
  const marker = document.getElementById('s6-bolus');
  const label = document.getElementById('s6-bolus-label');
  const from = {
    x: Number(gradient.getAttribute('cx')),
    y: Number(gradient.getAttribute('cy')),
    r: Number(gradient.getAttribute('r')),
    opacity: Number(cloud.getAttribute('opacity')),
    marker: Number(marker.getAttribute('r')),
    labelX: Number(label.getAttribute('x')),
    labelY: Number(label.getAttribute('y'))
  };
  const startTime = performance.now();
  const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650;
  function animate(now) {
    const linear = duration ? Math.min(1, (now - startTime) / duration) : 1;
    const t = linear * linear * (3 - 2 * linear);
    gradient.setAttribute('cx', from.x + (stage.x - from.x) * t);
    gradient.setAttribute('cy', from.y + (stage.y - from.y) * t);
    gradient.setAttribute('r', from.r + (stage.r - from.r) * t);
    cloud.setAttribute('opacity', from.opacity + (stage.opacity - from.opacity) * t);
    marker.setAttribute('cx', from.x + (stage.x - from.x) * t);
    marker.setAttribute('cy', from.y + (stage.y - from.y) * t);
    marker.setAttribute('r', from.marker + (stage.marker - from.marker) * t);
    marker.setAttribute('opacity', stage.opacity);
    label.setAttribute('x', from.labelX + (stage.x - from.labelX) * t);
    label.setAttribute('y', from.labelY + (stage.labelY - from.labelY) * t);
    if (linear < 1) scene6AnimationFrame = requestAnimationFrame(animate);
    else scene6AnimationFrame = null;
  }
  scene6AnimationFrame = requestAnimationFrame(animate);
  label.textContent = stage.label;
  document.getElementById('scene6TimelineCaption').textContent = stage.caption;
  document.querySelectorAll('#scene-06 .scene-timeline button').forEach(btn => {
    const active = btn === button;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

// Master Redraw
function redrawAllStoryCanvases() {
  drawMohsenMorning();
  drawBullseye();
  drawAmsler();
  drawOCT();
  drawTwoPatients();
  drawExposureGraph();
  initDynamicSceneScroll();
}


    // =========================================================================
    // 1. ROCK-SOLID TAB NAVIGATION (GLOBAL STATE & EVENT LISTENERS)
    // =========================================================================
    let activeTab = 'story';

    function switchTab(tabId) {
      activeTab = tabId;
      if (tabId === 'story') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        requestAnimationFrame(initDynamicSceneScroll);
      }

      document.querySelectorAll('.tab-panel').forEach(panel => {
        panel.classList.toggle('active', panel.id === 'tab-' + tabId);
      });

      document.querySelectorAll('.rail-btn').forEach(btn => {
        const isMatch = btn.id === 'rail-' + tabId;
        btn.classList.toggle('active', isMatch);
        btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      });

      document.querySelectorAll('.mob-btn').forEach(btn => {
        btn.classList.toggle('active', btn.id === 'mob-' + tabId);
      });

      if (tabId === 'simulator') {
        requestAnimationFrame(() => {
          resizeAllSimCanvases();
          const runButton = document.getElementById('btn-run-pde');
          if (!femResult && runButton && !runButton.disabled) runPdeSolver();
        });
      }
    }

    // =========================================================================
    // 2. TAB 1: INTERACTIVE VISION TOGGLE, VEGF TOGGLE & READ MORE DRAWERS
    // =========================================================================
    function setVisionMode(mode) {
      const amd = document.getElementById('svg-vis-amd');
      const clr = document.getElementById('svg-vis-clear');
      const bAmd = document.getElementById('vis-btn-amd');
      const bClr = document.getElementById('vis-btn-clear');

      if (mode === 'amd') {
        amd.style.display = 'inline';
        clr.style.display = 'none';
        bAmd.classList.add('active');
        bClr.classList.remove('active');
      } else {
        amd.style.display = 'none';
        clr.style.display = 'inline';
        bClr.classList.add('active');
        bAmd.classList.remove('active');
      }
    }

    function setVegfMode(mode) {
      const leak = document.getElementById('svg-vegf-leak');
      const block = document.getElementById('svg-vegf-block');
      const bLeak = document.getElementById('vegf-btn-leak');
      const bBlock = document.getElementById('vegf-btn-block');

      if (mode === 'leak') {
        leak.style.display = 'inline';
        block.style.display = 'none';
        bLeak.classList.add('active');
        bBlock.classList.remove('active');
      } else {
        leak.style.display = 'none';
        block.style.display = 'inline';
        bBlock.classList.add('active');
        bLeak.classList.remove('active');
      }
    }

    function toggleDrawer(id, btn) {
      const el = document.getElementById(id);
      if (!el) return;
      const open = el.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      const arrow = btn.querySelector('.drawer-arrow');
      if (arrow) arrow.textContent = open ? '−' : '+';
    }

    // =========================================================================
    // 3. TAB 2: SIDE-BY-SIDE EQUATIONS & COMPLETE SYMBOL + NAME CARDS
    // =========================================================================
    const equationsData = [
      {
        group: 'geom',
        label: 'Equation (1)',
        title: 'Oblate Spheroidal Vitreous Domain & Volume',
        formulaHtml: '&Omega;<sub>rz</sub> = { (r, z) : r &ge; 0, &nbsp;<span class="frac"><span>r&sup2;</span><span>b&sup2;</span></span> + <span class="frac"><span>z&sup2;</span><span>a&sup2;</span></span> &lt; 1 }, &nbsp;&nbsp;&nbsp; V = <span class="frac"><span>4</span><span>3</span></span> &pi; a b&sup2;',
        summary: 'Idealizes the vitreous chamber as an axisymmetric oblate spheroid centered on the optical axis z, where axial length varies across patients while equatorial width remains fixed.',
        symbols: [
          {
            sym: '&Omega;<sub>rz</sub>',
            name: 'Axisymmetric Vitreous Spatial Domain',
            range: '2D meridional cross-section (r &ge; 0) revolved around optical axis z',
            meaning: 'The interior geometric region of the vitreous cavity where drug transport is solved.',
            effect: 'Defines the physical boundaries separating the anterior lens, anterior drainage ring, and posterior macular patch.',
            tag: 'Spatial Domain Set',
            tone: 'sage'
          },
          {
            sym: 'a',
            name: 'Axial Vitreous Semi-Axis (Sampled Input)',
            range: 'Baseline: 8.89 mm | Range: 8.16 – 10.70 mm (Uniform)',
            meaning: 'Half the anterior-posterior length of the vitreous domain along the optical axis z (elongated in axial myopia).',
            effect: 'Larger a increases total volume V (diluting initial concentration) and lengthens the diffusion path to the macula, delaying peak arrival while slowing overall washout.',
            tag: 'Nonlinear Volume & Path Effect',
            tone: 'amber'
          },
          {
            sym: 'b',
            name: 'Equatorial Vitreous Semi-Axis (Fixed)',
            range: 'Fixed: 11.275 mm (Human anatomical baseline)',
            meaning: 'Half the equatorial width of the vitreous cavity perpendicular to the optical axis.',
            effect: 'Held constant across the design so variations in a cleanly isolate axial eye elongation.',
            tag: 'Fixed Anatomical Dimension',
            tone: 'sage'
          },
          {
            sym: 'r, z',
            name: 'Radial &amp; Axial Cylindrical Coordinates',
            range: 'r &isin; [0, b], z &isin; [&minus;a, +a] (mm)',
            meaning: 'Radial distance r from the optical centerline and axial coordinate z (z = &minus;a at the posterior macula; z = +a behind the anterior lens).',
            effect: 'Reduces a 3D transport problem to a 2D axisymmetric cross-section with 2&pi;r rotational integration weights.',
            tag: 'Coordinate Variables',
            tone: 'sage'
          },
          {
            sym: 'V',
            name: 'Vitreous Cavity Volume',
            range: 'Baseline: 4.73 mL (4,730 mm&sup3;)',
            meaning: 'Total volume of vitreous humor available to dilute the injected 500 &mu;g drug bolus.',
            effect: 'Scales linearly with a; larger V lowers initial concentration M<sub>0</sub>/V.',
            tag: 'Scales Directly with a',
            tone: 'amber'
          }
        ]
      },
      {
        group: 'geom',
        label: 'Equation (2)',
        title: 'Axisymmetric Transient Diffusion PDE',
        formulaHtml: '&part;<sub>t</sub>C = D [ &part;<sub>zz</sub>C + <span class="frac"><span>1</span><span>r</span></span> &part;<sub>r</sub>(r &part;<sub>r</sub>C) ], &nbsp;&nbsp;&nbsp; &part;<sub>r</sub>C(0, z, t) = 0',
        summary: 'Governs spatiotemporal spreading of ranibizumab concentration C(r, z, t) through the vitreous gel by Fickian diffusion with rotational symmetry along r = 0.',
        symbols: [
          {
            sym: '&part;<sub>t</sub>C',
            name: 'Temporal Rate of Concentration Change',
            range: 'Units: &mu;g / (mm&sup3; &middot; day)',
            meaning: 'Partial derivative of local drug concentration C with respect to time t (days post-injection).',
            effect: 'Tracks how rapidly concentration rises during initial arrival at the macula and declines during clearance.',
            tag: 'Time-Evolution Operator',
            tone: 'sage'
          },
          {
            sym: 'C(r, z, t)',
            name: 'Intravitreal Drug Concentration Field',
            range: 'Internal: &mu;g/mm&sup3; (&times;1000 &rarr; &mu;g/mL)',
            meaning: 'Local ranibizumab concentration at radial position r, axial position z, and time t post-injection.',
            effect: 'Primary PDE state variable integrated over the posterior macular patch to evaluate C<sub>mac</sub>(t).',
            tag: 'Primary PDE State Field',
            tone: 'sage'
          },
          {
            sym: 'D',
            name: 'Vitreous Diffusion Coefficient (Sampled Input)',
            range: 'Baseline: 9.2448 mm&sup2;/day | Range: 4.6224 – 13.8672 mm&sup2;/day (Log-uniform)',
            meaning: 'Effective molecular diffusivity of the 48 kDa ranibizumab Fab fragment in the vitreous gel (higher in liquefied vitreous).',
            effect: 'Higher D accelerates drug arrival at the macula, but also speeds transport toward the rapid anterior exit—reducing overall exposure duration T.',
            tag: 'Higher D &rarr; Shorter T',
            tone: 'coral'
          },
          {
            sym: '&part;<sub>zz</sub>C',
            name: 'Axial Second Spatial Derivative (Axial Diffusion)',
            range: 'Units: &mu;g / mm&sup5;',
            meaning: 'Curvature of the concentration profile along the anterior-posterior optical axis z.',
            effect: 'Drives diffusive spreading forward toward the anterior exit and backward toward the posterior macula.',
            tag: 'Axial Diffusion Term',
            tone: 'sage'
          },
          {
            sym: '<span class="frac"><span>1</span><span>r</span></span>&part;<sub>r</sub>(r&part;<sub>r</sub>C)',
            name: 'Radial Cylindrical Laplacian (Radial Diffusion)',
            range: 'With symmetry condition &part;<sub>r</sub>C(0, z, t) = 0',
            meaning: 'Radial diffusive spreading in cylindrical coordinates, with zero radial flux enforced along the central optical axis r = 0.',
            effect: 'Spreads an off-axis injection bolus inward toward the central optical axis and macula.',
            tag: 'Radial Diffusion &amp; Symmetry',
            tone: 'sage'
          }
        ]
      },
      {
        group: 'bc',
        label: 'Equation (3)',
        title: 'Robin Clearance & Reflecting Lens Boundary Conditions',
        formulaHtml: '&minus;D &nabla;C &middot; <strong>n</strong> = { P<sub>ant</sub>C (anterior exit), &nbsp; P<sub>post</sub>C (posterior exit), &nbsp; 0 (lens proxy) }',
        summary: 'Specifies zero-flux reflection at the anterior crystalline lens and first-order Robin mass clearance across the anterior hyaloid and posterior retinal boundaries.',
        symbols: [
          {
            sym: '&minus;D &nabla;C &middot; n',
            name: 'Outward Diffusive Mass Flux at Boundary',
            range: 'Units: &mu;g / (mm&sup2; &middot; day) | n = outward unit normal',
            meaning: 'Rate at which drug leaves the vitreous domain per unit boundary surface area along outward normal vector n.',
            effect: 'Balances interior diffusive arrival against surface permeability clearance at every boundary segment.',
            tag: 'Boundary Flux Operator',
            tone: 'sage'
          },
          {
            sym: 'P<sub>ant</sub>',
            name: 'Anterior Exit Permeability (Sampled Input)',
            range: 'Baseline: 16.5024 mm/day | Range: 10.7136 – 33.8688 mm/day (Log-uniform)',
            meaning: 'Mass-transfer permeability across the anterior hyaloid boundary (z &ge; &alpha;a, r &gt; R<sub>L</sub>) into the aqueous humor.',
            effect: 'Because P<sub>ant</sub> is ~100&times; greater than P<sub>post</sub>, anterior clearance is the dominant elimination sink; higher P<sub>ant</sub> strongly shortens T.',
            tag: 'Higher P_ant &rarr; Much Shorter T',
            tone: 'coral'
          },
          {
            sym: 'P<sub>post</sub>',
            name: 'Posterior Exit Permeability (Sampled Input)',
            range: 'Baseline: 0.156384 mm/day | Range: 0.108000 – 0.210816 mm/day (Log-uniform)',
            meaning: 'Mass-transfer permeability across the posterior inner limiting membrane and retina.',
            effect: 'Governs local clearance directly adjacent to the macula; higher P<sub>post</sub> modestly lowers macular concentration and slightly reduces T.',
            tag: 'Higher P_post &rarr; Slightly Shorter T',
            tone: 'amber'
          },
          {
            sym: 'R<sub>L</sub>, &alpha;',
            name: 'Lens Radius &amp; Anterior Exit Partition Constants (Fixed)',
            range: 'R<sub>L</sub> = 4.695 mm | &alpha; = 0.80',
            meaning: 'R<sub>L</sub> is half the human lens diameter (defining the zero-flux lens cap for z &gt; 0, r &lt; R<sub>L</sub>); &alpha; = 0.80 marks the anterior exit threshold.',
            effect: 'Forces diffusing molecules to route around the impermeable lens before clearing anteriorly.',
            tag: 'Fixed Geometric Constants',
            tone: 'sage'
          }
        ]
      },
      {
        group: 'bc',
        label: 'Equation (4)',
        title: 'Angularly Averaged Gaussian Bolus Initial Condition',
        formulaHtml: 'C(r, z, 0) = <span class="frac"><span>M<sub>0</sub> g(r, z)</span><span>2&pi; &int;<sub>&Omega;</sub> g(r, z) r dr dz</span></span>, &nbsp;&nbsp;&nbsp; r<sub>0</sub> = b&rho;, &nbsp; z<sub>0</sub> = aq',
        summary: 'Initializes a single 500 &mu;g ranibizumab injection as an angularly averaged 3D Gaussian bolus centered at (r<sub>0</sub>, z<sub>0</sub>) with width &sigma; = 0.50 mm.',
        symbols: [
          {
            sym: 'M<sub>0</sub>',
            name: 'Injected Ranibizumab Mass (Fixed)',
            range: 'Fixed: 500 &mu;g (0.5 mg standard single clinical dose)',
            meaning: 'Total drug mass deposited into the vitreous cavity at t = 0.',
            effect: 'Sets the initial drug reservoir; concentration scales linearly with M<sub>0</sub>.',
            tag: 'Fixed Clinical Dose',
            tone: 'sage'
          },
          {
            sym: 'g(r, z)',
            name: 'Angularly Averaged 3D Gaussian Kernel',
            range: 'g(r,z) = (1/2&pi;) &int;<sub>0</sub><sup>2&pi;</sup> exp[&minus;h(r,z,&phi;) / (2&sigma;&sup2;)] d&phi;',
            meaning: 'Azimuthal average of a 3D spherical Gaussian droplet around optical angle &phi;, normalized by volume integral 2&pi;&int;g r dr dz.',
            effect: 'Preserves exact 3D mass conservation and macular target averaging within a 2D axisymmetric PDE.',
            tag: 'Initial Spatial Profile',
            tone: 'sage'
          },
          {
            sym: '&rho; = r<sub>0</sub> / b',
            name: 'Normalized Radial Injection Offset (Sampled Input)',
            range: 'Baseline: 0.25 | Range: 0.10 – 0.45 (Uniform)',
            meaning: 'Normalized radial coordinate r<sub>0</sub>/b of the injection bolus center from the optical axis.',
            effect: 'Smaller &rho; places the bolus closer to the central optical axis aligned with the macula, producing a higher early macular concentration peak.',
            tag: 'Smaller &rho; &rarr; Higher Early Peak',
            tone: 'sage'
          },
          {
            sym: 'q = z<sub>0</sub> / a',
            name: 'Normalized Axial Injection Depth (Sampled Input)',
            range: 'Baseline: 0.00 | Range: &minus;0.40 – +0.40 (Uniform)',
            meaning: 'Normalized axial depth z<sub>0</sub>/a of the injection bolus (q &lt; 0 is posterior near the macula; q &gt; 0 is anterior near the lens).',
            effect: 'Posterior placement (q = &minus;0.40) shortens travel distance to the macula and increases distance from the anterior exit, extending exposure duration T.',
            tag: 'Negative q &rarr; Longer T',
            tone: 'sage'
          },
          {
            sym: '&sigma;',
            name: 'Initial Bolus Gaussian Width (Fixed)',
            range: 'Fixed: 0.50 mm (Sensitivity checked at 0.25 &amp; 1.00 mm)',
            meaning: 'Spatial standard deviation of the initial injected droplet prior to diffusive spreading.',
            effect: 'Controls initial peak sharpness before diffusion smooths the bolus across the vitreous.',
            tag: 'Fixed Bolus Width',
            tone: 'sage'
          }
        ]
      },
      {
        group: 'out',
        label: 'Equations (5), (6) & (12)',
        title: 'Macular Exposure Duration (T) & Well-Mixed Comparator',
        formulaHtml: 'C<sub>mac</sub>(t) = <span class="frac"><span>1000</span><span>A<sub>mac</sub></span></span> &int;<sub>&Gamma;mac</sub> C dA, &nbsp;&nbsp; T = &int;<sub>0</sub><sup>tend</sup> <strong>1</strong><sub>{Cmac(t) &ge; Cref}</sub> dt, &nbsp;&nbsp; C<sub>mix</sub>(t) = <span class="frac"><span>1000 M<sub>0</sub></span><span>V</span></span> e<sup>&minus;kt</sup>',
        summary: 'Defines cumulative macular exposure duration T above reference threshold C<sub>ref</sub>, vitreous mass half-life t<sub>1/2</sub>, and the analytical well-mixed compartmental baseline.',
        symbols: [
          {
            sym: 'C<sub>mac</sub>(t)',
            name: 'Macular-Proxy Surface Concentration',
            range: 'Units: &mu;g/mL | Integrated over patch &Gamma;<sub>mac</sub> (area A<sub>mac</sub>, dA = 2&pi;r ds)',
            meaning: 'Vitreous-side area-averaged concentration across the curved posterior macular patch (z &lt; 0, r &le; 1.5 mm).',
            effect: 'Rises during initial diffusion from the bolus to the posterior pole, then decays exponentially as clearance dominates.',
            tag: 'Target Exposure Curve',
            tone: 'sage'
          },
          {
            sym: 'T',
            name: 'Macular Exposure Duration (Primary Output)',
            range: 'Units: days | Indicator <strong>1</strong><sub>{Cmac(t) &ge; Cref}</sub> integrated to t<sub>end</sub>',
            meaning: 'Total cumulative time that C<sub>mac</sub>(t) remains at or above the reference threshold C<sub>ref</sub>.',
            effect: 'Primary output label generated by the PDE and predicted in &lt;1 ms by Ridge, Mat&eacute;rn 5/2 GPR, and XGBoost surrogates.',
            tag: 'Primary ML Target Output',
            tone: 'coral'
          },
          {
            sym: 'C<sub>ref</sub>',
            name: 'Reference Concentration Threshold',
            range: 'Baseline: 0.12 &mu;g/mL (Robustness: 0.06, 0.24 &mu;g/mL)',
            meaning: 'In-vitro-derived reference level adopted from Chowdhury (2026) to evaluate duration of macular coverage.',
            effect: 'Higher C<sub>ref</sub> reduces T; lower C<sub>ref</sub> extends T.',
            tag: 'Modeling Reference Cutoff',
            tone: 'amber'
          },
          {
            sym: 'C<sub>mix</sub>(t), k',
            name: 'Well-Mixed Concentration &amp; Elimination Rate Constant',
            range: 'k = (P<sub>ant</sub>A<sub>ant</sub> + P<sub>post</sub>A<sub>post</sub>) / V (day<sup>&minus;1</sup>)',
            meaning: 'Analytical single-compartment concentration assuming instantaneous uniform spatial mixing across vitreous volume V.',
            effect: 'Comparing T against T<sub>mix</sub> = max{0, ln(C<sub>mix</sub>(0)/C<sub>ref</sub>)/k} isolates how spatial concentration gradients alter macular exposure.',
            tag: 'Mechanistic Comparator',
            tone: 'sage'
          }
        ]
      }
    ];

    function renderEquations(group = 'all') {
      const container = document.getElementById('equations-container');
      const list = group === 'all' ? equationsData : equationsData.filter(e => e.group === group);

      container.innerHTML = list.map(eq => `
        <article class="eq-card">
          <div class="eq-left">
            <span class="eq-badge mono">${eq.label}</span>
            <h3 style="font-size:1.25rem; margin-bottom:4px;">${eq.title}</h3>
            <div class="formula-box mono">${eq.formulaHtml}</div>
            <div class="plain-summary">
              <strong style="display:block; margin-bottom:3px;">Physical Interpretation:</strong>
              ${eq.summary}
            </div>
          </div>

          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border); padding-bottom:6px; margin-bottom:10px; font-size:11.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">
              <span>Symbols &amp; Operators in ${eq.label}</span>
              <span>${eq.symbols.length} Terms</span>
            </div>
            <div class="symbol-list">
              ${eq.symbols.map(s => `
                <div class="symbol-item">
                  <div class="symbol-head">
                    <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                      <span class="sym-chip mono">${s.sym}</span>
                      <div class="sym-label-line"><span>${s.sym}</span> &mdash; ${s.name}</div>
                    </div>
                    <span class="impact-tag tag-${s.tone}">${s.tag}</span>
                  </div>
                  <div class="sym-range mono">${s.range}</div>
                  <div class="sym-desc"><strong>Definition:</strong> ${s.meaning}</div>
                  <div class="sym-effect"><strong style="color:var(--coral-dark);">Impact on Exposure (T):</strong> ${s.effect}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </article>
      `).join('');
    }

    function filterEquations(group, btn) {
      document.querySelectorAll('#tab-math .filter-pill').forEach(p => p.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderEquations(group);
    }

    // =========================================================================
    // 4. TAB 3: AXISYMMETRIC PDE SOLVER & NATIVE 3D EYE PROJECTION ENGINE
    // =========================================================================
    const CONST = {
      b: 11.275,
      RL: 4.695,
      alpha: 0.80,
      sigma: 0.50,
      M0: 500.0,
      Cref: 0.12,
      rmac: 1.50
    };

    let params = {
      a: 8.89,
      D: 9.24,
      Pant: 16.50,
      Ppost: 0.156,
      rho: 0.25,
      q: 0.00
    };

    const NR = 24;
    const NZ = 38;
    let snapshots = [];
    let curveData = [];
    let metrics = { T: null, thalf: null, Tmix: null, cmax: null };
    let femResult = null;
    let isShowingPreviousScenario = false;
    let solveRevision = 0;
    let autoSolveTimer = null;

    let simTime = 0.0;
    let simPlaying = false;
    let slice3D = true;
    let lastStoryDay = -1;

    function displayedCref() {
      return femResult?.fixed_parameters?.C_ref ?? CONST.Cref;
    }

    // Legacy camera state is retained for the non-WebGL fallback; concentration is shown by the FEM viewer.
    let cam3D = { yaw: 0.55, pitch: 0.26, zoom: 1.0 };
    let dragging3D = false;
    let lastMouse = { x: 0, y: 0 };
    window.addEventListener('ocudose-intro-complete', () => {
      if (!femResult) return;
      simPlaying = false;
      const playButton = document.getElementById('btn-play-pause');
      playButton.disabled = false;
      playButton.textContent = 'Play';
    });

    function solvePDE() {
      const { a, D, Pant, Ppost, rho, q } = params;
      const { b, RL, alpha, sigma, M0, Cref, rmac } = CONST;

      const dr = b / (NR - 1);
      const dz = (2 * a) / (NZ - 1);

      let C = Array.from({ length: NR }, () => new Float64Array(NZ));
      let Cnext = Array.from({ length: NR }, () => new Float64Array(NZ));

      const r0 = b * rho;
      const z0 = a * q;
      const nPhi = 12;
      let massInt = 0;

      for (let i = 0; i < NR; i++) {
        const r = i * dr;
        const rW = (i === 0) ? (Math.PI * (dr * 0.5) * (dr * 0.5)) : (2 * Math.PI * r * dr);
        for (let j = 0; j < NZ; j++) {
          const z = -a + j * dz;
          if ((r * r) / (b * b) + (z * z) / (a * a) <= 1.02) {
            let gSum = 0;
            for (let k = 0; k < nPhi; k++) {
              const phi = (2 * Math.PI * k) / nPhi;
              const h = r * r + r0 * r0 - 2 * r * r0 * Math.cos(phi) + (z - z0) * (z - z0);
              gSum += Math.exp(-h / (2 * sigma * sigma));
            }
            const gVal = gSum / nPhi;
            C[i][j] = gVal;
            massInt += gVal * rW * dz;
          }
        }
      }

      const norm = massInt > 0 ? (M0 / massInt) : 1.0;
      for (let i = 0; i < NR; i++) {
        for (let j = 0; j < NZ; j++) C[i][j] *= norm;
      }

      // Well-Mixed Analytical Comparator Eq. (12)
      const V = (4 / 3) * Math.PI * a * b * b;
      const S_tot = 4 * Math.PI * Math.pow((Math.pow(a * b, 1.6) + Math.pow(b * b, 1.6) + Math.pow(a * b, 1.6)) / 3, 1 / 1.6);
      const A_lens = Math.PI * RL * RL;
      const A_ant = S_tot * 0.14;
      const A_post = Math.max(10, S_tot - A_lens - A_ant);
      const k_mix = (Pant * A_ant + Ppost * A_post) / V;
      const C0_mix = (1000.0 * M0) / V;
      const T_mix = Math.max(0, Math.log(C0_mix / Cref) / k_mix);

      const minH2 = Math.min(dr * dr, dz * dz);
      const dtMax = 0.18 * minH2 / Math.max(D, 1.0);
      const snapDt = 0.5;
      const numSnaps = 120;
      const subSteps = Math.max(1, Math.ceil(snapDt / dtMax));
      const dt = snapDt / subSteps;

      snapshots = [];
      curveData = [];
      let halfLife = null;

      function record(t, field) {
        snapshots.push(Array.from({ length: NR }, (_, idx) => Float32Array.from(field[idx])));
        let macSum = 0, macArea = 0, massSum = 0;

        for (let i = 0; i < NR; i++) {
          const r = i * dr;
          const rW = (i === 0) ? (Math.PI * (dr * 0.5) * (dr * 0.5)) : (2 * Math.PI * r * dr);
          for (let j = 0; j < NZ; j++) {
            const z = -a + j * dz;
            const ell = (r * r) / (b * b) + (z * z) / (a * a);
            if (ell <= 1.0) {
              massSum += field[i][j] * rW * dz;
              if (z < 0 && r <= rmac && ell >= 0.80) {
                const w = r + 0.15;
                macSum += field[i][j] * 1000.0 * w;
                macArea += w;
              }
            }
          }
        }
        const cmac = macArea > 0 ? macSum / macArea : 0;
        const cmix = C0_mix * Math.exp(-k_mix * t);
        curveData.push({ t, cmac, cmix, mass: massSum });
        if (halfLife === null && massSum <= M0 * 0.5) halfLife = t;
      }

      record(0, C);

      for (let s = 1; s <= numSnaps; s++) {
        for (let step = 0; step < subSteps; step++) {
          for (let i = 0; i < NR; i++) {
            const r = i * dr;
            for (let j = 0; j < NZ; j++) {
              const z = -a + j * dz;
              const ell = (r * r) / (b * b) + (z * z) / (a * a);
              if (ell > 1.0) {
                Cnext[i][j] = 0;
                continue;
              }

              const c0 = C[i][j];
              const inRplus = (i + 1 < NR) && ((((i + 1) * dr) ** 2) / (b * b) + (z * z) / (a * a) <= 1.0);
              const cRplus = inRplus ? C[i + 1][j] : c0;
              const cRminus = (i > 0) ? C[i - 1][j] : cRplus;

              const lapR = (i === 0)
                ? 2.0 * (cRplus - c0) / (dr * dr)
                : ((cRplus - 2 * c0 + cRminus) / (dr * dr)) + ((cRplus - cRminus) / (2 * dr * r));

              const inZplus = (j + 1 < NZ) && ((r * r) / (b * b) + ((z + dz) ** 2) / (a * a) <= 1.0);
              const inZminus = (j - 1 >= 0) && ((r * r) / (b * b) + ((z - dz) ** 2) / (a * a) <= 1.0);
              const cZplus = inZplus ? C[i][j + 1] : c0;
              const cZminus = inZminus ? C[i][j - 1] : c0;
              const lapZ = (cZplus - 2 * c0 + cZminus) / (dz * dz);

              let loss = 0;
              if (!inZplus || !inZminus || !inRplus) {
                const hEff = Math.min(dr, dz);
                if (z > 0 && r < RL) loss = 0;
                else if (z >= alpha * a && r >= RL) loss = (Pant / hEff) * c0;
                else loss = (Ppost / hEff) * c0;
              }

              const val = c0 + dt * (D * (lapR + lapZ) - loss);
              Cnext[i][j] = val > 0 ? val : 0;
            }
          }
          const tmp = C; C = Cnext; Cnext = tmp;
        }
        record(s * snapDt, C);
      }

      let expT = 0;
      let peakCmac = 0;
      for (let k = 0; k < curveData.length; k++) {
        if (curveData[k].cmac > peakCmac) peakCmac = curveData[k].cmac;
      }
      for (let k = 0; k < curveData.length - 1; k++) {
        const c1 = curveData[k].cmac;
        const c2 = curveData[k + 1].cmac;
        if (c1 >= Cref && c2 >= Cref) expT += snapDt;
        else if (c1 < Cref && c2 >= Cref) expT += ((c2 - Cref) / (c2 - c1 + 1e-9)) * snapDt;
        else if (c1 >= Cref && c2 < Cref) expT += ((c1 - Cref) / (c1 - c2 + 1e-9)) * snapDt;
      }

      metrics = {
        T: expT,
        thalf: halfLife !== null ? halfLife : 60.0,
        Tmix: T_mix,
        cmax: peakCmac
      };
      updateKPIs();
    }

    function updateKPIs() {
      const { a, D, Pant, Ppost, rho, q } = params;
      const V_mL = ((4 / 3) * Math.PI * a * CONST.b * CONST.b) / 1000.0;

      document.getElementById('lbl-a').textContent = `${a.toFixed(2)} mm`;
      document.getElementById('lbl-vol').textContent = V_mL.toFixed(2);
      document.getElementById('lbl-D').textContent = `${D.toFixed(2)} mm²/d`;
      document.getElementById('lbl-Pant').textContent = `${Pant.toFixed(2)} mm/d`;
      document.getElementById('lbl-Ppost').textContent = `${Ppost.toFixed(3)} mm/d`;
      document.getElementById('lbl-rho').textContent = rho.toFixed(2);
      document.getElementById('lbl-q').textContent = (q >= 0 ? '+' : '') + q.toFixed(2);

      document.getElementById('kpi-T').textContent = metrics.T === null ? '—' : metrics.T.toFixed(1);
      document.getElementById('kpi-cref').textContent = displayedCref().toFixed(2);
      const profileCref = document.getElementById('profile-cref');
      if (profileCref) profileCref.textContent = displayedCref().toFixed(2);
      document.getElementById('kpi-thalf').textContent = metrics.thalf === null ? '—' : metrics.thalf.toFixed(2);
      document.getElementById('kpi-cmax').textContent = metrics.cmax === null ? '—' : `${metrics.cmax.toFixed(2)} µg/mL`;
      document.getElementById('kpi-Tmix').textContent = metrics.Tmix === null ? '—' : `${metrics.Tmix.toFixed(1)} days`;

      const diffEl = document.getElementById('kpi-Tdiff');
      if (metrics.T === null || metrics.Tmix === null) {
        diffEl.textContent = '—';
      } else {
        const diff = metrics.T - metrics.Tmix;
        diffEl.textContent = `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} days`;
        diffEl.style.color = diff >= 0 ? 'var(--text-main)' : 'var(--coral)';
      }

      const litHalf = document.getElementById('lit-live-thalf');
      if (litHalf) litHalf.textContent = metrics.thalf === null ? '2.1 – 5.8 d (Run FEM for current result)' : `2.1 – 5.8 d (Live FEM: ${metrics.thalf.toFixed(2)} d)`;
    }

    function invalidatePdeResult() {
      solveRevision += 1;
      isShowingPreviousScenario = Boolean(femResult);
      const state = document.getElementById('kpi-status');
      state.textContent = femResult ? 'Previous scenario' : 'Not run';
      state.style.background = 'var(--amber-soft)';
      state.style.color = 'var(--amber-text)';
      document.getElementById('kpi-cmac-now').textContent = '—';
      const autoSolve = document.getElementById('auto-solve-on-change')?.checked;
      document.getElementById('pde-run-status').textContent = autoSolve
        ? 'Settings changed. The previous scenario remains visible while the new settings are solved.'
        : 'Settings changed. The previous scenario remains visible; run this scenario to calculate the new settings.';
      document.getElementById('pde-story-title').textContent = femResult ? 'Showing the previous scenario' : 'A dose, one modeled eye';
      document.getElementById('pde-story-copy').textContent = femResult
        ? 'The displayed concentration, plots, and results still belong to the last completed solve. Calculate the changed settings to replace them.'
        : 'The model follows medicine from the injection site through the vitreous toward a small target region at the back of the eye.';
      lastStoryDay = -1;
      updateKPIs();
      renderSimFrame();
      if (autoSolve) queueAutoSolve();
      else clearTimeout(autoSolveTimer);
    }

    function queueAutoSolve(delay = 500) {
      clearTimeout(autoSolveTimer);
      autoSolveTimer = setTimeout(() => {
        autoSolveTimer = null;
        const toggle = document.getElementById('auto-solve-on-change');
        const button = document.getElementById('btn-run-pde');
        if (toggle?.checked && button && !button.disabled) runPdeSolver();
      }, delay);
    }

    function toggleAutoSolve(enabled) {
      if (!enabled) {
        clearTimeout(autoSolveTimer);
        autoSolveTimer = null;
        if (!femResult) document.getElementById('pde-run-status').textContent = 'Automatic calculation is paused. Run this scenario when you are ready.';
        return;
      }
      if (!femResult) {
        document.getElementById('pde-run-status').textContent = 'Calculating the current settings…';
        queueAutoSolve(0);
      }
    }

    function handleParamInput() {
      params.a = parseFloat(document.getElementById('in-a').value);
      params.D = parseFloat(document.getElementById('in-D').value);
      params.Pant = parseFloat(document.getElementById('in-Pant').value);
      params.Ppost = parseFloat(document.getElementById('in-Ppost').value);
      params.rho = parseFloat(document.getElementById('in-rho').value);
      params.q = parseFloat(document.getElementById('in-q').value);
      invalidatePdeResult();
      updateKPIs();
    }

    async function runPdeSolver() {
      const button = document.getElementById('btn-run-pde');
      if (button.disabled) return;
      if (femResult) {
        simPlaying = false;
        document.getElementById('btn-play-pause').textContent = 'Play';
      }
      const requestRevision = solveRevision;
      const runStatus = document.getElementById('pde-run-status');
      button.disabled = true;
      button.textContent = 'Calculating…';
      runStatus.textContent = femResult ? 'Solving new settings; the previous scenario remains visible.' : 'Solving the requested scenario…';
      document.getElementById('pde-story-title').textContent = femResult ? 'Solving new settings' : 'Calculating this scenario';
      document.getElementById('pde-story-copy').textContent = femResult
        ? 'The last completed result stays visible until the new solve returns a complete, validated field.'
        : 'The numerical model is calculating concentration through the vitreous and the modeled target.';
      const started = performance.now();
      try {
        const response = await fetch('/api/solve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            a: params.a,
            D: params.D,
            P_ant: params.Pant,
            P_post: params.Ppost,
            rho: params.rho,
            q: params.q,
            C_ref: CONST.Cref
          })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || `Server returned ${response.status}`);
        if (requestRevision !== solveRevision) return;
        const field = result.field;
        if (!field || !Array.isArray(field.times_days) || !Array.isArray(field.concentration_ug_per_mL) || !Array.isArray(field.inside_mask) ||
            field.times_days.length < 2 || field.times_days.length !== field.concentration_ug_per_mL.length ||
            field.concentration_ug_per_mL.some(frame => !Array.isArray(frame) || frame.length !== field.inside_mask.length || frame.some(value => !Number.isFinite(value) || value < 0)) ||
            field.times_days.some((day, index) => !Number.isFinite(day) || (index > 0 && day <= field.times_days[index - 1])) ||
            !Number.isFinite(result.metrics?.E_mass_max) || result.metrics.E_mass_max > 0.001) {
          throw new Error('The solver response did not pass field, timestamp, or mass-balance validation.');
        }

        femResult = result;
        isShowingPreviousScenario = false;
        document.getElementById('cloud-legend-ref').textContent = result.fixed_parameters.C_ref.toFixed(2);
        updateCloudLegend(result.fixed_parameters.C_ref);
        lastStoryDay = -1;
        const { metrics: output, curves } = result;
        curveData = curves.time_days.map((t, index) => ({
          t,
          cmac: curves.target_proxy_ug_per_mL[index],
          cmix: curves.well_mixed_ug_per_mL[index],
          mass: curves.mass_ug[index]
        }));
        metrics = { T: output.T, thalf: output.t_half, Tmix: output.T_mix, cmax: output.Cmax };
        document.getElementById('kpi-status').textContent = output.status === 'resolved' ? 'Resolved' : `Censored at ${output.horizon.toFixed(0)} d`;
        document.getElementById('kpi-status').style.background = output.status === 'resolved' ? 'var(--sage-soft)' : 'var(--amber-soft)';
        document.getElementById('kpi-status').style.color = output.status === 'resolved' ? 'var(--text-main)' : 'var(--amber-text)';
        document.getElementById('badge-horizon').textContent = output.horizon.toFixed(0);
        document.getElementById('time-slider').max = output.horizon;
        document.getElementById('time-slider').step = '0.05';
        simTime = 0.0;
        simPlaying = false;
        const playButton = document.getElementById('btn-play-pause');
        playButton.disabled = Boolean(window.startEyeIntroduction);
        playButton.textContent = 'Play';
        updateKPIs();
        if (window.setEyeField) window.setEyeField(result);
        if (window.updateEyeParameters) window.updateEyeParameters(params, simTime);
        if (window.startEyeIntroduction) window.startEyeIntroduction();
        const elapsed = ((performance.now() - started) / 1000).toFixed(1);
        runStatus.textContent = output.status === 'resolved'
          ? `This modeled dose was followed for ${output.horizon.toFixed(0)} days; the calculated field fell below the selected reference level.`
          : `The run reached ${output.horizon.toFixed(0)} days while concentration remained in the modeled eye, so the duration estimate is incomplete.`;
        document.getElementById('pde-run-details').textContent = `Full-spheroid axisymmetric P1 FEM · on-axis posterior target proxy · ${output.n_nodes.toLocaleString()} nodes · ${output.n_steps.toLocaleString()} steps · ${elapsed} s · mass-balance error ${output.E_mass_max.toExponential(2)} · illustrative, not patient-specific.`;
        renderSimFrame();
      } catch (error) {
        if (requestRevision !== solveRevision) return;
        runStatus.textContent = `The scenario could not be calculated: ${error.message}.`;
        document.getElementById('pde-story-title').textContent = femResult ? 'Previous scenario retained' : 'The model could not finish this scenario';
        document.getElementById('pde-story-copy').textContent = femResult
          ? 'The previous completed result is still displayed. Check the solver and rerun the changed settings.'
          : 'Check that the local solver is running and that each setting is within its displayed range.';
      } finally {
        button.disabled = false;
        button.textContent = 'Run scenario';
        if (requestRevision !== solveRevision && document.getElementById('auto-solve-on-change')?.checked) queueAutoSolve(0);
      }
    }

    function setCref(val) {
      CONST.Cref = val;
      document.querySelectorAll('.cref-opt').forEach(b => b.classList.remove('active'));
      const btn = document.getElementById('cref-' + val.toFixed(2));
      if (btn) btn.classList.add('active');
      const cloudReference = document.getElementById('cloud-legend-ref');
      if (cloudReference) cloudReference.textContent = displayedCref().toFixed(2);
      updateCloudLegend(displayedCref());
      invalidatePdeResult();
    }

    function updateCloudLegend(reference) {
      const legend = document.querySelector('.legend-overlay');
      if (!legend) return;
      const minimum = Number(document.getElementById('concentration-floor')?.value ?? 0.01);
      const maximum = Number(document.getElementById('concentration-ceiling')?.value ?? 1000);
      const position = value => {
        const fraction = Math.max(0, Math.min(1, (Math.log10(value) - Math.log10(minimum)) / (Math.log10(maximum) - Math.log10(minimum))));
        return `${(fraction * 100).toFixed(2)}%`;
      };
      legend.style.setProperty('--cloud-ref-pos', position(reference));
      legend.style.setProperty('--cloud-one-pos', position(1));
      legend.style.setProperty('--cloud-ten-pos', position(10));
      legend.style.setProperty('--cloud-hundred-pos', position(100));
      const floorLabel = document.getElementById('cloud-legend-min');
      const ceilingLabel = document.getElementById('cloud-legend-max');
      if (floorLabel) floorLabel.textContent = minimum.toString();
      if (ceilingLabel) ceilingLabel.textContent = maximum.toLocaleString();
    }

    document.getElementById('concentration-floor')?.addEventListener('change', () => updateCloudLegend(CONST.Cref));
    document.getElementById('concentration-ceiling')?.addEventListener('change', () => updateCloudLegend(CONST.Cref));
    updateCloudLegend(CONST.Cref);

    function triggerReinjection() {
      simTime = 0.0;
      simPlaying = true;
      document.getElementById('btn-play-pause').textContent = 'Pause';
      renderSimFrame();
    }

    function toggleSimPlay() {
      if (!femResult) {
        document.getElementById('pde-run-status').textContent = 'Calculate a scenario before playing its timeline.';
        return;
      }
      simPlaying = !simPlaying;
      document.getElementById('btn-play-pause').textContent = simPlaying ? 'Pause' : 'Play';
    }

    function resetSimBaseline() {
      applySimPreset('baseline');
    }

    function applySimPreset(preset) {
      const presets = {
        baseline:  { a: 8.89,  D: 9.24,  Pant: 16.50, Ppost: 0.156, rho: 0.25, q: 0.00 },
        fast:      { a: 8.40,  D: 13.20, Pant: 31.50, Ppost: 0.195, rho: 0.35, q: 0.20 },
        myopic:    { a: 10.55, D: 8.80,  Pant: 14.00, Ppost: 0.140, rho: 0.25, q: 0.00 },
        posterior: { a: 8.89,  D: 9.24,  Pant: 16.50, Ppost: 0.156, rho: 0.12, q: -0.36 }
      };
      const p = presets[preset] || presets.baseline;
      document.getElementById('in-a').value = p.a;
      document.getElementById('in-D').value = p.D;
      document.getElementById('in-Pant').value = p.Pant;
      document.getElementById('in-Ppost').value = p.Ppost;
      document.getElementById('in-rho').value = p.rho;
      document.getElementById('in-q').value = p.q;
      if (preset === 'baseline') setCref(0.12);
      simTime = 0.0;
      handleParamInput();
    }

    function onTimeScrub(v) {
      simTime = parseFloat(v);
      simPlaying = false;
      document.getElementById('btn-play-pause').textContent = 'Play';
      renderSimFrame();
    }

    function toggleSlice3D() {
      slice3D = !slice3D;
      document.getElementById('btn-slice').textContent = slice3D ? 'Cross-Section: ON' : 'Cross-Section: OFF';
      render3DEye(simTime);
    }

    function resetView3D() {
      if (window.resetEyeView) {
        window.resetEyeView();
        return;
      }
      cam3D = { yaw: 0.55, pitch: 0.26, zoom: 1.0 };
      render3DEye(simTime);
    }

    // Native 3D Perspective Projection Renderer for the Oblate Eye
    function project3D(x, y, z, w, h) {
      const cy = Math.cos(cam3D.yaw), sy = Math.sin(cam3D.yaw);
      const cp = Math.cos(cam3D.pitch), sp = Math.sin(cam3D.pitch);

      // Rotate around Y (vertical) then X
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;

      const fov = 44;
      const scale = ((Math.min(w, h) * 0.42) / 12.5) * cam3D.zoom * (fov / (fov + z2));
      return {
        sx: w * 0.5 + x1 * scale,
        sy: h * 0.52 - y2 * scale,
        depth: z2,
        scale
      };
    }

    function render3DEye(t) {
      if (window.updateEyeParameters) {
        window.updateEyeParameters(params, t);
        return;
      }
      const canvas = document.getElementById('eye3dCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);
      const isDark = currentTheme === 'dark';

      const { a, D, rho, q } = params;
      const { b, RL, alpha, sigma, M0 } = CONST;

      // 1. Draw Wireframe Meridian & Latitude Rings of Oblate Spheroid (x=r*cos, y=z_axial, z=r*sin)
      const maxPhi = slice3D ? Math.PI * 1.45 : Math.PI * 2;
      ctx.strokeStyle = isDark ? 'rgba(205, 226, 219, 0.20)' : 'rgba(31, 50, 49, 0.16)';
      ctx.lineWidth = 1.1;

      // Latitude rings
      for (let lat = -0.8; lat <= 0.85; lat += 0.4) {
        const yPos = a * lat;
        const rRing = b * Math.sqrt(Math.max(0, 1 - lat * lat));
        ctx.beginPath();
        for (let s = 0; s <= 40; s++) {
          const phi = (s / 40) * maxPhi;
          const p = project3D(rRing * Math.cos(phi), yPos, rRing * Math.sin(phi), w, h);
          if (s === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
      }

      // Longitude meridians
      for (let m = 0; m < 8; m++) {
        const phi = (m / 8) * maxPhi;
        ctx.beginPath();
        for (let s = 0; s <= 32; s++) {
          const theta = -Math.PI / 2 + (s / 32) * Math.PI;
          const rVal = b * Math.cos(theta);
          const yVal = a * Math.sin(theta);
          const p = project3D(rVal * Math.cos(phi), yVal, rVal * Math.sin(phi), w, h);
          if (s === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
      }

      // 2. Anterior Exit Ring (P_ant at y = alpha * a)
      const yAnt = alpha * a;
      const rAnt = b * Math.sqrt(Math.max(0.05, 1 - alpha * alpha));
      ctx.strokeStyle = '#3B9A8C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let s = 0; s <= 44; s++) {
        const phi = (s / 44) * Math.PI * 2;
        const p = project3D(rAnt * Math.cos(phi), yAnt, rAnt * Math.sin(phi), w, h);
        if (s === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();

      // 3. Anterior Lens Proxy (blue-tinted ellipsoid cap at top y = a * 0.92)
      const lensP = project3D(0, a * 0.92, 0, w, h);
      ctx.fillStyle = 'rgba(94, 140, 179, 0.72)';
      ctx.strokeStyle = isDark ? '#C8D9D3' : '#351319';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(lensP.sx, lensP.sy, RL * lensP.scale, RL * 0.36 * lensP.scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 4. Posterior Macular Target Patch (coral disc at bottom y = -a)
      const macP = project3D(0, -a, 0, w, h);
      ctx.fillStyle = '#9F4149';
      ctx.strokeStyle = isDark ? '#C8D9D3' : '#351319';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(macP.sx, macP.sy, CONST.rmac * macP.scale * 1.35, CONST.rmac * macP.scale * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // The FEM viewer owns concentration rendering. Keep this fallback anatomical only.
    }

    function renderHeatmap(t) {
      renderFemProfile(t);
    }

    function renderFemProfile(t) {
      const canvas = document.getElementById('heatmapCanvas');
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
      const w = rect.width;
      const h = rect.height;
      const isDark = currentTheme === 'dark';
      const background = isDark ? '#101A17' : '#F7FAF8';
      const foreground = isDark ? '#D8E5DF' : '#334743';
      const muted = isDark ? '#91A7A0' : '#6A7D77';
      const gridColor = isDark ? 'rgba(190, 215, 205, 0.15)' : 'rgba(62, 91, 82, 0.14)';
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);

      const pad = { left: 58, right: 18, top: 24, bottom: 30 };
      const plotW = w - pad.left - pad.right;
      const plotH = h - pad.top - pad.bottom;
      if (!femResult) {
        ctx.fillStyle = muted;
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Run a scenario to see how concentration changes along the eye', w / 2, h / 2);
        ctx.textAlign = 'left';
        return;
      }

      const field = femResult.field;
      const runA = femResult.inputs.a;
      const runB = femResult.fixed_parameters.b ?? CONST.b;
      const runRho = femResult.inputs.rho;
      const runQ = femResult.inputs.q;
      const runCref = displayedCref();
      const times = field.times_days;
      let upper = times.findIndex(day => day >= t);
      if (upper < 0) upper = times.length - 1;
      const lower = Math.max(0, upper - (times[upper] > t ? 1 : 0));
      const span = times[upper] - times[lower];
      const fraction = span > 0 ? Math.max(0, Math.min(1, (t - times[lower]) / span)) : 0;
      const nr = field.radial_mm.length;
      const nz = field.axial_mm.length;
      const first = field.concentration_ug_per_mL[lower];
      const second = field.concentration_ug_per_mL[upper];
      const mask = field.inside_mask;
      const targetRadius = runRho * runB;
      let radialIndex = 0;
      for (let index = 1; index < nr; index++) {
        if (Math.abs(field.radial_mm[index] - targetRadius) < Math.abs(field.radial_mm[radialIndex] - targetRadius)) radialIndex = index;
      }
      const profile = [];
      for (let zIndex = 0; zIndex < nz; zIndex++) {
        const flatIndex = zIndex * nr + radialIndex;
        if (!mask[flatIndex]) continue;
        profile.push({
          z: field.axial_mm[zIndex],
          concentration: Math.max(0, first[flatIndex] + (second[flatIndex] - first[flatIndex]) * fraction)
        });
      }
      const positive = profile.map(point => point.concentration).filter(value => value > 0);
      const maxValue = Math.max(...positive, 1e-6);
      const yMin = Math.max(1e-7, Math.min(runCref / 10, maxValue / 100000));
      const yMax = Math.max(runCref * 10, maxValue * 1.25, yMin * 10000);
      const logMin = Math.log10(yMin);
      const logMax = Math.log10(yMax);
      const xAt = z => pad.left + ((z + runA) / (2 * runA)) * plotW;
      const yAt = concentration => pad.top + (1 - (Math.log10(Math.max(yMin, concentration)) - logMin) / (logMax - logMin)) * plotH;

      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'right';
      for (let exponent = Math.ceil(logMin); exponent <= Math.floor(logMax); exponent++) {
        const value = 10 ** exponent;
        const y = yAt(value);
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(w - pad.right, y);
        ctx.stroke();
        ctx.fillStyle = muted;
        ctx.fillText(value >= 1 ? `${value}` : `${value}`, pad.left - 7, y + 3);
      }

      ctx.strokeStyle = gridColor;
      ctx.beginPath();
      ctx.moveTo(pad.left, pad.top);
      ctx.lineTo(pad.left, h - pad.bottom);
      ctx.lineTo(w - pad.right, h - pad.bottom);
      ctx.stroke();

      const referenceY = yAt(runCref);
      if (referenceY >= pad.top && referenceY <= h - pad.bottom) {
        ctx.save();
        ctx.strokeStyle = '#D65D48';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pad.left, referenceY);
        ctx.lineTo(w - pad.right, referenceY);
        ctx.stroke();
        ctx.restore();
        ctx.textAlign = 'left';
        ctx.fillStyle = '#C94E3C';
        ctx.font = '600 10px sans-serif';
        ctx.fillText(`Cref ${runCref.toFixed(2)}`, pad.left + 5, referenceY - 5);
      }

      const injectionDepth = runA * runQ;
      const injectionX = xAt(injectionDepth);
      ctx.save();
      ctx.strokeStyle = '#D69A2D';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(injectionX, pad.top);
      ctx.lineTo(injectionX, h - pad.bottom);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      let hasSegment = false;
      for (const point of profile) {
        if (point.concentration <= 0) {
          hasSegment = false;
          continue;
        }
        const x = xAt(point.z);
        const y = yAt(point.concentration);
        if (hasSegment) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
        hasSegment = true;
      }
      ctx.strokeStyle = '#16857C';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.stroke();

      const peak = profile.length
        ? profile.reduce((best, point) => point.concentration > best.concentration ? point : best, profile[0])
        : null;
      if (peak && peak.concentration > 0) {
        ctx.beginPath();
        ctx.arc(xAt(peak.z), yAt(peak.concentration), 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#16857C';
        ctx.fill();
      }

      const injectionLabel = document.getElementById('profile-injection-label');
      const crefLabel = document.getElementById('profile-cref');
      if (injectionLabel) injectionLabel.textContent = `Injection depth: ${injectionDepth.toFixed(1)} mm`;
      if (crefLabel) crefLabel.textContent = runCref.toFixed(2);

      ctx.textAlign = 'center';
      ctx.fillStyle = foreground;
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`−${runA.toFixed(1)}`, pad.left, h - 9);
      ctx.textAlign = 'right';
      ctx.fillText(`+${runA.toFixed(1)}`, w - pad.right, h - 9);
      ctx.save();
      ctx.translate(13, pad.top + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = foreground;
      ctx.fillText('Concentration (µg/mL, log scale)', 0, 0);
      ctx.restore();
      ctx.textAlign = 'right';
      ctx.fillStyle = muted;
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(`t = ${t.toFixed(2)} d · r₀ = ${targetRadius.toFixed(2)} mm`, w - pad.right, 14);
    }

    // Macular Concentration C_mac(t) Curve Renderer
    function renderCurve(t) {
      const canvas = document.getElementById('curveCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);
      const isDark = currentTheme === 'dark';
      ctx.fillStyle = isDark ? '#101A17' : '#F7FAF8';
      ctx.fillRect(0, 0, w, h);

      if (!curveData.length) return;

      const pad = { l: 36, r: 12, t: 14, b: 22 };
      const pw = w - pad.l - pad.r;
      const ph = h - pad.t - pad.b;

      const maxC = Math.max(2.0, ...curveData.map(p => Math.max(p.cmac, p.cmix * 0.35)));
      const horizon = femResult ? femResult.metrics.horizon : 60;
      const toX = d => pad.l + (d / horizon) * pw;
      const toY = c => pad.t + ph * (1 - Math.min(1, Math.sqrt(Math.max(0, c)) / Math.sqrt(maxC)));

      const runCref = displayedCref();
      const yRef = toY(runCref);

      // Shaded Therapeutic Area
      ctx.beginPath();
      ctx.moveTo(toX(0), yRef);
      curveData.forEach(p => ctx.lineTo(toX(p.t), Math.min(yRef, toY(p.cmac))));
      ctx.lineTo(toX(horizon), yRef);
      ctx.closePath();
      ctx.fillStyle = 'rgba(224, 109, 83, 0.22)';
      ctx.fill();

      // Axes
      ctx.strokeStyle = isDark ? '#354640' : '#DDD5C7';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.l, pad.t);
      ctx.lineTo(pad.l, pad.t + ph);
      ctx.lineTo(pad.l + pw, pad.t + ph);
      ctx.stroke();

      // Reference Threshold Line
      ctx.save();
      ctx.strokeStyle = '#9F4149';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.l, yRef);
      ctx.lineTo(pad.l + pw, yRef);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#9F4149';
      ctx.font = '700 10px monospace';
      ctx.fillText(`Cref=${runCref.toFixed(2)}`, pad.l + 4, yRef - 4);

      // Well-Mixed Curve C_mix(t)
      ctx.save();
      ctx.strokeStyle = isDark ? '#77B9A8' : '#84595A';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      curveData.forEach((p, i) => {
        if (i === 0) ctx.moveTo(toX(p.t), toY(p.cmix));
        else ctx.lineTo(toX(p.t), toY(p.cmix));
      });
      ctx.stroke();
      ctx.restore();

      // Spatial PDE Curve C_mac(t)
      ctx.strokeStyle = isDark ? '#F9EBE6' : '#351319';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      curveData.forEach((p, i) => {
        if (i === 0) ctx.moveTo(toX(p.t), toY(p.cmac));
        else ctx.lineTo(toX(p.t), toY(p.cmac));
      });
      ctx.stroke();

      // Playhead Marker
      let idx = curveData.findIndex(point => point.t >= t);
      if (idx < 0) idx = curveData.length - 1;
      const before = curveData[Math.max(0, idx - 1)];
      const after = curveData[idx];
      const span = after.t - before.t;
      const fraction = span > 0 ? Math.max(0, Math.min(1, (t - before.t) / span)) : 0;
      const cur = {
        t,
        cmac: before.cmac + (after.cmac - before.cmac) * fraction,
        cmix: before.cmix + (after.cmix - before.cmix) * fraction
      };
      if (cur) {
        const cx = toX(cur.t);
        const cy = toY(cur.cmac);

        ctx.strokeStyle = isDark ? 'rgba(230, 239, 235, 0.38)' : 'rgba(31, 50, 49, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, pad.t);
        ctx.lineTo(cx, pad.t + ph);
        ctx.stroke();

        ctx.fillStyle = '#E8B84B';
        ctx.strokeStyle = isDark ? '#F9EBE6' : '#351319';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        document.getElementById('kpi-cmac-now').textContent = `${cur.cmac.toFixed(3)} µg/mL`;
        const st = document.getElementById('kpi-status');
        if (!isShowingPreviousScenario) {
          if (cur.cmac >= runCref) {
            st.textContent = 'Above study reference';
            st.style.background = 'var(--rail-dark)';
            st.style.color = '#FFFFFF';
          } else {
            st.textContent = 'Below study reference';
            st.style.background = 'var(--amber-soft)';
            st.style.color = 'var(--amber-text)';
          }
        }
        updateResultStory(cur);
      }

      ctx.fillStyle = isDark ? '#A7BDB6' : '#6E4F51';
      ctx.font = '500 10px monospace';
      [0, horizon / 4, horizon / 2, horizon * 3 / 4, horizon].forEach(d => ctx.fillText(`${d.toFixed(0)}d`, toX(d) - 7, h - 5));
    }

    function updateResultStory(current) {
      const storyDay = Number(current.t.toFixed(1));
      if (simPlaying) {
        const playbackMark = Math.floor(current.t * 2);
        if (playbackMark === lastStoryDay) return;
        lastStoryDay = playbackMark;
      } else {
        if (storyDay === lastStoryDay) return;
        lastStoryDay = storyDay;
      }

      const title = document.getElementById('pde-story-title');
      const copy = document.getElementById('pde-story-copy');
      if (!title || !copy || !femResult) return;

      const threshold = displayedCref();
      const reading = current.cmac;
      const run = femResult.metrics;
      let moment;
      if (reading >= threshold) {
      title.textContent = isShowingPreviousScenario ? 'Showing previous scenario: target above reference' : 'The modeled target is above the reference';
        moment = `At day ${storyDay.toFixed(1)}, the modeled level at the back-of-eye target is ${reading.toFixed(3)} µg/mL, above the selected ${threshold.toFixed(2)} µg/mL reference.`;
      } else if (run.t_entry !== null && current.t < run.t_entry) {
        title.textContent = isShowingPreviousScenario ? 'Showing previous scenario: target not at reference yet' : 'The modeled dose has not reached the reference at the target yet';
        moment = `At day ${storyDay.toFixed(1)}, the target level is ${reading.toFixed(3)} µg/mL. This run's first crossing is estimated near day ${run.t_entry.toFixed(1)}.`;
      } else {
        title.textContent = isShowingPreviousScenario ? 'Showing previous scenario: target below reference' : 'The modeled target is below the reference';
        moment = `At day ${storyDay.toFixed(1)}, the modeled level at the back-of-eye target is ${reading.toFixed(3)} µg/mL, below the selected ${threshold.toFixed(2)} µg/mL reference.`;
      }

      const targetStillAboveAtEnd = run.t_exit !== null && Math.abs(run.t_exit - run.horizon) < 0.051;
      const duration = targetStillAboveAtEnd
        ? `At day ${run.horizon.toFixed(0)}, the target was still above the reference; its total time may be longer than ${run.T.toFixed(1)} days.`
        : `The target was above that reference for ${run.T.toFixed(1)} days in this run.`;
      const remainingField = run.status === 'censored' && !targetStillAboveAtEnd
        ? ` Some concentration remained elsewhere in the modeled eye at day ${run.horizon.toFixed(0)}.`
        : '';
      copy.textContent = `${moment} ${duration}${remainingField} This is a model comparison, not a patient-specific treatment estimate.`;
    }

    function renderSimFrame() {
      document.getElementById('badge-day').textContent = simTime.toFixed(1);
      document.getElementById('time-slider').value = simTime;
      document.getElementById('lbl-time').textContent = `${simTime.toFixed(1)} d`;

      render3DEye(simTime);
      renderHeatmap(simTime);
      renderCurve(simTime);
    }

    function resizeAllSimCanvases() {
      renderSimFrame();
    }

    // 3D Orbit & Zoom Interactions
    function bind3DControls() {
      const wrap = document.getElementById('eye3d-wrap');
      if (!wrap) return;

      wrap.addEventListener('mousedown', e => {
        dragging3D = true;
        lastMouse = { x: e.clientX, y: e.clientY };
      });
      window.addEventListener('mouseup', () => { dragging3D = false; });
      window.addEventListener('mousemove', e => {
        if (!dragging3D) return;
        const dx = e.clientX - lastMouse.x;
        const dy = e.clientY - lastMouse.y;
        lastMouse = { x: e.clientX, y: e.clientY };
        cam3D.yaw -= dx * 0.008;
        cam3D.pitch = Math.max(-1.2, Math.min(1.2, cam3D.pitch + dy * 0.008));
        render3DEye(simTime);
      });

      wrap.addEventListener('touchstart', e => {
        if (e.touches.length === 1) {
          dragging3D = true;
          lastMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
      }, { passive: true });
      wrap.addEventListener('touchend', () => { dragging3D = false; });
      wrap.addEventListener('touchmove', e => {
        if (!dragging3D || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - lastMouse.x;
        const dy = e.touches[0].clientY - lastMouse.y;
        lastMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        cam3D.yaw -= dx * 0.008;
        cam3D.pitch = Math.max(-1.2, Math.min(1.2, cam3D.pitch + dy * 0.008));
        render3DEye(simTime);
      }, { passive: true });

      wrap.addEventListener('wheel', e => {
        e.preventDefault();
        cam3D.zoom = Math.max(0.6, Math.min(1.8, cam3D.zoom - e.deltaY * 0.001));
        render3DEye(simTime);
      }, { passive: false });
    }

    // =========================================================================
    // 5. TAB 4: LITERATURE COMPARISON MATRIX
    // =========================================================================
    const litStudies = [
      {
        authors: 'Lamirande et al. (2024)',
        journal: 'IOVS, 65(12)',
        tag: 'spatial',
        method: 'Mean First-Passage-Time Modeling',
        finding: 'Showed ocular geometry and injection site alter drug residence time, with predominantly anterior elimination.',
        gap: 'Provides residence-time statistics rather than full local macular concentration-time curves C_mac(t).',
        bridge: 'Adapts their oblate geometry and Fab permeability priors into a transient PDE solving explicit macular concentration curves.'
      },
      {
        authors: 'Chowdhury (2026)',
        journal: 'PLOS One, 21(5)',
        tag: 'spatial',
        method: 'Convection-Diffusion & Darcy Flow',
        finding: 'Predicted ranibizumab vitreous half-lives of 2.7–4.4 days and evaluated macular concentration against 0.12 µg/mL.',
        gap: 'Evaluated a limited scenario set; 0.12 µg/mL is an in-vitro reference requiring systematic parameter exploration.',
        bridge: 'Adopts the 500 µg dose and 0.12 µg/mL baseline across 1,000 Latin Hypercube eye parameter combinations.'
      },
      {
        authors: 'Sadeghi et al. (2024)',
        journal: 'IOVS, 65(11)',
        tag: 'pk',
        method: 'Compartmental vs. Spatial PK Review',
        finding: 'Contrasted well-mixed compartmental ODE models with spatially resolved ocular transport formulations.',
        gap: 'Well-mixed compartments cannot resolve internal concentration gradients between the injection site and retina.',
        bridge: 'Includes an analytical well-mixed comparator (Eq. 12) to measure the exact exposure shift caused by spatial gradients.'
      },
      {
        authors: 'Zhang et al. (2018)',
        journal: 'IOVS, 59(12)',
        tag: 'spatial',
        method: '3D Finite Element Transport Model',
        finding: 'Simulated diffusion, convection, and ocular barrier clearance validated against rabbit experiments and scaled to humans.',
        gap: 'High per-run computational cost restricts multi-patient cohort exploration across uncertain parameters.',
        bridge: 'Uses a verified 2D axisymmetric FEM formulation coupled with millisecond ML regression surrogates.'
      },
      {
        authors: 'Lamminsalo et al. (2022)',
        journal: 'Exp. Eye Research, 222',
        tag: 'pk',
        method: 'Anterior vs. Posterior Elimination Analysis',
        finding: 'Quantified predominantly anterior elimination in human and rabbit eyes alongside substantial inter-individual variability.',
        gap: 'Population averages do not determine how individual clearance uncertainty changes macular therapeutic duration.',
        bridge: 'Parameterizes anterior (P_ant) and posterior (P_post) Robin boundaries independently and ranks sensitivity via Sobol indices.'
      },
      {
        authors: 'Myers et al. (2023)',
        journal: 'CPT: Pharmacometrics Syst. Pharmacol.',
        tag: 'ml',
        method: 'ML Surrogates for Virtual Patients',
        finding: 'Accelerated quantitative systems pharmacology virtual-patient cohort generation using machine-learning surrogates.',
        gap: 'Addressed systemic virtual-patient screening rather than spatiotemporal ocular anti-VEGF exposure prediction.',
        bridge: 'Benchmarks Polynomial Ridge, Matérn 5/2 GPR, and XGBoost specifically for ranibizumab exposure T (target MAE <= 1 d).'
      }
    ];

    function renderLit(tag = 'all') {
      const grid = document.getElementById('lit-grid');
      const items = tag === 'all' ? litStudies : litStudies.filter(s => s.tag === tag);
      grid.innerHTML = items.map(st => `
        <article class="lit-card">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
              <strong class="serif" style="font-size:15.5px;">${st.authors}</strong>
              <span class="mono" style="font-size:10.5px; padding:2px 7px; border-radius:6px; background:var(--bg-warm); color:var(--text-muted);">${st.journal}</span>
            </div>
            <div style="font-size:12px; font-weight:700; color:var(--coral); margin-bottom:10px;">${st.method}</div>
            <p style="font-size:12.5px; margin-bottom:10px;"><strong>Key Finding:</strong> ${st.finding}</p>
            <div class="lit-gap"><strong>Identified Gap:</strong> ${st.gap}</div>
          </div>
          <div style="border-top:1px solid var(--border); padding-top:10px; font-size:12.5px;">
            <strong style="display:block; margin-bottom:2px;">Framework Contribution:</strong>
            <span style="color:var(--text-muted);">${st.bridge}</span>
          </div>
        </article>
      `).join('');
    }

    function filterLit(tag, btn) {
      document.querySelectorAll('#tab-literature .filter-pill').forEach(p => p.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderLit(tag);
    }

    // =========================================================================
    // 6. MAIN LOOP & INSTANT INITIALIZATION
    // =========================================================================
    let lastTs = performance.now();

    function loop(now) {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (activeTab === 'simulator' && simPlaying) {
        simTime += dt * 0.4;
        const horizon = femResult ? femResult.metrics.horizon : 60.0;
        if (simTime > horizon) simTime = 0.0;
        renderSimFrame();
      }
      requestAnimationFrame(loop);
    }

    window.addEventListener('resize', () => {
      redrawAllStoryCanvases();
      if (activeTab === 'simulator') resizeAllSimCanvases();
    });

    window.onload = function () {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      window.scrollTo(0, 0);
      initStoryReveal();
      redrawAllStoryCanvases();
      initGraphInteraction();
      initDynamicSceneScroll();
      renderEquations('all');
      renderLit('all');
      simPlaying = false;
      document.getElementById('btn-play-pause').textContent = 'Play';
      updateCloudLegend(CONST.Cref);
      updateKPIs();
      requestAnimationFrame(loop);
    };

