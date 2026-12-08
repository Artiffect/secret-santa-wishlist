import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { RotateCcw, Shuffle } from 'lucide-react';
import { useI18n } from './i18n/LanguageContext.jsx';
import { WISHLIST } from './data/wishlist.js';
import Snowfall from './components/Snowfall.jsx';
import Confetti, { burst } from './components/Confetti.jsx';
import StringLights from './components/StringLights.jsx';
import LanguageSwitcher from './components/LanguageSwitcher.jsx';
import ChristmasTree from './components/ChristmasTree.jsx';
import GiftBox from './components/GiftBox.jsx';
import ItemReveal from './components/ItemReveal.jsx';
import CopyButton from './components/CopyButton.jsx';
import AnythingNote from './components/AnythingNote.jsx';
import SoundToggle from './components/SoundToggle.jsx';
import { installSoundUnlock, playChime, playJingle, playPop, playTick } from './lib/sound.js';
import './App.css';

const LID_POP_DELAY = 300; // 뚜껑이 날아가는 시점(ms): 이때 박 조각을 터뜨린다
const REVEAL_DELAY = 900; // 아이템이 떠오른 뒤 카드를 띄우는 시점(ms)
const NOTE_DELAY = 450; // 마지막 카드가 닫히고 쪽지를 띄우는 시점(ms)
const EASE_OUT = [0.16, 1, 0.3, 1];

const DETAILS = [
  ['event', 'eventValue'],
  ['budget', 'budgetValue'],
  ['sizes', 'sizesValue'],
];

export default function App() {
  const { t, lang } = useI18n();
  const [opened, setOpened] = useState(() => new Set());
  const [activeIndex, setActiveIndex] = useState(null);
  const [spotlight, setSpotlight] = useState(null);
  const [rolling, setRolling] = useState(false);
  // 상자를 다 열어 본 뒤 한 번만 뜨는 "아무거나 괜찮아요" 쪽지
  const [note, setNote] = useState('hidden'); // hidden → shown(잠깐 대기) → open → done
  const boxRefs = useRef([]);
  const openedRef = useRef(opened);
  const timers = useRef([]);

  useEffect(() => {
    openedRef.current = opened;
  }, [opened]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => installSoundUnlock(), []);

  const later = useCallback((fn, ms) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  const openBox = useCallback(
    (index) => {
      if (openedRef.current.has(index)) {
        setActiveIndex(index);
        return;
      }
      setOpened((prev) => new Set(prev).add(index));
      later(() => {
        const rect = boxRefs.current[index]?.getBoundingClientRect();
        if (rect) burst(rect.left + rect.width / 2, rect.top + rect.height * 0.35);
        playPop();
        playJingle();
      }, LID_POP_DELAY);
      later(playChime, LID_POP_DELAY + 180);
      later(() => setActiveIndex(index), REVEAL_DELAY);
    },
    [later],
  );

  const closeReveal = useCallback(() => {
    const index = activeIndex;
    setActiveIndex(null);
    if (index != null) boxRefs.current[index]?.focus({ preventScroll: true });
    if (note === 'hidden' && openedRef.current.size === WISHLIST.length) {
      setNote('shown');
      later(() => setNote((v) => (v === 'shown' ? 'open' : v)), NOTE_DELAY);
    }
  }, [activeIndex, note, later]);

  const closeNote = useCallback(() => setNote('done'), []);

  // 빛이 상자 사이를 점점 느리게 돌다가 하나에 멈춘 뒤 연다.
  // 아직 안 연 상자가 있으면 그중에서 고른다.
  const surprise = () => {
    if (rolling) return;
    const all = WISHLIST.map((_, i) => i);
    const unopened = all.filter((i) => !opened.has(i));
    const pool = unopened.length ? unopened : all;
    const target = pool[Math.floor(Math.random() * pool.length)];
    const steps = WISHLIST.length * 3 + target; // 마지막 칸이 target이 되도록

    setRolling(true);
    let elapsed = 0;
    for (let s = 0; s <= steps; s++) {
      elapsed += 60 + s * s * 1.6;
      later(() => {
        setSpotlight(s % WISHLIST.length);
        playTick();
      }, elapsed);
    }
    later(() => {
      setSpotlight(null);
      setRolling(false);
      openBox(target);
    }, elapsed + 380);
  };

  const rewrap = () => {
    setActiveIndex(null);
    setOpened(new Set());
    setNote('hidden');
  };

  return (
    <MotionConfig reducedMotion="user">
      <Snowfall />
      <StringLights />

      <div className="page">
        <div className="topbar">
          <SoundToggle />
          <LanguageSwitcher />
        </div>

        <div className="layout">
          <header className="hero">
            <motion.div
              key={lang}
              initial={{ opacity: 0, y: 12, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.7, ease: EASE_OUT }}
            >
              <h1 className="hero__title">
                {t('header.title')} <em>{t('header.titleAccent')}</em>
              </h1>
              <p className="hero__subtitle">{t('header.subtitle')}</p>
            </motion.div>

            <dl className="details">
              {DETAILS.map(([label, value]) => (
                <div key={label} className="details__row">
                  <dt>{t(`info.${label}`)}</dt>
                  <dd>{t(`info.${value}`)}</dd>
                </div>
              ))}
            </dl>
          </header>

          <main className="scene">
            <ChristmasTree />
            <div className={`gifts${rolling ? ' is-rolling' : ''}`}>
              {WISHLIST.map((item, i) => (
                <GiftBox
                  key={item.id}
                  item={item}
                  index={i}
                  isOpen={opened.has(i)}
                  spotlit={spotlight === i}
                  onOpen={openBox}
                  buttonRef={(el) => {
                    boxRefs.current[i] = el;
                  }}
                />
              ))}
            </div>
            <svg className="ground" viewBox="0 0 640 200" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                {/* 지평선은 은은하게 번지고, 가까워질수록 밝은 눈 바닥. 아래쪽은 끝까지 눈이 깔려 있다 */}
                <linearGradient id="snowfield" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#aab5cf" stopOpacity="0" />
                  <stop offset="0.14" stopColor="#b9c3da" stopOpacity="0.75" />
                  <stop offset="0.3" stopColor="#cdd5e6" />
                  <stop offset="0.75" stopColor="#e8ecf4" />
                  <stop offset="1" stopColor="#e8ecf4" stopOpacity="0.9" />
                </linearGradient>
              </defs>
              <path d="M0 46C150 20 490 20 640 46V200H0z" fill="url(#snowfield)" />
            </svg>
          </main>

          <section className="controls">
            <p className="hint">{t('box.hint')}</p>
            <div className="actions">
              <button type="button" className="btn btn--gold" onClick={surprise} disabled={rolling}>
                <Shuffle className={rolling ? 'is-spinning' : undefined} size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>{t('actions.surprise')}</span>
              </button>
              <CopyButton />
              <AnimatePresence>
                {opened.size > 0 && (
                  <motion.button
                    type="button"
                    className="btn btn--outline btn--icon"
                    onClick={rewrap}
                    aria-label={t('actions.rewrap')}
                    title={t('actions.rewrap')}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                  >
                    <RotateCcw size={18} strokeWidth={1.75} aria-hidden="true" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </section>
        </div>

        <footer className="footer">{t('footer')}</footer>
      </div>

      <ItemReveal index={activeIndex} onClose={closeReveal} />
      <AnythingNote open={note === 'open'} onClose={closeNote} />
      <Confetti />
    </MotionConfig>
  );
}
