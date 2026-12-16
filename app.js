'use strict'

function parse(text) {
  const lines=text.trim().split(/\r?\n/)
  if (lines.length<2 || lines.length>100) throw Error('Enter 2 to 100 stops.')
  return lines.map((line,i)=>{
    const fields=line.split(',').map(s=>s.trim())
    const [name,y,x]=fields
    if (fields.length!==3 || !name || !y || !x || !(Math.abs(+y)<=90 && Math.abs(+x)<=180))
      throw Error('Check name, latitude and longitude on line '+(i+1))
    return {name,lat:+y,lon:+x}
  })
}

function km(a,b) {
  const r=Math.PI/180
  const h=Math.sin((a.lat-b.lat)*r/2)**2+
    Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((a.lon-b.lon)*r/2)**2
  return 12742*Math.asin(Math.sqrt(Math.min(1,h)))
}

// Held-Karp: cost[mask, j] ends at j after visiting exactly mask.
// Stop zero stays outside the bitmask.
function exact(d) {
  const n=d.length, full=(1<<(n-1))-1
  const cost=new Float64Array((full+1)*n).fill(Infinity)
  const prev=new Uint8Array(cost.length)
  cost[0]=0
  for (let mask=0;mask<full;mask++) {
    for (let j=0;j<n;j++) {
      const base=cost[mask*n+j]
      if (!Number.isFinite(base)) continue
      for (let k=1;k<n;k++) {
        const bit=1<<(k-1)
        if (mask & bit) continue
        const next=(mask|bit)*n+k
        if (base+d[j][k]<cost[next]) {
          cost[next]=base+d[j][k]
          prev[next]=j
        }
      }
    }
  }
  let last=1, mask=full
  for (let j=2;j<n;j++)
    if (cost[full*n+j]+d[j][0]<cost[full*n+last]+d[last][0]) last=j
  const path=[0]
  while (mask) {
    path.push(last)
    const parent=prev[mask*n+last]
    mask^=1<<(last-1)
    last=parent
  }
  return [...path,0]
}

// Reverse a segment whenever its two boundary edges can be shortened.
function improve(path,d) {
  const n=path.length-1
  for (let pass=0;pass<100;pass++) {
    let changed=false
    for(let i=1;i<n-1;i++) for(let j=i+1;j<n;j++) {
      const a=path[i-1], b=path[i], c=path[j], e=path[j+1]
      if(d[a][c]+d[b][e]+1e-9<d[a][b]+d[c][e]) {
        path.splice(i,j-i+1,...path.slice(i,j+1).reverse())
        changed=true
      }
    }
    if (!changed) break
  }
  return path
}

function solve(points) {
  const d=points.map(a=>points.map(b=>km(a,b)))
  const original=[...points.keys(),0]
  const length=p=>p.slice(1).reduce((total,k,i)=>total+d[p[i]][k],0)
  const path=points.length<=15 ? exact(d) : improve(original.slice(),d)
  return {original,path,before:length(original),after:length(path)}
}

function geo(points,path) {
  // RFC 7946 §3.1.9: keep each line on one side of the date line.
  const lines=[]
  function segment(a,b) {
    const last=lines[lines.length-1]
    if (last && last[last.length-1][0]===a[0]) last.push(b)
    else lines.push([a,b])
  }
  for (let i=1;i<path.length;i++) {
    const {lon:x,lat:y}=points[path[i-1]]
    const {lon:u,lat:v}=points[path[i]]
    if (Math.abs(u-x)<=180) segment([x,y],[u,v])
    // A boundary stop can use either sign. Avoid zero-length cut pieces.
    else if (Math.abs(x)===180) segment([u>0?180:-180,y],[u,v])
    else if (Math.abs(u)===180) segment([x,y],[x>0?180:-180,v])
    else {
      const edge=x>0?180:-180
      const left=Math.abs(edge-x), right=Math.abs(-edge-u)
      const lat=y+(v-y)*left/(left+right)
      segment([x,y],[edge,lat])
      segment([-edge,lat],[u,v])
    }
  }
  const geometry=lines.length===1
    ? {type:'LineString',coordinates:lines[0]}
    : {type:'MultiLineString',coordinates:lines}
  return {type:'Feature',properties:{stops:path.map(i=>points[i].name)},geometry}
}

if (typeof module!=='undefined') module.exports={parse,km,solve,geo}
else {
  const $=id=>document.getElementById(id)
  const sample=$('points').value
  const g=$('map').getContext('2d')
  function clear() {
    g.clearRect(0,0,880,510)
    $('save').disabled=true
    for (const id of ['status','order','distance']) $(id).textContent=''
  }
  function run() {
    clear()
    let p
    try { p=parse($('points').value) }
    catch(e) { $('status').textContent=e.message; return }
    const {original,path,before,after}=solve(p)
    const x=p.map(t=>((t.lon-p[0].lon+540)%360-180)*Math.cos(p[0].lat*Math.PI/180))
    const y=p.map(t=>-t.lat)
    const range=a=>Math.max(...a)-Math.min(...a)
    const scale=Math.min(790/Math.max(.000001,range(x)),420/Math.max(.000001,range(y)))
    const center=a=>(Math.max(...a)+Math.min(...a))/2
    const cx=center(x), cy=center(y)
    const pos=i=>[440+(x[i]-cx)*scale,255+(y[i]-cy)*scale]
    for (const [route,color] of [[original,'#586375'],[path,'#c3abff']]) {
      g.beginPath()
      g.strokeStyle=color
      g.lineWidth=4
      route.forEach(i=>g.lineTo(...pos(i)))
      g.stroke()
    }
    g.font='bold 20px monospace'
    g.textAlign='center'
    path.slice(0,-1).forEach((i,k)=>{
      const [u,v]=pos(i)
      g.fillStyle=k?'#ebe6ff':'#6deace'
      g.beginPath()
      g.arc(u,v,18,0,2*Math.PI)
      g.fill()
      g.fillStyle='#121622'
      g.fillText(k+1,u,v+7)
    })
    $('distance').textContent=before.toFixed(2)+' → '+after.toFixed(2)+' km'
    $('order').textContent=path.map(i=>p[i].name).join(' → ')
    $('status').textContent=(p.length<=15?'Exact minimum':'2-opt estimate')+' · '+
      (before?100*(before-after)/before:0).toFixed(1)+'% saved'
    $('save').disabled=false
    $('save').onclick=()=>{
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([JSON.stringify(geo(p,path))],{type:'application/geo+json'}))
      a.download='loop.geojson'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),1000)
    }
  }
  $('points').oninput=clear
  $('run').onclick=run
  $('sample').onclick=()=>{ $('points').value=sample; run() }
  run()
}
