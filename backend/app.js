const path = require('path');
const express = require('express');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const SequelizeStore = require('connect-session-sequelize')(session.Store);
const passport = require('passport');

const config = require('./config/env');
const { sequelize } = require('./models');
const passportConfig = require('./passport');
const { apiNotFound, errorHandler } = require('./middlewares/errors');

const usersRouter = require('./routes/users');
const buySellRouter = require('./routes/buy-sell');
const usedCarRouter = require('./routes/used-car');
const partTimeJobRouter = require('./routes/part-time-job');
const chatRouter = require('./routes/chat');

const app = express();
app.set('port', config.port);
passportConfig();

const sessionStore = new SequelizeStore({
  db: sequelize,
  tableName: 'sessions',
  expiration: config.sessionIdleMs,
  checkExpirationInterval: 15 * 60 * 1000,
});

if (!config.isTest) app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser(config.cookieSecret));
app.use(session({
  name: config.sessionCookieName,
  secret: config.cookieSecret,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.env === 'production',
  },
}));
app.use(passport.initialize());
app.use(passport.session());

app.use('/api/v1/users', usersRouter);
app.use('/api/v1/buy-sell', buySellRouter);
app.use('/api/v1/used-car', usedCarRouter);
app.use('/api/v1/part-time-job', partTimeJobRouter);
app.use('/api/v1/chat', chatRouter);
app.use('/api', apiNotFound);

app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.use(errorHandler);

app.ready = sequelize.sync().then(() => sessionStore.sync());

if (require.main === module) {
  app.ready
    .then(() => {
      app.listen(app.get('port'), () => {
        console.log(`[server] http://localhost:${app.get('port')} (${config.env})`);
      });
    })
    .catch((err) => {
      console.error('[server] DB 준비 실패:', err.message);
      process.exit(1);
    });
}

module.exports = app;
