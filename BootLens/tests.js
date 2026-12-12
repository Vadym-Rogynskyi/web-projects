const {spawnSync}=require('node:child_process'),assert=require('node:assert/strict')
function run(file,code){
 const r=spawnSync(process.execPath,['check.js',file,'--json'])
 assert.equal(r.status,code)
 return JSON.parse(r.stdout)
}
assert.deepEqual(run('broken.build',1).issues.map(x=>x.line),[5,6,12])
assert.equal(run('fixed.build',0).calls.length,3)
assert.equal(run('fixed.build',0).entries.length,4)
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bootlens-'))
try{
 const f=path.join(tmp,'case.build')
 function check(s,code){fs.writeFileSync(f,s);return run(f,code)}
 assert.equal(check('foo',2).calls.length,0)
 assert.equal(check('[+script] .script = {\nfoo &\n',1).issues.length,2)
 assert.equal(check('[+script] .script = {\nwaitfor /dev/ser1\n[pri=12] foo &\n}\nfoo',0).calls.length,1)
 assert.equal(check('[+script] .script = {\n/bin/foo\n}\n/usr/bin/foo',1).issues.length,1)
}finally{fs.rmSync(tmp,{recursive:true})}
