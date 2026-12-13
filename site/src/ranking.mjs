// Seven complete UTC days. Unknown rates carry no weight.
export function rankGames(rows, now=Date.now()) {
  const end = Math.floor(now/86400000)*86400000;
  const totals = new Map();
  for (const {day,id,...row} of rows) {
    const date = Date.parse(day);
    if (!(date>=end-7*86400000 && date<end)) continue;
    const sum = totals.get(id) || {};
    for(const [key,value] of Object.entries(row)){
      if(value!=null && Number.isFinite(+value) && +value>=0) sum[key]=(sum[key]||0)+Number(value);
    }
    totals.set(id,sum);
  }
  const scores = {};
  for(const [id,s] of totals){
    if(!(s.loads>=20)) continue;
    const metrics = [[30,s.ready,s.loads],[25,s.effective,s.measured],
      [20,s.visibleMs,120000*s.exits],[15,s.repeats,s.requests],[10,s.saves,s.requests]];
    let total=0, weight=0;
    for(const [w,n,d] of metrics) if(d && Number.isFinite(n)){
      total+=w*Math.min(1,n/d);
      weight+=w;
    }
    if(!weight) continue;
    const quality=Math.round(100*total/weight);
    scores[id]={quality,trend:Math.round(quality*(s.ready||0)),fast:s.ready>=.9*s.loads && s.loadMs>0 && s.loadMs/s.ready<3000};
  }
  return scores;
}
