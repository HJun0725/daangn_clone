const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const env = process.env.NODE_ENV || 'development';

function required(name) {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`[config] .env 에 ${name} 값이 없습니다.`);
  }
  return value;
}

const port = Number(process.env.PORT) || 3000;

module.exports = {
  env,
  isTest: env === 'test',
  port,

  cookieSecret: required('COOKIE_SECRET'),
  sessionCookieName: 'daangn.sid',
  sessionIdleMs: 24 * 60 * 60 * 1000,

  kakao: {
    clientID: process.env.KAKAO_ID || '',
    clientSecret: process.env.KAKAO_SECRET || undefined,
    callbackURL: process.env.KAKAO_CALLBACK_URL || `http://localhost:${port}/api/v1/users/kakao/callback`,
    get enabled() { return Boolean(this.clientID); },
  },
};
