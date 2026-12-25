import assert from "node:assert/strict";
import { test } from "node:test";
import { computeProjectMatch } from "../src/lib/project-matching.ts";
import { termSchema, empty, termsText, paid } from "../src/lib/terms.ts";
const hour = {...empty,mode:"hour", min:50, max:80};
const me = {role:"FRONTEND",level:"MID",weeklyHours:"3-5",skills:["React","Figma"],preferences:{rate:65,modes:["hour"]},interests:["SaaS"],languages:["Polish"],workModePreference:"REMOTE"};
const project = {commitment:"3-5",interests:["SaaS"],collaborationMode:"REMOTE",projectLanguage:"PL",technologies:["React","Figma"],openRoles:[
 {id:"front",roleType:"FRONTEND",skills:["React","Vue"],terms:hour},
 {id:"design",roleType:"UI_UX",skills:["Figma"],terms:{...empty,mode:"free"}}
]};
test("Skills are not pooled across roles",()=>{
 const r=computeProjectMatch(me,project);
 assert.equal(r.roleId,"front");
 assert.equal(r.score,88);
 assert.match(r.reasons.join(" "),/Vue/);
 assert.equal(computeProjectMatch({...me,skills:["React","Vue"]},project).score,100);
});
test("Compensation and availability",()=>{
 assert.equal(computeProjectMatch({...me,preferences:{rate:90,modes:["hour"]}},project).score,73);
 assert.equal(computeProjectMatch({...me,weeklyHours:"10+"},project).score,73);
 assert.equal(termsText(hour,false),"Za godzinę · 50–80 PLN");
 assert.equal(paid("equity"),false);
 assert.equal(paid("month"),true);
});
test("Ranges, percentages and empty roles",()=>{
 assert.equal(termSchema.safeParse({...hour,max:49}).success,false);
 assert.equal(termSchema.safeParse({...hour,mode:"equity",max:101}).success,false);
 assert.equal(termSchema.safeParse({...hour,mode:"share",max:100}).success,true);
 assert.equal(termSchema.safeParse({...empty,mode:"fixed"}).success,false);
 assert.equal(computeProjectMatch(me,{...project,openRoles:[]}).score,0);
});
