import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext.jsx';
import { buildListText } from '../lib/listText.js';
import { copyToClipboard } from '../lib/clipboard.js';
import { burst } from './Confetti.jsx';
import { playCopy } from '../lib/sound.js';

const LABEL_KEYS = { idle: 'actions.copy', copied: 'actions.copied', failed: 'actions.copyFailed' };
const ICONS = { idle: Copy, copied: Check, failed: AlertCircle };

export default function CopyButton() {
  const { t } = useI18n();
  const [status, setStatus] = useState('idle');
  const resetTimer = useRef();

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  const onClick = async (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    try {
      await copyToClipboard(buildListText(t));
      setStatus('copied');
      playCopy();
      burst(rect.left + rect.width / 2, rect.top, { count: 24, power: 0.55 });
    } catch {
      setStatus('failed');
    }
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setStatus('idle'), 2200);
  };

  const Icon = ICONS[status];
  return (
    <button type="button" className="btn btn--outline" data-status={status} onClick={onClick}>
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
      <span aria-live="polite">{t(LABEL_KEYS[status])}</span>
    </button>
  );
}
