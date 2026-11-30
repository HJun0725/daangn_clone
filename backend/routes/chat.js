const express = require('express');
const { Op } = require('sequelize');

const { User, BuySell, UsedCar, PartTimeJob, ChatRoom, ChatMessage } = require('../models');
const { isLoggedIn } = require('../middlewares/auth');

const router = express.Router();

const userInfo = ['id', 'nickname', 'region', 'manner_temp', 'profile_image_url'];
const roomInclude = [
  { model: User, as: 'buyer', attributes: userInfo },
  { model: User, as: 'seller', attributes: userInfo },
  { model: BuySell, as: 'buy_sell' },
  { model: UsedCar, as: 'used_car' },
  { model: PartTimeJob, as: 'part_time_job' },
];
const POSTS = {
  'buy-sell': { model: BuySell, column: 'buy_sell_id' },
  'used-car': { model: UsedCar, column: 'used_car_id' },
  'part-time-job': { model: PartTimeJob, column: 'part_time_job_id' },
};

const mine = (user) => ({ [Op.or]: [{ buyer_id: user.id }, { seller_id: user.id }] });

router.use(isLoggedIn);

router.get('/rooms', async (req, res, next) => {
  try {
    const rooms = await ChatRoom.findAll({
      where: mine(req.user),
      include: roomInclude,
      order: [['updated_at', 'DESC']],
    });
    res.json({ items: rooms, total: rooms.length });
  } catch (err) {
    next(err);
  }
});

router.post('/rooms', async (req, res, next) => {
  try {
    const target = POSTS[req.body.post_type];
    if (!target) return res.status(400).json({ detail: '게시글 종류가 올바르지 않아요.' });
    const post = await target.model.findByPk(req.body.post_id);
    if (!post) return res.status(404).json({ detail: '게시글을 찾을 수 없어요.' });

    const [room] = await ChatRoom.findOrCreate({
      where: { [target.column]: post.id, buyer_id: req.user.id },
      defaults: { seller_id: post.author_id },
    });
    res.status(201).json(await ChatRoom.findByPk(room.id, { include: roomInclude }));
  } catch (err) {
    next(err);
  }
});

router.get('/rooms/:id(\\d+)/messages', async (req, res, next) => {
  try {
    const room = await ChatRoom.findOne({ where: { id: req.params.id, ...mine(req.user) } });
    if (!room) return res.status(404).json({ detail: '채팅방을 찾을 수 없어요.' });

    const where = { chat_room_id: room.id };
    if (req.query.after) where.id = { [Op.gt]: req.query.after };
    const messages = await ChatMessage.findAll({ where, order: [['id', 'ASC']] });
    res.json({ items: messages, total: messages.length });
  } catch (err) {
    next(err);
  }
});

router.post('/rooms/:id(\\d+)/messages', async (req, res, next) => {
  try {
    const room = await ChatRoom.findOne({ where: { id: req.params.id, ...mine(req.user) } });
    if (!room) return res.status(404).json({ detail: '채팅방을 찾을 수 없어요.' });

    const message = await ChatMessage.create({
      chat_room_id: room.id,
      sender_id: req.user.id,
      content: req.body.content,
    });
    room.changed('updated_at', true);
    await room.save();
    res.status(201).json(message);
  } catch (err) {
    next(err);
  }
});

router.patch('/rooms/:id(\\d+)/read', async (req, res, next) => {
  try {
    const room = await ChatRoom.findOne({ where: { id: req.params.id, ...mine(req.user) } });
    if (!room) return res.status(404).json({ detail: '채팅방을 찾을 수 없어요.' });

    const lastId = await ChatMessage.max('id', { where: { chat_room_id: room.id } });
    const column = room.buyer_id === req.user.id ? 'buyer_last_read_id' : 'seller_last_read_id';
    await room.update({ [column]: lastId });
    res.json(room);
  } catch (err) {
    next(err);
  }
});

router.delete('/rooms/:id(\\d+)', async (req, res, next) => {
  try {
    const room = await ChatRoom.findOne({ where: { id: req.params.id, ...mine(req.user) } });
    if (!room) return res.status(404).json({ detail: '채팅방을 찾을 수 없어요.' });

    await room.destroy();
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const rooms = await ChatRoom.findAll({
      where: mine(req.user),
      include: [
        ...roomInclude,
        { model: ChatMessage, where: { content: { [Op.like]: `%${req.query.q || ''}%` } }, attributes: [] },
      ],
      order: [['updated_at', 'DESC']],
    });
    res.json({ items: rooms, total: rooms.length });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
