import api from './api';

export default {
  login: (data) =>
    api.post('/auth/login', data).then((response) => response.data),
  googleLogin: (data) =>
    api.post('/auth/google', data).then((response) => response.data),
  getGoogleAuthorizationUrl: () =>
    api.get('/auth/google/authorize').then((response) => response.data),
  googleCodeLogin: (data) =>
    api.post('/auth/google/code', data).then((response) => response.data),
  register: (data) =>
    api.post('/auth/register', data).then((response) => response.data),
  requestPasswordReset: (data) =>
    api
      .post('/auth/password-reset/request', data)
      .then((response) => response.data),
  verifyPasswordResetCode: (data) =>
    api
      .post('/auth/password-reset/verify', data)
      .then((response) => response.data),
  confirmPasswordReset: (data) =>
    api
      .post('/auth/password-reset/confirm', data)
      .then((response) => response.data),
  getProfile: () => api.get('/users/me').then((response) => response.data),
};
