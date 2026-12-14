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
