const config = require('../config/env');
const { sequelize } = require('../models');

(async () => {
  const { database, host, port, username } = sequelize.config;
  console.log(`[env] ${config.env}`);
  console.log(`[db] ${username}@${host}:${port}/${database} 접속 시도...`);
  try {
    await sequelize.authenticate();
    console.log('[db] 연결 성공');
  } catch (err) {
    console.error(`[db] 연결 실패: ${err.original ? err.original.code : ''} ${err.message}`);
    if (/Unknown database/i.test(err.message)) console.error('     → npm run db:create 로 DB 를 먼저 만드세요.');
    process.exitCode = 1;
  }
  console.log(`[kakao] REST API 키: ${config.kakao.enabled ? '설정됨' : '없음 (카카오 로그인 꺼짐)'}`);
  console.log(`[kakao] Client Secret: ${config.kakao.clientSecret ? '설정됨' : '사용 안 함'}`);
  console.log(`[kakao] Redirect URI: ${config.kakao.callbackURL}`);
  await sequelize.close();
})();
