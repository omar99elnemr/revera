# Reserva Deployment Instructions for AI Agent

**Domain:** `reserva.parkfood.com`  
**Target:** Windows Server with IIS  
**This guide is designed for automated AI agent deployment.**

---

## Pre-Deployment Checklist

Before starting, verify:
- [ ] Windows Server 2019/2022 with Administrator access
- [ ] Static IP address configured
- [ ] Internet access for downloading software
- [ ] DNS A record: `reserva.parkfood.com` → server public IP

---

## PHASE 1: Create Directory Structure

```powershell
# Run as Administrator
New-Item -ItemType Directory -Force -Path "C:\inetpub\reserva\api\logs"
New-Item -ItemType Directory -Force -Path "C:\inetpub\reserva\web"
New-Item -ItemType Directory -Force -Path "C:\Tools\win-acme"
New-Item -ItemType Directory -Force -Path "C:\Backups\reserva\db"
New-Item -ItemType Directory -Force -Path "C:\Backups\reserva\app"
New-Item -ItemType Directory -Force -Path "C:\Scripts"
New-Item -ItemType Directory -Force -Path "C:\repos\reserva"
```

---

## PHASE 2: Install Prerequisites

### 2.1 Install Visual C++ Redistributable
```powershell
# Download and install
Invoke-WebRequest -Uri "https://aka.ms/vs/17/release/vc_redist.x64.exe" -OutFile "C:\Tools\vc_redist.x64.exe"
Start-Process -FilePath "C:\Tools\vc_redist.x64.exe" -ArgumentList "/install /quiet /norestart" -Wait
```

### 2.2 Install PostgreSQL 16
```powershell
# Download PostgreSQL 16 installer
Invoke-WebRequest -Uri "https://get.enterprisedb.com/postgresql/postgresql-16.4-1-windows-x64.exe" -OutFile "C:\Tools\postgresql-16-installer.exe"

# Run installer (interactive - requires user input for password)
Start-Process -FilePath "C:\Tools\postgresql-16-installer.exe" -Wait
```

**IMPORTANT:** During PostgreSQL installation:
- Set superuser password (remember this!)
- Keep port as 5432
- Select all components

### 2.3 Create Database
```powershell
# After PostgreSQL is installed, create the database
# Replace YOUR_POSTGRES_PASSWORD with the password you set
$env:PGPASSWORD = "YOUR_POSTGRES_PASSWORD"
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -c "CREATE DATABASE reserva;"
```

### 2.4 Install .NET 9 Hosting Bundle
```powershell
# Download .NET 9 Hosting Bundle
Invoke-WebRequest -Uri "https://download.visualstudio.microsoft.com/download/pr/e1ae9d41-3faf-4755-ac27-b24e84f7bc5e/2c2c09e495174a8d8b95800d2cd41939/dotnet-hosting-9.0.0-win.exe" -OutFile "C:\Tools\dotnet-hosting-9.0.0-win.exe"

# Install silently
Start-Process -FilePath "C:\Tools\dotnet-hosting-9.0.0-win.exe" -ArgumentList "/install /quiet /norestart" -Wait

# Restart IIS
net stop was /y
net start w3svc
```

### 2.5 Verify .NET Installation
```powershell
dotnet --list-runtimes
# Should show Microsoft.AspNetCore.App 9.x.x
```

---

## PHASE 3: Install and Configure IIS

### 3.1 Install IIS Features
```powershell
# Install IIS with required features
Enable-WindowsOptionalFeature -Online -FeatureName IIS-WebServerRole -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-WebServer -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-CommonHttpFeatures -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-HttpErrors -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-ApplicationDevelopment -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-NetFxExtensibility45 -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-HealthAndDiagnostics -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-HttpLogging -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-Security -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-RequestFiltering -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-Performance -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-WebServerManagementTools -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-ManagementConsole -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-StaticContent -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-DefaultDocument -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-DirectoryBrowsing -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-WebSockets -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-ASPNET45 -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-ISAPIExtensions -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-ISAPIFilter -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-HttpCompressionStatic -All
Enable-WindowsOptionalFeature -Online -FeatureName IIS-HttpCompressionDynamic -All
```

### 3.2 Install URL Rewrite Module
```powershell
# Download URL Rewrite
Invoke-WebRequest -Uri "https://download.microsoft.com/download/1/2/8/128E2E22-C1B9-44A4-BE2A-5859ED1D4592/rewrite_amd64_en-US.msi" -OutFile "C:\Tools\rewrite_amd64.msi"

# Install
Start-Process -FilePath "msiexec.exe" -ArgumentList "/i C:\Tools\rewrite_amd64.msi /quiet /norestart" -Wait
```

### 3.3 Install Application Request Routing (ARR)
```powershell
# Download ARR
Invoke-WebRequest -Uri "https://download.microsoft.com/download/E/9/8/E9849D6A-020E-47E4-9FD0-A023E99B54EB/requestRouter_amd64.msi" -OutFile "C:\Tools\arr_amd64.msi"

# Install
Start-Process -FilePath "msiexec.exe" -ArgumentList "/i C:\Tools\arr_amd64.msi /quiet /norestart" -Wait
```

### 3.4 Enable ARR Proxy
```powershell
# Import WebAdministration module
Import-Module WebAdministration

# Enable proxy
Set-WebConfigurationProperty -pspath 'MACHINE/WEBROOT/APPHOST' -filter "system.webServer/proxy" -name "enabled" -value "True"
```

### 3.5 Restart IIS
```powershell
iisreset
```

---

## PHASE 4: Deploy Backend API

### 4.1 Copy API Files
The app source is in this directory. Publish and deploy:

```powershell
# Navigate to app directory (where this DEPLOY.md is located)
cd $PSScriptRoot

# If dotnet SDK is available, publish
cd backend
dotnet publish Reserva.API -c Release -o C:\inetpub\reserva\api

# If no SDK, copy pre-built files (if available in backend/publish)
# Copy-Item -Path "backend\publish\*" -Destination "C:\inetpub\reserva\api" -Recurse -Force
```

### 4.2 Create Production Configuration
```powershell
# Generate secure JWT key
$jwtKey = -join ((65..90) + (97..122) + (48..57) | Get-Random -Count 64 | ForEach-Object {[char]$_})
Write-Host "Generated JWT Key: $jwtKey"

# Create appsettings.Production.json
# IMPORTANT: Replace YOUR_POSTGRES_PASSWORD with actual password
$config = @"
{
  "Logging": {
    "LogLevel": {
      "Default": "Warning",
      "Microsoft.AspNetCore": "Warning",
      "Microsoft.EntityFrameworkCore": "Warning"
    }
  },
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=reserva;Username=postgres;Password=YOUR_POSTGRES_PASSWORD"
  },
  "Jwt": {
    "SecretKey": "$jwtKey",
    "Issuer": "reserva.parkfood.com",
    "Audience": "reserva.parkfood.com",
    "ExpiryMinutes": "15"
  },
  "Cors": {
    "Origins": [
      "https://reserva.parkfood.com",
      "http://reserva.parkfood.com"
    ]
  }
}
"@

$config | Out-File -FilePath "C:\inetpub\reserva\api\appsettings.Production.json" -Encoding UTF8
```

**⚠️ CRITICAL:** Edit `C:\inetpub\reserva\api\appsettings.Production.json` and replace `YOUR_POSTGRES_PASSWORD` with the actual PostgreSQL password!

### 4.3 Create API Application Pool
```powershell
Import-Module WebAdministration

# Create application pool
New-WebAppPool -Name "ReservaAPI"

# Configure pool
Set-ItemProperty -Path "IIS:\AppPools\ReservaAPI" -Name "managedRuntimeVersion" -Value ""
Set-ItemProperty -Path "IIS:\AppPools\ReservaAPI" -Name "startMode" -Value "AlwaysRunning"
Set-ItemProperty -Path "IIS:\AppPools\ReservaAPI" -Name "processModel.idleTimeout" -Value "00:00:00"
Set-ItemProperty -Path "IIS:\AppPools\ReservaAPI" -Name "processModel.loadUserProfile" -Value $true
```

### 4.4 Create API Website
```powershell
# Remove default site binding on port 80 if exists
# Get-WebBinding -Port 80 | Remove-WebBinding

# Create API site (internal only, port 5000)
New-Website -Name "ReservaAPI" -Port 5000 -PhysicalPath "C:\inetpub\reserva\api" -ApplicationPool "ReservaAPI"
```

### 4.5 Set Permissions
```powershell
icacls "C:\inetpub\reserva\api\logs" /grant "IIS AppPool\ReservaAPI:(OI)(CI)F"
```

### 4.6 Test API
```powershell
Start-Website -Name "ReservaAPI"
Start-Sleep -Seconds 5
Invoke-WebRequest -Uri "http://localhost:5000/api/auth/me" -Method GET -UseBasicParsing
# Should return 401 (expected without auth token)
```

---

## PHASE 5: Deploy Frontend

### 5.1 Build Frontend (if Node.js available)
```powershell
cd $PSScriptRoot\frontend
npm install
npm run build
Copy-Item -Path "dist\*" -Destination "C:\inetpub\reserva\web" -Recurse -Force
```

### 5.2 Or Copy Pre-built Frontend
```powershell
# If frontend is pre-built in frontend/dist
Copy-Item -Path "$PSScriptRoot\frontend\dist\*" -Destination "C:\inetpub\reserva\web" -Recurse -Force
```

### 5.3 Copy web.config
```powershell
Copy-Item -Path "$PSScriptRoot\frontend\web.config.production" -Destination "C:\inetpub\reserva\web\web.config" -Force
```

### 5.4 Create Frontend Application Pool
```powershell
New-WebAppPool -Name "ReservaWeb"
Set-ItemProperty -Path "IIS:\AppPools\ReservaWeb" -Name "managedRuntimeVersion" -Value ""
```

### 5.5 Create Frontend Website
```powershell
# Create site with HTTP binding (HTTPS added by win-acme later)
New-Website -Name "ReservaWeb" -Port 80 -HostHeader "reserva.parkfood.com" -PhysicalPath "C:\inetpub\reserva\web" -ApplicationPool "ReservaWeb"
```

---

## PHASE 6: Configure Firewall

```powershell
# Allow HTTP (needed for Let's Encrypt challenge)
New-NetFirewallRule -DisplayName "HTTP Inbound" -Direction Inbound -LocalPort 80 -Protocol TCP -Action Allow

# Allow HTTPS
New-NetFirewallRule -DisplayName "HTTPS Inbound" -Direction Inbound -LocalPort 443 -Protocol TCP -Action Allow

# Block external access to API port
New-NetFirewallRule -DisplayName "Block External API" -Direction Inbound -LocalPort 5000 -Protocol TCP -Action Block -RemoteAddress "Internet"
```

---

## PHASE 7: SSL Certificate (Let's Encrypt)

### 7.1 Download win-acme
```powershell
Invoke-WebRequest -Uri "https://github.com/win-acme/win-acme/releases/download/v2.2.9.1701/win-acme.v2.2.9.1701.x64.pluggable.zip" -OutFile "C:\Tools\win-acme.zip"
Expand-Archive -Path "C:\Tools\win-acme.zip" -DestinationPath "C:\Tools\win-acme" -Force
```

### 7.2 Run win-acme (Interactive)
```powershell
cd C:\Tools\win-acme
.\wacs.exe
```

**Follow these prompts:**
1. Choose: `N` (Create certificate with default settings)
2. Choose: `1` (Read bindings from IIS)
3. Select: `ReservaWeb`
4. Confirm domain: `reserva.parkfood.com`
5. Select installer: Default (IIS binding)
6. Enter email for renewal notifications
7. Accept terms: `Y`

**win-acme will:**
- ✅ Obtain SSL certificate
- ✅ Create HTTPS binding on port 443
- ✅ Schedule auto-renewal task

### 7.3 Verify Certificate
```powershell
# Check scheduled task
Get-ScheduledTask -TaskName "win-acme*"

# Test HTTPS
Start-Process "https://reserva.parkfood.com"
```

---

## PHASE 8: Copy Deployment Scripts

```powershell
Copy-Item -Path "$PSScriptRoot\scripts\*" -Destination "C:\Scripts" -Recurse -Force
```

---

## PHASE 9: Setup Scheduled Tasks

```powershell
# Run the setup script
powershell -ExecutionPolicy Bypass -File "C:\Scripts\setup-scheduled-tasks.ps1"
```

**⚠️ IMPORTANT:** Edit `C:\Scripts\backup-db.ps1` and set the `PGPASSWORD` environment variable or update the script with the PostgreSQL password.

---

## PHASE 10: Database Migration

```powershell
# The app auto-migrates on first run, but you can also run manually:
cd C:\inetpub\reserva\api
dotnet Reserva.API.dll --migrate
```

Or simply restart the API site - it will apply migrations on startup:
```powershell
Restart-WebAppPool -Name "ReservaAPI"
```

---

## PHASE 11: Verify Deployment

### 11.1 Check Services
```powershell
# Check IIS sites
Get-Website | Select Name, State, PhysicalPath

# Check app pools
Get-WebAppPoolState -Name "ReservaAPI"
Get-WebAppPoolState -Name "ReservaWeb"
```

### 11.2 Test Endpoints
```powershell
# Test frontend
Invoke-WebRequest -Uri "https://reserva.parkfood.com" -UseBasicParsing

# Test API through proxy
Invoke-WebRequest -Uri "https://reserva.parkfood.com/api/auth/me" -UseBasicParsing
```

### 11.3 Check Logs
```powershell
Get-Content "C:\inetpub\reserva\api\logs\stdout*.log" -Tail 50
```

---

## Default Credentials

| Service | Username | Password |
|---------|----------|----------|
| **Admin Login** | admin | Admin@123 |

**⚠️ CHANGE THE ADMIN PASSWORD IMMEDIATELY AFTER FIRST LOGIN!**

---

## Troubleshooting

### API not starting
```powershell
# Check stdout logs
Get-Content "C:\inetpub\reserva\api\logs\stdout*.log" -Tail 100

# Check Event Viewer
Get-EventLog -LogName Application -Source "IIS*" -Newest 20
```

### Database connection failed
```powershell
# Test PostgreSQL connection
$env:PGPASSWORD = "YOUR_PASSWORD"
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d reserva -c "SELECT 1"
```

### 502.5 Process Failure
- Ensure .NET 9 Hosting Bundle is installed
- Run `dotnet --list-runtimes` to verify
- Check if `aspnetcorev2.dll` exists in `C:\Program Files\IIS\Asp.Net Core Module\V2\`

### CORS errors in browser
- Verify `appsettings.Production.json` has correct domain in Cors.Origins
- Ensure both `https://` and `http://` variants are listed

---

## Quick Commands Reference

```powershell
# Restart API
Restart-WebAppPool -Name "ReservaAPI"

# Restart Frontend
Restart-WebAppPool -Name "ReservaWeb"

# Full IIS restart
iisreset

# View API logs
Get-Content "C:\inetpub\reserva\api\logs\stdout*.log" -Tail 100 -Wait

# Backup database
C:\Scripts\backup-db.ps1

# Deploy update
C:\Scripts\deploy-reserva.ps1
```

---

## Deployment Complete Checklist

- [ ] PostgreSQL installed and `reserva` database created
- [ ] .NET 9 Hosting Bundle installed
- [ ] IIS with URL Rewrite and WebSockets enabled
- [ ] API deployed to `C:\inetpub\reserva\api`
- [ ] `appsettings.Production.json` configured with DB password and JWT key
- [ ] Frontend deployed to `C:\inetpub\reserva\web`
- [ ] `web.config` copied for SPA routing and API proxy
- [ ] SSL certificate obtained via win-acme
- [ ] HTTPS binding on port 443
- [ ] Firewall rules configured
- [ ] Backup scheduled task created
- [ ] **Admin password changed!**
- [ ] Site accessible at `https://reserva.parkfood.com`

---

*For detailed explanations, see `docs/IIS-DEPLOYMENT-GUIDE.md`*
