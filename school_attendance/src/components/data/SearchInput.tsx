import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '../ui/Input';

/** Search box that reports its value after the user stops typing (300 ms). */
export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  delay = 300,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  delay?: number;
  className?: string;
}) {
  const [text, setText] = useState(value);

  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (text === value) return;
    const id = window.setTimeout(() => onChange(text), delay);
    return () => window.clearTimeout(id);
  }, [text, value, delay, onChange]);

  return (
    <div className={className}>
      <Input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        leftIcon={<Search className="h-4 w-4" />}
        rightSlot={
          text ? (
            <button type="button" onClick={() => setText('')} className="rounded p-1.5 text-slate-400 hover:text-slate-600" aria-label="Clear search">
              <X className="h-4 w-4" />
            </button>
          ) : undefined
        }
      />
    </div>
  );
}
