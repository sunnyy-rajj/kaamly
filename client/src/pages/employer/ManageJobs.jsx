import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  Pencil,
  PlusCircle,
  Trash2,
  Users,
  XCircle,
  Lock,
  Unlock,
} from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { getErrorMessage, jobsApi } from '../../services/api.js';
import { formatDate, formatSalary } from '../../utils/format.js';

const FILTERS = [
  { key: '', labelKey: 'common.all' },
  { key: 'open', labelKey: 'status.open' },
  { key: 'closed', labelKey: 'status.closed' },
  { key: 'completed', labelKey: 'status.completed' },
];

export default function ManageJobs() {
  const { t } = useLanguage();
  const toast = useToast();
  useDocumentTitle(t('employer.manageJobs'));

  const [filter, setFilter] = useState('');
  const [busyId, setBusyId] = useState(null);
  const { data, loading, error, refetch } = useApi(
    () => jobsApi.mine({ status: filter || undefined, limit: 50 }),
    [filter]
  );

  const changeStatus = async (job, status) => {
    setBusyId(job.id);
    try {
      await jobsApi.setStatus(job.id, status);
      toast.success(`Job marked as ${status}`);
      refetch();
    } catch (statusError) {
      toast.error(getErrorMessage(statusError));
    } finally {
      setBusyId(null);
    }
  };

  const removeJob = async (job) => {
    if (!window.confirm(t('employer.deleteConfirm'))) return;
    setBusyId(job.id);
    try {
      await jobsApi.remove(job.id);
      toast.success('Job deleted');
      refetch();
    } catch (removeError) {
      toast.error(getErrorMessage(removeError));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{t('employer.manageJobs')}</h1>
          <p>Edit your job posts, review applicants and close filled positions.</p>
        </div>
        <Button to="/employer/jobs/new" icon={PlusCircle}>
          {t('employer.postJob')}
        </Button>
      </div>

      <div className="filter-tabs" role="tablist">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={filter === item.key}
            className={`filter-tab ${filter === item.key ? 'active' : ''}`}
            onClick={() => setFilter(item.key)}
          >
            {t(item.labelKey)}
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

      {!loading && !error && data?.jobs.length === 0 && (
        <EmptyState
          icon={Briefcase}
          title={t('employer.noJobs')}
          text="Post your first job and start receiving applications today."
          action={<Button to="/employer/jobs/new" icon={PlusCircle}>{t('employer.postJob')}</Button>}
        />
      )}

      {!loading && data?.jobs.length > 0 && (
        <div className="manage-jobs">
          {data.jobs.map((job) => (
            <article key={job.id} className="card manage-job-card">
              <div className="manage-job-main">
                <div className="manage-job-title">
                  <Link to={`/jobs/${job.id}`}>{job.title}</Link>
                  <Badge status={job.status}>{t(`status.${job.status}`)}</Badge>
                </div>
                <div className="manage-job-meta">
                  <span>{job.category}</span>
                  <span>{[job.area, job.city].filter(Boolean).join(', ')}</span>
                  <span>{formatSalary(job.salaryAmount, job.salaryPeriod, t)}</span>
                  <span>{job.workersRequired} workers</span>
                  <span>Posted {formatDate(job.createdAt)}</span>
                </div>
                <div className="manage-job-stats">
                  <span>
                    <Users size={15} /> {job.applicantCount} applied
                  </span>
                  <span>
                    <CheckCircle2 size={15} /> {job.acceptedCount} accepted
                  </span>
                </div>
              </div>

              <div className="manage-job-actions">
                <Button
                  to={`/employer/jobs/${job.id}/applicants`}
                  size="sm"
                  variant="primary"
                  icon={Users}
                >
                  {t('employer.applicants')}
                </Button>
                <Button
                  to={`/employer/jobs/${job.id}/edit`}
                  size="sm"
                  variant="outline"
                  icon={Pencil}
                >
                  {t('common.edit')}
                </Button>

                {job.status === 'open' && (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={CheckCircle2}
                      loading={busyId === job.id}
                      onClick={() => changeStatus(job, 'completed')}
                    >
                      {t('employer.markCompleted')}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={Lock}
                      loading={busyId === job.id}
                      onClick={() => changeStatus(job, 'closed')}
                    >
                      {t('employer.closeJob')}
                    </Button>
                  </>
                )}

                {job.status === 'closed' && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Unlock}
                    loading={busyId === job.id}
                    onClick={() => changeStatus(job, 'open')}
                  >
                    Reopen
                  </Button>
                )}

                {job.status === 'completed' && (
                  <Badge tone="badge-blue" icon={CheckCircle2}>
                    Work completed
                  </Badge>
                )}

                <Button
                  size="sm"
                  variant="danger"
                  icon={job.status === 'open' ? XCircle : Trash2}
                  loading={busyId === job.id}
                  onClick={() => removeJob(job)}
                >
                  {t('common.delete')}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
