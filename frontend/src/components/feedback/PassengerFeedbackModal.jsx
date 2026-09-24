import React, { useState } from 'react';
import { Star, MessageSquare, AlertCircle, CheckCircle2 } from 'lucide-react';
import apiClient from '../../api/client';
import Modal from '../common/Modal';
import Button from '../common/Button';

export const PassengerFeedbackModal = ({ isOpen, onClose, tripId = null, onSubmitted = () => {} }) => {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await apiClient.post('/passenger/feedback', {
        rating,
        comments,
        tripId,
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setComments('');
        setRating(5);
        onSubmitted();
        onClose();
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Rate Your Transit Experience" maxWidth="max-w-md">
      {success ? (
        <div className="py-8 text-center space-y-2">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500 animate-bounce" />
          <h3 className="text-base font-bold text-slate-800">Thank You For Your Feedback!</h3>
          <p className="text-xs text-slate-500">Your review helps improve city transit quality.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {/* Star selector */}
          <div className="text-center py-2">
            <label className="block text-xs font-semibold text-slate-600 mb-2">Overall Rating</label>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 focus:outline-none transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-7 w-7 transition-colors ${
                      (hoverRating || rating) >= star
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="block text-xs font-semibold text-amber-600 mt-2">
              {rating === 5 ? 'Excellent' : rating === 4 ? 'Good' : rating === 3 ? 'Average' : rating === 2 ? 'Below Average' : 'Poor'}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Comments & Observations
            </label>
            <textarea
              required
              rows={3}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Tell us about the bus condition, cleanliness, punctuality, or driver..."
              className="w-full rounded-xl border border-slate-300 p-3 text-xs placeholder:text-slate-400 focus:border-transit-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Submit Review</Button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default PassengerFeedbackModal;
