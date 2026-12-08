/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import {spawnSync} from 'node:child_process';
// This command exercises the implemented buyer/seller smoke flow; it is not an exhaustive click-every-control crawler.
const result=spawnSync(process.execPath,['scripts/flow-test.mjs',...process.argv.slice(2)],{stdio:'inherit'});process.exit(result.status??1);
