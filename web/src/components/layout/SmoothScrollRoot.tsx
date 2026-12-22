"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { destroySmoothScroll, getSmoothScroll, initSmoothScroll } from "@/lib/smooth-scroll";

export default function SmoothScrollRoot() {
  const pathname = usePathname() ?? "/";
  const previousPathname = useRef<string | null>(null);

  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    initSmoothScroll();

    const onMotionPreferenceChange = () => {
      if (motionPreference.matches) {
        destroySmoothScroll();
      } else {
        initSmoothScroll();
      }
    };

    motionPreference.addEventListener("change", onMotionPreferenceChange);
    return () => {
      motionPreference.removeEventListener("change", onMotionPreferenceChange);
      destroySmoothScroll();
    };
  }, []);

  useEffect(() => {
    if (previousPathname.current === null) {
      previousPathname.current = pathname;
      return;
    }

    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname;
      getSmoothScroll()?.scrollTo(0, { immediate: true });
    }
  }, [pathname]);

  return null;
}
