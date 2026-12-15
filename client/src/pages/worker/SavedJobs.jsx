import { useState } from 'react';
import { Bookmark } from 'lucide-react';

import JobCard from '../../components/JobCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { SkeletonCard } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { savedJobsApi } from '../../services/api.js';

export default function SavedJobs() {
  const { t } = useLanguage();
  useDocumentTitle(t('nav.savedJobs'));

  const { data, loading, error, refetch } = useApi(() => savedJobsApi.list(), []);
  const [removedIds, setRemovedIds] = useState([]);

  const jobs = (data?.jobs || []).filter((job) => !removedIds.includes(job.id));

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{t('nav.savedJobs')}</h1>
          <p>Jobs you saved to apply later.</p>
        </div>
        <Button to="/jobs" variant="outline">
          {t('nav.findJobs')}
        </Button>
      </div>

      {error && (
        <Alert type="error" title={error}>
          <Button size="sm" variant="outline" onClick={refetch}>
            {t('common.retry')}
          </Button>
        </Alert>
      )}

      {loading && <SkeletonCard count={3} />}

      {!loading && !error && jobs.length === 0 && (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs"
          text="Tap the bookmark icon on any job to save it here."
          action={<Button to="/jobs">{t('nav.findJobs')}</Button>}
        />
      )}

      {!loading && jobs.length > 0 && (
        <div className="job-grid">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              isSaved
              onSaveChange={(id, saved) => !saved && setRemovedIds((ids) => [...ids, id])}
            />
          ))}
        </div>
      )}
    </div>
  );
}
