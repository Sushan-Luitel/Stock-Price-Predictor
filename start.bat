start cmd /k "cd /d %~dp0 && venv\Scripts\activate && python backend/app.py"
start cmd /k "cd /d %~dp0 && node server.js"
start cmd /k "cd /d %~dp0 && npm run dev"