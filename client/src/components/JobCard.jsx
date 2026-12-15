import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  Briefcase,
  CheckCircle2,
  MapPin,
  Calendar,
  Users,
} from 'lucide-react';

import Badge from './ui/Badge.jsx';
import Button from './ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { savedJobsApi } from '../services/api.js';
import { formatSalary, timeAgo } from '../utils/format.js';

/**
 * Job card used on the homepage, job search results and saved jobs.
 * Handles saving/unsaving and links to the details page.
 */
export default function JobCard({ job, isSaved = false, onSaveChange }) {
  const { t } = useLanguage();
  const { role } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(isSaved);
  const [saving, setSaving] = useState(false);

  const toggleSave = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (role !== 'worker') {
      navigate('/login');
      return;
    }

    setSaving(true);
    try {
      if (saved) {
        await savedJobsApi.remove(job.id);
        setSaved(false);
        toast.success('Removed from saved jobs');
      } else {
        await savedJobsApi.save(job.id);
        setSaved(true);
        toast.success(t('common.saved'));
      }
      onSaveChange?.(job.id, !saved);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update saved jobs');
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="job-card">
      <div className="job-card-head">
        <div className="job-card-title">
          <Link to={`/jobs/${job.id}`}>{job.title}</Link>
          <div className="job-card-employer">
            <span>{job.employer.businessName}</span>
            {job.employer.isVerified && (
              <Badge tone="badge-green" icon={CheckCircle2}>
                {t('common.verified')}
              </Badge>
            )}
          </div>
        </div>

        {typeof job.matchScore === 'number' && (
          <span className="match-pill" title="Match based on your skills, area and salary">
            {job.matchScore}% match
          </span>
        )}
      </div>

      <div className="job-card-meta">
        <span>
          <MapPin size={15} /> {[job.area, job.city].filter(Boolean).join(', ')}
        </span>
        <span>
          <Briefcase size={15} /> {job.category}
        </span>
        <span>
          <Users size={15} /> {job.workersRequired} {job.workersRequired === 1 ? 'worker' : 'workers'}
        </span>
        <span>
          <Calendar size={15} /> {timeAgo(job.createdAt)}
        </span>
      </div>

      <div className="job-card-tags">
        {job.skills.slice(0, 4).map((skill) => (
          <span key={skill.id} className="tag">
            {skill.name}
          </span>
        ))}
        {job.skills.length > 4 && <span className="tag">+{job.skills.length - 4}</span>}
      </div>

      <div className="job-card-footer">
        <div className="job-card-salary">
          <strong>{formatSalary(job.salaryAmount, job.salaryPeriod, t)}</strong>
          {job.status !== 'open' && (
            <Badge status={job.status}>{t(`status.${job.status}`)}</Badge>
          )}
        </div>

        <div className="job-card-actions">
          <button
            type="button"
            className={`icon-btn save-btn ${saved ? 'saved' : ''}`}
            onClick={toggleSave}
            disabled={saving}
            aria-label={saved ? 'Remove from saved jobs' : 'Save job'}
            title={saved ? 'Remove from saved jobs' : 'Save job'}
          >
            {saved ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
          </button>
          <Button to={`/jobs/${job.id}`} size="sm">
            {t('common.viewDetails')}
          </Button>
        </div>
      </div>
    </article>
  );
}
