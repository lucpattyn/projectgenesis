// Keep both the stable (3000) and paid-nursery (3001) worlds untouched.
import {DEFAULT_CONFIG} from '../server/simulation/config.js';
DEFAULT_CONFIG.server.port=3002;
DEFAULT_CONFIG.server.host='127.0.0.1';
await import('../server/index.js');
