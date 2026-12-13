@echo off
rem Compiles and runs the NOIRBOX basic console project.
cd /d "%~dp0"

if not exist out mkdir out

echo Compiling...
javac -d out src\noirbox\*.java
if errorlevel 1 goto failed

echo Running...
java -cp out noirbox.Main
goto end

:failed
echo.
echo Compilation failed. Check the errors above.

:end
echo.
pause
