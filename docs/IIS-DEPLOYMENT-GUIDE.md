# Reserva App — Complete IIS Deployment Guide (Windows Server)

Complete step-by-step guide to deploy **reserva.parkfood.com** on IIS (Windows Server) with PostgreSQL, Let's Encrypt SSL (auto-renewing), and an easy update workflow.

---

## Deployment Overview

| Component | Technology | Port/URL |
|-----------|------------|----------|
| **Domain** | reserva.parkfood.com | HTTPS (443) |
| **Frontend** | React 19 SPA | IIS static site |
| **Backend API** | ASP.NET Core 9 | localhost:5000 (internal) |
| **Database** | PostgreSQL 16/18 | localhost:5432 |
| **Real-time** | SignalR WebSockets | wss://reserva.parkfood.com/hubs |
| **SSL** | Let's Encrypt | Auto-renewing via win-acme |

---

## Table of Contents
1. [Prerequisites & Software Downloads](#1-prerequisites--software-downloads)
2. [PostgreSQL Installation & Setup](#2-postgresql-installation--setup)
3. [.NET 9 Runtime Installation](#3-net-9-runtime-installation)
4. [IIS Installation & Configuration](#4-iis-installation--configuration)
5. [Backend Deployment (ASP.NET Core API)](#5-backend-deployment-aspnet-core-api)
6. [Frontend Build & Deployment](#6-frontend-build--deployment)
7. [IIS Site Configuration](#7-iis-site-configuration)
8. [SSL Certificate Setup (Let's Encrypt)](#8-ssl-certificate-setup-lets-encrypt)
9. [Domain & DNS Configuration](#9-domain--dns-configuration)
10. [Production Configuration Files](#10-production-configuration-files)
11. [Easy Update Workflow](#11-easy-update-workflow)
12. [Firewall & Security](#12-firewall--security)
13. [Troubleshooting](#13-troubleshooting)
14. [Backup & Recovery](#14-backup--recovery)

---

## 1. Prerequisites & Software Downloads

### 1.1 Server Requirements
| Component | Minimum | Recommended |
|-----------|---------|-------------|
| OS | Windows Server 2019 | Windows Server 2022 |
| RAM | 4 GB | 8 GB+ |
| CPU | 2 cores | 4 cores |
| Disk | 50 GB SSD | 100 GB SSD |
| Network | Static IP | Static IP + open ports 80, 443 |

### 1.2 Required Software — Download Links

| Software | Version | Download Link | Notes |
|----------|---------|---------------|-------|
| **.NET 9 Hosting Bundle** | 9.0.x | https://dotnet.microsoft.com/download/dotnet/9.0 | **Must be "Hosting Bundle"** |
| **PostgreSQL** | 16 or 18 | https://www.postgresql.org/download/windows/ | Include pgAdmin |
| **IIS URL Rewrite** | 2.1 | https://www.iis.net/downloads/microsoft/url-rewrite | Required for SPA routing |
| **Application Request Routing (ARR)** | 3.0 | https://www.iis.net/downloads/microsoft/application-request-routing | Required for WebSocket proxy |
| **win-acme (ACME client)** | Latest | https://www.win-acme.com/ | For Let's Encrypt SSL |
| **Node.js LTS** | 20.x | https://nodejs.org/ | For building frontend (dev machine) |
| **Git for Windows** | Latest | https://git-scm.com/download/win | Optional, for updates |
| **Visual C++ Redistributable** | 2015-2022 | https://aka.ms/vs/17/release/vc_redist.x64.exe | Required by .NET |

### 1.3 Pre-Deployment Checklist

Before starting, ensure you have:
- [ ] Windows Server with Administrator access
- [ ] Static IP address assigned to server
- [ ] DNS access to create A record for `reserva.parkfood.com`
- [ ] Firewall/router access to open ports 80 and 443
- [ ] Downloaded all software from links above
- [ ] Source code access (GitHub repo or local copy)

### 1.4 Folder Structure to Create
```
C:\inetpub\
├── reserva\
│   ├── api\                  # Backend API files
│   │   └── logs\             # ASP.NET Core logs
│   └── web\                  # Frontend static files
├── logs\                     # IIS logs (auto-created)
└── ...

C:\Tools\
└── win-acme\                 # Let's Encrypt client

C:\Backups\
└── reserva\
    ├── db\                   # Database backups
    └── app\                  # App file backups

C:\Scripts\
└── (deployment scripts)
```

Create these folders now:
```powershell
New-Item -ItemType Directory -Force -Path "C:\inetpub\reserva\api\logs"
New-Item -ItemType Directory -Force -Path "C:\inetpub\reserva\web"
New-Item -ItemType Directory -Force -Path "C:\Tools\win-acme"
New-Item -ItemType Directory -Force -Path "C:\Backups\reserva\db"
New-Item -ItemType Directory -Force -Path "C:\Backups\reserva\app"
New-Item -ItemType Directory -Force -Path "C:\Scripts"
```

---

## 2. PostgreSQL Installation & Setup

### 2.1 Download & Install
1. Download PostgreSQL from https://www.postgresql.org/download/windows/
2. Run installer, choose:
   - Installation directory: `C:\PostgreSQL\16`
   - Data directory: `C:\PostgreSQL\16\data`
   - Password: **Set a strong password** (you'll need this)
   - Port: `5432` (default)
   - Locale: Default

### 2.2 Create Database
Open **pgAdmin** or **psql** and run:
```sql
CREATE DATABASE reserva;
```

### 2.3 Configure Remote Access (if DB on separate server)
Edit `C:\PostgreSQL\16\data\pg_hba.conf`:
```
# Allow connections from app server
host    reserva    postgres    <APP_SERVER_IP>/32    scram-sha-256
```

Edit `C:\PostgreSQL\16\data\postgresql.conf`:
```
listen_addresses = '*'
```

Restart PostgreSQL service.

### 2.4 Firewall Rule for PostgreSQL
```powershell
New-NetFirewallRule -DisplayName "PostgreSQL" -Direction Inbound -LocalPort 5432 -Protocol TCP -Action Allow
```

---

## 3. .NET 9 Runtime Installation

### 3.1 Download Hosting Bundle
Download from: https://dotnet.microsoft.com/download/dotnet/9.0

> **IMPORTANT**: Download the **Hosting Bundle**, NOT just the runtime. The Hosting Bundle includes:
> - .NET Runtime
> - ASP.NET Core Runtime
> - ASP.NET Core Module v2 for IIS

### 3.2 Install
1. Run the installer as Administrator
2. **Restart IIS** after installation:
```powershell
net stop was /y
net start w3svc
```

### 3.3 Verify Installation
```powershell
dotnet --list-runtimes
```
Should show `Microsoft.AspNetCore.App 9.x.x`.

---

## 4. IIS Installation & Configuration

### 4.1 Install IIS with Required Features
Run in **PowerShell as Administrator**:
```powershell
# Install IIS with required features
Install-WindowsFeature -Name Web-Server -IncludeManagementTools
Install-WindowsFeature -Name Web-WebSockets
Install-WindowsFeature -Name Web-Asp-Net45

# Verify ASP.NET Core Module is registered
Get-WebGlobalModule | Where-Object { $_.Name -like "*AspNetCore*" }
```

### 4.2 Install URL Rewrite Module
Download and install from: https://www.iis.net/downloads/microsoft/url-rewrite

> This is **required** for:
> - Routing API requests to backend
> - SPA client-side routing fallback
> - WebSocket proxying (SignalR)

### 4.3 Install Application Request Routing (ARR)
Download and install from: https://www.iis.net/downloads/microsoft/application-request-routing

Enable proxy in IIS Manager:
1. Select server node → Application Request Routing Cache
2. Click "Server Proxy Settings"
3. Check "Enable proxy"
4. Apply

---

## 5. Backend Deployment (ASP.NET Core API)

### 5.1 Publish Backend
On your **development machine** (where you have the source code):

```powershell
cd d:\Reserva\backend
dotnet publish Reserva.API -c Release -o C:\publish\reserva-api
```

Or publish to a folder and copy to server:
```powershell
dotnet publish Reserva.API -c Release -o .\publish
```

### 5.2 Copy to Server
Copy the `publish` folder contents to the server:
```
C:\inetpub\reserva\api\
```

### 5.3 Create IIS Application Pool
1. Open **IIS Manager**
2. Right-click **Application Pools** → Add Application Pool
3. Settings:
   - Name: `ReservaAPI`
   - .NET CLR version: **No Managed Code**
   - Managed pipeline mode: **Integrated**
4. Click OK

### 5.4 Configure Application Pool
Right-click `ReservaAPI` pool → Advanced Settings:
- **Start Mode**: `AlwaysRunning`
- **Idle Time-out (minutes)**: `0` (never timeout)
- **Load User Profile**: `True`
- **Identity**: `ApplicationPoolIdentity` or a dedicated service account

### 5.5 Create IIS Site for API
1. Right-click **Sites** → Add Website
2. Settings:
   - Site name: `ReservaAPI`
   - Application pool: `ReservaAPI`
   - Physical path: `C:\inetpub\reserva\api`
   - Binding: `http`, Port `5000`, Host name: (leave empty for now)
3. Click OK

### 5.6 Verify web.config
The publish process creates `web.config`. Ensure it looks like:
```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <location path="." inheritInChildApplications="false">
    <system.webServer>
      <handlers>
        <add name="aspNetCore" path="*" verb="*" modules="AspNetCoreModuleV2" resourceType="Unspecified" />
      </handlers>
      <aspNetCore processPath="dotnet" 
                  arguments=".\Reserva.API.dll" 
                  stdoutLogEnabled="true" 
                  stdoutLogFile=".\logs\stdout" 
                  hostingModel="InProcess">
        <environmentVariables>
          <environmentVariable name="ASPNETCORE_ENVIRONMENT" value="Production" />
        </environmentVariables>
      </aspNetCore>
    </system.webServer>
  </location>
</configuration>
```

### 5.7 Create Logs Folder
```powershell
mkdir C:\inetpub\reserva\api\logs
```

Grant write permissions to the app pool identity:
```powershell
icacls "C:\inetpub\reserva\api\logs" /grant "IIS AppPool\ReservaAPI:(OI)(CI)F"
```

---

## 6. Frontend Build & Deployment

### 6.1 Build Frontend
On your **development machine**:

```powershell
cd d:\Reserva\frontend
npm install
npm run build
```

This creates a `dist` folder with static files.

### 6.2 Copy to Server
Copy `dist` folder contents to:
```
C:\inetpub\reserva\web\
```

### 6.3 Create web.config for SPA Routing
Create `C:\inetpub\reserva\web\web.config`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <!-- Proxy API requests to backend -->
        <rule name="API Proxy" stopProcessing="true">
          <match url="^api/(.*)" />
          <action type="Rewrite" url="http://localhost:5000/api/{R:1}" />
        </rule>
        
        <!-- Proxy SignalR/WebSocket requests -->
        <rule name="SignalR Proxy" stopProcessing="true">
          <match url="^hubs/(.*)" />
          <action type="Rewrite" url="http://localhost:5000/hubs/{R:1}" />
          <serverVariables>
            <set name="HTTP_CONNECTION" value="Upgrade" />
          </serverVariables>
        </rule>
        
        <!-- SPA fallback: serve index.html for client-side routes -->
        <rule name="SPA Routes" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
            <add input="{REQUEST_URI}" pattern="^/api" negate="true" />
            <add input="{REQUEST_URI}" pattern="^/hubs" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>
    
    <!-- Enable WebSockets -->
    <webSocket enabled="true" />
    
    <!-- Cache static assets -->
    <staticContent>
      <clientCache cacheControlMode="UseMaxAge" cacheControlMaxAge="365.00:00:00" />
      <mimeMap fileExtension=".woff2" mimeType="font/woff2" />
    </staticContent>
    
    <!-- Compression -->
    <urlCompression doStaticCompression="true" doDynamicCompression="true" />
  </system.webServer>
</configuration>
```

### 6.4 Create Application Pool for Frontend
1. Add Application Pool: `ReservaWeb`
2. .NET CLR version: **No Managed Code**
3. Managed pipeline mode: **Integrated**

### 6.5 Create IIS Site for Frontend
1. Add Website:
   - Site name: `ReservaWeb`
   - Application pool: `ReservaWeb`
   - Physical path: `C:\inetpub\reserva\web`
   - Binding: `http`, Port `80`, Host name: `reserva.yourdomain.com`

---

## 7. IIS Site Configuration

### 7.1 Option A: Two Sites (API + Web) — Recommended

| Site | Port | Path | Purpose |
|------|------|------|---------|
| ReservaAPI | 5000 | C:\inetpub\reserva\api | Backend API |
| ReservaWeb | 80/443 | C:\inetpub\reserva\web | Frontend + reverse proxy |

Frontend's `web.config` proxies `/api/*` and `/hubs/*` to `localhost:5000`.

### 7.2 Option B: Single Site with Virtual Applications

1. Create main site on port 80/443
2. Add `/api` as a virtual application pointing to the API folder
3. More complex, not recommended

### 7.3 Verify Sites are Running
```powershell
# Check API
Invoke-WebRequest -Uri "http://localhost:5000/api/auth/me" -Method GET

# Check Frontend
Invoke-WebRequest -Uri "http://localhost/" -Method GET
```

---

## 8. SSL Certificate Setup

### 8.1 Prerequisites for Let's Encrypt

Before running win-acme, you MUST have:
1. ✅ DNS A record pointing `reserva.parkfood.com` to your server's public IP
2. ✅ Port 80 open (Let's Encrypt uses HTTP-01 challenge)
3. ✅ Port 443 open
4. ✅ IIS site `ReservaWeb` created and running on port 80

### 8.2 Download & Extract win-acme

```powershell
# Download latest win-acme (or download manually from https://www.win-acme.com/)
Invoke-WebRequest -Uri "https://github.com/win-acme/win-acme/releases/download/v2.2.9.1701/win-acme.v2.2.9.1701.x64.pluggable.zip" -OutFile "C:\Tools\win-acme.zip"

# Extract
Expand-Archive -Path "C:\Tools\win-acme.zip" -DestinationPath "C:\Tools\win-acme" -Force
```

### 8.3 Run win-acme to Get Certificate

Run as **Administrator**:
```powershell
cd C:\Tools\win-acme
.\wacs.exe
```

**Interactive prompts:**
```
 What would you like to do?
   → N: Create certificate (default settings)

 How shall we determine the domain(s) to include?
   → 1: Read bindings from IIS

 Select site to scan for bindings
   → (Select ReservaWeb)

 You have chosen to add these domains:
   → reserva.parkfood.com
   → (Press Enter to confirm)

 Would you like to add another site?
   → No

 Select installer
   → (Default - IIS binding)

 Do you want to specify a user to receive renewal failure notifications?
   → your-email@parkfood.com

 Terms of service agreement
   → Y (accept)
```

### 8.4 What win-acme Does Automatically

✅ Obtains SSL certificate from Let's Encrypt  
✅ Installs certificate in Windows Certificate Store  
✅ Creates HTTPS binding on port 443 for `reserva.parkfood.com`  
✅ Creates a **Scheduled Task** for auto-renewal (runs daily at 9 AM)  
✅ Renews certificate automatically ~30 days before expiry  

### 8.5 Verify Auto-Renewal Task

```powershell
# Check scheduled task exists
Get-ScheduledTask -TaskName "win-acme*" | Format-List TaskName, State, LastRunTime, NextRunTime

# View task in Task Scheduler
taskschd.msc
# Look for: win-acme renew (acme-v02.api.letsencrypt.org)
```

### 8.6 Manual Renewal (if needed)

```powershell
cd C:\Tools\win-acme
.\wacs.exe --renew --force
```

### 8.7 Certificate Location

Certificates are stored in:
- **Windows Store**: `Cert:\LocalMachine\WebHosting`
- **PFX backup**: `C:\ProgramData\win-acme\acme-v02.api.letsencrypt.org\Certificates`

### 8.8 HTTP to HTTPS Redirect

Add this rule **at the top** of `<rules>` in `C:\inetpub\reserva\web\web.config`:

```xml
<!-- Force HTTPS -->
<rule name="HTTP to HTTPS" stopProcessing="true">
  <match url="(.*)" />
  <conditions>
    <add input="{HTTPS}" pattern="off" ignoreCase="true" />
  </conditions>
  <action type="Redirect" url="https://{HTTP_HOST}/{R:1}" redirectType="Permanent" />
</rule>
```

### 8.9 Verify SSL is Working

After win-acme completes:
1. Open browser: `https://reserva.parkfood.com`
2. Click padlock icon → should show "Let's Encrypt" as issuer
3. Test redirect: `http://reserva.parkfood.com` → should redirect to HTTPS

### 8.10 Troubleshooting Let's Encrypt

| Issue | Solution |
|-------|----------|
| "DNS validation failed" | Ensure A record exists and propagated (use `nslookup reserva.parkfood.com`) |
| "Connection refused" | Port 80 must be open; check firewall |
| Renewal fails | Check `C:\ProgramData\win-acme\log` for errors |
| Task not running | Ensure "win-acme renew" task is enabled in Task Scheduler |

---

## 9. Domain & DNS Configuration

### 9.1 DNS Setup for reserva.parkfood.com

At your DNS provider (where `parkfood.com` is managed), create:

| Type | Name | Value | TTL |
|------|------|-------|-----|
| **A** | reserva | `<YOUR_SERVER_PUBLIC_IP>` | 3600 |

Example: If your server's public IP is `203.0.113.50`:
```
reserva.parkfood.com.   3600   IN   A   203.0.113.50
```

### 9.2 Verify DNS Propagation

```powershell
# From any machine
nslookup reserva.parkfood.com

# Expected output:
# Name:    reserva.parkfood.com
# Address: 203.0.113.50
```

Use online tools to verify global propagation:
- https://www.whatsmydns.net/#A/reserva.parkfood.com

### 9.3 Router/Firewall Port Forwarding

If the server is behind a router/firewall, forward these ports from public IP to server:

| External Port | Protocol | Internal IP | Internal Port |
|---------------|----------|-------------|---------------|
| 80 | TCP | (server IP) | 80 |
| 443 | TCP | (server IP) | 443 |

### 9.4 Windows Firewall Rules

```powershell
# Allow HTTP (required for Let's Encrypt challenge and redirect)
New-NetFirewallRule -DisplayName "HTTP Inbound" -Direction Inbound -LocalPort 80 -Protocol TCP -Action Allow

# Allow HTTPS
New-NetFirewallRule -DisplayName "HTTPS Inbound" -Direction Inbound -LocalPort 443 -Protocol TCP -Action Allow
```

---

## 10. Production Configuration Files

### 10.1 Backend: appsettings.Production.json
Create `C:\inetpub\reserva\api\appsettings.Production.json`:

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Warning",
      "Microsoft.AspNetCore": "Warning",
      "Microsoft.EntityFrameworkCore": "Warning"
    }
  },
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=reserva;Username=postgres;Password=YOUR_STRONG_PASSWORD"
  },
  "Jwt": {
    "SecretKey": "GENERATE-A-RANDOM-64-CHARACTER-STRING-HERE-USE-PASSWORD-GENERATOR",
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
```

### 10.2 Generate Secure JWT Key
```powershell
# Generate 64-character random string
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 64 | ForEach-Object {[char]$_})
```

### 10.3 Environment Variables (Alternative to appsettings)
You can also set configuration via environment variables in IIS:
1. Application pool → Advanced Settings → Environment Variables
2. Or in web.config:
```xml
<environmentVariables>
  <environmentVariable name="ASPNETCORE_ENVIRONMENT" value="Production" />
  <environmentVariable name="ConnectionStrings__DefaultConnection" value="Host=..." />
</environmentVariables>
```

---

## 11. Easy Update Workflow

### 11.1 Create Deployment Script
Create `C:\Scripts\deploy-reserva.ps1`:

```powershell
param(
    [switch]$BackendOnly,
    [switch]$FrontendOnly
)

$ErrorActionPreference = "Stop"

# Paths
$apiPath = "C:\inetpub\reserva\api"
$webPath = "C:\inetpub\reserva\web"
$backupPath = "C:\Backups\reserva"
$sourcePath = "\\DEVMACHINE\share\reserva-publish"  # Or use Git

# Create backup folder
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupDir = "$backupPath\$timestamp"
New-Item -ItemType Directory -Path $backupDir -Force | Out-Null

Write-Host "=== Reserva Deployment Script ===" -ForegroundColor Cyan

# --- Backend Update ---
if (-not $FrontendOnly) {
    Write-Host "`n[1/4] Backing up API..." -ForegroundColor Yellow
    Copy-Item -Path $apiPath -Destination "$backupDir\api" -Recurse -Exclude "logs"

    Write-Host "[2/4] Stopping API site..." -ForegroundColor Yellow
    Stop-WebSite -Name "ReservaAPI"
    Start-Sleep -Seconds 2

    Write-Host "[3/4] Copying new API files..." -ForegroundColor Yellow
    # Keep appsettings.Production.json and logs
    Get-ChildItem -Path "$sourcePath\api" -Exclude "appsettings.Production.json","logs" |
        Copy-Item -Destination $apiPath -Recurse -Force

    Write-Host "[4/4] Starting API site..." -ForegroundColor Yellow
    Start-WebSite -Name "ReservaAPI"
    Write-Host "API updated successfully!" -ForegroundColor Green
}

# --- Frontend Update ---
if (-not $BackendOnly) {
    Write-Host "`n[1/3] Backing up Web..." -ForegroundColor Yellow
    Copy-Item -Path $webPath -Destination "$backupDir\web" -Recurse

    Write-Host "[2/3] Copying new Web files..." -ForegroundColor Yellow
    # Keep web.config
    Get-ChildItem -Path "$sourcePath\web" -Exclude "web.config" |
        Copy-Item -Destination $webPath -Recurse -Force

    Write-Host "[3/3] Clearing browser cache hint..." -ForegroundColor Yellow
    # Vite uses content hashes, so old files are automatically invalidated

    Write-Host "Frontend updated successfully!" -ForegroundColor Green
}

Write-Host "`n=== Deployment Complete ===" -ForegroundColor Cyan
Write-Host "Backup saved to: $backupDir"
```

### 11.2 Quick Update Commands
```powershell
# Full update (backend + frontend)
.\deploy-reserva.ps1

# Backend only
.\deploy-reserva.ps1 -BackendOnly

# Frontend only
.\deploy-reserva.ps1 -FrontendOnly
```

### 11.3 Git-Based Updates (Alternative)
On the server:
```powershell
cd C:\repos\reserva
git pull origin main

# Build and deploy backend
cd backend
dotnet publish Reserva.API -c Release -o C:\inetpub\reserva\api-new
Stop-WebSite "ReservaAPI"
Copy-Item C:\inetpub\reserva\api-new\* C:\inetpub\reserva\api -Recurse -Force
Start-WebSite "ReservaAPI"

# Build and deploy frontend
cd ..\frontend
npm install
npm run build
Copy-Item dist\* C:\inetpub\reserva\web -Recurse -Force
```

### 11.4 Zero-Downtime Deployment
For zero-downtime, use:
1. **Blue-Green deployment**: Two folders, switch IIS binding
2. **App_offline.htm**: Place in folder to gracefully stop app during update

---

## 12. Firewall & Security

### 12.1 Windows Firewall Rules
```powershell
# Allow HTTP/HTTPS
New-NetFirewallRule -DisplayName "HTTP" -Direction Inbound -LocalPort 80 -Protocol TCP -Action Allow
New-NetFirewallRule -DisplayName "HTTPS" -Direction Inbound -LocalPort 443 -Protocol TCP -Action Allow

# Block direct API access from outside (optional, if API should only be accessed via frontend proxy)
New-NetFirewallRule -DisplayName "Block External API" -Direction Inbound -LocalPort 5000 -Protocol TCP -Action Block -RemoteAddress "Internet"
```

### 12.2 IIS Security Headers
Add to frontend `web.config`:
```xml
<httpProtocol>
  <customHeaders>
    <add name="X-Content-Type-Options" value="nosniff" />
    <add name="X-Frame-Options" value="SAMEORIGIN" />
    <add name="X-XSS-Protection" value="1; mode=block" />
    <add name="Referrer-Policy" value="strict-origin-when-cross-origin" />
    <add name="Content-Security-Policy" value="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:;" />
  </customHeaders>
  <remove name="X-Powered-By" />
</httpProtocol>
```

### 12.3 Remove Server Header
```xml
<security>
  <requestFiltering removeServerHeader="true" />
</security>
```

---

## 13. Troubleshooting

### 13.1 Common Issues

| Issue | Solution |
|-------|----------|
| 500.19 - Config Error | Check web.config syntax, ensure URL Rewrite is installed |
| 502.5 - Process Failure | Check .NET Hosting Bundle installed, check stdout logs |
| 503 - Service Unavailable | App pool stopped, check Event Viewer |
| API returns 404 | Check API site is running on port 5000 |
| SignalR not connecting | Ensure WebSockets enabled in IIS, check ARR proxy |
| CORS errors | Update appsettings CORS origins to match your domain |

### 13.2 Check Logs
```powershell
# IIS logs
Get-Content C:\inetpub\logs\LogFiles\W3SVC*\*.log -Tail 50

# ASP.NET Core stdout logs
Get-Content C:\inetpub\reserva\api\logs\stdout*.log -Tail 100

# Event Viewer
Get-EventLog -LogName Application -Source *IIS* -Newest 20
```

### 13.3 Test API Directly
```powershell
# Test from server
Invoke-RestMethod -Uri "http://localhost:5000/api/auth/me" -Method GET

# Test database connection
psql -h localhost -U postgres -d reserva -c "SELECT 1"
```

### 13.4 Restart Services
```powershell
# Restart IIS
iisreset

# Restart specific app pool
Restart-WebAppPool -Name "ReservaAPI"

# Restart PostgreSQL
Restart-Service postgresql-x64-16
```

---

## 14. Backup & Recovery

### 14.1 Database Backup Script
Create `C:\Scripts\backup-db.ps1`:
```powershell
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupFile = "C:\Backups\reserva\db\reserva_$timestamp.sql"

# Set PostgreSQL password
$env:PGPASSWORD = "YOUR_DB_PASSWORD"

# Backup
& "C:\PostgreSQL\16\bin\pg_dump.exe" -h localhost -U postgres -d reserva -F c -f $backupFile

# Keep only last 7 days
Get-ChildItem "C:\Backups\reserva\db\*.sql" | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-7) } | Remove-Item
```

### 14.2 Schedule Backup
```powershell
# Create scheduled task for daily backup at 2 AM
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-File C:\Scripts\backup-db.ps1"
$trigger = New-ScheduledTaskTrigger -Daily -At 2am
Register-ScheduledTask -TaskName "Reserva DB Backup" -Action $action -Trigger $trigger -User "SYSTEM"
```

### 14.3 Restore Database
```powershell
$env:PGPASSWORD = "YOUR_DB_PASSWORD"
& "C:\PostgreSQL\16\bin\pg_restore.exe" -h localhost -U postgres -d reserva -c "C:\Backups\reserva\db\reserva_TIMESTAMP.sql"
```

---

## Quick Reference Card

### Paths
| Component | Path |
|-----------|------|
| API | C:\inetpub\reserva\api |
| Frontend | C:\inetpub\reserva\web |
| API Logs | C:\inetpub\reserva\api\logs |
| IIS Logs | C:\inetpub\logs\LogFiles |
| Backups | C:\Backups\reserva |
| Scripts | C:\Scripts |

### URLs
| Environment | URL |
|-------------|-----|
| Frontend | https://reserva.parkfood.com |
| API (internal) | http://localhost:5000/api |
| SignalR Hub | wss://reserva.parkfood.com/hubs/reservations |

### Default Credentials
| Service | Username | Note |
|---------|----------|------|
| App Admin | admin | Password: Admin@123 (CHANGE IN PRODUCTION!) |
| PostgreSQL | postgres | Set during installation |

### Commands
```powershell
# Restart API
Restart-WebAppPool ReservaAPI

# Deploy update
C:\Scripts\deploy-reserva.ps1

# Backup database
C:\Scripts\backup-db.ps1

# View API logs
Get-Content C:\inetpub\reserva\api\logs\stdout*.log -Tail 100
```

---

## Checklist Before Go-Live

### Infrastructure
- [ ] Windows Server configured with static IP
- [ ] PostgreSQL 16/18 installed and `reserva` database created
- [ ] .NET 9 Hosting Bundle installed (verify with `dotnet --list-runtimes`)
- [ ] Visual C++ Redistributable 2015-2022 installed
- [ ] IIS installed with URL Rewrite and WebSockets modules
- [ ] Application Request Routing (ARR) installed and proxy enabled

### Deployment
- [ ] API published and deployed to `C:\inetpub\reserva\api`
- [ ] Frontend built (`npm run build`) and deployed to `C:\inetpub\reserva\web`
- [ ] `appsettings.Production.json` created with secure JWT key (64 chars) and DB password
- [ ] Frontend `web.config` created with API proxy and SPA routing rules
- [ ] IIS app pools created (ReservaAPI, ReservaWeb) with "No Managed Code"
- [ ] IIS sites created and running

### DNS & SSL
- [ ] DNS A record created: `reserva.parkfood.com` → server public IP
- [ ] DNS propagation verified (`nslookup reserva.parkfood.com`)
- [ ] Ports 80 and 443 open in firewall and router
- [ ] win-acme ran successfully (Let's Encrypt certificate obtained)
- [ ] HTTPS binding on port 443 for `reserva.parkfood.com`
- [ ] HTTP→HTTPS redirect rule added to web.config
- [ ] Auto-renewal scheduled task exists in Task Scheduler

### Security
- [ ] **Changed default admin password!** (login: admin / Admin@123)
- [ ] Windows Firewall rules configured
- [ ] API port 5000 blocked from external access
- [ ] Security headers added to web.config

### Operations
- [ ] Backup script created (`C:\Scripts\backup-db.ps1`)
- [ ] Daily backup scheduled task created
- [ ] Deploy script created (`C:\Scripts\deploy-reserva.ps1`)
- [ ] Tested full login flow at `https://reserva.parkfood.com`
- [ ] Tested reservation creation
- [ ] Tested public booking page

---

## Post-Deployment Maintenance

### SSL Certificate Renewal
- **Automatic**: win-acme scheduled task renews ~30 days before expiry
- **Manual check**: `C:\Tools\win-acme\wacs.exe --list`
- **Force renewal**: `C:\Tools\win-acme\wacs.exe --renew --force`

### Database Maintenance
```powershell
# Weekly vacuum (optional, improves performance)
psql -h localhost -U postgres -d reserva -c "VACUUM ANALYZE;"
```

### Monitoring Logs
```powershell
# Watch API logs in real-time
Get-Content C:\inetpub\reserva\api\logs\stdout*.log -Wait -Tail 50

# Check Let's Encrypt renewal logs
Get-Content "C:\ProgramData\win-acme\log\log-*.txt" -Tail 100
```

---

*Guide created for Reserva v1.0 — Domain: reserva.parkfood.com — ASP.NET Core 9 + React 19 + PostgreSQL + Let's Encrypt*
