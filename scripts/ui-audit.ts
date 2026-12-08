/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import {spawnSync} from 'node:child_process';
const result=spawnSync(process.execPath,['scripts/ui-audit.mjs',...process.argv.slice(2)],{stdio:'inherit'});process.exit(result.status??1);
