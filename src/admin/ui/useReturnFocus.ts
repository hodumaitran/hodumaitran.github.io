import { useCallback, useRef } from "react";

/**
 * For dialogs controlled from outside (no Radix <Trigger>): remembers the
 * element that had focus when the dialog opened and returns focus to it on
 * close (WCAG 2.4.3). Pass the result to `onCloseAutoFocus`.
 */
export function useReturnFocus(open: boolean): (event: Event) => void {
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  // Runs during the render in which `open` flips to true: focus has not moved yet.
  if (open && !wasOpen.current) opener.current = document.activeElement as HTMLElement | null;
  wasOpen.current = open;

  return useCallback((event: Event) => {
    event.preventDefault();
    if (opener.current?.isConnected) opener.current.focus();
  }, []);
}
