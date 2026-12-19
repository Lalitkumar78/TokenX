import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <Link to="/" className="navbar__brand">
        Token<span>X</span>
      </Link>

      {user && (
        <nav className="navbar__links">
          {user.role === 'customer' && (
            <>
              <Link to="/">Book a token</Link>
              <Link to="/my-tokens">My tokens</Link>
            </>
          )}
          {user.role === 'staff' && <Link to="/staff">Queue console</Link>}
          {user.role === 'admin' && <Link to="/admin">Admin dashboard</Link>}
        </nav>
      )}

      <div className="navbar__user">
        {user ? (
          <>
            <span className="navbar__name">{user.name}</span>
            <button className="btn btn--ghost" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <Link className="btn btn--ghost" to="/login">
            Log in
          </Link>
        )}
      </div>
    </header>
  );
};

export default Navbar;
