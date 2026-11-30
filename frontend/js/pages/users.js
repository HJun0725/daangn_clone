(function () {
  const App = window.App;
  const ui = App.ui;
  const { html, icon, fmt } = ui;
  const O = App.options;
  const F = App.form;
  const D = App.detail;

  const nextOf = (ctx) => {
    const next = ctx.query.next || '';
    return /^#\/(?!\/)/.test(next) && !/^#\/(login|users\/region)/.test(next) ? next : '#/';
  };
  const goNext = (ctx) => { location.hash = nextOf(ctx); };

  const LOGIN_ERRORS = {
    kakao: '카카오 로그인에 실패했어요. 다시 시도해 주세요.',
    kakao_disabled: '서버에 카카오 로그인 설정(KAKAO_ID)이 없어요.',
  };

  App.route('/login', (ctx) => {
    if (App.session.loggedIn) { goNext(ctx); return; }
    ctx.title = '로그인';
    const error = LOGIN_ERRORS[ctx.query.error];
    ctx.root.innerHTML = html`
      <div class="container page">
        <div class="form-page form-page--narrow">
          <h1 class="page-title">당근 시작하기</h1>
          <p class="detail__sub" style="margin-top: var(--seed-dimension-x2)">카카오 계정으로 로그인하고 우리 동네 이웃과 거래해 보세요.</p>
          <div class="form">
            ${error ? html`<p class="notice" role="alert"><strong>${error}</strong></p>` : ''}
            <a class="btn btn--large btn--block pressable kakao-btn" href="${App.api.users.kakaoLoginUrl(nextOf(ctx))}">
              ${icon('chat', 20)}카카오로 시작하기
            </a>
            <p class="form__alt">처음이면 로그인 후 동네와 닉네임을 정해요.</p>
            ${App.config.DEV_LOGIN ? html`
              <hr class="divider">
              <form class="form" style="margin-top:0" data-dev-login novalidate>
                <p class="notice"><strong>개발용 로그인</strong> 카카오 없이 닉네임만으로 로그인해요. 백엔드가 개발 모드일 때만 동작해요.</p>
                ${F.field('nickname', '닉네임', F.input('nickname', '', { maxlength: 12, placeholder: '2~12자 (같은 닉네임 = 같은 계정)' }))}
                <button class="btn btn--large btn--neutral-weak btn--block pressable" type="submit">개발용 로그인</button>
              </form>` : ''}
          </div>
        </div>
      </div>`.s;

    const form = ctx.root.querySelector('[data-dev-login]');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nickname = form.nickname.value.trim();
      if (!ui.showFieldErrors(form, nickname.length >= 2 ? {} : { nickname: '닉네임은 2~12자로 입력해 주세요.' })) return;
      try {
        const user = await ui.withLoading(form.querySelector('[type=submit]'), () => App.api.users.devLogin(nickname));
        if (!user) return;
        App.layout.refreshUnread();
        if (!user.region) { App.nav.go('/users/region', { next: nextOf(ctx) }); return; }
        ui.toast(`${user.nickname}님, 반가워요!`);
        goNext(ctx);
      } catch (err) {
        if (err.status === 404) ui.toast('개발용 로그인을 쓸 수 없어요. 백엔드가 개발 모드인지 확인해 주세요.');
        else App.actions.showError(err);
      }
    });
  });

  App.route('/signup', () => App.nav.go('/login'));

  App.route('/users/region', (ctx) => {
    if (!App.actions.requireLogin()) return;
    const me = App.session.user;
    const first = !me.region;
    ctx.title = first ? '내 동네 설정' : '동네 변경';
    ctx.root.innerHTML = html`
      <div class="container page">
        <div class="form-page form-page--narrow">
          <h1 class="page-title">${first ? '환영해요! 동네를 정해 주세요' : '내 동네 바꾸기'}</h1>
          <p class="detail__sub" style="margin-top: var(--seed-dimension-x2)">동네를 정하면 그 동네 이웃과 거래하고, 글을 쓸 수 있어요.</p>
          <form class="form" novalidate>
            ${F.field('region', '내 동네', F.select('region', F.regionOptions(), me.region || '', {}, '동네 선택'), { required: true })}
            ${F.field('nickname', '닉네임', F.input('nickname', me.nickname, { maxlength: 12 }), { required: true, hint: '카카오 닉네임을 가져왔어요. 당근에서 쓸 이름으로 바꿀 수 있어요.' })}
            <button class="btn btn--large btn--brand-solid btn--block pressable" type="submit">${first ? '시작하기' : '저장'}</button>
          </form>
        </div>
      </div>`.s;

    const form = ctx.root.querySelector('form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = ui.formValues(form);
      const errors = {};
      if (!v.region) errors.region = '동네를 골라 주세요.';
      if (!v.nickname || v.nickname.length < 2) errors.nickname = '닉네임은 2~12자로 입력해 주세요.';
      if (!ui.showFieldErrors(form, errors)) return;
      try {
        await ui.withLoading(form.querySelector('[type=submit]'), () => App.api.users.updateMe({ nickname: v.nickname, region: v.region }));
        App.state.setRegion(v.region);
        ui.toast(first ? `${v.nickname}님, 반가워요!` : '동네를 바꿨어요');
        goNext(ctx);
      } catch (err) { App.actions.showError(err); }
    });
  });

  function profileCard(user) {
    return html`<section class="profile">
      ${ui.avatar(user)}
      <div class="profile__info">
        <p class="profile__name">${user.nickname}</p>
        <p class="profile__sub">${user.region ? `${O.regionPrefix} ${user.region}` : '동네 미설정'} · ${fmt.date(user.created_at)} 가입</p>
      </div>
      ${user.manner_temp != null ? ui.manner(user.manner_temp) : ''}
    </section>`;
  }

  async function loadPosts(userId) {
    const [buySell, cars, jobs] = await Promise.allSettled([
      App.api.buySell.list({ author_id: userId, size: 20 }),
      App.api.usedCar.list({ author_id: userId, size: 20 }),
      App.api.partTimeJob.list({ author_id: userId, size: 20 }),
    ]);
    return { buySell: D.items(buySell), cars: D.items(cars), jobs: D.items(jobs) };
  }
  function postsSections(posts, who) {
    const total = posts.buySell.length + posts.cars.length + posts.jobs.length;
    if (!total) return ui.empty(`${who} 쓴 글이 없어요`);
    return html`
      ${D.related(`판매 물품 ${posts.buySell.length}`, '', posts.buySell, ui.buySellCard, 'card-grid')}
      ${D.related(`중고차 ${posts.cars.length}`, '', posts.cars, ui.carCard, 'card-grid')}
      ${D.related(`알바 공고 ${posts.jobs.length}`, '', posts.jobs, ui.jobRow, 'job-list')}`;
  }

  App.route('/users/me', async (ctx) => {
    if (!App.actions.requireLogin()) return;
    const me = await App.api.users.me();
    const posts = await loadPosts(me.id);
    if (!ctx.isCurrent()) return;
    App.layout.renderHeader(ctx);
    ctx.title = '내 프로필';

    ctx.root.innerHTML = html`
      <div class="container page">
        ${ui.breadcrumb([{ label: '홈', href: '#/' }, { label: '내 프로필' }])}
        ${profileCard(me)}
        <div class="me-layout">
          <section>
            <h2 class="section-title">프로필 수정</h2>
            <form class="form" novalidate>
              ${F.field('nickname', '닉네임', F.input('nickname', me.nickname, { maxlength: 12 }))}
              ${F.field('region', '내 동네', F.select('region', F.regionOptions(), me.region))}
              <button class="btn btn--large btn--neutral-solid btn--block pressable" type="submit">저장</button>
              <button class="btn btn--large btn--neutral-weak btn--block pressable" type="button" data-logout>${icon('logout', 20)}로그아웃</button>
            </form>
          </section>
          <section>
            <h2 class="section-title">내가 쓴 글</h2>
            <div style="margin-top: calc(-1 * var(--seed-dimension-x10))">${postsSections(posts, '아직')}</div>
            <p style="margin-top: var(--seed-dimension-x10)" class="chip-group">
              <a class="chip chip--outline" href="#/buy-sell/new">${icon('plus', 16)}물건 팔기</a>
              <a class="chip chip--outline" href="#/used-car/new">${icon('plus', 16)}차 팔기</a>
              <a class="chip chip--outline" href="#/part-time-job/new">${icon('plus', 16)}알바 공고</a>
            </p>
          </section>
        </div>
      </div>`.s;

    const form = ctx.root.querySelector('form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = ui.formValues(form);
      if (!ui.showFieldErrors(form, v.nickname && v.nickname.length >= 2 ? {} : { nickname: '닉네임은 2~12자로 입력해 주세요.' })) return;
      try {
        await ui.withLoading(form.querySelector('[type=submit]'), () => App.api.users.updateMe({ nickname: v.nickname, region: v.region }));
        App.state.setRegion(v.region);
        ui.toast('프로필을 저장했어요');
        App.nav.reload();
      } catch (err) { App.actions.showError(err); }
    });
    ui.on(ctx.root, 'click', '[data-logout]', async () => {
      const ok = await ui.dialog({ title: '로그아웃할까요?', confirmLabel: '로그아웃' });
      if (!ok) return;
      try {
        await App.api.users.logout();
      } catch (err) {
        App.session.user = null;
      }
      App.layout.setUnread(0);
      ui.toast('로그아웃했어요');
      App.nav.go('/');
    });
  });

  App.route('/users/:id', async (ctx) => {
    if (App.session.user && App.session.user.id === ctx.params.id) { App.nav.go('/users/me'); return; }
    const user = await App.api.users.get(ctx.params.id);
    const posts = await loadPosts(user.id);
    if (!ctx.isCurrent()) return;
    ctx.title = `${user.nickname}님의 프로필`;
    ctx.root.innerHTML = html`
      <div class="container page">
        ${ui.breadcrumb([{ label: '홈', href: '#/' }, { label: `${user.nickname}님의 프로필` }])}
        ${profileCard(user)}
        ${postsSections(posts, '아직')}
      </div>`.s;
  });
})();
