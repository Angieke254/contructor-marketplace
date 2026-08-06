@echo off
REM Runs the full local setup: clean install, generate prisma, push schema, seed.
REM Then starts the Next.js dev server.
REM
REM Prereqs: Docker Postgres is running on localhost:5432 with database
REM   "contractor_marketplace" already created.
REM
REM Usage: double-click run-local.bat in Windows Explorer, or run from cmd:
REM   run-local.bat

echo === Step 1/4: Clean install ===
if exist node_modules rmdir /s /q node_modules
if exist .next rmdir /s /q .next
if exist package-lock.json del /q package-lock.json
call npm install
if errorlevel 1 goto :fail

echo.
echo === Step 2/4: Generate Prisma client ===
call npx prisma generate
if errorlevel 1 goto :fail

echo.
echo === Step 3/4: Push schema to Postgres ===
call npx prisma db push
if errorlevel 1 goto :fail

echo.
echo === Step 4/4: Seed demo users ===
call npm run db:seed
if errorlevel 1 goto :fail

echo.
echo === Setup complete. Demo accounts: ===
echo   client@demo.com / password123
echo   contractor@demo.com / password123
echo   admin@demo.com / password123
echo.
echo === Starting dev server at http://localhost:3000 ===
echo === Press Ctrl+C to stop ===
call npm run dev
goto :eof

:fail
echo.
echo === Setup failed. Scroll up for the error. ===
exit /b 1
