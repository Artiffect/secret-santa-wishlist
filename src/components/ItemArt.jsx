// 아이템 선화 일러스트. 모두 64×64, 같은 굵기의 선(currentColor)으로 그린다.
const ART = {
  pajamas: (
    <>
      <path d="M23 9 13 13.5 6.5 27l7 3.5 3.5-6V55h30V24.5l3.5 6 7-3.5L51 13.5 41 9" />
      <path d="M23 9c2.6 2.4 15.4 2.4 18 0" />
      <path d="m23 9 5.5 12 3.5-4.5 3.5 4.5L41 9" />
      <path d="M32 16.5V55" />
      <path d="M38.5 30H44v6h-5.5z" />
      <path d="m8.4 23.2 6.6 3.3M55.6 23.2 49 26.5" />
      <circle cx="34.6" cy="27" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="34.6" cy="35" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="34.6" cy="43" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  comfy: (
    <>
      <path d="M24 10c2.5 3.5 13.5 3.5 16 0l10 3 8 17-6 3-5-9v26H17V24l-5 9-6-3 8-17z" />
      <path d="M24 10c1.5 6 14.5 6 16 0" />
      <path d="M17 45.5h30" />
      <path d="m13.4 30.6-6-2.9M50.6 30.6l6-2.9" />
      <path d="M26 45.5V50M32 45.5V50M38 45.5V50" />
    </>
  ),
  powerbank: (
    <>
      <rect x="19" y="7" width="26" height="50" rx="7" />
      <circle cx="32" cy="27" r="9" />
      <circle cx="32" cy="27" r="3.2" />
      <path d="M45 19h1.6v6H45" />
      <circle cx="27.5" cy="48" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="30.5" cy="48" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="33.5" cy="48" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="36.5" cy="48" r="0.9" fill="currentColor" stroke="none" opacity="0.35" />
    </>
  ),
};

export default function ItemArt({ id, className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ART[id]}
    </svg>
  );
}
