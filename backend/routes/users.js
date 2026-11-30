const express = require('express');
const passport = require('passport');

const config = require('../config/env');
const { User } = require('../models');
const { isLoggedIn } = require('../middlewares/auth');

const router = express.Router();

const userInfo = ['id', 'nickname', 'region', 'manner_temp', 'profile_image_url', 'created_at'];

const afterLogin = (user) => (user.region ? '/#/' : '/#/users/region');

router.get('/kakao', passport.authenticate('kakao'));

router.get('/kakao/callback',
  passport.authenticate('kakao', { failureRedirect: '/#/login?error=kakao' }),
  (req, res) => res.redirect(afterLogin(req.user)));

if (config.env !== 'production') {
  router.post('/dev-login', async (req, res, next) => {
    try {
      const [user] = await User.findOrCreate({
        where: { kakao_id: `dev:${req.body.nickname}` },
        defaults: { nickname: req.body.nickname, region: req.body.region },
      });
      req.login(user, (err) => (err ? next(err) : res.json(user)));
    } catch (err) {
      next(err);
    }
  });
}

router.post('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => res.status(204).end());
  });
});

router.get('/me', isLoggedIn, (req, res) => {
  res.json(req.user);
});

router.patch('/me', isLoggedIn, async (req, res, next) => {
  try {
    await req.user.update(req.body, { fields: ['nickname', 'region'] });
    res.json(req.user);
  } catch (err) {
    next(err);
  }
});

router.get('/:id(\\d+)', async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, { attributes: userInfo });
    if (!user) return res.status(404).json({ detail: '사용자를 찾을 수 없어요.' });
    res.json(user);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
