const LIMIT=10;
const SIZES={square:[1024,1024],portrait:[768,1024],landscape:[1024,768]};
const STYLES={realistic:'ultra realistic photograph, natural skin texture, sharp focus, detailed',cinematic:'cinematic film still, dramatic lighting, shallow depth of field, detailed',anime:'beautiful anime illustration, vibrant, clean line art',digital:'premium digital art, painterly, rich detail'};
function dayKey(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function resetAt(){const now=new Date();const pkt=new Date(now.getTime()+5*3600e3);const next=Date.UTC(pkt.getUTCFullYear(),pkt.getUTCMonth(),pkt.getUTCDate()+1)-5*3600e3;return new Date(next).toISOString();}
function uid(req){const c=req.headers.get('cookie')||'';const m=c.match(/tasveer_uid=([a-zA-Z0-9-]+)/);return m?m[1]:crypto.randomUUID();}
async function used(env,id){if(!env.TASVEER_KV)return 0;const v=await env.TASVEER_KV.get(id+':'+dayKey());return parseInt(v||'0',10)||0;}
function json(obj,status,id){return new Response(JSON.stringify(obj),{status:status||200,headers:{'content-type':'application/json','set-cookie':'tasveer_uid='+id+'; Path=/; Max-Age=31536000; SameSite=Lax; Secure'}});}
function b64(bytes){let s='';const a=new Uint8Array(bytes);for(let i=0;i<a.length;i+=8192){s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));}return btoa(s);}
async function toDataUrl(result){if(result&&result.image)return 'data:image/jpeg;base64,'+result.image;if(result instanceof ArrayBuffer)return 'data:image/jpeg;base64,'+b64(result);if(result&&typeof result.getReader==='function'){return 'data:image/jpeg;base64,'+b64(await new Response(result).arrayBuffer());}throw new Error('AI ne image wapas nahi bheji, dobara try karein');}
function parseDataUrl(d){const m=/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(d||'');if(!m)throw new Error('Photo sahi format mein nahi hai');const bin=atob(m[2]);const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return{type:m[1],bytes};}
async function fluxEdit(env,prompt,dataUrl,w,h){const img=parseDataUrl(dataUrl);const form=new FormData();form.append('prompt',prompt);form.append('width',String(w));form.append('height',String(h));form.append('input_image_0',new Blob([img.bytes],{type:img.type}),'reference.jpg');const fr=new Response(form);const result=await env.AI.run('@cf/black-forest-labs/flux-2-klein-4b',{multipart:{body:fr.body,contentType:fr.headers.get('content-type')}});return toDataUrl(result);}
export default{async fetch(req,env){const url=new URL(req.url);const id=uid(req);try{
if(url.pathname==='/api/limit'){const u=await used(env,id);return json({remaining:Math.max(0,LIMIT-u),limit:LIMIT,resetAt:resetAt()},200,id);}
if(url.pathname==='/api/generate'||url.pathname==='/api/edit'){
if(req.method!=='POST')return json({error:'Method not allowed'},405,id);
const body=await req.json();const prompt=String(body.prompt||'').trim().slice(0,1500);
if(!prompt)return json({error:'Pehle prompt likhein'},400,id);
const u=await used(env,id);if(u>=LIMIT)return json({error:'Aap ki aaj ki limit khatam ho gayi hai, kal phir try karein',remaining:0,resetAt:resetAt()},429,id);
const size=SIZES[body.size]||SIZES.square;const style=STYLES[body.style]||STYLES.realistic;let imageDataUrl;
if(url.pathname==='/api/edit'){
if(!body.imageDataUrl)return json({error:'Pehle photo attach karein'},400,id);
imageDataUrl=await fluxEdit(env,'Edit this photo exactly as requested: '+prompt+'. Keep the same person and the same face unchanged, photorealistic, high quality.',body.imageDataUrl,size[0],size[1]);
}else if(body.referenceDataUrl){
imageDataUrl=await fluxEdit(env,'Create a new photorealistic image of the exact same person from the reference photo, following this instruction: '+prompt+'. Keep the face, facial features and identity completely unchanged, do not alter the face. Style: '+style,size[0],size[1]);
}else{
const f=new FormData();f.append('prompt',prompt+', '+style);f.append('width',String(size[0]));f.append('height',String(size[1]));const fr=new Response(f);const result=await env.AI.run('@cf/black-forest-labs/flux-2-klein-4b',{multipart:{body:fr.body,contentType:fr.headers.get('content-type')}});
imageDataUrl=await toDataUrl(result);
}
let remaining=LIMIT-u-1;
if(env.TASVEER_KV)await env.TASVEER_KV.put(id+':'+dayKey(),String(u+1),{expirationTtl:172800});
return json({imageDataUrl,remaining,resetAt:resetAt()},200,id);
}
return new Response(HTML,{headers:{'content-type':'text/html;charset=utf-8','set-cookie':'tasveer_uid='+id+'; Path=/; Max-Age=31536000; SameSite=Lax; Secure'}});
}catch(e){const u=await used(env,id).catch(()=>0);return json({error:'Masla aa gaya: '+String(e&&e.message||e).slice(0,300),remaining:Math.max(0,LIMIT-u),resetAt:resetAt()},500,id);}}};
const HTML=`<!doctype html><html lang='ur'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1,viewport-fit=cover'><title>TasveerAI</title><style>
*{box-sizing:border-box}html,body{height:100%}body{margin:0;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#fff;color:#0d0d0d;display:flex;flex-direction:column}
header{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #ececec}.logo{font-size:19px;font-weight:700}.logo span{color:#8a6d1f}.sp{flex:1}.limit{font-size:12.5px;color:#5d5d5d;background:#f4f4f4;border-radius:999px;padding:7px 11px;white-space:nowrap}.hbtn{border:1px solid #e3e3e3;background:#fff;border-radius:999px;padding:8px 13px;font-size:13.5px;cursor:pointer;font-weight:600}
#chat{flex:1;overflow-y:auto;padding:24px 16px 20px}.inner{max-width:768px;margin:0 auto}.welcome{text-align:center;margin:12vh 0 8px}.welcome h1{font-size:30px;font-weight:600;margin:0 0 10px}.welcome p{color:#5d5d5d;line-height:1.6;margin:0}
.msg{margin:22px 0;display:flex;flex-direction:column}.msg.user{align-items:flex-end}.bubble{background:#f4f4f4;border-radius:20px;padding:11px 16px;max-width:85%;line-height:1.55;white-space:pre-wrap;word-break:break-word}.bubble img{max-width:220px;border-radius:14px;display:block;margin-bottom:8px}
.msg.ai{align-items:flex-start}.ai .who{font-weight:700;margin-bottom:8px}.ai img.gen{width:min(512px,100%);border-radius:16px;border:1px solid #ececec;display:block}.acts{margin-top:10px;display:flex;gap:8px}.acts a{text-decoration:none;color:#0d0d0d;border:1px solid #e3e3e3;border-radius:999px;padding:8px 14px;font-size:13.5px;font-weight:600}.err{color:#b3261e;line-height:1.6}.dots{color:#5d5d5d}.dots i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#9a9a9a;margin-right:4px;animation:b 1.2s infinite}.dots i:nth-child(2){animation-delay:.15s}.dots i:nth-child(3){animation-delay:.3s}@keyframes b{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-5px);opacity:1}}
.composer{padding:8px 16px calc(14px + env(safe-area-inset-bottom))}.cinner{max-width:768px;margin:0 auto}.chips{display:flex;gap:7px;flex-wrap:wrap;margin:0 4px 9px}.chip{border:1px solid #e3e3e3;background:#fff;color:#3d3d3d;border-radius:999px;padding:6px 12px;font-size:13px;cursor:pointer}.chip.on{background:#0d0d0d;color:#fff;border-color:#0d0d0d}
.banner{display:none;background:#fdf0ef;border:1px solid #f2c6c2;color:#7a1f1a;border-radius:14px;padding:12px 14px;margin-bottom:10px;text-align:center;line-height:1.6;font-size:14.5px}.banner b{font-size:17px}
.attach{display:none;align-items:center;gap:10px;margin:0 4px 9px;font-size:13.5px;color:#5d5d5d}.attach img{width:52px;height:52px;object-fit:cover;border-radius:12px;border:1px solid #e3e3e3}.attach button{border:0;background:#f4f4f4;width:26px;height:26px;border-radius:50%;cursor:pointer;font-size:14px}
.box{display:flex;align-items:flex-end;gap:6px;border:1px solid #e3e3e3;border-radius:28px;padding:7px 7px 7px 10px;box-shadow:0 2px 14px #0000000d;background:#fff}.box:focus-within{border-color:#c9c9c9}
.plus{flex:none;width:38px;height:38px;border-radius:50%;border:0;background:transparent;font-size:24px;line-height:1;cursor:pointer;color:#3d3d3d}.plus:hover{background:#f4f4f4}textarea{flex:1;border:0;outline:none;resize:none;font:inherit;font-size:16px;line-height:1.45;padding:8px 2px;max-height:140px;background:transparent}
.send{flex:none;width:38px;height:38px;border-radius:50%;border:0;background:#0d0d0d;color:#fff;font-size:18px;cursor:pointer}.send:disabled{background:#d9d9d9;cursor:default}.hint{text-align:center;color:#8e8e8e;font-size:12px;margin-top:9px}
#hist{position:fixed;inset:0;background:#0008;display:none;z-index:20}.sheet{position:absolute;right:0;top:0;bottom:0;width:min(420px,92vw);background:#fff;padding:20px;overflow-y:auto}.sheet h2{margin:0 0 4px;font-size:20px}.sheet .sub{color:#5d5d5d;font-size:14px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}.item img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;display:block}.item p{font-size:12px;color:#5d5d5d;margin:6px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.item a{display:block;text-align:center;border:1px solid #e3e3e3;border-radius:999px;padding:7px;text-decoration:none;color:#0d0d0d;font-size:13px;font-weight:600}.empty{color:#5d5d5d;text-align:center;padding:36px 8px;line-height:1.7}input[type=file]{display:none}
</style></head><body>
<header><div class='logo'>Tasveer<span>AI</span></div><div class='sp'></div><div class='limit' id='limitBadge'>Limit: …/10</div><button class='hbtn' id='histBtn'>History</button></header>
<div id='chat'><div class='inner' id='msgs'><div class='welcome' id='welcome'><h1>Aaj kya tasveer banayein?</h1><p>Neeche prompt likhein, tasveer yahin chat mein ban kar aaye gi.<br>Apni photo attach karein to AI face bilkul wohi rakh kar prompt ke hisaab se nayi tasveer banaye ga.</p></div></div></div>
<div class='composer'><div class='cinner'>
<div class='banner' id='limitBanner'>Aap ki aaj ki limit khatam ho gayi hai, kal phir try karein<br>Limit dobara milne mein: <b id='countdown'>--:--:--</b></div>
<div class='chips' id='chips'><button class='chip on' data-k='size' data-v='square'>Square</button><button class='chip' data-k='size' data-v='portrait'>Portrait</button><button class='chip' data-k='size' data-v='landscape'>Landscape</button><button class='chip on' data-k='style' data-v='realistic'>Realistic</button><button class='chip' data-k='style' data-v='cinematic'>Cinematic</button><button class='chip' data-k='style' data-v='anime'>Anime</button><button class='chip' data-k='style' data-v='digital'>Digital Art</button></div>
<div class='attach' id='attach'><img id='attachImg'><span>Photo attach ho gayi — face wohi rakha jayega</span><button id='attachX' title='Hatayein'>×</button></div>
<div class='box'><button class='plus' id='plus' title='Photo attach karein'>+</button><textarea id='prompt' rows='1' placeholder='Tasveer ke liye prompt likhein…'></textarea><button class='send' id='send' title='Bhejein'>↑</button></div>
<div class='hint'>Roz ki limit 10 tasveerein · Photo attach kar ke edit bhi kar sakte hain</div>
</div></div><input type='file' id='file' accept='image/*'>
<div id='hist'><div class='sheet'><button class='hbtn' id='histX' style='float:right'>Band karein</button><h2>History</h2><div class='sub'>Aap ki banayi hui tasveerein</div><div class='grid' id='histGrid'></div><div class='empty' id='histEmpty'>Abhi koi tasveer nahi bani.</div></div></div>
<script>
var size='square',style='realistic',attached=null,resetAt=null,busy=false;
function $(i){return document.getElementById(i)}
$('chips').addEventListener('click',function(e){var b=e.target;if(!b.dataset||!b.dataset.k)return;document.querySelectorAll('.chip[data-k="'+b.dataset.k+'"]').forEach(function(c){c.classList.remove('on')});b.classList.add('on');if(b.dataset.k==='size')size=b.dataset.v;else style=b.dataset.v});
function setLimit(remaining,reset){if(typeof remaining==='number')$('limitBadge').textContent='Aaj ki bachi hui limit: '+remaining+'/10';if(reset)resetAt=reset;$('limitBanner').style.display=(remaining===0)?'block':'none';tick()}
function tick(){if(!resetAt)return;var d=new Date(resetAt)-new Date();if(d<0)d=0;var h=Math.floor(d/3600000),m=Math.floor(d%3600000/60000),s=Math.floor(d%60000/1000);$('countdown').textContent=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')}
setInterval(tick,1000);
fetch('/api/limit').then(function(r){return r.json()}).then(function(d){setLimit(d.remaining,d.resetAt)}).catch(function(){});
function scrollDown(){$('chat').scrollTop=$('chat').scrollHeight}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}
function addUser(text,img){var w=$('welcome');if(w)w.remove();var d=document.createElement('div');d.className='msg user';d.innerHTML='<div class="bubble">'+(img?'<img src="'+img+'">':'')+esc(text)+'</div>';$('msgs').appendChild(d);scrollDown()}
function addAi(html){var d=document.createElement('div');d.className='msg ai';d.innerHTML='<div class="who">TasveerAI</div>'+html;$('msgs').appendChild(d);scrollDown();return d}
$('plus').onclick=function(){$('file').click()};
$('file').onchange=function(e){var f=e.target.files[0];if(!f)return;var img=new Image();var url=URL.createObjectURL(f);img.onload=function(){var scale=Math.min(1,1024/Math.max(img.width,img.height));var c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);attached=c.toDataURL('image/jpeg',0.88);$('attachImg').src=attached;$('attach').style.display='flex';$('prompt').focus()};img.src=url;e.target.value=''};
$('attachX').onclick=function(){attached=null;$('attach').style.display='none'};
function saveHistory(src,prompt){var img=new Image();img.onload=function(){var scale=Math.min(1,640/Math.max(img.width,img.height));var c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);var list=[];try{list=JSON.parse(localStorage.getItem('tasveer_history')||'[]')}catch(e){}list.unshift({src:c.toDataURL('image/jpeg',0.8),prompt:prompt,ts:Date.now()});list=list.slice(0,30);while(list.length){try{localStorage.setItem('tasveer_history',JSON.stringify(list));break}catch(e){list.pop()}}};img.src=src}
function renderHistory(){var list=[];try{list=JSON.parse(localStorage.getItem('tasveer_history')||'[]')}catch(e){}$('histEmpty').style.display=list.length?'none':'block';$('histGrid').innerHTML=list.map(function(it){return '<div class="item"><img src="'+it.src+'"><p>'+esc(it.prompt||'')+'</p><a href="'+it.src+'" download="tasveer-ai.jpg">Download</a></div>'}).join('')}
$('histBtn').onclick=function(){renderHistory();$('hist').style.display='block'};
$('histX').onclick=function(){$('hist').style.display='none'};
$('hist').addEventListener('click',function(e){if(e.target===$('hist'))$('hist').style.display='none'});
async function send(){if(busy)return;var p=$('prompt').value.trim();if(!p){$('prompt').focus();return}var img=attached;addUser(p,img);$('prompt').value='';$('prompt').style.height='auto';attached=null;$('attach').style.display='none';busy=true;$('send').disabled=true;var wait=addAi('<div class="dots"><i></i><i></i><i></i> Tasveer ban rahi hai…</div>');
try{var r=await fetch('/api/generate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:p,size:size,style:style,referenceDataUrl:img})});var d=await r.json();if(typeof d.remaining==='number')setLimit(d.remaining,d.resetAt);if(!r.ok)throw new Error(d.error||'Masla aa gaya');
wait.innerHTML='<div class="who">TasveerAI</div><img class="gen" src="'+d.imageDataUrl+'"><div class="acts"><a href="'+d.imageDataUrl+'" download="tasveer-ai.jpg">⬇ Download</a></div>';saveHistory(d.imageDataUrl,p);scrollDown();
}catch(e){wait.innerHTML='<div class="who">TasveerAI</div><div class="err">'+esc(e.message)+'</div>';scrollDown()}finally{busy=false;$('send').disabled=false;$('prompt').focus()}}
$('send').onclick=send;
$('prompt').addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}});
$('prompt').addEventListener('input',function(){this.style.height='auto';this.style.height=Math.min(140,this.scrollHeight)+'px'});
</script></body></html>`;
