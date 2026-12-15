import { useState } from 'react';
import { MapPin, Search, Users } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Input from '../../components/ui/Input.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Modal from '../../components/ui/Modal.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import RatingStars from '../../components/ui/Rating.jsx';
import { SkeletonCard } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDebounce from '../../hooks/useDebounce.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { workerApi } from '../../services/api.js';
import { formatSalary } from '../../utils/format.js';

/** Browse workers available near the business. */
export default function WorkerDirectory() {
  const { t } = useLanguage();
  useDocumentTitle(t('nav.workers'));

  const [city, setCity] = useState('');
  const [query, setQuery] = useState('');
  const [profileTarget, setProfileTarget] = useState(null);
  const debouncedQuery = useDebounce(query, 400);

  const { data, loading, error, refetch } = useApi(
    () =>
      workerApi.list({
        city: city.trim() || undefined,
        q: debouncedQuery.trim() || undefined,
      }),
    [city, debouncedQuery]
  );

  const workers = data?.workers || [];

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{t('nav.workers')}</h1>
          <p>Workers who have created a KAAMLY profile in your area.</p>
        </div>
      </div>

      <form
        className="jobs-search-row"
        onSubmit={(event) => {
          event.preventDefault();
          refetch();
        }}
        role="search"
      >
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search worker by name"
          aria-label="Search worker by name"
        />
        <Input
          value={city}
          onChange={(event) => setCity(event.target.value)}
          placeholder="Filter by city"
          aria-label="Filter by city"
        />
        <Button type="submit" icon={Search}>
          {t('common.search')}
        </Button>
      </form>

      {error && (
        <Alert type="error" title={error}>
          <Button size="sm" variant="outline" onClick={refetch}>
            {t('common.retry')}
          </Button>
        </Alert>
      )}

      {loading && <SkeletonCard count={4} />}

      {!loading && !error && workers.length === 0 && (
        <EmptyState
          icon={Users}
          title="No workers found"
          text="Try a different city or name. Workers appear here once they create a profile."
        />
      )}

      {!loading && workers.length > 0 && (
        <div className="worker-grid">
          {workers.map((worker) => (
            <article key={worker.id} className="card worker-card">
              <Avatar src={worker.avatarUrl} name={worker.fullName} size="lg" />
              <h2>{worker.fullName}</h2>
              <p className="muted-text">
                <MapPin size={14} /> {[worker.area, worker.city].filter(Boolean).join(', ') || 'Location not set'}
              </p>
              <RatingStars value={worker.rating.average} count={worker.rating.total} />
              <div className="tag-row">
                {worker.skills.slice(0, 3).map((skill) => (
                  <span key={skill} className="tag">{skill}</span>
                ))}
              </div>
              <p className="worker-pay">
                {formatSalary(worker.expectedSalary, worker.salaryPeriod, t)}
              </p>
              <Button size="sm" variant="outline" onClick={() => setProfileTarget(worker)}>
                {t('common.viewProfile')}
              </Button>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(profileTarget)}
        onClose={() => setProfileTarget(null)}
        title={profileTarget?.fullName || 'Worker'}
      >
        {profileTarget && (
          <div className="worker-profile-view">
            <div className="applicant-card-head">
              <Avatar src={profileTarget.avatarUrl} name={profileTarget.fullName} size="lg" />
              <div>
                <h2>{profileTarget.fullName}</h2>
                <p className="muted-text">
                  {[profileTarget.area, profileTarget.city].filter(Boolean).join(', ')}
                </p>
                <RatingStars value={profileTarget.rating.average} count={profileTarget.rating.total} />
              </div>
            </div>
            <p className="muted-text">
              Contact details are shared with employers when the worker applies for a job.
            </p>
            <div className="tag-row">
              {profileTarget.skills.map((skill) => (
                <span key={skill} className="tag">{skill}</span>
              ))}
            </div>
            <p className="worker-pay">
              {t('worker.expectedSalary')}: {formatSalary(profileTarget.expectedSalary, profileTarget.salaryPeriod, t)}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
