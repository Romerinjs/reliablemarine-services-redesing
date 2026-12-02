import { gsap } from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

const hero = document.querySelector<HTMLElement>('.hero');
const image = hero?.querySelector<HTMLImageElement>('[data-hero-image] img');
if (hero) {
  const intro = hero.querySelectorAll('[data-intro]');
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.from(intro, { y: 37, opacity: 0, duration: .92, stagger: .105, clearProps: 'opacity,transform' }, .08);
  if (image) {
    tl.fromTo(image, { scale: 1 }, { scale: 1.14, duration: 2.9, ease: 'sine.out' }, 0);
    const visual = hero.querySelector('[data-hero-image]');
    if (visual) {
      gsap.to(visual, {
        yPercent: hero.classList.contains('hero-home') ? 8 : 5, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .76 },
      });
    }
  }
  const reel = hero.querySelector('[data-reel-frames]');
  if (reel) {
    gsap.to(reel, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .8 } });
  }
  if (hero.classList.contains('hero-home')) {
    gsap.to(hero.querySelector('.hero-copy'), {
      y: -22, opacity: .6, ease: 'none',
      scrollTrigger: { trigger: hero, start: '53% top', end: 'bottom top', scrub: .75 },
    });
  }
}

const reveal = gsap.utils.toArray<HTMLElement>('[data-reveal],[data-stagger],.prose > h2');
for (const section of reveal) {
  const items = section.hasAttribute('data-stagger') ? Array.from(section.children) : [section];
  const hidden = () => gsap.from(items, {
    opacity: .24, y: 35, duration: .88, stagger: .1, ease: 'power3.out', clearProps: 'opacity,transform',
  });
  ScrollTrigger.create({ trigger: section, start: 'top 90%', once: true, onEnter: hidden });
}

for (const card of document.querySelectorAll<HTMLElement>('[data-motion-card], [data-photo-reveal]')) {
  const img = card.querySelector('img');
  if (!img) continue;
  const zoom = { enter: 1, hover: 1 };
  const paint = () => { img.style.transform = `scale(${zoom.enter * zoom.hover})`; };
  const scale = gsap.quickTo(zoom, 'hover', { duration: .9, ease: 'sine.out', onUpdate: paint });
  const highlight = () => scale(1.075);
  const restore = () => { if (!card.matches(':hover, :focus-visible')) scale(1); };
  ScrollTrigger.create({
    trigger: card, start: 'top 92%', once: true,
    onEnter: () => gsap.to(zoom, { enter: 1.115, duration: 2.2, ease: 'sine.out', onUpdate: paint }),
  });
  card.addEventListener('pointerenter', (event) => { if (event.pointerType !== 'touch') highlight(); });
  card.addEventListener('pointerleave', restore);
  card.addEventListener('focus', highlight);
  card.addEventListener('blur', () => { if (!card.matches(':hover')) scale(1); });
}

for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]:not(.skip-link)')) {
  const target = document.getElementById(link.hash.slice(1));
  if (!target) continue;
  link.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    gsap.to(window, {
      duration: .94, scrollTo: { y: target, offsetY: 89, autoKill: true }, ease: 'power3.inOut', overwrite: 'auto',
      onComplete: () => {
        if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
        target.focus({ preventScroll: true });
      },
    });
  });
}
