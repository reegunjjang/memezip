/* Stage 1~10 Campaign Definitions, Endless Scaling & Satirical Arcade Ranks */
(function (global) {
  'use strict';

  const MOLE_META = {
    bill: {
      name: '고지서 두더지',
      short: '고지서',
      desc: '관리비·공과금 독촉! +100점 (놓치면 -8만원)',
      hp: 1,
      score: 100,
      leak: 8,
      feverGain: 10,
      tagClass: '',
    },
    overtime: {
      name: '야근 두더지',
      short: '야근',
      desc: '퇴근 5분 전 긴급 수정! +160점 (놓치면 -12만원)',
      hp: 1,
      score: 160,
      leak: 12,
      feverGain: 14,
      tagClass: '',
    },
    impulse: {
      name: '충동구매 두더지',
      short: '충동구매',
      desc: '새벽 2시 마감특가 유혹! +200점 (놓치면 -15만원)',
      hp: 1,
      score: 200,
      leak: 15,
      feverGain: 16,
      tagClass: '',
    },
    armored: {
      name: '할부 철갑 두더지',
      short: '할부2연타',
      desc: '철갑 투구 착용! 2번 연타 격파 +360점 (놓치면 -18만원)',
      hp: 2,
      score: 280,
      crackScore: 80,
      leak: 18,
      feverGain: 18,
      tagClass: 'tag-armored',
    },
    golden: {
      name: '황금 보너스 두더지',
      short: '황금찬스',
      desc: '행운의 저금통! +450점 · 월급 +10만원 회복 · 피버 대폭 충전',
      hp: 1,
      score: 450,
      leak: 0,
      heal: 10,
      feverGain: 34,
      tagClass: 'tag-golden',
    },
    salary: {
      name: '월급 봉투 (수호 대상)',
      short: '월급 사수!',
      desc: '절대 치지 마세요! 지켜내면 +150점, 실수 타격 시 -30만원',
      hp: 1,
      score: 150,
      penalty: 30,
      tagClass: 'tag-salary',
      isFriendly: true,
    },
    boss: {
      name: '월말 결산 대마왕',
      short: '보스 연타!',
      desc: '스테이지 5·10·무한 웨이브 보스! 사라지기 전에 폭풍 연타!',
      hp: 6,
      score: 900,
      hitScore: 120,
      leak: 28,
      feverGain: 25,
      tagClass: 'tag-boss',
    },
  };

  const CAMPAIGN_STAGES = [
    {
      stage: 1,
      title: '월급날 아침 워밍업',
      subtitle: '관리비 고지서부터 깔끔하게 정리!',
      duration: 24,
      targetScore: 1100,
      spawnInterval: 960,
      stayMin: 1180,
      stayMax: 1560,
      maxActive: 2,
      weights: { bill: 62, overtime: 18, impulse: 0, armored: 0, golden: 6, salary: 14 },
      bossHp: 0,
    },
    {
      stage: 2,
      title: '퇴근 5분 전의 습격',
      subtitle: '야근 두더지가 본격적으로 출몰합니다!',
      duration: 25,
      targetScore: 1700,
      spawnInterval: 860,
      stayMin: 1060,
      stayMax: 1420,
      maxActive: 2,
      weights: { bill: 42, overtime: 36, impulse: 4, armored: 0, golden: 6, salary: 12 },
      bossHp: 0,
    },
    {
      stage: 3,
      title: '새벽 2시 장바구니',
      subtitle: '빠르게 숨는 충동구매 두더지를 잡아라!',
      duration: 26,
      targetScore: 2300,
      spawnInterval: 780,
      stayMin: 950,
      stayMax: 1300,
      maxActive: 3,
      weights: { bill: 28, overtime: 26, impulse: 28, armored: 0, golden: 6, salary: 12 },
      bossHp: 0,
    },
    {
      stage: 4,
      title: '할부 철갑 부대 등장',
      subtitle: '투구 쓴 두더지는 2번 연타로 뚝배기 격파!',
      duration: 27,
      targetScore: 2900,
      spawnInterval: 740,
      stayMin: 920,
      stayMax: 1280,
      maxActive: 3,
      weights: { bill: 22, overtime: 22, impulse: 20, armored: 18, golden: 6, salary: 12 },
      bossHp: 0,
    },
    {
      stage: 5,
      title: '중간 보스: 월말 정산왕',
      subtitle: '중간 보스 출현! 사라지기 전에 폭풍 연타!',
      duration: 30,
      targetScore: 3800,
      spawnInterval: 700,
      stayMin: 880,
      stayMax: 1220,
      maxActive: 3,
      weights: { bill: 24, overtime: 22, impulse: 18, armored: 16, golden: 8, salary: 12 },
      bossHp: 6,
      bossName: '👑 월말 정산왕 출현! 6연타 격파!',
    },
    {
      stage: 6,
      title: '금요일 17시 55분',
      subtitle: '야근 폭탄과 월급 봉투 페이크 주의!',
      duration: 28,
      targetScore: 4400,
      spawnInterval: 650,
      stayMin: 820,
      stayMax: 1140,
      maxActive: 3,
      weights: { bill: 16, overtime: 36, impulse: 16, armored: 12, golden: 6, salary: 14 },
      bossHp: 0,
    },
    {
      stage: 7,
      title: '특가 대란 충동 러시',
      subtitle: '장바구니와 철갑 할부의 협공을 막아라!',
      duration: 28,
      targetScore: 5100,
      spawnInterval: 610,
      stayMin: 780,
      stayMax: 1080,
      maxActive: 4,
      weights: { bill: 14, overtime: 18, impulse: 32, armored: 18, golden: 6, salary: 12 },
      bossHp: 0,
    },
    {
      stage: 8,
      title: '연쇄 고지서 폭주',
      subtitle: '동시에 4마리까지 출몰! 피버를 노리세요!',
      duration: 30,
      targetScore: 5900,
      spawnInterval: 570,
      stayMin: 740,
      stayMax: 1040,
      maxActive: 4,
      weights: { bill: 26, overtime: 20, impulse: 20, armored: 16, golden: 8, salary: 10 },
      bossHp: 0,
    },
    {
      stage: 9,
      title: '통장 스쳐가는 날',
      subtitle: '초고속 페이크 월급 봉투 사이로 정밀 타격!',
      duration: 30,
      targetScore: 6700,
      spawnInterval: 530,
      stayMin: 700,
      stayMax: 980,
      maxActive: 4,
      weights: { bill: 16, overtime: 22, impulse: 22, armored: 18, golden: 7, salary: 15 },
      bossHp: 0,
    },
    {
      stage: 10,
      title: '최종전: 월급 루팡 대마왕',
      subtitle: '최종 보스 격파 시 전설의 망치왕 등극!',
      duration: 34,
      targetScore: 8200,
      spawnInterval: 510,
      stayMin: 680,
      stayMax: 960,
      maxActive: 4,
      weights: { bill: 15, overtime: 20, impulse: 20, armored: 22, golden: 10, salary: 13 },
      bossHp: 9,
      bossName: '👑 최종 보스: 월급 루팡 대마왕! 9연타!',
    },
  ];

  function getEndlessConfig(elapsedSec) {
    const wave = Math.floor(elapsedSec / 20) + 1;
    const speedFactor = Math.min(wave - 1, 12);
    return {
      wave,
      spawnInterval: Math.max(390, 860 - speedFactor * 38),
      stayMin: Math.max(580, 1080 - speedFactor * 42),
      stayMax: Math.max(820, 1400 - speedFactor * 48),
      maxActive: Math.min(5, 2 + Math.floor(wave / 2)),
      weights: {
        bill: Math.max(14, 34 - speedFactor * 1.5),
        overtime: 22,
        impulse: Math.min(24, 12 + speedFactor * 1.2),
        armored: Math.min(24, wave >= 2 ? 10 + speedFactor * 1.3 : 0),
        golden: 8,
        salary: 14,
      },
    };
  }

  function evaluateRank(summary) {
    const { score, clearedAll, mode, maxStage, accuracy } = summary;
    if (clearedAll || score >= 48000) {
      return {
        grade: 'S+',
        title: '전설의 황금 뿅망치 대장군',
        quote: '고지서도 야근도 당신의 손목 스피드 앞에 무릎 꿇었습니다. 통장이 박수칩니다!',
        ribbon: '최고 명예 달성!',
      };
    }
    if (score >= 28000 || (mode === 'campaign' && maxStage >= 8)) {
      return {
        grade: 'S',
        title: '동네 오락실 최강 망치왕',
        quote: '100원 한 개로 오락실 구경꾼 20명을 모아버린 전설의 손놀림!',
        ribbon: '오락실 1등 기록!',
      };
    }
    if (score >= 14000 || (mode === 'campaign' && maxStage >= 5)) {
      return {
        grade: 'A',
        title: '월급 사수 철벽 경비대장',
        quote: '충동구매와 야근을 척척 쳐내는 실력자! 다음엔 최종 보스까지 가봅시다.',
        ribbon: '우수 월급 수호자',
      };
    }
    if (score >= 5500 || (mode === 'campaign' && maxStage >= 3)) {
      return {
        grade: 'B',
        title: '성실한 가계부 뿅망치 요원',
        quote: `명중률 ${accuracy}%! 월급 방어 감각이 올라오고 있습니다. 피버를 노려보세요!`,
        ribbon: '월급 방어 선방',
      };
    }
    return {
      grade: 'C',
      title: '월급 스쳐가는 입문 망치꾼',
      quote: '고지서가 살짝 빨랐네요! 월급 봉투는 피하고 뿅망치에 힘을 더 실어보세요.',
      ribbon: '도전은 계속된다',
    };
  }

  global.MoleStages = {
    MOLE_META,
    CAMPAIGN_STAGES,
    getEndlessConfig,
    evaluateRank,
  };
})(window);
