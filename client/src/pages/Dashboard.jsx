import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, LogOut, Plus, RotateCcw, Search, Star, Trash2, Users, Inbox, Sparkles } from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLE_LABEL, hueFor, initials, timeAgo } from '../utils.js';

const TABS = [
  { key: 'mine', label: 'My documents', icon: FileText },
  { key: 'shared', label: 'Shared with me', icon: Users },
  { key: 'starred', label: 'Starred', icon: Star },
  { key: 'trash', label: 'Trash', icon: Trash2 },
];

const EMPTY_COPY = {
  mine: 'No documents yet. Create your first one.',
  shared: 'Nothing has been shared with you yet.',
  starred: 'Star documents to find them here quickly.',
  trash: 'Trash is empty.',
};

const stop = (fn) => (e) => {
  e.stopPropagation();
  fn();
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('mine');
  const [query, setQuery] = useState('');
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDocs(await api(`/documents?${new URLSearchParams({ filter: tab, q: query })}`));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tab, query]);

  // Light debounce so typing in search doesn't fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(load, 220);
    return () => clearTimeout(t);
  }, [load]);

  const run = async (fn) => {
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const createDoc = async () => {
    try {
      const doc = await api('/documents', { method: 'POST', body: { title: 'Untitled document' } });
      navigate(`/doc/${doc.id}`);
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleStar = (d) => run(() => api(`/documents/${d.id}`, { method: 'PATCH', body: { starred: !d.starred } }));
  const trash = (d) => run(() => api(`/documents/${d.id}`, { method: 'DELETE' }));
  const restore = (d) => run(() => api(`/documents/${d.id}/restore`, { method: 'POST' }));
  const deleteForever = (d) => {
    if (!window.confirm(`Permanently delete "${d.title}"? This cannot be undone.`)) return;
    run(() => api(`/documents/${d.id}/permanent`, { method: 'DELETE' }));
  };

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="app-shell">
      <header className="dash-top">
        <div className="brand">
          <div className="brand-mark sm"><FileText size={18} /></div>
          <span>Docs</span>
        </div>

        <div className="search">
          <Search size={17} />
          <input
            className="search-input"
            placeholder="Search documents"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="spacer" />

        <button className="btn btn-primary" onClick={createDoc}>
          <Plus size={17} /> New document
        </button>

        <div className="user-chip" title={user?.email}>
          <span className="avatar" style={{ background: user?.color }}>{initials(user?.name)}</span>
          <button className="btn btn-ghost btn-icon" onClick={logout} title="Log out"><LogOut size={17} /></button>
        </div>
      </header>

      <main className="dash-main">
        <section className="hero">
          <div>
            <h1>Good to see you, {firstName}</h1>
            <p className="muted">Write, share and collaborate on documents in real time.</p>
          </div>
          <div className="hero-glow"><Sparkles size={28} /></div>
        </section>

        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t.key} className={`tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              <t.icon size={16} /> {t.label}
            </button>
          ))}
        </nav>

        {tab === 'trash' && <div className="banner info">Documents in the trash can be restored or deleted forever.</div>}
        {error && <div className="banner error">{error}</div>}

        {loading && docs.length === 0 ? (
          <div className="grid">
            {[0, 1, 2, 3].map((i) => <div key={i} className="doc-card skeleton" />)}
          </div>
        ) : docs.length === 0 ? (
          <div className="empty">
            <Inbox size={44} />
            <p>{query ? `No documents match "${query}".` : EMPTY_COPY[tab]}</p>
            {tab === 'mine' && !query && (
              <button className="btn btn-primary" onClick={createDoc}><Plus size={16} /> Create a document</button>
            )}
          </div>
        ) : (
          <div className="grid">
            {docs.map((d) => {
              const hue = hueFor(d.id);
              const inTrash = tab === 'trash';
              return (
                <article
                  key={d.id}
                  className="doc-card"
                  onClick={() => !inTrash && navigate(`/doc/${d.id}`)}
                >
                  <div
                    className="doc-thumb"
                    style={{ background: `linear-gradient(135deg, hsl(${hue} 90% 94%), hsl(${(hue + 50) % 360} 85% 86%))` }}
                  >
                    <FileText size={36} />
                  </div>
                  <div className="doc-body">
                    <div className="doc-title-row">
                      <h3 title={d.title}>{d.title}</h3>
                      <span className={`role-badge ${d.role}`}>{ROLE_LABEL[d.role]}</span>
                    </div>
                    <p className="muted small">
                      {inTrash ? 'Trashed' : 'Edited'} {timeAgo(d.updatedAt)}
                      {d.owner && tab === 'shared' && <> · by {d.owner.name}</>}
                    </p>

                    <div className="doc-actions">
                      {inTrash ? (
                        <>
                          <button className="btn btn-ghost small" onClick={stop(() => restore(d))}>
                            <RotateCcw size={15} /> Restore
                          </button>
                          <button className="btn btn-ghost small danger" onClick={stop(() => deleteForever(d))}>
                            <Trash2 size={15} /> Delete forever
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className={`btn btn-ghost btn-icon ${d.starred ? 'starred' : ''}`}
                            onClick={stop(() => toggleStar(d))}
                            title={d.starred ? 'Unstar' : 'Star'}
                          >
                            <Star size={16} fill={d.starred ? 'currentColor' : 'none'} />
                          </button>
                          {d.role === 'owner' && (
                            <button className="btn btn-ghost btn-icon" onClick={stop(() => trash(d))} title="Move to trash">
                              <Trash2 size={16} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
