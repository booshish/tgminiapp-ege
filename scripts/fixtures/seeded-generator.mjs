import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
/** Evaluate the real generator with a test-only source of seed metadata. No file or runtime bank is changed. */
export async function seededGenerator(file,records){
 const url=new URL(`../${file}`,import.meta.url);let source=readFileSync(url,'utf8');
 const replacements=file==='release-coverage-cycle.mjs'?
 [['const id=`coverage-20261029-', 'const id=`fixture-coverage-']]:file==='check-generator-controls.mjs'?
 [['const seeds=[...buildScienceTasks(),...load("src/lib/content/informatics-bank.ts").informaticsTasks];',`const seeds=${JSON.stringify(records)};`],['structuralIssues(task),[]','structuralIssues(task,seeds),[]']]:
 [['const model = practiceBank.find(',`const fixtureModels=${JSON.stringify(records)};const model = fixtureModels.find(`]];
 for(const [from,to]of replacements){assert.equal(source.split(from).length,2,`seed boundary changed: ${file}`);source=source.replace(from,to);}
 source=source.replace(/(from\s+["'])(\.[^"']+)(["'])/g,(_,a,path,b)=>a+new URL(path,url).href+b);
 return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
}
