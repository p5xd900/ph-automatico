const {sb,row,decrypt,fail}=require('./server');
function validateTelegram(b){const token=String(b.token||'').trim(),chat=String(b.chat||'').trim();if(!/^\d{5,20}:[A-Za-z0-9_-]{20,100}$/.test(token)||! /^-?\d{1,20}$/.test(chat))fail(400,'Token ou ID do chat inválido.');return {token,chat}}
async function send(t,text){const r=await fetch('https://api.telegram.org/bot'+t.token+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:t.chat,text:String(text).slice(0,1000),disable_web_page_preview:true}),signal:AbortSignal.timeout(7000)});if(!r.ok||!(await r.json()).ok)fail(400,'Telegram recusou a mensagem. Inicie a conversa com seu bot e confira o ID.');}
async function notify(uid,text){try{const t=(await sb(row('ph_telegram',uid),{admin:true}))[0];if(t)await send(validateTelegram(JSON.parse(decrypt(t.cipher,uid))),text)}catch{/* notifications never retry or block publishing */}}
module.exports={validateTelegram,send,notify};
