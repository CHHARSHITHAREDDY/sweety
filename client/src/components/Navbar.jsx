import { Droplet, LayoutDashboard, List, BarChart3, LogOut } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'readings', label: 'Readings', icon: List },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
];

export default function Navbar({ activePage, onNavigate, user, onLogout }) {
  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <a
          href="#dashboard"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('dashboard');
          }}
        >
          <span className="brand-mark">
            <Droplet size={18} strokeWidth={2.4} />
          </span>
          <span>Sweety</span>
        </a>

        <nav className="nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-link ${activePage === id ? 'active' : ''}`}
              onClick={() => onNavigate(id)}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="nav-user">
          <div className="user-chip" title={user?.email}>
            <span className="user-avatar">{initials}</span>
            <span>{user?.name}</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onLogout}
            title="Log out"
          >
            <LogOut size={16} />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
