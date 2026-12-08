// The workshop entry shares the task-split journeys and formal PDF assembly.
import assert from 'node:assert/strict';
import {verifyTaskPages} from './guide_task_checks.mjs';
export async function verifyFlashWorkshop(context){
 const {call,evaluate,navigate,out}=context;
 await verifyTaskPages(context);
 await navigate('/slide_simple_renesas_isp_tool/index.html?lang=en&task=flash&q=FSL');
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".guide-finder-results>li>a")].map(a=>new URL(a.href).hash)'),['#flash-only-f13'],'Vendor keyword does not leak to other models');
 console.log('PASS Flash workshop entry, vendor keyword, ten task-assembled formal PDFs');
}
