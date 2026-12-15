import { Link } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Clock,
  MessageSquare,
  PlusCircle,
  Users,
} from 'lucide-react';

import StatCard from '../../components/StatCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import RatingStars from '../../components/ui/Rating.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { employerApi } from '../../services/api.js';
import { formatSalary, timeAgo } from '../../utils/format.js';

export default function EmployerDashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();
  useDocumentTitle(t('employer.dashboard'));

  const { data, loading, error, refetch } = useApi(() => employerApi.dashboard(), []);

  if (loading) return <Loader label={t('common.loading')} />;

  if (error || !data) {
    return (
      <Alert type="error" title={error || 'Could not load dashboard'}>
        <Button size="sm" variant="outline" onClick={refetch}>
          {t('common.retry')}
        </Button>
      </Alert>
    );
  }

  const { stats, completion, profile, recentApplications, recentJobs, rating } = data;

  return (
    <div className="page-stack">
      <section className="welcome-banner">
        <div>
          <h1>
            {t('employer.welcome')}, {user?.fullName?.split(' ')[0] || 'there'} 👋
          </h1>
          <p>{profile?.businessName || 'Add your business name so workers recognise you.'}</p>
        </div>
        <Button to="/employer/jobs/new" icon={PlusCircle} className="welcome-cta">
          {t('employer.postJob')}
        </Button>
      </section>

      {completion.percentage < 100 && (
        <section className="completion-card card">
          <div className="completion-head">
            <div>
              <h2>{t('employer.profileTitle')}</h2>
              <p>Complete your business profile to build trust with workers.</p>
            </div>
            <strong>{completion.percentage}%</strong>
          </div>
          <div className="progress-track">
            <span style={{ width: `${completion.percentage}%` }} />
          </div>
          <Button to="/employer/profile" variant="outline" size="sm">
            {t('common.edit')}
          </Button>
        </section>
      )}

      <section className="stat-grid stat-grid-5">
        <StatCard label={t('employer.totalJobs')} value={stats.totalJobs} icon={Briefcase} tone="blue" />
        <StatCard label={t('employer.activeJobs')} value={stats.activeJobs} icon={CheckCircle2} tone="green" />
        <StatCard label={t('employer.totalApplications')} value={stats.totalApplications} icon={ClipboardList} tone="purple" />
        <StatCard label={t('employer.pendingApplications')} value={stats.pendingApplications} icon={Clock} tone="amber" />
        <StatCard label={t('employer.acceptedWorkers')} value={stats.acceptedWorkers} icon={Users} tone="green" />
      </section>

      <div className="dashboard-columns">
        <section className="card">
          <div className="card-heading">
            <h2>{t('employer.recentApplications')}</h2>
            <Link to="/employer/jobs" className="link-more">
              {t('employer.manageJobs')}
            </Link>
          </div>

          {recentApplications.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={t('employer.noApplicants')}
              text="Post a job to start receiving applications."
              action={<Button to="/employer/jobs/new" size="sm">{t('employer.postJob')}</Button>}
            />
          ) : (
            <ul className="applicant-list">
              {recentApplications.map((application) => (
                <li key={application.id} className="applicant-row">
                  <div>
                    <strong>{application.worker.fullName}</strong>
                    <span className="mini-list-sub">
                      {application.job.title} · {application.worker.area || application.worker.city || 'Location not set'}
                    </span>
                  </div>
                  <div className="applicant-row-actions">
                    <Badge status={application.status}>{t(`status.${application.status}`)}</Badge>
                    <Button
                      to={`/employer/jobs/${application.jobId}/applicants`}
                      size="sm"
                      variant="outline"
                    >
                      {t('common.view')}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="dashboard-side">
          <section className="card">
            <div className="card-heading">
              <h2>Your rating</h2>
            </div>
            <div className="rating-block">
              <RatingStars value={rating.average} count={rating.total} />
              <p className="muted-text">
                {rating.total > 0
                  ? 'Workers rating your completed jobs.'
                  : 'Complete a job to receive your first review.'}
              </p>
            </div>
          </section>

          <section className="card">
            <div className="card-heading">
              <h2>{t('employer.manageJobs')}</h2>
              <Link to="/employer/jobs" className="link-more">
                {t('common.viewAll')}
              </Link>
            </div>

            {recentJobs.length === 0 ? (
              <p className="muted-text">{t('employer.noJobs')}</p>
            ) : (
              <ul className="mini-list">
                {recentJobs.map((job) => (
                  <li key={job.id}>
                    <div>
                      <Link to={`/employer/jobs/${job.id}/applicants`} className="mini-list-title">
                        {job.title}
                      </Link>
                      <span className="mini-list-sub">
                        {formatSalary(job.salaryAmount, job.salaryPeriod, t)} · {job.applicantCount} applied
                      </span>
                    </div>
                    <Badge status={job.status}>{t(`status.${job.status}`)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="card-heading">
              <h2>{t('nav.messages')}</h2>
            </div>
            <p className="muted-text">
              Talk to applicants about timing, wages and site details.
            </p>
            <Button to="/employer/messages" variant="outline" icon={MessageSquare} size="sm">
              {t('nav.messages')}
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}
