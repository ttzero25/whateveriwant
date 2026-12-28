export const arxivFields={'cs.AI':'ai','cs.LG':'ml','cs.CL':'nlp','cs.CV':'vision','cs.RO':'robotics','cs.SD':'audio','cs.CR':'security'};
export const aiTopics={
 ai:['인공지능 일반','Artificial intelligence'],ml:['머신러닝·딥러닝','Machine & deep learning'],
 agents:['AI 에이전트','AI agents'],'agent-security':['에이전트 보안','Agent security'],
 llm:['LLM·대규모 언어 모델','Large language models (LLMs)'],nlp:['자연어 처리','Natural language processing'],
 vision:['컴퓨터 비전','Computer vision'],multimodal:['멀티모달','Multimodal'],
 generative:['생성 모델','Generative models'],rl:['강화학습','Reinforcement learning'],
 robotics:['로보틱스','Robotics'],audio:['음성·오디오','Speech & audio']
};
export const agentProjectPatterns={
 search:/\b(?:research agents?|search agents?|agentic (?:search|research|retrieval)|ReAct (?:agents?|framework|prompting))\b|리서치 에이전트|(?:검색|조사|연구) 에이전트|에이전트 검색/i,
 planning:/\b(?:LLMCompiler|parallel (?:function|tool) call\w*|agent(?:ic)? (?:planning|workflows?)|planning (?:for|with) (?:agentic|(?:LLM )?agents?)|task decomposition|tool orchestration)\b|에이전트 (?:계획|워크플로)|작업 분해|병렬 도구 호출/i,
 team:/\b(?:AutoGen|multi[- ]?agent (?:systems?|debate|collaboration|coordination|conversation|workflows?|teams?)|multi[- ]role collaboration|agent handoffs?)\b|멀티 ?에이전트|다중 에이전트|에이전트 협업/i,
 memory:/\b(?:MemGPT|agent(?:ic)? memor(?:y|ies)|memory (?:for|in) (?:LLM |AI |conversational )?agents?|long[- ]term memory|procedural memory)\b|에이전트 (?:메모리|기억)|장기 기억/i,
 revision:/\b(?:self[- ]refin\w*|iterative (?:revision|refinement)|writing agents?|agent(?:ic)? (?:feedback|reflection)|LLM self[- ]feedback)\b|자기 (?:피드백|수정|검토)|글쓰기 에이전트/i,
 tools:/\b(?:Toolformer|tool (?:selection|routing|calling|use)|tool[- ]using (?:LLMs?|agents?)|function calling)\b|도구 (?:선택|호출|사용)|함수 호출/i
};
export const secureAgentProjectPatterns={
 triage:/\b(?:SOC agents?|alert (?:triage|investigation)|security operations cent(?:er|re)s?|security alert\w*|incident triage)\b|보안 (?:관제|경보|알림)|침해 사고 분류/i,
 lineage:/\b(?:forensic\w*|failure attribution|provenance|audit trails?)\b.*\bagents?\b|\bagents?\b.*\b(?:forensic\w*|failure attribution|provenance|audit trails?)\b|에이전트.*(?:포렌식|출처 추적|감사 로그)/i,
 memory:/\bAuth2State\b|(?:privacy|consent|deletion|revocation|expiration).*agent(?:ic)? memor|agent(?:ic)? memor.*(?:privacy|consent|deletion|revocation|expiration)|에이전트 (?:메모리|기억).*(?:삭제|동의|만료|개인정보)/i,
 approval:/\bAgentDojo\b|(?:authoriz|permiss|approv|forbidden action).*\b(?:agents?|agentic|tools?|MCP)\b|\b(?:agents?|agentic|tools?|MCP)\b.*(?:authoriz|permiss|approv|forbidden action)|(?:에이전트|도구|MCP).*(?:권한|승인)/i
};
export const offensiveAgentProjectPatterns={
 arena:/\bDUMA-Bench\b|(?:red[- ]?team|dual[- ]control).*\bagent(?:s|ic)?\b|\bagent(?:s|ic)?\b.*(?:red[- ]?team|dual[- ]control)|레드\s?팀.*에이전트|에이전트.*레드\s?팀/i,
 memory:/\bMemSecBench\b|(?:poison|corrupt).*agent(?:ic)? memor|agent(?:ic)? memor.*(?:poison|corrupt)|(?:메모리|기억) (?:오염|포이즈닝)/i,
 roles:/\b(?:LieCraft|MafiaScope|social deduction|hidden[- ]role games?)\b|사회적 추론 게임|마피아 게임|숨은 역할/i,
 effects:/prompt injection.*\b(?:agents?|agentic|tools?|MCP)\b|\b(?:agents?|agentic|tools?|MCP)\b.*prompt injection|(?:에이전트|도구|MCP).*프롬프트 (?:주입|인젝션)|프롬프트 (?:주입|인젝션).*에이전트/i,
 reward:/\b(?:reward (?:hacking|gaming|tampering)|specification gaming|AI Safety Gridworlds)\b|보상 (?:해킹|조작)|명세 게임/i,
 puzzle:/\b(?:ToolEmu|emulated sandbox|agent safety games?)\b|(?:CTF|capture the flag).*\bagent(?:s|ic)?\b|\bagent(?:s|ic)?\b.*(?:CTF|capture the flag)|에이전트.*(?:CTF|모의 환경)|CTF.*에이전트/i
};
const offensiveAgentTopics=Object.values(offensiveAgentProjectPatterns);
export function isOffensiveProjectTitle(title){
 return offensiveAgentTopics.some(pattern=>pattern.test(title));
}
export const mlProjectPatterns={
 tabular:/\b(?:tabular (?:data|models?|learning|classification|prediction)|random forests?|gradient boosting|XGBoost|CatBoost)\b|정형 데이터|표 데이터|랜덤 포레스트/i,
 forecast:/\b(?:time[- ]series (?:forecasting|prediction)|demand forecast\w*|multistep forecasting|DLinear)\b|시계열 예측|수요 예측/i,
 segmentation:/\b(?:(?:image|semantic|instance) segmentation|U-?Net)\b|이미지 분할|영상 분할|의미 분할/i,
 recommendation:/\b(?:collaborative filtering|recommender systems?|sequential recommendation|movie recommendation|recommendation models?)\b|협업 필터링|추천 시스템|영화 추천/i,
 latent:/\b(?:variational auto[- ]?encoders?|VAEs?|latent space interpolation)\b(?!-free)|변이형 오토인코더|변분 오토인코더|잠재 공간/i,
 distillation:/\b(?:knowledge distillation|model distillation|teacher[- ]student|soft targets?|self[- ]distillation)\b|지식 증류|모델 증류/i
};
const agentTitle=/\b(?:agents?|agentic|multiagents?|subagents?|MCP|model context protocol|tool[- ]using (?:LLMs?|language models?))\b/i;
const agentContext=/\b(?:(?:AI|LLM|language model|multi|web|coding|tool[- ]using)[- ]?agents?|agentic (?:AI|systems?|workflows?)|model context protocol)\b/i;
const agentRisk=/\b(?:secur\w*|insecure|safety|privacy|attacks?|defen[cs]es?|threats?|vulnerabilit\w*|prompt injections?|jailbreak\w*|poison\w*|permissions?|authorization|unauthorized|exfiltration|sandbox\w*|hijack\w*|data leak\w*|guardrails?)\b/i;
export function isGeneralProjectSource({title,tags=[]}){
 return !tags.some(tag=>['security','agent-security','privacy'].includes(tag))&&!agentRisk.test(title)&&
  !isOffensiveProjectTitle(title)&&
  !/\b(?:cyber\w*|malware|backdoors?|intrusion|phishing|unlearning|AgentDojo|forensics?)\b|보안|공격|악성코드|개인정보|프라이버시|언러닝|권한|포렌식/i.test(title);
}
export function agentTags(title,excerpt=''){
 const subject=title.replace(/\b(?:user|chemical|contrast|therapeutic)[- ]agents?\b/gi,'');
 if(!agentTitle.test(subject)&&!agentContext.test(excerpt))return [];
 return agentRisk.test(title+' '+excerpt)?['agents','agent-security']:['agents'];
}
const patterns={
 llm:/\b(?:[mv]?llms?|large[- ]language[- ]models?|GPT[- ]?\d\w*|Llama[- ]?\d\w*|ChatGPT|Qwen\d*|DeepSeek)\b/i,
 rl:/\b(?:reinforcement learning|RLHF|RLVR|RL)\b/i,
 ml:/\b(?:machine learning|deep learning|neural networks?)\b/i,
 nlp:/\b(?:NLP|language models?|natural language processing|machine translation)\b/i,
 vision:/\b(?:computer vision|image (?:classification|segmentation|generation)|object detection)\b/i,
 multimodal:/\b(?:multi[- ]?modal|vision[- ]language|VLMs?|MLLMs?)\b/i,
 generative:/\b(?:generative (?:models?|AI)|diffusion (?:models?|policy)|text-to-image|GANs?)\b/i,
 robotics:/\brobot(?:s|ic|ics)?\b/i,audio:/\b(?:speech|audio)\b/i
};
export function aiPaperTags(title,categories='',abstract=''){
 const tags=new Set(categories.split(/\s+/).map(category=>arxivFields[category]).filter(Boolean));
 for(const [tag,pattern] of Object.entries(patterns)){
  if(pattern.test(title)||(['llm','rl'].includes(tag)&&pattern.test(abstract)))tags.add(tag);
 }
 return [...tags,...agentTags(title,abstract)];
}
