import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Search } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDebounce from '../../hooks/useDebounce.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { adminApi } from '../../services/api.js';
import { formatDate } from '../../utils/format.js';

export default function ManageApplications() {
  const { t } = useLanguage();
  useDocumentTitle(t('admin.manageApplications'));

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const debouncedQuery = useDebounce(query, 400);

  const { data, loading, error, refetch } = useApi(
    () =>
      adminApi.applications({
        q: debouncedQuery.trim() || undefined,
        status: status || undefined,
        page,
        limit: 15,
      }),
    [debouncedQuery, status, page]
  );

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{t('admin.manageApplications')}</h1>
          <p>Every application on the platform and its current status.</p>
        </div>
      </div>

      <form className="jobs-search-row" onSubmit={(event) => event.preventDefault()} role="search">
        <Input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Search by worker or job title"
          aria-label="Search applications"
        />
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          placeholder="All statuses"
          options={[
            { value: 'pending', label: t('status.pending') },
            { value: 'accepted', label: t('status.accepted') },
            { value: 'rejected', label: t('status.rejected') },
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

      {!loading && !error && data?.applications.length === 0 && (
        <EmptyState icon={ClipboardList} title="No applications found" text="Try a different search or status." />
      )}

      {!loading && data?.applications.length > 0 && (
        <>
          <div className="table-wrap card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Worker</th>
                  <th>Job</th>
                  <th>Employer</th>
                  <th>{t('common.status')}</th>
                  <th>Applied</th>
                </tr>
              </thead>
              <tbody>
                {data.applications.map((application) => (
                  <tr key={application.id}>
                    <td>
                      <strong>{application.worker.fullName}</strong>
                      <span className="table-sub">{application.worker.email}</span>
                    </td>
                    <td>
                      <Link to={`/jobs/${application.jobId}`}>{application.job.title}</Link>
                      <span className="table-sub">{application.job.category}</span>
                    </td>
                    <td>{application.job.businessName || '—'}</td>
                    <td>
                      <Badge status={application.status}>{t(`status.${application.status}`)}</Badge>
                    </td>
                    <td>{formatDate(application.createdAt)}</td>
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
