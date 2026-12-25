import type { AppLocale } from "@/lib/site-config";
import { labelsFor } from "@/lib/constants-i18n";
import type { Commitment, Level, ProjectLanguage, ProjectMarketScope, RoleType, WorkModePreference } from "@/db/schema";

export type MatchableBuilderForProject = {
  preferences?:import("./terms").Prefs|null;
  role: RoleType | null;
  level: Level | null;
  weeklyHours: Commitment | null;
  skills: string[];
  interests: string[];
  languages?: string[];
  country?: string | null;
  workModePreference?: WorkModePreference | null;
};

export type MatchableProject = {
  commitment: Commitment | null;
  interests: string[];
  technologies: string[];
  collaborationMode: "REMOTE" | "HYBRID" | "LOCAL" | null;
  projectLanguage: ProjectLanguage;
  country: string | null;
  marketScope: ProjectMarketScope;
  openRoles: Array<{
    id?:string; terms?:import("./terms").Terms|null;
    roleType: RoleType;
    preferredLevel: Level | null;
    skills: string[];
  }>;
};

export function computeProjectMatch(builder: MatchableBuilderForProject, project: MatchableProject, locale: AppLocale = "pl") {
  const labels = labelsFor(locale);
  const en = locale === "en";

  return project.openRoles.map(r=>{
    let score=0
    const reasons:string[]=[]
    if(builder.role===r.roleType){score+=25; reasons.push(labels.roles[r.roleType])}
    const skills=[...new Set(r.skills.length?r.skills:project.technologies)]
    const missing=skills.filter(x=>!builder.skills.some(y=>y.toLowerCase()===x.toLowerCase()))
    if(skills.length){
      score+=Math.round(25*(1-missing.length/skills.length))
      reasons.push((skills.length-missing.length)+"/"+skills.length+(en?" skills":" umiejętności"))
    }
    const pref=builder.preferences
    if(pref&&r.terms&&pref.modes.includes(r.terms.mode)&&(r.terms.mode!=="hour"||!pref.rate||Math.max(r.terms.min,r.terms.max)>=pref.rate)){
      score+=15; reasons.push(en?"Terms match":"Zgodne warunki")
    }
    if(builder.weeklyHours&&builder.weeklyHours===(r.terms?.hours||project.commitment)){score+=15;reasons.push(labels.commitments[builder.weeklyHours])}
    if(builder.interests.some(i=>project.interests.includes(i)))score+=10
    if(builder.level&&(!r.preferredLevel||builder.level===r.preferredLevel))score+=5
    if(project.projectLanguage==="MULTI"||builder.languages?.includes(project.projectLanguage==="EN"?"English":"Polish"))score+=3
    if((project.collaborationMode==="REMOTE"&&builder.workModePreference!=="ON_SITE")||(builder.country&&builder.country===project.country))score+=2
    if(missing.length)reasons.push((en?"Missing ":"Brakuje ")+missing.slice(0,3).join(", "))
    return {score,reasons,roleId:r.id}
  }).sort((a,b)=>b.score-a.score)[0]??{score:0,reasons:[],roleId:undefined}
}
