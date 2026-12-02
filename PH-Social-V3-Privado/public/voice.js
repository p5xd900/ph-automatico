'use strict';
(() => {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let active = null;
  const notice = 'O ditado usa o reconhecimento de voz do navegador; o áudio pode ser processado pelo fornecedor do navegador.';
  const setStatus = (form, message) => { const el = form.querySelector('#ai-voice-status'); if (el) el.textContent = message; };
  function finish(session, message) {
    if (active !== session) return;
    active = null;
    clearTimeout(session.timer);
    session.text.readOnly = false;
    session.send.disabled = false;
    session.button.setAttribute('aria-pressed', 'false');
    session.button.querySelector('span').textContent = 'Ditar';
    setStatus(session.form, message || 'Ditado finalizado. Revise o texto antes de enviar.');
  }
  function abort(session) {
    if (!session || active !== session) return;
    finish(session, 'Ditado interrompido.');
    try { session.recognition.abort(); } catch {}
  }
  function stop(session) {
    if (!session || active !== session || session.stopping) return;
    session.stopping = true;
    setStatus(session.form, 'Finalizando ditado…');
    session.button.querySelector('span').textContent = 'Finalizando…';
    session.timer = setTimeout(() => abort(session), 5000);
    try { session.recognition.stop(); } catch { abort(session); }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('#ai-mic');
    if (!button) return;
    const form = button.closest('form');
    if (!Recognition) { setStatus(form, 'Reconhecimento indisponível neste navegador. Tente o Chrome ou use Windows + H no campo de texto.'); return; }
    if (active) { stop(active); return; }
    const text = form.querySelector('textarea[name=message]');
    const send = form.querySelector('button[type=submit]');
    if (!text || !send || send.disabled || document.body.classList.contains('locked')) return;
    let recognition;
    try { recognition = new Recognition(); } catch { setStatus(form, 'Não foi possível iniciar o reconhecimento de voz.'); return; }
    const session = {form, button, text, send, recognition, prefix:text.value, stopping:false, timer:null};
    active = session;
    recognition.lang = 'pt-BR';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    text.readOnly = true;
    send.disabled = true;
    button.setAttribute('aria-pressed', 'true');
    button.querySelector('span').textContent = 'Parar';
    setStatus(form, 'Solicitando acesso ao microfone…');
    recognition.onstart = () => { if (active === session && !session.stopping) setStatus(form, 'Ouvindo… fale em português. Clique em Parar quando terminar.'); };
    recognition.onresult = e => {
      if (active !== session || !form.isConnected) return;
      const spoken = Array.from(e.results, r => r[0].transcript).join(' ').trim();
      const separator = session.prefix && !/\s$/.test(session.prefix) && spoken ? ' ' : '';
      text.value = (session.prefix + separator + spoken).slice(0, text.maxLength > 0 ? text.maxLength : 3000);
      if (text.maxLength > 0 && text.value.length >= text.maxLength) stop(session);
    };
    recognition.onerror = e => {
      const errors = {'not-allowed':'Permissão do microfone negada. Autorize o microfone nas configurações do navegador e tente novamente.', 'service-not-allowed':'Serviço de voz indisponível. Tente outro navegador.', 'audio-capture':'Microfone não encontrado. Confira a conexão e as permissões.', 'no-speech':'Nenhuma fala detectada. Tente novamente.', 'network':'Falha na conexão com o serviço de voz. Tente novamente.'};
      finish(session, errors[e.error] || 'O ditado foi interrompido. Você pode editar o texto ou tentar novamente.');
    };
    recognition.onend = () => finish(session);
    try { recognition.start(); } catch { finish(session, 'Não foi possível iniciar o microfone. Tente novamente.'); }
  });
  document.addEventListener('submit', e => {
    if (active && e.target === active.form) { e.preventDefault(); e.stopImmediatePropagation(); stop(active); }
  }, true);
  document.addEventListener('input', e => { if (active && e.target === active.text) stop(active); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) abort(active); });
  window.addEventListener('pagehide', () => abort(active));
  document.addEventListener('click', e => { if (active && e.target.closest('#logout, [data-action="nav"], [data-action="aiClear"], [data-action="aiPrompt"]')) abort(active); }, true);
  new MutationObserver(() => {
    if (active && (!active.form.isConnected || document.body.classList.contains('locked'))) abort(active);
    const form = document.getElementById('ai-form');
    if (form && !Recognition) { const button = form.querySelector('#ai-mic'); if(button && !button.disabled) { button.disabled = true; setStatus(form, 'Microfone indisponível neste navegador. Tente o Chrome ou o ditado do sistema (Windows + H).'); } }
  }).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['class']});
})();
