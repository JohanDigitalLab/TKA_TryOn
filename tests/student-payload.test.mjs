import test from "node:test";
import assert from "node:assert/strict";
import { studentAttemptQuestions, studentAnswerPayload } from "../src/lib/student/rpc-contract.mjs";
test("nested active payload projection strips hidden data without mutating server response",()=>{
  const payload={option_codes:["A",{correct_answer:"SECRET"}],category_answers:{1:"Benar",correct_answer:"SECRET",2:{explanation:"SECRET"}},explanation:"SECRET"};
  const safe=studentAnswerPayload(payload);
  assert.deepEqual(safe,{option_codes:["A"],category_answers:{1:"Benar"}});
  assert.equal(payload.explanation,"SECRET");
  const [q]=studentAttemptQuestions({attempt_id:"active",questions:[{question_id:"q",answer_payload:payload,category_items:[{item_number:1,category_label:"Benar/Salah",category_options:["Benar",{correct_answer:"SECRET"}],correct_category:"SECRET"}]}]});
  assert.deepEqual(q.category_items[0].category_options,["Benar"]);
  assert.doesNotMatch(JSON.stringify(q),/SECRET|explanation|correct_answer|correct_category/);
});
