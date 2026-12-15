import { useState } from 'react';

import Modal from './ui/Modal.jsx';
import Button from './ui/Button.jsx';
import Field from './ui/Field.jsx';
import Select from './ui/Select.jsx';
import Alert from './ui/Alert.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { reportsApi, getErrorMessage } from '../services/api.js';

const JOB_REASONS = [
  'Fake job posting',
  'Misleading salary',
  'Fraudulent employer',
  'Asking for money',
  'Other',
];

const USER_REASONS = [
  'Fraudulent employer',
  'Fake account',
  'Inappropriate behaviour',
  'Spam messages',
  'Other',
];

/** Report a job posting or a user account for admin review. */
export default function ReportDialog({ open, onClose, targetType = 'job', targetId }) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const reasons = targetType === 'job' ? JOB_REASONS : USER_REASONS;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!reason) {
      setError('Please choose a reason');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await reportsApi.create({ targetType, targetId, reason, details: details.trim() || undefined });
      toast.success('Report submitted. Our team will review it shortly.');
      setReason('');
      setDetails('');
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Report this ${targetType}`}>
      <form onSubmit={handleSubmit} className="form-stack">
        {error && <Alert type="error">{error}</Alert>}

        <Field label="Reason" htmlFor="report-reason" required>
          <Select
            id="report-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            options={reasons}
            placeholder="Choose a reason"
          />
        </Field>

        <Field label="Details (optional)" htmlFor="report-details">
          <textarea
            id="report-details"
            className="input textarea"
            rows={4}
            maxLength={600}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            placeholder="Tell us what happened."
          />
        </Field>

        <div className="form-actions">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={submitting}>
            Submit report
          </Button>
        </div>
      </form>
    </Modal>
  );
}
