const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('fs'),vm=require('vm');
const {add,timecode}=require('../hosts/resolve/timeline');
function premiere() {
  const item={nodeId:'new'};
  const tracks=[{clips:[{start:{seconds:2},end:{seconds:11}}]},{clips:[],isLocked:()=>true},{clips:[]}];
  tracks.numTracks=tracks.length;
  for(const t of tracks)t.clips.numItems=t.clips.length;
  const seq={
    audioTracks:tracks,timebase:'10584000000',getPlayerPosition:()=>({seconds:10}),
    overwriteClip(projectItem,seconds,v,i){
      assert.equal(i,2);assert.equal(seconds,'10');
      const clips=tracks[i].clips;
      clips.push({start:{seconds:10},end:{seconds:12},projectItem});clips.numItems++;
    }
  };
  const context={app:{project:{activeSequence:seq,importFiles:()=>true,rootItem:{findItemsMatchingMediaPath:()=>[item]}}}};
  vm.runInNewContext(fs.readFileSync('hosts/premiere/host.jsx','utf8'),context);
  return context;
}
test('Premiere skips collision and locked tracks',()=>{
  const p=premiere();
  assert.match(p.sgAdd('audio.wav',2,0),/Added to A3/);
  assert.match(p.sgAdd('audio.wav',2,0),/ERROR/);
});
test('Premiere never replaces an occupied requested track',()=>{
  const p=premiere();
  assert.match(p.sgAdd('audio.wav',2,1),/ERROR/);
  p.app.project.activeSequence=null;
  assert.match(p.sgAdd('audio.wav',2,0),/ERROR/);
});
test('Timecode at 23.976 and drop frame boundaries',()=>{
  assert.equal(timecode('01:00:01:12',23.976),86436);
  assert.equal(timecode('00:01:00;02',29.97),1800);
  assert.equal(timecode('00:10:00;00',29.97),17982);
  assert.equal(timecode('01:00:00;00',59.94),215784);
  assert.throws(()=>timecode('bad',24));
});
test('Resolve places only audio at absolute frame and honors explicit track',()=>{
  const tl={GetSetting:k=>k==='timelineFrameRate'?'24':'0',GetCurrentTimecode:()=>'01:00:01:12',
    GetStartFrame:()=>86400,GetStartTimecode:()=>'01:00:00:00',GetTrackCount:()=>3,
    GetIsTrackLocked:(_,i)=>i===1,GetItemListInTrack:(_,i)=>i===2?[{GetStart:()=>86440,GetEnd:()=>86500}]:[]};
  const pool={ImportMedia:()=>['item'],AppendToTimeline:([data])=>{
    assert.deepEqual(data,{mediaPoolItem:'item',mediaType:2,trackIndex:3,recordFrame:86436});
    return [{GetStart:()=>86436}];
  }};
  const resolve={GetProjectManager:()=>({GetCurrentProject:()=>({GetCurrentTimeline:()=>tl,GetMediaPool:()=>pool})})};
  assert.match(add(resolve,'audio.wav',1,0),/Added to A3/);
  assert.throws(()=>add(resolve,'audio.wav',1,2),/free/);
  assert.throws(()=>add(resolve,'audio.wav',1,1),/free/);
});
