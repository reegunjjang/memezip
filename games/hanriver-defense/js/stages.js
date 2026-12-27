'use strict';

window.HR_DATA = (function () {
  const UPGRADES = {
    tent: {
      id: 'tent',
      name: '그늘막',
      desc: '갈매기 급강하 피해 감소 · 상공 감속',
      costs: [40, 75, 120],
      maxLevel: 3
    },
    windbreak: {
      id: 'windbreak',
      name: '방풍벽',
      desc: '한강 칼바람 차단 · 돗자리 침범 반사',
      costs: [35, 70, 110],
      maxLevel: 3
    },
    umbrella: {
      id: 'umbrella',
      name: '장우산',
      desc: '주기적 회전 방어막 · 음식 소량 회복',
      costs: [45, 80, 130],
      maxLevel: 3
    },
    scarecrow: {
      id: 'scarecrow',
      name: '허수아비',
      desc: '가장 가까운 새 자동 퇴치 (풍선인형)',
      costs: [55, 95, 145],
      maxLevel: 3
    }
  };

  const ENEMY_TYPES = {
    pigeon: {
      id: 'pigeon',
      name: '닭둘기',
      hp: 1,
      speed: 62,
      damage: 7,
      points: 10,
      score: 60,
      radius: 22,
      category: 'pigeon'
    },
    chonkyPigeon: {
      id: 'chonkyPigeon',
      name: '뚱둘기',
      hp: 2,
      speed: 44,
      damage: 12,
      points: 16,
      score: 110,
      radius: 27,
      category: 'pigeon'
    },
    seagull: {
      id: 'seagull',
      name: '새우과자 갈매기',
      hp: 1,
      speed: 104,
      damage: 10,
      points: 14,
      score: 95,
      radius: 24,
      category: 'seagull'
    },
    dashSeagull: {
      id: 'dashSeagull',
      name: '돌진 갈매기',
      hp: 2,
      speed: 96,
      damage: 14,
      points: 20,
      score: 145,
      radius: 25,
      category: 'seagull'
    },
    gust: {
      id: 'gust',
      name: '한강 칼바람',
      hp: 2,
      speed: 88,
      damage: 11,
      points: 16,
      score: 120,
      radius: 30,
      category: 'hazard'
    },
    trespasser: {
      id: 'trespasser',
      name: '돗자리 침범',
      hp: 2,
      speed: 74,
      damage: 11,
      points: 15,
      score: 115,
      radius: 25,
      category: 'hazard'
    },
    bossSeagull: {
      id: 'bossSeagull',
      name: "여의도 대왕 갈매기 '갈매킹'",
      hp: 26,
      speed: 52,
      damage: 18,
      points: 150,
      score: 1500,
      radius: 52,
      category: 'seagull'
    }
  };

  // Themes: 'afternoon', 'sunset', 'storm', 'night'
  const STAGES = [
    {
      id: 1,
      name: '평화로운 오후',
      shortName: '평화로운 오후',
      theme: 'afternoon',
      duration: 18,
      startPoints: 30,
      spawnInterval: 1.55,
      maxConcurrent: 5,
      pool: [
        { type: 'pigeon', weight: 10 }
      ],
      introToast: '1단계: 평화로운 오후! 닭둘기부터 탭·스와이프로 쫓아내세요.',
      clearFlavor: '치킨 한 조각도 안 뺏긴 완벽한 한강 첫 피크닉!'
    },
    {
      id: 2,
      name: '여의도 둘기 정찰대',
      shortName: '둘기 정찰대',
      theme: 'afternoon',
      duration: 21,
      startPoints: 40,
      spawnInterval: 1.32,
      maxConcurrent: 7,
      pool: [
        { type: 'pigeon', weight: 7 },
        { type: 'chonkyPigeon', weight: 3 }
      ],
      introToast: '2단계: 뚱둘기 등장! 두 번 탭하거나 시원하게 스와이프하세요.',
      clearFlavor: '여의도 토박이 뚱둘기들도 혀를 내두르고 물러났습니다.'
    },
    {
      id: 3,
      name: '새우과자 냄새 포착',
      shortName: '갈매기 출현',
      theme: 'afternoon',
      duration: 22,
      startPoints: 50,
      spawnInterval: 1.18,
      maxConcurrent: 8,
      pool: [
        { type: 'pigeon', weight: 5 },
        { type: 'chonkyPigeon', weight: 2 },
        { type: 'seagull', weight: 5 }
      ],
      introToast: '3단계: 강가에서 새우과자 갈매기가 급강하합니다! 그늘막 추천!',
      clearFlavor: '갈매기 편대의 첫 치킨 습격을 깔끔하게 막아냈습니다.'
    },
    {
      id: 4,
      name: '옆자리 돗자리 침범',
      shortName: '돗자리 침범',
      theme: 'sunset',
      duration: 24,
      startPoints: 60,
      spawnInterval: 1.12,
      maxConcurrent: 9,
      pool: [
        { type: 'pigeon', weight: 4 },
        { type: 'seagull', weight: 4 },
        { type: 'trespasser', weight: 4 }
      ],
      introToast: '4단계: 공과 발이 돗자리로 굴러옵니다! 방풍벽으로 경계를 지키세요.',
      clearFlavor: '우리 돗자리 영토 주권을 완벽하게 사수했습니다!'
    },
    {
      id: 5,
      name: '비둘기 떼 습격',
      shortName: '비둘기 떼 습격',
      theme: 'sunset',
      duration: 25,
      startPoints: 75,
      spawnInterval: 0.78,
      maxConcurrent: 14,
      flockEvent: true,
      pool: [
        { type: 'pigeon', weight: 9 },
        { type: 'chonkyPigeon', weight: 5 }
      ],
      introToast: '5단계: 경보! 여의도 비둘기 떼 대습격! 스와이프 연타로 쓸어내세요!',
      clearFlavor: '하늘을 뒤덮은 비둘기 떼를 수건 휘두르기로 진압했습니다!'
    },
    {
      id: 6,
      name: '반포 노을 갈매기 편대',
      shortName: '돌진 갈매기',
      theme: 'sunset',
      duration: 26,
      startPoints: 85,
      spawnInterval: 0.96,
      maxConcurrent: 11,
      pool: [
        { type: 'seagull', weight: 5 },
        { type: 'dashSeagull', weight: 5 },
        { type: 'pigeon', weight: 2 }
      ],
      introToast: '6단계: 빨간 느낌표(!) 돌진 갈매기 주의! 돌진 전에 쳐내세요!',
      clearFlavor: '노을빛 반포 대교 아래서 갈매기 편대를 완파했습니다.'
    },
    {
      id: 7,
      name: '치킨 오픈! 냄새 경보',
      shortName: '치킨 냄새 경보',
      theme: 'storm',
      duration: 27,
      startPoints: 95,
      spawnInterval: 0.88,
      maxConcurrent: 12,
      pool: [
        { type: 'pigeon', weight: 3 },
        { type: 'chonkyPigeon', weight: 3 },
        { type: 'seagull', weight: 4 },
        { type: 'dashSeagull', weight: 3 },
        { type: 'trespasser', weight: 3 }
      ],
      introToast: '7단계: 치킨 상자를 열자마자 사방에서 몰려옵니다! 허수아비 가동!',
      clearFlavor: '황금 후라이드 치킨의 바삭함을 끝까지 지켜냈습니다.'
    },
    {
      id: 8,
      name: '한강 칼바람',
      shortName: '한강 칼바람',
      theme: 'storm',
      duration: 28,
      startPoints: 110,
      spawnInterval: 0.84,
      maxConcurrent: 13,
      windStorm: true,
      pool: [
        { type: 'gust', weight: 7 },
        { type: 'seagull', weight: 4 },
        { type: 'dashSeagull', weight: 2 },
        { type: 'trespasser', weight: 2 }
      ],
      introToast: '8단계: 한강 칼바람 주의보! 전단지 돌풍은 방풍벽과 스와이프로 차단!',
      clearFlavor: '매서운 한강 강풍 속에서도 한강 라면 국물 한 방울 안 흘렸습니다!'
    },
    {
      id: 9,
      name: '치맥 사수 총력전',
      shortName: '치맥 총력전',
      theme: 'night',
      duration: 30,
      startPoints: 125,
      spawnInterval: 0.74,
      maxConcurrent: 15,
      pool: [
        { type: 'pigeon', weight: 3 },
        { type: 'chonkyPigeon', weight: 3 },
        { type: 'seagull', weight: 4 },
        { type: 'dashSeagull', weight: 4 },
        { type: 'gust', weight: 4 },
        { type: 'trespasser', weight: 3 }
      ],
      introToast: '9단계: 밤도깨비 야시장 총력전! 모든 돗자리 장비를 풀가동하세요!',
      clearFlavor: '이제 마지막 대왕 갈매기 편대만 남았습니다!'
    },
    {
      id: 10,
      name: '초대형 보스 갈매기 편대',
      shortName: '보스 갈매기 편대',
      theme: 'night',
      duration: 90,
      startPoints: 145,
      spawnInterval: 1.25,
      maxConcurrent: 12,
      bossStage: true,
      pool: [
        { type: 'seagull', weight: 5 },
        { type: 'dashSeagull', weight: 3 },
        { type: 'gust', weight: 3 },
        { type: 'pigeon', weight: 2 }
      ],
      introToast: "10단계 최종전: 대왕 갈매기 '갈매킹' 강림! 호위 편대를 뚫고 격퇴하세요!",
      clearFlavor: "전설의 대왕 갈매기 '갈매킹'을 격퇴하고 한강 치맥의 전설이 되었습니다!"
    }
  ];

  function getRankTitle(totalStars, highestCleared, endlessBest) {
    if (highestCleared >= 10 && totalStars >= 27) return '한강 치맥 절대수호자';
    if (highestCleared >= 10) return '갈매킹 격퇴 사령관';
    if (highestCleared >= 7) return '반포 칼바람 방패장';
    if (highestCleared >= 5) return '여의도 둘기 진압대장';
    if (highestCleared >= 3) return '한강 돗자리 지킴이';
    if (endlessBest >= 2500) return '무한 피크닉 철인';
    return '한강 피크닉 수습생';
  }

  return {
    UPGRADES,
    ENEMY_TYPES,
    STAGES,
    getRankTitle
  };
})();
