// Opt-in, local inspection view; absent from the normal game interface.
const enabled=new URLSearchParams(location.search).get('qa')==='1';
const intervals=[],costs=[];let previous=0,updated=0;
let output;if(enabled){output=document.createElement('output');output.id='diagnostics';document.body.append(output)}
export function recordFrame(now,cost){if(!enabled||document.hidden)return;if(previous&&now-previous<1000){intervals.push(now-previous);costs.push(cost);if(intervals.length>180){intervals.shift();costs.shift()}}previous=now;if(now-updated<1000||intervals.length<30)return;updated=now;const sorted=[...costs].sort((a,b)=>a-b),mean=intervals.reduce((a,b)=>a+b)/intervals.length;output.textContent=`${Math.round(1000/mean)} fps · render p95 ${sorted[Math.floor(sorted.length*.95)].toFixed(1)} ms · ${intervals.length} frames`;}

if(enabled){
 const stats={readyMs:null,longTasks:0,maxLongTaskMs:0};
 try{new PerformanceObserver(list=>{for(const e of list.getEntries()){stats.longTasks++;stats.maxLongTaskMs=Math.max(stats.maxLongTaskMs,e.duration)}}).observe({type:'longtask',buffered:true})}catch{}
 const metrics=document.createElement('pre');metrics.id='startup-metrics';metrics.style.cssText='position:fixed;bottom:30px;left:4px;z-index:99999;background:#fff;color:#123;font:11px monospace;pointer-events:none';document.body.append(metrics);
 setInterval(()=>{const button=document.getElementById('startButton');if(stats.readyMs===null&&button&&!button.disabled)stats.readyMs=Math.round(performance.now());const rs=performance.getEntriesByType('resource');metrics.textContent=JSON.stringify({...stats,resourceCount:rs.length,transferBytes:rs.reduce((n,r)=>n+r.transferSize,0),decodedBytes:rs.reduce((n,r)=>n+r.decodedBodySize,0),heapBytes:performance.memory?.usedJSHeapSize||null});},100);
}
