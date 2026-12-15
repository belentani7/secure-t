const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const cases=require('../campus/workstation/turno.json')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 for(const width of [360,1366]){
 const p=await b.newPage({viewport:{width,height:800}})
 p.setDefaultTimeout(4500)
 p.on('pageerror',e=>console.log(e.message))
 const root='http://127.0.0.1:43127'
 await p.goto(root+'/campus/full/workstation/turno.html')
 await p.waitForSelector('label')
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.equal((await p.request.post(root+'/api/guard',{data:{id:99}})).status(),400)
 for(const c of cases){
 await p.locator('#records label').nth(c.evidence).click()
 await p.locator('#options label').nth(c.action).click()
 await p.click('#check')
 await p.waitForSelector('section')
 assert.match(await p.innerText('h3'),/resuelto|completado/)
 assert.match(await p.innerText('#status'),/servidor/)
 if(c.id<6)await p.click('#next')
 }
 await p.reload()
 await p.waitForSelector('label')
 assert.match(await p.innerText('#count'),/6 \/ 6/)
 await p.goto(root+'/estudiar/index.html')
 console.log(width,await p.title(),await p.locator('a[href*="semana-"]').count())
 }
 }finally{await b.close()}
})()