import { gsap } from 'gsap';
import { playInline, watchVisibility } from './visible-media';

export function initOcean(section: HTMLElement) {
  const path = section.querySelector<SVGPathElement>('[data-wave-mask]');
  const wakeEdge = section.querySelector<SVGPathElement>('[data-wave-edge]');
  const wake = section.querySelector<HTMLElement>('[data-wake-art]');
  const video = section.querySelector<HTMLVideoElement>('[data-ocean-video]');
  const actions = section.querySelector<HTMLElement>('.contact-actions');
  const letters = Array.from(section.querySelectorAll<HTMLElement>('[data-wave-letter]'));
  if (!path || !wakeEdge || !wake || !video || !actions || !letters.length) return;
  video.addEventListener('playing', () => {
    gsap.to(video, { opacity: 1, duration: .5, ease: 'sine.out' });
  }, { once: true });

  let width = 0;
  let height = 0;
  let wakeWidth = 0;
  let letterCenters: number[] = [];
  const measure = () => {
    const left = section.getBoundingClientRect().left;
    width = section.clientWidth;
    height = section.clientHeight;
    wakeWidth = wake.offsetWidth;
    letterCenters = letters.map((letter) => {
      const { x, width: w } = letter.getBoundingClientRect();
      return (x + w / 2 - left) / width;
    });
  };
  const travel = { progress: 0 };
  const smooth = (value: number) => {
    const t = gsap.utils.clamp(0, 1, value);
    return t * t * (3 - 2 * t);
  };
  const drawWake = () => {
    const p = travel.progress;
    const edge = -0.25 + 1.65 * p;
    const phase = p * Math.PI * 3;
    const crest = (y: number) => edge + .058 * Math.sin(y * 8 + phase) + (y - .48) * .18;
    let sweep = '';
    for (let i = 0; i <= 24; i++) {
      const y = i / 24;
      sweep += `${i ? 'L' : ''}${crest(y).toFixed(4)} ${y.toFixed(4)}`;
    }
    path.setAttribute('d', `M-1 0L${sweep}L-1 1Z`);
    wakeEdge.setAttribute('d', `M${sweep}`);
    const amplitude = Math.sin(Math.PI * p);
    const x = (crest(.46) + .04) * width - wakeWidth * .36;
    const y = Math.sin(phase + .7) * height * .062;
    wake.style.transform = `translate3d(${x}px,${y}px,0) rotate(${-13 + 19 * Math.sin(phase) * amplitude}deg)`;
    wake.style.opacity = String(smooth(p / .13) * smooth((1 - p) / .14));
    letters.forEach((letter, index) => {
      const behind = edge - letterCenters[index] - .075;
      const distance = (.13 - behind) * width;
      const spread = Math.max(37, width * .08);
      const envelope = Math.exp(-((distance / spread) ** 2));
      const sway = Math.sin(distance / spread * 3.4 + .46);
      const opacity = smooth(behind / .145);
      letter.style.opacity = opacity.toFixed(4);
      letter.style.transform = `translate3d(0,${((.13 * (1 - opacity) - sway * envelope * .14)).toFixed(4)}em,0) rotate(${(sway * envelope * 5).toFixed(2)}deg)`;
    });
    const actionProgress = smooth((p - .59) / .27);
    actions.style.opacity = actionProgress.toFixed(4);
    actions.style.transform = `translate3d(0,${(1 - actionProgress) * 19}px,0)`;
  };
  path.setAttribute('d', 'M-1 0H0V1H-1Z');
  section.setAttribute('data-wake-running', '');
  let animation: gsap.core.Tween | undefined;
  const begin = () => {
    measure();
    drawWake();
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    animation = gsap.to(travel, {
      progress: 1, duration: 3.05, ease: 'sine.inOut', onUpdate: drawWake,
      onComplete: () => {
        observer.disconnect();
        section.removeAttribute('data-wake-running');
        section.setAttribute('data-wake-complete', '');
        for (const element of [...letters, actions]) {
          element.style.removeProperty('transform');
          element.style.removeProperty('opacity');
        }
        wake.style.opacity = '0';
      },
    });
  };
  actions.addEventListener('focusin', () => {
    if (!animation) begin();
    animation?.progress(1);
  });
  watchVisibility(section, .18, (visible) => {
    if (!visible) {
      video.pause();
      animation?.pause();
      return;
    }
    playInline(video).catch(() => {});
    if (animation) animation.resume();
    else begin();
  });
}
