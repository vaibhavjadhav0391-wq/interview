<div align="center">

# 🚀 NextRound

### *AI-Powered Placement & Interview Preparation Platform*

Practice smarter with AI-driven mock interviews, live text interviews, resume ATS scoring, personalized roadmaps, and real-time placement analytics for students, colleges, and placement teams.

![License](https://img.shields.io/badge/License-MIT-blue.svg)
![Python](https://img.shields.io/badge/Python-3.11+-yellow)
![React](https://img.shields.io/badge/React-19-blue)
![Flask](https://img.shields.io/badge/Flask-Backend-black)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green)
![Status](https://img.shields.io/badge/Status-Active-success)

**[🌐 Live App](https://nextround-frontend.onrender.com)** · **[⚙️ Backend API](https://nextround-backend-9tgj.onrender.com)** · **[📦 Repository](https://github.com/vaibhavjadhav0391-wq/interview)**

</div>

---

## 🌐 Live Demo

| | |
|---|---|
| 🎯 **Live App** | [nextround-frontend.onrender.com](https://nextround-frontend.onrender.com) |
| ⚙️ **Backend API** | [nextround-backend-9tgj.onrender.com](https://nextround-backend-9tgj.onrender.com) |
| 📦 **Repository** | [github.com/vaibhavjadhav0391-wq/interview](https://github.com/vaibhavjadhav0391-wq/interview) |

---

## 📖 About

Preparing for placements usually means juggling multiple tools — one for mock interviews, one for resumes, one for progress tracking, and another for college coordination.

**NextRound** brings everything together in one clean, multi-tenant platform with dedicated portals for **Students**, **Organization Admins**, and **Super Admins**.

---

## ✨ Features

### 👨‍🎓 Student Portal

- 🤖 **AI Mock Interviews (Ava)** — Dynamic, resume-aware or topic-based questions with instant structured feedback and rubric scoring.
- 💬 **Live Text Interview Rooms** — Real-time chat + shared notes interview rooms with post-interview reports.
- 📄 **Resume Analyzer & ATS Score** — Upload PDF/DOCX resumes and view ATS compatibility scores directly on the dashboard.
- 🗺️ **Personalized Roadmap** — Guided preparation plan tailored to target role and timeline.
- 📊 **Analytics & History** — Score trend chart, role breakdown, and clickable `Mock N` history cards opening full Q&A reports.
- 🏆 **Achievements** — Server-validated milestones and badges synced with Supabase.
- ⏰ **Scheduled Interviews** — Receive targeted notifications with a live countdown timer that unlocks right when the interview starts.

### 🏫 Organization Admin Portal

- 👨‍🎓 **Student Management** — Add, manage, and track student progress across your organization.
- 🗓️ **Schedule AI Interviews** — Set title, topics/description, and start time; students get notified and see a live countdown.
- 📊 **Reports & Analytics** — View real-time student performance, averages, and exportable reports.
- 💬 **Feedback Hub** — Submit and review organization feedback.

### 👑 Super Admin Portal

- 🏢 **Organization Management** — Create, monitor, and manage multiple organizations (multi-tenant).
- 🎓 **Global Students Directory** — View and manage students across the platform.
- 👑 **Subscriptions & Payments** — Plans, coupons, Razorpay payment tracking, and invoice generation.
- 📈 **Analytics, Activity Logs & Data Integrity** — Real-time monitoring, notifications, and feedback management.

---

## 🏗 Architecture

```
                  React 19 + Vite 6
                        │
                  HTTPS REST API
                        │
                  Flask Backend (Gunicorn)
                        │
         ┌──────────────┼──────────────┐
         │              │              │
     Supabase     Google Gemini     Razorpay
   (PostgreSQL)        AI          (Billing)
```

---

## 🛠 Tech Stack

- **Frontend:** React 19, Vite 6, React Router 7, Axios, FontAwesome
- **Backend:** Python, Flask, Flask-CORS, Gunicorn, PyMuPDF, python-docx, openpyxl, Werkzeug
- **Database:** Supabase (PostgreSQL)
- **Authentication:** Email/Password + Google OAuth (GSI)
- **AI Engine:** Google Gemini (`google-generativeai`, `langchain-google-genai`)
- **Payments:** Razorpay
- **Deployment:** Render (Frontend & Backend auto-deploy from GitHub)

---

## 📂 Project Structure

```
NextRound
├── f_frontend/          # React 19 + Vite 6 frontend
│   ├── public/          # Static assets & icons
│   └── src/
│       ├── components/  # Student, Admin, SuperAdmin & shared UI components
│       ├── pages/       # Portal pages & containers
│       ├── services/    # API clients
│       └── config/      # Environment & API config
├── f_backend/           # Python Flask backend
│   ├── routes/          # API blueprints
│   ├── services/        # Business logic (AI, resume, email, billing, etc.)
│   ├── migrations/      # SQL migration scripts
│   ├── app.py           # Main Flask application
│   └── requirements.txt
├── render.yaml          # Render deployment config
└── README.md
```

---

## 🚀 Getting Started

### Clone Repository

```bash
git clone https://github.com/vaibhavjadhav0391-wq/interview.git
cd interview
```

### Backend Setup

```bash
cd f_backend
pip install -r requirements.txt
python app.py
```

### Frontend Setup

```bash
cd f_frontend
npm install
npm run dev
```

### Environment Variables

Create `f_backend/.env`:

```env
GEMINI_API_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_KEY=
GOOGLE_CLIENT_ID=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
JWT_SECRET_KEY=
FRONTEND_URL=
```

Create `f_frontend/.env`:

```env
VITE_BACKEND_URL=
VITE_GOOGLE_CLIENT_ID=
```

---

## 📜 License

This project is licensed under the MIT License.

---

<div align="center">

**Built with ❤️ for NextRound.**

</div>
