"use client"

// What? A themed yes/no question, used instead of the browser's confirm().
// Why? confirm() blocks the page and looks different in every browser; the mobile app asks in its own style.
// Usage: const ok = await confirmAction({ title, description, confirmLabel, destructive }); then act if ok.
import { create } from 'zustand'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useTranslation } from '@/context/language-context'

interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel: string
  destructive?: boolean
}

interface ConfirmState {
  open: boolean
  options: ConfirmOptions | null
  resolve: ((ok: boolean) => void) | null
  ask: (options: ConfirmOptions) => Promise<boolean>
  answer: (ok: boolean) => void
}

const useConfirmStore = create<ConfirmState>((set, get) => ({
  open: false,
  options: null,
  resolve: null,
  ask: options =>
    new Promise<boolean>(resolve => {
      get().resolve?.(false)
      set({ open: true, options, resolve })
    }),
  answer: ok => {
    get().resolve?.(ok)
    set({ open: false, resolve: null })
  },
}))

export const confirmAction = (options: ConfirmOptions) => useConfirmStore.getState().ask(options)

export function ConfirmDialog() {
  const { t } = useTranslation()
  const { open, options, answer } = useConfirmStore()
  return (
    <Dialog open={open} onOpenChange={o => !o && answer(false)}>
      <DialogContent className="sm:max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle>{options?.title}</DialogTitle>
          {options?.description && <DialogDescription>{options.description}</DialogDescription>}
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => answer(false)}>{t('common.cancel')}</Button>
          <Button variant={options?.destructive ? 'destructive' : 'default'} onClick={() => answer(true)}>
            {options?.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
