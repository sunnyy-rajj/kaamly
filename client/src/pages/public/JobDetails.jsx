import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Flag,
  MapPin,
  MessageSquare,
  Phone,
  Users,
  Wallet,
} from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Field from '../../components/ui/Field.jsx';
import Modal from '../../components/ui/Modal.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import RatingStars from '../../components/ui/Rating.jsx';
import JobCard from '../../components/JobCard.jsx';
import ReportDialog from '../../components/ReportDialog.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import {
  applicationsApi,
  getErrorMessage,
  jobsApi,
  messagesApi,
  savedJobsApi,
} from '../../services/api.js';
import { formatDate, formatSalary, timeAgo } from '../../utils/format.js';

export default function JobDetails() {
  const { id } = useParams();
  const { t } = useLanguage();
  const { user, role, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const { data, loading, error, setData, refetch } = useApi(() => jobsApi.get(id), [id]);
  const [applyOpen, setApplyOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [savingJob, setSavingJob] = useState(false);

  const job = data?.job;
  useDocumentTitle(job ? job.title : t('nav.findJobs'));

  // After applying, refresh so the status buttons update.
  useEffect(() => {
    setApplyOpen(false);
    setCoverNote('');
    setFormError('');
  }, [id]);

  const requireWorker = () => {
    if (!isAuthenticated) {
      toast.info('Sign in as a worker to apply');
      navigate(`/login?redirect=${encodeURIComponent(`/jobs/${id}`)}`);
      return false;
    }
    if (role !== 'worker') {
      toast.error('Only worker accounts can apply for jobs');
      return false;
    }
    return true;
  };

  const handleApply = async (event) => {
    event.preventDefault();
    if (!requireWorker()) return;

    setSubmitting(true);
    setFormError('');
    try {
      await applicationsApi.apply({ jobId: Number(id), coverNote: coverNote.trim() || undefined });
      toast.success('Application sent. The employer will contact you soon.');
      setApplyOpen(false);
      setCoverNote('');
      refetch();
    } catch (submitError) {
      setFormError(getErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSave = async () => {
    if (!requireWorker()) return;
    setSavingJob(true);
    try {
      if (data.workerState.isSaved) {
        await savedJobsApi.remove(job.id);
        toast.success('Removed from saved jobs');
      } else {
        await savedJobsApi.save(job.id);
        toast.success(t('common.saved'));
      }
      setData({ ...data, workerState: { ...data.workerState, isSaved: !data.workerState.isSaved } });
    } catch (saveError) {
      toast.error(getErrorMessage(saveError));
    } finally {
      setSavingJob(false);
    }
  };

  const contactEmployer = async () => {
    try {
      const result = await messagesApi.open(job.id);
      navigate(`/${role}/messages?c=${result.conversation.id}`);
    } catch (messageError) {
      toast.error(getErrorMessage(messageError));
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <Loader label="Loading job…" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="container section">
        <EmptyState
          icon={Briefcase}
          title={error || t('jobs.notFound')}
          text="This job may have been removed by the employer."
          action={<Button to="/jobs">{t('nav.findJobs')}</Button>}
        />
      </div>
    );
  }

  const isOwner = data.isOwner;
  const hasApplied = data.workerState.hasApplied;

  return (
    <div className="container section job-details">
      <Link to="/jobs" className="back-link">
        <ArrowLeft size={17} /> {t('nav.findJobs')}
      </Link>

      <div className="job-details-layout">
        <div className="job-details-main">
          <article className="card">
            <div className="job-details-header">
              <div>
                <div className="job-badges">
                  <Badge status={job.status}>{t(`status.${job.status}`)}</Badge>
                  <Badge tone="badge-blue" icon={Briefcase}>
                    {job.category}
                  </Badge>
                  {typeof job.matchScore === 'number' && (
                    <Badge tone="badge-green">{job.matchScore}% match</Badge>
                  )}
                </div>
                <h1>{job.title}</h1>
                <p className="job-details-employer">
                  <Building2 size={16} /> {job.employer.businessName}
                  {job.employer.isVerified && (
                    <Badge tone="badge-green" icon={BadgeCheck}>
                      {t('common.verified')}
                    </Badge>
                  )}
                </p>
              </div>
              <div className="job-details-salary">
                <span>{t('common.salary')}</span>
                <strong>{formatSalary(job.salaryAmount, job.salaryPeriod, t)}</strong>
              </div>
            </div>

            <div className="detail-grid">
              <div className="detail-item">
                <MapPin size={18} />
                <div>
                  <span>{t('common.location')}</span>
                  <strong>{[job.area, job.city, job.pincode].filter(Boolean).join(', ')}</strong>
                </div>
              </div>
              <div className="detail-item">
                <Users size={18} />
                <div>
                  <span>{t('common.workersRequired')}</span>
                  <strong>{job.workersRequired}</strong>
                </div>
              </div>
              <div className="detail-item">
                <Clock size={18} />
                <div>
                  <span>{t('common.duration')}</span>
                  <strong>{job.duration || t('common.notSpecified')}</strong>
                </div>
              </div>
              <div className="detail-item">
                <Calendar size={18} />
                <div>
                  <span>{t('common.joiningDate')}</span>
                  <strong>{job.joiningDate ? formatDate(job.joiningDate) : t('common.notSpecified')}</strong>
                </div>
              </div>
              <div className="detail-item">
                <Wallet size={18} />
                <div>
                  <span>{t('common.salary')}</span>
                  <strong>{formatSalary(job.salaryAmount, job.salaryPeriod, t)}</strong>
                </div>
              </div>
              <div className="detail-item">
                <Clock size={18} />
                <div>
                  <span>{t('common.posted')}</span>
                  <strong>{timeAgo(job.createdAt)}</strong>
                </div>
              </div>
            </div>

            <section className="job-section">
              <h2>{t('jobs.jobDescription')}</h2>
              <p className="pre-line">{job.description}</p>
            </section>

            <section className="job-section">
              <h2>{t('jobs.requiredSkills')}</h2>
              {job.skills.length > 0 ? (
                <div className="tag-row">
                  {job.skills.map((skill) => (
                    <Link key={skill.id} to={`/jobs?skills=${skill.id}`} className="tag tag-link">
                      {skill.name}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="muted-text">No specific skills required.</p>
              )}
            </section>
          </article>

          <aside className="card employer-card">
            <h2>{t('jobs.aboutEmployer')}</h2>
            <div className="employer-summary">
              <Avatar src={data.employer.profile?.logoUrl} name={job.employer.businessName} size="lg" square />
              <div>
                <span className="employer-name">
                  {job.employer.businessName}
                  {job.employer.isVerified && <BadgeCheck size={17} className="verified-icon" />}
                </span>
                <RatingStars value={data.employer.rating.average} count={data.employer.rating.total} />
                <p className="muted-text">
                  {data.employer.jobCounts.open} open jobs · {data.employer.jobCounts.completed} completed
                </p>
              </div>
            </div>

            {data.employer.profile?.description && (
              <p className="pre-line">{data.employer.profile.description}</p>
            )}

            <div className="employer-contact">
              <span>
                <MapPin size={16} />
                {[data.employer.profile?.area, data.employer.profile?.city].filter(Boolean).join(', ')}
              </span>
              {role !== 'admin' && job.employer.phone && (
                <span>
                  <Phone size={16} /> {job.employer.phone}
                </span>
              )}
            </div>
          </aside>

          {data.similarJobs.length > 0 && (
            <section className="similar-jobs">
              <h2>{t('jobs.similarJobs')}</h2>
              <div className="job-grid">
                {data.similarJobs.map((similar) => (
                  <JobCard key={similar.id} job={similar} />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="job-details-side card">
          <div className="apply-panel">
            {job.status !== 'open' ? (
              <Alert type="info" title={t('jobs.jobClosed')}>
                This employer is no longer accepting applications for this job.
              </Alert>
            ) : isOwner ? (
              <>
                <Alert type="info">This is your job post.</Alert>
                <Button to={`/employer/jobs/${job.id}/edit`} fullWidth>
                  Edit job
                </Button>
                <Button to={`/employer/jobs/${job.id}/applicants`} variant="outline" fullWidth>
                  {t('employer.applicants')} ({job.applicantCount})
                </Button>
              </>
            ) : hasApplied ? (
              <>
                <Alert type="success" title={t('jobs.appliedTitle')}>
                  Status: <Badge status={data.workerState.applicationStatus}>{t(`status.${data.workerState.applicationStatus}`)}</Badge>
                </Alert>
                <Button to="/worker/applications" variant="outline" fullWidth>
                  {t('worker.myApplications')}
                </Button>
                <Button variant="ghost" icon={MessageSquare} fullWidth onClick={contactEmployer}>
                  {t('common.message')}
                </Button>
              </>
            ) : (
              <>
                <Button fullWidth size="lg" icon={CheckCircle2} onClick={() => (requireWorker() ? setApplyOpen(true) : null)}>
                  {t('common.applyNow')}
                </Button>
                {role === 'worker' && (
                  <Button
                    variant="outline"
                    fullWidth
                    onClick={toggleSave}
                    loading={savingJob}
                    icon={data.workerState.isSaved ? BookmarkCheck : Bookmark}
                  >
                    {data.workerState.isSaved ? t('common.saved') : t('common.save')}
                  </Button>
                )}
              </>
            )}

            {isAuthenticated && (role === 'worker' || role === 'employer') && !isOwner && (
              <button type="button" className="link-button danger-link" onClick={() => setReportOpen(true)}>
                <Flag size={15} /> {t('common.report')}
              </button>
            )}
          </div>

          <div className="side-facts">
            <span>
              <Users size={16} /> {job.applicantCount} {job.applicantCount === 1 ? 'person applied' : 'people applied'}
            </span>
            <span>
              <CheckCircle2 size={16} /> {job.acceptedCount} accepted
            </span>
            <span>
              <Calendar size={16} /> {t('common.posted')} {timeAgo(job.createdAt)}
            </span>
          </div>
        </aside>
      </div>

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title={t('jobs.applyTitle')}>
        <form className="form-stack" onSubmit={handleApply}>
          {formError && <Alert type="error">{formError}</Alert>}
          <div className="apply-summary">
            <strong>{job.title}</strong>
            <span>
              {job.employer.businessName} · {[job.area, job.city].filter(Boolean).join(', ')}
            </span>
            <span>{formatSalary(job.salaryAmount, job.salaryPeriod, t)}</span>
          </div>

          <Field
            label={t('jobs.applyNote')}
            htmlFor="cover-note"
            hint="A short note helps the employer choose you."
          >
            <textarea
              id="cover-note"
              className="input textarea"
              rows={4}
              maxLength={500}
              value={coverNote}
              onChange={(event) => setCoverNote(event.target.value)}
              placeholder={t('jobs.applyNotePlaceholder')}
            />
          </Field>

          <div className="form-actions">
            <Button variant="outline" onClick={() => setApplyOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={submitting}>
              {t('common.submit')}
            </Button>
          </div>
        </form>
      </Modal>

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="job"
        targetId={job.id}
      />
    </div>
  );
}
