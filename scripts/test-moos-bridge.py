"""Test an extracted, built MASC benchmark project against an isolated local MOOSDB."""
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time

kit, tools = (Path(arg).resolve() for arg in sys.argv[1:3])
mission = (kit / 'missions/training.moos').read_text()
with socket.socket() as port:
    port.bind(('127.0.0.1', 0))
    number = port.getsockname()[1]

with tempfile.TemporaryDirectory() as scratch:
    root = Path(scratch)
    config = root / 'trial.moos'
    config.write_text(mission.replace('ServerPort = 9023', f'ServerPort = {number}'))
    children = []
    try:
        for program in (tools / 'MOOSDB', kit / 'build/pNautilus'):
            children.append(subprocess.Popen([program, config], cwd=root,
                                             stdout=subprocess.DEVNULL))
            time.sleep(1.5)
            if any(c.poll() is not None for c in children):
                raise RuntimeError('Check the server and pNautilus launch')
        for heading, demand in [(80, .2), (100, -.2)]:
            subprocess.run([tools / 'uPokeDB', config, f'NAV_HEADING={heading}'],
                           cwd=root, check=True, timeout=15, stdout=subprocess.DEVNULL)
            delta = .0001
            subprocess.run([tools / 'uQueryDB', config, '--wait=6',
                            f'--condition=LAB_RUDDER > {demand-delta}',
                            f'--condition=LAB_RUDDER < {demand+delta}',
                            '--check_var=LAB_RUDDER', '--vo'],
                           cwd=root, check=True, timeout=15, stdout=subprocess.DEVNULL)
            observed = float((root / '.checkvars').read_text().strip().removeprefix('LAB_RUDDER='))
            assert abs(observed-demand) < delta
            print('NAV_HEADING', heading, 'LAB_RUDDER', observed)
    finally:
        for child in reversed(children):
            if child.poll() is None:
                child.terminate()
                try:
                    child.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    child.kill()
                    child.wait()
