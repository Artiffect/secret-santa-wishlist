import { motion } from 'motion/react';
import { LANGUAGES, useI18n } from '../i18n/LanguageContext.jsx';
import './LanguageSwitcher.css';

export default function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();

  return (
    <div className="lang" role="group" aria-label={t('lang.label')}>
      {LANGUAGES.map((code) => {
        const active = code === lang;
        return (
          <button
            key={code}
            type="button"
            className="lang__btn"
            aria-pressed={active}
            onClick={() => setLang(code)}
          >
            {code.toUpperCase()}
            {active && (
              <motion.span
                layoutId="lang-underline"
                className="lang__underline"
                transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
