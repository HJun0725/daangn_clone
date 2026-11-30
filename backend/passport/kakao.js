const passport = require('passport');
const KakaoStrategy = require('passport-kakao').Strategy;

const config = require('../config/env');
const { User } = require('../models');

module.exports = () => {
  if (!config.kakao.enabled) return;

  passport.use(new KakaoStrategy({
    clientID: config.kakao.clientID,
    clientSecret: config.kakao.clientSecret,
    callbackURL: config.kakao.callbackURL,
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      const [user] = await User.findOrCreate({
        where: { kakao_id: String(profile.id) },
        defaults: {
          nickname: profile.username && profile.username.length >= 2 ? profile.username.slice(0, 12) : `당근이${profile.id % 10000}`,
          profile_image_url: (profile._json.properties || {}).profile_image || null,
        },
      });
      done(null, user);
    } catch (err) {
      done(err);
    }
  }));
};
