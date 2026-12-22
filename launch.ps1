Write-Host "Starting StudyNova AI..." -ForegroundColor Magenta
Start-Process node -ArgumentList "server/index.js" -WindowStyle Hidden
Start-Process "http://localhost:3000"
pnpm run dev --port 3000
