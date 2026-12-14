const test = require('node:test')
const assert = require('node:assert/strict')
const {parse,km,solve,geo}=require('./app.js')
test('short arc across date line',()=>assert.ok(Math.abs(km({lat:0,lon:179},{lat:0,lon:-179})-222.39)<.01))
test('invalid input fails',()=>{
  for(const s of ['A,1,2','A,,1\nB,2,4','A,91,1\nB,2,4']) assert.throws(()=>parse(s))
})
test('uncrosses a square and exports longitude first',()=>{
  const p=parse('A,1,2\nB,2,3\nC,1,3\nD,2,2')
  const r=solve(p)
  assert.ok(r.after<r.before && Math.abs(r.after-444.69)<.1)
  assert.deepEqual(geo(p,r.path).geometry.coordinates.at(-1),[2,1])
})
test('both solvers preserve stops and return to start',()=>{
  for(const n of [2,8,15,16,100]) {
    const p=Array.from({length:n},(_,i)=>({lat:i%9,lon:i*17%90}))
    const {path,before,after}=solve(p)
    assert.equal(path[0],0)
    assert.equal(path.at(-1),0)
    assert.deepEqual(path.slice(1,-1).sort((a,b)=>a-b),Array.from({length:n-1},(_,i)=>i+1))
    assert.ok(after<=before+1e-7)
  }
})
test('cuts both legs across the date line without adding stops',()=>{
  const p=parse('A,10,179\nB,16,-178')
  const feature=geo(p,solve(p).path)
  assert.deepEqual(feature.properties.stops,['A','B','A'])
  assert.deepEqual(feature.geometry,{type:'MultiLineString',coordinates:[
    [[179,10],[180,12]],
    [[-180,12],[-178,16],[-180,12]],
    [[180,12],[179,10]]
  ]})
})
test('stops on the boundary never produce singleton lines',()=>{
  const p=parse('A,0,180\nB,1,-180\nC,2,-179\nD,3,180\nE,4,179')
  const g=geo(p,[0,1,2,3,4,0]).geometry
  assert.equal(g.type,'MultiLineString')
  for(const line of g.coordinates) {
    assert.ok(line.length>=2)
    for(let i=1;i<line.length;i++) assert.ok(Math.abs(line[i][0]-line[i-1][0])<=180)
  }
  assert.deepEqual(geo(p,[0,2,0]).geometry,{
    type:'LineString',coordinates:[[-180,0],[-179,2],[-180,0]]
  })
})
