#!/usr/bin/env python3
import subprocess
import os
os.chdir(r'C:\Users\Samarth upadhyay\Language-Translator\frontend')
proc = subprocess.Popen(
    ['npm', 'run', 'build'],
    stdout=subprocess.PIPE,
    stderr=subprocess.PIPE,
    text=True,
    cwd=r'C:\Users\Samarth upadhyay\Language-Translator\frontend'
)
# Read output line by line
while True:
    output = proc.stdout.readline()
    if output == '' and proc.poll() is not None:
        break
    if output:
        print(output.strip())
print('Exit code:', proc.returncode)