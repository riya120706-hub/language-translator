# 🌍 LinguaTranslate - Full-Stack Language Translation Web Application

**LinguaTranslate** is a production-style, responsive, full-stack **Language Translation Web Application** built with Python, Flask, SQLite, SQLAlchemy, Flask-Login, Font Awesome, and Vanilla JavaScript. It integrates with the live **MyMemory Translation API** to provide fast, accurate translations across 21 global languages with user authentication, translation history, text-to-speech audio, dark/light themes, and full profile management.

---

## 🚀 Key Features

* **🌐 21+ Supported Languages**: English, Hindi, Telugu, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Urdu, French, German, Spanish, Italian, Portuguese, Japanese, Korean, Chinese, Arabic, Russian.
* **⚡ Live Real-Time Translation**: Direct integration with MyMemory API without dummy responses or hardcoded text.
* **🔐 Secure Authentication**: Werkzeug password hashing, secure session management, protected routes with Flask-Login.
* **📊 SaaS Dashboard**: User statistics (total translations, unique languages used, today's translations) and quick activity feed.
* **🔊 Text-to-Speech (TTS)**: Native browser Web Speech API synthesis with target language accent support and customizable speech rates.
* **📋 One-Click Clipboard Copy**: Instant copying of translated output with visual status feedback.
* **📚 Translation History**: Search history by text, filter by target language, sort by date, delete single items, or clear all history with modal confirmation.
* **👤 Profile Management**: Update personal info, change password, or permanently delete account.
* **🌙 Dark / Light Mode**: Dynamic CSS theme switcher with `localStorage` persistence across page reloads.
* **📱 Responsive Design**: Touch-friendly UI, collapsible sidebar hamburger menu for mobile devices, vertical panel stacking.

---

## 🛠️ Technology Stack

* **Frontend**: HTML5, CSS3 (Modern Flexbox/Grid, CSS Custom Properties), Vanilla JavaScript (ES6+), Font Awesome 6.5.1
* **Backend**: Python 3.x, Flask 3.0.2
* **Database**: SQLite3, Flask-SQLAlchemy (ORM)
* **Authentication**: Flask-Login, Werkzeug Security (`generate_password_hash`, `check_password_hash`)
* **API Integration**: MyMemory Translation API (`requests`)
* **Text-to-Speech**: Web Speech API (`window.speechSynthesis`)

---

## 📁 Project Structure

```text
language-translator/
│
├── app.py                  # Flask application routes, auth logic & API controllers
├── config.py               # Application configuration & environment settings
├── models.py               # SQLAlchemy ORM models (User & Translation)
├── requirements.txt        # Python package dependencies
├── README.md               # Documentation and setup guide
├── .env.example            # Environment variables template
├── .gitignore              # Git ignore rules
│
├── instance/
│   └── database.db         # SQLite database file (auto-created)
│
├── templates/
│   ├── base.html           # Main layout with header, sidebar, toast system & dark theme script
│   ├── index.html          # Public Landing Page
│   ├── login.html          # User Login Page
│   ├── register.html       # User Registration Page
│   ├── forgot_password.html# Forgot Password Page
│   ├── dashboard.html      # Protected User SaaS Dashboard
│   ├── translate.html      # 2-Panel Live Translation Page
│   ├── history.html        # Translation History with search, filter & delete
│   ├── profile.html        # Account profile, password change & account deletion
│   └── settings.html       # Dark/Light theme and TTS speech preferences
│
└── static/
    ├── css/
    │   └── style.css       # Complete CSS design system with CSS custom properties
    ├── js/
    │   ├── main.js         # Theme toggle, mobile sidebar, toast notification system
    │   ├── translator.js   # Real-time AJAX translation, character count, language swap, TTS & copy
    │   ├── history.js      # History fetching, search, filter, sorting, single & bulk delete
    │   └── auth.js         # Password visibility toggles & client-side form validation
    └── images/             # Static visual assets
```

---

## ⚙️ Installation & Setup Guide

### 1. Prerequisites
- Python 3.8+ installed on your system.

### 2. Create Virtual Environment
Open your terminal inside the `language-translator` project directory:

```bash
python -m venv venv
```

Activate the virtual environment:
- **Windows (PowerShell)**:
  ```powershell
  .\venv\Scripts\Activate.ps1
  ```
- **Windows (Command Prompt)**:
  ```cmd
  venv\Scripts\activate.bat
  ```
- **Linux / macOS**:
  ```bash
  source venv/bin/activate
  ```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables (Optional)
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
*(MyMemory API is free and does not require an API key by default. You can set `SECRET_KEY` in `.env` if desired.)*

---

## 🚀 Running the Application

Run the Flask server:
```bash
python app.py
```

Open your browser and navigate to:
```text
http://127.0.0.1:5000/
```

---

## 📑 API Endpoints Documentation

| Method | Endpoint | Description | Protected |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public Landing Page | No |
| `GET / POST` | `/register` | User Registration Form & Submission | No |
| `GET / POST` | `/login` | User Login Form & Session Creation | No |
| `GET` | `/logout` | User Session Destruction | Yes |
| `GET` | `/dashboard` | SaaS User Dashboard | Yes |
| `GET` | `/translate` | Main 2-Panel Translator Page | Yes |
| `POST` | `/translate` | Triggers MyMemory API & Saves Translation | Yes |
| `GET` | `/history` | History Page View | Yes |
| `GET` | `/api/history` | Returns User's Translation History JSON | Yes |
| `DELETE` | `/api/history/<id>` | Deletes specific translation record | Yes |
| `POST` | `/api/history/clear` | Clears all translations for logged-in user | Yes |
| `GET / POST` | `/profile` | Profile info update & password change | Yes |
| `POST` | `/profile/delete-account`| Deletes user account and associated translations | Yes |

---

## 🔒 Security & Architecture Explanations

1. **Authentication System**:
   - Uses `Flask-Login` for session management.
   - User passwords are raw hashed with `werkzeug.security.generate_password_hash` prior to database storage.
   - Anti-cache HTTP response headers (`Cache-Control: no-store`) are automatically injected on all responses to prevent browser back-button navigation to protected pages after logout.

2. **Database Structure**:
   - SQLite ORM database managed via `Flask-SQLAlchemy`.
   - `User` table holds account information.
   - `Translation` table holds translation queries, linked to `users.id` via foreign key with `CASCADE` delete enabled.
   - Database queries are strictly scoped to `current_user.id` so users can only view and manage their own data.

3. **Translation API Integration**:
   - Real-time HTTP GET requests dispatched from Flask backend to `https://api.mymemory.translated.net/get`.
   - Frontend passes text via AJAX `POST /translate`, ensuring API requests and API keys are handled securely on the server side.

---

## 📄 License
This project is open-source and free for educational and personal use.
