import { useCallback, type ChangeEvent } from 'react';
import { cn } from '@/lib/utils';

interface EditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function Editor({
  value,
  onChange,
  placeholder = 'Start writing or paste your text here...',
  disabled = false,
  className,
}: EditorProps) {
  const handleChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      onChange(e.target.value);
    },
    [onChange]
  );

  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
  const charCount = value.length;

  return (
    <div className={cn('flex flex-col h-full', className)}>
      <textarea
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        className={cn(
          'flex-1 w-full resize-none rounded-lg border border-surface-200 bg-white p-4',
          'text-base leading-relaxed text-surface-900 placeholder:text-surface-400',
          'focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'transition-colors duration-200'
        )}
        style={{ minHeight: '400px' }}
      />
      <div className="flex items-center justify-between px-1 py-2 text-xs text-surface-500">
        <span>{wordCount} words</span>
        <span>{charCount} characters</span>
      </div>
    </div>
  );
}
