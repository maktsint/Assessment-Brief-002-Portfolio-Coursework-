const Auth = {
  token() {
    return localStorage.getItem(Api.TOKEN_KEY);
  },

  user() {
    try {
      return JSON.parse(localStorage.getItem(Api.USER_KEY));
    } catch (_) {
      return null;
    }
  },

  isAuthenticated() {
    return Boolean(this.token());
  },

  _store(token, user) {
    localStorage.setItem(Api.TOKEN_KEY, token);
    localStorage.setItem(Api.USER_KEY, JSON.stringify(user));
  },

  async login(identifier, password) {
    const data = await Api.login({ username: identifier, password });
    this._store(data.token, data.user);
    return data.user;
  },

  async register(username, email, password) {
    const data = await Api.register({ username, email, password });
    this._store(data.token, data.user);
    return data.user;
  },

  logout() {
    localStorage.removeItem(Api.TOKEN_KEY);
    localStorage.removeItem(Api.USER_KEY);
    window.location.replace("/login.html");
  },

  guard() {
    if (!this.isAuthenticated()) {
      window.location.replace("/login.html");
    }
  },
};
