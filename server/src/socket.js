import jwt from 'jsonwebtoken';
import Document from './models/Document.js';
import User from './models/User.js';
import { roleFor } from './utils/access.js';

const MAX_CONTENT = 1_000_000;
const SAVE_DELAY_MS = 800;

const presence = new Map(); // docId -> Map<socketId, publicUser>
const pending = new Map();  // docId -> { title?, content }
const timers = new Map();   // docId -> timeout handle

const broadcastPresence = (io, docId) => {
  const sockets = presence.get(docId);
  const unique = new Map([...(sockets?.values() || [])].map((u) => [u.id, u]));
  io.to(docId).emit('presence', { docId, users: [...unique.values()] });
};

// Debounced persistence: many keystrokes collapse into one database write.
const queueSave = (io, docId, editorId) => {
  clearTimeout(timers.get(docId));
  timers.set(
    docId,
    setTimeout(async () => {
      const data = pending.get(docId);
      pending.delete(docId);
      timers.delete(docId);
      if (!data) return;
      await Document.updateOne({ _id: docId }, { $set: { ...data, lastEditedBy: editorId } });
      io.to(docId).emit('doc:saved', { docId, at: Date.now() });
    }, SAVE_DELAY_MS)
  );
};

const leaveDoc = (io, socket, docId) => {
  socket.leave(docId);
  socket.data.roles.delete(docId);
  presence.get(docId)?.delete(socket.id);
  broadcastPresence(io, docId);
};

export const initSockets = (io) => {
  // Authenticate every socket connection with the same JWT used by the REST API.
  io.use(async (socket, next) => {
    try {
      const { id } = jwt.verify(socket.handshake.auth?.token || '', process.env.JWT_SECRET);
      const user = await User.findById(id);
      if (!user) return next(new Error('Unauthorized'));
      socket.data.user = user.toPublic();
      socket.data.roles = new Map();
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const me = socket.data.user;
    const joined = new Set();

    socket.on('doc:join', async ({ docId } = {}, ack = () => {}) => {
      try {
        const doc = await Document.findById(docId).select('owner collaborators trashed');
        const role = doc && !doc.trashed ? roleFor(doc, me.id) : null;
        if (!role) return ack({ ok: false, message: 'Document not found or access denied' });

        socket.join(docId);
        joined.add(docId);
        socket.data.roles.set(docId, role);
        if (!presence.has(docId)) presence.set(docId, new Map());
        presence.get(docId).set(socket.id, me);
        broadcastPresence(io, docId);
        ack({ ok: true, role });
      } catch {
        ack({ ok: false, message: 'Invalid document id' });
      }
    });

    socket.on('doc:leave', ({ docId } = {}) => {
      if (joined.delete(docId)) leaveDoc(io, socket, docId);
    });

    socket.on('doc:change', ({ docId, title, content } = {}) => {
      const role = socket.data.roles.get(docId);
      if (!role || role === 'viewer') return;
      if (typeof content !== 'string' || content.length > MAX_CONTENT) return;

      const next = { ...(pending.get(docId) || {}), content };
      if (typeof title === 'string') next.title = title.trim().slice(0, 200) || 'Untitled document';
      pending.set(docId, next);

      // Relay to everyone else in the room (sender is excluded to avoid echo).
      socket.to(docId).emit('doc:update', { docId, title: next.title, content, by: me });
      queueSave(io, docId, me.id);
    });

    socket.on('disconnect', () => {
      for (const docId of joined) leaveDoc(io, socket, docId);
    });
  });
};
