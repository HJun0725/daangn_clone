const { expect } = require('chai');
const { app, request, loginAs, cleanup } = require('./helpers');

describe('API', () => {
  let seller; let buyer;
  let postId; let carId; let jobId; let roomId;
  let mine;

  before(async () => {
    await app.ready;
    seller = await loginAs('판매자', '신당동');
    buyer = await loginAs('구매자', '약수동');
    mine = `author_id=${seller.user.id}`;
  });
  after(cleanup);

  describe('/users', () => {
    it('GET /me  로그인하지 않으면 401', async () => {
      expect((await request(app).get('/api/v1/users/me')).status).to.equal(401);
    });
    it('GET /me  내 정보', async () => {
      const res = await seller.get('/api/v1/users/me');
      expect(res.body).to.include({ nickname: '판매자', region: '신당동' });
    });
    it('PATCH /me  닉네임·동네 수정', async () => {
      const res = await seller.patch('/api/v1/users/me').send({ nickname: '판매왕', region: '신당동' });
      expect(res.body.nickname).to.equal('판매왕');
    });
    it('PATCH /me  닉네임이 너무 짧으면 400', async () => {
      expect((await seller.patch('/api/v1/users/me').send({ nickname: '가' })).status).to.equal(400);
    });
    it('GET /:id  다른 사용자 프로필', async () => {
      const res = await request(app).get(`/api/v1/users/${seller.user.id}`);
      expect(res.body.nickname).to.equal('판매왕');
      expect(res.body).to.not.have.property('kakao_id');
    });
    it('GET /kakao  카카오 로그인 화면으로 이동', async () => {
      const res = await request(app).get('/api/v1/users/kakao');
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.match(/^https:\/\/kauth\.kakao\.com/);
    });
    it('POST /logout  로그아웃', async () => {
      const agent = await loginAs('잠깐', '신당동');
      expect((await agent.post('/api/v1/users/logout')).status).to.equal(204);
      expect((await agent.get('/api/v1/users/me')).status).to.equal(401);
    });
  });

  describe('/buy-sell', () => {
    it('POST /  글쓰기', async () => {
      const res = await seller.post('/api/v1/buy-sell').send({ title: '아이폰', description: '깨끗해요', price: 850000, category: '디지털기기' });
      expect(res.status).to.equal(201);
      expect(res.body).to.include({ title: '아이폰', region: '신당동', status: 'selling' });
      postId = res.body.id;
    });
    it('POST /  필수 값이 없으면 400', async () => {
      expect((await seller.post('/api/v1/buy-sell').send({ title: '제목만' })).status).to.equal(400);
    });
    it('GET /  목록', async () => {
      const res = await request(app).get(`/api/v1/buy-sell?${mine}`);
      expect(res.body).to.include({ total: 1, page: 1 });
      expect(res.body.items[0].author.nickname).to.equal('판매왕');
    });
    it('GET /search  검색', async () => {
      expect((await request(app).get(`/api/v1/buy-sell/search?${mine}&q=${encodeURIComponent('아이폰')}`)).body.total).to.equal(1);
      expect((await request(app).get(`/api/v1/buy-sell/search?${mine}&q=zzz`)).body.total).to.equal(0);
    });
    it('POST /:id/like  관심 등록·해제', async () => {
      expect((await buyer.post(`/api/v1/buy-sell/${postId}/like`)).body).to.deep.equal({ liked: true, like_count: 1 });
      expect((await buyer.post(`/api/v1/buy-sell/${postId}/like`)).body).to.deep.equal({ liked: false, like_count: 0 });
    });
    it('GET /:id  상세 (조회수 +1)', async () => {
      const res = await request(app).get(`/api/v1/buy-sell/${postId}`);
      expect(res.body).to.include({ view_count: 1, like_count: 0, liked: false });
    });
    it('PATCH /:id  수정 (작성자만)', async () => {
      expect((await seller.patch(`/api/v1/buy-sell/${postId}`).send({ price: 800000 })).body.price).to.equal(800000);
      expect((await buyer.patch(`/api/v1/buy-sell/${postId}`).send({ price: 1 })).status).to.equal(403);
    });
    it('PATCH /:id/status  거래 상태 변경', async () => {
      expect((await seller.patch(`/api/v1/buy-sell/${postId}/status`).send({ status: 'reserved' })).body.status).to.equal('reserved');
    });
  });

  describe('/used-car', () => {
    it('POST /  매물 등록', async () => {
      const res = await seller.post('/api/v1/used-car').send({ title: '아반떼', description: '무사고', price: 18900000, brand: '현대', year: 2021, mileage: 32000, fuel: 'gasoline' });
      expect(res.status).to.equal(201);
      carId = res.body.id;
    });
    it('GET /  목록 (연식 필터)', async () => {
      expect((await request(app).get(`/api/v1/used-car?${mine}&min_year=2020`)).body.total).to.equal(1);
      expect((await request(app).get(`/api/v1/used-car?${mine}&min_year=2022`)).body.total).to.equal(0);
    });
    it('GET /search  검색', async () => {
      expect((await request(app).get(`/api/v1/used-car/search?${mine}&q=${encodeURIComponent('현대')}`)).body.total).to.equal(1);
    });
    it('GET /:id  상세', async () => {
      expect((await request(app).get(`/api/v1/used-car/${carId}`)).body.view_count).to.equal(1);
    });
    it('PATCH /:id  수정', async () => {
      expect((await seller.patch(`/api/v1/used-car/${carId}`).send({ mileage: 33000 })).body.mileage).to.equal(33000);
    });
    it('PATCH /:id/status  판매 상태 변경', async () => {
      expect((await seller.patch(`/api/v1/used-car/${carId}/status`).send({ status: 'sold' })).body.status).to.equal('sold');
    });
  });

  describe('/part-time-job', () => {
    it('POST /  공고 등록', async () => {
      const res = await seller.post('/api/v1/part-time-job').send({
        title: '카페 알바', description: '주말 근무', pay_type: 'hourly', pay: 11000, work_period: 'long', work_days: ['sat', 'sun'], job_category: '서빙',
      });
      expect(res.status).to.equal(201);
      expect(res.body.work_days).to.deep.equal(['sat', 'sun']);
      jobId = res.body.id;
    });
    it('GET /  목록', async () => {
      expect((await request(app).get(`/api/v1/part-time-job?${mine}`)).body.total).to.equal(1);
    });
    it('GET /search  검색', async () => {
      expect((await request(app).get(`/api/v1/part-time-job/search?${mine}&q=${encodeURIComponent('카페')}`)).body.total).to.equal(1);
    });
    it('POST /:id/apply  지원 (두 번 지원하면 409)', async () => {
      expect((await buyer.post(`/api/v1/part-time-job/${jobId}/apply`).send({ message: '지원합니다' })).status).to.equal(201);
      expect((await buyer.post(`/api/v1/part-time-job/${jobId}/apply`).send({})).status).to.equal(409);
    });
    it('GET /:id  상세 (지원자 수, 내가 지원했는지)', async () => {
      expect((await buyer.get(`/api/v1/part-time-job/${jobId}`)).body).to.include({ applicant_count: 1, applied: true });
    });
    it('GET /:id/applicants  지원자 목록 (작성자만)', async () => {
      const res = await seller.get(`/api/v1/part-time-job/${jobId}/applicants`);
      expect(res.body.items[0].user.nickname).to.equal('구매자');
      expect((await buyer.get(`/api/v1/part-time-job/${jobId}/applicants`)).status).to.equal(403);
    });
    it('PATCH /:id  수정', async () => {
      expect((await seller.patch(`/api/v1/part-time-job/${jobId}`).send({ pay: 12000 })).body.pay).to.equal(12000);
    });
    it('PATCH /:id/status  모집 마감', async () => {
      expect((await seller.patch(`/api/v1/part-time-job/${jobId}/status`).send({ status: 'closed' })).body.status).to.equal('closed');
    });
  });

  describe('/chat', () => {
    it('GET /rooms  로그인하지 않으면 401', async () => {
      expect((await request(app).get('/api/v1/chat/rooms')).status).to.equal(401);
    });
    it('POST /rooms  채팅 시작 (같은 글이면 같은 방)', async () => {
      const res = await buyer.post('/api/v1/chat/rooms').send({ post_type: 'buy-sell', post_id: postId });
      expect(res.status).to.equal(201);
      expect(res.body.buy_sell.title).to.equal('아이폰');
      roomId = res.body.id;
      expect((await buyer.post('/api/v1/chat/rooms').send({ post_type: 'buy-sell', post_id: postId })).body.id).to.equal(roomId);
    });
    it('POST /rooms/:id/messages  메시지 보내기', async () => {
      expect((await buyer.post(`/api/v1/chat/rooms/${roomId}/messages`).send({ content: '안녕하세요' })).status).to.equal(201);
      expect((await seller.post(`/api/v1/chat/rooms/${roomId}/messages`).send({ content: '네 안녕하세요' })).status).to.equal(201);
    });
    it('GET /rooms/:id/messages  메시지 목록 (after 로 새 메시지만)', async () => {
      const all = (await seller.get(`/api/v1/chat/rooms/${roomId}/messages`)).body.items;
      expect(all.map((m) => m.content)).to.deep.equal(['안녕하세요', '네 안녕하세요']);
      const after = (await seller.get(`/api/v1/chat/rooms/${roomId}/messages?after=${all[0].id}`)).body.items;
      expect(after.map((m) => m.content)).to.deep.equal(['네 안녕하세요']);
    });
    it('GET /rooms  내 채팅방 목록', async () => {
      expect((await seller.get('/api/v1/chat/rooms')).body.total).to.equal(1);
    });
    it('PATCH /rooms/:id/read  읽음 처리', async () => {
      const res = await seller.patch(`/api/v1/chat/rooms/${roomId}/read`);
      expect(res.body.seller_last_read_id).to.be.a('number');
    });
    it('GET /search  메시지 내용으로 검색', async () => {
      expect((await buyer.get(`/api/v1/chat/search?q=${encodeURIComponent('안녕')}`)).body.total).to.equal(1);
      expect((await buyer.get('/api/v1/chat/search?q=zzz')).body.total).to.equal(0);
    });
    it('DELETE /rooms/:id  채팅방 나가기', async () => {
      expect((await buyer.delete(`/api/v1/chat/rooms/${roomId}`)).status).to.equal(204);
      expect((await buyer.get('/api/v1/chat/rooms')).body.total).to.equal(0);
    });
  });

  describe('삭제', () => {
    it('DELETE  작성자만 글을 지울 수 있다', async () => {
      expect((await buyer.delete(`/api/v1/buy-sell/${postId}`)).status).to.equal(403);
      expect((await seller.delete(`/api/v1/buy-sell/${postId}`)).status).to.equal(204);
      expect((await seller.delete(`/api/v1/used-car/${carId}`)).status).to.equal(204);
      expect((await seller.delete(`/api/v1/part-time-job/${jobId}`)).status).to.equal(204);
      expect((await request(app).get(`/api/v1/buy-sell/${postId}`)).status).to.equal(404);
    });
  });
});
