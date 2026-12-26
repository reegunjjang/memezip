'use strict';
const stations='시청 을지로입구 을지로3가 을지로4가 동대문역사문화공원 신당 상왕십리 왕십리 한양대 뚝섬 성수 건대입구 구의 강변 잠실나루 잠실 잠실새내 종합운동장 삼성 선릉 역삼 강남 교대 서초 방배 사당 낙성대 서울대입구 봉천 신림 신대방 구로디지털단지 대림 신도림 문래 영등포구청 당산 합정 홍대입구 신촌 이대 아현 충정로 용답 신답 용두 신설동 도림천 양천구청 신정네거리 까치산'.split(' ');
const stores=['CU','GS25','세븐일레븐','이마트24'];
const token='[붕어빵]';
const codes=['팥K붕Z','밥A김R','떡W국P','꿀M빵Y','복B덕T','김H치X'];
function startContext(now){
  const kst=new Date(now+9*3600000);
  return {day:'일월화수목금토'[kst.getUTCDay()]+'요일',period:kst.getUTCHours()<12?'오전':'오후',captcha:codes[Math.floor(Math.random()*codes.length)]}
}
function tests(value,ctx,cooked){
  const len=Array.from(value).length;
  const sum=(value.match(/[0-9]/g)||[]).reduce((n,i)=>n+Number(i),0);
  const laughs=(value.match(/ㅋ/g)||[]).length;
  const forbidden=value.match(/1234|qwerty|password/i);
  const has=s=>value.includes(s);
  return [
    [len>=8,'비밀번호는 <strong>8자 이상</strong>이어야 합니다.',len+' / 8'],
    [/\d/.test(value),'숫자를 하나 이상 포함하세요.'],
    [/[A-Z]/.test(value),'영문 <strong>대문자</strong>를 하나 이상 넣어 주세요.'],
    [/[!-/:-@\[-`{-~]/.test(value),'특수문자 하나는 넣어 주셔야죠. 예를 들면 <strong>! @ #</strong>'],
    [sum===26,'2026년 기념! 숫자를 한 자리씩 더해서 정확히 <strong>26</strong>을 만드세요.',sum+' / 26','<small>82는 8 + 2로 계산해요. 새 숫자가 들어오면 다시 맞춰 주세요.</small>'],
    [has(ctx.day),'오늘이 무슨 요일이죠? <strong>'+ctx.day+'</strong>을 넣어 주세요.'],
    [stations.some(has),'이번 역은 회원가입역. <strong>서울 지하철 2호선 역 이름</strong>을 하나 넣으세요.','','<details><summary>2호선 노선 보기</summary>'+stations.join(' · ')+'</details>'],
    [has('550')||has('82'),'라면 물 <strong>550</strong>mL 또는 대한민국 국가번호 <strong>82</strong>를 넣으세요.'],
    [laughs===3,'웃음이 부족해도 넘쳐도 안 됩니다. <strong>ㅋ</strong>을 정확히 3개 넣으세요.',laughs+' / 3'],
    [stores.some(has),'야식 사러 갈 편의점을 고르세요. <strong>CU, GS25, 세븐일레븐, 이마트24</strong> 중 하나를 넣으세요.'],
    [has(ctx.period),'한국 시간으로 가입을 시작한 때가 오전인가요, 오후인가요? <strong>'+ctx.period+'</strong>를 넣으세요.'],
    [has(ctx.captcha),'사람 맞으시죠? 아래 <strong>인증문자 4자</strong>를 그대로 넣으세요.'],
    [has(token)&&cooked,'<strong>[붕어빵]</strong>을 넣고 15초 안에 뒤집으세요. 한 번 잘 구우면 끝!'],
    [!forbidden,'<strong>1234, qwerty, password</strong>는 금지어예요. 대소문자 바꿔도 걸려요.'],
    [has(String(len)),'비밀번호의 <strong>최종 글자 수</strong>를 숫자로 비밀번호 안에 넣으세요.',len+'자','<small>두 자리를 더 넣는다면 길이도 2 늘어요. 숫자 합도 꼭 확인하세요.</small>'],
    [false,'마지막 관문! 방금 만든 비밀번호를 외운 뒤 <strong>직접 다시 입력</strong>하세요. 복붙은 안 돼요.']
  ]
}
