const fs=require('node:fs')
const html=fs.readFileSync(__dirname+'/index.html','utf8')
const analyze=Function('return '+html.slice(html.indexOf('function analyze'),html.indexOf('function render')))()
if(!process.argv[2]){console.error('Usage: node check.js FILE [--json]');process.exit(2)}
const result=analyze(fs.readFileSync(process.argv[2],'utf8'))
if(process.argv.includes('--json')) console.log(JSON.stringify(result,null,2))
else{
 console.log(result.calls.length+' launches   /   '+result.entries.length+' paths   /   '+result.issues.length+' findings')
 for(const x of result.issues)console.log('L'+x.line+'  '+x.title+'\n    '+x.hint)
 if(!result.issues.length)for(const x of result.calls) console.log('L'+x.line+'  Found declaration for '+x.cmd)
}
process.exitCode=result.issues.length?1:result.calls.length?0:2
