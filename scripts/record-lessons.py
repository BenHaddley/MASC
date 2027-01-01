"""Regenerate narration with the public LJ Speech voice. Requires piper-tts 1.3, ffmpeg and node.
python scripts/record-lessons.py /path/to/en_US-ljspeech-medium.onnx [lesson ids]
The voice JSON must be next to its ONNX file. Only MASC text goes into the recording.
"""
from pathlib import Path
import os,json,subprocess,sys,time
import onnxruntime as ort
from piper.voice import PiperVoice, PiperConfig
from piper.config import SynthesisConfig
plan = json.loads(subprocess.check_output(['node','--experimental-strip-types','--input-type=module','-e',"""
import {authored} from './src/core/lessons.ts'
import {material} from './src/core/speechPlan.ts'
import {pronounce} from './src/core/pronounce.ts'
const speak=s=>pronounce(s).replaceAll('std::','standard ').replaceAll('sqrt','square root').replace(/\\bhypot\\b/g,'hypotenuse').replaceAll('×',' times ').replaceAll('−',' minus ').replaceAll('÷',' divided by ').replaceAll('>=',' greater than or equal to ').replaceAll('<=',' less than or equal to ').replaceAll('==',' equals ').replaceAll('&&',' and ').replaceAll('||',' or ').replaceAll('°',' degrees ').replace(/\\bWh\\b/g,'watt hours').replace(/\\bIMU\\b/g,'I M U')
console.log(JSON.stringify({...Object.fromEntries(authored.map(l=>[l.id,material(l).map(speak)])),equations:authored.filter(l=>l.equation).map(l=>speak(l.equation[1]))}))
"""]))
model=sys.argv[1]
settings=ort.SessionOptions()
settings.intra_op_num_threads=int(os.environ.get('DUB_THREADS','1'))
settings.inter_op_num_threads=1
settings.add_session_config_entry('session.intra_op.allow_spinning','0')
engine=PiperVoice(session=ort.InferenceSession(model,sess_options=settings,providers=['CPUExecutionProvider']),config=PiperConfig.from_dict(json.load(open(model+'.json'))))
rate=engine.config.sample_rate
output=Path(os.environ.get('DUB_OUT','public/narration/course'))
output.mkdir(exist_ok=True,parents=True)
requested=sys.argv[2:] or list(dict.fromkeys(['f1','l2','l12','f4']+list(plan.keys())))
if 'DUB_STRIDE' in os.environ:
    requested=requested[::-1][int(os.environ.get('DUB_OFFSET','0'))::int(os.environ['DUB_STRIDE'])]
started=time.time()
for n,id in enumerate(requested):
    target=output/(id+'.mp3')
    cue=output/(id+'.json')
    if target.is_file() and cue.is_file() and len(sys.argv)==2:continue
    pcm=bytearray()
    marks=[0]
    for i,line in enumerate(plan[id]):
        if not line.strip(): raise ValueError((id,i))
        for chunk in engine.synthesize(line, syn_config=SynthesisConfig(length_scale=0.94)):
            pcm+=chunk.audio_int16_bytes
            pcm+=b'\0\0'*int(rate*.05)
        pcm+=b'\0\0'*int(rate*.16)
        marks.append(round(len(pcm)/(2*rate),3))
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(rate),'-ac','1','-i','-','-ar','22050','-b:a','32k','-codec:a','libmp3lame',str(target)],input=pcm,check=True)
    cue.write_text(json.dumps(marks)+'\n')
    print(n,id,marks[-1],round(time.time()-started,1),'s',flush=True)
