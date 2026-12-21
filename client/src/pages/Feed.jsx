import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import ClaimModal from '../components/ClaimModal';

const categories = ['Electronics', 'ID Cards', 'Keys', 'Books', 'Accessories', 'Other'];

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value));
}

function ItemCard({ item, onClaim, user }) {
  const found = item.type === 'FOUND';
  return (
    <article className="item-card">
      <div className="item-image">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.title} loading="lazy" />
        ) : (
        <div className={`image-placeholder ${found ? 'placeholder-found' : 'placeholder-lost'}`}>
          <span>No photo</span>
          </div>
        )}
        <span className={`type-badge ${found ? 'badge-found' : 'badge-lost'}`}>{found ? 'FOUND' : 'LOST'}</span>
      </div>
      <div className="item-copy">
        <div className="item-meta"><span>{item.category}</span><span>{formatDate(item.createdAt)}</span></div>
        <h3>{item.title}</h3>
        <p className="item-description">{item.description}</p>
        <div className="item-location"><span className="pin-icon">⌖</span>{item.landmark}</div>
        <div className="item-card-bottom">
          <span className="poster-name">Posted by {item.postedBy?.name || 'Unknown'}</span>
          {found && user && (item.postedBy?.id || item.postedBy?._id) !== user.id
            ? <button className="claim-button" onClick={() => onClaim(item)}>Submit a claim</button>
            : found && !user ? <Link className="claim-button" to="/login">Log in to claim</Link> : null}
        </div>
      </div>
    </article>
  );
}

export default function Feed({ user }) {
  const [items, setItems] = useState([]);
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [nearby, setNearby] = useState(false);
  const [radius, setRadius] = useState(500);
  const [position, setPosition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [claimItem, setClaimItem] = useState(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { limit: 50 };
      if (type) params.type = type;
      if (category) params.category = category;
      if (search.trim()) params.q = search.trim();
      if (nearby && position) {
        params.lat = position.latitude;
        params.lng = position.longitude;
        params.dist = radius;
      }
      const response = await api.get('/items', { params });
      setItems(response.data.items);
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not load listings. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [type, category, search, nearby, position, radius]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError('Location access is not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition({ latitude: coords.latitude, longitude: coords.longitude });
        setNearby(true);
      },
      () => setError('Could not access your location. Check browser permissions or turn off nearby filtering.'),
      { timeout: 10000, maximumAge: 60000 }
    );
  }

  function submitSearch(event) {
    event.preventDefault();
    setSearch(query);
  }

  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">LOST &amp; FOUND</span>
          <h1>Lost or found<br />an item?</h1>
          <p>Browse listings or post an item.</p>
          <div className="hero-actions">
            {user ? (
              <>
                <Link className="button button-dark" to="/post?type=LOST">I lost an item</Link>
                <Link className="button button-outline" to="/post?type=FOUND">I found an item</Link>
              </>
            ) : (
              <>
                <Link className="button button-dark" to="/login">I lost an item</Link>
                <Link className="button button-outline" to="/login">I found an item</Link>
              </>
            )}
            <a className="button button-text" href="#community-feed">Browse listings</a>
          </div>
        </div>
      </section>

      <section className="feed-section" id="community-feed">
        <div className="section-heading">
          <div><span className="eyebrow">LISTINGS</span><h2>Recent items</h2></div>
          <span className="listing-count">{items.length} {items.length === 1 ? 'listing' : 'listings'} on the board</span>
        </div>
        <div className="feed-controls">
          <div className="filter-tabs" role="group" aria-label="Filter by item type">
            {[['', 'All items'], ['LOST', 'Lost'], ['FOUND', 'Found']].map(([value, label]) => (
              <button key={value || 'all'} className={`filter-tab ${type === value ? 'active' : ''}`} onClick={() => setType(value)}>{label}</button>
            ))}
          </div>
          <form className="search-form" onSubmit={submitSearch}>
            <span aria-hidden="true">⌕</span>
            <input aria-label="Search listings" placeholder="Search listings" value={query} onChange={(event) => setQuery(event.target.value)} />
            {query && <button className="search-clear" type="button" aria-label="Clear search" onClick={() => { setQuery(''); setSearch(''); }}>×</button>}
          </form>
        </div>
        <div className="advanced-filters">
          <label className="category-select">Category
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {categories.map((entry) => <option key={entry}>{entry}</option>)}
            </select>
          </label>
          <button className={`nearby-toggle ${nearby ? 'selected' : ''}`} onClick={nearby ? () => setNearby(false) : useMyLocation}>
            <span>⌖</span> {nearby ? 'Nearby on' : 'Near me'}
          </button>
          {nearby && <label className="radius-select">Within
            <select value={radius} onChange={(event) => setRadius(Number(event.target.value))}>
              <option value={250}>250 m</option><option value={500}>500 m</option><option value={1000}>1 km</option><option value={5000}>5 km</option>
            </select>
          </label>}
          {nearby && position && <span className="location-enabled">Using your location</span>}
        </div>
        {error && <div className="notice-error" role="alert">{error}</div>}
        {loading ? (
          <div className="loading-state"><span className="spinner" /> Loading listings…</div>
        ) : items.length ? (
          <div className="item-grid">{items.map((item) => <ItemCard key={item._id || item.id} item={item} user={user} onClaim={setClaimItem} />)}</div>
        ) : (
          <div className="empty-state"><h3>No listings found</h3><p>Change your filters or post an item.</p>{user && <Link className="button button-dark" to="/post">Post an item</Link>}</div>
        )}
        <div className="board-note"><p><strong>Stay safe</strong><br />Meet in a public place when returning an item.</p></div>
      </section>
      {claimItem && <ClaimModal item={claimItem} onClose={() => setClaimItem(null)} onSubmitted={() => { setClaimItem(null); loadItems(); }} />}
    </>
  );
}
