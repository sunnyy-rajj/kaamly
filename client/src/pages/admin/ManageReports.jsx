import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag, Mail, MailOpen } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Field from '../../components/ui/Field.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { adminApi, getErrorMessage } from '../../services/api.js';
import { formatDate } from '../../utils/format.js';

const FILTERS = [
  { key: 'pending', labelKey: 'status.pending' },
  { key: 'resolved', labelKey: 'status.resolved' },
  { key: 'dismissed', labelKey: 'status.dismissed' },
  { key: '', labelKey: 'common.all' },
];

export default function ManageReports() {
  const { t } = useLanguage();
  const toast = useToast();
  useDocumentTitle(t('admin.manageReports'));

  const [status, setStatus] = useState('pending');
  const [target, setTarget] = useState(null);
  const [adminNote, setAdminNote] = useState('');
  const [removeJob, setRemoveJob] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data, loading, error, refetch } = useApi(
    () => adminApi.reports({ status: status || undefined }),
    [status]
  );
  const {
    data: inbox,
    loading: inboxLoading,
    refetch: refetchInbox,
  } = useApi(() => adminApi.contactMessages({ limit: 20 }), []);

  const resolve = async (decision) => {
    setBusy(true);
    try {
      await adminApi.resolveReport(target.id, {
        status: decision,
        adminNote: adminNote.trim() || undefined,
        removeJob: removeJob || undefined,
      });
      toast.success(`Report ${decision}`);
      setTarget(null);
      setAdminNote('');
      setRemoveJob(false);
      refetch();
    } catch (resolveError) {
      toast.error(getErrorMessage(resolveError));
    } finally {
      setBusy(false);
    }
  };

  const markRead = async (message) => {
    try {
      await adminApi.markContactRead(message.id);
      refetchInbox();
    } catch (readError) {
      toast.error(getErrorMessage(readError));
    }
  };

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{t('admin.manageReports')}</h1>
          <p>Reports submitted by workers and employers, plus messages from the contact form.</p>
        </div>
      </div>

      <div className="filter-tabs" role="tablist">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={status === item.key}
            className={`filter-tab ${status === item.key ? 'active' : ''}`}
            onClick={() => setStatus(item.key)}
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

      {!loading && !error && data?.reports.length === 0 && (
        <EmptyState icon={Flag} title={t('admin.noReports')} text="New reports will appear here for review." />
      )}

      {!loading && data?.reports.length > 0 && (
        <div className="report-list">
          {data.reports.map((report) => (
            <article key={report.id} className="card report-card">
              <div className="report-head">
                <div>
                  <h2>{report.reason}</h2>
                  <p className="muted-text">
                    {report.targetType === 'job' ? 'Job report' : 'Account report'} ·{' '}
                    {report.reporterName} ({report.reporterRole}) · {formatDate(report.createdAt)}
                  </p>
                </div>
                <Badge status={report.status}>{t(`status.${report.status}`)}</Badge>
              </div>

              <div className="report-targets">
                {report.targetJobTitle && (
                  <p>
                    Reported job:{' '}
                    <Link to={`/jobs/${report.targetJobId}`}>{report.targetJobTitle}</Link>
                  </p>
                )}
                {report.targetUserName && (
                  <p>
                    Reported account: <strong>{report.targetUserName}</strong>
                  </p>
                )}
                {report.details && <p className="report-details">“{report.details}”</p>}
                {report.adminNote && (
                  <p className="muted-text">Admin note: {report.adminNote}</p>
                )}
              </div>

              {report.status === 'pending' && (
                <div className="report-actions">
                  <Button
                    size="sm"
                    icon={Flag}
                    onClick={() => {
                      setTarget(report);
                      setAdminNote('');
                      setRemoveJob(false);
                    }}
                  >
                    {t('admin.resolve')}
                  </Button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <section className="card">
        <div className="card-heading">
          <h2>
            <Mail size={18} /> {t('admin.supportMessages')}
          </h2>
          <Badge tone="badge-blue">{inbox?.unreadCount || 0} unread</Badge>
        </div>

        {inboxLoading ? (
          <Loader compact />
        ) : !inbox?.messages.length ? (
          <p className="muted-text">No contact messages yet.</p>
        ) : (
          <ul className="message-inbox">
            {inbox.messages.map((message) => (
              <li key={message.id} className={message.isRead ? '' : 'unread'}>
                <div className="inbox-head">
                  <div>
                    <strong>{message.subject}</strong>
                    <span className="table-sub">
                      {message.name} · {message.email}
                      {message.phone ? ` · ${message.phone}` : ''} · {formatDate(message.createdAt)}
                    </span>
                  </div>
                  {message.isRead ? (
                    <Badge tone="badge-slate" icon={MailOpen}>
                      Read
                    </Badge>
                  ) : (
                    <Button size="sm" variant="outline" icon={MailOpen} onClick={() => markRead(message)}>
                      {t('admin.markRead')}
                    </Button>
                  )}
                </div>
                <p>{message.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title="Resolve report"
        footer={
          <div className="form-actions">
            <Button variant="outline" onClick={() => setTarget(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" loading={busy} onClick={() => resolve('dismissed')}>
              {t('admin.dismiss')}
            </Button>
            <Button loading={busy} onClick={() => resolve('resolved')}>
              {t('admin.resolve')}
            </Button>
          </div>
        }
      >
        <div className="form-stack">
          <p className="muted-text">
            {target?.reason} — {target?.targetJobTitle || target?.targetUserName}
          </p>

          <Field label={t('admin.adminNote')} htmlFor="admin-note">
            <textarea
              id="admin-note"
              className="input textarea"
              rows={3}
              maxLength={500}
              value={adminNote}
              onChange={(event) => setAdminNote(event.target.value)}
              placeholder="What action did you take?"
            />
          </Field>

          {target?.targetType === 'job' && target?.targetJobId && (
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={removeJob}
                onChange={(event) => setRemoveJob(event.target.checked)}
              />
              <span>{t('admin.removeJob')} permanently</span>
            </label>
          )}
        </div>
      </Modal>
    </div>
  );
}
