# 💜 Vibely – Social Media Platform

Vibely is a full-stack social media application where users can connect, share their moments, interact with posts, and discover new people.

Built using **Django REST Framework** and **React**, Vibely provides an interactive social networking experience with a modern interface.

## ✨ Features

- 🔐 User registration and JWT authentication
- 👤 User profiles with profile pictures and bios
- 🤝 Follow and unfollow users
- 🔒 Private accounts and follow requests
- 🚫 Block and unblock users
- 📝 Create, edit, and delete posts
- ❤️ Like and comment on posts
- 🖼️ Image uploads
- 📖 Stories with 24-hour expiry
- 🔔 Real-time notifications
- 🔍 Search users
- 🌎 Explore posts
- ⚙️ Account and privacy settings
- 🔔 Customizable notification preferences

## 🛠️ Technologies Used

### Frontend
- React
- Vite
- JavaScript
- CSS
- Axios
- Framer Motion
- Lucide React

### Backend
- Python
- Django
- Django REST Framework
- Simple JWT
- Django Channels
- Pillow

### Database
- SQLite

### Tools
- Visual Studio Code
- Git
- GitHub
- npm

## 📁 Project Structure

```text
social_media_platform/
│
├── backend/
│   ├── config/
│   ├── users/
│   ├── posts/
│   ├── notifications/
│   ├── stories/
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── api/
│   │   ├── App.jsx
│   │   └── App.css
│   └── package.json
│
├── .gitignore
└── README.md
```

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/tammana-harika/Vibely.git
cd Vibely
```

### 2. Backend Setup

```bash
cd backend
python -m venv ../venv
```

Activate the virtual environment on Windows:

```powershell
..\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the backend folder:

```env
DJANGO_SECRET_KEY=your_generated_secret_key
```

Run database migrations:

```bash
python manage.py migrate
```

Start the backend server:

```bash
python manage.py runserver
```

Backend runs at:

`http://127.0.0.1:8000/`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173/`

## 🔐 Environment Variables

The backend requires the following environment variable:

| Variable | Description |
|---|---|
| DJANGO_SECRET_KEY | Django application's secret key |

Never commit your `.env` file or expose secret credentials publicly.

## 🌱 Future Improvements

- Deployment to a cloud hosting platform
- Redis caching
- Infinite scrolling
- Improved recommendation system
- More advanced feed personalization

## 👩‍💻 Author

**Tammana Harika**

GitHub: [@tammana-harika](https://github.com/tammana-harika)

## 📄 License

This project is currently developed as a personal learning and portfolio project.