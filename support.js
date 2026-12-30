// 세액공제 계산: 10만 원까지 전액, 넘는 금액은 16.5%(소득세 15% + 지방소득세 1.5%)
const amt = document.getElementById('amt');
const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
const credit = v => Math.min(v, 100000) + Math.max(0, v - 100000) * 0.165;
const calc = () => {
  const v = Number(amt.value);
  document.getElementById('amt-out').textContent = won(v);
  document.getElementById('back').textContent = won(credit(v));
};
amt.oninput = calc;

// 온라인 결제: 정치후원금센터에서 우리 후원회의 '후원하기' 버튼이 열리면
// 그 버튼의 주소(https://www.give.go.kr/portal/give.do?supportNo=번호)를 아래에 넣으세요.
// 비어 있으면 결제 버튼이 보이지 않습니다.
const PAY_URL = '';
const online = document.querySelector('.sp-online');
online.hidden = !PAY_URL;
if (PAY_URL) online.querySelector('a').href = PAY_URL;

// 금액 고르기: 계산기와 영수증 양식에 함께 반영
const chips = [...document.querySelectorAll('[data-won]')];
const own = document.querySelector('.sp-own');
const sum = document.querySelector('.sp-sum');
function pick(v) {
  const ok = v >= 10000 && v <= 1000000;
  sum.textContent = ok ? `${won(v)}을 후원하면 최대 ${won(credit(v))}을 세금으로 돌려받습니다.`
    : v ? '1만 원부터 100만 원까지 넣을 수 있습니다.' : '';
  if (ok) { amt.value = v; calc(); document.querySelector('[data-receipt]').elements.money.value = v.toLocaleString('ko-KR'); }
}
chips.forEach(b => b.onclick = () => {
  chips.forEach(c => c.setAttribute('aria-pressed', c === b));
  const v = Number(b.dataset.won);
  own.hidden = v > 0;
  if (v) pick(v); else { pick(Number(own.querySelector('input').value.replace(/[^0-9]/g, ''))); own.querySelector('input').focus(); }
});
own.querySelector('input').oninput = e => pick(Number(e.target.value.replace(/[^0-9]/g, '')));
calc();
pick(100000);

// 영수증 요청 문자 만들기. 저장하지 않음
const receipt = document.querySelector('[data-receipt]');
receipt.elements.date.value = today; // today는 script.js에 있음
// 주민등록번호: 어디에도 저장하지 않고, 문자 앱으로 넘긴 뒤와 페이지를 떠날 때 지운다
const rrnBtn = receipt.querySelector('[data-rrn]');
const showRrn = on => { receipt.elements.rrn.type = on ? 'text' : 'password'; rrnBtn.setAttribute('aria-pressed', on); rrnBtn.textContent = on ? '번호 가리기' : '번호 보기'; };
const clearRrn = () => { receipt.elements.rrn.value = ''; showRrn(false); };
const rrnOk = v => v.length === 13 && +v.slice(2, 4) >= 1 && +v.slice(2, 4) <= 12 && +v.slice(4, 6) >= 1 && +v.slice(4, 6) <= 31;
rrnBtn.onclick = () => showRrn(receipt.elements.rrn.type === 'password');
receipt.elements.rrn.oninput = e => { const v = e.target.value.replace(/[^0-9]/g, '').slice(0, 13); e.target.value = v.length > 6 ? v.slice(0, 6) + '-' + v.slice(6) : v; };
addEventListener('pagehide', clearRrn);
receipt.onsubmit = e => {
  e.preventDefault();
  const f = receipt.elements, err = receipt.querySelector('.sp-err');
  const money = Number(f.money.value.replace(/[^0-9]/g, ''));
  const phone = f.phone.value.replace(/[^0-9]/g, ''), rrn = f.rrn.value.replace(/[^0-9]/g, '');
  const miss = !f.name.value.trim() ? ['입금자 이름을 적어 주세요.', f.name]
    : !f.date.value ? ['입금한 날을 골라 주세요.', f.date]
    : !money ? ['금액을 적어 주세요.', f.money]
    : money > 1000000 ? ['한 사람이 1년에 100만 원까지 후원할 수 있습니다. 금액을 확인해 주세요.', f.money]
    : !/^0\d{8,10}$/.test(phone) ? ['전화번호를 확인해 주세요.', f.phone]
    : rrn && !rrnOk(rrn) ? ['주민등록번호 13자리를 확인해 주세요. 적지 않으려면 비워 두세요.', f.rrn]
    : !f.ok.checked ? ['개인정보 수집과 이용에 동의해 주세요.', f.ok] : null;
  err.textContent = miss ? miss[0] : '';
  if (miss) return miss[1].focus();
  const msg = `[후원 영수증 요청]\n입금자: ${f.name.value.trim()}\n입금일: ${day(f.date.value)}\n금액: ${won(money)}\n보낸 곳: ${f.bank.value}\n전화번호: ${f.phone.value.trim()}${rrn ? `\n주민등록번호: ${rrn.slice(0, 6)}-${rrn.slice(6)}` : ''}\n개인정보 수집·이용에 동의함`;
  location.href = `sms:01066563329?&body=${encodeURIComponent(msg)}`;
  clearRrn();
};
