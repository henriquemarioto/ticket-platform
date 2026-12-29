"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { applyTilt, resetTilt } from "@/components/ui/tilt";
import { cn } from "@/lib/utils";

const AUTO_ADVANCE_MS = 5000;
const TICK_MS = 100;
const SCROLL_SETTLE_MS = 100;
const WRAP_ANIMATION: KeyframeAnimationOptions = { duration: 400, easing: "ease-out" };
const KEY_STEPS: Record<string, Step> = { ArrowLeft: -1, ArrowRight: 1 };
const RELEASE_EVENTS = ["pointerup", "pointercancel", "contextmenu", "touchend", "touchcancel"];
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

type Step = -1 | 1;

export interface FeaturedSlide {
  id: string;
  title: string;
  content: React.ReactNode;
}

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false
  );
}

function isOnScreen(element: HTMLElement) {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
}

/** O slide não pode trocar na hora do clique; no toque o `:hover` fica preso após o tap, então não conta. */
function isHoveringLink(track: HTMLElement) {
  return window.matchMedia("(hover: hover)").matches && track.querySelector("a:hover") !== null;
}

/** Na volta, a rolagem salta e os dois slides são animados como vizinhos, sem rebobinar os do meio. */
function animateWrap(track: HTMLElement, from: number, to: number, step: Step) {
  const slideIn = (position: number, start: number) =>
    Array.from(track.children[position].children).flatMap((block) =>
      block.animate(
        [{ transform: `translateX(${start * 100}%)` }, { transform: `translateX(${(start - step) * 100}%)` }],
        WRAP_ANIMATION
      )
    );
  return [...slideIn(from, to - from), ...slideIn(to, step)];
}

export function FeaturedCarousel({ slides }: { slides: FeaturedSlide[] }) {
  const [current, setCurrent] = useState({ index: 0, isManual: false });
  const [playChoice, setPlayChoice] = useState<boolean | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const bandRef = useRef<HTMLDivElement>(null);
  const wrapAnimations = useRef<Animation[]>([]);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const nextAdvanceAt = useRef(0);
  const isPressed = useRef(false);

  // A lista pode encolher em uma atualização da página.
  const index = Math.min(current.index, slides.length - 1);
  const hasControls = slides.length > 1;
  const isPlaying = hasControls && (playChoice ?? !prefersReducedMotion);
  const position = `${index + 1} de ${slides.length}`;

  function move(step: Step, isManualMove: boolean) {
    const track = trackRef.current;
    if (!track) return;
    const next = (index + step + slides.length) % slides.length;
    const isWrap = next !== index + step;

    // O slide atual fica inerte ao sair: sem isso, o foco que está nele se perderia.
    if (track.contains(document.activeElement)) controlsRef.current?.focus({ preventScroll: true });
    wrapAnimations.current.forEach((animation) => animation.cancel());
    // A leitura pendente é da rolagem anterior e desfaria esta troca.
    clearTimeout(settleTimer.current);
    setCurrent({ index: next, isManual: isManualMove });
    track.scrollTo({ left: next * track.clientWidth, behavior: isWrap ? "instant" : "auto" });
    wrapAnimations.current = isWrap && !prefersReducedMotion ? animateWrap(track, index, next, step) : [];
  }

  function holdAutoAdvance() {
    nextAdvanceAt.current = Date.now() + AUTO_ADVANCE_MS;
  }

  const onTick = useEffectEvent(() => {
    const track = trackRef.current;
    if (!track) return;
    if (isPressed.current || document.hidden || !isOnScreen(track) || track.querySelector(":focus-visible") || isHoveringLink(track)) {
      nextAdvanceAt.current = Math.max(nextAdvanceAt.current, Date.now() + AUTO_ADVANCE_MS);
      return;
    }
    if (Date.now() < nextAdvanceAt.current) return;
    nextAdvanceAt.current = Date.now() + AUTO_ADVANCE_MS;
    move(1, false);
  });

  useEffect(() => {
    if (!isPlaying) return;
    nextAdvanceAt.current = Date.now() + AUTO_ADVANCE_MS;
    const interval = setInterval(onTick, TICK_MS);
    return () => clearInterval(interval);
  }, [isPlaying]);

  useEffect(() => () => clearTimeout(settleTimer.current), []);

  useEffect(() => {
    function release(event: Event) {
      // No toque, `pointercancel` só diz que o navegador assumiu a rolagem; o dedo sai no `touchend`.
      const isTouchPan = event.type === "pointercancel" && (event as PointerEvent).pointerType === "touch";
      if (!isPressed.current || isTouchPan) return;
      isPressed.current = false;
      nextAdvanceAt.current = Date.now() + AUTO_ADVANCE_MS;
    }
    RELEASE_EVENTS.forEach((type) => window.addEventListener(type, release));
    return () => RELEASE_EVENTS.forEach((type) => window.removeEventListener(type, release));
  }, []);

  function syncIndexWithTrack() {
    const track = trackRef.current;
    if (!track) return;
    const offset = track.scrollLeft / track.clientWidth;
    const nearest = Math.round(offset);
    // Fora do encaixe a rolagem ainda está em andamento, e um novo evento virá.
    if (Math.abs(offset - nearest) >= 0.01) return;
    setCurrent((previous) => (previous.index === nearest ? previous : { index: nearest, isManual: true }));
  }

  const onTrackResize = useEffectEvent((isFirstMeasure: boolean) => {
    const track = trackRef.current;
    if (!track) return;
    // Na montagem vale a posição do trilho, que pode ter sido arrastado antes da hidratação.
    if (isFirstMeasure) syncIndexWithTrack();
    else track.scrollTo({ left: index * track.clientWidth, behavior: "instant" });
  });

  useEffect(() => {
    if (!trackRef.current) return;
    let isFirstMeasure = true;
    const observer = new ResizeObserver(() => {
      onTrackResize(isFirstMeasure);
      isFirstMeasure = false;
    });
    observer.observe(trackRef.current);
    return () => observer.disconnect();
  }, []);

  function handleKeyDown(event: React.KeyboardEvent) {
    holdAutoAdvance();
    const step = KEY_STEPS[event.key];
    if (!hasControls || !step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    move(step, true);
  }

  function handlePointerDown() {
    isPressed.current = true;
    holdAutoAdvance();
  }

  /** A inclinação vale para toda a área escura: do topo do carrossel à base da faixa de controles. */
  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    const section = event.currentTarget;
    const band = bandRef.current;
    if (!band) return;
    const { left, top, width } = section.getBoundingClientRect();
    const { bottom } = band.getBoundingClientRect();
    if (event.clientY > bottom) resetTilt(section);
    else applyTilt(section, { left, top, width, height: bottom - top }, event);
  }

  function handleWheel({ deltaX, deltaY }: React.WheelEvent) {
    if (Math.abs(deltaX) > Math.abs(deltaY)) holdAutoAdvance();
  }

  function handleScroll() {
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(syncIndexWithTrack, SCROLL_SETTLE_MS);
  }

  return (
    <section
      aria-labelledby="destaques"
      aria-roledescription="carrossel"
      onKeyDown={handleKeyDown}
      onFocus={holdAutoAdvance}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerLeave={(event) => resetTilt(event.currentTarget)}
      onTouchMove={holdAutoAdvance}
      onWheel={handleWheel}
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] grid-rows-[1fr_auto_auto]",
        // Abaixo de lg o hero reserva a altura da faixa; em lg os controles ficam na linha da data e do botão.
        hasControls
          ? "[--controls-height:4rem]"
          : "[--controls-height:1rem]"
      )}
    >
      <h1 id="destaques" className="sr-only">
        Eventos em destaque
      </h1>
      <div ref={bandRef} data-surface="ink" className="pointer-events-none relative z-10 col-start-1 row-start-2 pb-5 text-paper lg:pb-8">
        {hasControls && (
          <div
            ref={controlsRef}
            role="group"
            aria-label="Navegar pelos destaques"
            tabIndex={-1}
            className="pointer-events-auto relative mx-auto flex w-fit items-center rounded-full"
          >
            <CarouselButton label="Destaque anterior" onClick={() => move(-1, true)}>
              <ChevronLeft className="size-5" aria-hidden="true" />
            </CarouselButton>
            <p className="min-w-14 text-center font-bold tabular-nums">{position}</p>
            <CarouselButton label="Próximo destaque" onClick={() => move(1, true)}>
              <ChevronRight className="size-5" aria-hidden="true" />
            </CarouselButton>
            <CarouselButton
              label={isPlaying ? "Pausar destaques" : "Retomar destaques"}
              onClick={() => setPlayChoice(!isPlaying)}
            >
              {isPlaying ? (
                <Pause className="size-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="size-4 fill-current" aria-hidden="true" />
              )}
            </CarouselButton>
            <p aria-live="polite" className="sr-only">
              {current.isManual && `${position}: ${slides[index].title}`}
            </p>
          </div>
        )}
      </div>
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="col-start-1 row-span-3 row-start-1 grid snap-x snap-mandatory auto-cols-[100%] grid-flow-col grid-rows-subgrid overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none]"
      >
        {slides.map(({ id, title, content }, slideIndex) => (
          <div
            key={id}
            role="group"
            aria-roledescription="slide"
            aria-label={title}
            inert={slideIndex !== index}
            className="row-span-3 grid snap-start snap-always grid-cols-[minmax(0,1fr)] grid-rows-subgrid *:last:row-start-3"
          >
            {content}
          </div>
        ))}
      </div>
    </section>
  );
}

interface CarouselButtonProps {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}

function CarouselButton({ label, onClick, children }: CarouselButtonProps) {
  return (
    <Button variant="ghost" size="icon" aria-label={label} onClick={onClick} className="hover:bg-smoke">
      {children}
    </Button>
  );
}
