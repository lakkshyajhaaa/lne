import React from 'react';

interface WordmarkProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'hero';
  showAnnotation?: boolean;
  className?: string;
  onClick?: () => void;
}

export const Wordmark: React.FC<WordmarkProps> = ({
  size = 'md',
  showAnnotation: _showAnnotation = false,
  className = '',
  onClick,
}) => {
  const sizeClasses = {
    xs: 'text-xs',
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
    '2xl': 'text-3xl',
    hero: 'text-4xl sm:text-6xl md:text-7xl',
  }[size];

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center select-none font-sans font-bold tracking-tight group ${
        onClick ? 'cursor-pointer' : 'cursor-default'
      } ${className}`}
      title="ln(e) — A space for ideas to take shape"
    >
      <span className={`inline-flex items-center transition-colors duration-150 ${sizeClasses}`}>
        <span className="text-current tracking-tighter">ln</span>
        <span className="text-current opacity-40 font-light px-[0.05em]">(</span>
        <span className="text-current group-hover:text-[#F47B58] transition-colors">e</span>
        <span className="text-current opacity-40 font-light px-[0.05em]">)</span>
      </span>
    </div>
  );
};
