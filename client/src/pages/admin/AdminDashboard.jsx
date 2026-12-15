import { Link } from 'react-router-dom';
import {
  Activity,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardList,
  Flag,
  MessageSquare,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';

import StatCard from '../../components/StatCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { adminApi } from '../../services/api.js';
import { timeAgo } from '../../utils/format.js';

const ACTION_TONE = {
  'user.registered': 'badge-blue',
  'user.login': 'badge-slate',
  'job.created': 'badge-green',
  'job.updated': 'badge-slate',
  'job.deleted': 'badge-red',
  'job.status_changed': 'badge-blue',
  'application.created': 'badge-green',
  'application.status_changed': 'badge-blue',
  'application.withdrawn': 'badge-amber',
  'report.created': 'badge-red',
  'admin.report_resolved': 'badge-green',
  'admin.user_blocked': 'badge-red',
  'admin.user_unblocked': 'badge-green',
  'admin.job_removed': 'badge-red',
  'admin.verification_reviewed': 'badge-blue',
  'contact.message': 'badge-purple',
};

export default function AdminDashboard() {
  const { t } = useLanguage();
  useDocumentTitle(t('admin.dashboard'));

  const { data: stats, loading, error, refetch } = useApi(() => adminApi.stats(), []);
  const { data: activity } = useApi(() => adminApi.activities(12), []);
  const { data: reports } = useApi(() => adminApi.reports({ status: 'pending' }), []);

  if (loading) return <Loader label={t('common.loading')} />;
  if (error || !stats) {
    return (
      <Alert type="error" title={error || 'Could not load dashboard'}>
        <Button size="sm" variant="outline" onClick={refetch}>
          {t('common.retry')}
        </Button>
      </Alert>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{t('admin.dashboard')}</h1>
          <p>Platform health, moderation queue and recent activity.</p>
        </div>
        <Button to="/admin/reports" variant="outline" icon={Flag}>
          {t('admin.pendingReports')} ({stats.pendingReports})
        </Button>
      </div>

      <section className="stat-grid stat-grid-4">
        <StatCard label={t('admin.totalUsers')} value={stats.users} icon={Users} tone="blue" hint={`${stats.blockedUsers} blocked`} />
        <StatCard label={t('admin.workers')} value={stats.workers} icon={Users} tone="green" />
        <StatCard label={t('admin.employers')} value={stats.employers} icon={Building2} tone="purple" />
        <StatCard label={t('admin.totalJobs')} value={stats.jobs} icon={Briefcase} tone="blue" />
      </section>

      <section className="stat-grid stat-grid-4">
        <StatCard label={t('admin.activeJobs')} value={stats.activeJobs} icon={CheckCircle2} tone="green" hint={`${stats.closedJobs} closed`} />
        <StatCard label={t('admin.applications')} value={stats.applications} icon={ClipboardList} tone="blue" hint={`${stats.acceptedApplications} accepted`} />
        <StatCard label={t('admin.pendingReports')} value={stats.pendingReports} icon={Flag} tone="red" hint={`${stats.totalReports} all time`} />
        <StatCard label="Pending verifications" value={stats.pendingVerifications} icon={ShieldCheck} tone="amber" />
      </section>

      <section className="quick-actions">
        <Button to="/admin/workers" variant="outline" icon={Users}>
          {t('admin.manageWorkers')}
        </Button>
        <Button to="/admin/employers" variant="outline" icon={Building2}>
          {t('admin.manageEmployers')}
        </Button>
        <Button to="/admin/jobs" variant="outline" icon={Briefcase}>
          {t('admin.manageJobs')}
        </Button>
        <Button to="/admin/applications" variant="outline" icon={ClipboardList}>
          {t('admin.manageApplications')}
        </Button>
      </section>

      <div className="dashboard-columns">
        <section className="card">
          <div className="card-heading">
            <h2>
              <Activity size={18} /> {t('admin.recentActivity')}
            </h2>
          </div>

          {!activity?.activities.length ? (
            <EmptyState icon={Activity} title="No activity yet" />
          ) : (
            <ul className="activity-list">
              {activity.activities.map((item) => (
                <li key={item.id}>
                  <span className="activity-dot" aria-hidden="true" />
                  <div className="activity-body">
                    <p>{item.description}</p>
                    <span className="mini-time">
                      {item.userName ? `${item.userName} · ` : ''}
                      {timeAgo(item.createdAt)}
                    </span>
                  </div>
                  <Badge tone={ACTION_TONE[item.action] || 'badge-slate'}>{item.action.split('.').pop().replace(/_/g, ' ')}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="dashboard-side">
          <section className="card">
            <div className="card-heading">
              <h2>{t('admin.pendingReports')}</h2>
              <Link to="/admin/reports" className="link-more">
                {t('common.viewAll')}
              </Link>
            </div>

            {!reports?.reports.length ? (
              <p className="muted-text">{t('admin.noReports')}</p>
            ) : (
              <ul className="mini-list">
                {reports.reports.slice(0, 4).map((report) => (
                  <li key={report.id}>
                    <div>
                      <strong>{report.reason}</strong>
                      <span className="mini-list-sub">
                        {report.targetType === 'job' ? report.targetJobTitle : report.targetUserName} ·{' '}
                        {report.reporterName}
                      </span>
                    </div>
                    <Badge status={report.status}>{t(`status.${report.status}`)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="card-heading">
              <h2>Platform totals</h2>
            </div>
            <ul className="mini-list plain">
              <li>
                <span>Verified employers</span>
                <strong>
                  <BadgeCheck size={15} className="verified-icon" /> {stats.verifiedEmployers}
                </strong>
              </li>
              <li>
                <span>Completed jobs</span>
                <strong>{stats.completedJobs}</strong>
              </li>
              <li>
                <span>Messages sent</span>
                <strong>
                  <MessageSquare size={15} /> {stats.messages}
                </strong>
              </li>
              <li>
                <span>Reviews</span>
                <strong>{stats.reviews}</strong>
              </li>
              <li>
                <span>Blocked accounts</span>
                <strong>
                  <XCircle size={15} /> {stats.blockedUsers}
                </strong>
              </li>
              <li>
                <span>Support messages</span>
                <strong>{stats.unreadContactMessages} unread</strong>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
