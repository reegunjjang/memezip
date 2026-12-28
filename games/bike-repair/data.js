(() => {
  const STORAGE_KEY = "bike_repair_save_v1";

  const TASK_META = {
    puncture: { id: "puncture", label: "펑크 패치", short: "펑크" },
    pump: { id: "pump", label: "공기압 펌프", short: "공기압" },
    chain: { id: "chain", label: "체인 걸기", short: "체인" },
    brake: { id: "brake", label: "브레이크 장력", short: "브레이크" }
  };

  const BIKE_TYPES = [
    {
      id: "kids",
      name: "어린이 보조바퀴 자전거",
      color: "#E07A2F",
      psiMin: 28,
      psiMax: 42,
      quotes: [
        "놀이터 가야 하는데 뒷바퀴가 푹 꺼졌어요!",
        "아저씨, 이거 금방 고쳐주실 수 있죠?"
      ]
    },
    {
      id: "basket",
      name: "동네 바구니 생활자전거",
      color: "#2C7A68",
      psiMin: 38,
      psiMax: 52,
      quotes: [
        "시장 장보고 나오니까 바퀴가 말랑하네요.",
        "장바구니 가득 실었더니 체인이 툭 빠졌어요."
      ]
    },
    {
      id: "cargo",
      name: "짐받이 배달자전거",
      color: "#435366",
      psiMin: 48,
      psiMax: 62,
      quotes: [
        "점심 피크 전이라 급해요! 브레이크랑 체인 좀 봐주세요.",
        "짐을 많이 실어서 공기압 짱짱하게 맞춰주세요."
      ]
    },
    {
      id: "hybrid",
      name: "통학용 하이브리드",
      color: "#2A6B9C",
      psiMin: 58,
      psiMax: 72,
      quotes: [
        "1교시 지각 직전이에요! 펑크만 얼른 때워주세요!",
        "오르막길 밟다가 체인이 뚝 빠져버렸어요."
      ]
    },
    {
      id: "minivelo",
      name: "출퇴근 접이식 미니벨로",
      color: "#B4652C",
      psiMin: 60,
      psiMax: 74,
      quotes: [
        "지하철역까지 타야 해서 제동이 칼같아야 해요.",
        "바퀴가 작아서 공기압이 딱 맞아야 잘 굴러가요."
      ]
    },
    {
      id: "road",
      name: "주말 고속 로드자전거",
      color: "#C43B2B",
      psiMin: 86,
      psiMax: 98,
      quotes: [
        "천변 동호회 모임 출발 10분 전! 고압으로 정확히 부탁드려요.",
        "유리 조각 밟은 것 같아요. 사포질 꼼꼼히 패치해 주세요."
      ]
    },
    {
      id: "mtb",
      name: "산악 오프로드 자전거",
      color: "#3F6A3B",
      psiMin: 34,
      psiMax: 46,
      quotes: [
        "뒷산 임도 내려오다 체인이 꼬이고 브레이크도 밀려요.",
        "돌길 지나다가 구멍이 두 군데나 난 것 같습니다."
      ]
    },
    {
      id: "tandem",
      name: "공원 2인용 탠덤 자전거",
      color: "#9E4F2F",
      psiMin: 64,
      psiMax: 76,
      quotes: [
        "둘이 같이 타니까 브레이크 장력이 딱 맞아야 안심돼요.",
        "긴 체인이 빠져서 페달이 헛돌아요!"
      ]
    },
    {
      id: "classic",
      name: "빈티지 클래식 자전거",
      color: "#6C5846",
      psiMin: 52,
      psiMax: 64,
      quotes: [
        "오래 아껴 탄 자전거라 꼼꼼하게 풀정비 부탁드립니다.",
        "벨 소리까지 깔끔하게 손봐 주신다고 소문 듣고 왔어요."
      ]
    },
    {
      id: "vip",
      name: "단골 주민 투어링 자전거",
      color: "#1F6E5C",
      psiMin: 72,
      psiMax: 82,
      quotes: [
        "사장님 실력 믿고 장거리 종주 전에 풀점검 맡깁니다!",
        "펑크부터 브레이크까지 완벽하게 세팅해 주세요."
      ]
    }
  ];

  const STAGES = [
    {
      id: 1,
      name: "아침 등교 첫 손님",
      subtitle: "펑크 찾기 + 공기압 기본",
      bikes: 2,
      timeLimit: 75,
      bikePool: ["kids", "basket"],
      tasks: ["puncture", "pump"],
      punctureCount: 1,
      needSandpaper: false,
      psiTolerance: 14,
      chainHooks: 2,
      brakeZoneWidth: 16,
      starThresholds: [1400, 2100, 2700]
    },
    {
      id: 2,
      name: "골목 장보기 러시",
      subtitle: "빠진 체인 첫 등장",
      bikes: 2,
      timeLimit: 80,
      bikePool: ["basket", "hybrid"],
      tasks: ["puncture", "pump", "chain"],
      punctureCount: 1,
      needSandpaper: false,
      psiTolerance: 13,
      chainHooks: 2,
      brakeZoneWidth: 15,
      starThresholds: [2000, 2800, 3600]
    },
    {
      id: 3,
      name: "점심 배달 급수리",
      subtitle: "체인 + 브레이크 + 펌프",
      bikes: 3,
      timeLimit: 90,
      bikePool: ["cargo", "basket"],
      tasks: ["chain", "brake", "pump"],
      punctureCount: 1,
      needSandpaper: false,
      psiTolerance: 12,
      chainHooks: 2,
      brakeZoneWidth: 15,
      starThresholds: [2900, 4000, 5000]
    },
    {
      id: 4,
      name: "하교길 통학 행렬",
      subtitle: "이중 펑크 튜브 수리",
      bikes: 3,
      timeLimit: 95,
      bikePool: ["hybrid", "kids", "basket"],
      tasks: ["puncture", "pump", "chain"],
      punctureCount: 2,
      needSandpaper: false,
      psiTolerance: 12,
      chainHooks: 2,
      brakeZoneWidth: 14,
      starThresholds: [3200, 4400, 5600]
    },
    {
      id: 5,
      name: "비 온 뒤 빗길 점검",
      subtitle: "4공정 풀코스 첫 도전",
      bikes: 2,
      timeLimit: 92,
      bikePool: ["minivelo", "hybrid"],
      tasks: ["puncture", "pump", "chain", "brake"],
      punctureCount: 1,
      needSandpaper: false,
      psiTolerance: 11,
      chainHooks: 3,
      brakeZoneWidth: 13,
      starThresholds: [2800, 3900, 4900]
    },
    {
      id: 6,
      name: "주말 천변 라이딩 대란",
      subtitle: "사포질 패치 + 고압 로드",
      bikes: 3,
      timeLimit: 105,
      bikePool: ["road", "minivelo"],
      tasks: ["puncture", "pump", "chain", "brake"],
      punctureCount: 1,
      needSandpaper: true,
      psiTolerance: 10,
      chainHooks: 3,
      brakeZoneWidth: 12,
      starThresholds: [4100, 5500, 6800]
    },
    {
      id: 7,
      name: "뒷산 임도 흙먼지 정비",
      subtitle: "이중 사포 펑크 + 정밀 체인",
      bikes: 3,
      timeLimit: 110,
      bikePool: ["mtb", "cargo"],
      tasks: ["puncture", "pump", "chain", "brake"],
      punctureCount: 2,
      needSandpaper: true,
      psiTolerance: 10,
      chainHooks: 3,
      brakeZoneWidth: 11,
      starThresholds: [4500, 6000, 7400]
    },
    {
      id: 8,
      name: "커플 공원 나들이",
      subtitle: "탠덤 정밀 브레이크·고압",
      bikes: 3,
      timeLimit: 105,
      bikePool: ["tandem", "road"],
      tasks: ["puncture", "pump", "chain", "brake"],
      punctureCount: 2,
      needSandpaper: true,
      psiTolerance: 9,
      chainHooks: 3,
      brakeZoneWidth: 10,
      starThresholds: [4700, 6300, 7800]
    },
    {
      id: 9,
      name: "장인의 복원 의뢰",
      subtitle: "클래식 4대 연속 풀정비",
      bikes: 4,
      timeLimit: 132,
      bikePool: ["classic", "minivelo", "road"],
      tasks: ["puncture", "pump", "chain", "brake"],
      punctureCount: 2,
      needSandpaper: true,
      psiTolerance: 9,
      chainHooks: 3,
      brakeZoneWidth: 10,
      starThresholds: [6000, 8000, 9900]
    },
    {
      id: 10,
      name: "일요일 오후 만석 대소동",
      subtitle: "동네 명의 최종 마스터 시험",
      bikes: 4,
      timeLimit: 130,
      bikePool: ["vip", "road", "mtb", "tandem", "classic"],
      tasks: ["puncture", "pump", "chain", "brake"],
      punctureCount: 2,
      needSandpaper: true,
      psiTolerance: 8,
      chainHooks: 3,
      brakeZoneWidth: 9,
      starThresholds: [6400, 8600, 10800]
    }
  ];

  function createDefaultSave() {
    return {
      unlockedStage: 1,
      stageStars: {},
      stageBestScores: {},
      endlessBestScore: 0,
      endlessBestStreak: 0,
      totalBikesRepaired: 0,
      soundMuted: false,
      shopName: "동네 수리방 사장님"
    };
  }

  function loadSave() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw);
      return {
        ...createDefaultSave(),
        ...parsed,
        stageStars: parsed.stageStars || {},
        stageBestScores: parsed.stageBestScores || {}
      };
    } catch {
      return createDefaultSave();
    }
  }

  function persistSave(save) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // ignore storage quota errors
    }
  }

  function getTotalStars(save) {
    return Object.values(save.stageStars || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
  }

  function getClearedCount(save) {
    return Object.values(save.stageStars || {}).filter((v) => Number(v) > 0).length;
  }

  function getRankTitle(save) {
    const stars = getTotalStars(save);
    const streak = save.endlessBestStreak || 0;
    if (stars >= 27 || streak >= 15) return "전설의 동네 자전거 명의";
    if (stars >= 18 || streak >= 10) return "천변 라이딩 해결사";
    if (stars >= 10 || streak >= 6) return "베테랑 골목 수리공";
    if (stars >= 3 || streak >= 2) return "믿음직한 수리방 사장님";
    return "수습 보조 정비사";
  }

  function getBikeById(id) {
    return BIKE_TYPES.find((b) => b.id === id) || BIKE_TYPES[0];
  }

  window.BikeRepairData = {
    STORAGE_KEY,
    TASK_META,
    BIKE_TYPES,
    STAGES,
    loadSave,
    persistSave,
    getTotalStars,
    getClearedCount,
    getRankTitle,
    getBikeById
  };
})();
