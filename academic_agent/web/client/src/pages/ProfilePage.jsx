import { ArrowLeft, ArrowRight, Check, GraduationCap, UserRound } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";

const profileFields = [
  { name: "university", label: "School or university", placeholder: "e.g. Northstar University" },
  { name: "program", label: "Program or major", placeholder: "e.g. Computer Science" },
  { name: "yearOfStudy", label: "Year of study", placeholder: "e.g. 2nd year" },
];

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/profile", {
        method: "PATCH",
        body: JSON.stringify(Object.fromEntries(form.entries())),
      });
      await refreshUser();
      setNotice("Your profile is up to date.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="profile-page">
      <Link to="/app" className="back-link"><ArrowLeft size={15} /> Back to overview</Link>
      <div className="page-heading profile-heading">
        <div>
          <div className="eyebrow muted-eyebrow"><UserRound size={13} /> YOUR PROFILE</div>
          <h1>Make this space yours<span className="heading-period">.</span></h1>
          <p>Share a little context and Scholar can make your study sessions more personal.</p>
        </div>
      </div>

      <div className="profile-layout">
        <form className="content-card profile-form-card" onSubmit={handleSubmit}>
          <div className="form-card-title"><span className="form-card-icon"><GraduationCap size={18} /></span><div><h3>Academic details</h3><p>These details help tailor your study suggestions.</p></div></div>
          <label className="field-label">Full name
            <input name="fullName" autoComplete="name" defaultValue={user?.fullName || ""} required minLength={2} maxLength={80} />
          </label>
          {profileFields.map((field) => (
            <label className="field-label" key={field.name}>{field.label}
              <input name={field.name} defaultValue={user?.profile?.[field.name] || ""} placeholder={field.placeholder} maxLength={field.name === "interests" ? 500 : 120} />
            </label>
          ))}
          <label className="field-label">What are you curious about?
            <textarea name="interests" defaultValue={user?.profile?.interests || ""} placeholder="Topics, skills, or goals you'd like to explore..." rows={4} maxLength={500} />
            <span className="field-hint">A few topics or goals are plenty.</span>
          </label>
          {error && <div className="form-error" role="alert">{error}</div>}
          {notice && <div className="form-success" role="status"><Check size={15} /> {notice}</div>}
          <div className="profile-form-actions">
            <Link to="/app" className="secondary-button">Cancel</Link>
            <button className="primary-button" disabled={busy}>{busy ? "Saving..." : "Save changes"} {!busy && <ArrowRight size={16} />}</button>
          </div>
        </form>
        <aside className="content-card profile-aside-card">
          <span className="profile-aside-icon"><GraduationCap size={20} /></span>
          <span className="progress-overline">YOUR INFORMATION</span>
          <h3>Just for your study space.</h3>
          <p>Your profile is kept private and only used to personalize your experience with Scholar.</p>
          <div className="privacy-note"><Check size={14} /> You can update or remove these details any time.</div>
        </aside>
      </div>
    </div>
  );
}
