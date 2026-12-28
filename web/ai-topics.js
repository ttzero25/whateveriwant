export const arxivFields={'cs.AI':'ai','cs.LG':'ml','cs.CL':'nlp','cs.CV':'vision','cs.RO':'robotics','cs.SD':'audio','cs.CR':'security'};
export const aiTopics={
 ai:['인공지능 일반','Artificial intelligence'],ml:['머신러닝·딥러닝','Machine & deep learning'],
 agents:['AI 에이전트','AI agents'],'agent-security':['에이전트 보안','Agent security'],
 llm:['LLM·대규모 언어 모델','Large language models (LLMs)'],nlp:['자연어 처리','Natural language processing'],
 vision:['컴퓨터 비전','Computer vision'],multimodal:['멀티모달','Multimodal'],
 generative:['생성 모델','Generative models'],rl:['강화학습','Reinforcement learning'],
 robotics:['로보틱스','Robotics'],audio:['음성·오디오','Speech & audio']
};
export const mlSecurityPatterns={
 labels:/\b(?:confident learning|label (?:noise|errors?|quality|corruption)|noisy labels?|mislabeled (?:data|samples?|examples?))\b|라벨 (?:오류|노이즈|품질)|레이블 오류/i,
 alerts:/\b(?:time[- ]series|temporal|log) anomal(?:y|ies)|anomal(?:y|ies).*time[- ]series|시계열 이상|로그 이상 탐지/i,
 unlearning:/\b(?:(?:machine|model|data|federated|exact|approximate) unlearning|data removal in machine learning)\b|머신 언러닝|모델 언러닝/i,
 unknown:/\b(?:out[- ]of[- ]distribution|OOD detection|open[- ]set recognition|unknown class detection)\b|분포 (?:밖|외) (?:입력|탐지)|미지 클래스/i,
 privacy:/\b(?:DP[- ]?SGD|differentially private (?:machine learning|training|learning|deep learning|optimization|classification|federated learning)|(?:machine learning|training|deep learning) with differential privacy)\b|차등 (?:개인정보 보호|프라이버시)/i,
 shift:/\b(?:(?:dataset|distribution|covariate) shifts?|(?:concept|data|feature) drift)\b|분포 (?:변화|이동)|데이터 드리프트/i
};
const agentTitle=/\b(?:agents?|agentic|multiagents?|subagents?|MCP|model context protocol|tool[- ]using (?:LLMs?|language models?))\b/i;
const agentContext=/\b(?:(?:AI|LLM|language model|multi|web|coding|tool[- ]using)[- ]?agents?|agentic (?:AI|systems?|workflows?)|model context protocol)\b/i;
const agentRisk=/\b(?:secur\w*|insecure|safety|privacy|attacks?|defen[cs]es?|threats?|vulnerabilit\w*|prompt injections?|jailbreak\w*|poison\w*|permissions?|authorization|unauthorized|exfiltration|sandbox\w*|hijack\w*|data leak\w*|guardrails?)\b/i;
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
