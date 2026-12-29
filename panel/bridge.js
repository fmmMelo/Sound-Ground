'use strict';
const premiere=window.__adobe_cep__, resolvePanel=window.soundGroundHost;
const hostName=premiere?'Premiere Pro':resolvePanel?'DaVinci Resolve Studio':'Standalone';
function evalHost(script) {
  return new Promise((ok,fail)=>premiere.evalScript(script,result=>{
    if(!result || result==='EvalScript error.' || result.indexOf('ERROR:')===0)
      fail(Error((result||'Premiere not responding').replace(/^ERROR:/,'')));
    else ok(result);
  }));
}
async function selectedAudio(){
  if(resolvePanel) return resolvePanel.send('selected');
  if(!premiere) throw Error('Select audio inside the editor or use Open file.');
  const path=await evalHost('sgSelected()');
  if(!/\.(wav|aiff?|mp3|m4a|flac|ogg)$/i.test(path)) throw Error('Choose an audio-only source.');
  const api=window.cep.fs;
  const stat=api.stat(path);
  if(stat.err || stat.data.size>60000000) throw Error('Choose a local audio file up to 60 MB.');
  const result=api.readFile(path,window.cep.encoding.Base64);
  if(result.err) throw Error('Cannot read selected source.');
  return {name:path.split(/[\\/]/).pop(),bytes:new Uint8Array(bytes64(result.data))};
}
function asBase64(data) {
  let text='';
  for(let i=0;i<data.length;i+=16384) text+=String.fromCharCode.apply(null,data.subarray(i,i+16384));
  return btoa(text);
}
async function deliver(action,data,title,track) {
  const name='SG-'+title.replace(/[^A-Za-z0-9_-]/g,'-').slice(0,35)+'-'+Date.now()+'.wav';
  if(resolvePanel) return resolvePanel.send(action,data,name,track);
  if(premiere) {
    const api=window.cep.fs;
    let dir=decodeURI(premiere.getSystemPath('myDocuments')).replace(/^file:\/\//,'');
    const win=navigator.platform.includes('Win');
    if(win) dir=dir.replace(/^\//,'');
    dir+='/Sound Ground';
    if(api.stat(dir).err && api.makedir(dir).err) throw Error('Cannot create Sound Ground in Documents.');
    let path=dir+'/'+name;
    if(action==='save') {
      const result=api.showSaveDialogEx('Export WAV',dir,['wav'],name);
      if(!result.data) return 'Cancelled.';
      path=result.data;
      if(!/\.wav$/i.test(path)) path+='.wav';
    }
    if(win) path=path.replace(/\//g,'\\');
    if(!api.stat(path).err) throw Error('Choose a new filename.');
    if(api.writeFile(path,asBase64(data),window.cep.encoding.Base64).err) throw Error('Cannot write WAV.');
    if(action==='save') return 'WAV saved.';
    return evalHost('sgAdd('+JSON.stringify(path)+','+(data.length-44)/288000+','+Number(track)+')');
  }
  if(action==='add') throw Error('Open the extension in Premiere or Resolve Studio to add.');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([data],{type:'audio/wav'}));
  link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  return 'WAV exported.';
}
