const passport = require('passport');
const { User } = require('../models');
const kakao = require('./kakao');

module.exports = () => {
  passport.serializeUser((user, done) => done(null, user.id));

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findByPk(id);
      done(null, user || false);
    } catch (err) {
      done(err);
    }
  });

  kakao();
};
