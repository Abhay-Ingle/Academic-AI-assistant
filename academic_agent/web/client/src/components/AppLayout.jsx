import { BookOpen, ChevronDown, LayoutDashboard, LogOut, MessageCircle, Settings2, Sparkles } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../AuthContext";

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "S";
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="brand" to="/app">
          <span className="brand-mark"><BookOpen size={19} strokeWidth={2.2} /></span>
          <span>scholar<span className="brand-period">.</span></span>
        </NavLink>

        <div className="side-label">Workspace</div>
        <nav className="side-nav">
          <NavLink end to="/app"><LayoutDashboard size={18} /> Overview</NavLink>
          <NavLink to="/app/chat"><MessageCircle size={18} /> AI study space</NavLink>
        </nav>

        <div className="sidebar-tip">
          <span className="tip-icon"><Sparkles size={16} /></span>
          <p>Your study partner, ready whenever you are.</p>
          <NavLink to="/app/chat">Start a conversation <span aria-hidden="true">→</span></NavLink>
        </div>

        <div className="sidebar-bottom">
          <NavLink className="profile-link" to="/app/profile">
            <span className="avatar">{initials(user?.fullName)}</span>
            <span className="profile-link-copy">
              <strong>{user?.fullName}</strong>
              <small>Personal profile</small>
            </span>
            <Settings2 className="profile-settings" size={16} />
          </NavLink>
          <button className="logout-button" onClick={handleLogout} disabled={loggingOut}>
            <LogOut size={16} /> {loggingOut ? "Signing out..." : "Sign out"} <ChevronDown className="logout-chevron" size={14} />
          </button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-mobile-brand"><span className="brand-mark"><BookOpen size={17} /></span> scholar<span className="brand-period">.</span></div>
          <div className="topbar-caption">YOUR PERSONAL STUDY SPACE</div>
          <div className="topbar-user">
            <span className="online-dot" />
            <span>{user?.fullName?.split(" ")[0]}</span>
            <span className="avatar avatar-small">{initials(user?.fullName)}</span>
          </div>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}
