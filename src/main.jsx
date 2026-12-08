import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// 폰트는 직접 호스팅: 제목(라틴) Fraunces, 제목(한글) Gowun Batang, 본문 Pretendard
import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/fraunces/opsz-italic.css';
import '@fontsource/gowun-batang/korean-400.css';
import '@fontsource/gowun-batang/korean-700.css';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import { LanguageProvider } from './i18n/LanguageContext.jsx';
import App from './App.jsx';
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
);
