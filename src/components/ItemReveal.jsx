import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, X } from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext.jsx';
import { WISHLIST } from '../data/wishlist.js';
import ItemArt from './ItemArt.jsx';
import SampleGallery from './SampleGallery.jsx';
import './ItemReveal.css';

const EASE_OUT = [0.16, 1, 0.3, 1];

// 상자를 열면 뜨는 아이템 카드. 컴퓨터에서는 가운데 카드, 휴대폰에서는 아래에서 올라오는 시트.
export default function ItemReveal({ index, onClose }) {
  const { t } = useI18n();
  const item = index == null ? null : WISHLIST[index];
  // 예시 사진을 몇 번째까지 넘겼는지 (id가 지금 상자와 다르면 0으로 본다)
  const [photoView, setPhotoView] = useState({ id: null, index: 0 });
  const photoIndex = item && photoView.id === item.id ? photoView.index : 0;
  // 사진마다 상품(key)이 정해져 있으면, 구매 버튼은 지금 보이는 사진의 상품 하나만 보여 준다
  const photoKey = item?.samples?.[photoIndex]?.key;
  const links = !item ? [] : photoKey ? item.links.filter((link) => link.key === photoKey) : item.links;
  const cardRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!item) return undefined;
    closeRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !cardRef.current) return;
      // 카드 안에서만 Tab 포커스가 돌게 한다.
      const focusables = cardRef.current.querySelectorAll('a[href], button');
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
      // 카드를 닫으면 다음에 열 때 첫 사진부터
      setPhotoView({ id: null, index: 0 });
    };
  }, [item, onClose]);

  const base = item && `items.${item.id}`;
  const rise = (delay) => ({
    initial: { opacity: 0, y: 10 },
    animate: {
      opacity: 1,
      y: 0,
      transition: { delay, duration: 0.5, ease: EASE_OUT },
    },
  });

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="reveal"
          className="reveal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          onClick={onClose}
        >
          <motion.div
            ref={cardRef}
            className="reveal__card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reveal-title"
            style={{ '--accent': item.accent }}
            initial={{ y: 60, opacity: 0, scale: 0.97 }}
            animate={{
              y: 0,
              opacity: 1,
              scale: 1,
              transition: { duration: 0.6, ease: EASE_OUT },
            }}
            exit={{ y: 40, opacity: 0, transition: { duration: 0.22 } }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={closeRef}
              type="button"
              className="reveal__close"
              onClick={onClose}
              aria-label={t('item.close')}
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>

            {/* 예시 사진이 있으면 일러스트 대신 사진을 보여 준다 */}
            {item.samples?.length ? (
              <motion.div
                className="reveal__sample"
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { delay: 0.1, duration: 0.7, ease: EASE_OUT },
                }}
              >
                <SampleGallery
                  samples={item.samples}
                  base={base}
                  index={photoIndex}
                  onIndexChange={(i) => setPhotoView({ id: item.id, index: i })}
                />
              </motion.div>
            ) : (
              <motion.div
                className="reveal__art"
                initial={{ opacity: 0, y: 16, scale: 0.9 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { delay: 0.1, duration: 0.7, ease: EASE_OUT },
                }}
              >
                <ItemArt id={item.id} />
              </motion.div>
            )}

            <motion.h2 id="reveal-title" className="reveal__title" {...rise(0.16)}>
              {t(`${base}.name`)}
            </motion.h2>

            <motion.dl className="reveal__facts" {...rise(0.22)}>
              {t(`${base}.facts`).map((fact) => (
                <div key={fact.label} className="reveal__fact">
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </motion.dl>

            {(links.length > 0 || photoKey) && (
              <motion.div className="reveal__links" {...rise(0.28)}>
                {/* 사진은 있는데 정해 둔 매장이 없는 상품: 버튼 자리에 안내를 둬서 카드 높이도 그대로 */}
                {links.length === 0 && <p className="shop-anywhere">{t('item.anyStore')}</p>}
                {links.map((link) => (
                  <a key={link.key} className="shop-link" href={link.url} target="_blank" rel="noopener noreferrer">
                    <span className="shop-link__label">{t(`${base}.links.${link.key}`)}</span>
                    <span className="shop-link__store">{link.store ?? t('item.shop')}</span>
                    <ArrowUpRight className="shop-link__icon" size={18} strokeWidth={1.75} aria-hidden="true" />
                  </a>
                ))}
              </motion.div>
            )}

            <motion.p className="reveal__note" {...rise(0.34)}>
              {t('item.pickNote')}
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
