# AI Interview Report Generator

An AI-powered full-stack platform that analyzes a candidate's resume and a target job description to generate a personalized interview preparation strategy — including likely technical & behavioral questions, a match score, skill gap analysis, a day-wise preparation roadmap, and a tailored, ATS-friendly resume PDF.

## Features

- 🔐 **Secure Authentication** — JWT-based login/register with token blacklisting on logout
- 📄 **Resume Parsing** — Upload a PDF resume or provide a quick self-description
- 🤖 **AI-Powered Analysis** — Google Gemini API generates:
  - Match score (0–100%) against the target job description
  - Technical interview questions with intention & model answers
  - Behavioral interview questions with intention & model answers
  - Skill gap analysis with severity levels (low / medium / high)
  - A day-wise preparation roadmap
- 📥 **Tailored Resume PDF** — AI generates and exports a job-tailored, ATS-friendly resume as a downloadable PDF
- 📚 **Interview History** — View, revisit, and delete previously generated interview plans
- 🎨 **Modern UI** — Responsive, dark-themed interface built with React

## Tech Stack

**Frontend**
- React (Vite)
- React Router
- SCSS
- Axios

**Backend**
- Node.js + Express.js
- MongoDB + Mongoose
- JWT Authentication
- Multer (file uploads)
- pdf-parse (resume text extraction)
- Puppeteer (PDF generation)

**AI**
- Google Gemini API (`@google/genai`)
- Zod (schema validation for structured AI output)

## Project Structure

```
GENAI/
├── Backend/
│   └── src/
│       ├── config/         # Database connection
│       ├── controllers/    # Route handlers (auth, interview)
│       ├── middlewares/    # Auth & file upload middleware
│       ├── models/         # Mongoose schemas
│       ├── routes/         # API routes
│       └── services/       # Gemini AI service
└── Frontend/
    └── src/
        └── features/
            ├── auth/        # Login, Register, Auth context
            └── interview/   # Home (create plan), Interview (results)
```

## Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB (local or Atlas)
- A Google Gemini API key

### Backend Setup

```bash
cd Backend
npm install
```

Create a `.env` file in `Backend/`:
```
PORT=3000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GOOGLE_GENAI_API_KEY=your_gemini_api_key
```

Run the server:
```bash
npm run dev
```

### Frontend Setup

```bash
cd Frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5173`, with the API running at `http://localhost:3000`.

## API Endpoints

| Method | Endpoint                        | Description                          |
|--------|----------------------------------|---------------------------------------|
| POST   | `/api/auth/register`             | Register a new user                   |
| POST   | `/api/auth/login`                 | Login and receive auth cookie         |
| GET    | `/api/auth/get-me`                | Get current logged-in user            |
| GET    | `/api/auth/logout`                | Logout and blacklist token            |
| POST   | `/api/interview/`                 | Generate a new interview report       |
| GET    | `/api/interview/`                 | Get all interview reports of the user |
| GET    | `/api/interview/report/:id`       | Get a specific interview report       |
| DELETE | `/api/interview/:id`              | Delete an interview report            |
| POST   | `/api/interview/resume/pdf/:id`   | Generate & download tailored resume   |



## Author

**Ruchi Sharma**
- Final-year B.Tech CSE (AI & Data Science) student
- [www.linkedin.com/in/ruchi-sharma-dev](#) · [https://github.com/ruchisharmaku-debug](#)

## License

This project is open source and available for learning purposes.
