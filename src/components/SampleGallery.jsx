import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext.jsx';

const EASE_OUT = [0.16, 1, 0.3, 1];
const SWIPE_PX = 48;

// 넘기는 방향(dir)에 따라 사진이 옆에서 들어오고 반대쪽으로 빠진다
const slide = {
  enter: (dir) => ({ x: dir * 36, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: 0.45, ease: EASE_OUT } },
  exit: (dir) => ({ x: dir * -36, opacity: 0, transition: { duration: 0.25 } }),
};

// 아이템 카드 위쪽의 예시 사진. 여러 장이면 좌우 버튼이나 밀기로 한 장씩 넘긴다.
// 지금 보이는 사진 번호(index)는 카드가 들고 있다: 아래 구매 버튼을 그 사진 상품으로 맞추려고.
// photo.key가 있으면 items.<id>.links.<key>를 사진 이름으로 쓰고,
// photo.sale이 있으면 세일가와 "가격이 오르면 빼 달라"는 안내를 붙인다.
export default function SampleGallery({ samples, base, index, onIndexChange }) {
  const { t } = useI18n();
  const [dir, setDir] = useState(0);
  const many = samples.length > 1;
  const photo = samples[index];
  const label = photo.key && t(`${base}.links.${photo.key}`);

  const go = (step) => {
    setDir(step);
    onIndexChange((index + step + samples.length) % samples.length);
  };

  return (
    <figure className="sample">
      <div className="sample__stage">
        <div className="sample__frame">
          <AnimatePresence initial={false} custom={dir}>
            <motion.img
              key={photo.src}
              className="sample__img"
              src={photo.src}
              alt={label || ''}
              width={photo.w}
              height={photo.h}
              decoding="async"
              draggable={false}
              custom={dir}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              drag={many ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.35}
              onDragEnd={(e, info) => {
                if (info.offset.x < -SWIPE_PX) go(1);
                else if (info.offset.x > SWIPE_PX) go(-1);
              }}
            />
          </AnimatePresence>
          {photo.sale && <span className="sample__badge">{t('item.sale')}</span>}
        </div>

        {many && (
          <>
            <button
              type="button"
              className="sample__nav sample__nav--prev"
              onClick={() => go(-1)}
              aria-label={t('item.prevPhoto')}
            >
              <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="sample__nav sample__nav--next"
              onClick={() => go(1)}
              aria-label={t('item.nextPhoto')}
            >
              <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {many && (
        <div className="sample__dots" aria-hidden="true">
          {samples.map((s, i) => (
            <span key={s.src} className={i === index ? 'is-current' : undefined} />
          ))}
        </div>
      )}

      {label && (
        <p className="sample__label" aria-live="polite">
          <span>{label}</span>
          {photo.sale && (
            <span className="sample__price">
              <s>{photo.sale.was}</s> <strong>{photo.sale.price}</strong>
            </span>
          )}
        </p>
      )}
      {/* 세일 사진이 하나라도 있으면 안내 줄 자리를 늘 잡아 둬서, 넘길 때 카드 높이가 출렁이지 않게 */}
      {samples.some((s) => s.sale) && (
        <p className="sample__sale-note" hidden={!photo.sale} aria-hidden={!photo.sale}>
          {t('item.saleNote')}
        </p>
      )}

      <figcaption>{t('item.sampleNote')}</figcaption>
    </figure>
  );
}
