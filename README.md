# ✉️ ColdMail.AI — Next-Gen Professional Cold Email Generator

> Generate personalized, high-converting cold emails for top tech companies in seconds. Powered by Google Gemini AI & Intelligent Template Rotation.

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Gemini AI](https://img.shields.io/badge/Google%20Gemini-8E75B5?style=flat&logo=googlegemini&logoColor=white)

---

## ✨ Features

- 🧠 **Dual Generation Engines**:
  - **Google Gemini 1.5 Flash AI Engine**: Generates unique, non-repetitive cold emails with 5 structural formats (`Classic`, `Hook-First`, `Achievement-Led`, `Question-Opener`, `Story-Opener`).
  - **Offline Fallback Engine**: Generates high-converting emails even without an API key using 50+ localized variations.
- 👁️ **Interactive Doodle Mascot**: Eye-tracking vector mascot that dynamically follows your mouse cursor across the screen.
- ⌨️ **3D Animated Keyboard**: Dynamic background keyboard lighting up with typing animations.
- 🏷️ **Quick Selection Pills & Autocomplete**: One-tap quick selection pills for Degrees, Specializations, and Job Titles alongside smart search autocomplete.
- 📊 **Email Quality Meter & Badge**: Live quality analysis evaluating personal hooks, metrics, and call-to-actions.
- 📧 **Live Subject Line Preview**: Instant subject line generator that previews how your email looks in recipient inboxes.
- 📋 **One-Click Copy & Mailto Export**: Easily copy the body, subject line, or open directly in your mail client.
- 📱 **Responsive & Lightweight**: Zero build tools, 100% vanilla JavaScript, HTML5, and CSS3.

---

## 🚀 Supported Email Purposes

- 💼 **Full-Time Job Application**
- 🎓 **Internship Application**
- 🏛️ **Campus Placement Inquiry**
- 🤝 **Professional Networking**
- 💡 **Mentorship Request**
- 💻 **Freelance / Contract Project**
- 🔬 **Research Collaboration**

---

## 🛠️ Tech Stack

- **Frontend**: Vanilla HTML5, Custom CSS3 Variables & Animations, Vanilla JavaScript (ES6+).
- **Typography**: Google Fonts (*Outfit*, *Inter*, *Fira Code*).
- **AI Integration**: Google Gemini REST API (`gemini-1.5-flash`).

---

## 📁 Project Structure

```text
coldmail-web/
├── index.html        # Main App Interface & Form
├── mobile.html       # Optimized Mobile View
├── style.css         # Custom Design System, Animations & Micro-Interactions
├── app.js            # Dual AI Generation Engines & UI Controllers
├── config.js         # Optional Local Config & API Keys
├── hex-bg.png        # Theme Background Texture
└── README.md         # Project Documentation
```

---

## 📦 How to Run Locally

1. **Clone the repository**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/coldmail-ai.git
   cd coldmail-ai
   ```

2. **Run a local web server**:
   - Using Python:
     ```bash
     python -m http.server 9090
     ```
   - Using Node (`npx`):
     ```bash
     npx serve .
     ```

3. Open `http://localhost:9090` in your web browser!

---

## 🌐 How to Publish on GitHub Pages (Free Hosting)

1. Create a new repository on [GitHub](https://github.com/new) named `coldmail-ai`.
2. Push your files to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit - ColdMail.AI"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/coldmail-ai.git
   git push -u origin main
   ```
3. On GitHub, navigate to **Settings → Pages**.
4. Under **Build and deployment → Branch**, select `main` branch and `/ (root)` directory, then click **Save**.
5. Your live website link will be ready in ~60 seconds at:  
   `https://YOUR_USERNAME.github.io/coldmail-ai/`

---

## 📜 License

Distributed under the MIT License. Free for all students and job seekers!
