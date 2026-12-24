import test from 'node:test';
import assert from 'node:assert/strict';
import { day, shiftDay, validDay, status, emptyState, demoState, validateState, withoutDemo, calendarText } from '../core.js';

test('date utilities handle month boundaries and reject invalid dates',()=>{
  assert.equal(shiftDay(1,new Date(2026,0,31,12)), '2026-02-01');
  assert.equal(day(new Date(2026,11,24,12)), '2026-12-24');
  assert.equal(validDay('2024-02-29'),true);
  assert.equal(validDay('2025-02-29'),false);
  assert.equal(validDay('2025-13-01'),false);
});
test('loan status follows due date and return state',()=>{
  assert.equal(status({due:'2026-01-01'},'2026-01-02'),'Overdue');
  assert.equal(status({due:'2026-01-02'},'2026-01-02'),'Due today');
  assert.equal(status({due:'2026-01-03'},'2026-01-02'),'On loan');
  assert.equal(status({due:'2026-01-01',returned:'2026-01-02'},'2026-01-02'),'Returned');
});
test('validate backups and enforce one active loan per item',()=>{
  assert.equal(validateState(emptyState()),true);
  const s=demoState(); assert.equal(validateState(s),true);
  s.loans.push({...s.loans[0],id:'duplicate'});
  assert.equal(validateState(s),false);
  s.loans.pop(); s.loans[0].itemId='missing'; assert.equal(validateState(s),false);
  assert.equal(validateState({version:1,items:[null],loans:[]}),false);
});
test('removing samples preserves real loans and their items',()=>{
  const s=demoState();
  s.loans.push({...s.loans[3],id:'real',demo:false});
  const cleaned=withoutDemo(s);
  assert.equal(cleaned.items.length,1); assert.equal(cleaned.items[0].id,'d4');
  assert.equal(cleaned.loans.length,1); assert.equal(validateState(cleaned),true);
});
test('calendar includes only active loans and escapes special characters',()=>{
  const s=demoState(); s.items[0].name='Camera, lens; case';
  const ics=calendarText(s.loans,s.items);
  assert.match(ics,/BEGIN:VCALENDAR/);
  assert.equal((ics.match(/BEGIN:VEVENT/g)||[]).length,3);
  assert.ok(ics.includes('Camera\\, lens\\; case'));
  assert.ok(ics.includes('\r\n'));
});
