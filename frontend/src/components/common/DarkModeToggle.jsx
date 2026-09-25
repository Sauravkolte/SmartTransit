import React from 'react';
import { Sun, Moon } from 'lucide-react';
import useThemeStore from '../../store/useThemeStore';

/**
 * Reusable dark mode toggle button.
 * variant="light" — for light backgrounds (admin navbar, passenger header)
 * variant="dark"  — for dark backgrounds (driver cockpit header)
 */
const DarkModeToggle = ({ variant = 'light', className = '' }) => {
  const { isDark, toggleDark } = useThemeStore();

  const base =
    'flex h-9 w-9 items-center justify-center rounded-xl transition-all focus:outline-none';

  const styles =
    variant === 'dark'
      ? 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 hover:text-amber-200'
      : 'bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 hover:text-slate-900 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 dark:text-slate-300 dark:hover:text-white';

  return (
    <button
      type="button"
      onClick={toggleDark}
      className={`${base} ${styles} ${className}`}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label="Toggle dark mode"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
};

export default DarkModeToggle;
