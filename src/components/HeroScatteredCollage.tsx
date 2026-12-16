import { useEffect, useRef } from 'react';
import headphonesImg from '../assets/images/hero_silver_headphones_1797199522717.jpg';
import oakChairImg from '../assets/images/oak_lounge_chair_1797199169114.jpg';
import vinylTurntableImg from '../assets/images/vinyl_turntable_walnut_1797199170233.jpg';
import ceramicPourOverImg from '../assets/images/vylo_ceramic_pour_over_1797169932217.jpg';
import filmCameraImg from '../assets/images/film_camera_product_1797199166893.jpg';
import linenJacketImg from '../assets/images/vylo_linen_chore_jacket_1797169935525.jpg';
import brassLampImg from '../assets/images/vylo_brass_desk_lamp_1797169933190.jpg';
import fragranceImg from '../assets/images/vylo_botanical_fragrance_set_1797169934612.jpg';
import suedeLoafersImg from '../assets/images/suede_loafers_product_1797199168650.jpg';
import mechKeyboardImg from '../assets/images/custom_mech_keyboard_1797286843292.jpg';
import leatherBagImg from '../assets/images/vylo_leather_weekender_bag_1797169933744.jpg';
import analogSynthImg from '../assets/images/vylo_analog_synth_desk_1797169933804.jpg';

interface ScatteredItem {
  id: string;
  label: string;
  alt: string;
  categoryId: string;
  src: string;
  xPct: number;
  yPct: number;
  angle: number;
  anchorClass: string;
  cardClass: string;
}

const SCATTERED_ITEMS: ScatteredItem[] = [
  {
    id: 'fashion',
    label: 'Fashion',
    alt: 'Stonewashed Belgian linen chore jacket',
    categoryId: 'fashion_clothing',
    src: linenJacketImg,
    xPct: 13,
    yPct: 22,
    angle: -11,
    anchorClass: 'left-[13%] top-[22%] z-10',
    cardClass: 'w-[62px] lg:w-[82px] aspect-[4/5] -rotate-[11deg]',
  },
  {
    id: 'ceramics',
    label: 'Ceramics',
    alt: 'Handcrafted ceramic pour-over coffee set',
    categoryId: 'art_ceramics_pottery',
    src: ceramicPourOverImg,
    xPct: 32,
    yPct: 15,
    angle: 7,
    anchorClass: 'left-[32%] top-[15%] z-10',
    cardClass: 'w-[66px] lg:w-[86px] aspect-square rotate-[7deg]',
  },
  {
    id: 'furniture',
    label: 'Furniture',
    alt: 'Sculptural solid oak lounge chair',
    categoryId: 'home_furniture',
    src: oakChairImg,
    xPct: 69,
    yPct: 16,
    angle: -6,
    anchorClass: 'left-[69%] top-[16%] z-10',
    cardClass: 'w-[68px] lg:w-[88px] aspect-[4/3] -rotate-[6deg]',
  },
  {
    id: 'fragrance',
    label: 'Fragrance',
    alt: 'Botanical apothecary fragrance bottle',
    categoryId: 'beauty_fragrance',
    src: fragranceImg,
    xPct: 88,
    yPct: 22,
    angle: 12,
    anchorClass: 'left-[88%] top-[22%] z-10',
    cardClass: 'w-[58px] lg:w-[76px] aspect-[3/4] rotate-[12deg]',
  },
  {
    id: 'cameras',
    label: 'Cameras',
    alt: 'Rangefinder film camera',
    categoryId: 'electronics_cameras',
    src: filmCameraImg,
    xPct: 19,
    yPct: 52,
    angle: 9,
    anchorClass: 'left-[19%] top-[52%] z-20',
    cardClass: 'w-[66px] lg:w-[88px] aspect-[4/3] rotate-[9deg]',
  },
  {
    id: 'audio',
    label: 'Audio',
    alt: 'Studio wireless brushed aluminum headphones',
    categoryId: 'electronics',
    src: headphonesImg,
    xPct: 48,
    yPct: 53,
    angle: -4,
    anchorClass: 'left-[48%] top-[53%] z-20',
    cardClass: 'w-[78px] lg:w-[104px] aspect-[4/5] -rotate-[4deg]',
  },
  {
    id: 'turntables',
    label: 'Turntables',
    alt: 'Walnut turntable and hi-fi deck',
    categoryId: 'electronics_audio_equipment',
    src: vinylTurntableImg,
    xPct: 75,
    yPct: 48,
    angle: -9,
    anchorClass: 'left-[75%] top-[48%] z-20',
    cardClass: 'w-[68px] lg:w-[90px] aspect-square -rotate-[9deg]',
  },
  {
    id: 'lighting',
    label: 'Lighting',
    alt: 'Brushed brass architectural desk lamp',
    categoryId: 'home_lighting',
    src: brassLampImg,
    xPct: 89,
    yPct: 74,
    angle: 10,
    anchorClass: 'left-[89%] top-[74%] z-10',
    cardClass: 'w-[56px] lg:w-[74px] aspect-[4/5] rotate-[10deg]',
  },
  {
    id: 'footwear',
    label: 'Footwear',
    alt: 'Hand-stitched suede loafers',
    categoryId: 'shoes_footwear',
    src: suedeLoafersImg,
    xPct: 14,
    yPct: 81,
    angle: -12,
    anchorClass: 'left-[14%] top-[81%] z-10',
    cardClass: 'w-[60px] lg:w-[78px] aspect-square -rotate-[12deg]',
  },
  {
    id: 'keyboards',
    label: 'Keyboards',
    alt: 'Custom aluminum mechanical keyboard',
    categoryId: 'electronics_keyboards_mice',
    src: mechKeyboardImg,
    xPct: 35,
    yPct: 83,
    angle: 6,
    anchorClass: 'left-[35%] top-[83%] z-10',
    cardClass: 'w-[68px] lg:w-[90px] aspect-[4/3] rotate-[6deg]',
  },
  {
    id: 'bags',
    label: 'Bags',
    alt: 'Vegetable-tanned leather weekender bag',
    categoryId: 'bags_luggage',
    src: leatherBagImg,
    xPct: 65,
    yPct: 82,
    angle: -8,
    anchorClass: 'left-[65%] top-[82%] z-20',
    cardClass: 'w-[64px] lg:w-[84px] aspect-[4/5] -rotate-[8deg]',
  },
  {
    id: 'synths',
    label: 'Synths',
    alt: 'Desktop analog synthesizer',
    categoryId: 'electronics_audio_equipment',
    src: analogSynthImg,
    xPct: 50,
    yPct: 24,
    angle: 8,
    anchorClass: 'left-[50%] top-[24%] z-20',
    cardClass: 'w-[66px] lg:w-[86px] aspect-[4/3] rotate-[8deg]',
  },
];

interface HeroScatteredCollageProps {
  onSelectCategory: (categoryId: string) => void;
}

interface ItemPhysicsState {
  x: number;
  y: number;
  angle: number;
  scale: number;
}

const ATTRACTION_RADIUS = 185;

export function HeroScatteredCollage({ onSelectCategory }: HeroScatteredCollageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const hoveredIdxRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const reducedMotionRef = useRef<boolean>(false);
  const statesRef = useRef<ItemPhysicsState[]>(
    SCATTERED_ITEMS.map((item) => ({ x: 0, y: 0, angle: item.angle, scale: 1 }))
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mediaQuery.matches;
    const handleMediaChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
    };
    mediaQuery.addEventListener('change', handleMediaChange);
    return () => {
      mediaQuery.removeEventListener('change', handleMediaChange);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const startLoop = () => {
    if (reducedMotionRef.current || rafRef.current !== null) return;
    lastTimeRef.current = performance.now();

    const step = (now: number) => {
      const container = containerRef.current;
      if (!container) {
        rafRef.current = null;
        return;
      }

      const dt = Math.min(48, Math.max(8, now - lastTimeRef.current));
      lastTimeRef.current = now;
      const alpha = 1 - Math.pow(1 - 0.16, dt / 16.67);

      const rect = container.getBoundingClientRect();
      const pointer = pointerRef.current;
      const hoveredIdx = hoveredIdxRef.current;

      let anyMoving = false;

      for (let i = 0; i < SCATTERED_ITEMS.length; i += 1) {
        const item = SCATTERED_ITEMS[i];
        const state = statesRef.current[i];
        const el = itemRefs.current[i];
        if (!el) continue;

        let targetX = 0;
        let targetY = 0;
        let targetAngle = item.angle;
        let targetScale = hoveredIdx === i ? 1.14 : 1;

        if (pointer) {
          const cx = (item.xPct / 100) * rect.width;
          const cy = (item.yPct / 100) * rect.height;
          const dx = pointer.x - cx;
          const dy = pointer.y - cy;
          const dist = Math.hypot(dx, dy);

          if (dist < ATTRACTION_RADIUS) {
            const influence = Math.pow(1 - dist / ATTRACTION_RADIUS, 1.35);
            targetX = dx * 0.24 * influence;
            targetY = dy * 0.24 * influence;
            targetAngle = item.angle * (1 - 0.4 * influence);
            targetScale = Math.max(targetScale, 1 + 0.08 * influence);
          }
        }

        if (hoveredIdx === i) {
          targetAngle = item.angle * 0.25;
          targetScale = 1.16;
        }

        state.x += (targetX - state.x) * alpha;
        state.y += (targetY - state.y) * alpha;
        state.angle += (targetAngle - state.angle) * alpha;
        state.scale += (targetScale - state.scale) * alpha;

        const isSettled =
          Math.abs(targetX - state.x) < 0.04 &&
          Math.abs(targetY - state.y) < 0.04 &&
          Math.abs(targetAngle - state.angle) < 0.04 &&
          Math.abs(targetScale - state.scale) < 0.002;

        if (!isSettled) {
          anyMoving = true;
        } else {
          state.x = targetX;
          state.y = targetY;
          state.angle = targetAngle;
          state.scale = targetScale;
        }

        el.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(
          2
        )}px, 0) rotate(${state.angle.toFixed(2)}deg) scale(${state.scale.toFixed(4)})`;
      }

      if (pointer !== null || hoveredIdx !== null || anyMoving) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
    startLoop();
  };

  const handleMouseLeave = () => {
    pointerRef.current = null;
    hoveredIdxRef.current = null;
    startLoop();
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative h-[350px] w-full select-none lg:h-[420px]"
    >
      {SCATTERED_ITEMS.map((item, idx) => (
        <div
          key={item.id}
          className={`absolute -translate-x-1/2 -translate-y-1/2 hover:z-40 focus-within:z-40 ${item.anchorClass}`}
        >
          <button
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            onClick={() => onSelectCategory(item.categoryId)}
            onMouseEnter={() => {
              hoveredIdxRef.current = idx;
              startLoop();
            }}
            onMouseLeave={() => {
              if (hoveredIdxRef.current === idx) {
                hoveredIdxRef.current = null;
                startLoop();
              }
            }}
            className={`group/scatter relative block overflow-hidden rounded-2xl bg-[#E4E6EC] text-left shadow-[0_10px_24px_rgba(17,17,21,0.14)] transition-shadow duration-200 will-change-transform hover:shadow-[0_18px_36px_rgba(17,17,21,0.24)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#10B981] cursor-pointer dark:bg-[#1B1B21] dark:shadow-[0_14px_30px_rgba(0,0,0,0.55)] dark:hover:shadow-[0_20px_42px_rgba(0,0,0,0.75)] ${item.cardClass}`}
          >
            <img
              src={item.src}
              alt={item.alt}
              referrerPolicy="no-referrer"
              draggable={false}
              className="h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-0 transition-opacity duration-200 group-hover/scatter:opacity-100 group-focus-visible/scatter:opacity-100"
            />
            <span className="absolute right-2 bottom-1.5 left-2 truncate text-[10px] font-semibold text-white opacity-0 transition-opacity duration-200 group-hover/scatter:opacity-100 group-focus-visible/scatter:opacity-100">
              {item.label}
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}
