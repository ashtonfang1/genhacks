// Shade is a static single-page app: the worker only serves the built files.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
