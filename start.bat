@echo off
set "PATH=C:\Users\ACER\node-v20;%PATH%"
cd /d "C:\Users\ACER\.gemini\antigravity\scratch\vaani-ai"
echo ===================================================
echo 👑  Starting Vaani • Imperial Edition (Voice AI)
echo 🚀  Made by Piyush • NIAT 1st Year Student
echo ===================================================
start "" http://localhost:3001
npx tsx server/server.ts
pause
