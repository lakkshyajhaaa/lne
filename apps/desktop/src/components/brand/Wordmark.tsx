import React from 'react';

interface WordmarkProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'hero';
  showAnnotation?: boolean;
  className?: string;
  onClick?: () => void;
}

export const Wordmark: React.FC<WordmarkProps> = ({
  size = 'md',
  showAnnotation = false,
  className = '',
  onClick,
}) => {
  const sizeClasses = {
    xs: 'text-xs',
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-xl',
    xl: 'text-2xl',
    '2xl': 'text-4xl',
    hero: 'text-5xl sm:text-7xl md:text-8xl',
  }[size];

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-baseline font-serif select-none tracking-tight group ${
        onClick ? 'cursor-pointer' : 'cursor-default'
      } ${className}`}
      title="ln(e) = 1 — A space for ideas to take shape"
    >
      <span
        className={`italic font-normal transition-colors duration-200 text-lne-text group-hover:text-lne-accent ${sizeClasses}`}
        style={{ letterSpacing: '-0.035em' }}
      >
        <span className="opacity-95">l</span>
        <span className="opacity-95 -ml-[0.04em]">n</span>
        <span className="font-sans font-light not-italic opacity-45 px-[0.03em] text-[0.92em]">(</span>
        <span className="italic font-normal text-lne-accent transition-transform duration-300 inline-block group-hover:scale-105">
          e
        </span>
        <span className="font-sans font-light not-italic opacity-45 px-[0.03em] text-[0.92em]">)</span>
      </span>

      {showAnnotation && (
        <span className="ml-1.5 font-mono text-[0.45em] text-lne-text-muted opacity-75 font-normal tracking-normal uppercase">
          = 1
        </span>
      )}
    </div>
  );
};
