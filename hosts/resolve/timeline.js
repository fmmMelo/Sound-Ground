'use strict';
// Resolve uses absolute frame positions, including the timeline start TC.
function timecode(tc,rate,drop) {
  const fields=String(tc).split(/[:;]/).map(Number);
  if(fields.length!==4 || fields.some(x=>!Number.isFinite(x)) || !(rate>0))
    throw Error('Invalid timeline timecode or rate.');
  const [hours,minutes,seconds,frames]=fields;
  const fps=Math.round(rate), mins=hours*60+minutes;
  const skipped=(drop || tc.includes(';'))?Math.round(fps/15)*(mins-Math.floor(mins/10)):0;
  return (mins*60+seconds)*fps+frames-skipped;
}
function add(resolve,file,duration,track) {
  const project=resolve.GetProjectManager().GetCurrentProject();
  const timeline=project && project.GetCurrentTimeline();
  if(!timeline) throw Error('Open a timeline first.');
  const rate=parseFloat(timeline.GetSetting('timelineFrameRate') || project.GetSetting('timelineFrameRate'));
  const tc=timeline.GetCurrentTimecode();
  const drop=tc.includes(';') || String(timeline.GetSetting('timelineDropFrameTimecode'))==='1';
  const start=timeline.GetStartFrame()+timecode(tc,rate,drop)-timecode(timeline.GetStartTimecode(),rate,drop);
  const end=start+Math.ceil(duration*rate);
  if(!Number.isFinite(end) || end<=start || start<timeline.GetStartFrame()) throw Error('Invalid range.');
  let index=0;
  for(let i=1;i<=timeline.GetTrackCount('audio');i++) {
    if(track && track!==i) continue;
    if(timeline.GetIsTrackLocked('audio',i)) continue;
    const clips=timeline.GetItemListInTrack('audio',i);
    if(!Array.isArray(clips)) throw Error('Cannot read audio track.');
    if(!clips.some(item=>item.GetEnd()>start && item.GetStart()<end)) {index=i;break;}
  }
  if(!index) throw Error('No free audio track. Add or unlock a track.');
  const pool=project.GetMediaPool();
  const items=pool.ImportMedia([file]);
  if(!items || !items.length) throw Error('Resolve could not import the WAV.');
  const placed=pool.AppendToTimeline([{mediaPoolItem:items[0],mediaType:2,trackIndex:index,recordFrame:start}]);
  if(!placed || !placed.length || placed[0].GetStart()!==start) throw Error('Check WAV placement in Resolve.');
  return 'Added to A'+index+' at playhead.';
}
function selected(resolve) {
  const project=resolve.GetProjectManager().GetCurrentProject();
  const items=project && project.GetMediaPool().GetSelectedClips();
  if(!items || items.length!==1) throw Error('Select one audio file in the Media Pool.');
  return items[0].GetClipProperty('File Path');
}
module.exports={timecode,add,selected};
