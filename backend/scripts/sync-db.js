const { sequelize } = require('../models');

const force = process.argv.includes('--force');

(async () => {
  try {
    await sequelize.sync({ force });
    const tables = await sequelize.getQueryInterface().showAllTables();
    console.log(`[db] ${force ? '테이블을 다시 만들었습니다' : '동기화 완료'}: ${tables.join(', ')}`);
  } catch (err) {
    console.error('[db] 동기화 실패:', err.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
})();
