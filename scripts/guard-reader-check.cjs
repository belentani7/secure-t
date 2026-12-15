const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage()
 await p.goto('http://127.0.0.1:43127/estudiar/index.html')
 const urls=await p.evaluate(()=>Array.from(new Set([...document.links].map(a=>a.href).filter(h=>/semana-\d+-\w+.html$/.test(h)))))
 let passed=0
 await Promise.all(Array.from({length:5},async()=>{
 const t=await b.newPage()
 while(urls.length){
 const url=urls.pop()
 await t.goto(url)
 await t.waitForSelector('#leccion > *',{timeout:3000}).catch(()=>{})
 const s=await t.innerText('#estado')
 if(/no hay|error|no se|cargando/i.test(s) || !(await t.innerText('#leccion')).trim())console.log(url,s)
 else passed++
 }
 }))
 if(passed!==240) throw Error('Expected 240, received '+passed); console.log('Read',passed)
 }finally{await b.close()}
})()