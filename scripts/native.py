"""Integration check with an installed MOOS toolchain and compiled kit on PATH."""
import pty, os, shutil, subprocess as sp, tempfile, signal, time, pathlib
kit=pathlib.Path(__file__).resolve().parent.parent/'public'/'kit'
with tempfile.TemporaryDirectory() as folder:
    os.chdir(folder)
    for f in kit.iterdir():
        if f.suffix in ('.bhv','.moos'): shutil.copy(f,'.')
    for name in ('sequence','tide','relay','inlet'):
        children=[]
        mission=name+'.moos'
        def start(app,*args):
            children.append(sp.Popen([app,mission,*args],start_new_session=True,
                             stdout=sp.DEVNULL,stderr=sp.STDOUT))
        def poke(*args):
            sp.run(['uPokeDB',mission,*args],timeout=12,check=True,stdout=sp.DEVNULL)
        def observe(*args):
            master,slave=pty.openpty()
            p=sp.Popen(['uXMS',mission,*args,'-st','--mode=streaming','--trunc=120'],stdout=slave,stderr=slave,stdin=slave)
            import select
            out=''
            end=time.monotonic()+3
            while time.monotonic()<end:
                if select.select([master],[],[],.1)[0]:
                    out+=os.read(master,4096).decode(errors='replace')
            p.terminate()
            p.wait(timeout=4)
            os.close(master)
            os.close(slave)
            print(out[-800:],flush=True)
            return out
        try:
            start('pAntler')
            time.sleep(2)
            if name=='sequence':
                time.sleep(4)
                stream=observe('NUM_VALUE','SEQUENCE_RESULT','SEQUENCE_CHECK')
                assert 'values=' in stream and 'correct' in stream and 'incorrect' not in stream
            elif name=='tide':
                start('pSequence')
                start('pCommunicationAngle')
                time.sleep(2)
                poke('NAV_X=0','NAV_Y=0','NAV_DEPTH=100','COL_X=1000','COL_Y=0','COL_DEPTH=100')
                time.sleep(6)
                text=observe('TALLY','SEQUENCE_RESULT','LAB05_ANSWER')
                assert 'output=' in text and 'elev_angle=-0.309' in text
            elif name=='relay':
                poke('EAST=9')
                time.sleep(2)
                assert 'pXRelay_East' in observe('EAST','WEST')
            else:
                poke('DEPLOY=true','MOOS_MANUAL_OVERRIDE=false')
                time.sleep(4)
                text=observe('IVPHELM_STATE','DESIRED_SPEED','NAV_X')
                assert 'DRIVE' in text and 'pHelmIvP' in text
        finally:
            for p in children:
                if p.poll() is None: os.killpg(p.pid,signal.SIGTERM)
            for p in children: p.wait(timeout=8)
            time.sleep(1)
