import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Star,
  Users,
  XCircle,
} from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Modal from '../../components/ui/Modal.jsx';
import RatingStars from '../../components/ui/Rating.jsx';
import ReviewForm from '../../components/ReviewForm.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { applicationsApi, getErrorMessage, jobsApi, messagesApi } from '../../services/api.js';
import { formatDate, formatSalary, timeAgo } from '../../utils/format.js';

export default function Applicants() {
  const { id } = useParams();
  const { t } = useLanguage();
  const toast = useToast();
  useDocumentTitle(t('employer.applicants'));

  const { data, loading, error, refetch } = useApi(() => jobsApi.applicants(id), [id]);
  const [busyId, setBusyId] = useState(null);
  const [profileTarget, setProfileTarget] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);

  const job = data?.job;

  const updateStatus = async (application, status) => {
    setBusyId(application.id);
    try {
      await applicationsApi.setStatus(application.id, status);
      toast.success(status === 'accepted' ? 'Worker accepted' : 'Application rejected');
      refetch();
    } catch (statusError) {
      toast.error(getErrorMessage(statusError));
    } finally {
      setBusyId(null);
    }
  };

  const openMessages = async (application) => {
    setBusyId(application.id);
    try {
      const result = await messagesApi.open(Number(id), application.workerId);
      window.location.assign(`/employer/messages?c=${result.conversation.id}`);
    } catch (messageError) {
      toast.error(getErrorMessage(messageError));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Loader label={t('common.loading')} />;

  if (error) {
    return (
      <Alert type="error" title={error}>
        <Button size="sm" variant="outline" onClick={refetch}>
          {t('common.retry')}
        </Button>
      </Alert>
    );
  }

  return (
    <div className="page-stack">
      <Link to="/employer/jobs" className="back-link">
        <ArrowLeft size={17} /> {t('employer.manageJobs')}
      </Link>

      <div className="page-heading">
        <div>
          <h1>{job?.title}</h1>
          <p>
            {job?.area}, {job?.city} · {job?.workersRequired} workers needed ·{' '}
            <Badge status={job?.status}>{t(`status.${job?.status}`)}</Badge>
          </p>
        </div>
        <Button to={`/employer/jobs/${id}/edit`} variant="outline">
          {t('common.edit')}
        </Button>
      </div>

      <section className="stat-grid stat-grid-4">
        <div className="stat-card">
          <span className="stat-icon stat-icon-blue"><Users size={20} /></span>
          <div>
            <span className="stat-label">Applicants</span>
            <strong className="stat-value">{data.counts.total}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-amber"><Users size={20} /></span>
          <div>
            <span className="stat-label">{t('common.pending')}</span>
            <strong className="stat-value">{data.counts.pending}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-green"><CheckCircle2 size={20} /></span>
          <div>
            <span className="stat-label">{t('common.accepted')}</span>
            <strong className="stat-value">{data.counts.accepted}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-red"><XCircle size={20} /></span>
          <div>
            <span className="stat-label">{t('common.rejected')}</span>
            <strong className="stat-value">{data.counts.rejected}</strong>
          </div>
        </div>
      </section>

      {data.applications.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={t('employer.noApplicants')}
          text="Share the job or wait for workers to apply."
          action={<Button to="/employer/jobs">{t('employer.manageJobs')}</Button>}
        />
      ) : (
        <div className="applicant-cards">
          {data.applications.map((application) => (
            <article key={application.id} className="card applicant-card">
              <div className="applicant-card-head">
                <Avatar src={application.worker.avatarUrl} name={application.worker.fullName} size="lg" />
                <div>
                  <h2>{application.worker.fullName}</h2>
                  <p className="muted-text">
                    <MapPin size={14} />{' '}
                    {[application.worker.area, application.worker.city].filter(Boolean).join(', ') || 'Location not shared'}
                  </p>
                  <RatingStars value={application.worker.rating.average} count={application.worker.rating.total} />
                </div>
                <Badge status={application.status}>{t(`status.${application.status}`)}</Badge>
              </div>

              <div className="applicant-facts">
                <span>
                  {t('common.experience')}: <strong>{application.worker.experienceYears || 0} years</strong>
                </span>
                <span>
                  {t('worker.expectedSalary')}:{' '}
                  <strong>{formatSalary(application.worker.expectedSalary, application.worker.salaryPeriod, t)}</strong>
                </span>
                <span>Applied {timeAgo(application.createdAt)}</span>
              </div>

              {application.worker.skills?.length > 0 && (
                <div className="tag-row">
                  {application.worker.skills.slice(0, 6).map((skill) => (
                    <span key={skill.id} className="tag">
                      {skill.name}
                    </span>
                  ))}
                </div>
              )}

              {application.coverNote && <p className="application-note">“{application.coverNote}”</p>}

              <div className="applicant-card-actions">
                <Button size="sm" variant="outline" onClick={() => setProfileTarget(application.worker)}>
                  {t('common.viewProfile')}
                </Button>

                {application.status === 'pending' && (
                  <>
                    <Button
                      size="sm"
                      icon={CheckCircle2}
                      loading={busyId === application.id}
                      onClick={() => updateStatus(application, 'accepted')}
                    >
                      {t('employer.accept')}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      icon={XCircle}
                      loading={busyId === application.id}
                      onClick={() => updateStatus(application, 'rejected')}
                    >
                      {t('employer.reject')}
                    </Button>
                  </>
                )}

                <Button
                  size="sm"
                  variant="ghost"
                  icon={MessageSquare}
                  onClick={() => openMessages(application)}
                >
                  {t('common.message')}
                </Button>

                {application.status === 'accepted' && job?.status === 'completed' && (
                  <Button
                    size="sm"
                    variant="outline"
                    icon={Star}
                    onClick={() =>
                      setReviewTarget({
                        jobId: Number(id),
                        workerId: application.workerId,
                        workerName: application.worker.fullName,
                      })
                    }
                  >
                    {t('employer.reviewWorker')}
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(profileTarget)}
        onClose={() => setProfileTarget(null)}
        title={profileTarget?.fullName || 'Worker profile'}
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
                <RatingStars value={profileTarget.rating?.average} count={profileTarget.rating?.total} />
              </div>
            </div>

            <div className="detail-grid">
              <div className="detail-item">
                <Users size={18} />
                <div>
                  <span>{t('common.email')}</span>
                  <strong>{profileTarget.email}</strong>
                </div>
              </div>
              <div className="detail-item">
                <Users size={18} />
                <div>
                  <span>{t('common.phone')}</span>
                  <strong>{profileTarget.phone || 'Not shared'}</strong>
                </div>
              </div>
              <div className="detail-item">
                <Briefcase size={18} />
                <div>
                  <span>{t('common.experience')}</span>
                  <strong>{profileTarget.experienceYears || 0} years</strong>
                </div>
              </div>
              <div className="detail-item">
                <Star size={18} />
                <div>
                  <span>{t('common.salary')}</span>
                  <strong>{formatSalary(profileTarget.expectedSalary, profileTarget.salaryPeriod, t)}</strong>
                </div>
              </div>
            </div>

            {profileTarget.bio && (
              <p className="pre-line">{profileTarget.bio}</p>
            )}

            <div className="tag-row">
              {(profileTarget.skills || []).map((skill) => (
                <span key={skill.id} className="tag">{skill.name}</span>
              ))}
            </div>

            <p className="muted-text">Applied on {formatDate(applicationDateFor(profileTarget, data))}</p>
          </div>
        )}
      </Modal>

      <ReviewForm
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        jobId={reviewTarget?.jobId}
        workerId={reviewTarget?.workerId}
        title={`${t('employer.reviewWorker')}: ${reviewTarget?.workerName || ''}`}
        onSubmitted={refetch}
      />
    </div>
  );
}

/** Finds the application date for the worker whose profile is open. */
function applicationDateFor(worker, data) {
  return data?.applications.find((application) => application.workerId === worker.id)?.createdAt;
}
