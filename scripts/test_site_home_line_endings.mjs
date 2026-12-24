// Exercise the actual retained homepage with both Windows and Unix newlines.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {prepareLegacyHome} from './site_home_projection.mjs';

const root=new URL('../',import.meta.url);
const legacy=(await readFile(new URL('README.html',root),'utf8')).replace(/\r\n?/g,'\n');
const index=(await readFile(new URL('index.html',root),'utf8')).replace(/\r\n?/g,'\n');
const expected=prepareLegacyHome(legacy,index);
for(const source of [legacy,legacy.replace(/\n/g,'\r\n')]){
  for(const shell of [index,index.replace(/\n/g,'\r\n')]){
    assert.equal(prepareLegacyHome(source,shell),expected,'Identical retained body and shell');
  }
}
assert.ok(expected.includes('RL78_CAN_ENTRY_BEGIN')&&expected.includes('id="article_top"'));
assert.throws(()=>prepareLegacyHome(legacy.replaceAll('RL78_CAN_ENTRY_BEGIN','REMOVED'),index),/Legacy homepage body missing/);
assert.throws(()=>prepareLegacyHome(legacy.replaceAll('id="article_top"','id="missing"'),index),/Legacy homepage body missing/);
console.log('PASS actual legacy homepage LF/CRLF matrix and missing-marker rejection');
