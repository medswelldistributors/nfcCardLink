"use client";
// The update page's toast (legacy/updateProduct.js showToast/hideToast): one box, four types, auto-hide, slide out.
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./Icon";

export type ToastType = "success" | "error" | "warning" | "info";
type ToastState = { message: string; type: ToastType; key: number } | null;

const ICON: Record<ToastType, IconName> = {
  success: "circle-check",
  error: "triangle-exclamation",
  warning: "exclamation-triangle",
  info: "info-circle",
};

export function useToast() {
  const [toast, setToast] = useState<ToastState>(null);
  const [leaving, setLeaving] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setLeaving(true);
    leaveTimer.current = setTimeout(() => {
      setToast(null);
      setLeaving(false);
    }, 300);
  }, []);

  const show = useCallback(
    (message: string, type: ToastType = "info", duration = 4000) => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
      setLeaving(false);
      setToast({ message, type, key: Date.now() });
      hideTimer.current = setTimeout(hide, duration);
    },
    [hide],
  );

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
    },
    [],
  );

  const view = (
    <div className="toast-container" id="toast-container">
      {toast ? (
        <div
          key={toast.key}
          id="toast-box"
          className={`toast-custom p-3 toast-${toast.type}-custom`}
          role={toast.type === "error" ? "alert" : "status"}
          style={{ display: "flex", animation: leaving ? "toastSlideOut 0.3s ease-in" : undefined }}
        >
          <Icon name={ICON[toast.type]} className="me-2 fs-6" />
          <span id="toast-message">{toast.message}</span>
          <button type="button" className="btn-close ms-auto" id="toast-close" aria-label="Close" onClick={hide}></button>
        </div>
      ) : null}
    </div>
  );

  return { show, hide, view };
}
