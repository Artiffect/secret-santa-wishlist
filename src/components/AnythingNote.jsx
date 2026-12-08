import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Heart } from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext.jsx';
import { playNoteMelody } from '../lib/sound.js';
import './AnythingNote.css';

const EASE_OUT = [0.16, 1, 0.3, 1];

// 상자를 다 열어 본 뒤 한 번 뜨는 쪽지: "사실 어떤 선물이든 괜찮아요"
export default function AnythingNote({ open, onClose }) {
  const { t } = useI18n();
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const prevFocus = document.activeElement;
    playNoteMelody();
    buttonRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Tab') {
        // 버튼 하나뿐인 쪽지라 Tab은 그 자리에 머물고, Esc는 닫는다
        e.preventDefault();
        if (e.key === 'Escape') onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="note-pop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          onClick={onClose}
        >
          <motion.div
            className="note-pop__card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="note-pop-title"
            aria-describedby="note-pop-body"
            initial={{ y: 40, opacity: 0, rotate: -4, scale: 0.94 }}
            animate={{ y: 0, opacity: 1, rotate: -1.5, scale: 1, transition: { duration: 0.7, ease: EASE_OUT } }}
            exit={{ y: 24, opacity: 0, transition: { duration: 0.22 } }}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.span
              className="note-pop__seal"
              aria-hidden="true"
              initial={{ scale: 0, rotate: -30 }}
              animate={{
                scale: 1,
                rotate: 0,
                transition: { delay: 0.35, type: 'spring', stiffness: 260, damping: 14 },
              }}
            >
              <Heart size={18} strokeWidth={2} fill="currentColor" />
            </motion.span>
            <h2 id="note-pop-title" className="note-pop__title">
              {t('anything.title')}
            </h2>
            <p id="note-pop-body" className="note-pop__body">
              {t('anything.body')}
            </p>
            <p className="note-pop__sign">{t('anything.sign')}</p>
            <button ref={buttonRef} type="button" className="btn btn--gold note-pop__button" onClick={onClose}>
              {t('anything.ok')}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
