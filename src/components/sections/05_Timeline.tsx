import React, { useState, useEffect, useCallback, useRef } from 'react';
import { WeddingData } from '../../data/wedding';

interface TimelineProps {
  data: WeddingData;
}

// ============================================================================
// SeamlessPhotoSlider: 끊김이나 깜빡임 없는 무한 연속 수평 슬라이더 컴포넌트
// ============================================================================
interface SliderProps {
  photos: string[];
  intervalMs: number;
  transitionDurationMs?: number;
  fit?: 'cover' | 'contain';
  alt: string;
  className?: string;
  overlay?: React.ReactNode;
}

const SeamlessPhotoSlider: React.FC<SliderProps> = ({
  photos,
  intervalMs,
  transitionDurationMs = 450,
  fit = 'contain',
  alt,
  className = '',
  overlay,
}) => {
  // If no photos or 1 photo, render simple view
  if (!photos || photos.length === 0) {
    return <div className={`relative w-full h-full bg-stone-900 ${className}`}>{overlay}</div>;
  }

  if (photos.length === 1) {
    return (
      <div className={`relative w-full h-full overflow-hidden ${className}`}>
        <img src={photos[0]} alt={alt} className="w-full h-full object-cover pointer-events-none select-none" />
        {overlay}
      </div>
    );
  }

  // To create a seamless infinite loop in forward direction:
  // Append the first photo to the end: [P0, P1, P2, ..., P(n-1), P0]
  const extendedPhotos = [...photos, photos[0]];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);

  const nextSlide = useCallback(() => {
    setIsTransitioning(true);
    setCurrentIndex((prev) => prev + 1);
  }, []);

  const prevSlide = useCallback(() => {
    setIsTransitioning(true);
    setCurrentIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  }, [photos.length]);

  // When transition completes:
  const handleTransitionEnd = () => {
    if (currentIndex >= photos.length) {
      // Reached the cloned P0 at the end! Instantly reset to index 0 with no transition
      setIsTransitioning(false);
      setCurrentIndex(0);
    }
  };

  // Re-enable transition on the next frame after resetting to 0
  useEffect(() => {
    if (!isTransitioning) {
      const raf = requestAnimationFrame(() => {
        setIsTransitioning(true);
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [isTransitioning]);

  // Automatic slide interval
  useEffect(() => {
    const timer = setInterval(() => {
      nextSlide();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [nextSlide, intervalMs]);

  // Touch Swipe Support
  const touchStartX = useRef<number | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 30) {
      nextSlide();
    } else if (diff < -30) {
      prevSlide();
    }
    touchStartX.current = null;
  };

  return (
    <div
      onClick={nextSlide}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`relative w-full h-full overflow-hidden cursor-pointer select-none ${className}`}
      title="터치 시 다음 사진으로 슬라이드"
    >
      {/* Sliding Track: 사진들이 가로로 밀착되어 끊김없이 스무스하게 슬라이드 */}
      <div
        onTransitionEnd={handleTransitionEnd}
        className="flex w-full h-full"
        style={{
          transform: `translateX(-${currentIndex * 100}%)`,
          transition: isTransitioning
            ? `transform ${transitionDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`
            : 'none',
        }}
      >
        {extendedPhotos.map((src, i) => (
          <div key={`${src}-${i}`} className="w-full h-full flex-shrink-0 relative overflow-hidden">
            {/* 흐린 배경 (비율이 다른 사진의 여백을 자연스럽게 채움) */}
            <img
              src={src}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover scale-110 blur-md opacity-70 pointer-events-none select-none"
              draggable={false}
              loading="lazy"
            />
            {/* 원본 사진: 잘림 없이 프레임에 딱 맞게 */}
            <img
              src={src}
              alt={`${alt} ${i + 1}`}
              className={`relative w-full h-full ${fit === 'cover' ? 'object-cover' : 'object-contain'} pointer-events-none select-none`}
              draggable={false}
              loading="lazy"
            />
          </div>
        ))}
      </div>

      {/* Frame specific overlays (HUD, scanline, crosshair) */}
      {overlay}
    </div>
  );
};

// ============================================================================
// Main Timeline Section
// ============================================================================
export const TimelineSection: React.FC<TimelineProps> = ({ data }) => {
  // Vite import.meta.glob to dynamically detect photos in the 3 dedicated folders
  const cameraGlob = import.meta.glob('/public/images/timeline/camera/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true });
  const film1Glob = import.meta.glob('/public/images/timeline/film1/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true });
  const film2Glob = import.meta.glob('/public/images/timeline/film2/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true });

  const detectedCameraPhotos = Object.keys(cameraGlob).map((k) => k.replace('/public', ''));
  const detectedFilm1Photos = Object.keys(film1Glob).map((k) => k.replace('/public', ''));
  const detectedFilm2Photos = Object.keys(film2Glob).map((k) => k.replace('/public', ''));

  // Fallback to data.timelinePhotos or gallery if folder is empty
  const defaultTimeline = data.timelinePhotos?.map((p) => p.src) || [
    '/images/timeline/photo1.jpg',
    '/images/timeline/photo2.jpg',
    '/images/timeline/photo3.jpg',
    '/images/timeline/photo4.jpg',
    '/images/timeline/photo5.jpg',
    '/images/timeline/photo6.jpg',
  ];
  const defaultGallery = data.gallery?.map((p) => p.src) || [];

  const cameraPhotos = detectedCameraPhotos.length > 0
    ? detectedCameraPhotos
    : [
        defaultTimeline[0] || '/images/timeline/photo1.jpg',
        defaultTimeline[3] || '/images/timeline/photo4.jpg',
        defaultGallery[0] || '/images/gallery/photo1.jpg',
        defaultGallery[6] || '/images/gallery/photo7.jpg',
      ];

  const film1Photos = detectedFilm1Photos.length > 0
    ? detectedFilm1Photos
    : [
        defaultTimeline[1] || '/images/timeline/photo2.jpg',
        defaultTimeline[4] || '/images/timeline/photo5.jpg',
        defaultGallery[1] || '/images/gallery/photo2.jpg',
        defaultGallery[7] || '/images/gallery/photo8.jpg',
      ];

  const film2Photos = detectedFilm2Photos.length > 0
    ? detectedFilm2Photos
    : [
        defaultTimeline[2] || '/images/timeline/photo3.jpg',
        defaultTimeline[5] || '/images/timeline/photo6.jpg',
        defaultGallery[2] || '/images/gallery/photo3.jpg',
        defaultGallery[8] || '/images/gallery/photo9.jpg',
      ];

  return (
    <section id="timeline" className="py-24 px-4 sm:px-6 bg-transparent text-white overflow-hidden">
      <div className="max-w-md mx-auto space-y-8">
        {/* Section Header */}
        <div className="text-center space-y-2">
          <span className="block font-serif text-[10px] tracking-editorial uppercase text-white/70 font-medium">
            SUNGKYU &amp; HYEONJI · MEMORIES
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl tracking-widest text-white uppercase font-light">
            우리의 타임라인
          </h2>
          <p className="font-serif text-xs text-white/70 font-light">
            디지털 카메라와 필름에 담아낸 둘만의 소중한 시간들
          </p>
        </div>

        {/* Clover Divider */}
        <div className="flex items-center justify-center gap-3">
          <span className="w-10 h-[1px] bg-white/25" />
          <span className="text-[11px] text-white/50 tracking-widest font-light">✤</span>
          <span className="w-10 h-[1px] bg-white/25" />
        </div>

        {/* Retro Collage Container: 576 x 1024 Aspect Ratio */}
        <div className="relative flex flex-col items-center justify-center pt-2">
          <div className="relative w-full max-w-[350px] sm:max-w-[390px] aspect-[576/1220] select-none filter drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)]">

            {/* ============================================================== */}
            {/* 1. DIGITAL CAMERA LCD SCREEN (x: 74..315, y: 101..281)         */}
            {/* ============================================================== */}
            <div
              style={{
                left: '12.6%',
                top: '8.14%',
                width: '42.3%',
                height: '14.94%',
              }}
              className="absolute overflow-hidden bg-black z-0"
            >
              <SeamlessPhotoSlider
                photos={cameraPhotos}
                intervalMs={2400}
                fit="cover"
                transitionDurationMs={420}
                alt="디지털 카메라 속 사진"
                overlay={
                  <>
                    {/* Retro Digital Camera LCD HUD Overlay */}
                    <div className="absolute inset-0 pointer-events-none p-1.5 flex flex-col justify-between text-[8px] sm:text-[9px] font-mono text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] z-10">
                      <div className="flex items-center justify-between">
                        {/* REC Indicator */}
                        <span className="flex items-center gap-1 font-semibold tracking-wider text-red-500">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                          REC
                        </span>
                        {/* Battery */}
                        <span className="text-white/80 tracking-widest text-[7px]">
                          [▮▮▮]
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[7px] text-white/70">
                        <span>ISO 100</span>
                        <span className="font-serif">27.05.08</span>
                      </div>
                    </div>

                    {/* Subtle LCD Scanline / Glass Reflection */}
                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.04] to-white/[0.12] pointer-events-none z-10" />
                  </>
                }
              />
            </div>

            {/* ============================================================== */}
            {/* 2. FILM FRAME 1 (MIDDLE RIGHT: VERTICAL PORTRAIT RATIO)        */}
            {/* ============================================================== */}
            <div
              style={{
                left: '52.8%',
                top: '30.05%',
                width: '36.0%',
                height: '23.16%',
              }}
              className="absolute overflow-hidden bg-stone-900 z-0"
            >
              <SeamlessPhotoSlider
                photos={film1Photos}
                intervalMs={2600}
                transitionDurationMs={420}
                alt="세로형 필름 사진 1"
                overlay={
                  <>
                    {/* Vintage Film Overlay: Crosshair & Warm Wash */}
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-white/20 text-xs font-light z-10">
                      <span>+</span>
                    </div>
                    <div className="absolute inset-0 bg-amber-900/[0.08] pointer-events-none mix-blend-color z-10" />
                  </>
                }
              />
            </div>

            {/* ============================================================== */}
            {/* 3. FILM FRAME 2 (BOTTOM LEFT/CENTER: x: 138..438, y: 723..937) */}
            {/* ============================================================== */}
            <div
              style={{
                left: '49.2%',
                top: '57.5%',
                width: '28.6%',
                height: '39.6%',
              }}
              className="absolute overflow-hidden bg-stone-900 z-0"
            >
              <SeamlessPhotoSlider
                photos={film2Photos}
                intervalMs={3000}
                transitionDurationMs={420}
                alt="필름 사진 2"
                overlay={
                  <>
                    {/* Vintage Film Overlay: Crosshair & Warm Wash */}
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-white/20 text-xs font-light z-10">
                      <span>+</span>
                    </div>
                    <div className="absolute inset-0 bg-amber-900/[0.08] pointer-events-none mix-blend-color z-10" />
                  </>
                }
              />
            </div>

            {/* ============================================================== */}
            {/* 4. MASTER RETRO OVERLAY (Canon Camera + 35mm Films + Flower)   */}
            {/* ============================================================== */}
            <img
              src="/images/timeline_retro_template.png"
              alt="디지털 카메라와 빈티지 필름 틀"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none z-20"
              draggable={false}
            />
          </div>

          {/* Touch / Interaction Hint */}
          <div className="pt-6 space-y-1 text-center">
            <p className="font-serif text-[11px] text-white/60 tracking-wider">
              ✦ 디카와 필름 속 사진이 끊김없이 부드럽게 흘러갑니다 ✦
            </p>
            <p className="font-serif text-[9px] text-white/40 tracking-wider">
              (터치하거나 좌우로 넘기시면 바로 다음 사진으로 슬라이드됩니다)
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
