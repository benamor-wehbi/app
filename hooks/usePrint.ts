import { useState, useCallback, useEffect } from 'react';

const PREVIEW_CLASS = 'preview-mode';

/**
 * Hook to control print preview mode and execute printing.
 * - Adds/removes body.preview-mode for CSS (hides sidebar, header, shows only print area).
 * - Calls window.print() and cleans up after print dialog closes (afterprint).
 * Use for report pages so printed output matches the on-screen UI.
 */
export function usePrint() {
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const enterPreview = useCallback(() => {
    setIsPreviewMode(true);
    document.body.classList.add(PREVIEW_CLASS);
    window.scrollTo(0, 0);
  }, []);

  const exitPreview = useCallback(() => {
    setIsPreviewMode(false);
    document.body.classList.remove(PREVIEW_CLASS);
  }, []);

  const print = useCallback(() => {
    window.print();
  }, []);

  // When in preview mode, run print then cleanup when dialog closes (Print or Cancel).
  const requestPrint = useCallback(() => {
    enterPreview();
    // Allow next paint so preview-mode is applied, then open print dialog.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  }, [enterPreview]);

  // Clean up preview when print dialog closes (afterprint fires in most browsers).
  useEffect(() => {
    if (!isPreviewMode) return;
    const onAfterPrint = () => exitPreview();
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, [isPreviewMode, exitPreview]);

  return {
    isPreviewMode,
    enterPreview,
    exitPreview,
    print,
    requestPrint,
  };
}
