$ErrorActionPreference = "Stop"

Write-Host "Checking for Git..." -ForegroundColor Cyan
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Error "Git is not installed or not in your PATH. Please install Git from https://git-scm.com/downloads and restart your terminal."
    exit 1
}

Write-Host "Initializing Git repository..." -ForegroundColor Cyan
if (-not (Test-Path .git)) {
    git init
}

Write-Host "Adding files..." -ForegroundColor Cyan
git add .

Write-Host "Committing changes..." -ForegroundColor Cyan
try {
    git commit -m "Update audio merging logic and fix buffer issues"
} catch {
    Write-Host "Nothing to commit or commit failed (might be already up to date)." -ForegroundColor Yellow
}

Write-Host "Configuring remote..." -ForegroundColor Cyan
$remoteUrl = "https://github.com/VuongDang1996/TextToSpeech"
$remotes = git remote
if ($remotes -contains "origin") {
    git remote set-url origin $remoteUrl
} else {
    git remote add origin $remoteUrl
}

Write-Host "Renaming branch to main..." -ForegroundColor Cyan
git branch -M main

Write-Host "Pushing to GitHub..." -ForegroundColor Cyan
Write-Host "Note: A browser window or login prompt may appear to authenticate with GitHub." -ForegroundColor Yellow
git push -u origin main

Write-Host "Done! Your code is now on GitHub." -ForegroundColor Green
