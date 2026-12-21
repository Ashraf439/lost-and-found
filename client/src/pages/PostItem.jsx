import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api';
import MapPicker from '../components/MapPicker';

const categories = ['Electronics', 'ID Cards', 'Keys', 'Books', 'Accessories', 'Other'];

export default function PostItem() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get('type') === 'FOUND' ? 'FOUND' : 'LOST';
  const [type, setType] = useState(initialType);
  const [form, setForm] = useState({ title: '', description: '', category: '', landmark: '', verificationQuestion: '' });
  const [position, setPosition] = useState(null);
  const [image, setImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!position) {
      setError('Select the location on the map before posting.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = new FormData();
      Object.entries({
        ...form,
        type,
        lat: position.latitude,
        lng: position.longitude
      }).forEach(([key, value]) => payload.append(key, value));
      if (image) payload.append('image', image);
      await api.post('/items', payload);
      navigate('/');
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not post this item. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="post-page">
      <div className="post-heading"><Link to="/" className="text-link">← Back to listings</Link><span className="eyebrow">NEW LISTING</span><h1>Post an item</h1><p>Enter the item details and where it was lost or found.</p></div>
      <form className="post-form" onSubmit={submit}>
        <div className="form-section">
          <span className="form-step">01</span><div className="form-section-content"><h2>Item status</h2><p>Choose whether the item is lost or found.</p>
            <div className="type-choice" role="group" aria-label="Post type">
              <button type="button" className={type === 'LOST' ? 'type-choice-active' : ''} onClick={() => setType('LOST')}><span>⌕</span><strong>I lost something</strong></button>
              <button type="button" className={type === 'FOUND' ? 'type-choice-active' : ''} onClick={() => setType('FOUND')}><span>✳</span><strong>I found something</strong></button>
            </div>
          </div>
        </div>
        <div className="form-section">
          <span className="form-step">02</span><div className="form-section-content"><h2>Item details</h2><p>Provide a description and category.</p>
            <div className="form-stack">
              <label>Item name<input name="title" value={form.title} onChange={updateField} required maxLength={120} placeholder="e.g. Blue water bottle" /></label>
              <label>Description<textarea name="description" value={form.description} onChange={updateField} required maxLength={5000} rows={4} placeholder="Color, brand, distinguishing details…" /></label>
              <div className="form-row">
                <label>Category<select name="category" value={form.category} onChange={updateField} required><option value="">Choose one</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
                <label>Photo (optional)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] || null)} /></label>
              </div>
              {image && <span className="selected-file">{image.name} · {(image.size / 1024 / 1024).toFixed(1)} MB</span>}
              {type === 'FOUND' && <label>Verification question <span className="field-note">Only shown to people who want to claim the item.</span><input name="verificationQuestion" value={form.verificationQuestion} onChange={updateField} required maxLength={500} placeholder="What detail can the owner tell you?" /></label>}
            </div>
          </div>
        </div>
        <div className="form-section">
          <span className="form-step">03</span><div className="form-section-content"><h2>Location</h2><p>Select an approximate location on the map and enter a landmark.</p>
            <div className="form-stack">
              <label>Landmark or place<input name="landmark" value={form.landmark} onChange={updateField} required maxLength={200} placeholder="e.g. Central Library, second floor" /></label>
              <MapPicker position={position} onChange={setPosition} />
            </div>
          </div>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="post-submit"><p>Your contact details stay private unless a claim is approved.</p><button className="button button-dark" disabled={submitting}>{submitting ? 'Posting…' : 'Post to the board →'}</button></div>
      </form>
    </section>
  );
}
