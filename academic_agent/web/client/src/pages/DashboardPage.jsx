import { ArrowRight, BookOpen, Check, Clock3, MessageCircle, Sparkles, Target, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";

function greetingName(name = "") {
  return name.trim().split(/\s+/)[0] || "there";
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(value));
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/dashboard")
      .then(setDashboard)
      .catch((requestError) => setError(requestError.message));
  }, []);

  const stats = dashboard?.stats;
  const profile = user?.profile || {};
  const completeFields = [user?.fullName, profile.university, profile.program, profile.yearOfStudy].filter(Boolean).length;

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow muted-eyebrow"><Sparkles size={13} /> YOUR PERSONAL STUDY SPACE</div>
          <h1>Good to see you, {greetingName(user?.fullName)}<span className="heading-period">.</span></h1>
          <p>Make today a little more focused. What would you like to work on?</p>
        </div>
        <Link className="primary-button heading-button" to="/app/chat"><MessageCircle size={17} /> Ask Scholar</Link>
      </div>

      {error && <div className="inline-error" role="alert">{error}</div>}

      <section className="welcome-banner">
        <div className="welcome-copy">
          <div className="banner-overline"><span className="banner-sparkle"><Sparkles size={14} /></span> A FRESH PAGE, A FRESH START</div>
          <h2>One thoughtful question<br />can change your whole study session.</h2>
          <p>Explore a topic, untangle a tricky concept, or make a plan that feels doable.</p>
          <Link className="banner-link" to="/app/chat">Start a conversation <ArrowRight size={16} /></Link>
        </div>
        <div className="banner-illustration" aria-hidden="true">
          <div className="banner-glow" />
          <div className="book-stack stack-back" />
          <div className="book-stack stack-front"><BookOpen size={47} strokeWidth={1.2} /></div>
          <div className="floating-star star-a">✳</div><div className="floating-star star-b">✦</div><div className="floating-dot dot-a" /><div className="floating-dot dot-b" />
        </div>
      </section>

      <section className="stats-grid" aria-label="Your study activity">
        <article className="stat-card">
          <span className="stat-icon violet"><MessageCircle size={18} /></span>
          <span className="stat-label">Conversations</span>
          <strong>{stats?.conversations ?? "—"}</strong>
          <span className="stat-note">Your study chats</span>
        </article>
        <article className="stat-card">
          <span className="stat-icon peach"><BookOpen size={18} /></span>
          <span className="stat-label">Messages exchanged</span>
          <strong>{stats?.messages ?? "—"}</strong>
          <span className="stat-note">Questions and answers</span>
        </article>
        <article className="stat-card">
          <span className="stat-icon mint"><Target size={18} /></span>
          <span className="stat-label">Profile progress</span>
          <strong>{Math.round((completeFields / 4) * 100)}<small>%</small></strong>
          <span className="stat-note">{completeFields} of 4 details added</span>
        </article>
      </section>

      <div className="dashboard-bottom-grid">
        <section className="content-card recent-card">
          <div className="section-heading">
            <div><h3>Pick up where you left off</h3><p>Your recent study conversations</p></div>
            <Link className="text-link" to="/app/chat">View all <ArrowRight size={14} /></Link>
          </div>
          {!dashboard && !error ? (
            <div className="empty-recent"><span className="loader" /> Loading your recent chats...</div>
          ) : dashboard?.recentConversations?.length ? (
            <div className="recent-list">
              {dashboard.recentConversations.map((conversation) => (
                <Link className="recent-item" to={`/app/chat/${conversation.id}`} key={conversation.id}>
                  <span className="recent-icon"><MessageCircle size={17} /></span>
                  <span className="recent-copy"><strong>{conversation.title}</strong><small>{conversation.lastMessage || "Open this conversation"}</small></span>
                  <span className="recent-date"><Clock3 size={13} /> {formatDate(conversation.updatedAt)}</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-recent">
              <span className="empty-icon"><MessageCircle size={20} /></span>
              <strong>Your first great question starts here.</strong>
              <span>Ask about a topic, a reading, or your next study plan.</span>
              <Link className="text-link" to="/app/chat">Start chatting <ArrowRight size={14} /></Link>
            </div>
          )}
        </section>

        <aside className="content-card profile-progress-card">
          <div className="progress-card-icon"><UserRound size={18} /></div>
          <div className="progress-overline">MAKE IT YOURS</div>
          <h3>A little about you<br />goes a long way.</h3>
          <p>Add your study details so Scholar can tailor its suggestions to your goals.</p>
          <div className="progress-bar"><span style={{ width: `${(completeFields / 4) * 100}%` }} /></div>
          <div className="progress-foot"><span>{completeFields} of 4 details</span>{stats?.profileComplete && <span className="complete-tag"><Check size={12} /> Complete</span>}</div>
          <Link to="/app/profile" className="progress-link">Complete your profile <ArrowRight size={15} /></Link>
        </aside>
      </div>
    </div>
  );
}
