import test from 'node:test';
import assert from 'node:assert/strict';
import { materialCompleted, materialWaitSeconds } from '../src/lib/student/material-reader.mjs';
import { publicState, validPayload } from '../src/lib/server/mapadventure.js';

test('reader derives completed status from actual matching material/node, including nested responses', () => {
  for (const extra of [{status:'COMPLETED'}, {material_status:'COMPLETED'}, {node:{status:'COMPLETED'}},
    {node:{material_status:'COMPLETED'}}, {progress:{material:{status:'COMPLETED'}}}]) {
    assert.equal(materialCompleted({nodeId:'n',...extra}), true);
  }
  assert.equal(materialCompleted({nodeId:'n'},[{id:'n',material_status:'COMPLETED'}]),true);
  assert.equal(materialCompleted({nodeId:'n'},[{id:'other',material_status:'COMPLETED'}]),false);
  assert.equal(materialCompleted({nodeId:'n'},[{id:'n',practice_status:'COMPLETED'}]),false);
});

test('optional read timer has no invented minimum; uses authoritative remaining time/server clock', () => {
  assert.equal(materialWaitSeconds({}),0);
  assert.equal(materialWaitSeconds({min_read_seconds:3}),3);
  assert.equal(materialWaitSeconds({min_read_seconds:30,remaining_read_seconds:0}),0);
  const server_now='2026-12-03T19:00:20Z',read_started_at='2026-12-03T19:00:00Z';
  assert.equal(materialWaitSeconds({min_read_seconds:30,server_now,read_started_at}),10);
  assert.equal(materialWaitSeconds({min_read_seconds:5,server_now,read_started_at}),0);
  assert.equal(materialWaitSeconds({server_now,read_available_at:'2026-12-03T19:00:25Z'}),5);
  assert.equal(materialWaitSeconds({min_read_seconds:'invalid'}),0);
});

test('public material keeps safe timing/status metadata, never accepts client timing/reward proof', () => {
  const data=publicState({nodes:[{id:'n',material_status:'COMPLETED'}],material:{nodeId:'n',readToken:'t',min_read_seconds:5,server_now:'now',read_started_at:'start',private_owner:'secret',node:{status:'COMPLETED',private:'secret'}}});
  assert.equal(data.material.material_status,'COMPLETED');
  assert.equal(data.material.min_read_seconds,5);
  assert.equal(data.material.private_owner,undefined);
  assert.equal(data.material.node,undefined);
  assert.equal(publicState({material:{nodeId:'n',node:{status:'COMPLETED'}}}).material.material_status,'COMPLETED');
  const id='11111111-1111-1111-1111-111111111111';
  assert.equal(validPayload('read_complete',{nodeId:id,readToken:id,min_read_seconds:0}),false);
  assert.equal(validPayload('read_complete',{nodeId:id,readToken:id,completed:true}),false);
});
