import React from 'react';

/**
 * Reusable Card container with soft shadow, rounded corners, and dark-mode support.
 */
export function Card({ children, className = '', hover = false, onClick, ...props }) {
  return (
    <div
      onClick={onClick}
      className={`bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-sm ${
        hover
          ? 'transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-teal-500/30 dark:hover:border-teal-500/40 cursor-pointer'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
