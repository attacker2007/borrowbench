export const categories = ['Tools', 'Camera', 'Audio', 'Outdoor', 'Tech', 'Other'];
export const conditions = ['Excellent', 'Good', 'Fair', 'Needs repair'];
export function day(date = new Date()) {
  const d = new Date(date);
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
export function shiftDay(n, base = new Date()) {
  const d = new Date(base);
  d.setDate(d.getDate()+n);
  return day(d);
}
export function validDay(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(Date.parse(s + 'T12:00:00Z')) &&
    new Date(s + 'T12:00:00Z').toISOString().slice(0,10) === s;
}
export function status(loan, today = day()) {
  if (loan.returned) return 'Returned';
  if (loan.due < today) return 'Overdue';
  if (loan.due === today) return 'Due today';
  return 'On loan';
}
export function emptyState() { return { version: 1, items: [], loans: [] }; }
export function demoState() {
  return { version: 1, items: [
    { id:'d1', name:'Fujifilm X-T30', category:'Camera', condition:'Excellent', notes:'Includes 18–55mm lens', demo:true },
    { id:'d2', name:'Cordless drill', category:'Tools', condition:'Good', notes:'Battery and charger included', demo:true },
    { id:'d3', name:'Camping lantern', category:'Outdoor', condition:'Good', notes:'USB-C cable in pouch', demo:true },
    { id:'d4', name:'Field recorder', category:'Audio', condition:'Excellent', notes:'Windshield included', demo:true }
  ], loans: [
    { id:'l1', itemId:'d1', borrower:'Maya Chen', out:shiftDay(-4), due:shiftDay(2), notes:'Photo walk', demo:true },
    { id:'l2', itemId:'d2', borrower:'Jordan Lee', out:shiftDay(-3), due:shiftDay(5), notes:'Shelf project', demo:true },
    { id:'l3', itemId:'d3', borrower:'Sam Rivera', out:shiftDay(-7), due:shiftDay(-1), notes:'Weekend trip', demo:true },
    { id:'l4', itemId:'d4', borrower:'Alex Kim', out:shiftDay(-12), due:shiftDay(-6), returned:shiftDay(-7), returnCondition:'Excellent', returnNotes:'All accessories returned', notes:'Interview', demo:true }
  ] };
}
export function validateState(s) {
  const str = (v, max=500) => typeof v === 'string' && v.length <= max;
  const id = v => str(v,100) && v.length > 0 && /^[a-zA-Z0-9_-]+$/.test(v);
  if (!s || s.version !== 1 || !Array.isArray(s.items) || !Array.isArray(s.loans) ||
      s.items.length > 5000 || s.loans.length > 20000) return false;
  const ids = new Set(), loans = new Set(), active = new Set();
  for (const i of s.items) {
    if (!i || !id(i.id) || ids.has(i.id) || !str(i.name,100) || !i.name.trim() ||
        !categories.includes(i.category) || !conditions.includes(i.condition) || !str(i.notes) ||
        (i.demo !== undefined && typeof i.demo !== 'boolean')) return false;
    ids.add(i.id);
  }
  for (const l of s.loans) {
    if (!l || !id(l.id) || loans.has(l.id) || !ids.has(l.itemId) || !str(l.borrower,100) ||
        !l.borrower.trim() || !validDay(l.out) || !validDay(l.due) || l.due < l.out ||
        !str(l.notes) || (l.demo !== undefined && typeof l.demo !== 'boolean')) return false;
    if (l.returned) {
      if (!validDay(l.returned) || l.returned < l.out || !conditions.includes(l.returnCondition) || !str(l.returnNotes)) return false;
    } else {
      if (active.has(l.itemId)) return false;
      active.add(l.itemId);
    }
    loans.add(l.id);
  }
  return true;
}
export function withoutDemo(s) {
  const demoIds = new Set(s.items.filter(i => i.demo && !s.loans.some(l => l.itemId === i.id && !l.demo)).map(i => i.id));
  return { version:1, items:s.items.filter(i=>!demoIds.has(i.id)).map(i=>i.demo ? {...i, demo:false} : i),
    loans:s.loans.filter(l=>!l.demo) };
}
export function calendarText(loans, items) {
  const esc = s => String(s).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r/g,'');
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BorrowBench//Loan reminders//EN'];
  const stamp = new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  for (const l of loans.filter(l=>!l.returned)) {
    const item = items.find(i=>i.id===l.itemId);
    const end = shiftDay(1, new Date(l.due + 'T12:00:00'));
    lines.push('BEGIN:VEVENT','UID:'+l.id+'@borrowbench.local','DTSTAMP:'+stamp,
      'DTSTART;VALUE=DATE:'+l.due.replace(/-/g,''),'DTEND;VALUE=DATE:'+end.replace(/-/g,''),
      'SUMMARY:'+esc('Return: '+(item?.name || 'Item')),
      'DESCRIPTION:'+esc('Borrower: '+l.borrower),'END:VEVENT');
  }
  return lines.concat('END:VCALENDAR','').join('\r\n');
}
