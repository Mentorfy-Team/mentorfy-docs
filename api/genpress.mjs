import handler from '../lib/genpress/handler.js';
import store from '../lib/genpress/store.js';

export default { fetch: handler.createHandler(store) };
