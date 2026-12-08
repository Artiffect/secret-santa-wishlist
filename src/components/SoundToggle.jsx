import { useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext.jsx';
import { isSoundOn, setSoundOn, subscribeSound } from '../lib/sound.js';

// 언어 버튼 옆 소리 켜기·끄기. 고른 값은 다음 방문에도 기억한다.
export default function SoundToggle() {
  const { t } = useI18n();
  const on = useSyncExternalStore(subscribeSound, isSoundOn);
  const Icon = on ? Volume2 : VolumeX;

  return (
    <button
      type="button"
      className="sound-toggle"
      aria-pressed={on}
      aria-label={t(on ? 'sound.mute' : 'sound.unmute')}
      title={t(on ? 'sound.mute' : 'sound.unmute')}
      onClick={() => setSoundOn(!on)}
    >
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}
