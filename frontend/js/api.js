(function () {
  const App = (window.App = window.App || {});

  const REGION_KEY = 'daangn_region';
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (e) {} },
  };

  class ApiError extends Error {
    constructor(status, detail) {
      super(detail);
      this.name = 'ApiError';
      this.status = status;
      this.detail = detail;
    }
  }
  App.ApiError = ApiError;

  const FALLBACK = {
    0: '서버에 연결하지 못했어요.',
    401: '로그인이 필요해요.',
    403: '권한이 없어요.',
    404: '찾을 수 없어요.',
  };
  function detailOf(status, data) {
    const detail = data && data.detail;
    if (typeof detail === 'string' && detail) return detail;
    return FALLBACK[status] || '요청을 처리하지 못했어요.';
  }
  function cleanQuery(query) {
    const out = {};
    Object.entries(query || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') out[key] = String(value);
    });
    return out;
  }

  async function request(method, path, { query, body } = {}) {
    const qs = new URLSearchParams(cleanQuery(query)).toString();
    const url = App.config.API_BASE + path + (qs ? `?${qs}` : '');
    const headers = { Accept: 'application/json' };
    let payload;
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }

    let res;
    try {
      res = await fetch(url, { method, headers, body: payload, credentials: 'same-origin' });
    } catch (e) {
      throw new ApiError(0, FALLBACK[0]);
    }
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) {
      if (res.status === 401) App.session.user = null;
      throw new ApiError(res.status, detailOf(res.status, data));
    }
    return data;
  }

  const asList = (data) => ({ ...data, items: (data && data.items) || [], total: data && typeof data.total === 'number' ? data.total : null });
  const list = (path, query) => request('GET', path, { query }).then(asList);

  App.session = {
    user: null,
    async load() {
      try {
        this.user = await request('GET', '/users/me');
      } catch (e) {
        this.user = null;
        if (e.status !== 401) throw e;
      }
      return this.user;
    },
    get loggedIn() { return !!this.user; },
    get needsSetup() { return !!this.user && !this.user.region; },
  };

  App.state = {
    region() {
      const saved = store.get(REGION_KEY);
      if (saved && App.options.regions.includes(saved)) return saved;
      const user = App.session.user;
      return user && App.options.regions.includes(user.region) ? user.region : App.options.regions[0];
    },
    setRegion(region) { store.set(REGION_KEY, region); },
  };

  function toRoom(r) {
    const me = App.session.user || {};
    const type = r.buy_sell ? 'buy-sell' : (r.used_car ? 'used-car' : 'part-time-job');
    const p = r.buy_sell || r.used_car || r.part_time_job;
    return {
      ...r,
      post_type: type,
      post_id: p ? p.id : null,
      post: p ? {
        type, id: p.id, title: p.title, status: p.status,
        price: type === 'part-time-job' ? p.pay : p.price, pay_type: p.pay_type,
      } : null,
      partner: r.buyer_id === me.id ? r.seller : r.buyer,
      last_message_at: r.updated_at,
    };
  }
  const roomList = (data) => ({ ...data, items: data.items.map(toRoom) });

  App.api = {
    request,

    users: {
      kakaoLoginUrl: (next) => `${App.config.API_BASE}/users/kakao?${new URLSearchParams({ next: next || '#/' })}`,
      async devLogin(nickname) {
        App.session.user = await request('POST', '/users/dev-login', { body: { nickname } });
        return App.session.user;
      },
      async logout() {
        await request('POST', '/users/logout');
        App.session.user = null;
      },
      async me() {
        App.session.user = await request('GET', '/users/me');
        return App.session.user;
      },
      async updateMe(body) {
        App.session.user = await request('PATCH', '/users/me', { body });
        return App.session.user;
      },
      get: (id) => request('GET', `/users/${id}`),
    },

    buySell: {
      list: (query) => list('/buy-sell', query),
      search: (query) => list('/buy-sell/search', query),
      get: (id) => request('GET', `/buy-sell/${id}`),
      create: (body) => request('POST', '/buy-sell', { body }),
      update: (id, body) => request('PATCH', `/buy-sell/${id}`, { body }),
      remove: (id) => request('DELETE', `/buy-sell/${id}`),
      setStatus: (id, status) => request('PATCH', `/buy-sell/${id}/status`, { body: { status } }),
      toggleLike: (id) => request('POST', `/buy-sell/${id}/like`),
    },

    usedCar: {
      list: (query) => list('/used-car', query),
      search: (query) => list('/used-car/search', query),
      get: (id) => request('GET', `/used-car/${id}`),
      create: (body) => request('POST', '/used-car', { body }),
      update: (id, body) => request('PATCH', `/used-car/${id}`, { body }),
      remove: (id) => request('DELETE', `/used-car/${id}`),
      setStatus: (id, status) => request('PATCH', `/used-car/${id}/status`, { body: { status } }),
    },

    partTimeJob: {
      list: (query) => list('/part-time-job', query),
      search: (query) => list('/part-time-job/search', query),
      get: (id) => request('GET', `/part-time-job/${id}`),
      create: (body) => request('POST', '/part-time-job', { body }),
      update: (id, body) => request('PATCH', `/part-time-job/${id}`, { body }),
      remove: (id) => request('DELETE', `/part-time-job/${id}`),
      setStatus: (id, status) => request('PATCH', `/part-time-job/${id}/status`, { body: { status } }),
      apply: (id, message) => request('POST', `/part-time-job/${id}/apply`, { body: { message } }),
      applicants: (id) => list(`/part-time-job/${id}/applicants`),
    },

    chat: {
      rooms: () => list('/chat/rooms').then(roomList),
      createRoom: (postType, postId) => request('POST', '/chat/rooms', { body: { post_type: postType, post_id: postId } }).then(toRoom),
      messages: (roomId, after) => list(`/chat/rooms/${roomId}/messages`, { after }),
      send: (roomId, content) => request('POST', `/chat/rooms/${roomId}/messages`, { body: { content } }),
      read: (roomId) => request('PATCH', `/chat/rooms/${roomId}/read`),
      leave: (roomId) => request('DELETE', `/chat/rooms/${roomId}`),
      search: (q) => list('/chat/search', { q }).then(roomList),
    },
  };
})();
