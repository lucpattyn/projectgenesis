import {DEFAULT_CONFIG} from '../server/simulation/config.js';
DEFAULT_CONFIG.server.port=3005;
DEFAULT_CONFIG.server.host='127.0.0.1';
process.env.GENESIS_ENERGY_ACCOUNTING='strict';
await import('../server/index.js');
