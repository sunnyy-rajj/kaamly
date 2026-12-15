import { useState } from 'react';
import { BadgeCheck, Building2, Search, ShieldOff, ShieldCheck, Users } from 'lucide-react';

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
import { formatDate } from '../../utils/format.js';

/**
 * Shared admin table for workers and employers.
 * `role` decides the columns and the verification action.
 */
export default function ManageUsers({ role = 'worker' }) {
  const { t } = useLanguage();
  const toast = useToast();
  const isEmployer = role === 'employer';
  useDocumentTitle(isEmployer ? t('admin.manageEmployers') : t('admin.manageWorkers'));

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [verification, setVerification] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const debouncedQuery = useDebounce(query, 400);

  const { data, loading, error, refetch } = useApi(
    () =>
      adminApi.users({
        role,
        q: debouncedQuery.trim() || undefined,
        status: status || undefined,
        verification: isEmployer && verification ? verification : undefined,
        page,
        limit: 15,
      }),
    [role, debouncedQuery, status, verification, page]
  );

  const changeStatus = async (user) => {
    const nextStatus = user.status === 'blocked' ? 'active' : 'blocked';
    setBusyId(user.id);
    try {
      await adminApi.setUserStatus(user.id, nextStatus);
      toast.success(`Account ${nextStatus === 'blocked' ? 'blocked' : 'unblocked'}`);
      refetch();
    } catch (statusError) {
      toast.error(getErrorMessage(statusError));
    } finally {
      setBusyId(null);
    }
  };

  const reviewVerification = async (user, decision) => {
    setBusyId(user.id);
    try {
      await adminApi.setVerification(user.id, { status: decision });
      toast.success(decision === 'verified' ? 'Employer verified' : 'Verification rejected');
      refetch();
    } catch (verifyError) {
      toast.error(getErrorMessage(verifyError));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{isEmployer ? t('admin.manageEmployers') : t('admin.manageWorkers')}</h1>
          <p>
            {isEmployer
              ? 'Review verification requests, block bad actors and check business details.'
              : 'All worker accounts with their applications and account status.'}
          </p>
        </div>
      </div>

      <form className="jobs-search-row" onSubmit={(event) => event.preventDefault()} role="search">
        <Input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Search by name, email or phone"
          aria-label="Search users"
        />
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          placeholder="All statuses"
          options={[
            { value: 'active', label: t('status.active') },
            { value: 'blocked', label: t('status.blocked') },
          ]}
          aria-label="Filter by status"
        />
        {isEmployer && (
          <Select
            value={verification}
            onChange={(event) => {
              setVerification(event.target.value);
              setPage(1);
            }}
            placeholder="All verification"
            options={[
              { value: 'verified', label: t('status.verified') },
              { value: 'pending', label: t('status.pending') },
              { value: 'unverified', label: t('status.unverified') },
              { value: 'rejected', label: t('status.rejected') },
            ]}
            aria-label="Filter by verification"
          />
        )}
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

      {!loading && !error && data?.users.length === 0 && (
        <EmptyState icon={isEmployer ? Building2 : Users} title="No accounts found" text="Try a different search or filter." />
      )}

      {!loading && data?.users.length > 0 && (
        <>
          <div className="table-wrap card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('common.name')}</th>
                  <th>{t('common.email')}</th>
                  {isEmployer ? <th>{t('common.businessName')}</th> : <th>{t('common.city')}</th>}
                  <th>{isEmployer ? t('employer.totalJobs') : t('admin.applications')}</th>
                  <th>{t('common.status')}</th>
                  {isEmployer && <th>{t('employer.verification')}</th>}
                  <th>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.fullName}</strong>
                      <span className="table-sub">Joined {formatDate(user.createdAt)}</span>
                    </td>
                    <td>{user.email}</td>
                    <td>{isEmployer ? user.businessName || '—' : user.city || '—'}</td>
                    <td>{isEmployer ? user.jobsCount : user.applicationsCount}</td>
                    <td>
                      <Badge status={user.status}>{t(`status.${user.status}`)}</Badge>
                    </td>
                    {isEmployer && (
                      <td>
                        <Badge status={user.verificationStatus || 'unverified'}>
                          {t(`status.${user.verificationStatus || 'unverified'}`)}
                        </Badge>
                      </td>
                    )}
                    <td>
                      <div className="table-actions">
                        <Button
                          size="sm"
                          variant={user.status === 'blocked' ? 'outline' : 'danger'}
                          icon={user.status === 'blocked' ? ShieldCheck : ShieldOff}
                          loading={busyId === user.id}
                          onClick={() => changeStatus(user)}
                        >
                          {user.status === 'blocked' ? t('admin.unblock') : t('admin.block')}
                        </Button>
                        {isEmployer && user.verificationStatus !== 'verified' && (
                          <Button
                            size="sm"
                            variant="success"
                            icon={BadgeCheck}
                            loading={busyId === user.id}
                            onClick={() => reviewVerification(user, 'verified')}
                          >
                            {t('admin.verify')}
                          </Button>
                        )}
                        {isEmployer && user.verificationStatus === 'pending' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            loading={busyId === user.id}
                            onClick={() => reviewVerification(user, 'rejected')}
                          >
                            {t('admin.rejectVerification')}
                          </Button>
                        )}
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
