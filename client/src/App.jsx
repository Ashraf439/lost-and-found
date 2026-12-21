import { useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import api from './api';
import Feed from './pages/Feed';
import Dashboard from './pages/Dashboard';
import PostItem from './pages/PostItem';
import SignIn from './pages/SignIn';

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('lost-found-user') || 'null');
    } catch {
      localStorage.removeItem('lost-found-user');
      return null;
    }
  });
  const navigate = useNavigate();

  async function signIn(credentials) {
    const response = await api.post('/auth/login', credentials);
    localStorage.setItem('lost-found-token', response.data.token);
    localStorage.setItem('lost-found-user', JSON.stringify(response.data.user));
    setUser(response.data.user);
    navigate('/');
  }

  async function register(credentials) {
    const response = await api.post('/auth/register', credentials);
    localStorage.setItem('lost-found-token', response.data.token);
    localStorage.setItem('lost-found-user', JSON.stringify(response.data.user));
    setUser(response.data.user);
    navigate('/');
  }

  function signOut() {
    localStorage.removeItem('lost-found-token');
    localStorage.removeItem('lost-found-user');
    setUser(null);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/" aria-label="Foundly home">
          <span className="brand-mark">f.</span>
          <span>foundly</span>
        </Link>
        <nav className="topnav" aria-label="Main navigation">
          <NavLink to="/" end>Discover</NavLink>
          {user && <NavLink to="/post">Post an item</NavLink>}
          {user && <NavLink to="/dashboard">My activity</NavLink>}
        </nav>
        <div className="account-actions">
          {user ? (
            <>
              <span className="user-greeting">Hi, {user.name.split(' ')[0]}</span>
              <button className="button button-outline button-small" onClick={signOut}>Log out</button>
            </>
          ) : (
            <Link className="button button-dark button-small" to="/login">Log in</Link>
          )}
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Feed user={user} />} />
          <Route path="/login" element={<SignIn onSignIn={signIn} onRegister={register} />} />
          <Route path="/post" element={user ? <PostItem /> : <SignIn onSignIn={signIn} onRegister={register} />} />
          <Route path="/dashboard" element={user ? <Dashboard /> : <SignIn onSignIn={signIn} onRegister={register} />} />
          <Route path="*" element={<Feed user={user} />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <span className="footer-brand"><span className="brand-mark">f.</span> foundly</span>
        <span>Lost &amp; found listings</span>
      </footer>
    </div>
  );
}
