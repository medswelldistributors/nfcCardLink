"use client";
// Native <dialog> with showModal() and Bootstrap's .modal-content look (D5). Esc and a backdrop click close it,
// and focus goes back to the element that opened it.
import { useEffect, useRef } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  labelledBy?: string;
  /** Extra classes for .modal-dialog, e.g. "modal-dialog-centered modal-lg". */
  dialogClassName?: string;
  contentClassName?: string;
  contentStyle?: React.CSSProperties;
  children: React.ReactNode;
};

export function Dialog({ open, onClose, labelledBy, dialogClassName = "modal-dialog-centered", contentClassName = "", contentStyle, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      d.showModal();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const handleClose = () => {
      onCloseRef.current();
      trigger.current?.focus?.();
      trigger.current = null;
    };
    d.addEventListener("close", handleClose);
    return () => d.removeEventListener("close", handleClose);
  }, []);

  return (
    <dialog
      ref={ref}
      className="app-dialog"
      aria-labelledby={labelledBy}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close(); // backdrop / outside the content
      }}
    >
      <div className={`modal-dialog ${dialogClassName}`}>
        <div className={`modal-content ${contentClassName}`} style={contentStyle}>
          {open ? children : null}
        </div>
      </div>
    </dialog>
  );
}
