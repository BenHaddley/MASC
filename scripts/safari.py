"""Run while safaridriver listens on loopback. No changes to Safari settings."""
import json, urllib.request as u, urllib.error, time, sys
def call(path,payload=None,verb=None):
    r=u.Request("http://127.0.0.1:4748/session"+path,method=verb,
                data=json.dumps(payload).encode() if payload is not None else None,
                headers={"Content-Type":"application/json"})
    try:
        with u.urlopen(r,timeout=30) as f:return json.load(f)["value"]
    except urllib.error.HTTPError as error:
        print(error.read().decode()[:700])
        raise SystemExit(1)
data=call('',{'capabilities':{'alwaysMatch':{'browserName':'safari'}}})
session='/'+data['sessionId']
print(data['capabilities']['browserVersion'])
def script(js):return call(session+'/execute/sync',{'script':js,'args':[]})
try:
    call(session+'/url',{'url':sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:5173/MASC/'})
    time.sleep(2)
    print(script("return [document.title,document.querySelectorAll('.module').length,window.speechSynthesis?.getVoices().length]"))
    script("document.querySelector('.hero a').click()")
    time.sleep(1)
    print(script("return [document.querySelector('article h1').textContent,document.body.scrollWidth<=innerWidth]"))
    result=call(session+'/element',{'using':'css selector','value':'button[aria-label="Play lesson"]'})
    call(session+'/element/'+next(iter(result.values()))+'/click',{})
    time.sleep(7)
    print(script("return [speechSynthesis.speaking,document.querySelector('.speaking')?.innerText.slice(0,90),document.querySelector('.alert')?.innerText]"))
    script("document.querySelector('[aria-label=Stop]').click()")
finally:
    call(session,verb='DELETE')
