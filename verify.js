{
let key = location.hash.slice(1);
try { if (key) { sessionStorage.setItem('bom-key', key); history.replaceState(null, '', location.pathname); } else key = sessionStorage.getItem('bom-key') || ''; } catch {}   // 개인 열쇠가 주소에 남아 방문 분석으로 넘어가지 않게 바로 지움. 새로고침해도 이 탭에서는 이어짐
const $ = i => document.getElementById(i), demo = !window.API_URL;
const show = id => { ['start','num','done','bad'].forEach(x => $(x).hidden = x !== id); scrollTo({ top: 0, behavior: 'instant' }); $(id).querySelector('h1').focus({ preventScroll: true }); };
const post = async d => {
  if (demo) return { ok: true, done: d.type === 'verify' };
  try {
    const r = await fetch(window.API_URL, { method: 'POST', signal: AbortSignal.timeout(40000), body: JSON.stringify({ ...d, key }) }), o = await r.json();
    return o;
  } catch { return { ok: false, message: '연결이 끊겼어요. 인터넷을 확인하고 다시 눌러주세요.' }; }
};
const run = async (btn, text, err, d) => {
  if (btn.disabled) return; const t = btn.textContent; btn.disabled = true; btn.textContent = text; err.textContent = '';
  const o = await post(d); btn.disabled = false; btn.textContent = t;
  if (!o.ok) { err.textContent = o.message || '잠시 뒤 다시 눌러주세요.'; return; }
  if (o.done) { $('fake').hidden = !demo; show('done'); }
  return o;
};
$('start').onsubmit = async e => { e.preventDefault(); const mail = $('mail').value.trim(), err = $('e1');
  if (!$('ok').checked) { err.textContent = '먼저 위의 안내에 동의해주세요.'; return $('ok').focus(); }
  if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(mail)) { err.textContent = '메일 주소를 다시 확인해주세요.'; return $('mail').focus(); }
  const o = await run($('send'), '보내는 중', err, { type: 'code', mail, agree: true });
  if (o && !o.done) { $('to').textContent = mail; $('code').value = $('e2').textContent = ''; show('num'); $('code').focus(); } };
$('code').oninput = () => { $('code').value = $('code').value.replace(/\D/g, ''); $('e2').textContent = ''; };
$('num').onsubmit = e => { e.preventDefault(); const code = $('code').value;
  if (code.length !== 6) { $('e2').textContent = '숫자 6자리를 모두 적어주세요.'; return $('code').focus(); }
  run($('check'), '확인하는 중', $('e2'), { type: 'verify', code }); };
$('back').onclick = () => { show('start'); $('mail').focus(); };
if (!demo && !/^[0-9a-f]{32}$/.test(key)) show('bad');
}
