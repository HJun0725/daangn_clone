const express = require('express');
const { Op } = require('sequelize');

const { User, UsedCar } = require('../models');
const { isLoggedIn } = require('../middlewares/auth');

const router = express.Router();

const author = { model: User, as: 'author', attributes: ['id', 'nickname', 'region', 'manner_temp', 'profile_image_url'] };
const FIELDS = ['title', 'description', 'price', 'brand', 'year', 'mileage', 'fuel', 'region'];

function filter(query) {
  const where = {};
  if (query.brand) where.brand = query.brand;
  if (query.fuel) where.fuel = query.fuel;
  if (query.region) where.region = query.region;
  if (query.status) where.status = query.status;
  if (query.author_id) where.author_id = query.author_id;
  if (query.min_year) where.year = { ...where.year, [Op.gte]: query.min_year };
  if (query.max_year) where.year = { ...where.year, [Op.lte]: query.max_year };
  if (query.max_mileage) where.mileage = { [Op.lte]: query.max_mileage };
  if (query.min_price) where.price = { ...where.price, [Op.gte]: query.min_price };
  if (query.max_price) where.price = { ...where.price, [Op.lte]: query.max_price };
  return where;
}

async function sendList(req, res, where) {
  const page = Number(req.query.page) || 1;
  const size = Number(req.query.size) || 20;
  const { rows, count } = await UsedCar.findAndCountAll({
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
    const like = { [Op.like]: `%${req.query.q || ''}%` };
    where[Op.or] = [{ title: like }, { description: like }, { brand: like }];
    await sendList(req, res, where);
  } catch (err) {
    next(err);
  }
});

router.get('/:id(\\d+)', async (req, res, next) => {
  try {
    const car = await UsedCar.findByPk(req.params.id, { include: author });
    if (!car) return res.status(404).json({ detail: '게시글을 찾을 수 없어요.' });

    await car.update({ view_count: car.view_count + 1 });
    res.json(car);
  } catch (err) {
    next(err);
  }
});

router.post('/', isLoggedIn, async (req, res, next) => {
  try {
    const car = await UsedCar.create({
      ...req.body,
      region: req.body.region || req.user.region,
      author_id: req.user.id,
    }, { fields: [...FIELDS, 'author_id'] });
    res.status(201).json(car);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id(\\d+)', isLoggedIn, async (req, res, next) => {
  try {
    const car = await UsedCar.findByPk(req.params.id);
    if (!car) return res.status(404).json({ detail: '게시글을 찾을 수 없어요.' });
    if (car.author_id !== req.user.id) return res.status(403).json({ detail: '내가 쓴 글만 수정할 수 있어요.' });

    await car.update(req.body, { fields: FIELDS });
    res.json(car);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id(\\d+)', isLoggedIn, async (req, res, next) => {
  try {
    const car = await UsedCar.findByPk(req.params.id);
    if (!car) return res.status(404).json({ detail: '게시글을 찾을 수 없어요.' });
    if (car.author_id !== req.user.id) return res.status(403).json({ detail: '내가 쓴 글만 삭제할 수 있어요.' });

    await car.destroy();
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

router.patch('/:id(\\d+)/status', isLoggedIn, async (req, res, next) => {
  try {
    const car = await UsedCar.findByPk(req.params.id);
    if (!car) return res.status(404).json({ detail: '게시글을 찾을 수 없어요.' });
    if (car.author_id !== req.user.id) return res.status(403).json({ detail: '내가 쓴 글만 바꿀 수 있어요.' });

    await car.update({ status: req.body.status });
    res.json(car);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
