/* ロゴの左右に、光の線と粒子が重なる波を描く。 */
(() => {
  const canvas = document.querySelector("#waves");
  const ctx = canvas.getContext("2d");
  const overlay = document.querySelector("#pointer-effects");
  const ink = overlay.getContext("2d");
  if (!ctx || !ink) return;

  const button = document.querySelector(".motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduced.matches;
  let visible = true;
  let width, height, frame, previous;
  let time = 0;
  let lastMove = 0;
  const pointer = { x: 0, y: 0, active: false, strength: 0 };
  const trail = [];
  let ripple;

  // スクロール量とヒーロー下端までの距離に応じて滑らかに減衰。
  function fade(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  function opacityAt(y) {
    const bottom = canvas.getBoundingClientRect().bottom;
    return fade(1 - window.scrollY / Math.min(height * .45, 360))
      * fade((bottom - y) / 110);
  }
  document.addEventListener("pointermove", event => {
    if (paused || event.pointerType !== "mouse") return;
    if (!opacityAt(event.clientY)) {
      pointer.active = false;
      return;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    lastMove = performance.now();
    if (!frame) sync();
  });
  document.documentElement.addEventListener("pointerleave", () => { pointer.active = false; });
  document.addEventListener("click", event => {
    if (paused || !event.detail || !opacityAt(event.clientY) || event.target.closest("button, a")) return;
    ripple = { x: event.clientX, y: event.clientY, start: time };
    if (!frame) sync();
  });
  function drawPointer() {
    ink.clearRect(0, 0, overlay.clientWidth, overlay.clientHeight);
    ink.save();
    if (pointer.strength > .01) {
      const { x, y } = pointer;
      const strength = pointer.strength * opacityAt(y);
      const glow = ink.createRadialGradient(x, y, 0, x, y, 76);
      const color = x < width / 2 ? "#42ccff" : "#b068ff";
      glow.addColorStop(0, color);
      glow.addColorStop(.14, color + "55");
      glow.addColorStop(1, color + "00");
      ink.globalAlpha = strength * .32;
      ink.fillStyle = glow;
      ink.fillRect(x - 76, y - 76, 152, 152);
      ink.strokeStyle = color;
      for (let i = 1; i < trail.length; i++) {
        ink.globalAlpha = strength * .55 * i / trail.length;
        ink.lineWidth = 1.6 * i / trail.length;
        ink.beginPath();
        ink.moveTo(trail[i - 1].x, trail[i - 1].y);
        ink.lineTo(trail[i].x, trail[i].y);
        ink.stroke();
      }
    }
    if (ripple) {
      const progress = Math.min(1, (time - ripple.start) / .75);
      ink.globalAlpha = opacityAt(ripple.y) * (1 - progress) ** 2;
      ink.strokeStyle = "#b1ddff";
      ink.lineWidth = 1.5;
      ink.beginPath();
      ink.arc(ripple.x, ripple.y, 160 * (1 - (1 - progress) ** 2), 0, Math.PI * 2);
      ink.stroke();
      if (progress === 1) ripple = null;
    }
    ink.restore();
  }
  const stars = Array.from({length: 420}, () => ({
    x: Math.random(), y: Math.random(), phase: Math.random() * 6.28
  }));

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    for (const star of stars) {
      const size = .45 + star.phase * .24;
      ctx.globalAlpha = .28 + .24 * Math.sin(time + star.phase);
      ctx.fillStyle = star.x < .5 ? "#83ceff" : "#bfabff";
      ctx.fillRect(star.x * width, ((star.y - time * .006) % 1 + 1) % 1 * height, size, size);
    }

    // 各端から中央へ向かって減衰させ、ロゴの周囲に余白を残す。
    const localY = pointer.y - canvas.getBoundingClientRect().top;
    const narrow = width < 721;
    const span = width * .65;
    const amplitude = Math.min(height * .21, width * .25);
    for (const side of [0, 1]) {
      ctx.save();
      if (side) {
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
      }
      const gradient = ctx.createLinearGradient(0, 0, span, 0);
      gradient.addColorStop(0, side ? "#b245ff" : "#096aff");
      gradient.addColorStop(.19, side ? "#8550ff" : "#04bcff");
      gradient.addColorStop(.46, side ? "#5837ef80" : "#125aff80");
      gradient.addColorStop(.82, "#4828bb00");
      ctx.strokeStyle = ctx.fillStyle = gradient;
      const phase = time * .52 + side * 2;
      const base = height * (narrow ? (side ? .73 : .22) : .54);
      const steps = Math.ceil(span / 5);
      // 同じ列の全ての線に共通する、マウス方向への変位。
      const cursorX = side ? width - pointer.x : pointer.x;
      const bend = new Float32Array(steps + 1);
      if (pointer.strength > .01 && localY >= 0 && localY <= height) {
        for (let i = 0; i <= steps; i++) {
          const distance = (i * span / steps - cursorX) / 180;
          bend[i] = (localY - base) * .42 * pointer.strength * Math.exp(-distance * distance);
        }
      }
      for (let row = 0; row < 76; row++) {
        const depth = row / 75;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = u * span;
          const wave = Math.sin(u * 7 - phase + depth * 2.9)
            + .48 * Math.sin(u * 11 + phase - depth * 3.7)
            + .28 * Math.cos(u * 5 - time * .75 + depth * 5);
          const y = base + bend[i] + amplitude * (wave * (1 - u) + (depth - .5) * .75);
          ctx.lineTo(x, y);
          if (row % 2 === 0 && i % 2 === 0) {
            ctx.globalAlpha = .68;
            ctx.fillRect(x, y, 1.6, 1.6);
          }
        }
        const edge = row === 0 || row === 75;
        ctx.globalAlpha = edge ? .85 : .23;
        ctx.lineWidth = edge ? 1.35 : .55;
        ctx.stroke();
        ctx.globalAlpha = .023;
        ctx.lineWidth = 18;
        ctx.stroke();
      }
      ctx.restore();
    }

  }

  function resize() {
    const scale = Math.min(devicePixelRatio, 1.5);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.scale(scale, scale);
    overlay.width = overlay.clientWidth * scale;
    overlay.height = overlay.clientHeight * scale;
    ink.scale(scale, scale);
    drawPointer();
    draw();
  }

  function animate(now) {
    if (now - previous >= 32) {
      time += Math.min(now - previous, 80) / 1000;
      previous = now;
      if (now - lastMove > 100) pointer.active = false;
      pointer.strength += (Number(pointer.active) - pointer.strength) * .35;
      if (pointer.active) trail.push({ x: pointer.x, y: pointer.y });
      if (!pointer.active || trail.length > 4) trail.shift();
      drawPointer();
      if (visible) draw();
      if (!visible && !pointer.active && pointer.strength <= .01 && !ripple) {
        frame = null;
        return;
      }
    }
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    button.classList.toggle("paused", paused);
    cancelAnimationFrame(frame);
    frame = null;
    if (paused || document.hidden) {
      pointer.active = false;
      pointer.strength = 0;
      trail.length = 0;
      ripple = null;
      drawPointer();
      if (paused) draw();
      return;
    }
    previous = performance.now();
    frame = requestAnimationFrame(animate);
  }

  button.hidden = false;
  button.addEventListener("click", () => { paused = !paused; sync(); });
  reduced.addEventListener("change", () => { paused = reduced.matches; sync(); });
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(overlay);
  resize();
  sync();
})();
