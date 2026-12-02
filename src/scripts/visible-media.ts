export function watchVisibility(element: Element, threshold: number, change: (visible: boolean) => void) {
  let inView = false;
  let visible = false;
  const sync = () => {
    const next = inView && !document.hidden;
    if (next === visible) return;
    visible = next;
    change(visible);
  };
  const observer = new IntersectionObserver((entries) => {
    const last = entries.at(-1);
    inView = !!last?.isIntersecting && last.intersectionRatio >= threshold;
    sync();
  }, { threshold });
  observer.observe(element);
  document.addEventListener('visibilitychange', sync);
}

export function playInline(video: HTMLVideoElement) {
  if (!video.hasAttribute('data-media-loaded')) {
    video.setAttribute('data-media-loaded', '');
    for (const source of video.querySelectorAll<HTMLSourceElement>('source[data-src]')) {
      source.src = source.dataset.src!;
    }
    video.muted = true;
    video.load();
  }
  return video.play();
}
