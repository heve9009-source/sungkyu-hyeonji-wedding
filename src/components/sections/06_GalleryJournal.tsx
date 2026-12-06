import React from 'react';
import { motion } from 'framer-motion';
import { Maximize2 } from 'lucide-react';
import { WeddingData } from '../../data/wedding';

interface GalleryJournalProps {
  data: WeddingData;
  onSelectPhoto?: (index: number) => void;
}

export const GalleryJournalSection: React.FC<GalleryJournalProps> = ({ data, onSelectPhoto }) => {
  const allPhotos = data.gallery && data.gallery.length > 0 ? data.gallery : [];
  const hasWideBookends = allPhotos.length >= 18;

  const topWidePhoto = hasWideBookends ? allPhotos[0] : null;
  const gridStartIndex = hasWideBookends ? 1 : 0;
  const gridPhotos = Array.from({ length: 16 }, (_, i) => {
    const photoIndex = gridStartIndex + i;
    return (
      allPhotos[photoIndex] || {
        id: i + 1,
        src: `/images/gallery/photo${i + 1}.jpg`,
        alt: `웨딩 사진 ${i + 1}`,
        aspectRatio: 'tall' as const,
      }
    );
  });
  const bottomWidePhoto = hasWideBookends ? allPhotos[17] : null;
  const totalCount = hasWideBookends ? allPhotos.length : gridPhotos.length;

  const renderWideFrame = (
    photo: { id: number; src: string; alt: string },
    photoIndex: number,
    variant: 'top' | 'bottom'
  ) => {
    // Photo 0 (3:2): 2/3 height -> 9:4, crop top 1/3 via object-bottom
    // Photo 17 (4:3): crop 1/5 top & 1/5 bottom (3/5 height) -> 20:9, via object-center
    const aspectClass = variant === 'top' ? 'aspect-[9/4]' : 'aspect-[20/9]';
    const positionClass = variant === 'top' ? 'object-bottom' : 'object-center';

    return (
      <motion.div
        whileHover={{ scale: 1.015 }}
        whileTap={{ scale: 0.985 }}
        onClick={() => onSelectPhoto?.(photoIndex)}
        className={`relative w-full ${aspectClass} rounded-[2px] cursor-pointer group shadow-[0_4px_14px_rgba(0,0,0,0.55)] bg-stone-900 border border-white/10 transition-all duration-300 hover:shadow-[0_8px_24px_rgba(0,0,0,0.7)] hover:z-20`}
      >
        {/* Full-bleed cropped landscape photo (aspect ratio preserved via object-cover) */}
        <div className="w-full h-full rounded-[2px] overflow-hidden bg-stone-900">
          <img
            src={photo.src}
            alt={photo.alt}
            className={`w-full h-full object-cover ${positionClass} filter brightness-[0.98] contrast-[1.03] saturate-[0.88] sepia-[0.10] transition-all duration-500 group-hover:scale-[1.03] group-hover:brightness-100 group-hover:sepia-0`}
            loading="lazy"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />
        </div>

        {/* Twin Silver Pushpins at top-left and top-right */}
        <div className="absolute -top-1.5 sm:-top-2 left-4 sm:left-5 w-3.5 h-3.5 sm:w-4 sm:h-4 z-30 pointer-events-none drop-shadow-md">
          <img
            src="/images/gallery_pin.png"
            alt="Pin"
            className="w-full h-auto object-contain select-none pointer-events-none"
          />
        </div>
        <div className="absolute -top-1.5 sm:-top-2 right-4 sm:right-5 w-3.5 h-3.5 sm:w-4 sm:h-4 z-30 pointer-events-none drop-shadow-md">
          <img
            src="/images/gallery_pin.png"
            alt="Pin"
            className="w-full h-auto object-contain select-none pointer-events-none"
          />
        </div>
      </motion.div>
    );
  };

  return (
    <section id="gallery" className="py-24 px-3 sm:px-6 bg-transparent text-white relative overflow-hidden">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
        className="max-w-md mx-auto space-y-7"
      >
        {/* Editorial Header */}
        <div className="text-center space-y-2">
          <span className="block font-serif text-[10px] tracking-editorial uppercase text-white/70 font-medium">
            WEDDING MOODBOARD
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl tracking-widest text-white uppercase font-light">
            GALLERY
          </h2>
          <p className="font-serif text-xs text-white/70 font-light">
            소중한 순간들을 담은 우리들의 스냅 갤러리
          </p>
        </div>

        {/* Clover Divider */}
        <div className="flex items-center justify-center gap-3">
          <span className="w-10 h-[1px] bg-white/25" />
          <span className="text-[11px] text-white/50 tracking-widest font-light">✤</span>
          <span className="w-10 h-[1px] bg-white/25" />
        </div>

        {/* Pinned Paper Moodboard on Green Canvas (Top Wide + 4x4 Grid + Bottom Wide) */}
        <div className="relative w-full select-none pt-2 space-y-4 sm:space-y-5">
          {/* Top Wide Landscape Frame (Photo 0) */}
          {topWidePhoto && renderWideFrame(topWidePhoto, 0, 'top')}

          {/* 4x4 Direct Pinned Paper Moodboard (Photos 1-16) */}
          <div className="grid grid-cols-4 gap-2 sm:gap-2.5 pt-1">
            {gridPhotos.map((photo, index) => (
              <motion.div
                key={photo.id ?? index}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onSelectPhoto?.(gridStartIndex + index)}
                className="relative aspect-[1/1.3] rounded-[2px] cursor-pointer group shadow-[0_4px_14px_rgba(0,0,0,0.55)] bg-stone-900 border border-white/10 transition-all duration-300 hover:shadow-[0_8px_24px_rgba(0,0,0,0.7)] hover:z-20"
              >
                {/* Photo (Edge-to-edge full bleed on paper with vintage grading) */}
                <div className="w-full h-full rounded-[2px] overflow-hidden bg-stone-900">
                  <img
                    src={photo.src}
                    alt={photo.alt || `웨딩 갤러리 사진 ${index + 1}`}
                    className="w-full h-full object-cover filter brightness-[0.98] contrast-[1.03] saturate-[0.88] sepia-[0.10] transition-all duration-500 group-hover:scale-105 group-hover:brightness-100 group-hover:sepia-0"
                    loading="lazy"
                  />
                  {/* Subtle hover vignette overlay */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />
                </div>

                {/* Silver Pushpin (pinned at top-center of each paper sheet) */}
                <div className="absolute -top-1.5 sm:-top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 z-30 pointer-events-none drop-shadow-md">
                  <img
                    src="/images/gallery_pin.png"
                    alt="Pin"
                    className="w-full h-auto object-contain select-none pointer-events-none"
                  />
                </div>
              </motion.div>
            ))}
          </div>

          {/* Bottom Wide Landscape Frame (Photo 17) */}
          {bottomWidePhoto && <div className="pt-1">{renderWideFrame(bottomWidePhoto, 17, 'bottom')}</div>}
        </div>

        {/* Interactive Tap Hint */}
        <p className="text-center font-serif text-[11px] text-white/55 tracking-wider">
          ✦ 사진을 터치하면 크게 보실 수 있습니다 ✦
        </p>

        {/* Full Gallery Expand Button */}
        {onSelectPhoto && (
          <div className="text-center pt-1">
            <button
              onClick={() => onSelectPhoto(0)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/20 bg-black/20 hover:bg-black/35 backdrop-blur-sm text-xs font-serif tracking-widest text-white/90 hover:text-white transition-all shadow-sm active:scale-95 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#E8D4C8]" />
              <span>전체 사진 크게 보기 ({totalCount})</span>
            </button>
          </div>
        )}
      </motion.div>
    </section>
  );
};