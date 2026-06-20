@echo off
chcp 65001 > nul
echo ==================================================
echo   ระบบส่งไฟล์ขึ้น GitHub Pages (Executive Dashboard)
echo ==================================================
echo.

:: Check if git is installed
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo [ข้อผิดพลาด] ไม่พบ Git ในเครื่องคอมพิวเตอร์นี้ 
    echo กรุณาติดตั้ง Git ก่อนรันสคริปต์นี้ (ดาวน์โหลดที่ https://git-scm.com/)
    echo.
    pause
    exit /b
)

:: Get git repository name or ask user
echo กรุณาสร้าง Repository บน GitHub.com ก่อนรันสคริปต์นี้
echo.
set /p REPO_URL="กรุณากรอก Git Repository URL (เช่น https://github.com/ชื่อผู้ใช้/ชื่อคลังข้อมูล.git): "
if "%REPO_URL%"=="" (
    echo [ข้อผิดพลาด] ไม่ได้ระบุ URL ของ Repository
    echo.
    pause
    exit /b
)

echo.
echo [1/3] กำลังเตรียมโครงสร้าง Git และไฟล์ในระบบ...
git init
git add .
git commit -m "Initial commit - Satree Kamphaengphet School Executive Dashboard"
git branch -M main

echo.
echo [2/3] กำลังเชื่อมโยงกับ GitHub Repository...
git remote remove origin >nul 2>nul
git remote add origin %REPO_URL%

echo.
echo [3/3] กำลังส่งไฟล์ขึ้น GitHub (อาจต้องลงชื่อเข้าใช้หากระบบร้องขอ)...
git push -u origin main --force

if %errorlevel% equ 0 (
    echo.
    echo ==========================================================
    echo   [สำเร็จ] อัปโหลดหน้าแดชบอร์ดขึ้น GitHub เรียบร้อยแล้ว!
    echo ==========================================================
    echo.
    echo ขั้นตอนถัดไปในการเผยแพร่ (GitHub Pages):
    echo 1. เปิดเว็บเบราว์เซอร์ไปที่ Repository ของคุณบน GitHub
    echo 2. คลิกเมนู Settings (ตั้งค่า) ด้านขวาบน
    echo 3. เลือกเมนู Pages ในแถบรายการซ้ายมือ (ใต้หัวข้อ Code and automation)
    echo 4. ในหัวข้อ Build and deployment -> Branch ให้เปลี่ยนจาก "None" เป็น "main" 
    echo    และเลือกโฟลเดอร์เป็น "/ (root)" จากนั้นกดปุ่ม "Save"
    echo 5. รอประมาณ 1-2 นาที แดชบอร์ดจะออนไลน์และเข้าชมได้ผ่านเว็บเบราว์เซอร์
) else (
    echo.
    echo [ข้อผิดพลาด] การอัปโหลดล้มเหลว กรุณาตรวจสอบสิทธิ์และการเชื่อมต่ออินเทอร์เน็ต
)
echo.
pause
