const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('soundGroundHost',{
  send:(action,data,name,track)=>ipcRenderer.invoke('sg-audio',action,data,name,track)
});
