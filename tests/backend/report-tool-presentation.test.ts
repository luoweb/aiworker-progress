import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseManifestJson } from '@aiworker/sdk/schemas';

const candidate=JSON.parse(readFileSync('package.json','utf8'));
const presentation={match:'agent_progress_report',name:'Agent progress report',icon:'list-check-2',output:'text'};
// Host menu labels come from static manifest strings: AiWorker web neither translates pageTitle nor exposes a runtime guest API.
const pageTitle='智能体进度';

test('candidate SDK parser retains exact neutral report identity and literal text, without outcome templates',()=>{
  const parsed=parseManifestJson(JSON.stringify(candidate));
  assert.equal(parsed.ok,true);
  if(!parsed.ok)throw new Error('candidate manifest rejected');
  assert.deepEqual(candidate.aiworker.contributes.tools,[presentation]);
  assert.deepEqual(parsed.manifest.contributes.tools,[presentation]);
  assert.deepEqual(parsed.manifest.contributes.panel,{id:'agent-progress-probe',name:'智能体进度',icon:'checkbox-circle',entry:'ui/panel/index.html',mobile:true});
  assert.deepEqual(parsed.manifest.contributes.page,{entry:'ui/page/index.html',title:pageTitle,mobile:true});
  assert.equal(candidate.aiworker.engines.aiworker,'>=2.8.0');
  assert.equal(candidate.dependencies['@aiworker/sdk'],'2.8.1');
  assert.equal(candidate.dependencies['@opencode/plugin'],'2.1.4');
  const without=structuredClone(candidate);delete without.aiworker.contributes.tools;
  const baseline=parseManifestJson(JSON.stringify(without));assert.equal(baseline.ok,true);
  if(!baseline.ok)throw new Error('baseline manifest rejected');
  const {tools,...contributions}=parsed.manifest.contributes;
  assert.deepEqual(contributions,baseline.manifest.contributes,'presentation adds no grants or changes to runtime contributions');
  assert.equal(candidate.aiworker.contributes.opencodePlugin,'build/companion');
  assert.deepEqual(candidate.aiworker.contributes.capabilities,['sessions']);
  assert.deepEqual(candidate.aiworker.contributes.service,{entry:'build/service/main.js',runtime:'host',permissions:{}});
});

test('distribution projection preserves the complete presentation through the actual SDK parser',()=>{
  // package.ts copies this block as-is; the separate folder/ZIP gate checks its artifacts.
  const {name,version,license,aiworker}=candidate;
  const parsed=parseManifestJson(JSON.stringify({name,version,license,type:'module',aiworker}));
  assert.equal(parsed.ok,true);
  if(!parsed.ok)throw new Error('distribution manifest rejected');
  assert.equal(parsed.manifest.engines?.aiworker,'>=2.8.0');
  assert.equal(parsed.manifest.contributes.opencodePlugin,'build/companion');
  assert.deepEqual(parsed.manifest.contributes.tools,[presentation]);
  assert.deepEqual(parsed.manifest.contributes.panel,{id:'agent-progress-probe',name:'智能体进度',icon:'checkbox-circle',entry:'ui/panel/index.html',mobile:true});
  assert.deepEqual(parsed.manifest.contributes.page,{entry:'ui/page/index.html',title:pageTitle,mobile:true});
});

test('installed SDK retains shipped mobile opt-ins and supports independent literal-true opt-ins',()=>{
  const sdk=JSON.parse(readFileSync('node_modules/@aiworker/sdk/package.json','utf8'));
  assert.equal(sdk.version,'2.8.1');
  assert.equal(candidate.aiworker.contributes.panel.mobile,true);
  assert.equal(candidate.aiworker.contributes.page.mobile,true);
  for(const surface of ['panel','page']) {
    const enabled=structuredClone(candidate);enabled.aiworker.contributes[surface].mobile=true;
    const other=surface==='panel'?'page':'panel';
    delete enabled.aiworker.contributes[other].mobile;
    const parsed=parseManifestJson(JSON.stringify(enabled));assert.equal(parsed.ok,true);
    if(!parsed.ok)throw new Error('mobile fixture rejected');
    assert.equal((parsed.manifest.contributes[surface as 'panel'|'page'] as {mobile?:true}).mobile,true);
    assert.equal('mobile' in (parsed.manifest.contributes[other] as object),false);
    for(const invalid of [false,'true',1]) {
      enabled.aiworker.contributes[surface].mobile=invalid;
      assert.equal(parseManifestJson(JSON.stringify(enabled)).ok,false);
    }
  }
});
