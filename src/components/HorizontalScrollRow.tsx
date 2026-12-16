"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface HorizontalScrollRowProps {
  children: React.ReactNode;
  className?: string;
  listClassName?: string;
  compact?: boolean;
  fadeColor?: string;
}

export function HorizontalScrollRow({
  children,
  className = "",
  listClassName = "",
  compact = false,
  fadeColor = "from-[#F7F7F8]",
}: HorizontalScrollRowProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const first = el.firstElementChild;
    const last = el.lastElementChild;
    if (!first || !last) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const containerRect = el.getBoundingClientRect();
    const firstRect = first.getBoundingClientRect();
    const lastRect = last.getBoundingClientRect();

    const minChildLeft = Math.min(firstRect.left, lastRect.left);
    const maxChildRight = Math.max(firstRect.right, lastRect.right);

    setCanScrollLeft(minChildLeft < containerRect.left - 6);
    setCanScrollRight(maxChildRight > containerRect.right + 6);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollerRef.current;
    if (!el) return;

    const ro = new ResizeObserver(() => updateScrollState());
    ro.observe(el);
    window.addEventListener("resize", updateScrollState);

    const raf = requestAnimationFrame(updateScrollState);
    const timer = window.setTimeout(updateScrollState, 180);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateScrollState);
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [children, updateScrollState]);

  const scrollByDirection = (direction: "left" | "right") => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(240, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  const btnSize = compact
    ? "h-8 w-8"
    : "h-10 w-10 sm:h-11 sm:w-11";
  const iconSize = compact ? "h-4 w-4" : "h-5 w-5";

  return (
    <div className={`group/scroll relative ${className}`}>
      <div
        ref={scrollerRef}
        onScroll={updateScrollState}
        className={`no-scrollbar flex overflow-x-auto scroll-smooth ${listClassName}`}
      >
        {children}
      </div>

      {/* Edge gradient fade hints */}
      <AnimatePresence>
        {canScrollLeft && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            aria-hidden
            className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r ${fadeColor} to-transparent`}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {canScrollRight && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            aria-hidden
            className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l ${fadeColor} to-transparent`}
          />
        )}
      </AnimatePresence>

      {/* Visual Left Scroll Arrow */}
      <AnimatePresence>
        {canScrollLeft && (
          <motion.button
            key="scroll-left-btn"
            type="button"
            aria-label="Scroll left"
            initial={{ opacity: 0, scale: 0.75, x: -8 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.75, x: -8 }}
            whileHover={{ scale: 1.1, x: -2 }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            onClick={() => scrollByDirection("left")}
            className={`absolute top-1/2 left-1.5 z-20 flex -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#111827] shadow-[0_8px_24px_rgba(17,24,39,0.18)] ring-1 ring-black/10 backdrop-blur-md transition-colors hover:bg-[#E42E1B] hover:text-white hover:ring-[#E42E1B] ${btnSize}`}
          >
            <ChevronLeft className={iconSize} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Visual Right Scroll Arrow */}
      <AnimatePresence>
        {canScrollRight && (
          <motion.button
            key="scroll-right-btn"
            type="button"
            aria-label="Scroll right"
            initial={{ opacity: 0, scale: 0.75, x: 8 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.75, x: 8 }}
            whileHover={{ scale: 1.1, x: 2 }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            onClick={() => scrollByDirection("right")}
            className={`absolute top-1/2 right-1.5 z-20 flex -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#111827] shadow-[0_8px_24px_rgba(17,24,39,0.18)] ring-1 ring-black/10 backdrop-blur-md transition-colors hover:bg-[#E42E1B] hover:text-white hover:ring-[#E42E1B] ${btnSize}`}
          >
            <ChevronRight className={iconSize} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
