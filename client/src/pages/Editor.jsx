import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  AlignCenter, AlignLeft, AlignRight, ArrowLeft, Bold, Check, CloudOff, Download, Eraser, FileDown,
  FileText, Heading1, Heading2, Heading3, Italic, Link as LinkIcon, List, ListOrdered, Loader2,
  Minus, Pilcrow, Printer, Quote, Redo2, Share2, Star, Strikethrough, Underline, Undo2,
} from 'lucide-react';
import { api, getToken } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import ShareModal from '../components/ShareModal.jsx';
import { countWords, initials } from '../utils.js';

const TOOLS = [
  { icon: Undo2, cmd: 'undo', title: 'Undo (Ctrl+Z)' },
  { icon: Redo2, cmd: 'redo', title: 'Redo (Ctrl+Y)' },
  'sep',
  { icon: Heading1, cmd: 'formatBlock', arg: 'h1', title: 'Heading 1' },
  { icon: Heading2, cmd: 'formatBlock', arg: 'h2', title: 'Heading 2' },
  { icon: Heading3, cmd: 'formatBlock', arg: 'h3', title: 'Heading 3' },
  { icon: Pilcrow, cmd: 'formatBlock', arg: 'p', title: 'Normal text' },
  'sep',
  { icon: Bold, cmd: 'bold', title: 'Bold (Ctrl+B)' },
  { icon: Italic, cmd: 'italic', title: 'Italic (Ctrl+I)' },
  { icon: Underline, cmd: 'underline', title: 'Underline (Ctrl+U)' },
  { icon: Strikethrough, cmd: 'strikeThrough', title: 'Strikethrough' },
  'sep',
  { icon: AlignLeft, cmd: 'justifyLeft', title: 'Align left' },
  { icon: AlignCenter, cmd: 'justifyCenter', title: 'Align center' },
  { icon: AlignRight, cmd: 'justifyRight', title: 'Align right' },
  'sep',
  { icon: List, cmd: 'insertUnorderedList', title: 'Bulleted list' },
  { icon: ListOrdered, cmd: 'insertOrderedList', title: 'Numbered list' },
  { icon: Quote, cmd: 'formatBlock', arg: 'blockquote', title: 'Quote' },
  { icon: Minus, cmd: 'insertHorizontalRule', title: 'Divider' },
  'sep',
  { icon: LinkIcon, cmd: 'createLink', title: 'Insert link' },
  { icon: Eraser, cmd: 'removeFormat', title: 'Clear formatting' },
];

// Caret helpers: keep the cursor in place when a remote update replaces the HTML.
const getCaretOffset = (el) => {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount || !el.contains(sel.anchorNode)) return null;
  const range = sel.getRangeAt(0).cloneRange();
  range.selectNodeContents(el);
  range.setEnd(sel.anchorNode, sel.anchorOffset);
  return range.toString().length;
};

const setCaretOffset = (el, offset) => {
  if (offset == null) return;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let remaining = offset;
  let node;
  while ((node = walker.nextNode())) {
    if (remaining <= node.length) {
      const range = document.createRange();
      range.setStart(node, remaining);
      range.collapse(true);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      return;
    }
    remaining -= node.length;
  }
};

const downloadFile = (name, text, type) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};

const safeName = (t) => (t || 'document').replace(/[\\/:*?"<>|]/g, '_');

export default function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const bodyRef = useRef(null);
  const socketRef = useRef(null);
  const sendTimer = useRef(null);
  const titleRef = useRef('');

  const [doc, setDoc] = useState(null);
  const [title, setTitle] = useState('');
  const [role, setRole] = useState(null);
  const [presence, setPresence] = useState([]);
  const [connected, setConnected] = useState(false);
  const [saveState, setSaveState] = useState('saved');
  const [words, setWords] = useState(0);
  const [starred, setStarred] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [error, setError] = useState('');

  const canEdit = role === 'owner' || role === 'editor';

  // Sends the latest title + body to the server (via socket, or REST when offline).
  const flush = useCallback(async () => {
    clearTimeout(sendTimer.current);
    sendTimer.current = null;
    const el = bodyRef.current;
    if (!el) return;
    const payload = { docId: id, title: titleRef.current, content: el.innerHTML };

    if (socketRef.current?.connected) {
      socketRef.current.emit('doc:change', payload);
    } else {
      try {
        await api(`/documents/${id}`, { method: 'PATCH', body: { title: payload.title, content: payload.content } });
        setSaveState('saved');
      } catch (err) {
        setError(err.message);
      }
    }
  }, [id]);

  const scheduleSend = useCallback(() => {
    clearTimeout(sendTimer.current);
    sendTimer.current = setTimeout(flush, 150);
  }, [flush]);

  const onInput = () => {
    setWords(countWords(bodyRef.current.innerHTML));
    setSaveState('saving');
    scheduleSend();
  };

  const onTitleChange = (e) => {
    setTitle(e.target.value);
    titleRef.current = e.target.value;
    setSaveState('saving');
    scheduleSend();
  };

  const runCommand = (tool) => {
    if (!canEdit) return;
    const el = bodyRef.current;
    el.focus();
    if (tool.cmd === 'createLink') {
      const url = window.prompt('Enter a link URL (https://…)');
      if (url) document.execCommand('createLink', false, url);
    } else {
      document.execCommand(tool.cmd, false, tool.arg);
    }
    onInput();
  };

  // Load the document over REST for instant rendering.
  useEffect(() => {
    let cancelled = false;
    api(`/documents/${id}`)
      .then((d) => {
        if (cancelled) return;
        setDoc(d);
        setTitle(d.title);
        titleRef.current = d.title;
        setRole(d.role);
        setStarred(d.starred);
        if (bodyRef.current) bodyRef.current.innerHTML = d.content;
        setWords(countWords(d.content));
      })
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Real-time collaboration: join the document room and sync changes.
  useEffect(() => {
    const socket = io(import.meta.env.VITE_SOCKET_URL || undefined, { auth: { token: getToken() } });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('doc:join', { docId: id }, (res) => {
        if (!res?.ok) return setError(res?.message || 'Could not join the document');
        setRole(res.role);
      });
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));

    socket.on('presence', ({ docId, users }) => {
      if (docId === id) setPresence(users);
    });

    socket.on('doc:saved', ({ docId }) => {
      if (docId === id) setSaveState('saved');
    });

    socket.on('doc:update', ({ docId, title: remoteTitle, content }) => {
      if (docId !== id || typeof content !== 'string') return;
      // Don't clobber text the local user is in the middle of typing.
      if (sendTimer.current) return;

      if (typeof remoteTitle === 'string') {
        setTitle(remoteTitle);
        titleRef.current = remoteTitle;
      }
      const el = bodyRef.current;
      if (!el || el.innerHTML === content) return;
      const caret = getCaretOffset(el);
      el.innerHTML = content;
      setCaretOffset(el, caret);
      setWords(countWords(content));
    });

    return () => {
      socket.emit('doc:leave', { docId: id });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [id]);

  const toggleStar = async () => {
    const next = !starred;
    setStarred(next);
    try {
      await api(`/documents/${id}`, { method: 'PATCH', body: { starred: next } });
    } catch (err) {
      setStarred(!next);
      setError(err.message);
    }
  };

  const exportHtml = () => {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head><body>${bodyRef.current.innerHTML}</body></html>`;
    downloadFile(`${safeName(title)}.html`, html, 'text/html');
    setShowExport(false);
  };

  const exportText = () => {
    downloadFile(`${safeName(title)}.txt`, bodyRef.current.innerText, 'text/plain');
    setShowExport(false);
  };

  if (error && !doc) {
    return (
      <div className="center-screen">
        <div className="card error-card">
          <h2>Can’t open this document</h2>
          <p className="muted">{error}</p>
          <Link className="btn btn-primary" to="/">Back to dashboard</Link>
        </div>
      </div>
    );
  }

  const saveLabel = !connected ? 'Offline' : saveState === 'saving' ? 'Saving…' : 'Saved';

  return (
    <div className="editor-shell">
      <header className="topbar no-print">
        <button className="btn btn-ghost btn-icon" onClick={() => navigate('/')} title="Back to dashboard">
          <ArrowLeft size={18} />
        </button>

        <div className="doc-brand">
          <div className="brand-mark sm"><FileText size={17} /></div>
          <input
            className="title-input"
            value={title}
            onChange={onTitleChange}
            readOnly={!canEdit}
            placeholder="Untitled document"
            maxLength={200}
          />
        </div>

        <span className={`save-chip ${connected ? '' : 'offline'}`}>
          {!connected ? <CloudOff size={14} /> : saveState === 'saving' ? <Loader2 size={14} className="spin" /> : <Check size={14} />}
          {saveLabel}
        </span>

        <div className="spacer" />

        <div className="presence" title="People editing right now">
          {presence.map((p) => (
            <span key={p.id} className="avatar sm" style={{ background: p.color }} title={`${p.name}${p.id === user.id ? ' (you)' : ''}`}>
              {initials(p.name)}
            </span>
          ))}
        </div>

        <button className="btn btn-ghost btn-icon" onClick={toggleStar} title={starred ? 'Unstar' : 'Star'}>
          <Star size={18} className={starred ? 'star-on' : ''} fill={starred ? 'currentColor' : 'none'} />
        </button>

        <div className="menu-wrap">
          <button className="btn btn-ghost btn-icon" onClick={() => setShowExport((v) => !v)} title="Download">
            <Download size={18} />
          </button>
          {showExport && (
            <div className="menu" onMouseLeave={() => setShowExport(false)}>
              <button onClick={exportHtml}><FileDown size={16} /> Download .html</button>
              <button onClick={exportText}><FileText size={16} /> Download .txt</button>
              <button onClick={() => { setShowExport(false); window.print(); }}><Printer size={16} /> Print / Save as PDF</button>
            </div>
          )}
        </div>

        <button className="btn btn-primary" onClick={() => setShowShare(true)} disabled={!doc}>
          <Share2 size={16} /> Share
        </button>
      </header>

      {canEdit ? (
        <div className="toolbar no-print">
          {TOOLS.map((tool, i) =>
            tool === 'sep' ? (
              <span key={`sep-${i}`} className="sep" />
            ) : (
              <button
                key={tool.title}
                className="tool"
                title={tool.title}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand(tool)}
              >
                <tool.icon size={17} />
              </button>
            )
          )}
        </div>
      ) : (
        role && (
          <div className="banner info no-print banner-bar">
            View only: you can read this document but not edit it.
          </div>
        )
      )}

      {error && doc && <div className="banner error no-print banner-bar">{error}</div>}

      <main className="canvas">
        <div className="page-wrap">
          <div
            ref={bodyRef}
            className="page"
            contentEditable={canEdit}
            suppressContentEditableWarning
            spellCheck
            onInput={onInput}
          />
        </div>
      </main>

      <footer className="statusbar no-print">
        <span>{words} {words === 1 ? 'word' : 'words'}</span>
        <span className="muted">{saveState === 'saving' ? 'Saving…' : 'All changes saved'}</span>
        {role && <span className={`role-badge ${role}`}>{role}</span>}
      </footer>

      {showShare && doc && (
        <ShareModal doc={doc} onClose={() => setShowShare(false)} onChanged={(updated) => { setDoc(updated); setRole(updated.role); }} />
      )}
    </div>
  );
}
