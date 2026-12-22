// Normalises populated docs and raw ObjectIds into comparable strings.
export const idOf = (v) => String(v?._id ?? v);

export const roleFor = (doc, userId) => {
  const uid = String(userId);
  if (idOf(doc.owner) === uid) return 'owner';
  const collab = doc.collaborators.find((c) => idOf(c.user) === uid);
  return collab ? collab.role : null;
};

export const publicUser = (u) =>
  u && u.name ? { id: idOf(u), name: u.name, email: u.email, color: u.color } : null;

export const serializeDoc = (doc, uid, { withContent = true } = {}) => ({
  id: idOf(doc),
  title: doc.title,
  ...(withContent ? { content: doc.content } : {}),
  owner: publicUser(doc.owner),
  collaborators: doc.collaborators
    .map((c) => ({ user: publicUser(c.user), role: c.role }))
    .filter((c) => c.user),
  starred: doc.starred.some((s) => idOf(s) === String(uid)),
  trashed: doc.trashed,
  role: roleFor(doc, uid),
  lastEditedBy: publicUser(doc.lastEditedBy),
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});
