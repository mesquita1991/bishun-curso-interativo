import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const port=4191,server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1','--directory','dist'],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<30;i++){try{if((await fetch('http://127.0.0.1:'+port+'/unified/audit.json')).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'allow'});const page=await context.newPage();let errors=[];page.on('pageerror',e=>errors.push(String(e)));
 const base='http://127.0.0.1:'+port+'/unified/';
 await page.addInitScript(()=>{if(!localStorage.getItem('bishun-atlas-v2'))localStorage.setItem('bishun-atlas-v2',JSON.stringify({'水':{box:2,due:1,tries:3,correct:2}}))});
 await page.goto(base);await page.getByRole('heading',{name:'Aprenda mandarim, uma etapa por vez.'}).waitFor();
 assert.equal(await page.locator('main .tiles .tile').count(),9);
 await page.getByRole('link',{name:'Continuar estudo'}).click();await page.getByRole('heading',{name:'Pessoa',exact:true}).waitFor();await page.getByRole('button',{name:'Pessoa',exact:true}).click();await page.getByRole('link',{name:'Próxima lição'}).click();await page.getByRole('heading',{name:'Água',exact:true}).waitFor();
 await page.getByRole('link',{name:'Escrever',exact:true}).click();await page.locator('#canvas').waitFor();await page.getByRole('button',{name:'Um traço'}).click();assert((await page.locator('#demo path').count())>1);
 await page.getByRole('link',{name:'Explorar',exact:true}).click();await page.locator('#resultCount').waitFor();await page.locator('#query').fill('água');await page.getByRole('link',{name:/水/}).first().click();await page.getByRole('heading',{name:'Ficha de 水'}).waitFor();await page.getByRole('button',{name:'Adicionar à revisão'}).click();
 await page.goto(base+'#module/001');await page.locator('main h1').waitFor();assert.equal(await page.locator('#moduleQuiz fieldset').count(),10);
 await page.goto(base+'#dialogue/01');await page.getByRole('heading',{name:'Apresentar-se',exact:true}).waitFor();assert.equal(await page.locator('#dQuiz fieldset').count(),7);assert.equal(await page.locator('#dOrder .entry').count(),3);await page.goto(base+'#graph/han%3A水');await page.locator('#selectedGraph').waitFor();assert((await page.locator('#edgeRows a').count())>0);await page.goto(base+'#profile');await page.getByRole('heading',{name:'Seu progresso'}).waitFor();const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('bishun-unified-v3')));assert(saved.completed['intro:人']);assert(saved.cards['han:水:meaning']);assert(saved.legacy['bishun-atlas-v2']);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.getByRole('button',{name:'Preparar offline'}).click();await page.getByText('Acervo central disponível no cache offline.').waitFor({timeout:60000});await context.setOffline(true);await page.goto(base+'#home');await page.getByRole('heading',{name:'Aprenda mandarim, uma etapa por vez.'}).waitFor();await page.goto(base+'#explore');await page.getByRole('heading',{name:'Atlas e dicionário'}).waitFor();await page.locator('#kind').selectOption('word');await page.locator('#query').fill('你好');await page.waitForFunction(()=>document.querySelector('#resultCount')?.textContent.includes('resultados'));await context.setOffline(false);
 await page.setViewportSize({width:1280,height:900});await page.goto(base+'#home');await page.getByRole('heading',{name:'Aprenda mandarim, uma etapa por vez.'}).waitFor();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);console.log('Unified browser: mobile, desktop, route, quiz, migration, offline OK');
}finally{await browser?.close();server.kill()}
