import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Alert from '../../components/ui/Alert.jsx';
import SkillsPicker from '../../components/SkillsPicker.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import {
  employerApi,
  getErrorMessage,
  getFieldErrors,
  jobsApi,
  metaApi,
} from '../../services/api.js';

const EMPTY = {
  title: '',
  category: '',
  description: '',
  salaryAmount: '',
  salaryPeriod: 'daily',
  city: '',
  area: '',
  pincode: '',
  workersRequired: 1,
  duration: '',
  joiningDate: '',
};

export default function PostJob() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  useDocumentTitle(isEdit ? t('employer.editJobTitle') : t('employer.postJobTitle'));

  const { data: categories } = useApi(() => metaApi.categories(), []);
  const { data: skillsData } = useApi(() => metaApi.skills(), []);
  const { data: profile } = useApi(() => employerApi.profile(), []);
  const { data: existingJob, loading: loadingJob } = useApi(
    () => (isEdit ? jobsApi.get(id) : Promise.resolve(null)),
    [id]
  );

  const [form, setForm] = useState(EMPTY);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [prefilled, setPrefilled] = useState(false);

  const categoryOptions = useMemo(
    () => (categories?.categories || []).map((category) => category.name),
    [categories]
  );

  // Prefill location from the business profile for new jobs.
  useEffect(() => {
    if (isEdit || prefilled || !profile) return;
    setForm((current) => ({
      ...current,
      city: profile.profile?.city || '',
      area: profile.profile?.area || '',
      pincode: profile.profile?.pincode || '',
    }));
    setPrefilled(true);
  }, [isEdit, prefilled, profile]);

  // Load the job when editing.
  useEffect(() => {
    if (!isEdit || !existingJob?.job) return;
    const job = existingJob.job;
    setForm({
      title: job.title,
      category: job.category,
      description: job.description,
      salaryAmount: job.salaryAmount,
      salaryPeriod: job.salaryPeriod,
      city: job.city,
      area: job.area || '',
      pincode: job.pincode || '',
      workersRequired: job.workersRequired,
      duration: job.duration || '',
      joiningDate: job.joiningDate || '',
    });
    setSelectedSkills(job.skills.map((skill) => skill.id));
  }, [isEdit, existingJob]);

  if (isEdit && loadingJob) return <Loader label={t('common.loading')} />;

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});

    const errors = {};
    if (form.title.trim().length < 4) errors.title = 'Add a clear job title (at least 4 characters)';
    if (!form.category) errors.category = 'Choose a job category';
    if (form.description.trim().length < 20) errors.description = 'Describe the work in at least 20 characters';
    if (!Number(form.salaryAmount)) errors.salaryAmount = 'Enter the salary amount';
    if (!form.city.trim()) errors.city = 'Enter the work city';
    if (Number(form.workersRequired) < 1) errors.workersRequired = 'At least one worker is required';

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError('Please check the highlighted fields');
      return;
    }

    const payload = {
      title: form.title.trim(),
      category: form.category,
      description: form.description.trim(),
      salaryAmount: Number(form.salaryAmount),
      salaryPeriod: form.salaryPeriod,
      city: form.city.trim(),
      area: form.area.trim() || undefined,
      pincode: form.pincode.trim() || undefined,
      workersRequired: Number(form.workersRequired),
      duration: form.duration.trim() || undefined,
      joiningDate: form.joiningDate || undefined,
      skillIds: selectedSkills,
    };

    setSaving(true);
    try {
      if (isEdit) {
        await jobsApi.update(id, payload);
        toast.success('Job updated');
      } else {
        await jobsApi.create(payload);
        toast.success('Job posted successfully');
      }
      navigate('/employer/jobs');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
      setFieldErrors(getFieldErrors(saveError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{isEdit ? t('employer.editJobTitle') : t('employer.postJobTitle')}</h1>
          <p>Workers near you will be notified about this job.</p>
        </div>
      </div>

      <form className="card job-form" onSubmit={handleSubmit} noValidate>
        {error && <Alert type="error">{error}</Alert>}

        <h2>Job details</h2>
        <div className="form-grid">
          <Field label={t('employer.jobTitle')} htmlFor="title" error={fieldErrors.title} required className="span-2">
            <Input
              id="title"
              value={form.title}
              onChange={(event) => update('title', event.target.value)}
              placeholder="Masons needed for apartment project"
            />
          </Field>

          <Field label={t('common.category')} htmlFor="category" error={fieldErrors.category} required>
            <Select
              id="category"
              value={form.category}
              onChange={(event) => update('category', event.target.value)}
              placeholder="Choose a category"
              options={categoryOptions}
            />
          </Field>

          <Field label={t('employer.workersRequired')} htmlFor="workersRequired" error={fieldErrors.workersRequired}>
            <Input
              id="workersRequired"
              type="number"
              min="1"
              max="500"
              value={form.workersRequired}
              onChange={(event) => update('workersRequired', event.target.value)}
            />
          </Field>
        </div>

        <Field
          label={t('jobs.jobDescription')}
          htmlFor="description"
          error={fieldErrors.description}
          hint="Mention the work, tools, timings and what you provide."
          required
        >
          <textarea
            id="description"
            className="input textarea"
            rows={5}
            maxLength={2000}
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            placeholder="Example: We need helpers for a 4-floor apartment project. Work includes material shifting and supporting masons. Food provided on site."
          />
        </Field>

        <h2>Pay and duration</h2>
        <div className="form-grid">
          <Field label={t('employer.salaryAmount')} htmlFor="salaryAmount" error={fieldErrors.salaryAmount} required>
            <Input
              id="salaryAmount"
              type="number"
              min="1"
              value={form.salaryAmount}
              onChange={(event) => update('salaryAmount', event.target.value)}
              placeholder="800"
            />
          </Field>

          <Field label={t('employer.salaryPeriod')} htmlFor="salaryPeriod">
            <Select
              id="salaryPeriod"
              value={form.salaryPeriod}
              onChange={(event) => update('salaryPeriod', event.target.value)}
              options={[
                { value: 'daily', label: 'Per day' },
                { value: 'weekly', label: 'Per week' },
                { value: 'monthly', label: 'Per month' },
                { value: 'fixed', label: 'Fixed amount for the full job' },
              ]}
            />
          </Field>

          <Field label={t('common.duration')} htmlFor="duration" error={fieldErrors.duration}>
            <Input
              id="duration"
              value={form.duration}
              onChange={(event) => update('duration', event.target.value)}
              placeholder="e.g. 2 weeks, ongoing, 3 days"
            />
          </Field>

          <Field label={t('common.joiningDate')} htmlFor="joiningDate" error={fieldErrors.joiningDate}>
            <Input
              id="joiningDate"
              type="date"
              value={form.joiningDate}
              onChange={(event) => update('joiningDate', event.target.value)}
            />
          </Field>
        </div>

        <h2>{t('common.location')}</h2>
        <div className="form-grid">
          <Field label={t('common.city')} htmlFor="city" error={fieldErrors.city} required>
            <Input id="city" value={form.city} onChange={(event) => update('city', event.target.value)} placeholder="Bengaluru" />
          </Field>
          <Field label={t('common.area')} htmlFor="area" error={fieldErrors.area}>
            <Input id="area" value={form.area} onChange={(event) => update('area', event.target.value)} placeholder="Whitefield" />
          </Field>
          <Field label={t('common.pincode')} htmlFor="pincode" error={fieldErrors.pincode}>
            <Input
              id="pincode"
              inputMode="numeric"
              value={form.pincode}
              onChange={(event) => update('pincode', event.target.value)}
              placeholder="560066"
            />
          </Field>
        </div>

        <h2>{t('jobs.requiredSkills')}</h2>
        <p className="muted-text">Select the skills a worker needs. This also drives the match percentage.</p>
        <SkillsPicker
          skills={skillsData?.skills || []}
          value={selectedSkills}
          onChange={setSelectedSkills}
          max={20}
        />

        <div className="form-actions">
          <Button variant="outline" type="button" onClick={() => navigate('/employer/jobs')}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" icon={Save} loading={saving}>
            {isEdit ? t('employer.update') : t('employer.publish')}
          </Button>
        </div>
      </form>
    </div>
  );
}
