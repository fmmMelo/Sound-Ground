// ExtendScript (ES3). No QE DOM or ripple insert.
function sgSelected() {
    try {
        var seq=app.project.activeSequence;
        if(!seq) return "ERROR:Open a sequence first.";
        var items=seq.getSelection();
        for(var i=0;i<items.length;i++) {
            if(items[i].mediaType==="Audio" && items[i].projectItem)
                return items[i].projectItem.getMediaPath();
        }
        return "ERROR:Select an audio clip in the sequence.";
    } catch(e) { return "ERROR:"+e; }
}
function sgAdd(path,duration,requested) {
    try {
        var project=app.project, seq=project.activeSequence;
        if(!seq) return "ERROR:Open a sequence first.";
        var pos=seq.getPlayerPosition(), start=pos.seconds;
        var frame=Number(seq.timebase)/254016000000;
        if(!(duration>0 && frame>0 && start>=0)) return "ERROR:Invalid clip or playhead.";
        var end=start+Math.ceil(duration/frame)*frame;
        var tracks=seq.audioTracks, index=-1;
        for(var i=0;i<tracks.numTracks;i++) {
            if(requested && i+1!==requested) continue;
            var track=tracks[i], clips=track.clips, free=true;
            if(track.isLocked && track.isLocked()) continue;
            for(var j=0;j<clips.numItems;j++) {
                if(clips[j].end.seconds>start+0.000001 && clips[j].start.seconds<end-0.000001) {
                    free=false;
                    break;
                }
            }
            if(free) { index=i; break; }
        }
        if(index<0) return "ERROR:No free audio track. Add or unlock a track.";
        if(!project.importFiles([path],true,project.rootItem,false)) return "ERROR:Premiere could not import the WAV.";
        var hits=project.rootItem.findItemsMatchingMediaPath(path,1);
        if(!hits || !hits.length) return "ERROR:Imported WAV not found in project.";
        var item=hits[0];
        seq.overwriteClip(item,String(start),0,index);
        var placed=tracks[index].clips;
        for(var k=0;k<placed.numItems;k++) {
            if(placed[k].projectItem && placed[k].projectItem.nodeId===item.nodeId &&
                Math.abs(placed[k].start.seconds-start)<frame)
                return "Added to A"+(index+1)+" at playhead.";
        }
        return "ERROR:WAV imported. Check track lock and channel layout.";
    } catch(e) { return "ERROR:"+e; }
}
