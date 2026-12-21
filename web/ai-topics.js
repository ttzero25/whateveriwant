export const arxivFields={'cs.AI':'ai','cs.LG':'ml','cs.CL':'nlp','cs.CV':'vision','cs.RO':'robotics','cs.SD':'audio','cs.CR':'security'};
export const aiTopics={
 ai:['인공지능 일반','Artificial intelligence'],ml:['머신러닝·딥러닝','Machine & deep learning'],
 llm:['LLM·대규모 언어 모델','Large language models (LLMs)'],nlp:['자연어 처리','Natural language processing'],
 vision:['컴퓨터 비전','Computer vision'],multimodal:['멀티모달','Multimodal'],
 generative:['생성 모델','Generative models'],rl:['강화학습','Reinforcement learning'],
 robotics:['로보틱스','Robotics'],audio:['음성·오디오','Speech & audio']
};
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
 return [...tags];
}
