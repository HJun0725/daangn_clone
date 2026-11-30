const request = require('supertest');
const { Op } = require('sequelize');
const app = require('../app');
const { User, BuySell, UsedCar, PartTimeJob, ChatRoom } = require('../models');

const agents = [];

async function loginAs(nickname, region = '신당동') {
  const agent = request.agent(app);
  const unique = `t${agents.length}${Date.now().toString(36)}`;
  const login = await agent.post('/api/v1/users/dev-login').send({ nickname: unique, region });
  if (login.status !== 200) throw new Error(`dev-login 실패: ${login.status} ${JSON.stringify(login.body)}`);
  agent.user = login.body;
  agents.push(agent);
  agent.user = (await agent.patch('/api/v1/users/me').send({ nickname })).body;
  return agent;
}

async function cleanup() {
  const ids = agents.map((agent) => agent.user.id);
  for (const agent of agents) await agent.post('/api/v1/users/logout');
  await ChatRoom.destroy({ where: { [Op.or]: [{ buyer_id: ids }, { seller_id: ids }] } });
  for (const Model of [BuySell, UsedCar, PartTimeJob]) await Model.destroy({ where: { author_id: ids } });
  await User.destroy({ where: { id: ids } });
}

module.exports = { app, request, loginAs, cleanup };
