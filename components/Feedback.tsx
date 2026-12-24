'use client';

import React, { useEffect, useRef, useSyncExternalStore } from 'react';

type Ask = { message: string; confirmLabel: string; resolve: (ok: boolean) => void };
type State = { toast: string | null; ask: Ask | null };

const empty: State = { toast: null, ask: null };
let state = empty;
let timer: ReturnType<typeof setTimeout>;
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function notify(message: string) {
  clearTimeout(timer);
  set({ toast: message });
  timer = setTimeout(() => set({ toast: null }), 5000);
}

export function askConfirm(message: string, confirmLabel = 'Eliminar') {
  state.ask?.resolve(false);
  return new Promise<boolean>((resolve) => set({ ask: { message, confirmLabel, resolve } }));
}

export function FeedbackHost() {
  const { toast, ask } = useSyncExternalStore(subscribe, () => state, () => empty);
  const dialog = useRef<HTMLDialogElement>(null);
  const toastBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ask && !dialog.current?.open) dialog.current?.showModal();
  }, [ask]);

  // popover puts the toast in the top layer, above open modals
  useEffect(() => {
    if (toast) toastBox.current?.showPopover?.();
  }, [toast]);

  const answer = (ok: boolean) => {
    ask?.resolve(ok);
    dialog.current?.close();
    set({ ask: null });
  };

  return (
    <>
      {ask && (
        <dialog
          ref={dialog}
          onCancel={(e) => { e.preventDefault(); answer(false); }}
          onClick={(e) => e.stopPropagation()}
          className="modal-surface-enter m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl p-5 bg-white text-gray-900 dark:bg-zinc-900 dark:text-gray-100 shadow-xl backdrop:bg-black/50"
        >
          <p className="text-base font-medium break-words">{ask.message}</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" autoFocus onClick={() => answer(false)} className="pressable rounded-lg px-4 py-2.5 text-sm font-semibold bg-gray-100 dark:bg-zinc-800">
              Cancelar
            </button>
            <button type="button" onClick={() => answer(true)} className="pressable rounded-lg px-4 py-2.5 text-sm font-semibold bg-rose-600 text-white">
              {ask.confirmLabel}
            </button>
          </div>
        </dialog>
      )}
      {toast && (
        <div
          ref={toastBox}
          popover="manual"
          role="status"
          className="banner-enter fixed inset-x-4 top-auto bottom-[calc(1rem+env(safe-area-inset-bottom))] mx-auto my-0 w-fit max-w-sm rounded-lg bg-gray-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </>
  );
}
