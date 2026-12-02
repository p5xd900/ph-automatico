const {auth,start,error,getKey}=require('../lib/server');
const BASE='https://zernio.com/api/v1';
const allowed=new Set(['instagram','facebook','tiktok','youtube','linkedin']);
function fail(status,message){const e=new Error(message);e.status=status;throw e}
async function upstream(apiKey,path,method='GET',body,key){const r=await fetch(BASE+path,{method,headers:{Authorization:`Bearer ${apiKey}`,Accept:'application/json',...(body?{'Content-Type':'application/json'}:{}),...(key?{'Idempotency-Key':key}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(22000)});const j=await r.json().catch(()=>null);if(!r.ok||!j){const msg=typeof j?.error==='string'?j.error:typeof j?.message==='string'?j.message:'Falha na resposta do Zernio';fail(r.ok?502:r.status,msg.slice(0,350))}return j}
const account=a=>({id:String(a._id||a.id||''),platform:a.platform,username:a.username||a.displayName||'',active:a.isActive!==false&&a.needsReconnection!==true&&a.enabled!==false});
const post=p=>({id:String(p._id||p.id||''),content:p.content||p.title||'',status:p.status||'unknown',scheduledFor:p.scheduledFor||null,platforms:(p.platforms||[]).map(x=>({platform:x.platform,status:x.status,username:x.username||'',error:x.errorMessage||''}))});
module.exports=async(req,res)=>{let apiKey='';try{const b=start(req,res),m=await auth(req);apiKey=await getKey(m.user_id);
if(b.action==='accounts'){const j=await upstream(apiKey,'/accounts?platforms=instagram,facebook,tiktok,youtube,linkedin&limit=100');return res.status(200).json({accounts:(j.accounts||[]).map(account).filter(a=>a.id&&allowed.has(a.platform)),more:!!j.pagination?.nextCursor})}
if(b.action==='posts'){const j=await upstream(apiKey,'/posts?limit=50&view=summary');return res.status(200).json({posts:(j.posts||[]).map(post),more:!!j.pagination?.nextCursor||!!j.pagination?.hasMore})}
if(b.action!=='schedule')fail(400,'Ação inválida.');
if(!allowed.has(b.platform)||typeof b.accountId!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(b.accountId))fail(400,'Conta inválida.');
if(typeof b.requestId!=='string'||!/^[a-zA-Z0-9-]{10,100}$/.test(b.requestId))fail(400,'Identificador inválido.');
const t=Date.parse(b.scheduledFor);if(!Number.isFinite(t)||t<Date.now()+120000)fail(400,'Agende para pelo menos 2 minutos no futuro.');
const content=typeof b.content==='string'?b.content.trim():'';if(content.length>10000)fail(400,'Legenda muito longa.');
let mediaItems=[];if(b.mediaUrl){let u;try{u=new URL(b.mediaUrl)}catch{fail(400,'URL de mídia inválida.')}if(u.protocol!=='https:'||u.username||u.password||!['image','video'].includes(b.mediaType))fail(400,'Use URL HTTPS de mídia e formato válido.');mediaItems=[{url:u.href,type:b.mediaType}]}
if(!content&&!mediaItems.length)fail(400,'Informe legenda ou mídia.');if(['instagram','tiktok','youtube'].includes(b.platform)&&!mediaItems.length)fail(400,'Esta rede exige mídia.');if(b.platform==='youtube'&&b.mediaType!=='video')fail(400,'YouTube exige vídeo.');
const j=await upstream(apiKey,'/accounts?platforms=instagram,facebook,tiktok,youtube,linkedin&limit=100');if(!(j.accounts||[]).map(account).some(a=>a.id===b.accountId&&a.platform===b.platform&&a.active))fail(400,'Conta não autorizada ou indisponível.');
const result=await upstream(apiKey,'/posts','POST',{content,platforms:[{platform:b.platform,accountId:b.accountId}],scheduledFor:new Date(t).toISOString(),timezone:'America/Sao_Paulo',...(mediaItems.length?{mediaItems}:{})},b.requestId);
return res.status(200).json({post:result.post?post(result.post):{id:result.postId||'',status:'unknown'}});
}catch(e){if(apiKey&&e.status)e.message=String(e.message).replaceAll(apiKey,'[oculto]');return error(res,e)}};
