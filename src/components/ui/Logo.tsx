import { useId } from 'react';
import type { Locale } from '../../i18n/types';

export function Logo({ size = 44 }: { size?: number }) {
  const uid = useId();
  const cloudGradId = `tv-cloud-${uid}`;
  const frontGradId = `tv-front-${uid}`;
  const midGradId = `tv-mid-${uid}`;
  const height = Math.round(size * 0.8);

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient
          id={cloudGradId}
          x1="12"
          y1="12"
          x2="108"
          y2="86"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="55%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <linearGradient
          id={frontGradId}
          x1="32"
          y1="36"
          x2="78"
          y2="76"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#075985" />
        </linearGradient>
        <linearGradient
          id={midGradId}
          x1="40"
          y1="30"
          x2="86"
          y2="68"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#6D5DF6" />
        </linearGradient>
      </defs>

      {/* Outer Dynamic Cloud Arc */}
      <path
        d="M31 74C18.5 72.5 10 62.5 10 50.5C10 38.8 18.6 29 30.2 27.3C34.5 15.8 45.7 8 58.8 8C74.9 8 88.2 19.8 90.2 35.3C101.6 37.3 110 47.1 110 58.8C110 67.2 105.4 74.6 98.4 78.6"
        stroke={`url(#${cloudGradId})`}
        strokeWidth="7.5"
        strokeLinecap="round"
      />

      {/* Signature Bottom Swoosh */}
      <path
        d="M22 79.5C44 87.5 76 83 96 63.5C82 74.5 54 78.5 22 79.5Z"
        fill={`url(#${cloudGradId})`}
      />

      {/* Back Sky Folder */}
      <g transform="rotate(-5 56 44)">
        <path
          d="M42 26H54L57.5 30H77C79.2 30 81 31.8 81 34V58C81 60.2 79.2 62 77 62H42C39.8 62 38 60.2 38 58V30C38 27.8 39.8 26 42 26Z"
          fill="#38BDF8"
        />
      </g>

      {/* Middle Indigo-Violet Folder */}
      <g transform="rotate(3 62 48)">
        <rect
          x="38"
          y="34"
          width="46"
          height="33"
          rx="5"
          fill={`url(#${midGradId})`}
        />
      </g>

      {/* Front Cobalt Folder + White Padlock */}
      <g transform="rotate(-5 56 56)">
        <path
          d="M35 38H48L51.5 42H73C75.8 42 78 44.2 78 47V69C78 71.8 75.8 74 73 74H35C32.2 74 30 71.8 30 69V43C30 40.2 32.2 38 35 38Z"
          fill={`url(#${frontGradId})`}
          stroke="#FFFFFF"
          strokeWidth="1.6"
        />
        <path
          d="M48.5 55V52.5C48.5 49.5 51 47 54 47C57 47 59.5 49.5 59.5 52.5V55"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <rect x="45.5" y="54.5" width="17" height="13" rx="3.2" fill="#FFFFFF" />
        <circle cx="54" cy="59.8" r="1.8" fill="#075985" />
        <path
          d="M54 61V64"
          stroke="#075985"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function BrandWordmark({
  locale,
  size = 'md',
}: {
  locale: Locale;
  size?: 'sm' | 'md' | 'lg';
}) {
  const titleSize =
    size === 'lg'
      ? 'text-2xl sm:text-3xl'
      : size === 'sm'
        ? 'text-base'
        : 'text-base sm:text-lg';

  return (
    <div className="leading-tight">
      {locale === 'ar' ? (
        <span
          className={`font-extrabold tracking-tight ${titleSize}`}
          style={{ fontFamily: 'var(--tv-font-display)' }}
        >
          <span className="text-[var(--tv-brand-navy)]">خزنة</span>{' '}
          <span className="text-[var(--tv-brand-primary)]">الفريق</span>
        </span>
      ) : (
        <span
          className={`font-extrabold tracking-tight ${titleSize}`}
          style={{ fontFamily: 'var(--tv-font-display)' }}
          dir="ltr"
        >
          <span className="text-[var(--tv-brand-navy)]">Team</span>
          <span className="text-[var(--tv-brand-primary)]">Vault</span>
        </span>
      )}
    </div>
  );
}
