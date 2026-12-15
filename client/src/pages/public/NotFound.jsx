import { SearchX } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';

export default function NotFound() {
  const { t } = useLanguage();
  useDocumentTitle('404');

  return (
    <div className="container section">
      <EmptyState
        icon={SearchX}
        title={t('misc.pageNotFound')}
        text={t('misc.pageNotFoundText')}
        action={<Button to="/">{t('misc.goHome')}</Button>}
      />
    </div>
  );
}
