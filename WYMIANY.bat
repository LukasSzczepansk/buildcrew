@echo off
cd /d "%~dp0"
if not exist node_modules (call npm ci || goto fail)
node scripts/setup-testuj.mjs || goto fail
echo Gotowe. Uruchom npm run dev.
pause
exit /b 0
:fail
echo Blad instalacji. Sprawdz Node.js i DATABASE_URL w .env.local.
pause
exit /b 1
