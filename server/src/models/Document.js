import mongoose from 'mongoose';

const collaboratorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['viewer', 'editor'], default: 'editor' },
  },
  { _id: false }
);

const documentSchema = new mongoose.Schema(
  {
    title: { type: String, default: 'Untitled document', maxlength: 200 },
    content: { type: String, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    collaborators: { type: [collaboratorSchema], default: [] },
    starred: { type: [mongoose.Schema.Types.ObjectId], default: [] },
    trashed: { type: Boolean, default: false },
    lastEditedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

documentSchema.index({ 'collaborators.user': 1 });

export default mongoose.model('Document', documentSchema);
