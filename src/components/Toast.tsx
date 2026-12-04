import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
        ? AlertCircle
        : Info;

  const iconColor =
    toast.type === 'success'
      ? 'text-white'
      : toast.type === 'error'
        ? 'text-[#E5534B]'
        : 'text-[#A7A7A7]';

  return (
    <div className="pointer-events-none fixed left-0 right-0 top-[calc(66px+env(safe-area-inset-top,0px))] z-50 px-4 print:hidden">
      <div className="pointer-events-auto mx-auto flex max-w-[508px] items-center gap-2.5 rounded-2xl border border-[#2E2E2E] bg-[#242424] px-4 py-3 text-sm text-white">
        <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
        <p className="flex-1 leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="通知を閉じる"
          className="rounded-full p-1 text-[#A7A7A7] hover:bg-[#2E2E2E] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
