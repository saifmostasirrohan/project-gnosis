# Gnosis — AI Research Assistant

Gnosis is a full-stack, AI-powered academic research assistant that lets you upload research paper PDFs, instantly generate plain-English summaries, chat interactively with any paper's content, and compare two papers side-by-side — all through a beautiful glassmorphic dark-mode interface.

![Built with React](https://img.shields.io/badge/Frontend-React-61DAFB?logo=react)
![Node.js Backend](https://img.shields.io/badge/Backend-Node.js-339933?logo=nodedotjs)
![Gemini AI](https://img.shields.io/badge/AI-Gemini_API-4285F4?logo=google)
![Firebase](https://img.shields.io/badge/Auth-Firebase-FFCA28?logo=firebase)

## Features

- **PDF Summarization** — Upload any research paper and get a structured AI summary (Overview, Methodology, Key Findings).
- **Chat with Paper** — Ask follow-up questions about the paper in a conversational interface. The AI answers based only on the paper's content.
- **Paper Comparison** — Upload two papers and get an AI-generated comparison highlighting similarities, differences, and conflicting findings.
- **User Accounts** — Sign up / log in with email & password via Firebase Authentication.
- **Personal Library** — Save your favorite summaries to a cloud-hosted Firestore database and access them anytime.
- **Premium UI** — Glassmorphic dark-mode design with smooth animations, gradient accents, and responsive layout.

## Tech Stack

| Layer      | Technology                                         |
| ---------- | -------------------------------------------------- |
| Frontend   | React (Vite), CSS3 (Glassmorphism)                 |
| Backend    | Node.js, Express                                   |
| AI Engine  | Google Gemini API (`gemini-2.5-flash-lite`)        |
| Auth & DB  | Firebase Authentication, Cloud Firestore           |
| PDF Parser | `pdf-parse`                                        |

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- A [Google Gemini API Key](https://aistudio.google.com/app/apikey)
- A [Firebase Project](https://console.firebase.google.com/) with Authentication & Firestore enabled

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/project-gnosis.git
cd project-gnosis
```

### 2. Set up the Backend
```bash
cd backend
npm install
```
Create a `.env` file in the `backend/` folder:
```
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Set up the Frontend
```bash
cd ../frontend
npm install
```

### 4. Run the app
Open **two terminals**:

**Terminal 1 — Backend:**
```bash
cd backend
node index.js
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

Open your browser to `http://localhost:5173` and start researching!

## Project Structure
```
Project Gnosis/
├── backend/
│   ├── index.js          # Express server (PDF parsing, Gemini AI, comparison)
│   ├── package.json
│   └── .env              # API keys (not committed)
├── frontend/
│   ├── src/
│   │   ├── App.jsx       # Main React application
│   │   ├── firebase.js   # Firebase configuration
│   │   └── index.css     # Premium glassmorphic design system
│   └── package.json
├── .gitignore
└── README.md
```

## License

This project is open source and available under the [MIT License](LICENSE).
