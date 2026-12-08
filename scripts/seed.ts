/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import 'dotenv/config';
import {ensureAngadiDatabase} from '../server/angadi-db';
const result=await ensureAngadiDatabase();console.info(result.ready?'Angadi schema and version-gated demo seed are ready. Existing seller data was preserved.':'Database unavailable; no in-memory seed was substituted.');process.exit(result.ready?0:1);
