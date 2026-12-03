export function animateCountUp(element: HTMLElement, from: number, to: number, durationMs = 900): void {
  if (from === to) {
    element.textContent = to.toLocaleString('en-US');
    return;
  }

  const start = performance.now();

  function tick(now: number): void {
    const progress = Math.min(1, (now - start) / durationMs);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = Math.round(from + (to - from) * eased);
    element.textContent = value.toLocaleString('en-US');
    if (progress < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}
