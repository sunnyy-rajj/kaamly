import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Camera, Save, ShieldCheck, Star } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Input from '../../components/ui/Input.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Badge from '../../components/ui/Badge.jsx';
import RatingStars from '../../components/ui/Rating.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { employerApi, getErrorMessage, getFieldErrors } from '../../services/api.js';
import { formatDate } from '../../utils/format.js';

export default function BusinessProfile() {
  const { t } = useLanguage();
  const { updateSession } = useAuth();
  const toast = useToast();
  useDocumentTitle(t('employer.profileTitle'));

  const { data, loading, error, setData, refetch } = useApi(() => employerApi.profile(), []);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [requesting, setRequesting] = useState(false);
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
      businessName: profile?.businessName || '',
      contactNumber: profile?.contactNumber || '',
      address: profile?.address || '',
      city: profile?.city || '',
      area: profile?.area || '',
      pincode: profile?.pincode || '',
      description: profile?.description || '',
    });
  }, [data]);

  if (loading || !form) return <Loader label={t('common.loading')} />;
  if (error) return <Alert type="error">{error}</Alert>;

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const status = data.profile?.verificationStatus || 'unverified';

  const handleSave = async (event) => {
    event.preventDefault();
    setFormError('');
    setFieldErrors({});

    if (!form.businessName.trim()) {
      setFieldErrors({ businessName: 'Business name is required' });
      return;
    }
    if (form.pincode && !/^[1-9][0-9]{5}$/.test(form.pincode)) {
      setFieldErrors({ pincode: 'Enter a valid 6 digit PIN code' });
      return;
    }

    setSaving(true);
    try {
      const result = await employerApi.updateProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        businessName: form.businessName.trim(),
        contactNumber: form.contactNumber.trim() || undefined,
        address: form.address.trim() || undefined,
        city: form.city.trim() || undefined,
        area: form.area.trim() || undefined,
        pincode: form.pincode.trim() || undefined,
        description: form.description.trim() || undefined,
      });
      setData((current) => ({ ...current, ...result }));
      updateSession({ profile: result.profile, user: result.user });
      toast.success('Business profile saved');
    } catch (saveError) {
      setFormError(getErrorMessage(saveError));
      setFieldErrors(getFieldErrors(saveError));
    } finally {
      setSaving(false);
    }
  };

  const handleVerification = async () => {
    setRequesting(true);
    try {
      await employerApi.requestVerification();
      toast.success(t('employer.verificationPending'));
      refetch();
    } catch (verifyError) {
      toast.error(getErrorMessage(verifyError));
    } finally {
      setRequesting(false);
    }
  };

  const handleLogo = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await employerApi.uploadLogo(file);
      setData((current) => ({ ...current, profile: { ...current.profile, logoUrl: result.logoUrl } }));
      toast.success('Logo updated');
    } catch (uploadError) {
      toast.error(getErrorMessage(uploadError));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const reviews = data.reviews || [];

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{t('employer.profileTitle')}</h1>
          <p>Workers see these details on every job you post.</p>
        </div>
        <RatingStars value={data.rating.average} count={data.rating.total} />
      </div>

      <div className="profile-layout">
        <aside className="stack">
          <section className="card profile-photo-card">
            <Avatar src={data.profile?.logoUrl} name={data.profile?.businessName || data.user.fullName} size="xl" square />
            <h2>{data.profile?.businessName || 'Your business'}</h2>
            <Badge status={status} icon={status === 'verified' ? BadgeCheck : ShieldCheck}>
              {t(
                status === 'verified'
                  ? 'status.verified'
                  : status === 'pending'
                    ? 'status.pending'
                    : status === 'rejected'
                      ? 'status.rejected'
                      : 'status.unverified'
              )}
            </Badge>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogo}
              className="sr-only"
              id="logo-input"
            />
            <Button variant="outline" icon={Camera} loading={uploading} onClick={() => fileRef.current?.click()}>
              {t('employer.logo')}
            </Button>
            <p className="field-hint">{t('worker.photoHint')}</p>
          </section>

          <section className="card">
            <h2>{t('employer.verification')}</h2>
            {status === 'verified' ? (
              <Alert type="success">{t('employer.verificationVerified')}</Alert>
            ) : status === 'pending' ? (
              <Alert type="info">{t('employer.verificationPending')}</Alert>
            ) : (
              <>
                {status === 'rejected' && data.profile?.verificationNote && (
                  <Alert type="error" title={t('employer.verificationRejected')}>
                    {data.profile.verificationNote}
                  </Alert>
                )}
                <p className="muted-text">
                  Verified businesses show a badge on every job, which helps workers trust your posts.
                </p>
                <Button icon={ShieldCheck} loading={requesting} onClick={handleVerification}>
                  {t('employer.requestVerification')}
                </Button>
              </>
            )}
            {data.profile?.verifiedAt && (
              <p className="field-hint">Verified on {formatDate(data.profile.verifiedAt)}</p>
            )}
          </section>

          <section className="card">
            <h2>{t('employer.totalJobs')}</h2>
            <div className="mini-stats">
              <div>
                <strong>{data.jobCounts.total}</strong>
                <span>total</span>
              </div>
              <div>
                <strong>{data.jobCounts.open}</strong>
                <span>open</span>
              </div>
              <div>
                <strong>{data.jobCounts.completed}</strong>
                <span>completed</span>
              </div>
            </div>
          </section>
        </aside>

        <form className="card profile-form" onSubmit={handleSave}>
          {formError && <Alert type="error">{formError}</Alert>}

          <h2>{t('employer.businessProfile')}</h2>

          <div className="form-grid">
            <Field label={t('common.businessName')} htmlFor="businessName" error={fieldErrors.businessName} required>
              <Input
                id="businessName"
                value={form.businessName}
                onChange={(event) => update('businessName', event.target.value)}
                placeholder="Sai Constructions"
              />
            </Field>
            <Field label="Contact person" htmlFor="fullName" error={fieldErrors.fullName}>
              <Input id="fullName" value={form.fullName} onChange={(event) => update('fullName', event.target.value)} />
            </Field>
            <Field label={t('common.phone')} htmlFor="phone" error={fieldErrors.phone}>
              <Input id="phone" type="tel" value={form.phone} onChange={(event) => update('phone', event.target.value)} />
            </Field>
            <Field label="Business contact number" htmlFor="contactNumber" error={fieldErrors.contactNumber}>
              <Input
                id="contactNumber"
                type="tel"
                value={form.contactNumber}
                onChange={(event) => update('contactNumber', event.target.value)}
              />
            </Field>
            <Field label={t('common.city')} htmlFor="city" error={fieldErrors.city}>
              <Input id="city" value={form.city} onChange={(event) => update('city', event.target.value)} />
            </Field>
            <Field label={t('common.area')} htmlFor="area" error={fieldErrors.area}>
              <Input id="area" value={form.area} onChange={(event) => update('area', event.target.value)} />
            </Field>
            <Field label={t('common.pincode')} htmlFor="pincode" error={fieldErrors.pincode}>
              <Input id="pincode" inputMode="numeric" value={form.pincode} onChange={(event) => update('pincode', event.target.value)} />
            </Field>
          </div>

          <Field label={t('common.address')} htmlFor="address" error={fieldErrors.address}>
            <Input id="address" value={form.address} onChange={(event) => update('address', event.target.value)} />
          </Field>

          <Field label={t('common.description')} htmlFor="description" error={fieldErrors.description}>
            <textarea
              id="description"
              className="input textarea"
              rows={4}
              maxLength={1000}
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              placeholder="What does your business do? What kind of workers do you hire?"
            />
          </Field>

          <div className="form-actions">
            <Button type="submit" icon={Save} loading={saving}>
              {t('common.saveChanges')}
            </Button>
          </div>
        </form>
      </div>

      <section className="card">
        <div className="card-heading">
          <h2>Reviews from workers</h2>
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
