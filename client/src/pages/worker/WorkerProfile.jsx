import { useEffect, useRef, useState } from 'react';
import { Camera, Save, Star } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import RatingStars from '../../components/ui/Rating.jsx';
import SkillsPicker from '../../components/SkillsPicker.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import {
  getErrorMessage,
  getFieldErrors,
  metaApi,
  reviewsApi,
  workerApi,
} from '../../services/api.js';
import { formatDate } from '../../utils/format.js';

export default function WorkerProfile() {
  const { t } = useLanguage();
  const { updateSession } = useAuth();
  const toast = useToast();
  useDocumentTitle(t('worker.profileTitle'));

  const { data, loading, error, setData } = useApi(() => workerApi.profile(), []);
  const { data: skillsData } = useApi(() => metaApi.skills(), []);
  const { data: myReviews } = useApi(() => reviewsApi.mine(), []);

  const [form, setForm] = useState(null);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [saving, setSaving] = useState(false);
  const [savingSkills, setSavingSkills] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const fileRef = useRef(null);

  useEffect(() => {
    if (!data) return;
    const { user, profile } = data;
    setForm({
      fullName: user.fullName || '',
      phone: user.phone || '',
      age: profile?.age ?? '',
      city: profile?.city || '',
      area: profile?.area || '',
      pincode: profile?.pincode || '',
      preferredArea: profile?.preferredArea || '',
      bio: profile?.bio || '',
      experienceYears: profile?.experienceYears ?? 0,
      expectedSalary: profile?.expectedSalary ?? '',
      salaryPeriod: profile?.salaryPeriod || 'daily',
    });
    setSelectedSkills(data.skills.map((skill) => skill.id));
  }, [data]);

  if (loading || !form) return <Loader label={t('common.loading')} />;
  if (error) return <Alert type="error">{error}</Alert>;

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSave = async (event) => {
    event.preventDefault();
    setFormError('');
    setFieldErrors({});

    if (form.pincode && !/^[1-9][0-9]{5}$/.test(form.pincode)) {
      setFieldErrors({ pincode: 'Enter a valid 6 digit PIN code' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        age: form.age === '' ? undefined : Number(form.age),
        city: form.city.trim() || undefined,
        area: form.area.trim() || undefined,
        pincode: form.pincode.trim() || undefined,
        preferredArea: form.preferredArea.trim() || undefined,
        bio: form.bio.trim() || undefined,
        experienceYears: Number(form.experienceYears) || 0,
        expectedSalary: form.expectedSalary === '' ? undefined : Number(form.expectedSalary),
        salaryPeriod: form.salaryPeriod,
      };
      const result = await workerApi.updateProfile(payload);
      setData(result);
      updateSession({ profile: result.profile, completion: result.completion, user: result.user });
      toast.success(t('worker.updated'));
    } catch (saveError) {
      setFormError(getErrorMessage(saveError));
      setFieldErrors(getFieldErrors(saveError));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSkills = async () => {
    setSavingSkills(true);
    try {
      await workerApi.updateSkills(selectedSkills);
      const fresh = await workerApi.profile();
      setData(fresh);
      updateSession({ skills: fresh.skills, completion: fresh.completion });
      toast.success('Skills updated');
    } catch (skillError) {
      toast.error(getErrorMessage(skillError));
    } finally {
      setSavingSkills(false);
    }
  };

  const handlePhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await workerApi.uploadAvatar(file);
      setData((current) => ({ ...current, user: { ...current.user, avatarUrl: result.avatarUrl } }));
      updateSession({ user: { ...data.user, avatarUrl: result.avatarUrl } });
      toast.success('Photo updated');
    } catch (uploadError) {
      toast.error(getErrorMessage(uploadError));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const reviews = myReviews?.received || [];

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{t('worker.profileTitle')}</h1>
          <p>{t('worker.profileSubtitle')}</p>
        </div>
        <RatingStars value={data.rating.average} count={data.rating.total} />
      </div>

      <div className="profile-layout">
        <aside className="card profile-photo-card">
          <Avatar src={data.user.avatarUrl} name={data.user.fullName} size="xl" />
          <h2>{data.user.fullName}</h2>
          <p className="muted-text">{data.user.email}</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handlePhoto}
            className="sr-only"
            id="avatar-input"
          />
          <Button
            variant="outline"
            icon={Camera}
            loading={uploading}
            onClick={() => fileRef.current?.click()}
          >
            {t('worker.uploadPhoto')}
          </Button>
          <p className="field-hint">{t('worker.photoHint')}</p>

          <div className="profile-completion">
            <strong>{t('worker.completion')}: {data.completion.percentage}%</strong>
            <div className="progress-track">
              <span style={{ width: `${data.completion.percentage}%` }} />
            </div>
          </div>
        </aside>

        <form className="card profile-form" onSubmit={handleSave}>
          {formError && <Alert type="error">{formError}</Alert>}

          <h2>{t('worker.basicInfo')}</h2>
          <div className="form-grid">
            <Field label={t('auth.fullName')} htmlFor="fullName" error={fieldErrors.fullName} required>
              <Input id="fullName" value={form.fullName} onChange={(event) => update('fullName', event.target.value)} />
            </Field>
            <Field label={t('common.phone')} htmlFor="phone" error={fieldErrors.phone} required>
              <Input id="phone" type="tel" value={form.phone} onChange={(event) => update('phone', event.target.value)} />
            </Field>
            <Field label={`${t('common.age')} (optional)`} htmlFor="age" error={fieldErrors.age}>
              <Input id="age" type="number" min="16" max="80" value={form.age} onChange={(event) => update('age', event.target.value)} />
            </Field>
            <Field label={t('common.city')} htmlFor="city" error={fieldErrors.city}>
              <Input id="city" value={form.city} onChange={(event) => update('city', event.target.value)} placeholder="Bengaluru" />
            </Field>
            <Field label={t('common.area')} htmlFor="area" error={fieldErrors.area}>
              <Input id="area" value={form.area} onChange={(event) => update('area', event.target.value)} placeholder="Whitefield" />
            </Field>
            <Field label={t('common.pincode')} htmlFor="pincode" error={fieldErrors.pincode}>
              <Input id="pincode" inputMode="numeric" value={form.pincode} onChange={(event) => update('pincode', event.target.value)} placeholder="560066" />
            </Field>
            <Field label={t('worker.preferredArea')} htmlFor="preferredArea" error={fieldErrors.preferredArea}>
              <Input id="preferredArea" value={form.preferredArea} onChange={(event) => update('preferredArea', event.target.value)} placeholder="Areas you can travel to" />
            </Field>
            <Field label={t('worker.experienceYears')} htmlFor="experience" error={fieldErrors.experienceYears}>
              <Input id="experience" type="number" min="0" max="60" value={form.experienceYears} onChange={(event) => update('experienceYears', event.target.value)} />
            </Field>
          </div>

          <Field label={t('worker.bio')} htmlFor="bio" error={fieldErrors.bio}>
            <textarea
              id="bio"
              className="input textarea"
              rows={4}
              maxLength={600}
              value={form.bio}
              onChange={(event) => update('bio', event.target.value)}
              placeholder="Tell employers about your work, tools and availability."
            />
          </Field>

          <h2>{t('worker.workInfo')}</h2>
          <div className="form-grid">
            <Field label={t('worker.expectedSalary')} htmlFor="expectedSalary" error={fieldErrors.expectedSalary}>
              <Input
                id="expectedSalary"
                type="number"
                min="0"
                value={form.expectedSalary}
                onChange={(event) => update('expectedSalary', event.target.value)}
                placeholder="800"
              />
            </Field>
            <Field label={t('employer.salaryPeriod')} htmlFor="salaryPeriod">
              <Select
                id="salaryPeriod"
                value={form.salaryPeriod}
                onChange={(event) => update('salaryPeriod', event.target.value)}
                options={[
                  { value: 'daily', label: t('salary.daily') },
                  { value: 'weekly', label: t('salary.weekly') },
                  { value: 'monthly', label: t('salary.monthly') },
                ]}
              />
            </Field>
          </div>

          <div className="form-actions">
            <Button type="submit" icon={Save} loading={saving}>
              {t('common.saveChanges')}
            </Button>
          </div>

          <div className="section-divider" />

          <h2>{t('common.skills')}</h2>
          <p className="muted-text">{t('worker.skillsHint')}</p>
          <SkillsPicker
            skills={skillsData?.skills || []}
            value={selectedSkills}
            onChange={setSelectedSkills}
          />
          <div className="form-actions">
            <Button type="button" icon={Save} loading={savingSkills} onClick={handleSaveSkills}>
              {t('common.saveChanges')}
            </Button>
          </div>
        </form>
      </div>

      <section className="card">
        <div className="card-heading">
          <h2>{t('worker.reviewsReceived')}</h2>
          <RatingStars value={data.rating.average} count={data.rating.total} />
        </div>

        {reviews.length === 0 ? (
          <p className="muted-text">{t('common.noReviews')}</p>
        ) : (
          <ul className="review-list">
            {reviews.map((review) => (
              <li key={review.id} className="review-item">
                <div className="review-head">
                  <strong>{review.reviewerName}</strong>
                  <span className="review-meta">
                    <Star size={14} className="star-filled" /> {review.rating}.0 · {formatDate(review.createdAt)}
                  </span>
                </div>
                {review.jobTitle && <span className="review-job">{review.jobTitle}</span>}
                {review.comment && <p>{review.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
