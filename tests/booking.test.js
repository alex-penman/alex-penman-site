import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import Stripe from 'stripe';
import { paymentEvent } from '../lib/booking.js';
import webhook from '../api/stripe-webhook.js';
import {generateSlots,validateSchedule,overlaps,refundUnits} from '../lib/schedule.js';
const schedule={timeZone:'UTC',noticeHours:6,windows:[{day:1,start:9*60,end:12*60}]};
const params={start:'2027-01-04T00:00:00Z',end:'2027-01-05T00:00:00Z',minutes:60,schedule,now:Date.parse('2027-01-03T00:00:00Z')};
test('slots stay inside the teacher hours and busy intervals remove whole overlapping lessons',()=>{const slots=generateSlots({...params,busy:[{start:'2027-01-04T10:00:00Z',end:'2027-01-04T11:00:00Z'}]});assert.deepEqual(slots.map(s=>s.start),['2027-01-04T09:00:00.000Z','2027-01-04T11:00:00.000Z']);});
test('adjacent appointments do not overlap',()=>{assert.equal(overlaps({start:'2027-01-04T09:00Z',end:'2027-01-04T10:00Z'},{start:'2027-01-04T10:00Z',end:'2027-01-04T11:00Z'}),false);});
test('notice period blocks last-minute bookings',()=>{assert.equal(generateSlots({...params,now:Date.parse('2027-01-04T08:00:00Z')}).length,0);});
test('closed schedule never invents availability',()=>assert.deepEqual(generateSlots({...params,schedule:{...schedule,windows:[]}}),[]));
test('schedule rejects invalid time zones and inverted windows',()=>{assert.throws(()=>validateSchedule({...schedule,timeZone:'Made/Up'}));assert.throws(()=>validateSchedule({...schedule,windows:[{day:1,start:900,end:400}]}));});
test('daylight saving gap is never offered as a continuous hour',()=>{const s={timeZone:'America/New_York',noticeHours:2,windows:[{day:0,start:60,end:240}]};const slots=generateSlots({start:'2027-03-14T05:00Z',end:'2027-03-14T10:00Z',minutes:60,schedule:s,now:Date.parse('2027-03-12')});assert(!slots.some(s=>s.start==='2027-03-14T06:30:00.000Z'));});
test('partial refunds round revoked credits up and never exceed the pack',()=>{assert.equal(refundUnits(5,1800,9000),1);assert.equal(refundUnits(5,1,9000),1);assert.equal(refundUnits(5,9000,9000),5);});
function response(){return{statusCode:200,status(n){this.statusCode=n;return this;},json(body){this.body=body;return this;},end(){return this;}};}
test('webhook rejects forged signatures before reading any account data',async()=>{process.env.STRIPE_SECRET_KEY='sk_test_placeholder';process.env.STRIPE_WEBHOOK_SECRET='whsec_unit';const req=Readable.from([JSON.stringify({id:'evt_forged'})]);req.method='POST';req.headers={'stripe-signature':'bad'};const res=response();await webhook(req,res);assert.equal(res.statusCode,400);});
test('correctly signed irrelevant webhook is acknowledged without database side effects',async()=>{const payload=JSON.stringify({id:'evt_unused',type:'customer.created',livemode:false,data:{object:{}}});const signature=Stripe.webhooks.generateTestHeaderString({payload,secret:'whsec_unit'});const req=Readable.from([payload]);req.method='POST';req.headers={'stripe-signature':signature};const res=response();await webhook(req,res);assert.equal(res.statusCode,200);assert.deepEqual(res.body,{received:true});});

test('individual lessons start on half-hour boundaries', () => {
  const slots = generateSlots(params);
  assert.ok(slots.length >= 2);
  assert.equal(slots[0].start.slice(11, 16), '09:00');
  assert.equal(slots[1].start.slice(11, 16), '09:30');
  assert.ok(slots.every(slot => [0, 30].includes(new Date(slot.start).getUTCMinutes())));
});

test('live restricted Stripe keys reject sandbox checkout events', async t => {
  const previousKey = process.env.STRIPE_SECRET_KEY;
  t.after(() => {
    if (previousKey === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = previousKey;
  });
  process.env.STRIPE_SECRET_KEY = 'rk_live_placeholder';
  await assert.rejects(paymentEvent({
    id: 'evt_sandbox_checkout',
    type: 'checkout.session.completed',
    livemode: false,
    data: { object: { metadata: { order_id: 'sandbox_order' } } }
  }), { message: 'Payment environment mismatch.' });
});
