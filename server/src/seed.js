import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Document from './models/Document.js';

const PASSWORD = 'password123';

const run = async () => {
  await connectDB();
  console.log('Clearing existing users and documents...');
  await Promise.all([User.deleteMany({}), Document.deleteMany({})]);

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const [alice, bob, carol] = await User.create([
    { name: 'Alice Johnson', email: 'alice@example.com', passwordHash, color: '#4f46e5' },
    { name: 'Bob Smith', email: 'bob@example.com', passwordHash, color: '#db2777' },
    { name: 'Carol Davis', email: 'carol@example.com', passwordHash, color: '#059669' },
  ]);

  await Document.create([
    {
      title: 'Q1 Product Roadmap',
      owner: alice._id,
      lastEditedBy: alice._id,
      starred: [alice._id],
      collaborators: [
        { user: bob._id, role: 'editor' },
        { user: carol._id, role: 'viewer' },
      ],
      content: `
        <h1>Q1 Product Roadmap</h1>
        <p>This document outlines the priorities for the first quarter.</p>
        <h2>Goals</h2>
        <ul><li>Launch the collaborative editor beta</li><li>Improve onboarding completion by 20%</li><li>Ship mobile-friendly sharing</li></ul>
        <blockquote>Focus on what users can feel, not just what we can build.</blockquote>`,
    },
    {
      title: 'Team Meeting Notes',
      owner: bob._id,
      lastEditedBy: bob._id,
      collaborators: [{ user: alice._id, role: 'editor' }],
      content: `
        <h1>Weekly Sync</h1>
        <p><b>Attendees:</b> Alice, Bob, Carol</p>
        <ol><li>Review sprint velocity</li><li>Discuss release blockers</li><li>Plan the design review</li></ol>
        <p>Action items are tracked in the project board.</p>`,
    },
    {
      title: 'Design Brainstorm',
      owner: carol._id,
      lastEditedBy: carol._id,
      collaborators: [
        { user: alice._id, role: 'editor' },
        { user: bob._id, role: 'viewer' },
      ],
      content: `
        <h1>Design Brainstorm</h1>
        <p>Ideas for a calmer, more focused writing surface:</p>
        <ul><li>Generous margins and a paper-like canvas</li><li>Floating toolbar that stays out of the way</li><li>Subtle presence indicators for collaborators</li></ul>`,
    },
    {
      title: 'Old Draft (Archived)',
      owner: alice._id,
      lastEditedBy: alice._id,
      trashed: true,
      content: '<p>This draft was moved to the trash. You can restore it or delete it forever.</p>',
    },
  ]);

  console.log('\nSeed complete. Demo accounts (password for all: ' + PASSWORD + '):');
  console.log('  alice@example.com  (owner of 2 docs, editor on 1)');
  console.log('  bob@example.com');
  console.log('  carol@example.com');
  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error('Seeding failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
