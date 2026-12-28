import {loadResearch} from './research.js';
import {setupAgentFeed} from './robotics-archive.js';

const paths=[
 {title:['AI 에이전트','AI agents'],steps:[
  ['ai/ai-agents','관찰과 도구 호출','Observations and tools','첫 조회가 끝나면 무엇을 확인할까요?','What should the agent check after its first lookup?'],
  ['ai/agent-workflows','워크플로와 멀티 에이전트','Workflows and teams','언제 조사를 여러 역할로 나눌까요?','When is it worth dividing the work?'],
  ['ai/agent-evaluation','실행 기록과 평가','Traces and evaluation','초안이 한 건만 저장됐는지 어떻게 알까요?','How can we verify that exactly one draft was saved?']
 ]},
 {title:['에이전트 보안','Agent security'],steps:[
  ['security-for-ai/agent-security','도구 권한과 실행 승인','Permissions and approvals','메일 본문에 발송 요청이 있으면 따라야 할까요?','Can a message in an attachment authorize sending?'],
  ['security-for-ai/agent-memory','메모리 오염과 권한 위임','Memory and delegation','지난 문의가 새 작업의 규칙이 될 수 있을까요?','Should an old request become a standing rule?'],
  ['security-for-ai/mcp-security','MCP와 네트워크 보안','MCP and network security','읽기 전용 검색으로도 정보가 나갈까요?','Can a read-only search disclose private data?']
 ]}
];

export async function renderAgents(main,lang){
 const translate=(ko,en)=>lang==='en'?en:ko;
 const title=translate('AI 에이전트 설계와 보안','AI agent design and security');
 document.title=`${title} — whateveriwant`;
 document.querySelector('#breadcrumb').textContent=title;
 main.innerHTML=`<header class="agent-intro"><div class="eyebrow">LEARNING PATH</div><h1>${title}</h1>
  <p>${translate('“접속 지연 문의를 조사하고 답변 초안만 저장해 줘.” 같은 업무를 에이전트 설계와 보안 두 관점에서 살펴봅니다.','“Investigate a slow connection and save a draft reply only.” Follow one support ticket from two perspectives: design and security.')}</p></header>
  <div class="agent-paths">${paths.map(path=>`<section><h2>${translate(...path.title)}</h2><ol>${path.steps.map(([route,ko,en,question,prompt],index)=>
   `<li><a href="#/${route}"><span aria-hidden="true">0${index+1}</span><div><strong>${translate(ko,en)}</strong><small>${translate(question,prompt)}</small></div><span aria-hidden="true">→</span></a></li>`
  ).join('')}</ol></section>`).join('')}</div>
  <section class="research-intro"><div class="eyebrow">AI RESEARCH WATCH</div><h2>${translate('에이전트 연구 동향','Agent research')}</h2>
  <p>${translate('AI Research Watch에서 에이전트 관련 동향과 논문을 키워드로 선별합니다.','Updates and papers selected by keyword from AI Research Watch.')}</p>
  <div class="watch-reading"><a href="#/projects/agents">${translate('AI 에이전트 설계 · 오늘의 프로젝트와 참고 논문','AI agent design · daily project and papers')} →</a></div></section>
  <section id="ai-feed"><p role="status">${translate('연구 동향을 불러오는 중…','Loading research updates…')}</p></section>`;
 const feed=main.querySelector('#ai-feed');
 try{
  const data=await loadResearch();
  if(feed.isConnected)setupAgentFeed(feed,data,lang);
 }catch{
  if(!feed.isConnected)return;
  feed.innerHTML=`<p>${translate('연구 목록을 불러오지 못했어요.','Unable to load research updates.')}</p><button class="chip">${translate('다시 시도','Retry')}</button>`;
  feed.querySelector('button').addEventListener('click',()=>renderAgents(main,lang));
 }
}
