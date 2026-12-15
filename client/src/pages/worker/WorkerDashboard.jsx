import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Clock,
  Search,
  User,
  Bell,
} from 'lucide-react';

import StatCard from '../../components/StatCard.jsx';
import JobCard from '../../components/JobCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { workerApi } from '../../services/api.js';
import { formatSalary, timeAgo } from '../../utils/format.js';

export default function WorkerDashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();
  useDocumentTitle(t('worker.dashboard'));

  const { data, loading, error, refetch } = useApi(() => workerApi.dashboard(), []);

  if (loading) {
    return <Loader label={t('common.loading')} />;
  }

  if (error || !data) {
    return (
      <Alert type="error" title={error || 'Could not load dashboard'}>
        <Button size="sm" variant="outline" onClick={refetch}>
          {t('common.retry')}
        </Button>
      </Alert>
    );
  }

  const { stats, completion, recommendedJobs, recentApplications, recentNotifications } = data;

  return (
    <div className="page-stack">
      <section className="welcome-banner">
        <div>
          <h1>
            {t('worker.welcome')}, {user?.fullName?.split(' ')[0] || 'friend'} 👋
          </h1>
          <p>{stats.accepted > 0 ? 'Great work — keep your profile updated to get more matches.' : 'Your next job is a few clicks away.'}</p>
        </div>
        <Button to="/jobs" icon={Search} className="welcome-cta">
          {t('nav.findJobs')}
        </Button>
      </section>

      <section className="completion-card card">
        <div className="completion-head">
          <div>
            <h2>{t('worker.completion')}</h2>
            <p>{completion.percentage < 100 ? t('worker.completeProfile') : 'Your profile is complete. Nice!'}</p>
          </div>
          <strong>{completion.percentage}%</strong>
        </div>
        <div className="progress-track" role="progressbar" aria-valuenow={completion.percentage} aria-valuemin="0" aria-valuemax="100">
          <span style={{ width: `${completion.percentage}%` }} />
        </div>
        {completion.percentage < 100 && (
          <Button to="/worker/profile" variant="outline" size="sm" icon={User}>
            {t('nav.profile')}
          </Button>
        )}
      </section>

      <section className="stat-grid">
        <StatCard label={t('worker.totalApplications')} value={stats.totalApplications} icon={ClipboardList} tone="blue" />
        <StatCard label={t('worker.pending')} value={stats.pending} icon={Clock} tone="amber" />
        <StatCard label={t('worker.accepted')} value={stats.accepted} icon={CheckCircle2} tone="green" />
        <StatCard label={t('worker.savedJobs')} value={stats.savedJobs} icon={Bookmark} tone="purple" />
      </section>

      <section className="quick-actions">
        <Button to="/jobs" icon={Search}>
          {t('nav.findJobs')}
        </Button>
        <Button to="/worker/applications" variant="outline" icon={ClipboardList}>
          {t('worker.myApplications')}
        </Button>
        <Button to="/worker/saved" variant="outline" icon={Bookmark}>
          {t('nav.savedJobs')}
        </Button>
        <Button to="/worker/messages" variant="outline" icon={Bell}>
          {t('nav.messages')}
        </Button>
      </section>

      <div className="dashboard-columns">
        <section className="card">
          <div className="card-heading">
            <h2>{t('worker.recommended')}</h2>
            <Link to="/jobs" className="link-more">
              {t('common.viewAll')} <ArrowRight size={15} />
            </Link>
          </div>

          {recommendedJobs.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title={t('worker.noRecommended')}
              action={<Button to="/worker/profile" size="sm">{t('worker.skillsHint').split('.')[0]}</Button>}
            />
          ) : (
            <div className="job-list">
              {recommendedJobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </section>

        <div className="dashboard-side">
          <section className="card">
            <div className="card-heading">
              <h2>{t('worker.recentApplications')}</h2>
              <Link to="/worker/applications" className="link-more">
                {t('common.viewAll')}
              </Link>
            </div>

            {recentApplications.length === 0 ? (
              <p className="muted-text">You have not applied for any job yet.</p>
            ) : (
              <ul className="mini-list">
                {recentApplications.map((application) => (
                  <li key={application.id}>
                    <div>
                      <Link to={`/jobs/${application.jobId}`} className="mini-list-title">
                        {application.job?.title}
                      </Link>
                      <span className="mini-list-sub">
                        {application.job?.businessName} · {formatSalary(application.job?.salaryAmount, application.job?.salaryPeriod, t)}
                      </span>
                    </div>
                    <Badge status={application.status}>{t(`status.${application.status}`)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="card-heading">
              <h2>{t('nav.notifications')}</h2>
              <Link to="/notifications" className="link-more">
                {t('common.viewAll')}
              </Link>
            </div>

            {recentNotifications.length === 0 ? (
              <p className="muted-text">{t('notifications.empty')}</p>
            ) : (
              <ul className="mini-list">
                {recentNotifications.map((notification) => (
                  <li key={notification.id} className="mini-notification">
                    <div>
                      <strong>{notification.title}</strong>
                      <span className="mini-list-sub">{notification.body}</span>
                      <span className="mini-time">{timeAgo(notification.createdAt)}</span>
                    </div>
                    {!notification.isRead && <span className="unread-dot" aria-label="Unread" />}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
