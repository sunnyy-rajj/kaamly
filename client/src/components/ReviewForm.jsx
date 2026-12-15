import { useState } from 'react';

import Button from './ui/Button.jsx';
import Field from './ui/Field.jsx';
import Alert from './ui/Alert.jsx';
import Modal from './ui/Modal.jsx';
import { RatingInput } from './ui/Rating.jsx';
import { reviewsApi, getErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';

/**
 * Review form shown in a modal. Reviews are only rendered for completed jobs.
 */
export default function ReviewForm({ open, onClose, jobId, workerId, title, revieweeName, onSubmitted }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!rating) {
      setError('Please choose a rating');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await reviewsApi.create({ jobId, workerId, rating, comment: comment.trim() || undefined });
      toast.success('Thank you for your review');
      setRating(0);
      setComment('');
      onSubmitted?.();
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title || 'Leave a review'}>
      <form className="form-stack" onSubmit={handleSubmit}>
        {error && <Alert type="error">{error}</Alert>}

        {revieweeName && (
          <p className="muted-text">
            Your review helps other people choose the right person on KAAMLY.
          </p>
        )}

        <Field label="Rating" required>
          <RatingInput value={rating} onChange={setRating} />
        </Field>

        <Field label="Your experience" htmlFor="review-comment">
          <textarea
            id="review-comment"
            className="input textarea"
            rows={4}
            maxLength={600}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="How was the work, pay and behaviour?"
          />
        </Field>

        <div className="form-actions">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Submit review
          </Button>
        </div>
      </form>
    </Modal>
  );
}
