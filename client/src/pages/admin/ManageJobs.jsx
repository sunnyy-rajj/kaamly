import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Search, Trash2 } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDebounce from '../../hooks/useDebounce.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { adminApi, getErrorMessage } from '../../services/api.js';
import { formatDate, formatSalary } from '../../utils/format.js';

export default function ManageJobs() {
  const { t } = useLanguage();
  const toast = useToast();
  useDocumentTitle(t('admin.manageJobs'));

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const debouncedQuery = useDebounce(query, 400);

  const { data, loading, error, refetch } = useApi(
    () =>
      adminApi.jobs({
        q: debouncedQuery.trim() || undefined,
        status: status || undefined,
        page,
        limit: 15,
      }),
    [debouncedQuery, status, page]
  );

  const removeJob = async (job) => {
    if (!window.confirm(t('admin.removeJobConfirm'))) return;
    setBusyId(job.id);
    try {
      await adminApi.removeJob(job.id);
      toast.success('Job removed');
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
          <h1>{t('admin.manageJobs')}</h1>
          <p>Review every job post on the platform and remove fake or inappropriate ones.</p>
        </div>
      </div>

      <form className="jobs-search-row" onSubmit={(event) => event.preventDefault()} role="search">
        <Input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Search by job title or employer"
          aria-label="Search jobs"
        />
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          placeholder="All statuses"
          options={[
            { value: 'open', label: t('status.open') },
            { value: 'closed', label: t('status.closed') },
            { value: 'completed', label: t('status.completed') },
          ]}
          aria-label="Filter by status"
        />
        <Button type="button" variant="outline" icon={Search} onClick={refetch}>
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

      {loading && <Loader />}

      {!loading && !error && data?.jobs.length === 0 && (
        <EmptyState icon={Briefcase} title="No jobs found" text="Try another search or status filter." />
      )}

      {!loading && data?.jobs.length > 0 && (
        <>
          <div className="table-wrap card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job</th>
                  <th>Employer</th>
                  <th>{t('common.location')}</th>
                  <th>{t('common.salary')}</th>
                  <th>{t('common.status')}</th>
                  <th>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {data.jobs.map((job) => (
                  <tr key={job.id}>
                    <td>
                      <Link to={`/jobs/${job.id}`}>
                        <strong>{job.title}</strong>
                      </Link>
                      <span className="table-sub">
                        {job.category} · {job.applicantCount} applicants · {formatDate(job.createdAt)}
                      </span>
                    </td>
                    <td>
                      {job.employer.businessName}
                      <span className="table-sub">
                        {job.employer.isVerified ? t('common.verified') : t('status.unverified')}
                      </span>
                    </td>
                    <td>{[job.area, job.city].filter(Boolean).join(', ')}</td>
                    <td>{formatSalary(job.salaryAmount, job.salaryPeriod, t)}</td>
                    <td>
                      <Badge status={job.status}>{t(`status.${job.status}`)}</Badge>
                    </td>
                    <td>
                      <div className="table-actions">
                        <Button size="sm" variant="outline" to={`/jobs/${job.id}`}>
                          {t('common.view')}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          icon={Trash2}
                          loading={busyId === job.id}
                          onClick={() => removeJob(job)}
                        >
                          {t('admin.removeJob')}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}
