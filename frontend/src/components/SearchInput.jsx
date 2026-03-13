import { useState, useEffect } from 'react';
import clsx from 'clsx';

export default function SearchInput({
  value,
  onChange,
  onClear,
  placeholder = 'Search...',
  debounceMs = 300,
  className,
}) {
  const [localValue, setLocalValue] = useState(value ?? '');

  useEffect(() => {
    setLocalValue(value ?? '');
  }, [value]);

  useEffect(() => {
    if (debounceMs <= 0) return;
    const t = setTimeout(() => onChange?.(localValue), debounceMs);
    return () => clearTimeout(t);
  }, [localValue, debounceMs, onChange]);

  const handleChange = (e) => {
    const v = e.target.value;
    setLocalValue(v);
    if (debounceMs <= 0) onChange?.(v);
  };

  const handleClear = () => {
    setLocalValue('');
    onChange?.('');
    onClear?.();
  };

  return (
    <div className={clsx('relative', className)}>
      <input
        type="search"
        value={localValue}
        onChange={handleChange}
        placeholder={placeholder}
        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 pr-8 dark:border-gray-600 dark:bg-gray-800"
      />
      {localValue && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
          aria-label="Clear search"
        >
          <span className="text-lg leading-none">&times;</span>
        </button>
      )}
    </div>
  );
}
