import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

function dateLabel(value) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
}

function StatusBadge({ status }) {
  return <span className={`activity-status status-${status.toLowerCase()}`}>{status}</span>;
}

export default function Dashboard() {
  const [tab, setTab] = useState('posts');
  const [activity, setActivity] = useState({ myPosts: [], myClaims: [] });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/items/my-activity');
      setActivity(data);
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not load your activity.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  async function reviewClaim(itemId, claimId, status) {
    const actionId = `${itemId}-${claimId}`;
    setBusy(actionId);
    setError('');
    setNotice('');
    try {
      await api.patch(`/items/${itemId}/claims/${claimId}`, { status });
      setNotice(status === 'APPROVED' ? 'Claim approved. The claimant can now contact you.' : 'Claim declined.');
      await loadActivity();
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not update this claim.');
    } finally {
      setBusy('');
    }
  }

  async function resolveItem(itemId) {
    setBusy(itemId);
    setError('');
    setNotice('');
    try {
      await api.patch(`/items/${itemId}/resolve`);
      setNotice('Item marked as resolved.');
      await loadActivity();
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not resolve this item.');
    } finally {
      setBusy('');
    }
  }

  return (
    <section className="dashboard-page">
      <header className="dashboard-heading">
        <span className="eyebrow">ACCOUNT</span>
        <h1>My activity</h1>
        <p>Manage your listings and review submitted claims.</p>
      </header>
      <div className="dashboard-tabs" role="tablist" aria-label="Your activity">
        <button role="tab" aria-selected={tab === 'posts'} className={tab === 'posts' ? 'selected' : ''} onClick={() => setTab('posts')}>My posts <span>{activity.myPosts.length}</span></button>
        <button role="tab" aria-selected={tab === 'claims'} className={tab === 'claims' ? 'selected' : ''} onClick={() => setTab('claims')}>My claims <span>{activity.myClaims.length}</span></button>
      </div>
      {error && <div className="notice-error" role="alert">{error}</div>}
      {notice && <div className="notice-success" role="status">{notice}</div>}
      {loading ? <div className="loading-state"><span className="spinner" /> Loading your activity…</div> : tab === 'posts' ? (
        activity.myPosts.length ? (
          <div className="activity-list">
            {activity.myPosts.map((item) => (
              <article className="activity-card" key={item.id}>
                <div className="activity-card-head">
                  <div><span className={`type-badge inline-badge ${item.type === 'FOUND' ? 'badge-found' : 'badge-lost'}`}>{item.type}</span><StatusBadge status={item.status} /><h2>{item.title}</h2><p>{item.category} · {item.landmark} · Posted {dateLabel(item.createdAt)}</p></div>
                  {['OPEN', 'CLAIMED'].includes(item.status) && <button className="button button-outline button-small" disabled={busy === item.id} onClick={() => resolveItem(item.id)}>{busy === item.id ? 'Saving…' : 'Mark resolved'}</button>}
                </div>
                {item.claims.length > 0 ? (
                  <div className="incoming-claims">
                    <h3>Incoming claims <span>{item.claims.length}</span></h3>
                    {item.claims.map((claim) => (
                      <div className="claim-row" key={claim.id}>
                        <div className="claimant-avatar">{(claim.claimant?.name || '?').charAt(0).toUpperCase()}</div>
                        <div className="claim-answer"><strong>{claim.claimant?.name || 'Community member'}</strong><p>“{claim.answer}”</p><span>{dateLabel(claim.createdAt)}</span></div>
                        <StatusBadge status={claim.status} />
                        {claim.status === 'PENDING' && item.status === 'OPEN' && <div className="claim-actions"><button className="approve-button" disabled={busy === `${item.id}-${claim.id}`} onClick={() => reviewClaim(item.id, claim.id, 'APPROVED')}>Approve</button><button className="reject-button" disabled={busy === `${item.id}-${claim.id}`} onClick={() => reviewClaim(item.id, claim.id, 'REJECTED')}>Decline</button></div>}
                      </div>
                    ))}
                  </div>
                ) : <p className="no-claims">No claims have been submitted for this item.</p>}
              </article>
            ))}
          </div>
        ) : <div className="empty-state dashboard-empty"><h3>You have no posts</h3><p>Create a lost or found listing to get started.</p><Link className="button button-dark" to="/post">Post an item</Link></div>
      ) : (
        activity.myClaims.length ? (
          <div className="activity-list">
            {activity.myClaims.map(({ item, claim, finderContact }) => (
              <article className="activity-card claim-activity-card" key={claim.id}>
                <div className="activity-card-head">
                  <div><span className={`type-badge inline-badge ${item.type === 'FOUND' ? 'badge-found' : 'badge-lost'}`}>{item.type}</span><StatusBadge status={claim.status} /><h2>{item.title}</h2><p>{item.category} · {item.landmark} · Submitted {dateLabel(claim.createdAt)}</p></div>
                </div>
                <div className="your-answer"><span>Your answer</span><p>“{claim.answer}”</p></div>
                {finderContact ? <div className="contact-reveal"><div><span className="eyebrow">FINDER CONTACT</span><strong>{finderContact.name}</strong></div><div className="contact-links"><a href={`mailto:${finderContact.email}`}>{finderContact.email}</a>{finderContact.phone && <a href={`tel:${finderContact.phone}`}>{finderContact.phone}</a>}</div><p>Meet in a public place to collect the item.</p></div> : <p className="no-claims">{claim.status === 'PENDING' ? 'Your claim is awaiting review. Contact details appear if it is approved.' : 'The finder declined this claim.'}</p>}
              </article>
            ))}
          </div>
        ) : <div className="empty-state dashboard-empty"><h3>You have no claims</h3><p>Browse found items and submit a claim if you recognize one.</p><Link className="button button-dark" to="/">Browse items</Link></div>
      )}
    </section>
  );
}
