import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, LoaderCircle, Search, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { inputBase, inputState } from './Input';

export interface ComboOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

interface ComboboxProps {
  options: ComboOption[];
  value: string;
  onChange: (value: string) => void;
  onSearchChange?: (query: string) => void;
  /** Open once per external request, without stealing focus from the typing field. */
  openRequest?: number;
  autoOpen?: boolean;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  invalid?: boolean;
  clearable?: boolean;
  emptyText?: string;
  onLoadMore?: () => void;
  id?: string;
  name?: string;
  required?: boolean;
  'aria-describedby'?: string;
  className?: string;
}

/**
 * Searchable select. Type to filter, arrows to move, Enter to pick, Escape to close.
 * Values are strings (ids are converted by the caller), like the native Select.
 */
export function Combobox({
  options,
  value,
  onChange,
  onSearchChange,
  openRequest,
  autoOpen,
  placeholder = 'Select...',
  disabled,
  loading,
  invalid,
  clearable = true,
  emptyText = 'No matches',
  onLoadMore,
  id,
  name,
  required,
  className,
  ...aria
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const handledOpenRequest = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const selected = options.find((option) => option.value === value) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || onSearchChange) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q) || o.description?.toLowerCase().includes(q));
  }, [options, query, onSearchChange]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  useEffect(() => {
    if (!openRequest || handledOpenRequest.current === openRequest || !autoOpen || disabled) return;
    handledOpenRequest.current = openRequest;
    setQuery('');
    setActive(0);
    setOpen(true);
    // Leave focus in the PIN input so users can keep typing.
  }, [openRequest, autoOpen, disabled]);

  const openList = () => {
    if (disabled) return;
    setQuery('');
    onSearchChange?.('');
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
    window.setTimeout(() => input.current?.focus(), 0);
  };

  const pick = (option: ComboOption) => {
    if (option.disabled) return;
    onChange(option.value);
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((i) => Math.min(filtered.length - 1, i + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (filtered[active]) pick(filtered[active]);
    } else if (event.key === 'Escape') {
      event.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div ref={root} className={cn('relative', className)}>
      <button
        type="button"
        id={id}
        name={name}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-invalid={invalid || undefined}
        aria-required={required || undefined}
        aria-describedby={aria['aria-describedby']}
        className={cn(inputBase, inputState(invalid), 'flex h-9 items-center gap-2 pl-3 pr-2 text-left')}
      >
        <span className={cn('min-w-0 flex-1 truncate', !selected && 'text-slate-400')}>
          {selected ? selected.label : placeholder}
        </span>
        {loading && <LoaderCircle className="h-4 w-4 animate-spin text-slate-400" />}
        {clearable && selected && !disabled && (
          <span
            role="button"
            tabIndex={-1}
            aria-label="Clear selection"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            className="rounded p-0.5 text-slate-400 hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" />
          </span>
        )}
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
      </button>

      {open && !disabled && (
        <div className="absolute z-50 mt-1 w-full min-w-[14rem] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center gap-2 border-b border-slate-100 px-3">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              ref={input}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                onSearchChange?.(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="Search..."
              aria-label="Search options"
              aria-controls={listId}
              aria-activedescendant={filtered[active] ? `${listId}-${active}` : undefined}
              className="h-9 w-full bg-transparent text-sm focus:outline-none"
            />
          </div>
          <ul id={listId} role="listbox" className="max-h-60 overflow-y-auto py-1 scrollbar-thin">
            {filtered.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">{loading ? 'Loading...' : emptyText}</li>}
            {filtered.map((option, index) => (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={option.value === value}
                aria-disabled={option.disabled || undefined}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(option)}
                className={cn(
                  'flex cursor-pointer items-start gap-2 px-3 py-1.5 text-sm',
                  index === active && 'bg-primary-50',
                  option.disabled && 'cursor-not-allowed opacity-50',
                )}
              >
                <Check className={cn('mt-0.5 h-4 w-4 shrink-0 text-primary-600', option.value !== value && 'invisible')} />
                <span className="min-w-0">
                  <span className="block truncate text-slate-800">{option.label}</span>
                  {option.description && <span className="block truncate text-xs text-slate-500">{option.description}</span>}
                </span>
              </li>
            ))}
          </ul>
          {onLoadMore && <button type="button" disabled={loading} onMouseDown={(event) => event.preventDefault()} onClick={onLoadMore} className="w-full border-t border-slate-100 px-3 py-2 text-sm font-medium text-primary-600 disabled:opacity-50">{loading ? 'Loading…' : 'Load more'}</button>}
        </div>
      )}
    </div>
  );
}
