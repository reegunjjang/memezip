/* 단톡방 읽씹 금지: 60초 눈치 답장 챌린지 — 방 메타데이터 · 48종 공감 시나리오 · 등급 정의 */
(function () {
  'use strict';

  const ROOMS = {
    family: {
      id: 'family',
      name: '가족 단톡방',
      shortName: '가족',
      icon: '🏠',
      members: 4,
      color: '#e85d3f',
      colorSoft: '#fff1ed',
      colorBorder: '#f9c7ba',
      colorDark: '#b93d24',
      tagline: '엄마·아빠·동생',
      pitch: 660
    },
    work: {
      id: 'work',
      name: '직장 팀방',
      shortName: '직장',
      icon: '💼',
      members: 7,
      color: '#2563eb',
      colorSoft: '#eff6ff',
      colorBorder: '#bfdbfe',
      colorDark: '#1d4ed8',
      tagline: '팀장님·과장님·팀원',
      pitch: 520,
      highRisk: true
    },
    alumni: {
      id: 'alumni',
      name: '동창회방',
      shortName: '동창회',
      icon: '🎓',
      members: 14,
      color: '#0d9488',
      colorSoft: '#f0fdfa',
      colorBorder: '#99f6e4',
      colorDark: '#0f766e',
      tagline: '반장·총무·친구들',
      pitch: 587
    },
    club: {
      id: 'club',
      name: '동호회방',
      shortName: '동호회',
      icon: '⚡',
      members: 23,
      color: '#7c3aed',
      colorSoft: '#f5f3ff',
      colorBorder: '#ddd6fe',
      colorDark: '#6d28d9',
      tagline: '모임장·총무·회원들',
      pitch: 740
    }
  };

  const ROOM_ORDER = ['family', 'work', 'alumni', 'club'];

  const SCENARIOS = [
    /* ===================== 가족 단톡방 (12) ===================== */
    {
      id: 'fam-1',
      room: 'family',
      sender: '엄마',
      avatar: '👩',
      context: '[건강 정보 링크 3개 전송됨]',
      msg: '이거 매일 아침에 먹으면 백 살까지 산대~ 너도 꼭 챙겨 먹어^^',
      options: [
        { text: '오 엄마 감사해요! 챙겨 먹어볼게요 😊', type: 'best', reaction: '그래그래 울 애기가 최고다^^' },
        { text: '네 알겠어요', type: 'meh', reaction: '그래 바쁘겠지만 꼭 읽어봐~' },
        { text: '팀장님, 링크 확인 후 회신드리겠습니다.', type: 'disaster', reaction: '?? 엄마가 언제부터 네 팀장님이니', tag: '직장방 말투 오발송' },
        { text: '그거 다 가짜뉴스야 또 속았네', type: 'disaster', reaction: '좋은 거 알려줬더니 말이 왜 그래!', tag: '불효자 말투 폭발' }
      ]
    },
    {
      id: 'fam-2',
      room: 'family',
      sender: '아빠',
      avatar: '👨',
      context: '오늘도 평화로운 아침',
      msg: '왕이 넘어지면 뭔지 아냐? 킹콩ㅋㅋㅋ 어때 빵 터졌지?',
      options: [
        { text: 'ㅋㅋㅋㅋ아빠 진짜 못 말려요 인정', type: 'best', reaction: '허허 역시 내 딸아들 센스가 있어' },
        { text: '아 네 재밌네요', type: 'meh', reaction: '흠 반응이 좀 약하네 다음엔 더 센 거 준비한다' },
        { text: '부장님 그 개그 좀 식상한데요', type: 'disaster', reaction: '집에서도 직장 상사 취급이냐?!', tag: '호칭 대참사' },
        { text: '이번 주 회비 미납자 명단입니다', type: 'disaster', reaction: '아빠가 가족방에 회비를 왜 내냐', tag: '총무방 착각 오발송' }
      ]
    },
    {
      id: 'fam-3',
      room: 'family',
      sender: '엄마',
      avatar: '👩',
      context: '오후 5시 10분',
      msg: '오늘 저녁 뭐 먹을래? "아무거나"라고 하면 김치찌개다.',
      options: [
        { text: '오 김치찌개 딱 좋다! 제가 두부 사갈게요', type: 'best', reaction: '센스 만점이네! 바로 끓인다~' },
        { text: '진짜 아무거나 좋아요', type: 'meh', reaction: '그러다 진짜 물만 끓인다?' },
        { text: '아 오늘 야근이라 치킨 시켜 먹자 ㄱㄱ', type: 'disaster', reaction: '치킨값 네가 쏘는 걸로 알겠다^^', tag: '친구방 착각 오발송' },
        { text: '점심 메뉴는 한식으로 취합하겠습니다.', type: 'disaster', reaction: '엄마랑 회사 회의하니 지금?', tag: '직장방 복붙 대참사' }
      ]
    },
    {
      id: 'fam-4',
      room: 'family',
      sender: '동생',
      avatar: '🧑',
      context: '급함',
      msg: '나 택배 올 거 있는데 대신 받아줘 치킨 사줄게 (아마도)',
      options: [
        { text: '치킨 먼저 입금하면 문 앞 사수한다', type: 'best', reaction: '와 치사한데 딜 성사 인정ㅋㅋ' },
        { text: '집에 있으면 받을게', type: 'meh', reaction: '오케이 꼭 있어라 제발' },
        { text: '확인했습니다. 금일 내 전달 예정입니다.', type: 'disaster', reaction: '누구세요?? 갑자기 왜 공손함 소름', tag: '직장 말투 오발송' },
        { text: '이번 모임 참석 투표 올려주세요~', type: 'disaster', reaction: '택배 하나 받는데 무슨 투표를 해', tag: '동호회방 착각' }
      ]
    },
    {
      id: 'fam-5',
      room: 'family',
      sender: '엄마',
      avatar: '👩',
      context: '전기세 고지서 사진',
      msg: '너 방에 에어컨 켠 채로 나간 거 맞지? 지금 집인데 북극이다.',
      options: [
        { text: '헉 죄송해요! 이번 달 전기세 보탤게요ㅠ', type: 'best', reaction: '아이고 알았어 다음부턴 꼭 확인하고 나가!' },
        { text: '까먹었나 봐요..', type: 'meh', reaction: '까먹으면 매달 북극 된다 조심해' },
        { text: '아 원격으로 껐어야 했는데 내 알 바 아님', type: 'disaster', reaction: '내 알 바 아님?! 당장 집으로 와라!', tag: '등짝 스매싱 확정' },
        { text: '시원하고 좋잖아요~ 다들 쾌적^^', type: 'disaster', reaction: '너 오늘 집 비밀번호 바뀐 줄 알아', tag: '분위기 파악 실패' }
      ]
    },
    {
      id: 'fam-6',
      room: 'family',
      sender: '큰이모',
      avatar: '👵',
      context: '오랜만에 인사',
      msg: '우리 조카 잘 지내지? 이번 명절엔 다 모이는 거지? 얼굴 좀 보자~',
      options: [
        { text: '이모 건강하시죠! 명절에 꼭 뵈어요 😊', type: 'best', reaction: '아이고 말도 예쁘게 하네! 그때 맛있는 거 해줄게' },
        { text: '네 아마 갈 것 같아요', type: 'meh', reaction: '아마 말고 꼭 와라 보고 싶다' },
        { text: '아 명절 잔소리 시작이네 숨 막힌다', type: 'disaster', reaction: '...이거 큰이모도 보는 방인데?', tag: '뒷담 오발송 대참사' },
        { text: '회신 늦어서 죄송합니다. 일정 확인 후 공유하겠습니다.', type: 'disaster', reaction: '우리 조카가 회사에서 너무 힘들구나...', tag: '영혼 탈출 직장투' }
      ]
    },
    {
      id: 'fam-7',
      room: 'family',
      sender: '아빠',
      avatar: '👨',
      context: '[베란다 화분 사진 5장]',
      msg: '이거 봐라 새싹 나왔다ㅋㅋ 완전 잘 자란다 그치?',
      options: [
        { text: '와 진짜 쑥쑥 크네요! 아빠 금손 인정👍', type: 'best', reaction: '거봐 아빠 손이 약손이라니까!' },
        { text: '오 잘 크네요', type: 'meh', reaction: '응 물 열심히 주고 있어' },
        { text: '이거 시안 최종본 맞나요? 컬러 수정 부탁합니다', type: 'disaster', reaction: '화분 잎 색깔을 어떻게 수정하니?', tag: '직장방 착각 오발송' },
        { text: '형 사진 흔들렸어 다시 찍어와', type: 'disaster', reaction: '형 아니라 아빠다!', tag: '반말 대참사' }
      ]
    },
    {
      id: 'fam-8',
      room: 'family',
      sender: '엄마',
      avatar: '👩',
      context: '밤 9시 40분',
      msg: '요즘 밥은 잘 챙겨 먹니? 또 편의점 컵라면으로 때우는 건 아니지?',
      options: [
        { text: '오늘은 밥이랑 반찬 제대로 챙겨 먹었어요!', type: 'best', reaction: '기특하네~ 주말에 오면 밑반찬 싸줄게!' },
        { text: '네 적당히 먹어요', type: 'meh', reaction: '적당히 말고 잘 먹어야지!' },
        { text: '아 배고파서 야식 시켰는데 2차 갈 사람?', type: 'disaster', reaction: '안 그래도 몸 챙기랬더니 야식 2차?!', tag: '동창방 오발송' },
        { text: '컵라면이 건강식인 줄 아세요? 나 알아서 함', type: 'disaster', reaction: '그래 알아서 잘 살아봐라 삐짐.', tag: '싸늘한 가족방' }
      ]
    },
    {
      id: 'fam-9',
      room: 'family',
      sender: '동생',
      avatar: '🧑',
      context: '갑자기 친한 척',
      msg: '우리 형/누나 오늘따라 멋지네~ 혹시 5만원만 빌려줄 수 있어? 월급날 바로 줌!',
      options: [
        { text: '차용증이랑 이자율부터 올려라ㅋㅋ', type: 'best', reaction: '역시 만만치 않네 3만원으로 깎아줘!' },
        { text: '이번 달 나도 빠듯해', type: 'meh', reaction: '아쉽네... 엄마한테 가야겠다' },
        { text: '승인 완료되었습니다. 법인카드로 결제하세요.', type: 'disaster', reaction: '오 우리 집에도 법인카드 있음?', tag: '회사 복붙 오발송' },
        { text: '엄마 동생 또 돈 빌려달래요 이자 100%', type: 'disaster', reaction: '야 여기 엄마도 있는 방이라고!!', tag: '눈치 제로 폭로' }
      ]
    },
    {
      id: 'fam-10',
      room: 'family',
      sender: '엄마',
      avatar: '👩',
      context: '[꽃무늬 점퍼 사진]',
      msg: '이거 세일하길래 담아봤는데 어때? 살까 말까 솔직하게 말해줘!',
      options: [
        { text: '화사해서 엄마 얼굴에 딱이에요! 사세요!', type: 'best', reaction: '역시 우리 애 안목이 최고네 바로 결제한다~' },
        { text: '음 괜찮은 것 같아요', type: 'meh', reaction: '영혼이 좀 없는 것 같은데? 다시 볼까' },
        { text: '헉 촌스러워요 당장 장바구니에서 빼세요', type: 'disaster', reaction: '결제 직전이었는데 마음이 싹 식네.', tag: '팩폭 대참사' },
        { text: '해당 건 디자인 반려 처리하겠습니다.', type: 'disaster', reaction: '엄마 옷을 누가 반려하니?', tag: '직장 말투 오발송' }
      ]
    },
    {
      id: 'fam-11',
      room: 'family',
      sender: '아빠',
      avatar: '👨',
      context: '뉴스 캡처 공유',
      msg: '기름값 또 올랐더라~ 너 요즘 대중교통 잘 타고 다니지?',
      options: [
        { text: '네! 교통카드 잘 찍고 다녀요 아빠도 안전운전!', type: 'best', reaction: '그래 착하다, 비 오면 꼭 우산 챙겨라' },
        { text: '네 지하철 타요', type: 'meh', reaction: '그래 그게 속 편하지' },
        { text: '택시비 영수증 청구할게요~', type: 'disaster', reaction: '누구한테 청구해 엄마한테?', tag: '직장 경비 오발송' },
        { text: '아 오늘도 택시 탔는데 아깝다ㅋㅋ', type: 'disaster', reaction: '기름값 걱정하는 아빠 앞에서 택시 자랑이니', tag: '타이밍 참사' }
      ]
    },
    {
      id: 'fam-12',
      room: 'family',
      sender: '엄마',
      avatar: '👩',
      context: '강아지 사진 첨부',
      msg: '너 지금 집이지? 우리 멍멍이 산책 좀 다녀와라~ 쳐다보고 있잖아!',
      options: [
        { text: '넵! 지금 목줄 챙겨서 20분 돌고 올게요🐶', type: 'best', reaction: '고마워~ 다녀와서 수박 먹어!' },
        { text: '조금 있다가 나갈게요', type: 'meh', reaction: '해 떨어지기 전에 다녀와라' },
        { text: '저 오늘 야근 확정이라 못 갑니다 대리님', type: 'disaster', reaction: '무슨 대리님이야 엄마를!', tag: '호칭 대참사' },
        { text: '동생한테 시켜요 난 귀찮음', type: 'disaster', reaction: '너 아까 냉장고 아이스크림 다 먹었더라?', tag: '가정 내 평화 붕괴' }
      ]
    },

    /* ===================== 직장 팀방 (12) — 오발송 대참사 고위험! ===================== */
    {
      id: 'wrk-1',
      room: 'work',
      sender: '팀장님',
      avatar: '🧑‍💼',
      context: '월요일 오전 8시 42분',
      msg: '다들 주말 잘 보내셨죠? 이번 주도 화이팅합시다^^',
      options: [
        { text: '네 팀장님! 이번 주도 화이팅하겠습니다!', type: 'best', reaction: '좋습니다! 오전 회의 때 봬요~' },
        { text: '네 화이팅입니다.', type: 'meh', reaction: '네, 좋은 하루 되세요.' },
        { text: '아 월요일 실화냐 진짜 집 가고 싶다ㅋㅋ', type: 'disaster', reaction: '...지금 팀방입니다. 잠시 얘기할까요?', tag: '팀방 반말 오발송!', penalty: 4.5 },
        { text: '엄마 나 오늘 늦으니까 밥 챙겨놓지 마~', type: 'disaster', reaction: '어머님께 보내실 메시지 같은데요?', tag: '가족방 착각 오발송!', penalty: 4.5 }
      ]
    },
    {
      id: 'wrk-2',
      room: 'work',
      sender: '과장님',
      avatar: '👨‍💻',
      context: '갑작스러운 호출',
      msg: '잠깐 시간 되시는 분 소회의실로 오실까요? 급한 건 아닙니다~',
      options: [
        { text: '넵, 지금 바로 올라가겠습니다!', type: 'best', reaction: '빠르시네요! 감사합니다~' },
        { text: '조금 이따 가도 될까요?', type: 'meh', reaction: '네 정리되시면 오세요.' },
        { text: '아 또 뭐야 귀찮게ㅋㅋ 네가 가라', type: 'disaster', reaction: '모두가 읽었습니다. 공기 얼어붙음.', tag: '뒷담 오발송 대참사!', penalty: 4.5 },
        { text: '급한 거 아니면 내일 보죠 뭐~', type: 'disaster', reaction: '아... 네 그러시죠... (서늘)', tag: '눈치 제로 폭탄', penalty: 4.5 }
      ]
    },
    {
      id: 'wrk-3',
      room: 'work',
      sender: '팀장님',
      avatar: '🧑‍💼',
      context: '오전 11시 25분',
      msg: '오늘 점심 다 같이 먹을까요? 메뉴 추천받아요!',
      options: [
        { text: '오 좋습니다! 날 쌀쌀한데 따뜻한 국밥 어떨까요?', type: 'best', reaction: '오 국밥 좋네요! 다들 찬성이죠?' },
        { text: '다수결 따르겠습니다~', type: 'meh', reaction: '알겠습니다. 그럼 아무거나 정하죠.' },
        { text: '제발 따로 좀 먹자고요 혼밥하고 싶음', type: 'disaster', reaction: '팀장님: ...오늘부터 각자 드세요.', tag: '속마음 오발송 대참사!', penalty: 4.5 },
        { text: '난 치킨! 콜라 큰 걸로 추가해줘', type: 'disaster', reaction: '여기 배달 단톡방 아닙니다^^;', tag: '반말 오발송!', penalty: 4.5 }
      ]
    },
    {
      id: 'wrk-4',
      room: 'work',
      sender: '선배님',
      avatar: '👩‍💻',
      context: '파일명: 최종_진짜최종_v7.pdf',
      msg: '방금 올린 자료 최종의 최종본 확인 부탁드립니다!',
      options: [
        { text: '네 바로 확인하고 피드백 드리겠습니다! 고생하셨습니다.', type: 'best', reaction: '감사합니다! 수정할 부분 있으면 바로 말씀해주세요~' },
        { text: '확인해보겠습니다.', type: 'meh', reaction: '네 부탁드립니다.' },
        { text: '이게 최종이면 난 대통령임ㅋㅋ v8 예약', type: 'disaster', reaction: '선배님: ...잠깐 옥상 좀 가실까요?', tag: '팩폭 오발송 대참사!', penalty: 4.5 },
        { text: '야 사진 잘 나왔네 보정 좀 빡세게 했구만', type: 'disaster', reaction: '선배님: 보고서인데 보정이라니요?', tag: '동창방 착각 오발송!', penalty: 4.5 }
      ]
    },
    {
      id: 'wrk-5',
      room: 'work',
      sender: '팀장님',
      avatar: '🧑‍💼',
      context: '오후 4시 55분',
      msg: '이거 급한 건 아닌데 혹시 오늘 안에 가능할까요?',
      options: [
        { text: '넵! 우선순위 조정해서 오늘 퇴근 전까지 공유하겠습니다.', type: 'best', reaction: '든든하네요! 무리되면 꼭 말씀하세요~' },
        { text: '노력해보겠습니다.', type: 'meh', reaction: '네 일단 진행 상황 알려주세요.' },
        { text: '급한 거 아니면 내일 하죠 저 6시 칼퇴임', type: 'disaster', reaction: '팀장님: ...자리로 잠깐 오실까요.', tag: '초강수 오발송!', penalty: 4.5 },
        { text: '모임장님 저 오늘 발목 아파서 빠질게요ㅠ', type: 'disaster', reaction: '어느 모임장님을 찾으시는 건지...', tag: '동호회방 착각 오발송!', penalty: 4.5 }
      ]
    },
    {
      id: 'wrk-6',
      room: 'work',
      sender: '대리님',
      avatar: '🙋',
      context: '[회식 날짜 투표 생성]',
      msg: '다음 주 팀 회식 날짜 투표 올려뒀습니다~ 많은 참여 부탁드려요!',
      options: [
        { text: '투표 완료했습니다! 자리 마련해주셔서 감사합니다.', type: 'best', reaction: '빠른 투표 감사합니다! 좋은 곳으로 예약할게요~' },
        { text: '네 투표했어요.', type: 'meh', reaction: '감사합니다~' },
        { text: '회식비 아껴서 현금으로 좀 줘라 제발', type: 'disaster', reaction: '팀장님도 투표 방에 계신데요...!', tag: '속마음 직격 오발송!', penalty: 4.5 },
        { text: '안 감 ㅅㄱ 치킨이나 시켜먹을래', type: 'disaster', reaction: '팀원 전체 정적... (7명 모두 읽음)', tag: '반말 오발송 대참사!', penalty: 4.5 }
      ]
    },
    {
      id: 'wrk-7',
      room: 'work',
      sender: '과장님',
      avatar: '👨‍💻',
      context: '오후 1시 15분',
      msg: '점심 드시고 커피 한 잔씩 돌립니다~ 주문 한 줄씩 남겨주세요!',
      options: [
        { text: '앗 감사합니다! 아이스 아메리카노 한 잔 부탁드립니다!', type: 'best', reaction: '네 확인했습니다~ 맛있게 드세요!' },
        { text: '저는 아아요.', type: 'meh', reaction: '네 아아 추가했습니다.' },
        { text: '아이스로 시럽 3번 휘핑 잔뜩 젤 비싼 걸로 ㄱㄱ', type: 'disaster', reaction: '과장님: ...법인카드 한도 아슬아슬한데요.', tag: '뻔뻔 말투 오발송!', penalty: 4.5 },
        { text: '아빠 오늘 저녁 삼겹살 어때?', type: 'disaster', reaction: '과장님이 왜 아빠가 되셨나요...', tag: '가족방 착각 오발송!', penalty: 4.5 }
      ]
    },
    {
      id: 'wrk-8',
      room: 'work',
      sender: '팀장님',
      avatar: '🧑‍💼',
      context: '오후 6시 01분',
      msg: '오늘 다들 고생 많으셨어요~ 먼저 퇴근들 하세요! (아직 자리에 계심)',
      options: [
        { text: '감사합니다! 마무리 잘 하고 먼저 퇴근하겠습니다!', type: 'best', reaction: '네 푹 쉬고 내일 봬요~' },
        { text: '수고하셨습니다.', type: 'meh', reaction: '네 들어가세요.' },
        { text: '헐 대박 튄다 ㅅㄱㅇ~', type: 'disaster', reaction: '팀장님: ...뛰어가지 마시고 천천히 가세요.', tag: '초성체 오발송!', penalty: 4.5 },
        { text: '님도 빨랑 퇴근하셈 왜 안 감?', type: 'disaster', reaction: '전원 충격! 삭제 버튼이 안 눌립니다.', tag: '인사팀 호출각!', penalty: 4.5 }
      ]
    },
    {
      id: 'wrk-9',
      room: 'work',
      sender: '선배님',
      avatar: '👩‍💻',
      context: '공지 자료 캡처',
      msg: '방금 올린 표에 작은 오타 발견했는데 수정 좀 부탁드릴게요!',
      options: [
        { text: '헉 바로 수정해서 다시 공유드리겠습니다! 감사합니다.', type: 'best', reaction: '빠른 확인 감사해요! 수고하셨습니다~' },
        { text: '네 고치겠습니다.', type: 'meh', reaction: '네 부탁해요.' },
        { text: '그 정도 오타쯤이야 눈 감고 넘어가 줘~', type: 'disaster', reaction: '고객사 임원 보고 자료인데요?!', tag: '반말 대참사!', penalty: 4.5 },
        { text: '아 귀찮은데 누가 대신 좀 해줄래?', type: 'disaster', reaction: '선배님: "...방금 제가 읽었습니다."', tag: '오발송 비상사태!', penalty: 4.5 }
      ]
    },
    {
      id: 'wrk-10',
      room: 'work',
      sender: '팀장님',
      avatar: '🧑‍💼',
      context: '브레인스토밍',
      msg: '이번 기획 아이디어 있으면 부담 없이 편하게 던져보세요^^',
      options: [
        { text: '간단히 정리해서 두 가지 방향 제안드려도 될까요?', type: 'best', reaction: '오 아주 좋습니다! 회의 때 먼저 들어보죠!' },
        { text: '생각해보고 말씀드리겠습니다.', type: 'meh', reaction: '네 좋은 아이디어 기대할게요.' },
        { text: '야근 수당 올려주는 게 최고의 기획입니다', type: 'disaster', reaction: '팀장님: "(말을 잃음)"', tag: '사이다? 대참사!', penalty: 4.5 },
        { text: '아 배고파 오늘 야식 떡볶이 콜?', type: 'disaster', reaction: '그게 기획 아이디어인가요? 배고프신 건 알겠네요.', tag: '동창방 착각 오발송!', penalty: 4.5 }
      ]
    },
    {
      id: 'wrk-11',
      room: 'work',
      sender: '과장님',
      avatar: '👨‍💻',
      context: '확인 요청',
      msg: '어제 오후에 공유드린 메일 혹시 확인되셨을까요?',
      options: [
        { text: '네 확인했습니다! 오늘 오전 중으로 의견 회신드리겠습니다.', type: 'best', reaction: '감사합니다~ 기다리고 있을게요!' },
        { text: '네 봤습니다.', type: 'meh', reaction: '네 내용 참고해주세요.' },
        { text: '안 읽음 수백 개라 못 봤는데 요약 좀 해줘', type: 'disaster', reaction: '과장님: "...다들 지금 보셨죠?"', tag: '건방 폭발 오발송!', penalty: 4.5 },
        { text: '읽씹하지 말고 답장하라고 반장아ㅋㅋ', type: 'disaster', reaction: '과장님은 반장이 아닙니다.', tag: '동창방 착각 오발송!', penalty: 4.5 }
      ]
    },
    {
      id: 'wrk-12',
      room: 'work',
      sender: '팀장님',
      avatar: '🧑‍💼',
      context: '금요일 오후 5시 58분',
      msg: '한 주 동안 수고 많으셨어요! 주말 푹 쉬시고 월요일에 봬요~',
      options: [
        { text: '팀장님도 고생 많으셨습니다! 즐거운 주말 보내세요!', type: 'best', reaction: '감사합니다~ 다들 행복한 주말 되세요!' },
        { text: '주말 잘 보내세요.', type: 'meh', reaction: '네 잘 쉬세요~' },
        { text: '드디어 탈출이다아아 불금 찢자!!', type: 'disaster', reaction: '팀장님: ...많이 힘드셨나 보네요.', tag: '텐션 폭주 오발송!', penalty: 4.5 },
        { text: '회비 입금 완료했습니다 총무님!', type: 'disaster', reaction: '우리 팀에 총무님이 계셨던가요?', tag: '동호회방 착각 오발송!', penalty: 4.5 }
      ]
    },

    /* ===================== 동창회방 (12) ===================== */
    {
      id: 'alu-1',
      room: 'alumni',
      sender: '총무',
      avatar: '🧾',
      context: '모임 D-3',
      msg: '이번 주 토요일 모임 인원 체크할게! 못 오는 사람 지금 말해줘~',
      options: [
        { text: '나 무조건 참석! 예약하느라 고생이 많다👍', type: 'best', reaction: '오 역시 의리파! 자리 넉넉히 잡을게~' },
        { text: '가볼게 아마도', type: 'meh', reaction: '아마도 말고 확실히 알려줘라 예약해야 돼' },
        { text: '결재 올렸습니다. 팀장님 승인 부탁드립니다.', type: 'disaster', reaction: '야 여기 회사 아니야 정신 차려ㅋㅋ', tag: '직장방 복붙 오발송' },
        { text: '아 귀찮다 그냥 다들 안 왔으면 좋겠음', type: 'disaster', reaction: '전체 강퇴 투표 올라가는 중...', tag: '단체 절교 각' }
      ]
    },
    {
      id: 'alu-2',
      room: 'alumni',
      sender: '반장',
      avatar: '🧢',
      context: '[15년 전 졸업사진 투척]',
      msg: '야 앨범 정리하다가 이거 찾았다ㅋㅋㅋ 다들 기억나냐?',
      options: [
        { text: '아 제발 내려줘ㅋㅋㅋ 근데 진짜 추억 돋는다', type: 'best', reaction: '안 내려줌~ 소장용으로 박제 완료ㅋㅋ' },
        { text: '오 오랜만이네', type: 'meh', reaction: '좀 더 격렬하게 반응해줘라' },
        { text: '해당 이미지는 보안상 외부 유출 금지입니다.', type: 'disaster', reaction: '우리 반 졸업사진에 무슨 기밀이 있냐ㅋㅋ', tag: '회사 말투 오발송' },
        { text: '아빠 이 사진 어디서 났어요?', type: 'disaster', reaction: '반장이 네 아빠냐ㅋㅋㅋ', tag: '가족방 착각 오발송' }
      ]
    },
    {
      id: 'alu-3',
      room: 'alumni',
      sender: '민수',
      avatar: '😎',
      context: '새벽 감성 폭발',
      msg: '갑자기 궁금한데 다들 지금 무슨 일 하고 사냐? 근황 좀 털어봐',
      options: [
        { text: '나 직장인 생존 게임 중ㅋㅋ 너는 잘 지내?', type: 'best', reaction: '나도 매일이 생존 게임임ㅋㅋ 조만간 보자' },
        { text: '그냥 똑같이 살아', type: 'meh', reaction: '다들 비슷하구만~' },
        { text: '저는 연봉 1억 넘고 건물도 하나 있습니다 (뻥)', type: 'disaster', reaction: '야 다음 모임 네가 다 쏘는 걸로 확정!', tag: '허세 역풍 대참사' },
        { text: '엄마 오늘 반찬 뭐야?', type: 'disaster', reaction: '민수야 반찬 좀 싸줘라ㅋㅋ', tag: '가족방 착각 오발송' }
      ]
    },
    {
      id: 'alu-4',
      room: 'alumni',
      sender: '총무',
      avatar: '🧾',
      context: '정산 알림',
      msg: '지난번 회비 아직 안 낸 3명 자진납세 부탁한다! 이름 부르기 전에!',
      options: [
        { text: '헉 나 맞나? 확인하고 지금 바로 보낼게!', type: 'best', reaction: '오 빠르다! 입금 확인 완료 감사~' },
        { text: '나 냈던가?', type: 'meh', reaction: '장부 확인해보고 연락할게' },
        { text: '어 나 안 냈는데 까먹은 척하려고 했음ㅋㅋ', type: 'disaster', reaction: '총무: 캡처 완료. 이자 붙는다.', tag: '양심리스 자백' },
        { text: '팀장님 법인카드 처리 가능할까요?', type: 'disaster', reaction: '동창회비에 법인카드를 긁겠다고?', tag: '직장방 착각 오발송' }
      ]
    },
    {
      id: 'alu-5',
      room: 'alumni',
      sender: '지훈',
      avatar: '🍖',
      context: '장소 투표',
      msg: '이번 모임 장소 역 앞 숯불고깃집 어때? 다들 괜찮냐?',
      options: [
        { text: '완전 찬성! 거기 냉면도 맛있잖아 가자!', type: 'best', reaction: '오 아는구만 바로 예약 건다!' },
        { text: '아무 데나 좋아요', type: 'meh', reaction: '좋다면서 왜 존댓말 해ㅋㅋ' },
        { text: '고깃집 냄새 배서 싫어 호텔 뷔페 아니면 안 감', type: 'disaster', reaction: '야 너 혼자 호텔 뷔페 가라ㅋㅋ', tag: '분위기 싸늘' },
        { text: '네 과장님, 저 10분 전까지 도착하겠습니다.', type: 'disaster', reaction: '지훈이 언제 과장님 됐냐ㅋㅋ', tag: '직장방 호칭 오발송' }
      ]
    },
    {
      id: 'alu-6',
      room: 'alumni',
      sender: '서연',
      avatar: '💐',
      context: '깜짝 발표',
      msg: '얘들아 나 다음 달에 결혼해! 날짜 꼭 비워둬야 해~',
      options: [
        { text: '와 진짜 축하해!! 달력에 별 다섯 개 쳐둘게🎉', type: 'best', reaction: '고마워!! 오면 맛있는 거 많이 먹고 가!' },
        { text: '오 축하한다', type: 'meh', reaction: '고마워~ 꼭 와줘!' },
        { text: '어 그럼 나 축의금 얼마 내야 되냐 아깝네', type: 'disaster', reaction: '정적... 14명 모두 읽었습니다.', tag: '역대급 말실수!' },
        { text: '아 그날 야근이라 불참하겠습니다 팀장님', type: 'disaster', reaction: '서연이 팀장님이었어?ㅋㅋ', tag: '직장방 착각 오발송' }
      ]
    },
    {
      id: 'alu-7',
      room: 'alumni',
      sender: '민수',
      avatar: '😎',
      context: '오전 11시',
      msg: '아 어제 너무 달렸더니 아직도 속 쓰리다... 해장 추천 좀ㅠ',
      options: [
        { text: '당장 콩나물국밥 + 아이스 배음료 처방한다!', type: 'best', reaction: '역시 생명의 은인! 바로 시킨다' },
        { text: '물 많이 마셔', type: 'meh', reaction: '고맙다... 일단 누워야겠다' },
        { text: '근무 시간에 숙취 얘기 자제 부탁드립니다.', type: 'disaster', reaction: '아 네 차장님 죄송합니다... 누구세요?', tag: '회사 꼰대 모드' },
        { text: '우리 산악회 오늘 정상 등반 강행합니다!', type: 'disaster', reaction: '해장하랬더니 산을 타라고?!', tag: '동호회방 착각' }
      ]
    },
    {
      id: 'alu-8',
      room: 'alumni',
      sender: '반장',
      avatar: '🧢',
      context: '훈훈한 분위기',
      msg: '다들 10년 전이랑 얼굴 똑같네ㅋㅋ 하나도 안 변했다!',
      options: [
        { text: '다들 양심은 좀 챙기자ㅋㅋㅋ 근데 정겹다!', type: 'best', reaction: 'ㅋㅋㅋ야 그 멘트가 젤 현실적이네' },
        { text: '그래 반갑다', type: 'meh', reaction: '그래그래 오래 보자' },
        { text: '솔직히 너 탈모랑 배 진짜 많이 나왔더라', type: 'disaster', reaction: '반장이 너를 방에서 조용히 내보냈습니다.', tag: '직구 대참사' },
        { text: '자료 수정해서 다시 공유드리겠습니다!', type: 'disaster', reaction: '얼굴을 수정해서 공유할 거냐ㅋㅋ', tag: '직장방 복붙 오발송' }
      ]
    },
    {
      id: 'alu-9',
      room: 'alumni',
      sender: '지훈',
      avatar: '🍖',
      context: '수상한 질문',
      msg: '혹시 옛날에 나한테 2만원 빌려준 사람 있냐? 기억이 가물가물함',
      options: [
        { text: '나야 나! 이자 합쳐서 오늘 치킨 한 마리다ㅋㅋ', type: 'best', reaction: 'ㅋㅋㅋ웃기지 마 장부 꺼낸다?' },
        { text: '난 아닌 것 같아', type: 'meh', reaction: '휴 다행이네 누구였지' },
        { text: '입금 안 하면 내용증명 보낸다', type: 'disaster', reaction: '친구 사이에 2만원으로 내용증명이라니!', tag: '살벌한 농담 오발송' },
        { text: '아빠 그거 내가 쓴 거 아니야!', type: 'disaster', reaction: '갑자기 아빠가 왜 튀어나와ㅋㅋ', tag: '가족방 착각 오발송' }
      ]
    },
    {
      id: 'alu-10',
      room: 'alumni',
      sender: '총무',
      avatar: '🧾',
      context: '추억 이벤트 제안',
      msg: '이번 모임 단체티 맞춰 입을까? 등 뒤에 번호 박아서ㅋㅋ 어때?',
      options: [
        { text: 'ㅋㅋㅋ인간적으로 색깔만 촌스럽지 않게 가자!', type: 'best', reaction: '오케이 무난한 네이비로 알아볼게!' },
        { text: '다들 하면 할게', type: 'meh', reaction: '그래 의견 반영할게~' },
        { text: '팀장님 예산 승인 나면 진행하시죠.', type: 'disaster', reaction: '단체티에 예산 승인이 왜 필요해ㅋㅋ', tag: '직장방 착각 오발송' },
        { text: '아 창피해서 절대 안 입음 진심 손절각', type: 'disaster', reaction: '총무: 상처받아서 단체티 안 함 삐짐.', tag: '초강력 찬물 투하' }
      ]
    },
    {
      id: 'alu-11',
      room: 'alumni',
      sender: '서연',
      avatar: '💐',
      context: '여행 뽐뿌',
      msg: '우리 조만간 다 같이 바다 여행 갈래? 내가 계획표 쫙 짜볼게!',
      options: [
        { text: '오 서연이 추진력 최고! 나 운전 지원할게!', type: 'best', reaction: '든든하다! 바로 투표 올린다~' },
        { text: '시간 되면 갈게', type: 'meh', reaction: '꼭 맞춰보자!' },
        { text: '귀찮게 누가 여행을 가냐 집에서 겜이나 해', type: 'disaster', reaction: '서연: "...그래 겜 재밌게 해."', tag: '열정 분쇄기' },
        { text: '이번 주 러닝 코스 공지입니다~', type: 'disaster', reaction: '여행 간다는데 갑자기 왜 뛰어요?', tag: '동호회방 착각' }
      ]
    },
    {
      id: 'alu-12',
      room: 'alumni',
      sender: '반장',
      avatar: '🧢',
      context: '숫자 12 → 0 되는 중',
      msg: '야 이거 읽고 씹는 애들 다 나와!! 생존신고 좀 해라!',
      options: [
        { text: '생존 완료! 나 살아있음ㅋㅋ 오늘도 화이팅!', type: 'best', reaction: '오 반응 속도 1등! 모임 때 봐~' },
        { text: '여기 있어요', type: 'meh', reaction: '오케이 확인!' },
        { text: '읽씹 좀 하면 어때서 집착 쩌네', type: 'disaster', reaction: '전체가 순간 얼음... 싸늘해짐.', tag: '시비 오발송!' },
        { text: '네 확인 후 금일 내 보고드리겠습니다.', type: 'disaster', reaction: '생존신고에 보고서가 왜 와ㅋㅋ', tag: '직장 말투 오발송' }
      ]
    },

    /* ===================== 동호회방 (12) ===================== */
    {
      id: 'clb-1',
      room: 'club',
      sender: '모임장',
      avatar: '🏅',
      context: '오후 2시 공지',
      msg: '오늘 밤 야간 러닝 참석 투표해주세요! 8시 공원 입구 집합입니다!',
      options: [
        { text: '투표 완료! 오늘도 5km 가볍게 뛰어보겠습니다!', type: 'best', reaction: '멋집니다! 물 꼭 챙겨오세요~' },
        { text: '참석합니다.', type: 'meh', reaction: '확인했습니다! 이따 봬요.' },
        { text: '아 뛰기 싫어 누워서 치킨 뜯고 싶다ㅋㅋ', type: 'disaster', reaction: '모임장님: "...다들 지금 읽으셨죠?"', tag: '본심 오발송 대참사!' },
        { text: '팀장님, 오늘 저녁 보고 자료 올립니다.', type: 'disaster', reaction: '러닝 모임방에 보고서가 올라왔습니다...', tag: '직장방 착각 오발송' }
      ]
    },
    {
      id: 'clb-2',
      room: 'club',
      sender: '총무',
      avatar: '🎒',
      context: '날씨 알림',
      msg: '내일 비 예보가 살짝 있는데 산행 강행할까요? 의견 부탁드려요!',
      options: [
        { text: '안전이 우선이니 우천 시 대체 모임이나 연기 어떨까요?', type: 'best', reaction: '오 좋은 의견이네요! 안전하게 투표로 정하죠!' },
        { text: '다수결 따르겠습니다.', type: 'meh', reaction: '네 의견 반영할게요.' },
        { text: '비 오면 어때 젖으면서 뛰어야 낭만이지!', type: 'disaster', reaction: '총무: 미끄러지면 책임지실 건가요?ㅠ', tag: '안전불감 오발송' },
        { text: '엄마 내 우산 어디 뒀어?', type: 'disaster', reaction: '동호회 회원 22명: "...저희도 모릅니다."', tag: '가족방 착각 오발송' }
      ]
    },
    {
      id: 'clb-3',
      room: 'club',
      sender: '민지(신입)',
      avatar: '🌱',
      context: '질문 있습니다!',
      msg: '입문자인데 장비 추천 좀 부탁드려도 될까요? 너무 비싼 건 부담돼요ㅠ',
      options: [
        { text: '처음엔 가성비 모델로 시작하셔도 충분해요! 목록 정리해드릴게요~', type: 'best', reaction: '우와 진짜 친절하세요! 감사합니다!' },
        { text: '중고장터에서 적당한 거 찾아보세요.', type: 'meh', reaction: '아 네 찾아볼게요!' },
        { text: '최소 200만원짜리 안 사면 낄 생각 마세요', type: 'disaster', reaction: '신입 회원님이 방을 나갔습니다...', tag: '고인물 꼰대 대참사!' },
        { text: '반장아 내일 고깃집 예약했냐?', type: 'disaster', reaction: '신입님 당황 중... 다른 방입니다!', tag: '동창방 착각 오발송' }
      ]
    },
    {
      id: 'clb-4',
      room: 'club',
      sender: '모임장',
      avatar: '🏅',
      context: '[새 멤버 입장]',
      msg: '신입 회원님 오셨습니다! 다들 따뜻한 환영 인사 부탁드려요~',
      options: [
        { text: '환영합니다! 편하게 어울리시고 즐겁게 활동해요🎉', type: 'best', reaction: '반겨주셔서 감사합니다! 잘 부탁드립니다!' },
        { text: '안녕하세요 반갑습니다.', type: 'meh', reaction: '네 반갑습니다!' },
        { text: '또 유령회원 하나 늘었네 어차피 안 나올 듯', type: 'disaster', reaction: '모임장: 경고 1회! 즉시 강퇴 심의 중.', tag: '초대형 민폐 오발송!' },
        { text: '네 과장님 신규 입사자 OT 일정 잡겠습니다.', type: 'disaster', reaction: '여기 동호회지 회사가 아닙니다!', tag: '직장방 착각 오발송' }
      ]
    },
    {
      id: 'clb-5',
      room: 'club',
      sender: '총무',
      avatar: '🎒',
      context: '모임 직후',
      msg: '오늘 땀 뺀 기념으로 뒤풀이 2차까지 갈 사람 손들어 주세요~!',
      options: [
        { text: '저요! 오늘은 기분 좋게 2차까지 달려보겠습니다!', type: 'best', reaction: '오 열정 최고! 자리 잡아둘게요!' },
        { text: '전 1차까지만 갈게요.', type: 'meh', reaction: '네 알겠습니다~' },
        { text: '2차 비용 총무님이 쏘는 거죠? 아니면 튐', type: 'disaster', reaction: '총무: "(조용히 정산표를 덮는다)"', tag: '무개념 오발송!' },
        { text: '내일 월요일이라 일찍 자야 해요 팀장님', type: 'disaster', reaction: '여기 팀장님 안 계세요...', tag: '직장방 착각 오발송' }
      ]
    },
    {
      id: 'clb-6',
      room: 'club',
      sender: '준호',
      avatar: '📷',
      context: '[사진 12장 업로드]',
      msg: '오늘 모임 사진 찍은 거 올립니다! 다들 잘 나오셨어요~',
      options: [
        { text: '우와 사진 퀄리티 대박이네요! 찍어주셔서 감사합니다!', type: 'best', reaction: '좋아해주셔서 뿌듯하네요! 다음에도 챙겨올게요~' },
        { text: '사진 감사합니다.', type: 'meh', reaction: '네~' },
        { text: '제 얼굴 엽사만 골라 올리셨네요 바로 내리세요', type: 'disaster', reaction: '준호: 열심히 찍었는데 상처받았어요...', tag: '분위기 냉각 오발송' },
        { text: '엄마 이거 내 사진 아니야 잘못 보냈지', type: 'disaster', reaction: '엄마가 아니라 준호님입니다...', tag: '가족방 착각 오발송' }
      ]
    },
    {
      id: 'clb-7',
      room: 'club',
      sender: '모임장',
      avatar: '🏅',
      context: '정기 모임 안내',
      msg: '다음 주 정기 모임 원활한 진행을 위해 10분 전까지 집합 부탁드립니다!',
      options: [
        { text: '넵 확인했습니다! 미리 도착해서 준비 도와드릴게요!', type: 'best', reaction: '든든하네요! 미리 감사드립니다!' },
        { text: '네 알겠습니다.', type: 'meh', reaction: '확인 감사해요~' },
        { text: '난 원래 30분 늦게 가는 게 국룰임 기다리셈', type: 'disaster', reaction: '회원 22명이 말없이 노려봅니다.', tag: '민폐 선언 오발송!' },
        { text: '회의 안건 사전 공유 부탁드립니다.', type: 'disaster', reaction: '정기 모임에 무슨 회의 안건이요?', tag: '직장방 착각 오발송' }
      ]
    },
    {
      id: 'clb-8',
      room: 'club',
      sender: '민지',
      avatar: '🌱',
      context: '모임 2시간 전',
      msg: '죄송해요ㅠ 갑자기 몸살 기운이 와서 오늘 모임은 빠질게요ㅠㅠ',
      options: [
        { text: '건강이 최우선이죠! 푹 쉬시고 다음 모임 때 봬요~', type: 'best', reaction: '따뜻하게 말씀해주셔서 감사해요ㅠ' },
        { text: '네 얼른 나으세요.', type: 'meh', reaction: '감사합니다!' },
        { text: '에이 겨우 몸살로 빠져요? 의지가 약하네', type: 'disaster', reaction: '모임장: 말씀 좀 예쁘게 해주세요!', tag: '꼰대 발언 대참사!' },
        { text: '연차 신청서 올려주셔야 합니다.', type: 'disaster', reaction: '동호회에 연차 신청서가 어딨어요ㅋㅋ', tag: '직장방 착각 오발송' }
      ]
    },
    {
      id: 'clb-9',
      room: 'club',
      sender: '총무',
      avatar: '🎒',
      context: '공구 마감 임박',
      msg: '단체 윈드브레이커 공동구매 마감 10분 전입니다! 추가하실 분?',
      options: [
        { text: '오 놓칠 뻔했네요! M 사이즈 하나 부탁드립니다~', type: 'best', reaction: '아슬아슬 세이브! 바로 반영할게요!' },
        { text: '이번엔 패스할게요.', type: 'meh', reaction: '네 다음 기회에 같이 해요!' },
        { text: '법인카드로 20벌 긁어 주세요~', type: 'disaster', reaction: '어느 회사 법카로요?', tag: '직장방 복붙 오발송' },
        { text: '디자인 개구린데 이거 누가 삼?', type: 'disaster', reaction: '총무: 제가 밤새 직접 만든 시안입니다...', tag: '갑분싸 대참사!' }
      ]
    },
    {
      id: 'clb-10',
      room: 'club',
      sender: '준호',
      avatar: '📷',
      context: '분실물 공지',
      msg: '어제 뒷정리하다가 검정 장우산 하나 나왔는데 주인 찾습니다!',
      options: [
        { text: '챙겨주셔서 감사해요! 제 건 아닌데 주인 빨리 찾길 바라요~', type: 'best', reaction: '네! 다음 모임 때까지 잘 보관할게요!' },
        { text: '제 건 아닙니다.', type: 'meh', reaction: '네 확인 감사합니다.' },
        { text: '주인 없으면 내가 가짐 개이득ㅋㅋ', type: 'disaster', reaction: '아까 주인님 바로 밑에서 읽고 계셨는데...', tag: '양심 가출 오발송' },
        { text: '야 그거 내 거 맞는데 집으로 배달 좀 해줘', type: 'disaster', reaction: '준호님이 배달기사님은 아니잖아요!', tag: '반말 오발송 대참사!' }
      ]
    },
    {
      id: 'clb-11',
      room: 'club',
      sender: '모임장',
      avatar: '🏅',
      context: '리브랜딩 제안',
      msg: '우리 동호회 이름 좀 더 센스 있게 바꿀까요? 아이디어 받습니다!',
      options: [
        { text: '지금 이름도 정겹지만 재밌는 후보 투표해보면 좋겠네요!', type: 'best', reaction: '센스 좋으시네요! 이번 주 후보 모아볼게요!' },
        { text: '바꾸면 좋은 것 같아요.', type: 'meh', reaction: '네 의견 감사해요~' },
        { text: '이름 바꾼다고 실력이 느나요ㅋㅋ 그대로 해요', type: 'disaster', reaction: '모임장: "...분위기 왜 이러죠."', tag: '찬물 대참사!' },
        { text: '기획안 정리해서 월요일 오전 보고하겠습니다.', type: 'disaster', reaction: '동호회 이름 하나에 월요일 보고라니!', tag: '직장방 착각 오발송' }
      ]
    },
    {
      id: 'clb-12',
      room: 'club',
      sender: '민지',
      avatar: '🌱',
      context: '걱정 가득',
      msg: '저 진짜 초보인데 속도 따라갈 수 있을까요? 민폐일까 봐 걱정돼요',
      options: [
        { text: '전혀 걱정 마세요! 천천히 맞춰서 같이 즐기면 됩니다😊', type: 'best', reaction: '안심됐어요!! 꼭 참석할게요 감사합니다!' },
        { text: '괜찮을 거예요.', type: 'meh', reaction: '네 감사합니다!' },
        { text: '솔직히 뒤처지면 버리고 갑니다 생존은 알아서', type: 'disaster', reaction: '모임장: 당장 3일 활동 정지입니다.', tag: '초대형 민폐 오발송!' },
        { text: '이번 달 전기세 네가 내면 봐줌', type: 'disaster', reaction: '네? 갑자기 무슨 전기세 말씀이시죠?', tag: '가족방 착각 오발송' }
      ]
    }
  ];

  const RANKS = [
    { min: 2600, grade: 'S+', title: '전설의 칼답 신', subtitle: '단톡방 평화유지군 총사령관', seal: '전설합격', color: '#dc2626', accent: '#f59e0b', comment: '4개 방을 동시에 넘나들며 오발송 0건급 눈치를 증명했습니다. 어떤 단톡방에서도 살아남을 생존력!' },
    { min: 1900, grade: 'S', title: '눈치 만렙 마스터', subtitle: '사회생활 9단 공식 인증', seal: '눈치만렙', color: '#2563eb', accent: '#0d9488', comment: '직장 팀방과 가족방 사이를 아찔하게 오가면서도 기가 막힌 센스로 모두를 웃게 만들었습니다.' },
    { min: 1300, grade: 'A', title: '센스 갑 프로 답장러', subtitle: '오발송 회피 장인', seal: '센스인정', color: '#0d9488', accent: '#10b981', comment: '칼답 타이밍과 어조 전환이 아주 깔끔합니다. 웬만한 단체 알림 폭탄도 끄떡없겠네요!' },
    { min: 750, grade: 'B', title: '무난한 생존자', subtitle: '일단 읽씹은 면했다', seal: '생존성공', color: '#7c3aed', accent: '#8b5cf6', comment: '큰 사고 없이 단톡방을 잘 지켜냈습니다. 전송 버튼 누르기 전 방 이름만 반 박자 더 확인하세요!' },
    { min: 300, grade: 'C', title: '아슬아슬 주의보', subtitle: '전송 전 3초 확인 필수', seal: '주의필요', color: '#d97706', accent: '#f59e0b', comment: '몇 번의 위험한 말실수가 있었지만 아직 복구 가능합니다. 팀장님 방에서 반말만 조심합시다!' },
    { min: 0, grade: 'D', title: '오발송 대참사 주역', subtitle: '지금 당장 폰 끄세요', seal: '긴급수습', color: '#b91c1c', accent: '#ef4444', comment: '오늘 밤 단톡방 알림을 모두 꺼두고 마음을 가라앉히시는 걸 강력히 추천합니다...' }
  ];

  const TIMEOUT_REACTIONS = {
    family: ['?? 왜 읽고 답이 없니', '바쁜가 보네 저녁엔 전화해~', '읽씹하니 엄마 서운하다'],
    work: ['확인하셨을까요? 리마인드 드립니다.', '읽으신 것 같은데 회신 부탁드립니다.', '혹시 자리 비우셨나요?'],
    alumni: ['야 읽씹 실화냐ㅋㅋㅋ', '사라진 거냐 생존신고 해라', '숫자만 줄고 답이 없네?'],
    club: ['확인 부탁드립니다~', '읽씹 금지입니다ㅋㅋㅋ', '혹시 알림 꺼두셨나요?']
  };

  function getRank(score) {
    for (let i = 0; i < RANKS.length; i++) {
      if (score >= RANKS[i].min) return RANKS[i];
    }
    return RANKS[RANKS.length - 1];
  }

  window.CHAT_GAME_DATA = {
    ROOMS,
    ROOM_ORDER,
    SCENARIOS,
    RANKS,
    TIMEOUT_REACTIONS,
    getRank
  };
})();
