const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

canvas.width = 640;
canvas.height = 480;

let angle = 0;
let time = 0;

// smoothing memory
let smoothL = { x: 0, y: 0 };
let smoothR = { x: 0, y: 0 };

function lerp(a, b, n) {
  return a + (b - a) * n;
}

/* ================= CAMERA ================= */
navigator.mediaDevices.getUserMedia({ video: true })
.then(stream => {
  video.srcObject = stream;
  video.play();
});

/* ================= MEDIAPIPE ================= */
const hands = new Hands({
  locateFile: file =>
    `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
  maxNumHands: 2,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7
});

hands.onResults(onResults);

const camera = new Camera(video, {
  onFrame: async () => {
    await hands.send({ image: video });
  },
  width: 640,
  height: 480
});
camera.start();

/* ================= PALM FACING CHECK ================= */
function isPalmFacingCamera(hand) {
  const z0 = hand[0].z;   // wrist
  const z5 = hand[5].z;   // index base
  const z17 = hand[17].z; // pinky base

  const avgZ = (z0 + z5 + z17) / 3;

  // 👉 tweak threshold if needed
  return avgZ < -0.02;
}

/* ================= SPARKLES ================= */
function drawSparkles(x, y) {
  for (let i = 0; i < 18; i++) {
    let a = time * 0.05 + i;
    let r = 85 + Math.sin(time * 0.1 + i) * 10;

    let px = x + Math.cos(a) * r;
    let py = y + Math.sin(a) * r;

    ctx.beginPath();
    ctx.arc(px, py, Math.random() * 2 + 1, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,200,80,0.9)";
    ctx.shadowBlur = 15;
    ctx.shadowColor = "orange";
    ctx.fill();
  }
}

/* ================= MAGIC SHIELD ================= */
function drawMagicShield(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  for (let i = 0; i < 4; i++) {
    let hue = (time * 4 + i * 45) % 360;
    let pulse = Math.sin(time * 0.08 + i) * 4;

    ctx.beginPath();
    ctx.arc(0, 0, 55 + i * 12 + pulse, 0, Math.PI * 1.6);

    ctx.strokeStyle = `hsla(${hue},100%,55%,${0.8 - i * 0.15})`;
    ctx.lineWidth = 3;
    ctx.shadowBlur = 30;
    ctx.shadowColor = `hsla(${hue},100%,60%,1)`;
    ctx.stroke();

    ctx.rotate(Math.PI / 7);
  }

  ctx.restore();
  drawSparkles(x, y);
}

/* ================= ENERGY LINE ================= */
function drawEnergyLine(x1, y1, x2, y2) {
  let cx = (x1 + x2) / 2;
  let cy = Math.min(y1, y2) - 80 + Math.sin(time * 0.05) * 20;

  ctx.setLineDash([18, 14]);
  ctx.lineDashOffset = -time * 10;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);

  ctx.strokeStyle = "rgba(0,255,180,0.35)";
  ctx.lineWidth = 10;
  ctx.shadowBlur = 35;
  ctx.shadowColor = "#00ffcc";
  ctx.stroke();

  ctx.strokeStyle = "#00ff99";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.setLineDash([]);
}

/* ================= MAIN LOOP ================= */
function onResults(results) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (results.multiHandLandmarks && results.multiHandLandmarks.length === 2) {

    const handL = results.multiHandLandmarks[0];
    const handR = results.multiHandLandmarks[1];

    // ❌ if palms not facing camera → NO SHIELD
    if (!isPalmFacingCamera(handL) || !isPalmFacingCamera(handR)) return;

    const l = handL[0];
    const r = handR[0];

    let lx = l.x * canvas.width;
    let ly = l.y * canvas.height;
    let rx = r.x * canvas.width;
    let ry = r.y * canvas.height;

    smoothL.x = lerp(smoothL.x || lx, lx, 0.25);
    smoothL.y = lerp(smoothL.y || ly, ly, 0.25);
    smoothR.x = lerp(smoothR.x || rx, rx, 0.25);
    smoothR.y = lerp(smoothR.y || ry, ry, 0.25);

    drawMagicShield(smoothL.x, smoothL.y);
    drawMagicShield(smoothR.x, smoothR.y);
    drawEnergyLine(
      smoothL.x, smoothL.y,
      smoothR.x, smoothR.y
    );
  }

  angle += 0.04;
  time += 0.6;
}
