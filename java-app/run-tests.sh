#!/usr/bin/env bash
# NOIRBOX Java application - run the test suite (Linux / macOS / Git Bash).
# No extra library is needed: the tests are plain Java.
set -e
cd "$(dirname "$0")"

mkdir -p out-test
find src -name "*.java" > sources.txt
find test -name "*.java" > test-sources.txt

echo "Compiling the application and the tests..."
javac -d out-test -cp "lib/*" @sources.txt @test-sources.txt

# Windows Java (started from Git Bash) needs ';' between classpath entries.
SEPARATOR=":"
case "$(uname -s)" in
  MINGW*|MSYS*|CYGWIN*) SEPARATOR=";" ;;
esac

echo "Running the tests..."
java -cp "out-test${SEPARATOR}lib/*" noirbox.test.NoirboxTests
