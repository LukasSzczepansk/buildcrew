import { strict as assert } from "node:assert";
import { computeProjectMatch, type MatchableBuilderForProject, type MatchableProject } from "../src/lib/project-matching";

const builder: MatchableBuilderForProject = {
  role: "FRONTEND", level: "BUILDING", weeklyHours: "5-10",
  skills: ["React"], interests: ["Music"], languages: ["Polish"],
  preferences: { modes: ["hour"], rate: 60, ad: "" },
};
const project: MatchableProject = {
  commitment: builder.weeklyHours, interests: ["Music"], technologies: ["React"],
  projectLanguage: "PL", marketScope: "LOCAL", collaborationMode: "REMOTE", country: null,
  openRoles: [{
    roleType: "FRONTEND", skills: ["React"], preferredLevel: builder.level,
    terms: { mode: "hour", min: 50, max: 70, hours: "5-10" },
  }],
};
assert.equal(computeProjectMatch(builder, project).score, 100);
assert.equal(computeProjectMatch(builder, { ...project, openRoles: [] }).score, 0);
assert.equal(computeProjectMatch({ ...builder, preferences: null }, project).score, 85);
assert.equal(computeProjectMatch({ ...builder, skills: [] }, project).score, 75);
assert.ok(computeProjectMatch(builder, project, "en").reasons.includes("Terms match"));
console.log("Studio match OK");
