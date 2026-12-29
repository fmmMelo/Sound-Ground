'use strict';
const {app,BrowserWindow,ipcMain,dialog}=require('electron');
const path=require('path'), fs=require('fs');
const integration=require('./WorkflowIntegration.node');
const timeline=require('./timeline');
let win,resolve;
function ensureAudio(data) {
  const bytes=Buffer.from(data);
  if(bytes.length<44 || bytes.length>27000000 || bytes.toString('ascii',0,4)!=='RIFF' ||
    bytes.toString('ascii',8,12)!=='WAVE' || bytes.readUInt32LE(40)!==bytes.length-44)
    throw Error('Invalid WAV.');
  return bytes;
}
app.whenReady().then(()=>{
  if(!integration.Initialize('com.soundground.panel')) throw Error('Start Sound Ground from Resolve Studio.');
  resolve=integration.GetResolve();
  if(!resolve) throw Error('Resolve bridge unavailable.');
  win=new BrowserWindow({width:422,height:980,minWidth:335,minHeight:460,backgroundColor:'#101012',
    webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,preload:path.join(__dirname,'preload.js')}});
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  ipcMain.handle('sg-audio',async(event,action,data,name,track)=>{
    if(event.sender!==win.webContents) throw Error('Invalid source.');
    if(action==='selected') {
      const file=timeline.selected(resolve);
      if(!/\.(wav|aiff?|mp3|m4a|flac|ogg)$/i.test(file) || fs.statSync(file).size>60000000)
        throw Error('Choose an audio file up to 60 MB.');
      return {name:path.basename(file),bytes:fs.readFileSync(file)};
    }
    const bytes=ensureAudio(data);
    if(!/^SG-[A-Za-z0-9_-]+\.wav$/.test(name)) throw Error('Invalid WAV name.');
    if(action==='save') {
      const result=await dialog.showSaveDialog(win,{defaultPath:name,filters:[{name:'Wave',extensions:['wav']}]});
      if(result.canceled) return 'Cancelled.';
      fs.writeFileSync(result.filePath,bytes);
      return 'WAV saved.';
    }
    if(action!=='add' || !Number.isInteger(track) || track<0 || track>128) throw Error('Invalid action.');
    const dir=path.join(app.getPath('documents'),'Sound Ground');
    fs.mkdirSync(dir,{recursive:true});
    const file=path.join(dir,name);
    fs.writeFileSync(file,bytes,{flag:'wx'});
    return timeline.add(resolve,file,(bytes.length-44)/288000,track);
  });
  return win.loadFile('index.html');
}).catch(e=>{dialog.showErrorBox('Sound Ground',e.message);app.quit();});
app.on('window-all-closed',()=>app.quit());
app.on('before-quit',()=>integration.CleanUp());
