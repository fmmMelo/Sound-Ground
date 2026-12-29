"""Smoke tests with local Chromium and mocked host transports."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
from threading import Thread
import tempfile
import wave
from playwright.sync_api import sync_playwright, expect

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(('127.0.0.1',0), partial(Handler, directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
root = f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    b=p.chromium.launch(executable_path='/usr/bin/chromium')
    for host in ('premiere','resolve','standalone'):
        errors=[]
        t=b.new_page(viewport={'width':390,'height':965})
        t.set_default_timeout(7000)
        t.on('pageerror',lambda e:errors.append(str(e)))
        if host=='premiere':
            t.add_init_script("""window.cep={encoding:{Base64:'base64'},fs:{
             stat:()=>({err:1}),makedir:()=>({err:0}),writeFile:(path,x)=>{window.byteCount=atob(x).length;return {err:0}}}};
             window.__adobe_cep__={getSystemPath:()=>'/Documents',evalScript:(s,done)=>{window.payload=s;done('Added to A2.')}};""")
        if host=='resolve':
            t.add_init_script("""window.soundGroundHost={send:(action,bytes,name,track)=>{
              window.payload=[action,name,track];window.byteCount=bytes.length;return 'Added to A2.'}};""")
        t.goto(f'{root}/{host}/com.soundground.panel/')
        expect(t.locator("#status")).to_contain_text("Ready")
        assert t.inner_text('#time')=='1.30s'
        t.click('#play')
        expect(t.locator("#status")).to_contain_text("Playing")
        t.click('#play')
        if host!='standalone':
            t.click('#settings');t.select_option('#track','2');t.click('#close');t.click('#add')
            expect(t.locator("#status")).to_contain_text("Added")
            assert t.evaluate('byteCount')==44+62400*6
            payload=t.evaluate('payload')
            if host=='resolve':assert payload[0]=='add' and payload[2]==2
            else:assert payload.startswith('sgAdd(') and payload.endswith(',1.3,2)')
        else:
            with t.expect_download() as download:t.click('#add')
            file=Path(tmp)/'test.wav'
            download.value.save_as(file)
            with wave.open(str(file)) as f:
                assert f.getparams()[:4]==(2,3,48000,62400)
                assert max(f.readframes(48000))>0
            t.set_input_files('#file',str(file))
            expect(t.locator("#sound")).to_have_text("test")
        t.click('#layer');t.click('#sounds button:nth-child(2)')
        t.wait_for_selector('.layer')
        assert t.locator('.layer').count()==2
        t.click('#reverse');t.click('#orbit')
        box=t.locator('#map').bounding_box()
        t.mouse.move(box['x']+25,box['y']+40);t.mouse.down()
        t.mouse.move(box['x']+255,box['y']+160,steps=14);t.mouse.up()
        assert t.inner_text('#pathName')=='Custom'
        t.click('#undo');assert t.inner_text('#pathName')=='Fly past'
        t.click('#redo');assert t.inner_text('#pathName')=='Custom'
        t.click('button[data-page=tweak]');t.click('#echo')
        t.click('button[data-page=tone]');t.click('#drive')
        assert t.evaluate('(async()=>{const a=await output();return a.duration>3 && a.getChannelData(0).some(x=>Math.abs(x)>.001)})()')
        for w in (310,390,805):
            t.set_viewport_size({'width':w,'height':740})
            t.click('button[data-page=specials]')
            assert t.evaluate("document.body.scrollWidth <= innerWidth && document.querySelector('main').scrollWidth <= document.querySelector('main').clientWidth")
        assert not errors,errors
        print(host,'passed')
        t.close()
    b.close()
server.shutdown()
