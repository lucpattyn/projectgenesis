import {DEFAULT_CONFIG} from '../server/simulation/config.js';
import {stat,rename} from 'node:fs/promises';
try {if((await stat('data/mac-lab/service-error.log')).size>1_000_000)await rename('data/mac-lab/service-error.log','data/mac-lab/service-error.previous.log');}
catch(error){if(error.code!=='ENOENT')throw error;}
DEFAULT_CONFIG.server.host='127.0.0.1';
DEFAULT_CONFIG.server.port=Number(process.env.PORT??3000);
if(!Number.isSafeInteger(DEFAULT_CONFIG.server.port)||DEFAULT_CONFIG.server.port<1||DEFAULT_CONFIG.server.port>65535)throw Error('Invalid PORT');
await import('../server/index.js');
