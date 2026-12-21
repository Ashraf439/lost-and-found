import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function SignIn({ onSignIn, onRegister }) {
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (registering) {
        await onRegister({ name, email, password, phone });
      } else {
        await onSignIn({ email, password });
      }
    } catch (requestError) {
      setError(requestError.response?.data?.error || `Unable to ${registering ? 'create your account' : 'log in'}. Please try again.`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <span className="eyebrow">{registering ? 'CREATE ACCOUNT' : 'ACCOUNT'}</span>
        <h1>{registering ? 'Create an account' : 'Log in'}</h1>
        <p>{registering ? 'Register to post items and manage claims.' : 'Log in to post items and manage your claims.'}</p>
        <form className="form-stack" onSubmit={handleSubmit}>
          {registering && <label>Your name<input autoComplete="name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></label>}
          <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          {registering && <label>Phone (optional)<input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></label>}
          <label>Password<input type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 8 : undefined} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-dark button-wide" disabled={submitting}>{submitting ? 'Please wait…' : registering ? 'Create account' : 'Log in'}</button>
        </form>
        <p className="auth-note">{registering ? 'Already a member?' : 'New to Foundly?'} <button className="inline-button" onClick={() => { setRegistering(!registering); setError(''); }}>{registering ? 'Log in' : 'Create an account'}</button></p>
        <Link to="/" className="text-link">Back to listings</Link>
      </div>
    </section>
  );
}
