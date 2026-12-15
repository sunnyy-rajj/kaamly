import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, MessageSquare, Star, Undo2 } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import ReviewForm from '../../components/ReviewForm.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import {
  applicationsApi,
  getErrorMessage,
  messagesApi,
  reviewsApi,
} from '../../services/api.js';
import { formatDate, formatSalary } from '../../utils/format.js';

const TABS = [
  { key: '', labelKey: 'common.all' },
  { key: 'pending', labelKey: 'status.pending' },
  { key: 'accepted', labelKey: 'status.accepted' },
  { key: 'rejected', labelKey: 'status.rejected' },
];

export default function MyApplications() {
  const { t } = useLanguage();
  const toast = useToast();
  useDocumentTitle(t('worker.myApplications'));

  const [tab, setTab] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);

  const { data, loading, error, refetch } = useApi(
    () => applicationsApi.mine({ status: tab || undefined }),
    [tab]
  );
  const { data: reviewable } = useApi(() => reviewsApi.reviewable(), []);

  const reviewableJobIds = new Set((reviewable?.jobs || []).map((job) => job.id));

  const withdraw = async (application) => {
    if (!window.confirm(t('worker.withdrawConfirm'))) return;
    setBusyId(application.id);
    try {
      await applicationsApi.withdraw(application.id);
      toast.success('Application withdrawn');
      refetch();
    } catch (withdrawError) {
      toast.error(getErrorMessage(withdrawError));
    } finally {
      setBusyId(null);
    }
  };

  const openMessages = async (application) => {
    setBusyId(application.id);
    try {
      const result = await messagesApi.open(application.jobId);
      window.location.assign(`/worker/messages?c=${result.conversation.id}`);
    } catch (messageError) {
      toast.error(getErrorMessage(messageError));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{t('worker.myApplications')}</h1>
          <p>Track every job you applied for and its current status.</p>
        </div>
      </div>

      <div className="filter-tabs" role="tablist">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`filter-tab ${tab === item.key ? 'active' : ''}`}
            onClick={() => setTab(item.key)}
          >
            {t(item.labelKey)}
            {data?.counts && item.key && data.counts[item.key] > 0 && (
              <span className="tab-count">{data.counts[item.key]}</span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <Alert type="error" title={error}>
          <Button size="sm" variant="outline" onClick={refetch}>
            {t('common.retry')}
          </Button>
        </Alert>
      )}

      {loading && <Loader />}

      {!loading && !error && data?.applications.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title="No applications here"
          text="Find jobs near you and apply with one tap."
          action={<Button to="/jobs">{t('nav.findJobs')}</Button>}
        />
      )}

      {!loading && data?.applications.length > 0 && (
        <div className="application-list">
          {data.applications.map((application) => (
            <article key={application.id} className="card application-card">
              <div className="application-main">
                <div className="application-title-row">
                  <Link to={`/jobs/${application.jobId}`} className="application-title">
                    {application.job.title}
                  </Link>
                  <Badge status={application.status}>{t(`status.${application.status}`)}</Badge>
                </div>
                <div className="application-meta">
                  <span>{application.job.businessName}</span>
                  <span>
                    {application.job.locationArea}, {application.job.locationCity}
                  </span>
                  <span>{formatSalary(application.job.salaryAmount, application.job.salaryPeriod, t)}</span>
                  <span>Applied {formatDate(application.createdAt)}</span>
                </div>
                {application.coverNote && (
                  <p className="application-note">“{application.coverNote}”</p>
                )}
              </div>

              <div className="application-actions">
                {application.status === 'pending' && (
                  <Button
                    size="sm"
                    variant="outline"
                    icon={Undo2}
                    loading={busyId === application.id}
                    onClick={() => withdraw(application)}
                  >
                    Withdraw
                  </Button>
                )}

                {application.status !== 'withdrawn' && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={MessageSquare}
                    onClick={() => openMessages(application)}
                  >
                    {t('common.message')}
                  </Button>
                )}

                {application.status === 'accepted' && reviewableJobIds.has(application.jobId) && (
                  <Button
                    size="sm"
                    icon={Star}
                    onClick={() =>
                      setReviewTarget({
                        jobId: application.jobId,
                        jobTitle: application.job.title,
                      })
                    }
                  >
                    {t('worker.leaveReview')}
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <ReviewForm
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        jobId={reviewTarget?.jobId}
        title={reviewTarget ? `${t('worker.reviewTitle')}: ${reviewTarget.jobTitle}` : ''}
        onSubmitted={refetch}
      />
    </div>
  );
}
