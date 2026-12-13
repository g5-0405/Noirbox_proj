@echo off
REM ---------------------------------------------------------------
REM NOIRBOX Java application - run the test suite (Windows)
REM No extra library is needed: the tests are plain Java.
REM ---------------------------------------------------------------

cd /d "%~dp0"

if not exist out-test mkdir out-test

echo Compiling the application and the tests...
dir /s /b src\*.java > sources.txt
dir /s /b test\*.java > test-sources.txt
javac -d out-test -cp "lib/*" @sources.txt @test-sources.txt
if errorlevel 1 (
    echo.
    echo Compilation failed. Check the errors above.
    pause
    exit /b 1
)

echo Running the tests...
java -cp "out-test;lib/*" noirbox.test.NoirboxTests

if errorlevel 1 (
    echo.
    echo One or more tests failed.
    pause
    exit /b 1
)

echo.
echo All tests passed.
pause
