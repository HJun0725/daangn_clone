const express = require('express');
const { Op } = require('sequelize');

const { User, BuySell, BuySellLike } = require('../models');
const { isLoggedIn } = require('../middlewares/auth');

const router = express.Router();

const author = { model: User, as: 'author', attributes: ['id', 'nickname', 'region', 'manner_temp', 'profile_image_url'] };
const FIELDS = ['title', 'description', 'price', 'category', 'region'];

function filter(query) {
  const where = {};
  if (query.category) where.category = query.category;
  if (query.region) where.region = query.region;
  if (query.status) where.status = query.status;
  if (query.author_id) where.author_id = query.author_id;
  if (query.min_price) where.price = { ...where.price, [Op.gte]: query.min_price };
  if (query.max_price) where.price = { ...where.price, [Op.lte]: query.max_price };
  return where;
}

async function sendList(req, res, where) {
  const page = Number(req.query.page) || 1;
  const size = Number(req.query.size) || 20;
  const { rows, count } = await BuySell.findAndCountAll({
    where,
    include: author,
    order: [['created_at', 'DESC']],
    limit: size,
    offset: (page - 1) * size,
  });
  res.json({ items: rows, total: count, page, size });
}

router.get('/', async (req, res, next) => {
  try {
    await sendList(req, res, filter(req.query));
  } catch (err) {
    next(err);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const where = filter(req.query);
    where[Op.or] = [
      { title: { [Op.like]: `%${req.query.q || ''}%` } },
      { description: { [Op.like]: `%${req.query.q || ''}%` } },
    ];
    await sendList(req, res, where);
  } catch (err) {
    next(err);
  }
});

router.get('/:id(\\d+)', async (req, res, next) => {
  try {
    const post = await BuySell.findByPk(req.params.id, { include: author });
    if (!post) return res.status(404).json({ detail: '게시글을 찾을 수 없어요.' });

    await post.update({ view_count: post.view_count + 1 });
    const like_count = await BuySellLike.count({ where: { buy_sell_id: post.id } });
    const liked = req.user
      ? !!(await BuySellLike.findOne({ where: { buy_sell_id: post.id, user_id: req.user.id } }))
      : false;

    res.json({ ...post.toJSON(), like_count, liked });
  } catch (err) {
    next(err);
  }
});

router.post('/', isLoggedIn, async (req, res, next) => {
  try {
    const post = await BuySell.create({
      ...req.body,
      region: req.body.region || req.user.region,
      author_id: req.user.id,
    }, { fields: [...FIELDS, 'author_id'] });
    res.status(201).json(post);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id(\\d+)', isLoggedIn, async (req, res, next) => {
  try {
    const post = await BuySell.findByPk(req.params.id);
    if (!post) return res.status(404).json({ detail: '게시글을 찾을 수 없어요.' });
    if (post.author_id !== req.user.id) return res.status(403).json({ detail: '내가 쓴 글만 수정할 수 있어요.' });

    await post.update(req.body, { fields: FIELDS });
    res.json(post);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id(\\d+)', isLoggedIn, async (req, res, next) => {
  try {
    const post = await BuySell.findByPk(req.params.id);
    if (!post) return res.status(404).json({ detail: '게시글을 찾을 수 없어요.' });
    if (post.author_id !== req.user.id) return res.status(403).json({ detail: '내가 쓴 글만 삭제할 수 있어요.' });

    await post.destroy();
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

router.patch('/:id(\\d+)/status', isLoggedIn, async (req, res, next) => {
  try {
    const post = await BuySell.findByPk(req.params.id);
    if (!post) return res.status(404).json({ detail: '게시글을 찾을 수 없어요.' });
    if (post.author_id !== req.user.id) return res.status(403).json({ detail: '내가 쓴 글만 바꿀 수 있어요.' });

    await post.update({ status: req.body.status });
    res.json(post);
  } catch (err) {
    next(err);
  }
});

router.post('/:id(\\d+)/like', isLoggedIn, async (req, res, next) => {
  try {
    const where = { buy_sell_id: req.params.id, user_id: req.user.id };
    const like = await BuySellLike.findOne({ where });
    if (like) await like.destroy();
    else await BuySellLike.create(where);

    const like_count = await BuySellLike.count({ where: { buy_sell_id: req.params.id } });
    res.json({ liked: !like, like_count });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
