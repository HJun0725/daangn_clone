exports.isLoggedIn = (req, res, next) => {
  if (req.isAuthenticated()) next();
  else res.status(401).json({ detail: '로그인이 필요해요.' });
};
