import { useState } from 'react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Input from '../../components/ui/Input.jsx';
import Alert from '../../components/ui/Alert.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { getErrorMessage, getFieldErrors, metaApi } from '../../services/api.js';

const EMPTY_FORM = { name: '', email: '', phone: '', subject: '', message: '' };

export default function Contact() {
  const { t } = useLanguage();
  useDocumentTitle(t('nav.contact'));

  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setFieldErrors({});

    const errors = {};
    if (form.name.trim().length < 2) errors.name = 'Enter your name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errors.email = 'Enter a valid email address';
    if (form.subject.trim().length < 3) errors.subject = 'Add a subject';
    if (form.message.trim().length < 10) errors.message = 'Message should be at least 10 characters';

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await metaApi.contact({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSuccess(t('misc.contactSuccess'));
      setForm(EMPTY_FORM);
    } catch (submitError) {
      setError(getErrorMessage(submitError));
      setFieldErrors(getFieldErrors(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container section">
      <div className="page-heading">
        <h1>{t('misc.contactTitle')}</h1>
        <p className="lead">{t('misc.contactLead')}</p>
      </div>

      <div className="contact-layout">
        <div className="card contact-card">
          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {success && <Alert type="success">{success}</Alert>}
            {error && <Alert type="error">{error}</Alert>}

            <div className="form-grid">
              <Field label={t('common.name')} htmlFor="contact-name" error={fieldErrors.name} required>
                <Input id="contact-name" value={form.name} onChange={(event) => update('name', event.target.value)} />
              </Field>
              <Field label={t('common.phone')} htmlFor="contact-phone" error={fieldErrors.phone}>
                <Input
                  id="contact-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(event) => update('phone', event.target.value)}
                />
              </Field>
            </div>

            <Field label={t('common.email')} htmlFor="contact-email" error={fieldErrors.email} required>
              <Input
                id="contact-email"
                type="email"
                value={form.email}
                onChange={(event) => update('email', event.target.value)}
              />
            </Field>

            <Field label="Subject" htmlFor="contact-subject" error={fieldErrors.subject} required>
              <Input
                id="contact-subject"
                value={form.subject}
                onChange={(event) => update('subject', event.target.value)}
                placeholder="How can we help?"
              />
            </Field>

            <Field label="Message" htmlFor="contact-message" error={fieldErrors.message} required>
              <textarea
                id="contact-message"
                className="input textarea"
                rows={5}
                maxLength={1000}
                value={form.message}
                onChange={(event) => update('message', event.target.value)}
              />
            </Field>

            <Button type="submit" size="lg" icon={Send} loading={submitting}>
              {t('common.send')}
            </Button>
          </form>
        </div>

        <aside className="card contact-info">
          <h2>Reach us directly</h2>
          <p className="contact-line">
            <Phone size={18} /> +91 98000 00000
          </p>
          <p className="contact-line">
            <Mail size={18} /> hello@kaamly.com
          </p>
          <p className="contact-line">
            <MapPin size={18} /> Bengaluru, Karnataka, India
          </p>
          <p className="muted-text">
            We reply to messages within one working day. For account issues, mention the email address you
            registered with.
          </p>
        </aside>
      </div>
    </div>
  );
}
