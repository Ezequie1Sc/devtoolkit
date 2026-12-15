import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * Landing choreography. Everything is created inside one gsap.context scoped to the page,
 * so a single revert() removes every tween, inline style and ScrollTrigger on destroy.
 *
 * With reduced motion nothing animates: the manifesto is shown fully lit and all content
 * stays in its final state.
 */
export function startLandingMotion(root: HTMLElement, reduced: boolean): () => void {
  const manifesto = root.querySelector<HTMLElement>('[data-manifesto]');
  if (reduced) {
    manifesto?.style.setProperty('--p', '1');
    return () => manifesto?.style.removeProperty('--p');
  }

  gsap.registerPlugin(ScrollTrigger);
  const q = gsap.utils.selector(root);

  const ctx = gsap.context(() => {
    // ── Entrance (runs before first paint, so there is no flash of final state) ──
    // ≈1.2 s: waves → headline → actions.
    // Runs once per mount; the waves keep moving afterwards.
    const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
    intro
      .from(q('[data-nav]'), { y: -16, autoAlpha: 0, duration: 0.8 }, 0)
      .from(q('[data-aura]'), { autoAlpha: 0, duration: 1.4, ease: 'power1.out' }, 0)
      .from(q('[data-line]'), { yPercent: 108, duration: 0.95, stagger: 0.1 }, 0.25)
      .from(q('#top .actions'), { y: 14, autoAlpha: 0, duration: 0.8 }, 0.6);

    // ── Section 02: the core opens with scroll; the tool legend follows via --p ──
    const core = q('[data-core]')[0] as HTMLElement | undefined;
    if (core) {
      ScrollTrigger.create({
        trigger: core.querySelector('.stage-wrap') ?? core,
        start: 'top 80%',
        end: 'bottom 45%',
        onUpdate: (self) => core.style.setProperty('--p', self.progress.toFixed(4)),
        onRefresh: (self) => core.style.setProperty('--p', self.progress.toFixed(4)),
      });
      gsap.from(q('[data-core-rise]'), {
        y: 24,
        autoAlpha: 0,
        duration: 1,
        ease: 'expo.out',
        stagger: 0.08,
        scrollTrigger: { trigger: core, start: 'top 78%', once: true },
      });
    }

    // ── Hero copy eases up and dims as the page leaves the fold (editorial hand-off) ──
    const copy = q('[data-hero-copy]');
    if (copy.length) {
      gsap.to(copy, {
        y: -56,
        autoAlpha: 0.25,
        ease: 'none',
        scrollTrigger: { trigger: q('#top')[0], start: 'top top', end: 'bottom top', scrub: true },
      });
    }

    // ── Sculpture parallax (≈ 0.12× scroll) ──
    const frame = q('[data-stage] .frame');
    if (frame.length) {
      gsap.fromTo(
        frame,
        { yPercent: -3 },
        {
          yPercent: 6,
          ease: 'none',
          scrollTrigger: {
            trigger: q('[data-stage]')[0],
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    }

    // ── Manifesto: one CSS variable drives the word-by-word light-up ──
    if (manifesto) {
      ScrollTrigger.create({
        trigger: manifesto,
        start: 'top 78%',
        end: 'bottom 42%',
        onUpdate: (self) => manifesto.style.setProperty('--p', self.progress.toFixed(4)),
      });
      gsap.from(q('[data-coda]'), {
        y: 18,
        autoAlpha: 0,
        duration: 0.9,
        ease: 'expo.out',
        stagger: 0.08,
        scrollTrigger: { trigger: q('[data-coda]')[0], start: 'top 85%', once: true },
      });
    }

    // ── Toolkit cards: staggered on entry ──
    const cards = q('[data-card]');
    if (cards.length) {
      gsap.set(cards, { y: 36, autoAlpha: 0 });
      ScrollTrigger.batch(cards, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', stagger: 0.08 }),
      });
    }
    gsap.from(q('#tools [data-rise]'), {
      y: 14,
      autoAlpha: 0,
      duration: 0.8,
      ease: 'expo.out',
      stagger: 0.06,
      scrollTrigger: { trigger: q('#tools')[0], start: 'top 75%', once: true },
    });

    // ── Closing statement rises out of its masks ──
    gsap.from(q('[data-close-line]'), {
      yPercent: 108,
      duration: 1,
      ease: 'expo.out',
      stagger: 0.11,
      scrollTrigger: { trigger: q('[data-closing]')[0], start: 'top 75%', once: true },
    });
  }, root);

  // Font swaps change line lengths; recompute trigger positions once they settle.
  let alive = true;
  void document.fonts?.ready.then(() => alive && ScrollTrigger.refresh());

  return () => {
    alive = false;
    ctx.revert();
    manifesto?.style.removeProperty('--p');
    root.querySelector<HTMLElement>('[data-core]')?.style.removeProperty('--p');
  };
}
