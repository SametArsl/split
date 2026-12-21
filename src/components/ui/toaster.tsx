"use client"

// What? Small notices at the bottom of the screen, used instead of the browser's alert().
// Why? alert() blocks the page, can't be styled and looks different in every browser. The mobile app shows
// errors in its own style; this does the same on the web.
import { create } from 'zustand'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

type ToastKind = 'error' | 'success' | 'info'
interface Toast { id: number; kind: ToastKind; text: string }

interface ToastState {
  toasts: Toast[]
  show: (kind: ToastKind, text: string) => void
  dismiss: (id: number) => void
}

let nextId = 1

const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  show: (kind, text) => {
    const id = nextId++
    set({ toasts: [...get().toasts.slice(-2), { id, kind, text }] })
    setTimeout(() => get().dismiss(id), kind === 'error' ? 6000 : 3500)
  },
  dismiss: id => set({ toasts: get().toasts.filter(t => t.id !== id) }),
}))

/** Shows a notice. Pass text that is already translated. */
export const toast = {
  error: (text: string) => useToastStore.getState().show('error', text),
  success: (text: string) => useToastStore.getState().show('success', text),
  info: (text: string) => useToastStore.getState().show('info', text),
}

export function Toaster() {
  const toasts = useToastStore(s => s.toasts)
  const dismiss = useToastStore(s => s.dismiss)
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
      {toasts.map(t => (
        <div
          key={t.id}
          role={t.kind === 'error' ? 'alert' : 'status'}
          className={cn(
            'pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg animate-in fade-in slide-in-from-bottom-2',
            t.kind === 'error' && 'border-destructive/30 bg-danger-light text-destructive',
            t.kind === 'success' && 'border-positive/30 bg-positive-light text-positive',
            t.kind === 'info' && 'border-border bg-card text-foreground',
          )}
        >
          <span className="flex-1">{t.text}</span>
          <button type="button" onClick={() => dismiss(t.id)} className="opacity-70 hover:opacity-100" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
