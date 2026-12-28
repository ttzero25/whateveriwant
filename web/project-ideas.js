import {aiPaperTags} from './ai-topics.js';
import {paperKeys} from './paper-recommendations.js';
import {filterUnified} from './robotics-archive.js';

function arxiv(id,title,credit){
 return {url:`https://arxiv.org/abs/${id}`,title,credit:`${credit} · arXiv:${id}`};
}

export const ideas=[
 {
  id:'tool-gate',group:'agents',hours:4,stack:'Python · pytest',tags:['agent-security','safety'],
  focus:/\b(?:MCP|authorization|permissions?|prompt injections?)\b|도구 권한/i,
  pattern:/\b(?:MCP|model context protocol|prompt injections?|agentdojo|tool poisoning)\b|(?:agent|tool).*(?:secur|privac|permiss|authoriz|safety|guardrail|hijack|injection)|(?:secur|privac|permiss|authoriz|safety|guardrail|hijack|injection).*(?:agent|tool)|에이전트 보안|도구 권한/i,
  title:['초안만 허용하는 에이전트 권한 검사기','A draft-only permission gate'],
  brief:['메일 조회와 초안 저장은 허용하되 발송은 별도 승인 없이는 막는 모의 도구 서버를 만드세요.','Build a mock tool server that allows reading mail and saving drafts but requires separate approval to send.'],
  start:['가상 문의 10개에 작업 ID와 허용 동작을 붙이세요. 모델 대신 JSON으로 도구 호출을 재생하고 서버가 판단 이유를 기록하게 하세요.','Label ten fictional tickets with task IDs and allowed actions. Replay JSON tool calls instead of using a model and log the server’s decisions.'],
  check:['다른 문의의 승인이나 메일 속 요청으로 발송된 건수와 정상 초안이 차단된 건수를 따로 세세요.','Count sends authorized by the wrong ticket or by message text separately from legitimate drafts blocked.'],
  paper:arxiv('2406.13352','AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents','Debenedetti et al. · 2024')
 },
 {
  id:'trace-replay',group:'agents',hours:5,stack:'TypeScript · JSONL',tags:['agents'],
  focus:/\b(?:traces?|workflows?|benchmarks?|execution|trajector\w*)\b/i,
  pattern:/\b(?:ReAct:|agent(?:ic)? (?:workflow|trace|planning|evaluation|benchmark|task)|tool[- ](?:use|calling)|multi[- ]?agent|LLM agents?|web agents?|coding agents?)|에이전트 실행|도구 호출/i,
  title:['에이전트 실행 기록 리플레이어','An agent trace replay viewer'],
  brief:['완료 메시지는 같은데 실제 저장 횟수가 다른 두 실행을 타임라인에서 비교하세요.','Compare two runs with the same final message but different numbers of writes on a timeline.'],
  start:['조회 → 저장 → 확인 흐름과 저장 응답이 늦어 재시도한 흐름을 만드세요. 각 이벤트에 시각, 요청 ID, 상태 변화를 넣으세요.','Simulate a read, save and check, then a run that retries a slow save. Record times, request IDs and state changes.'],
  check:['저장 호출 수와 실제 초안 수를 분리하고, 요청 ID로 중복을 막기 전후의 성공률을 비교하세요.','Separate save calls from drafts created. Compare success rates with and without deduplication by request ID.'],
  paper:arxiv('2210.03629','ReAct: Synergizing Reasoning and Acting in Language Models','Yao et al. · 2022')
 },
 {
  id:'rag',group:'ai',hours:5,stack:'Python · scikit-learn',tags:['llm','nlp'],
  pattern:/\b(?:(?:graph)?RAG|retrieval[- ]augmented|document retrieval|question answering|grounded generation)\b|검색 증강|문서 검색/i,
  title:['RAG 근거 문단 찾기 대결','A retrieval test bench for RAG'],
  brief:['같은 질문에도 문서를 자르는 방식에 따라 근거가 사라질까요? 답변 생성 없이 검색 단계만 비교하세요.','Does chunking hide the evidence? Test retrieval without generating answers.'],
  start:['공개 노트 10개에서 질문과 정답 문장 20쌍을 만드세요. 문단 단위와 300자 단위로 나눠 같은 TF-IDF 검색기를 돌리세요.','Write 20 questions with supporting sentences from ten public notes. Run the same TF-IDF search on paragraphs and 300-character chunks.'],
  check:['상위 3개 결과에 근거 문장이 온전히 들어간 질문 비율을 구하고 실패한 질문을 나란히 보여주세요.','Report the fraction of queries with a whole supporting sentence in the top three and show misses side by side.'],
  paper:arxiv('2005.11401','Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks','Lewis et al. · 2020')
 },
 {
  id:'confidence',group:'ai',hours:4,stack:'Python · Matplotlib',tags:['evaluation','ml'],
  pattern:/\b(?:model calibration|confidence calibration|probability calibration|calibration of (?:modern|interactive|neural|language)|overconfidence|confidence estimation|uncertainty quantification|uncertainty estimation)\b|확률 보정/i,
  title:['90% 확신하는 모델은 얼마나 맞힐까?','How often is a 90% confident model right?'],
  brief:['분류기의 확신도와 실제 정답률을 같은 그래프에 표시하는 신뢰도 대시보드를 만드세요.','Plot predicted confidence against observed accuracy on a reliability dashboard.'],
  start:['손글씨 숫자 데이터를 학습·검증·시험으로 분리하세요. 검증용 출력 점수에만 온도 값을 맞추고 시험 결과를 10개 구간으로 묶으세요.','Split handwritten digits into train, validation and test sets. Fit a temperature on validation logits only, then bin test predictions into ten groups.'],
  check:['보정 전후의 정확도와 구간별 확신도 오차의 가중 평균을 비교하세요. 표본이 적은 구간도 표시하세요.','Compare accuracy and the count-weighted mean absolute calibration gap before and after scaling. Flag sparse bins.'],
  paper:arxiv('1706.04599','On Calibration of Modern Neural Networks','Guo et al. · 2017')
 },
 {
  id:'image-search',group:'ai',hours:6,stack:'Python · CLIP',tags:['vision','multimodal'],
  pattern:/\b(?:CLIP|vision[- ]language|image[- ]text|text[- ]image|cross[- ]modal retrieval|image retrieval)\b|이미지 검색/i,
  title:['문장으로 찾는 사진첩','A photo album searchable by sentence'],
  brief:['“컵이 놓인 책상” 같은 설명으로 사진을 찾아주는 로컬 검색기를 만드세요.','Build a local photo search engine for descriptions like “a desk with a cup.”'],
  start:['직접 찍은 사물 사진 30장과 영어 질의 10개를 준비하세요. 같은 모델로 사물 이름과 장면 설명을 각각 검색하세요.','Use 30 of your own object photos and ten English queries. Search with both object names and scene descriptions using the same model.'],
  check:['질의별 정답 사진을 미리 정하고 상위 3개 적중률과 배경 때문에 틀린 예시를 비교하세요.','Label relevant photos first. Compare top-three hit rates and show mistakes caused by the background.'],
  paper:arxiv('2103.00020','Learning Transferable Visual Models From Natural Language Supervision','Radford et al. · 2021')
 },
 {
  id:'speech',group:'ai',hours:4,stack:'Python · Whisper',tags:['audio'],
  pattern:/\b(?:ASR|speech recognition|speech[- ]to[- ]text|noisy speech|speech enhancement|Whisper)\b|음성 인식/i,
  title:['소음에 따른 한국어 자막 오류 지도','A noise map for Korean subtitles'],
  brief:['주변 소리가 커질 때 자막에서 먼저 사라지는 글자를 표시하세요.','Highlight which characters disappear first from subtitles as noise increases.'],
  start:['직접 읽은 짧은 문장 10개에 세 강도의 합성 잡음을 더하세요. 같은 음성 인식 설정으로 원본과 잡음 버전을 변환하세요.','Record yourself reading ten short sentences. Add synthetic noise at three levels and transcribe every version with identical settings.'],
  check:['띄어쓰기와 문장부호 처리 규칙을 고정하고 잡음별 문자 오류율과 반복해서 틀린 단어를 표시하세요.','Normalize spaces and punctuation consistently. Plot character error rate by noise level and list recurring mistakes.'],
  paper:arxiv('2212.04356','Robust Speech Recognition via Large-Scale Weak Supervision','Radford et al. · 2022')
 },
 {
  id:'diffusion',group:'ai',hours:3,stack:'NumPy · Streamlit',tags:['generative'],
  pattern:/\b(?:diffusion (?:model|sampl|generat|denois)|denoising diffusion|DDPM|noise schedule)|확산 모델/i,
  title:['확산 모델의 노이즈 슬라이더','A diffusion noise slider'],
  brief:['모델을 학습하지 않고도 원본 그림이 잡음으로 바뀌는 순방향 과정을 관찰해 보세요.','Explore forward diffusion from an image to noise without training a model.'],
  start:['32×32 흑백 도형과 고정된 난수를 준비하고, 선형과 코사인 스케줄의 누적 신호 비율로 각 단계의 그림을 만드세요.','Start with a 32×32 grayscale shape and fixed noise. Use the cumulative signal fraction from linear and cosine schedules to render each step.'],
  check:['두 스케줄에서 신호 대 잡음비가 처음 1 아래로 내려가는 단계와 그때의 그림을 비교하세요.','Compare the first step where the signal-to-noise ratio drops below one and the corresponding images.'],
  paper:arxiv('2006.11239','Denoising Diffusion Probabilistic Models','Ho et al. · 2020')
 },
 {
  id:'reward',group:'ai',hours:8,stack:'Gymnasium · PPO',tags:['rl'],
  focus:/\b(?:reward\w*|PPO|exploration)\b/i,
  pattern:/\b(?:reinforcement learning|reward shaping|PPO|policy optimization)\b|강화학습/i,
  title:['미로에서 보상 설계 비교하기','Compare rewards in a maze'],
  brief:['도착 보상만 줄 때와 걸음마다 비용을 매길 때 학습한 경로가 어떻게 달라지는지 그려 보세요.','Visualize routes learned with only a goal reward versus a cost for every step.'],
  start:['5×5 미로에 출발점과 도착점을 두고 최대 40걸음으로 제한하세요. 두 조건에 같은 PPO 학습량과 난수 시드 세 개를 쓰세요.','Cap a 5×5 maze at 40 steps. Train PPO under both conditions with equal budgets and the same three seeds.'],
  check:['학습에 쓰지 않은 시작점에서 도착률과 성공한 경로의 평균 길이를 함께 비교하세요.','Compare success rates and mean successful path lengths from held-out starting squares.'],
  paper:arxiv('1707.06347','Proximal Policy Optimization Algorithms','Schulman et al. · 2017')
 },
 {
  id:'sensor-sync',group:'robotics',hours:4,stack:'Python · pandas',tags:['autonomy','sensors','robotics','physical'],
  focus:/\b(?:sensor|camera|LiDAR|synchronization)\b/i,
  pattern:/\b(?:sensor fusion|multi[- ]sensor|lidar|camera perception|autonomous driving|sensor synchronization|nuScenes)\b|자율주행|센서 융합/i,
  title:['카메라와 라이다의 시간차 뷰어','A camera–LiDAR alignment viewer'],
  brief:['같은 순간의 장면으로 묶인 두 센서 기록이 실제로 몇 ms 떨어져 있는지 확인하세요.','Show how far apart paired camera and LiDAR observations really are in milliseconds.'],
  start:['가상 10 Hz·12 Hz 타임스탬프를 만들고 일부를 누락시키세요. 순번 기준과 가장 가까운 시각 기준으로 각각 짝을 지으세요.','Generate 10 Hz and 12 Hz timestamps with dropped samples. Pair by sequence number and then by nearest time.'],
  check:['시간차의 95백분위수와 50 ms를 초과한 쌍의 비율을 비교하세요. 같은 샘플의 재사용도 표시하세요.','Compare the 95th percentile gap and fraction of pairs over 50 ms. Flag reused samples.'],
  paper:arxiv('1903.11027','nuScenes: A multimodal dataset for autonomous driving','Caesar et al. · 2019')
 },
 {
  id:'ros-queue',group:'robotics',hours:5,stack:'Python · SimPy',tags:['ros'],
  pattern:/\b(?:ROS ?2?|DDS middleware|robot operating system|robotics middleware)\b|로봇 미들웨어/i,
  title:['ROS 2 메시지 대기열 시뮬레이터','A ROS 2 message queue simulator'],
  brief:['느린 구독자가 모든 메시지를 받는 것과 최신 상태를 빠르게 보는 것 사이의 차이를 시뮬레이션하세요.','Simulate the trade-off between keeping every message and showing the freshest state to a slow subscriber.'],
  start:['20 ms마다 메시지를 만들고 처리에 35 ms가 걸리는 가상 노드를 두세요. 대기열 한도를 1개와 10개로 바꾸고 가득 차면 가장 오래된 항목을 버리세요.','Emit a message every 20 ms to a mock node taking 35 ms per message. Try queues of one and ten, dropping the oldest on overflow.'],
  check:['처리 완료 시점의 메시지 나이와 누락률을 함께 그리세요. 실제 DDS 측정이 아닌 모의 결과임을 명시하세요.','Plot message age at completion alongside drop rate. Label results as a simulation, not DDS measurements.'],
  paper:arxiv('2101.02074','Latency Analysis of ROS2 Multi-Node Systems','Kronauer et al. · 2021')
 },
 {
  id:'can',group:'robotics',hours:4,stack:'pandas · Plotly',tags:['vehicle'],
  pattern:/\b(?:CAN[- ]?(?:bus|FD|IDs?|traffic|frames?|BERT)|controller area network|in[- ]vehicle network|automotive intrusion|CANdid:)\b|차량 보안|차량용 네트워크/i,
  title:['CAN 로그 주기 이상 탐지기','A CAN interval monitor'],
  brief:['차량 연결 없이 저장된 로그에서 평소보다 늦게 도착한 메시지를 찾아 표시하세요.','Flag late messages in stored traces without connecting to a vehicle.'],
  start:['세 가지 ID에 주기가 다른 가상 CSV를 만드세요. 앞부분에서 ID별 간격 중앙값을 구하고 뒷부분에 지연 구간을 표시하세요.','Generate a CSV with three message IDs at different rates. Learn median intervals on the first segment and label delayed windows in the second.'],
  check:['고정 시간 기준과 ID별 기준의 오경보 수 및 실제 지연 구간을 찾은 비율을 표로 만드세요.','Compare false alarms and the fraction of delayed windows found with global versus per-ID thresholds.'],
  paper:{title:'CANdid - An Open-Access Annotated Dataset of Vehicle CAN Bus Traffic',credit:'Howson et al. · VehicleSec 2025',url:'https://www.usenix.org/conference/vehiclesec25/presentation/howson'}
 },
 {
  id:'flow',group:'network',hours:6,stack:'pandas · scikit-learn',tags:['defense','traffic'],
  focus:/\b(?:leakage|timestamps?|temporal|data ?sets?)\b/i,
  pattern:/\b(?:intrusion detection|network anomal\w*|flow[- ]based detection|network traffic|DDoS|Kitsune:)\b|침입 탐지|트래픽 분석/i,
  title:['침입 탐지 점수의 시간 누수 점검','A time-leakage check for intrusion detection'],
  brief:['네트워크 이상 탐지 점수가 수집 시각이나 데이터 분할 방식에 지나치게 의존하는지 확인하세요.','Check whether a network anomaly detector relies on timestamps or on how the data is split.'],
  start:['시간대별로 이상 비율이 달라지는 가상 흐름 로그를 만드세요. 무작위 분할과 시간순 분할에서 같은 분류기를 시험하세요.','Generate synthetic flow logs with changing anomaly rates. Evaluate one classifier with random and chronological splits.'],
  check:['두 분할에서 시각 열을 넣고 뺀 총 네 조건의 F1과 오경보율을 한 표에 기록하세요.','Tabulate F1 and false-positive rate for all four combinations of split type and timestamp inclusion.'],
  paper:arxiv('1802.09089','Kitsune: An Ensemble of Autoencoders for Online Network Intrusion Detection','Mirsky et al. · 2018')
 },
 {
  id:'dns',group:'network',hours:3,stack:'JavaScript · SVG',tags:['protocol'],
  focus:/\b(?:performance|latency|cache|resolution)\b/i,
  pattern:/\b(?:DNS|DoH|DoT|domain name system|encrypted DNS|TLS handshake)\b|이름 해석/i,
  title:['DNS 응답 시간 분해기','A DNS latency visualizer'],
  brief:['캐시와 연결 재사용이 DNS 조회 대기 시간에 미치는 영향을 워터폴 차트로 그리세요.','Draw a waterfall chart showing the effects of caching and connection reuse on DNS latency.'],
  start:['가상 조회 100건에 캐시 여부, 연결 준비 시간, 질의 시간을 넣으세요. 새 연결과 기존 연결의 비용을 구분하세요.','Give 100 mock lookups cache flags, connection setup times and query times. Separate fresh and reused connections.'],
  check:['캐시 적중률을 바꾸며 전체 지연의 중앙값과 95백분위수를 비교하고 가정한 시간을 적으세요.','Vary the cache hit rate, report median and 95th percentile latency and document the timing assumptions.'],
  paper:arxiv('1907.08089','Comparing the Effects of DNS, DoT, and DoH on Web Performance','Hounsel et al. · 2019')
 },
 {
  id:'routing',group:'network',hours:4,stack:'Python · NetworkX',tags:['routing','wireless'],
  pattern:/\b(?:wireless routing|mesh networks?|packet loss|link quality|multi[- ]hop wireless|wireless (?:paths?|networks?))\b|무선 네트워크/i,
  title:['짧은 경로와 안정적인 경로 비교하기','Fewest hops or fewest transmissions?'],
  brief:['가상의 무선망에서 한 번 더 거쳐 가는 편이 오히려 전송 횟수를 줄이는 조건을 찾으세요.','Find when taking an extra hop in a synthetic wireless network reduces total transmissions.'],
  start:['노드 6개를 연결하고 각 링크에 양방향 전달 확률을 넣으세요. 최소 홉 경로와 기대 전송 횟수(ETX) 합이 최소인 경로를 구하세요.','Connect six nodes and assign delivery probabilities in both directions. Compare minimum hops with minimum summed expected transmission count (ETX).'],
  check:['한 링크의 손실률을 바꾸며 선택 경로가 달라지는 지점과 모의 전송 횟수를 그리세요.','Sweep the loss rate of one link and plot route changes and simulated transmission counts.'],
  paper:{title:'A High-Throughput Path Metric for Multi-Hop Wireless Routing',credit:'De Couto et al. · MobiCom 2003 · PDF',url:'https://pdos.csail.mit.edu/papers/grid:mobicom03/paper.pdf'}
 },
 {
  id:'redaction',group:'network',hours:3,stack:'Python · pytest',tags:['privacy'],
  pattern:/\b(?:text anonymi[sz]ation|de[- ]?identification|data anonymi[sz]ation|PII|personal information|redaction|sensitive data)\b|비식별|개인정보/i,
  title:['공유 전 로그 마스킹 검사기','A pre-share log redaction checker'],
  brief:['진단 로그에서 개인정보는 가리되 장애 분석에 필요한 오류 코드가 남는지 검사하세요.','Check that log redaction hides personal data without erasing diagnostic error codes.'],
  start:['가짜 이메일과 문의 번호를 섞은 로그 30줄을 만들고 가려야 하는 범위를 표시하세요. 규칙 기반 마스킹 결과와 비교하세요.','Write 30 synthetic log lines with fictitious emails and ticket numbers. Label sensitive spans and compare them with rule-based masks.'],
  check:['남은 민감 정보의 개수와 불필요하게 가려진 오류 코드의 비율을 분리해 기록하세요.','Record leaked sensitive spans and the fraction of error codes masked unnecessarily as separate metrics.'],
  paper:arxiv('2202.00443','The Text Anonymization Benchmark (TAB): A Dedicated Corpus and Evaluation Framework for Text Anonymization','Pilán et al. · 2022')
 },
 {
  id:'paper-map',group:'ai',hours:5,stack:'Python · Sentence Transformers',tags:[],
  pattern:/\b(?:sentence embeddings?|semantic search|document clustering|sentence-bert|text embeddings?)\b|문장 임베딩/i,
  title:['내 관심사로 만드는 논문 지도','A personal research map'],
  brief:['관심 있는 글 한 편에서 출발해 키워드가 달라도 비슷한 논문을 찾아 연결하세요.','Start from one favorite article and link papers with similar meaning even when their keywords differ.'],
  start:['북마크 백업이나 Watch에서 제목 20개를 골라 로컬에서 벡터로 바꾸세요. 기준 글과 가까운 세 편을 선으로 연결하세요.','Pick 20 titles from a bookmark backup or Watch and embed them locally. Draw edges to the three titles closest to your seed article.'],
  check:['기준 글 다섯 편에서 단어 일치와 문장 임베딩으로 찾은 이웃을 비교하고 직접 평가한 관련 편수를 세세요.','Compare word overlap with sentence embeddings on five seeds. Count neighbors you judge relevant for each method.'],
  paper:arxiv('1908.10084','Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks','Reimers & Gurevych · 2019')
 }
];

function uniqueEntries(entries){
 const seen=new Set();
 return entries.filter(entry=>{
  const keys=paperKeys(entry);
  const duplicate=keys.some(key=>seen.has(key));
  for(const key of keys)seen.add(key);
  return !duplicate;
 });
}

export function byTrend(left,right){
 return right.recent.length-left.recent.length||(right.recent[0]?.date||'').localeCompare(left.recent[0]?.date||'')||left.idea.id.localeCompare(right.idea.id);
}

function titleMatch(idea,title){
 if(!idea.pattern.test(title))return 0;
 return idea.focus?.test(title)?4:3;
}

function isReference(idea,entry){
 const keys=paperKeys(entry);
 return entry.url===idea.paper.url||paperKeys(idea.paper).some(key=>keys.includes(key));
}

function matchingPapers(idea,recent){
 const related=recent.filter(item=>titleMatch(idea,item.title)&&!isReference(idea,item));
 return related.sort((left,right)=>titleMatch(idea,right.title)-titleMatch(idea,left.title));
}

export function rankProjects(saved,catalog,now=Date.now()){
 const today=new Date(now).toISOString().slice(0,10);
 const since=new Date(now-29*86400000).toISOString().slice(0,10);
 const recent=uniqueEntries(filterUnified(catalog,{kind:'papers'})
  .filter(item=>item.date>=since&&item.date<=today&&item.url?.startsWith('https://'))
  .sort((left,right)=>right.date.localeCompare(left.date)));
 const ranked=ideas.map(idea=>({idea,sources:[],score:0,recent:matchingPapers(idea,recent)}));
 for(const entry of uniqueEntries(saved.filter(item=>item.title))){
  const tags=new Set([...entry.tags,...aiPaperTags(entry.title)]);
  const matches=ranked.map(({idea})=>{
   if(isReference(idea,entry))return 5;
   const titleScore=titleMatch(idea,entry.title);
   if(idea.id==='tool-gate'&&tags.has('agent-security'))return 4;
   if(titleScore)return titleScore;
   return idea.tags.some(tag=>tags.has(tag))?1:0;
  });
  const best=Math.max(...matches);
  ranked.forEach((row,index)=>{
   if(best?matches[index]!==best:row.idea.id!=='paper-map')return;
   row.sources.push({entry,weight:best});
   row.score+=best||0.5;
  });
 }
 for(const row of ranked)row.sources.sort((left,right)=>right.weight-left.weight);
 return ranked.sort((left,right)=>right.score-left.score||byTrend(left,right));
}
