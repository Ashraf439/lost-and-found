import { useEffect, useState } from 'react';
import api from '../api';

export default function ClaimModal({ item, onClose, onSubmitted }) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get(`/items/${item._id || item.id}/question`)
      .then(({ data }) => {
        if (active) setQuestion(data.question);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.error || 'Could not load the verification question.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [item]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post(`/items/${item._id || item.id}/claim`, { answer });
      onSubmitted();
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not submit your claim. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="claim-title">
        <button className="modal-close" aria-label="Close dialog" onClick={onClose}>×</button>
        <span className="eyebrow">A QUICK QUESTION</span>
        <h2 id="claim-title">Is this yours?</h2>
        <p className="modal-intro">Answer the question below to submit a claim.</p>
        {loading ? <div className="loading-state modal-loading"><span className="spinner" /> Loading question…</div> : (
          <form className="form-stack" onSubmit={submit}>
            {error && !question && <p className="form-error" role="alert">{error}</p>}
            {question && <>
              <div className="question-panel">{question}</div>
              <label>Your answer<textarea required maxLength={1000} rows={4} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Share a detail only the owner would know…" /></label>
            </>}
            {error && question && <p className="form-error" role="alert">{error}</p>}
            {question && <button className="button button-dark button-wide" disabled={submitting}>{submitting ? 'Sending…' : 'Send to the finder'}</button>}
          </form>
        )}
        <p className="privacy-note">Your answer is only shared with the person who posted this item.</p>
      </section>
    </div>
  );
}
