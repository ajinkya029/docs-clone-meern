import { useState } from 'react';
import { Check, Copy, Link as LinkIcon, UserPlus, X } from 'lucide-react';
import { api } from '../api.js';
import { initials } from '../utils.js';

export default function ShareModal({ doc, onClose, onChanged }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const isOwner = doc.role === 'owner';

  const invite = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const updated = await api(`/documents/${doc.id}/share`, { method: 'POST', body: { email, role } });
      setEmail('');
      onChanged(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (collab, newRole) => {
    try {
      onChanged(await api(`/documents/${doc.id}/share`, { method: 'POST', body: { email: collab.user.email, role: newRole } }));
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (collab) => {
    try {
      onChanged(await api(`/documents/${doc.id}/share/${collab.user.id}`, { method: 'DELETE' }));
    } catch (err) {
      setError(err.message);
    }
  };

  const copyLink = async () => {
    await navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2>Share “{doc.title}”</h2>
            <p className="muted small">Invite teammates by email. Viewers can read, editors can change.</p>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        {isOwner && (
          <form className="invite-row" onSubmit={invite}>
            <input
              className="input"
              type="email"
              placeholder="Add people by email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <select className="input select" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
            <button className="btn btn-primary" disabled={busy}><UserPlus size={16} /> Invite</button>
          </form>
        )}

        {error && <div className="banner error">{error}</div>}

        <h4 className="section-label">People with access</h4>
        <ul className="people">
          <li>
            <span className="avatar" style={{ background: doc.owner?.color }}>{initials(doc.owner?.name)}</span>
            <div className="person-meta">
              <strong>{doc.owner?.name}</strong>
              <span className="muted small">{doc.owner?.email}</span>
            </div>
            <span className="role-badge owner">Owner</span>
          </li>
          {doc.collaborators.map((c) => (
            <li key={c.user.id}>
              <span className="avatar" style={{ background: c.user.color }}>{initials(c.user.name)}</span>
              <div className="person-meta">
                <strong>{c.user.name}</strong>
                <span className="muted small">{c.user.email}</span>
              </div>
              {isOwner ? (
                <>
                  <select className="select-sm" value={c.role} onChange={(e) => changeRole(c, e.target.value)}>
                    <option value="editor">Editor</option>
                    <option value="viewer">Viewer</option>
                  </select>
                  <button className="btn btn-ghost btn-icon" onClick={() => remove(c)} title="Remove access"><X size={16} /></button>
                </>
              ) : (
                <span className={`role-badge ${c.role}`}>{c.role}</span>
              )}
            </li>
          ))}
        </ul>

        <button className="btn btn-block" onClick={copyLink}>
          {copied ? <><Check size={16} /> Link copied</> : <><LinkIcon size={16} /> <Copy size={16} /> Copy link</>}
        </button>
      </div>
    </div>
  );
}
