// 어느 단계까지 왔는지 숫자만 셈. 누구인지, 무엇을 적었는지는 보내지 않음. 같은 탭에서는 한 번만 셈
// 운영자는 주소 뒤에 ?me 를 붙여 한 번 열면 그 브라우저의 방문은 세지 않음
window.count = name => {
  try {
    if (/[?&]me\b/.test(location.search)) localStorage.setItem('bom-me', '1');
    if (!window.API_URL || navigator.webdriver && !window.COUNT_TEST || localStorage.getItem('bom-me') || sessionStorage.getItem('bom-' + name)) return;
    sessionStorage.setItem('bom-' + name, '1');
    fetch(window.API_URL, { method: 'POST', mode: 'no-cors', keepalive: true, body: JSON.stringify({ type: 'count', name }) }).catch(() => {});
  } catch {}
};
