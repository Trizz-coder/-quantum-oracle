'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000;
const OWNERS={'travis':'Travis Peter Bartlett','nikkicourtorielle@gmail.com':'Nicole Courtorielle','jtlovesnikki1980@gmail.com':'Justin Thomas','mitchellkeenan43@gmail.com':'Mitchell Keenan','arielrose03@gmail.com':'Ariel Rose'};
const passwords=new Map(),sessions=new Map(),apiKeys=new Map(),projects=[];
const hash=(s,salt)=>crypto.scryptSync(s,salt,32).toString('hex');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
function json(res,code,obj){res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj));}
function body(req){return new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{r(JSON.parse(d||'{}'))}catch{r({})}});});}
const TEMPLATES={
 game:{name:'Game',prompt:'Build a playable browser game with score, levels, keyboard and touch controls.'},
 webpage:{name:'Web Page',prompt:'Build a beautiful responsive landing page with hero, features, pricing and contact sections.'},
 app:{name:'App',prompt:'Build a useful single-page app with add/edit/delete, search, and local persistence.'},
 api:{name:'API',prompt:'Build an API explorer app that documents endpoints and lets users test requests in the browser.'},
 chatbot:{name:'AI Chatbot',prompt:'Build an AI chatbot interface with message history, typing indicator and suggested prompts.'}};
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function templateApp(prompt,kind){
 const title=esc((prompt||'My Creation').slice(0,60));
 const extra=kind==='game'?`<canvas id=c width=640 height=400 style="background:#0b1026;max-width:100%"></canvas><p>Score: <b id=s>0</b> — click the orbs!</p><script>let x=320,y=200,sc=0;const c=document.getElementById('c'),g=c.getContext('2d');function draw(){g.clearRect(0,0,640,400);g.fillStyle='#7c5cff';g.beginPath();g.arc(x,y,26,0,7);g.fill();g.fillStyle='#fff';g.font='20px sans-serif';g.fillText('Quantum Orb',x-55,y+6);}draw();c.onclick=e=>{const r=c.getBoundingClientRect(),mx=(e.clientX-r.left)*640/r.width,my=(e.clientY-r.top)*400/r.height;if(Math.hypot(mx-x,my-y)<30){sc++;document.getElementById('s').textContent=sc;x=40+Math.random()*560;y=40+Math.random()*320;draw();}};</script>`
 :kind==='chatbot'?`<div id=chat style="text-align:left;max-width:560px;margin:auto"></div><input id=m placeholder="Ask something..." style="padding:12px;width:70%"><button onclick="send()">Send</button><script>function add(t,w){chat.innerHTML+='<p><b>'+w+':</b> '+t+'</p>'}add('Hello! I am your Oracle-built assistant.','AI');function send(){if(!m.value)return;add(m.value,'You');const q=m.value;m.value='';setTimeout(()=>add('You asked about: '+q+'. (Demo brain — connect an AI key for live answers.)','AI'),400);}</script>`
 :kind==='app'?`<input id=t placeholder="Add an item..." style="padding:12px"><button onclick="add()">Add</button><ul id=list style="text-align:left;max-width:480px;margin:20px auto"></ul><script>let items=JSON.parse(localStorage.getItem('qo')||'[]');function render(){list.innerHTML=items.map((x,i)=>'<li>'+x+' <button onclick="del('+i+')">x</button></li>').join('');localStorage.setItem('qo',JSON.stringify(items));}function add(){if(t.value){items.push(t.value);t.value='';render();}}function del(i){items.splice(i,1);render();}render();</script>`
 :`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;max-width:900px;margin:auto">${['Create','Preview','Download'].map(x=>`<div style="background:rgba(255,255,255,.08);padding:24px;border-radius:16px"><h3>${x}</h3><p>Built by Quantum Oracle from your imagination.</p></div>`).join('')}</div>`;
 return `<!DOCTYPE html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>${title}</title><style>body{font-family:system-ui;background:linear-gradient(135deg,#070816,#1b1040);color:#fff;text-align:center;padding:40px 20px}button{background:#7c5cff;color:#fff;border:0;padding:12px 20px;border-radius:10px;cursor:pointer}input{border-radius:10px;border:1px solid #444;background:#111;color:#fff}</style></head><body><h1>${title}</h1><p>${esc(prompt)}</p>${extra}<footer style="opacity:.6;margin-top:40px">Built with Quantum Oracle · Travis Peter Bartlett / Northwave Automation</footer></body></html>`;
}
async function aiBuild(prompt,kind){
 const sys='You are Quantum Oracle, an AI builder. Return ONLY one complete self-contained HTML file (inline CSS/JS, no external requests) that implements the request as a working browser app/game/page. No markdown fences. No malware, hacking, credential theft, or deceptive content.';
 const attempts=[];
 if(process.env.GEMINI_API_KEY){
  try{const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':process.env.GEMINI_API_KEY},body:JSON.stringify({systemInstruction:{parts:[{text:sys}]},contents:[{parts:[{text:`Template: ${kind}\nBuild: ${prompt}`}]}]}),signal:AbortSignal.timeout(45000)});
   const j=await r.json();const t=j?.candidates?.[0]?.content?.parts?.map(p=>p.text).join('')||'';
   if(r.ok&&t.includes('<'))return{code:clean(t),provider:'gemini'};attempts.push('gemini:'+r.status);}catch(e){attempts.push('gemini:error');}
 }
 if(process.env.OPENROUTER_API_KEY){
  try{const r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+process.env.OPENROUTER_API_KEY},body:JSON.stringify({model:'openrouter/free',messages:[{role:'system',content:sys},{role:'user',content:`Template: ${kind}\nBuild: ${prompt}`}]}),signal:AbortSignal.timeout(60000)});
   const j=await r.json();const t=j?.choices?.[0]?.message?.content||'';
   if(r.ok&&t.includes('<'))return{code:clean(t),provider:'openrouter/free'};attempts.push('openrouter:'+r.status);}catch(e){attempts.push('openrouter:error');}
 }
 return{code:templateApp(prompt,kind),provider:'built-in-template',note:attempts.length?'AI providers unavailable ('+attempts.join(', ')+') — built from template.':'No AI keys configured — built from template. Add GEMINI_API_KEY or OPENROUTER_API_KEY in Render Environment.'};
}
function clean(t){return t.replace(/^```html?\s*/i,'').replace(/```\s*$/,'').trim();}
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://x');
 try{
  if(u.pathname==='/api/health')return json(res,200,{ok:true,service:'quantum-oracle',owner:'Travis Peter Bartlett / Northwave Automation',aiConfigured:!!(process.env.GEMINI_API_KEY||process.env.OPENROUTER_API_KEY),providers:{gemini:!!process.env.GEMINI_API_KEY,openrouter:!!process.env.OPENROUTER_API_KEY},honest:'AI model is Gemini/OpenRouter; Quantum is the brand, not a quantum computer.'});
  if(u.pathname==='/api/templates')return json(res,200,{ok:true,templates:TEMPLATES});
  if(u.pathname==='/api/projects')return json(res,200,{ok:true,projects:projects.slice(-50).reverse()});
  if(u.pathname==='/api/build'&&req.method==='POST'){const b=await body(req);const prompt=String(b.prompt||'').slice(0,2000);const kind=TEMPLATES[b.template]?b.template:'webpage';
   if(!prompt)return json(res,400,{ok:false,error:'Tell Oracle what to build.'});
   if(/malware|ransomware|phishing|steal.*password|keylogger/i.test(prompt))return json(res,400,{ok:false,error:'Oracle will not build malware, phishing, or credential-theft tools.'});
   const out=await aiBuild(prompt,kind);const proj={id:crypto.randomUUID(),prompt,template:kind,provider:out.provider,createdAt:new Date().toISOString()};projects.push(proj);
   return json(res,200,{ok:true,...proj,code:out.code,note:out.note||null});}
  if(u.pathname==='/api/keys'&&req.method==='POST'){const b=await body(req);const name=String(b.name||'My App').slice(0,80);const scopes=Array.isArray(b.scopes)?b.scopes.slice(0,8):['build'];
   const key='qo_live_'+crypto.randomBytes(24).toString('hex');const id=crypto.randomUUID();
   apiKeys.set(id,{id,name,scopes,hash:sha(key),createdAt:new Date().toISOString()});
   return json(res,200,{ok:true,id,name,scopes,key,note:'Copy it now — shown once. Only its hash is stored server-side (memory; resets on restart until a database is added).'});}
  if(u.pathname==='/api/keys/verify'&&req.method==='POST'){const b=await body(req);const h=sha(String(b.key||''));const found=[...apiKeys.values()].find(k=>k.hash===h);
   return json(res,found?200:401,{ok:!!found,name:found?.name,scopes:found?.scopes});}
  if(u.pathname==='/api/login'&&req.method==='POST'){const b=await body(req);const id=String(b.email||'').trim().toLowerCase();const pw=String(b.password||'');
   if(!OWNERS[id])return json(res,403,{ok:false,error:'Owner/operator login only.'});
   if(pw.length<6)return json(res,400,{ok:false,error:'Password 6+ characters.'});
   if(!passwords.has(id)){const salt=crypto.randomBytes(16).toString('hex');passwords.set(id,{salt,hash:hash(pw,salt)});}
   else{const rec=passwords.get(id);if(hash(pw,rec.salt)!==rec.hash)return json(res,401,{ok:false,error:'Incorrect password.'});}
   const token=crypto.randomBytes(24).toString('hex');sessions.set(token,id);
   res.writeHead(200,{'Content-Type':'application/json','Set-Cookie':`qo_session=${token}; HttpOnly; Path=/; SameSite=Lax`});return res.end(JSON.stringify({ok:true,name:OWNERS[id]}));}
  // static
  const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
  const fp=path.join(__dirname,'public',path.basename(file));
  if(fs.existsSync(fp)){res.writeHead(200,{'Content-Type':fp.endsWith('.js')?'text/javascript':fp.endsWith('.css')?'text/css':'text/html'});return res.end(fs.readFileSync(fp));}
  return json(res,404,{ok:false,error:'Not found'});
 }catch(e){return json(res,500,{ok:false,error:'Oracle error — try again.'});}
});
server.listen(PORT,()=>console.log('Quantum Oracle listening on '+PORT));
