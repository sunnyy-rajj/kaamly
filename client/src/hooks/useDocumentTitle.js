import { useEffect } from 'react';

/** Sets the browser tab title, e.g. "Find Jobs · KAAMLY". */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · KAAMLY` : 'KAAMLY — Find Work. Earn Better.';
  }, [title]);
}

export default useDocumentTitle;
