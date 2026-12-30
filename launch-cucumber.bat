@echo off
setlocal enabledelayedexpansion
rem Launches the cucumber avatar in a bare Chrome window that keeps rendering
rem when other windows cover it (needed for OBS Window Capture), and that may play
rem the bite sound without being clicked first.

set "CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe"
if not exist "!CHROME!" set "CHROME=C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
if not exist "!CHROME!" set "CHROME=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if not exist "!CHROME!" (
  echo Chrome was not found. Open this file in Notepad and set the CHROME path at the top.
  pause
  exit /b 1
)

rem Build a file:// address for index.html next to this file.
set "URL=file:///%~dp0index.html"
set "URL=!URL:\=/!"
set "URL=!URL: =%%20!"

start "" "!CHROME!" --app="!URL!" --user-data-dir="%LOCALAPPDATA%\CucumberAvatar" --disable-features=CalculateNativeWinOcclusion --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required
