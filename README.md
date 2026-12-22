<h1 align="center">📝 Docs Clone</h1>

<p align="center">
  A real-time, Google Docs–style collaborative document editor built with the MERN stack.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Mongoose-880000?style=for-the-badge&logo=mongoose&logoColor=white" alt="Mongoose" />
  <img src="https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socketdotio&logoColor=white" alt="Socket.IO" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/React_Router-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white" alt="React Router" />
  <img src="https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white" alt="JWT" />
  <img src="https://img.shields.io/badge/bcrypt-003A70?style=for-the-badge&logo=letsencrypt&logoColor=white" alt="bcrypt" />
</p>

---

## 📸 Screenshots

### 1. Login

![Login page](/screenshots/01-login.png)

### 2. Register

![Register page](/screenshots/02-register.png)

### 3. Dashboard: My documents

![Dashboard, my documents](/screenshots/03-dashboard-my-documents.png)

### 4. Dashboard: Shared with me

![Dashboard, shared with me](/screenshots/04-dashboard-shared.png)

### 5. Dashboard: Starred

![Dashboard, starred](/screenshots/05-dashboard-starred.png)

### 6. Dashboard: Trash

![Dashboard, trash](/screenshots/06-dashboard-trash.png)

### 7. Editor

![Document editor](/screenshots/07-editor.png)

### 8. Share modal

![Share modal](/screenshots/08-share-modal.png)

---

## ✨ Features

**Authentication**

- Register and log in with email and password
- Passwords hashed with bcrypt, never returned by the API
- JWT sessions (7-day expiry) with protected routes and authenticated WebSockets

**Documents**

- Create, rename, and autosave documents
- Star documents for quick access
- Move to trash, restore, or delete forever
- Search by title across your documents

**Rich text editor**

- Headings (H1–H3), bold, italic, underline, strikethrough
- Text alignment, bulleted and numbered lists, quotes, dividers
- Insert and clear links, undo and redo, live word count

**Real-time collaboration**

- Live sync of edits over Socket.IO
- Presence avatars for everyone currently in a document
- Caret position is preserved when remote edits arrive
- Debounced persistence keeps database writes efficient

**Sharing and permissions**

- Invite collaborators by email as **editor** or **viewer**
- Change roles or remove access at any time
- Copy a shareable link
- Permissions enforced on both REST and socket channels

**Export**

- Download as `.html` or `.txt`
- Print or save as PDF with print-optimised styling

**Developer experience**

- Seed script with demo users and documents
- Monorepo layout with one-command install and dev scripts

---

## 🛠 Tech Stack

| Layer          | Technology                         | Purpose                              |
| -------------- | ---------------------------------- | ------------------------------------ |
| **Database**   | MongoDB, Mongoose                  | Users and documents storage          |
| **Backend**    | Node.js, Express 5                 | REST API                             |
| **Auth**       | JSON Web Tokens, bcryptjs          | Stateless sessions, password hashing |
| **Realtime**   | Socket.IO                          | Live sync, presence, debounced saves |
| **Frontend**   | React 18, Vite                     | Single-page application              |
| **Routing**    | React Router v6                    | Client-side navigation               |
| **Icons**      | Lucide React                       | UI iconography                       |
| **Typography** | Inter, Merriweather (Google Fonts) | Interface and document typefaces     |

---

## 🏗 Architecture

```
┌────────────────────┐       REST (JWT)        ┌──────────────────────┐        ┌───────────┐
│   React + Vite     │ ──────────────────────▶ │   Express 5 API      │ ─────▶ │  MongoDB  │
│                    │                         │                      │        │           │
│  Dashboard         │ ◀── Socket.IO (JWT) ──▶ │  Socket.IO server    │        └───────────┘
│  Editor (live)     │   doc:join / doc:change │  Rooms, presence,    │
│  Share modal       │   doc:update / presence │  debounced saves     │
└────────────────────┘                         └──────────────────────┘
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- [MongoDB](https://www.mongodb.com/try/download/community) running locally, or a MongoDB Atlas connection string

### 1. Clone and install

```bash
git clone https://github.com/ajinkya029/docs-clone-meern.git
cd docs-clone-mern
npm run install:all
```

### 2. Configure the environment

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/docs-clone
JWT_SECRET=replace-with-a-long-random-string
CLIENT_URL=http://localhost:5173
```

### 3. Seed the database

```bash
npm run seed
```

### 4. Run the app

Open two terminals:

```bash
npm run dev:server   # API and Socket.IO on http://localhost:5000
npm run dev:client   # Web app on http://localhost:5173
```

Visit **http://localhost:5173** and sign in as a demo user.

### 🔑 Demo accounts

All demo accounts use the password `password123`.

| Email               | Role in seed data                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------- |
| `alice@example.com` | Owns _Q1 Product Roadmap_ and _Old Draft_; editor on _Team Meeting Notes_                |
| `bob@example.com`   | Owns _Team Meeting Notes_; editor on _Q1 Product Roadmap_; viewer on _Design Brainstorm_ |
| `carol@example.com` | Owns _Design Brainstorm_; viewer on _Q1 Product Roadmap_                                 |

> **Tip:** To see live collaboration, sign in as Alice in one browser window and as Bob in a private/incognito window, then open _Q1 Product Roadmap_ in both.

---

## 📜 Available Scripts

| Command               | Description                             |
| --------------------- | --------------------------------------- |
| `npm run install:all` | Installs server and client dependencies |
| `npm run dev:server`  | Starts the API with auto-reload         |
| `npm run dev:client`  | Starts the Vite dev server              |
| `npm run seed`        | Resets and seeds users and documents    |

Inside `client/`, `npm run build` creates a production bundle in `client/dist`.

---

## 🗂 Project Structure

```
docs-clone-mern/
├── package.json                  # Root scripts
├── server/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── index.js              # Express and Socket.IO bootstrap
│       ├── seed.js               # Database seed script
│       ├── socket.js             # Rooms, presence, live sync, debounced saves
│       ├── config/
│       │   └── db.js             # MongoDB connection
│       ├── middleware/
│       │   └── auth.js           # JWT signing and verification
│       ├── models/
│       │   ├── User.js
│       │   └── Document.js
│       ├── routes/
│       │   ├── auth.js           # Register, login, current user
│       │   └── documents.js      # Document CRUD, trash, sharing
│       └── utils/
│           └── access.js         # Role resolution and serialization
└── client/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx               # Routes and protected wrapper
        ├── api.js                # Fetch wrapper with auth header
        ├── utils.js              # Formatting helpers
        ├── index.css             # Design system and layout
        ├── context/
        │   └── AuthContext.jsx
        ├── components/
        │   └── ShareModal.jsx
        └── pages/
            ├── AuthPage.jsx      # Login and register
            ├── Dashboard.jsx     # Document listing and tabs
            └── Editor.jsx        # Rich text editor and live sync
```

---

## 🔌 API Reference

### Auth

| Method | Endpoint             | Description              | Auth |
| ------ | -------------------- | ------------------------ | ---- |
| POST   | `/api/auth/register` | Create an account        | No   |
| POST   | `/api/auth/login`    | Log in and receive a JWT | No   |
| GET    | `/api/auth/me`       | Get the current user     | Yes  |

### Documents

| Method | Endpoint                           | Description                                  | Who can call                                              |
| ------ | ---------------------------------- | -------------------------------------------- | --------------------------------------------------------- |
| GET    | `/api/documents?filter=&q=`        | List by `mine`, `shared`, `starred`, `trash` | Any signed-in                                             |
| POST   | `/api/documents`                   | Create a document                            | Any signed-in                                             |
| GET    | `/api/documents/:id`               | Get a document with content                  | Owner, editor, viewer                                     |
| PATCH  | `/api/documents/:id`               | Update title, content, or starred            | Title/content: owner, editor. Starred: anyone with access |
| DELETE | `/api/documents/:id`               | Move to trash                                | Owner                                                     |
| POST   | `/api/documents/:id/restore`       | Restore from trash                           | Owner                                                     |
| DELETE | `/api/documents/:id/permanent`     | Delete a trashed document forever            | Owner                                                     |
| POST   | `/api/documents/:id/share`         | Invite by email or change a role             | Owner                                                     |
| DELETE | `/api/documents/:id/share/:userId` | Remove a collaborator                        | Owner                                                     |

### Socket.IO events

| Direction       | Event        | Payload                         | Purpose                                 |
| --------------- | ------------ | ------------------------------- | --------------------------------------- |
| Client → Server | `doc:join`   | `{ docId }`                     | Join a document room (ack returns role) |
| Client → Server | `doc:leave`  | `{ docId }`                     | Leave a document room                   |
| Client → Server | `doc:change` | `{ docId, title, content }`     | Send the latest title and content       |
| Server → Client | `doc:update` | `{ docId, title, content, by }` | Broadcast changes to other editors      |
| Server → Client | `presence`   | `{ docId, users }`              | Update the list of active users         |
| Server → Client | `doc:saved`  | `{ docId, at }`                 | Confirm changes were persisted          |

---

## 🔐 Permissions

| Action                                 | Owner | Editor | Viewer |
| -------------------------------------- | :---: | :----: | :----: |
| Read document                          |  ✅   |   ✅   |   ✅   |
| Edit content and title                 |  ✅   |   ✅   |   ❌   |
| Star or unstar                         |  ✅   |   ✅   |   ✅   |
| Invite and change roles                |  ✅   |   ❌   |   ❌   |
| Move to trash, restore, delete forever |  ✅   |   ❌   |   ❌   |
| See live presence                      |  ✅   |   ✅   |   ✅   |

---

## ⚠️ Known Limitations

- **Sync model:** Live sync is last-write-wins on the full document HTML, debounced to reduce traffic. Two people typing in the same sentence at the same moment can overwrite each other's characters. For character-level merging, replace the sync layer with [Yjs](https://github.com/yjs/yjs) or [Automerge](https://automerge.org/).
- **Not yet implemented:** comments, version history, image uploads, tables, folders, and offline editing.
- **Production hardening:** add rate limiting, HTTPS, and a strong `JWT_SECRET`. Set `VITE_API_URL` and `VITE_SOCKET_URL` if the API is hosted on another origin.

---

## Future Improvements

- Character-level collaboration with Yjs
- Comments and suggestion mode
- Version history with restore
- Image and table support
- Folders and drag-and-drop organisation
- Docker Compose setup
- Automated tests (Jest and Supertest, Playwright for E2E)

---

## 🤝 Contributing

Contributions are welcome.

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push the branch: `git push origin feature/your-feature`
5. Open a pull request

---

## 📄 License

Released under the [MIT License](LICENSE).

---

## 👨‍💻 Author

**Ajinkya Dhatrak**

GitHub: [@ajinkya029](https://github.com/ajinkya029)

---

⭐ If you find this project useful, consider giving it a star!
