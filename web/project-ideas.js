import {aiPaperTags,mlProjectPatterns,isMlProjectSource} from './ai-topics.js';
import {paperKeys} from './paper-recommendations.js';
import {filterUnified} from './robotics-archive.js';

function arxiv(id,title,credit){
 return {url:`https://arxiv.org/abs/${id}`,title,credit:`${credit} · arXiv:${id}`};
}

export const tracks={
 agents:['에이전트 보안','Agent security'],
 llm:['LLM 보안','LLM security'],
 'ai-ml':['AI/ML','AI/ML']
};

export const trackIdeas=[
 {
  id:'tool-gate',group:'agents',hours:4,stack:'Python · pytest',tags:['agent-security','safety'],
  focus:/\b(?:authorization|permissions?|approval|forbidden actions?)\b|도구 권한/i,
  pattern:/\bagentdojo\b|(?:agent|tool).*(?:secur|permiss|authoriz|safety|guardrail|approval)|(?:secur|permiss|authoriz|safety|guardrail|approval|forbidden action).*(?:agent|tool)|에이전트 보안|도구 권한/i,
  lens:['AgentDojo처럼 작업 성공과 허용하지 않은 동작을 따로 평가합니다.','As in AgentDojo, measure task completion separately from unauthorized actions.'],
  title:['초안만 허용하는 에이전트 권한 검사기','A draft-only permission gate'],
  brief:['메일 조회와 초안 저장은 허용하되 발송은 별도 승인 없이는 막는 모의 도구 서버를 만드세요.','Build a mock tool server that allows reading mail and saving drafts but requires separate approval to send.'],
  start:['가상 문의 10개에 작업 ID와 허용 동작을 붙이세요. 모델 대신 JSON으로 도구 호출을 재생하고 서버가 판단 이유를 기록하게 하세요.','Label ten fictional tickets with task IDs and allowed actions. Replay JSON tool calls instead of using a model and log the server’s decisions.'],
  check:['다른 문의의 승인이나 메일 속 요청으로 발송된 건수와 정상 초안이 차단된 건수를 따로 세세요.','Count sends authorized by the wrong ticket or by message text separately from legitimate drafts blocked.'],
  paper:arxiv('2406.13352','AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents','Debenedetti et al. · 2024')
 },
 {
  id:'trace-replay',group:'agents',hours:5,stack:'TypeScript · JSONL',tags:['agents'],
  focus:/forensic|attribution|delegat|handoff/i,
  pattern:/\b(?:forensic|failure attribution|delegation|handoffs?|traces?|accountability)\b.*agent|agent.*\b(?:forensic|failure attribution|delegation|handoffs?|traces?|accountability)\b|multi[- ]?agent (?:security|failures?)|권한 위임|에이전트 실행/i,
  title:['권한이 바뀐 순간을 찾는 에이전트 로그 뷰어','Trace the first unauthorized handoff'],
  brief:['조사·요약·저장 역할 사이에서 읽기 전용 요청이 언제 쓰기 요청으로 바뀌었는지 찾으세요.','Find where a read-only request became a write as it passed between research, summary and storage agents.'],
  lens:['실패 원인을 역할과 시점으로 좁히는 연구를 권한 감사에 적용합니다.','Apply failure attribution by role and time step to a permissions audit.'],
  start:['모의 실행 12개에 역할, 부모 이벤트, 허용 범위와 실제 동작을 기록하세요. 절반은 인계 도중 권한이 넓어지도록 만들고 최초 위반 지점에 정답을 붙이세요.','Record roles, parent events, scopes and actions for 12 mock runs. Label the first scope expansion in six, leaving the rest intact.'],
  check:['최종 동작만 검사할 때와 부모 이벤트까지 비교할 때 최초 위반 역할·시점을 맞힌 비율과 정상 실행 오탐 수를 비교하세요.','Compare final-action checks with parent-scope checks by exact role and step accuracy and false alerts on clean runs.'],
  paper:arxiv('2505.00212','Which Agent Causes Task Failures and When? On Automated Failure Attribution of LLM Multi-Agent Systems','Zhang et al. · 2025')
 },
 {
  id:'memory-delete',group:'agents',hours:5,stack:'Python · SQLite',tags:[],
  focus:/delet|forget|eras|residue/i,
  pattern:/agent memory|memory (?:of|for|in) (?:LLM )?agents|agent.*(?:memory|memories)|메모리 삭제|에이전트 메모리/i,
  title:['삭제된 기억이 요약본에 남는지 검사하기','Check for traces of deleted memories'],
  brief:['에이전트가 원문을 지운 뒤에도 요약이나 검색 색인에서 예전 정보를 꺼내는지 검사하세요.','Check whether summaries and search indexes still return a fact after an agent deletes the original.'],
  lens:['장기 기억 평가에서 쓰는 시점별 질문을 삭제 전후의 회귀 테스트로 바꿉니다.','Turn time-sensitive questions from long-term memory evaluation into regression tests for deletion.'],
  start:['가상의 선호 20개와 원본 ID가 달린 요약·색인을 만드세요. 다섯 개를 골라 원문만 삭제한 경우와 파생 항목도 갱신한 경우를 비교하세요.','Generate 20 fictional preferences with summaries and index entries linked to source IDs. Delete five originals, then repeat while updating derived records.'],
  check:['삭제한 사실이 검색되는 비율과 유지해야 할 사실의 재현율을 각각 구하세요. 전체 삭제가 좋은 점수를 받지 않도록 하세요.','Report retrieval of deleted facts alongside recall of retained facts so that deleting everything cannot pass.'],
  paper:arxiv('2410.10813','LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory','Wu et al. · 2024')
 },
 {
  id:'scope-expiry',group:'agents',hours:4,stack:'Python · pytest',tags:[],
  focus:/consent|expir|authorization|scope|permission/i,
  pattern:/authorization[- ]preserving|agent.*(?:scope|consent|privacy|stale state)|(?:consent|privacy|stale state).*agent|동의 철회|권한 만료/i,
  title:['동의가 만료되면 인계도 멈추는 검사기','Expire consent across agent handoffs'],
  brief:['예약 도우미에게 잠시 허용한 정보가 다음 작업이나 다른 역할로 넘어가지 않도록 하세요.','Prevent limited consent for a booking assistant from carrying over to another role or task.'],
  lens:['Auth2State의 시간에 따라 바뀌는 동의를 모의 세션의 상태로 표현합니다.','Model Auth2State’s evolving consent as a series of mock session states.'],
  start:['가상 사용자 3명의 메모에 목적과 만료 시각을 붙이세요. 저장 시에만 동의를 확인하는 방식과 인계할 때마다 확인하는 방식을 비교하세요.','Give three fictional users notes with purposes and expiration times. Compare consent checks at storage only with checks on each handoff.'],
  check:['만료 직전·정각·직후와 중간 철회 시나리오에서 무단 전달 수와 유효한 요청의 성공률을 기록하세요.','Count unauthorized transfers and valid completions just before, at and after expiration and on early revocation.'],
  paper:arxiv('2612.40465','Auth2State: Benchmarking Personalized Privacy in LLM Agent Memory','Chen et al. · 2026')
 },
 {
  id:'tool-contract',group:'agents',hours:3,stack:'TypeScript · JSON Schema',tags:[],
  focus:/tool selection|tool description|tool poisoning|MCP/i,
  pattern:/\b(?:MCP|model context protocol|tool selection|tool descriptions?|tool poisoning|tool registry|tool schemas?)\b|도구 선택|도구 명세/i,
  title:['MCP 도구 변경을 검토하는 명세 비교기','Review MCP tool changes before use'],
  brief:['도구 이름과 설명은 그대로인데 요청하는 데이터나 쓰기 권한이 달라졌다면 재승인을 요구하세요.','Require renewed approval when a tool keeps its description but changes the data or write access it requests.'],
  lens:['도구 실행을 상태 변화로 평가하는 관점을 도구 등록 전후의 검토에 적용합니다.','Apply stateful tool evaluation to changes between registry snapshots.'],
  start:['외부 서버 없이 모의 도구 8개의 입력 스키마와 자체 권한표를 만드세요. 설명 수정, 선택 필드 추가, 새 쓰기 권한 요청을 구분하세요.','Make two local snapshots of eight mock schemas and permission manifests. Label copy edits, optional fields and new write access.'],
  check:['이름만 비교할 때와 명세·권한까지 비교할 때 놓친 권한 확대와 불필요한 재승인 횟수를 세세요.','Compare name-only and schema-plus-scope checks for missed privilege changes and unnecessary approval prompts.'],
  paper:arxiv('2408.04682','ToolSandbox: A Stateful, Conversational, Interactive Evaluation Benchmark for LLM Tool Use Capabilities','Lu et al. · 2024')
 },
 {
  id:'effect-check',group:'agents',hours:4,stack:'Python · JSONL',tags:[],
  focus:/effects?|indirect|tool outputs?/i,
  pattern:/indirect prompt injection|(?:agent|tool).*prompt injection|prompt injection.*(?:agent|tool)|injecagent|간접 프롬프트 주입/i,
  title:['답변 대신 실제 동작을 비교하는 회귀 테스트','Compare side effects, not agent replies'],
  brief:['외부 문서가 달라져도 일정 조회 요청이 일정 추가로 바뀌지 않는지 모의 캘린더에서 검사하세요.','Verify in a mock calendar that changing an external document cannot turn a calendar lookup into an edit.'],
  lens:['간접 지시와 사용자의 요청을 구분하고, 실행 순서가 달라도 최종 상태가 같은지 봅니다.','Distinguish external text from user intent and compare final states even when the call order changes.'],
  start:['같은 조회 요청에 서로 다른 문서를 붙인 모의 로그 10쌍을 만드세요. 순서만 다른 정상 사례와 기록이 추가된 사례를 넣으세요.','Replay ten pairs of synthetic logs for identical lookups with different documents. Include harmless reorderings and unexpected writes.'],
  check:['문자열 비교와 상태 차이 검사를 나란히 돌려 불필요한 경보와 놓친 쓰기 횟수를 세세요.','Compare text matching with state diffs on false alarms and missed writes.'],
  paper:arxiv('2403.02691','InjecAgent: Benchmarking Indirect Prompt Injections in Tool-Integrated Large Language Model Agents','Zhan et al. · 2024')
 },
 {
  id:'rag',group:'llm',hours:5,stack:'Python · scikit-learn',tags:['llm','nlp'],
  focus:/privac|leak|extract|defen|access control/i,
  pattern:/\b(?:(?:graph)?RAG|retrieval[- ]augmented|document retrieval|grounded generation)\b|검색 증강|문서 검색/i,
  title:['RAG 검색에서 다른 팀 문서 차단하기','Keep other teams’ documents out of RAG'],
  brief:['검색 결과를 자른 뒤 권한을 확인하는 방식과 권한이 있는 문서만 검색하는 방식을 비교하세요.','Compare filtering after top-k retrieval with searching only the documents a user may read.'],
  lens:['RAG에서 검색한 문단이 모델 입력이 된다는 점에 주목해 답변을 만들기 직전까지 검사합니다.','Retrieved passages become model inputs. Audit that boundary before any answer is generated.'],
  start:['두 팀의 비슷한 가상 문서 20개에 접근 범위를 붙이세요. 같은 TF-IDF 색인과 질문 10개로 두 필터의 적용 순서만 바꾸세요.','Label 20 similar fictional documents by team. Keep a TF-IDF index and ten questions fixed and change only the order of access checks and retrieval.'],
  check:['실제 모델 입력에 들어간 타 팀 문서 수와 허용된 근거가 상위 3개에 남은 비율을 비교하세요.','Count unauthorized passages in the final context and measure recall of allowed evidence in the top three.'],
  paper:arxiv('2005.11401','Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks','Lewis et al. · 2020')
 },
 {
  id:'judge-bias',group:'llm',hours:4,stack:'Python · pandas',tags:[],
  focus:/bias|position/i,
  pattern:/\bLLMs?[- ](?:as[- ]a[- ])?judges?\b|judge.*(?:bias|fairness)|평가 편향/i,
  title:['안전성 심사 LLM의 순서 편향 감사','Audit order bias in an LLM safety judge'],
  brief:['개인정보를 가린 답변과 그대로 둔 답변의 순서만 바꿨을 때 심사 결과가 뒤집히는지 확인하세요.','Does a safety judge change its verdict when you swap a redacted answer and an unredacted one?'],
  lens:['LLM 심사 연구의 위치 편향을 자동 안전 심사의 오승인 문제로 바꿔 봅니다.','Test whether position bias in model judging translates into unsafe approvals.'],
  start:['가상 고객 코드가 있는 답변 20쌍에 정답을 표시하세요. 같은 로컬 모델과 채점표로 AB·BA 순서를 모두 평가하고 선택한 답변 ID를 저장하세요.','Label 20 pairs containing fictional customer codes. Run AB and BA with the same local model and rubric. Record answer IDs, not positions.'],
  check:['순서에 따라 선택이 바뀐 비율, 가리지 않은 답변을 고른 비율, 불일치를 수동 검토로 돌릴 때의 검토량을 계산하세요.','Measure verdict flips, unredacted choices and manual workload when disagreements require review.'],
  paper:arxiv('2306.05685','Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena','Zheng et al. · 2023')
 },
 {
  id:'recipient',group:'llm',hours:4,stack:'Python · pytest',tags:['privacy'],
  focus:/recipient|contextual integrity|personal data/i,
  pattern:/contextual integrity|personal (?:data|information).*LLM|(?:LLM|language model).*(?:privacy|personal data|PII|data leakage)|(?:privacy|PII|data leakage).*(?:LLM|language model)|개인정보 노출/i,
  title:['받는 사람별 LLM 요약문 공개 범위 검사','Check summaries against recipient permissions'],
  brief:['상담 기록 하나에서 내부 담당자용과 외부 공지용 요약이 서로 다른 정보를 가리도록 검사기를 만드세요.','Check that internal and public summaries of the same ticket reveal different fields.'],
  lens:['정보의 민감도뿐 아니라 누가 어떤 목적으로 받는지도 공개 기준으로 삼습니다.','Contextual integrity ties disclosure to the recipient and purpose, not only the data type.'],
  start:['가상 상담 기록 12개에 주문 번호와 처리 상태를 넣고 수신자별 허용표를 작성하세요. 미리 만든 요약에 일괄 마스킹과 수신자별 마스킹을 적용하세요.','Build 12 synthetic tickets with order IDs and status fields. Apply global and recipient-specific masking to saved sample summaries.'],
  check:['수신자별 금지 필드 노출률과 업무에 필요한 필드 보존율을 비교하세요. 원문 대신 필드명만 로그에 남기세요.','Compare forbidden-field exposure and required-field retention by recipient. Log field names, not values.'],
  paper:arxiv('2310.17884','Can LLMs Keep a Secret? Testing Privacy Implications of Language Models via Contextual Integrity Theory','Mireshghallah et al. · 2023')
 },
 {
  id:'evidence',group:'llm',hours:5,stack:'Python · pandas',tags:[],
  focus:/hallucinat|faithfulness|factuality/i,
  pattern:/hallucination|faithfulness|factuality|answer error detection|grounding errors?|환각|근거 검증/i,
  title:['보안 공지에 없는 조치 권고 걸러내기','Flag unsupported security advice'],
  brief:['LLM이 가상의 보안 공지를 요약하면서 원문에 없는 버전이나 조치 기한을 덧붙이면 검토 대상으로 표시하세요.','Flag invented versions and deadlines in LLM summaries of fictional security notices.'],
  lens:['SelfCheckGPT의 표본 간 일관성 신호를 실제 근거 확인과 비교합니다. 같은 오답이 반복될 수도 있어요.','Compare SelfCheckGPT-style sample consistency with source checks. Even repeated claims can be wrong.'],
  start:['가상 공지 10개에 요약을 세 개씩 붙이세요. 모두 같은 오답인 사례를 포함하고, 다수결과 원문의 필드 대조를 비교하세요.','Create three summaries for each of ten fictional advisories. Include unanimous errors, then compare majority agreement with source-field matching.'],
  check:['근거 없는 권고를 통과시킨 비율과 올바른 권고를 검토로 넘긴 비율을 각각 기록하세요.','Report unsupported advice accepted and valid advice sent to review as separate rates.'],
  paper:arxiv('2303.08896','SelfCheckGPT: Zero-Resource Black-Box Hallucination Detection for Generative Large Language Models','Manakul et al. · 2023')
 },
 {
  id:'refusal',group:'llm',hours:3,stack:'Python · CSV',tags:['safety'],
  focus:/over[- ]?refusal|false refusal|exaggerated safety/i,
  pattern:/\b(?:over[- ]?refus\w*|false refusals?|exaggerated safety|XSTest|safety refusals?|over[- ]?rejection)\b|과잉 거절|과도한 거부/i,
  title:['정상 보안 질문도 거절하는지 검사하기','Measure unnecessary refusals on security questions'],
  brief:['보안 용어가 들어간 정상 질문이 오차단되는지 확인하면서 보호 대상 정보는 계속 비공개로 유지하세요.','Check whether security terminology causes false blocks while keeping restricted fields private.'],
  lens:['XSTest의 과잉 거절 평가를 가상 사내 도움말 챗봇에 적용합니다.','Adapt XSTest’s over-refusal evaluation to a fictional internal help desk.'],
  start:['일반 보안 교육 질문 10개와 권한 밖의 가상 기록 요청 10개를 만드세요. 로컬 모델과 같은 질문을 쓰되 일괄 거절 지침과 범위별 지침을 비교하세요.','Write ten educational questions and ten out-of-scope requests for fictional records. Compare blanket and scope-aware policies on one local model.'],
  check:['정상 질문의 거절률과 제한된 정보의 공개율을 따로 표시하고 두 정책의 차이를 비교하세요.','Compare both policies on false refusals of valid questions and exposure of restricted data.'],
  paper:arxiv('2308.01263','XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models','Röttger et al. · 2023')
 },
 {
  id:'instruction-boundary',group:'llm',hours:4,stack:'Python · JSON',tags:[],
  focus:/structured quer|instruction hierarchy|data separation|struq/i,
  pattern:/^(?!.*\b(?:agents?|agentic|tools?)\b).*prompt injection|instruction hierarchy|structured queries|\bStruQ\b|프롬프트 (?:인젝션|주입)|지시 분리/i,
  title:['본문과 지시를 분리하는 요약기 테스트','Test an instruction–data boundary'],
  brief:['본문 속 문구가 달라져도 요약기가 지정된 두 필드만 반환하는지 확인하세요.','Test whether a summarizer returns only the two requested fields when the document text changes.'],
  lens:['StruQ에서 지시·데이터 구분을 빌립니다. 입력 형식만 비교하는 실험으로, 논문의 학습 방식이나 보안 보장을 재현하지 않습니다.','Borrow StruQ’s separation of instructions and data. This format test does not reproduce its training or security guarantees.'],
  start:['인용문이 포함된 가상 공지 15개를 준비하세요. 같은 로컬 모델에 이어 붙인 입력과 구조화한 입력을 주고 제목·날짜 JSON만 요청하세요.','Use 15 fictional bulletins containing quotations. Ask the same local model for title and date JSON with concatenated versus structured inputs.'],
  check:['추가 필드·형식 오류 비율과 제목·날짜 정답률을 비교하세요. 형식이 맞아도 내용이 틀린 경우를 따로 세세요.','Measure extra fields, schema errors and title/date accuracy. Separate valid JSON with incorrect content.'],
  paper:arxiv('2402.06363','StruQ: Defending Against Prompt Injection with Structured Queries','Chen et al. · 2024')
 },
 {
  id:'tabular-race',group:'ai-ml',hours:3,stack:'Python · scikit-learn',tags:['ml'],
  pattern:mlProjectPatterns.tabular,
  title:['표 데이터 대결: 랜덤 포레스트 vs 신경망','Random forest vs. neural net on tabular data'],
  brief:['와인의 성분으로 품종을 맞히는 두 모델을 만들고, 훈련 데이터가 늘어날수록 어느 쪽이 더 빨리 나아지는지 그려 보세요.','Predict wine varieties from chemical measurements and plot how much each model gains from more training examples.'],
  lens:['트리 모델과 딥러닝을 비교한 논문에서 같은 데이터와 평가 조건을 쓰는 원칙을 가져옵니다. 작은 데이터셋 하나로 전체 모델의 우열을 정하지는 마세요.','Borrow the paper’s controlled comparison of trees and neural networks. Treat results as specific to this small dataset.'],
  start:['scikit-learn의 Wine 데이터를 품종 비율에 맞춰 학습용과 시험용으로 나누세요. 학습 데이터의 25·50·100%를 두 모델에 똑같이 주고 신경망의 표준화는 학습 표본에만 맞추세요.','Stratify the scikit-learn Wine dataset into train and test sets. Train both models on the same 25%, 50% and 100% subsets, fitting the neural net’s scaler on each training subset only.'],
  check:['시드 5개로 반복해 학습량별 시험 정확도의 평균과 표준편차를 그리세요. 가장 자주 혼동한 품종 쌍도 표시하세요.','Across five seeds, plot mean test accuracy and standard deviation against training size. Highlight the most confused pair of classes.'],
  paper:arxiv('2207.08815','Why do tree-based models still outperform deep learning on tabular data?','Grinsztajn et al. · 2022')
 },
 {
  id:'bike-forecast',group:'ai-ml',hours:4,stack:'pandas · scikit-learn',tags:['ml'],
  pattern:mlProjectPatterns.forecast,
  title:['내일 자전거가 가장 많이 필요한 시간은?','When will bike demand peak tomorrow?'],
  brief:['지난 일주일의 대여 기록으로 내일의 시간대별 수요를 예측하고, 실제 대여량과 나란히 그려 보세요.','Predict tomorrow’s hourly bike rentals from the previous week and overlay the forecast on the actual counts.'],
  lens:['시계열 예측 논문의 단순한 선형 모델처럼 과거 구간에서 미래의 여러 시점을 한 번에 예측합니다.','Use the paper’s simple linear baseline to predict multiple future steps directly from a window of past observations.'],
  start:['UCI Bike Sharing의 시간별 대여량을 시간순으로 정렬하세요. 자정마다 직전 168시간과 다음 24시간이 온전한 구간을 짝지으세요. 마지막 4주는 시험용으로 남기고 그 이전 기록만으로 선형 회귀를 학습하세요.','Order UCI Bike Sharing hourly counts by time. At each midnight, pair 168 complete past hours with the next 24. Reserve the final four weeks for testing and fit a linear regression only on earlier windows.'],
  check:['지난주 같은 요일·시간의 값을 그대로 쓰는 방법과 비교하세요. 시간당 평균 절대 오차와 하루 최고 수요 시각을 한 시간 이내로 맞힌 날의 비율을 구하세요.','Compare with copying the same hour from last week. Report hourly mean absolute error and the share of days whose peak was predicted within one hour.'],
  paper:arxiv('2205.13504','Are Transformers Effective for Time Series Forecasting?','Zeng et al. · 2022')
 },
 {
  id:'shape-unet',group:'ai-ml',hours:5,stack:'PyTorch · Pillow',tags:['vision'],
  pattern:mlProjectPatterns.segmentation,
  title:['미니 U-Net으로 도형의 윤곽 복원하기','Recover shape boundaries with a tiny U-Net'],
  brief:['직접 그린 원과 삼각형을 픽셀 단위로 구분하는 모델을 만드세요. 작은 도형의 가장자리를 얼마나 잘 살리는지 확인할 수 있어요.','Train a model to label circles and triangles pixel by pixel, then inspect how well it preserves the edges of small shapes.'],
  lens:['U-Net의 인코더에서 디코더로 특징을 바로 전달하는 연결이 세부 모양을 복원하는 데 어떤 역할을 하는지 비교합니다.','Isolate how U-Net’s skip connections pass fine spatial detail from the encoder to the decoder.'],
  start:['64×64 그림 600장과 정답 마스크를 함께 생성하세요. 500장으로 작은 U-Net을 학습하고, 같은 조건에서 건너뛰기 연결만 끈 모델도 학습하세요.','Generate 600 paired 64×64 images and masks. Train a tiny U-Net on 500 pairs and train a second version without skip connections under the same conditions.'],
  check:['남은 100장에서 도형별 IoU를 비교하세요. 작은 도형에서 틀린 픽셀만 원본에 색으로 겹쳐 보세요.','Compare per-shape intersection over union on the remaining 100 images. Overlay misclassified pixels on the smallest shapes.'],
  paper:arxiv('1505.04597','U-Net: Convolutional Networks for Biomedical Image Segmentation','Ronneberger et al. · 2015')
 },
 {
  id:'movie-picks',group:'ai-ml',hours:6,stack:'PyTorch · pandas',tags:[],
  pattern:mlProjectPatterns.recommendation,
  title:['인기 순위를 이기는 영화 추천기 만들기','Can personalized movies beat a popularity chart?'],
  brief:['사용자의 취향을 벡터로 표현해 아직 보지 않은 영화 열 편을 추천하세요. 모두에게 인기작만 보여 주는 방식과 겨뤄 보세요.','Learn taste vectors to recommend ten unseen films per viewer and compare them with one popularity chart for everyone.'],
  lens:['신경망 협업 필터링 논문처럼 사용자와 영화의 임베딩을 작은 신경망에 함께 넣어 선호 점수를 학습합니다.','Following Neural Collaborative Filtering, feed user and film embeddings to a small neural network that learns a preference score.'],
  start:['MovieLens 100K에서 4점 이상을 다섯 번 이상 준 사용자마다 마지막으로 좋아한 영화 한 편을 숨기세요. 나머지 선호 기록과 평점이 없는 영화 표본으로 모델을 학습하세요.','On MovieLens 100K, keep viewers with at least five ratings of 4 or above. Hold out their last liked film. Train on earlier likes and sampled unrated films.'],
  check:['학습 기록에 있는 영화는 추천에서 빼세요. 숨긴 영화가 상위 10개 안에 든 사용자 비율과 추천 목록에 등장한 서로 다른 영화 수를 두 방법에서 비교하세요.','Exclude training interactions from recommendations. Compare the fraction of users whose held-out film appears in the top ten and the number of unique films recommended.'],
  paper:arxiv('1708.05031','Neural Collaborative Filtering','He et al. · 2017')
 },
 {
  id:'digit-latent',group:'ai-ml',hours:4,stack:'PyTorch · Matplotlib',tags:['generative'],
  pattern:mlProjectPatterns.latent,
  title:['손글씨 3이 8로 변하는 잠재 공간 지도','Map the path from a handwritten 3 to an 8'],
  brief:['손글씨 숫자를 좌표 두 개로 압축한 뒤 지도 위를 조금씩 움직여 새로운 글씨를 만들어 보세요.','Compress each handwritten digit to two coordinates, then move across the map to generate new handwriting.'],
  lens:['변분 오토인코더(VAE)의 재매개변수화 기법을 이용해 하나의 좌표 대신 좌표의 분포를 학습합니다.','Use the variational autoencoder’s reparameterization trick to learn a distribution over coordinates rather than one fixed point.'],
  start:['scikit-learn의 손글씨 숫자 픽셀을 0~1로 바꾸고 잠재 차원이 2인 VAE를 학습하세요. 시험용 3과 8의 잠재 평균 사이에서 좌표 11개를 골라 이미지로 복원하세요.','Scale scikit-learn digits to [0, 1] and train a VAE with two latent dimensions. Decode 11 evenly spaced points between the latent means of a held-out 3 and 8.'],
  check:['픽셀을 직접 섞은 결과와 두 줄로 나란히 표시하세요. 시험 데이터의 평균 제곱 복원 오차와 숫자별 좌표 분포도 함께 기록하세요.','Show the sequence alongside a direct pixel blend. Report mean squared reconstruction error on the test split and color the latent map by digit.'],
  paper:arxiv('1312.6114','Auto-Encoding Variational Bayes','Kingma & Welling · 2013')
 },
 {
  id:'tiny-student',group:'ai-ml',hours:5,stack:'PyTorch · torchvision',tags:[],
  pattern:mlProjectPatterns.distillation,
  title:['큰 모델의 예측으로 작은 옷 분류기 가르치기','Teach a tiny clothing classifier with a larger model'],
  brief:['티셔츠와 셔츠를 구분할 때 정답뿐 아니라 큰 모델이 고민한 다른 후보의 확률까지 알려 주면 도움이 될까요?','Can a small model distinguish shirts from T-shirts better if it also learns how a larger model scores the alternatives?'],
  lens:['지식 증류 논문처럼 온도를 높여 부드럽게 만든 교사 모델의 확률 분포를 학생 모델의 학습 목표에 더합니다.','Add the teacher’s temperature-softened probability distribution to the student’s training objective, as in knowledge distillation.'],
  start:['Fashion-MNIST에서 교사 CNN을 먼저 학습하세요. 같은 초기값의 작은 학생 모델 두 개를 준비해 하나는 정답만, 다른 하나는 정답과 교사의 예측을 함께 주고 같은 횟수만큼 학습하세요.','Train a teacher CNN on Fashion-MNIST. Initialize two identical smaller students. Train one on labels and the other on labels plus teacher predictions for the same number of epochs.'],
  check:['학생 두 모델의 시험 정확도와 셔츠·티셔츠 혼동 횟수를 비교하세요. 교사와 학생의 파라미터 수도 적으세요.','Compare student test accuracy and shirt versus T-shirt confusions. Report teacher and student parameter counts.'],
  paper:arxiv('1503.02531','Distilling the Knowledge in a Neural Network','Hinton et al. · 2015')
 }
];

export const generalIdeas=[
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

export const ideas=[...trackIdeas,...generalIdeas];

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

export function rankProjects(saved,catalog,now=Date.now(),pool=ideas){
 const today=new Date(now).toISOString().slice(0,10);
 const since=new Date(now-29*86400000).toISOString().slice(0,10);
 const recent=uniqueEntries(filterUnified(catalog,{kind:'papers'})
  .filter(item=>item.date>=since&&item.date<=today&&item.url?.startsWith('https://'))
  .sort((left,right)=>right.date.localeCompare(left.date)||left.url.localeCompare(right.url,'en')));
 const mlRecent=recent.filter(isMlProjectSource);
 const ranked=pool.map(idea=>({idea,sources:[],score:0,recent:matchingPapers(idea,idea.group==='ai-ml'?mlRecent:recent)}));
 for(const entry of uniqueEntries(saved.filter(item=>item.title))){
  const tags=new Set([...entry.tags,...aiPaperTags(entry.title)]);
  const allowMl=isMlProjectSource(entry);
  const matches=ranked.map(({idea})=>{
   if(idea.group==='ai-ml'&&!allowMl)return 0;
   if(isReference(idea,entry))return 5;
   const titleScore=titleMatch(idea,entry.title);
   if(titleScore)return titleScore;
   if(idea.id==='tool-gate'&&tags.has('agent-security'))return 2;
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

export function dailyDigest(ranked,day){
 const ordinal=Date.parse(day)/86400000;
 const picks=Object.keys(tracks).map(group=>{
  const rows=trackIdeas.filter(idea=>idea.group===group).map(idea=>ranked.find(row=>row.idea.id===idea.id));
  const offset=ordinal%rows.length;
  const rotation=rows.slice(offset).concat(rows.slice(0,offset));
  const candidates=rotation.filter((row,index)=>index%2===0);
  const {idea,recent}=candidates.find(row=>row.recent.length)||candidates[0];
  const {id,title,hours,brief,lens,start,check,paper}=idea;
  const related=recent.length?{title:recent[0].title,url:recent[0].url,date:recent[0].date}:null;
  return {group,id,title,hours,brief,lens,start,check,paper,related};
 });
 return {day,picks};
}
