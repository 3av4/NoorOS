/** Pointer dragging and maximize for the single currently open desktop window. */
export function enableWindowControls(element: HTMLElement): () => void {
  const header = element.querySelector<HTMLElement>('.window-header');
  const maximize = element.querySelector<HTMLButtonElement>('.window-maximize');
  if (!header || !maximize) return () => undefined;
  const abort = new AbortController();
  const options = { signal: abort.signal };
  let dragging = false;
  let pointerId = -1;
  let offsetX = 0;
  let offsetY = 0;

  const clampPosition = () => {
    if (!element.style.left || element.classList.contains('maximized')) return;
    const rect = element.getBoundingClientRect();
    element.style.left = `${Math.max(0, Math.min(rect.left, innerWidth - Math.min(rect.width, innerWidth)))}px`;
    element.style.top = `${Math.max(0, Math.min(rect.top, innerHeight - Math.min(rect.height, innerHeight)))}px`;
  };
  header.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.pointerType === 'touch' || innerWidth < 700 || element.classList.contains('maximized') || (event.target as Element).closest('button')) return;
    const rect = element.getBoundingClientRect();
    dragging = true; pointerId = event.pointerId;
    offsetX = event.clientX - rect.left; offsetY = event.clientY - rect.top;
    element.style.position = 'fixed'; element.style.left = `${rect.left}px`; element.style.top = `${rect.top}px`;
    header.setPointerCapture(pointerId); event.preventDefault();
  }, options);
  header.addEventListener('pointermove', event => {
    if (!dragging || event.pointerId !== pointerId) return;
    element.style.left = `${Math.max(0, Math.min(event.clientX - offsetX, innerWidth - element.offsetWidth))}px`;
    element.style.top = `${Math.max(0, Math.min(event.clientY - offsetY, innerHeight - element.offsetHeight))}px`;
  }, options);
  const stop = (event: PointerEvent) => { if (event.pointerId === pointerId) dragging = false; };
  header.addEventListener('pointerup', stop, options);
  header.addEventListener('pointercancel', stop, options);
  maximize.addEventListener('click', () => { element.classList.toggle('maximized'); clampPosition(); }, options);
  window.addEventListener('resize', clampPosition, options);
  return () => abort.abort();
}
