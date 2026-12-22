import Lenis from "lenis";

let instance: Lenis | null = null;
const scrollLocks = new Set<symbol>();

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function getScrollPaddingTop() {
  if (typeof window === "undefined") return 0;
  const value = Number.parseFloat(
    window.getComputedStyle(document.documentElement).scrollPaddingTop,
  );
  return Number.isFinite(value) ? value : 0;
}

function getScrollOffset(target: HTMLElement) {
  const scrollMargin = Number.parseFloat(
    window.getComputedStyle(target).scrollMarginTop,
  );
  return getScrollPaddingTop() + (Number.isFinite(scrollMargin) ? scrollMargin : 0);
}

export function initSmoothScroll() {
  if (typeof window === "undefined" || prefersReducedMotion()) return null;
  if (instance) return instance;

  instance = new Lenis({
    lerp: 0.075,
    wheelMultiplier: 0.9,
    smoothWheel: true,
    autoRaf: true,
    syncTouch: false,
    anchors: { offset: getScrollPaddingTop() },
  });

  if (scrollLocks.size > 0) instance.stop();
  return instance;
}

export function getSmoothScroll() {
  return instance;
}

export function destroySmoothScroll() {
  instance?.destroy();
  instance = null;
}

/** Stops page scrolling until every open menu or modal has released its lock. */
export function lockSmoothScroll() {
  const token = Symbol("smooth-scroll-lock");
  scrollLocks.add(token);
  instance?.stop();

  let released = false;
  return () => {
    if (released) return;
    released = true;
    scrollLocks.delete(token);
    if (scrollLocks.size === 0) instance?.start();
  };
}

export function scrollToSection(
  target: HTMLElement,
  block: ScrollLogicalPosition = "start",
) {
  const lenis = getSmoothScroll();
  if (!lenis) {
    target.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block,
    });
    return;
  }

  if (block === "center") {
    const rect = target.getBoundingClientRect();
    const top = window.scrollY + rect.top - (window.innerHeight - rect.height) / 2;
    lenis.scrollTo(top);
    return;
  }

  lenis.scrollTo(target, { offset: getScrollOffset(target) });
}
