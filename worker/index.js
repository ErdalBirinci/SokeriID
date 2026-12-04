/* Serving only: the app is entirely static, and nothing is collected server-side. */
export default {
  fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
