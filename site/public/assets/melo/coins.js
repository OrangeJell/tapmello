export function play(host, w, valid) {
  const canvas = document.createElement('canvas'),
    c = canvas.getContext('2d'),
    fox = new Image();
  fox.src = '/assets/melo.svg';
  canvas.width = 640;
  canvas.height = 520;
  canvas.tabIndex = 0;
  canvas.ariaLabel = w.catch;
  canvas.style.cssText = 'touch-action:none;width:100%;max-width:380px;border-radius:20px';
  const start = document.createElement('button');
  start.textContent = w.catch;
  host.append(canvas, start);
  let x = 320,
    y = 0,
    cx = 300,
    score = 0,
    turn = 0,
    last = 0;
  function draw() {
    c.fillStyle = '#30204d';
    c.fillRect(0, 0, 640, 520);
    c.fillStyle = '#ffdb52';
    c.beginPath();
    c.arc(cx, y, 23, 0, 7);
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = '#c87520';
    c.beginPath();
    c.arc(cx, y, 15, 0, 7);
    c.stroke();
    if (fox.naturalWidth) c.drawImage(fox, x - 65, 411, 130, 100);
    c.fillStyle = 'white';
    c.font = 'bold 32px system-ui';
    c.fillText(score + ' / 12', 24, 46);
  }
  draw();
  fox.onload = draw;
  function frame(t) {
    if (!valid()) return;
    y += Math.min(40, t - last) * (0.24 + turn * 0.016);
    last = t;
    if (y > 444) {
      if (Math.abs(cx - x) < 72) score++;
      cx = 40 + Math.random() * 560;
      y = -24;
      turn++;
    }
    draw();
    if (turn < 12) requestAnimationFrame(frame);
    else {
      start.hidden = false;
      start.textContent = w.again;
    }
  }
  function move(e) {
    const r = canvas.getBoundingClientRect();
    x = Math.max(55, Math.min(585, ((e.clientX - r.x) * 640) / r.width));
  }
  canvas.onpointermove = canvas.onpointerdown = move;
  canvas.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      x = Math.max(55, Math.min(585, x + (e.key === 'ArrowLeft' ? -44 : 44)));
    }
  };
  start.onclick = () => {
    score = turn = y = 0;
    last = performance.now();
    start.hidden = true;
    canvas.focus();
    requestAnimationFrame(frame);
  };
}
