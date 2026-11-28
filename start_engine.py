#!/usr/bin/env python3
import subprocess, os

proc = subprocess.Popen(
    [
        "C:\\Users\\Samarth upadhyay\\Translation-Engine\\venv\\Scripts\\libretranslate.exe",
        "--host", "127.0.0.1",
        "--port", "5000",
    ],
    cwd="C:\\Users\\Samarth upadhyay\\Translation-Engine",
    env=os.environ.copy(),
    stdout=subprocess.DEVNULL,
    stderr=subprocess.PIPE,
)
print(f"Started, pid: {proc.pid}")