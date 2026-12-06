import { Check, Circle } from 'lucide-react';
import type { Role } from '@/config/roles';
import { cn } from '@/utils/cn';

/** Live hints for the password rules the backend applies (Django validators + admin rule). */
export function PasswordChecklist({ password, role }: { password: string; role?: Role | null }) {
  const rules = [
    { ok: password.length >= 8, text: 'At least 8 characters' },
    { ok: password.length > 0 && !/^\d+$/.test(password), text: 'Not only numbers' },
  ];
  if (role === 'ADMIN' || role === 'SUPERADMIN') {
    rules.push({ ok: /[A-Za-z]/.test(password) && /\d/.test(password), text: 'Letters and numbers (admin accounts)' });
  }
  return (
    <ul className="grid gap-1 text-xs sm:grid-cols-2" aria-label="Password rules">
      {rules.map((rule) => (
        <li key={rule.text} className={cn('flex items-center gap-1.5', rule.ok ? 'text-emerald-600' : 'text-slate-500')}>
          {rule.ok ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3 w-3" />}
          {rule.text}
        </li>
      ))}
      <li className="text-slate-400 sm:col-span-2">Avoid common passwords and anything close to your name or username.</li>
    </ul>
  );
}
