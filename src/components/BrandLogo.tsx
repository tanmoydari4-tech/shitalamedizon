import React, { useState } from 'react';
import { Pill } from 'lucide-react';

export const BrandLogo: React.FC<{ onClick?: () => void }> = ({ onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 text-left focus:outline-none whitespace-nowrap shrink-0 cursor-pointer"
    >
      <span className="w-9 h-9 rounded-lg bg-sky-700 flex items-center justify-center text-white shadow-xs shrink-0">
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className="w-5 h-5"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M13 5H19V13H27V19H19V27H13V19H5V13H13V5Z"
            fill="currentColor"
          />
          <path
            d="M16 9V23M9 16H23"
            stroke="#34D399"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0">
        Ma Shitala Medizone
      </span>
    </button>
  );
};

export const SafeImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}> = ({ src, alt, className = '', fallbackLabel }) => {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-sky-50 via-slate-50 to-emerald-50 text-sky-800 p-4 text-center ${className}`}
      >
        <Pill className="w-8 h-8 text-sky-600 mb-1.5 opacity-80" />
        <span className="text-xs font-medium text-slate-600 line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  const resolvedSrc = src.startsWith('/src/assets/') ? `.${src}` : src;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
