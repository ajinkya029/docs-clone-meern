import { Router } from 'express';
import mongoose from 'mongoose';
import Document from '../models/Document.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { roleFor, serializeDoc } from '../utils/access.js';

const router = Router();
router.use(requireAuth);

const POPULATE = ['owner', 'collaborators.user', 'lastEditedBy'];
const DEFAULT_TITLE = 'Untitled document';
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cleanTitle = (t) => String(t || '').trim().slice(0, 200) || DEFAULT_TITLE;

// Loads a document the user can access (owner, editor or viewer). Trashed docs are owner-only.
const findAccessible = async (id, uid) => {
  if (!mongoose.isValidObjectId(id)) return null;
  const doc = await Document.findById(id).populate(POPULATE);
  if (!doc) return null;
  const role = roleFor(doc, uid);
  if (!role || (doc.trashed && role !== 'owner')) return null;
  return doc;
};

// Owner-only, unpopulated (for mutations).
const findOwned = (id, uid) =>
  mongoose.isValidObjectId(id) ? Document.findOne({ _id: id, owner: uid }) : null;

router.get('/', async (req, res) => {
  const uid = req.user.id;
  const filter = req.query.filter || 'mine';
  const q = String(req.query.q || '').trim();
  const access = { $or: [{ owner: uid }, { 'collaborators.user': uid }] };

  const filters = {
    mine: { owner: uid, trashed: false },
    shared: { owner: { $ne: uid }, 'collaborators.user': uid, trashed: false },
    starred: { ...access, starred: uid, trashed: false },
    trash: { owner: uid, trashed: true },
  };
  const query = filters[filter] || filters.mine;
  if (q) query.title = { $regex: escapeRegex(q), $options: 'i' };

  const docs = await Document.find(query)
    .select('-content')
    .populate(POPULATE)
    .sort({ updatedAt: -1 })
    .limit(200);

  res.json(docs.map((d) => serializeDoc(d, uid, { withContent: false })));
});

router.post('/', async (req, res) => {
  const uid = req.user.id;
  const doc = await Document.create({
    title: cleanTitle(req.body?.title),
    owner: uid,
    lastEditedBy: uid,
  });
  const populated = await doc.populate(POPULATE);
  res.status(201).json(serializeDoc(populated, uid));
});

router.get('/:id', async (req, res) => {
  const uid = req.user.id;
  const doc = await findAccessible(req.params.id, uid);
  if (!doc) return res.status(404).json({ message: 'Document not found or access denied' });
  res.json(serializeDoc(doc, uid));
});

router.patch('/:id', async (req, res) => {
  const uid = req.user.id;
  const doc = await findAccessible(req.params.id, uid);
  if (!doc) return res.status(404).json({ message: 'Document not found or access denied' });

  const role = roleFor(doc, uid);
  const { title, content, starred } = req.body || {};
  const $set = {};
  const ops = {};

  if (title !== undefined || typeof content === 'string') {
    if (role === 'viewer') return res.status(403).json({ message: 'You have view-only access' });
    if (title !== undefined) $set.title = cleanTitle(title);
    if (typeof content === 'string') $set.content = content;
    $set.lastEditedBy = uid;
  }
  if (typeof starred === 'boolean') ops[starred ? '$addToSet' : '$pull'] = { starred: uid };

  if (Object.keys($set).length || Object.keys(ops).length) {
    await Document.updateOne({ _id: doc._id }, { ...(Object.keys($set).length && { $set }), ...ops });
  }
  res.json(serializeDoc(await findAccessible(req.params.id, uid), uid));
});

// Moves a document to the trash (owner only).
router.delete('/:id', async (req, res) => {
  const doc = await findOwned(req.params.id, req.user.id);
  if (!doc) return res.status(404).json({ message: 'Document not found' });
  doc.trashed = true;
  await doc.save();
  res.json({ ok: true });
});

router.post('/:id/restore', async (req, res) => {
  const doc = await findOwned(req.params.id, req.user.id);
  if (!doc) return res.status(404).json({ message: 'Document not found' });
  doc.trashed = false;
  await doc.save();
  res.json(serializeDoc(await findAccessible(req.params.id, req.user.id), req.user.id));
});

// Permanently deletes a document that is already in the trash (owner only).
router.delete('/:id/permanent', async (req, res) => {
  const result = mongoose.isValidObjectId(req.params.id)
    ? await Document.deleteOne({ _id: req.params.id, owner: req.user.id, trashed: true })
    : { deletedCount: 0 };
  if (!result.deletedCount) return res.status(404).json({ message: 'Only trashed documents can be deleted forever' });
  res.json({ ok: true });
});

// Invite by email, or change an existing collaborator's role (owner only).
router.post('/:id/share', async (req, res) => {
  const uid = req.user.id;
  const doc = await findOwned(req.params.id, uid);
  if (!doc) return res.status(404).json({ message: 'Document not found' });

  const email = String(req.body?.email || '').trim().toLowerCase();
  const role = req.body?.role === 'viewer' ? 'viewer' : 'editor';
  const target = await User.findOne({ email });
  if (!target) return res.status(404).json({ message: 'No account exists with that email' });
  if (String(target._id) === uid) return res.status(400).json({ message: 'You already own this document' });

  const existing = doc.collaborators.find((c) => String(c.user) === String(target._id));
  if (existing) existing.role = role;
  else doc.collaborators.push({ user: target._id, role });
  await doc.save();

  res.json(serializeDoc(await findAccessible(req.params.id, uid), uid));
});

router.delete('/:id/share/:userId', async (req, res) => {
  const uid = req.user.id;
  const doc = await findOwned(req.params.id, uid);
  if (!doc) return res.status(404).json({ message: 'Document not found' });
  await Document.updateOne({ _id: doc._id }, { $pull: { collaborators: { user: req.params.userId } } });
  res.json(serializeDoc(await findAccessible(req.params.id, uid), uid));
});

export default router;
