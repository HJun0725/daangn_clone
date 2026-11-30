window.App = window.App || {};

App.config = {
  API_BASE: '/api/v1',

  PAGE_SIZE: 12,

  CHAT_POLL_MS: 3000,

  DEV_LOGIN: true,
};

App.options = {
  regions: ['신당동', '약수동', '청구동', '황학동', '금호동', '옥수동', '한남동', '성수동'],
  regionPrefix: '서울특별시',

  buySellCategories: [
    '디지털기기', '생활가전', '가구/인테리어', '생활/주방', '유아동', '여성의류',
    '남성패션/잡화', '뷰티/미용', '스포츠/레저', '취미/게임/음반', '도서', '반려동물용품', '기타 중고물품',
  ],
  buySellStatus: { selling: '판매중', reserved: '예약중', sold: '거래완료' },

  carBrands: ['현대', '기아', '제네시스', '쉐보레', '르노', 'KG모빌리티', 'BMW', '벤츠', '아우디', '테슬라', '기타'],
  carFuels: { gasoline: '가솔린', diesel: '디젤', lpg: 'LPG', hybrid: '하이브리드', electric: '전기' },
  carStatus: { selling: '판매중', sold: '거래완료' },

  jobCategories: ['서빙', '주방', '카페/베이커리', '매장관리/판매', '편의점', '배달/운반', '청소', '돌봄', '사무보조', '기타'],
  jobPayTypes: { hourly: '시급', daily: '일급', monthly: '월급', per_task: '건당' },
  jobPeriods: { short: '단기', long: '1개월 이상' },
  jobStatus: { open: '모집중', closed: '마감' },
  days: [['mon', '월'], ['tue', '화'], ['wed', '수'], ['thu', '목'], ['fri', '금'], ['sat', '토'], ['sun', '일']],
};
