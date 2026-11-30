const express = require('express');
const { Op } = require('sequelize');

const { User, PartTimeJob, JobApplication } = require('../models');
const { isLoggedIn } = require('../middlewares/auth');

const router = express.Router();

const userInfo = ['id', 'nickname', 'region', 'manner_temp', 'profile_image_url'];
const author = { model: User, as: 'author', attributes: userInfo };
const FIELDS = ['title', 'description', 'pay_type', 'pay', 'work_period', 'work_days', 'work_time', 'job_category', 'company', 'region'];

function filter(query) {
  const where = {};
  if (query.job_category) where.job_category = query.job_category;
  if (query.work_period) where.work_period = query.work_period;
  if (query.pay_type) where.pay_type = query.pay_type;
  if (query.region) where.region = query.region;
  if (query.status) where.status = query.status;
  if (query.author_id) where.author_id = query.author_id;
  return where;
}

async function sendList(req, res, where) {
  const page = Number(req.query.page) || 1;
  const size = Number(req.query.size) || 20;
  const { rows, count } = await PartTimeJob.findAndCountAll({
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
    where[Op.or] = [{ title: like }, { description: like }, { company: like }];
    await sendList(req, res, where);
  } catch (err) {
    next(err);
  }
});

router.get('/:id(\\d+)', async (req, res, next) => {
  try {
    const job = await PartTimeJob.findByPk(req.params.id, { include: author });
    if (!job) return res.status(404).json({ detail: '공고를 찾을 수 없어요.' });

    await job.update({ view_count: job.view_count + 1 });
    const applicant_count = await JobApplication.count({ where: { part_time_job_id: job.id } });
    const applied = req.user
      ? !!(await JobApplication.findOne({ where: { part_time_job_id: job.id, user_id: req.user.id } }))
      : false;

    res.json({ ...job.toJSON(), applicant_count, applied });
  } catch (err) {
    next(err);
  }
});

router.post('/', isLoggedIn, async (req, res, next) => {
  try {
    const job = await PartTimeJob.create({
      ...req.body,
      region: req.body.region || req.user.region,
      author_id: req.user.id,
    }, { fields: [...FIELDS, 'author_id'] });
    res.status(201).json(job);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id(\\d+)', isLoggedIn, async (req, res, next) => {
  try {
    const job = await PartTimeJob.findByPk(req.params.id);
    if (!job) return res.status(404).json({ detail: '공고를 찾을 수 없어요.' });
    if (job.author_id !== req.user.id) return res.status(403).json({ detail: '내가 쓴 공고만 수정할 수 있어요.' });

    await job.update(req.body, { fields: FIELDS });
    res.json(job);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id(\\d+)', isLoggedIn, async (req, res, next) => {
  try {
    const job = await PartTimeJob.findByPk(req.params.id);
    if (!job) return res.status(404).json({ detail: '공고를 찾을 수 없어요.' });
    if (job.author_id !== req.user.id) return res.status(403).json({ detail: '내가 쓴 공고만 삭제할 수 있어요.' });

    await job.destroy();
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

router.patch('/:id(\\d+)/status', isLoggedIn, async (req, res, next) => {
  try {
    const job = await PartTimeJob.findByPk(req.params.id);
    if (!job) return res.status(404).json({ detail: '공고를 찾을 수 없어요.' });
    if (job.author_id !== req.user.id) return res.status(403).json({ detail: '내가 쓴 공고만 바꿀 수 있어요.' });

    await job.update({ status: req.body.status });
    res.json(job);
  } catch (err) {
    next(err);
  }
});

router.post('/:id(\\d+)/apply', isLoggedIn, async (req, res, next) => {
  try {
    const job = await PartTimeJob.findByPk(req.params.id);
    if (!job) return res.status(404).json({ detail: '공고를 찾을 수 없어요.' });

    const application = await JobApplication.create({
      part_time_job_id: job.id,
      user_id: req.user.id,
      message: req.body.message,
    });
    res.status(201).json(application);
  } catch (err) {
    next(err);
  }
});

router.get('/:id(\\d+)/applicants', isLoggedIn, async (req, res, next) => {
  try {
    const job = await PartTimeJob.findByPk(req.params.id);
    if (!job) return res.status(404).json({ detail: '공고를 찾을 수 없어요.' });
    if (job.author_id !== req.user.id) return res.status(403).json({ detail: '공고 작성자만 볼 수 있어요.' });

    const applicants = await JobApplication.findAll({
      where: { part_time_job_id: job.id },
      include: { model: User, as: 'user', attributes: userInfo },
      order: [['created_at', 'DESC']],
    });
    res.json({ items: applicants, total: applicants.length });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
