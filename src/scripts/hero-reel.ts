import { gsap } from 'gsap';
import { playInline, watchVisibility } from './visible-media';

export function initHeroReel(reel: HTMLElement) {
  const frames = Array.from(reel.querySelectorAll<HTMLElement>('[data-reel-frame]'));
  const titles = Array.from(reel.querySelectorAll<HTMLElement>('[data-reel-title]'));
  const choices = Array.from(reel.querySelectorAll<HTMLButtonElement>('[data-reel-choice]'));
  const videoElement = reel.querySelector<HTMLVideoElement>('[data-hero-video]');
  const dockElement = reel.querySelector<HTMLElement>('[data-reel-dock]');
  if (!videoElement || !dockElement || frames.length < 2) return;
  const video = videoElement;
  const dock = dockElement;

  let active = 0;
  let visible = false;
  let timer: gsap.core.Tween | undefined;
  let fade: gsap.core.Timeline | undefined;
  let zoom: gsap.core.Tween | undefined;
  let queued: { index: number; replay: boolean } | undefined;
  const openingMedia = frames[0].querySelectorAll('img, video');
  zoom = gsap.fromTo(openingMedia, { scale: 1 }, { scale: 1.12, duration: 8, ease: 'sine.out', paused: true });

  function schedule() {
    timer?.kill();
    if (visible && active > 0 && !dock.matches(':focus-within')) {
      timer = gsap.delayedCall(7, () => show(active < frames.length - 1 ? active + 1 : 1));
    }
  }

  function playFilm() {
    playInline(video).catch((error: DOMException) => {
      if (visible && active === 0 && error.name !== 'AbortError') show(1);
    });
  }

  function show(index: number, replay = false) {
    if (fade?.isActive()) {
      queued = { index, replay };
      return;
    }
    if (index === active && !replay) return;
    const previous = active;
    active = index;
    fade?.kill();
    zoom?.kill();
    timer?.kill();
    const next = frames[active];
    const outgoing = frames[previous];
    if (next !== outgoing) {
      gsap.set(frames.filter((frame) => frame !== next && frame !== outgoing), { opacity: 0, zIndex: 0 });
      gsap.set(outgoing, { opacity: 1, zIndex: 1 });
      gsap.set(next, { opacity: 0, zIndex: 2 });
      fade = gsap.timeline({ onComplete: () => {
        const selection = queued;
        queued = undefined;
        fade = undefined;
        if (selection) show(selection.index, selection.replay);
      } }).to(next, { opacity: 1, duration: 1.06, ease: 'sine.inOut' })
        .set(outgoing, { opacity: 0, zIndex: 0 });
    }
    titles.forEach((title, i) => { title.hidden = i !== active; });
    gsap.from(titles[active], { y: 6, opacity: 0, duration: .55, ease: 'sine.out', clearProps: 'opacity,transform' });
    choices.forEach((choice, i) => choice.setAttribute('aria-pressed', String(i === active)));

    if (active === 0) {
      zoom = gsap.fromTo(openingMedia, { scale: 1 }, { scale: 1.12, duration: 8, ease: 'sine.out', paused: !visible });
      if (replay && video.readyState > 0) video.currentTime = 0;
      if (visible) playFilm();
      return;
    }
    video.pause();
    const image = next.querySelector('img');
    if (image) zoom = gsap.fromTo(image, { scale: 1 }, { scale: 1.16, duration: 8, ease: 'sine.out', paused: !visible });
    schedule();
  }

  dock.hidden = false;
  choices.forEach((button, index) => button.addEventListener('click', () => show(index, index === 0)));
  dock.addEventListener('focusin', () => timer?.kill());
  dock.addEventListener('focusout', (event) => {
    if (!(event.relatedTarget instanceof Node) || !dock.contains(event.relatedTarget)) {
      // focus-within is updated after focusout dispatch.
      requestAnimationFrame(schedule);
    }
  });
  video.addEventListener('playing', () => {
    gsap.to(video, { opacity: 1, duration: .72, ease: 'sine.out' });
  }, { once: true });
  video.addEventListener('ended', () => { if (active === 0) show(1); });

  watchVisibility(reel, .18, (inView) => {
    visible = inView;
    if (!visible) {
      video.pause();
      timer?.kill();
      zoom?.pause();
      return;
    }
    if (active === 0 && !video.ended) { zoom?.resume(); playFilm(); }
    else {
      zoom?.resume();
      schedule();
    }
  });
}
