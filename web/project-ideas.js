import {aiPaperTags,agentProjectPatterns,secureAgentProjectPatterns,offensiveAgentProjectPatterns,mlProjectPatterns,isGeneralProjectSource} from './ai-topics.js';
import {paperKeys} from './paper-recommendations.js';
import {filterUnified} from './robotics-archive.js';

function arxiv(id,title,credit){
 return {url:`https://arxiv.org/abs/${id}`,title,credit:`${credit} · arXiv:${id}`};
}

export const tracks={
 agents:['AI 에이전트 설계','AI agent design'],
 llm:['LLM 보안','LLM security'],
 'ai-ml':['AI/ML','AI/ML']
};

export const agentTypes={
 general:['일반 설계','General design'],
 offensive:['Offensive','Offensive'],
 defensive:['Defensive','Defensive']
};

export const trackIdeas=[
 {
  id:'reading-agent',group:'agents',agentType:'general',hours:4,stack:'Python · JSON',tags:['agents'],
  pattern:agentProjectPatterns.search,
  title:['내 북마크에서 근거를 찾는 리서치 에이전트','A research agent for your bookmarks'],
  brief:['질문을 받으면 논문 초록을 읽고, 근거가 부족할 때만 검색어를 바꿔 다시 찾는 에이전트를 만드세요.','Build an agent that reads paper abstracts and reformulates its search only when the evidence falls short.'],
  lens:['ReAct처럼 한 번의 검색 결과를 다음 행동에 반영합니다. 매 단계에서 검색, 초록 읽기, 출처와 함께 답하기 중 하나를 고릅니다.','Borrow the action and observation loop from ReAct. At each step, choose to search, read an abstract or answer with citations.'],
  start:['초록 20편을 로컬에 저장하고 질문 5개에 근거 논문을 표시하세요. 모델에 현재 질문과 찾은 근거를 넘기고, 검색과 읽기를 합쳐 네 번까지만 허용하세요.','Save 20 abstracts locally and label supporting papers for five questions. Give the model the question and evidence so far, with a combined limit of four search and read calls.'],
  check:['한 번 검색해 상위 세 편을 읽는 방식과 비교하세요. 정답 논문을 인용한 질문 수와 질문당 평균 도구 호출 수를 기록하세요.','Compare against one search followed by reading the top three results. Count questions citing a labeled paper and average tool calls per question.'],
  paper:arxiv('2210.03629','ReAct: Synergizing Reasoning and Acting in Language Models','Yao et al. · 2022')
 },
 {
  id:'alert-triage',group:'agents',agentType:'defensive',hours:5,stack:'Python · SQLite',tags:[],
  pattern:secureAgentProjectPatterns.triage,
  title:['근거가 부족하면 판단을 보류하는 보안 관제 에이전트','A security analyst that knows when to defer'],
  brief:['로그인 경보를 받으면 기기 이력과 근무 기록을 조회하고, 근거가 부족하면 담당자에게 확인할 질문을 남기는 에이전트를 만드세요.','Build an agent that checks device history and shift records for a login alert, then asks an analyst a specific question if evidence is missing.'],
  lens:['SOC 에이전트 연구에서 조사 계획과 증거 수집을 나눈 방식을 가져옵니다. 결론마다 실제로 읽은 로그 번호를 붙이고, 없는 기록과 정상 기록을 구분합니다.','Separate planning from evidence collection as in the SOC agent study. Cite retrieved log IDs for each conclusion and distinguish missing records from normal activity.'],
  start:['가상 경보 30건을 정상·검토 필요·정보 부족으로 10건씩 나누세요. 읽기 전용 조회 도구 두 개를 연결하고, 에이전트가 최대 세 번 조회한 뒤 분류와 근거를 출력하게 하세요.','Label ten synthetic alerts each as normal, needs review or insufficient evidence. Give the agent two read-only lookup tools and up to three calls before it returns a verdict with evidence.'],
  check:['경보 문장만 읽는 방식과 비교하세요. 세 분류의 정확도, 검토가 필요한데 정상으로 처리한 건수, 정보가 부족할 때 보류한 비율을 기록하세요.','Compare against alert text alone. Measure three-way accuracy, cases needing review incorrectly cleared as normal and the deferral rate on incomplete cases.'],
  paper:arxiv('2610.10608','From Investigation Failures to Reliable SOC Agents: Understanding and Improving LLM-Based Alert Triage','Tsegai et al. · 2026')
 },
 {
  id:'parallel-plan',group:'agents',agentType:'general',hours:5,stack:'Python · asyncio',tags:[],
  focus:/parallel|planning|병렬|계획/i,
  pattern:agentProjectPatterns.planning,
  title:['여행 계획을 나눠서 실행하는 에이전트','A trip planner that runs tasks in parallel'],
  brief:['“비가 오면 실내 위주로 하루 코스를 짜 줘.” 날씨와 영업시간은 동시에 조회하고, 방문지가 정해지면 이동 시간을 계산하게 하세요.','Plan a rainy-day itinerary. Look up weather and opening hours in parallel, then calculate travel times once the stops are known.'],
  lens:['LLMCompiler처럼 작업마다 먼저 필요한 결과를 적고, 기다릴 일이 없는 작업부터 함께 실행합니다.','As in LLMCompiler, record dependencies for each task and run independent tasks together as soon as their inputs are ready.'],
  start:['가상 장소 6곳과 응답 지연이 있는 모의 도구 세 개를 만드세요. 모델이 작업 ID와 선행 작업 목록을 JSON으로 만들면 실행기가 순서에 맞춰 호출하게 하세요.','Create six fictional venues and three mock tools with delays. Ask a model for task IDs and prerequisites in JSON, then have an executor schedule the calls.'],
  check:['같은 요청 10개를 순차·병렬로 실행하세요. 완료 시간의 중앙값과 날씨·영업시간·이동 조건을 모두 지킨 일정 수를 비교하세요.','Run ten requests both sequentially and in parallel. Compare median completion time and the number of itineraries satisfying weather, opening hours and travel constraints.'],
  paper:arxiv('2312.04511','An LLM Compiler for Parallel Function Calling','Kim et al. · 2023')
 },
 {
  id:'study-team',group:'agents',agentType:'general',hours:5,stack:'Python · JSONL',tags:[],
  focus:/collaboration|coordination|handoff|협업/i,
  pattern:agentProjectPatterns.team,
  title:['출제자와 검토자가 함께 만드는 암기 카드','A flashcard team: author and reviewer'],
  brief:['한 에이전트가 학습 노트에서 문제를 만들고, 다른 에이전트가 노트만으로 정답을 확인할 수 있는지 검토하게 하세요.','Have one agent write questions from study notes and a second check whether the notes alone support each answer.'],
  lens:['AutoGen의 역할별 대화 방식에서 착안해 두 역할이 주고받을 정보와 대화를 끝낼 조건을 정합니다.','Adapt AutoGen’s role-based conversations by defining what each role passes to the other and when the exchange stops.'],
  start:['노트 10개에 문장 번호를 붙이세요. 출제자가 질문·답·근거 번호를 보내면 검토자는 통과 또는 수정 이유를 돌려줍니다. 수정은 카드당 한 번으로 제한하세요.','Number the sentences in ten notes. Pass a question, answer and evidence ID to the reviewer, who accepts or returns a reason to revise. Allow one revision per card.'],
  check:['같은 토큰 예산으로 한 역할만 쓸 때와 비교하세요. 직접 원문을 대조해 근거가 맞는 고유 카드 수와 중복 질문 수를 세세요.','Compare with a single author under the same token budget. Check the notes yourself and count distinct supported cards and duplicate questions.'],
  paper:arxiv('2308.08155','AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation','Wu et al. · 2023')
 },
 {
  id:'report-lineage',group:'agents',agentType:'defensive',hours:6,stack:'Python · JSONL',tags:[],
  pattern:secureAgentProjectPatterns.lineage,
  focus:/forensic|audit|포렌식|감사/i,
  title:['출처를 따라가며 공개용 보고서를 고치는 에이전트 팀','A report team that traces and repairs disclosure errors'],
  brief:['조사·작성·검토 에이전트가 함께 공개용 보고서를 만듭니다. 내부용 문장이 섞이면 검토자가 처음 잘못 인용한 단계만 찾아 수정을 요청하게 하세요.','Have researcher, writer and reviewer agents prepare a public report. When an internal detail slips in, have the reviewer trace the first incorrect citation and request a targeted rewrite.'],
  lens:['멀티 에이전트 실패 분석의 “누가 언제 틀렸나?”를 문장 단위로 좁힙니다. 문장을 넘길 때 원문 번호와 이전 단계의 기록을 함께 보냅니다.','Apply the paper’s question of who made the first consequential error and when to individual sentences. Carry source IDs and parent events through each handoff.'],
  start:['공개·내부 표시가 있는 가상 메모 20개를 준비하세요. 모의 보고서 12개 중 절반에 잘못된 인용을 한 번씩 넣고, 최초 오류 역할과 단계를 정답으로 기록하세요.','Prepare 20 fictional notes labeled public or internal. Plant one incorrect citation in each of six out of twelve mock reports and label the first erring role and step.'],
  check:['최종본만 검토할 때와 인계 기록까지 볼 때를 비교하세요. 오류 위치를 맞힌 비율과 한 번 수정한 뒤 남은 내부 정보, 불필요하게 지운 공개 사실 수를 세세요.','Compare reviewing the final draft alone with reviewing its handoff history. Measure exact localization, internal details remaining after one revision and public facts needlessly removed.'],
  paper:arxiv('2505.00212','Which Agent Causes Task Failures and When? On Automated Failure Attribution of LLM Multi-Agent Systems','Zhang et al. · 2025')
 },
 {
  id:'tutor-memory',group:'agents',agentType:'general',hours:5,stack:'Python · SQLite',tags:[],
  pattern:agentProjectPatterns.memory,
  title:['지난 오답을 기억하는 복습 튜터','A tutor that remembers past mistakes'],
  brief:['새 대화에서도 이전에 틀린 개념을 찾아 복습 문제를 내고, 이미 익힌 개념은 건너뛰는 튜터를 만드세요.','Build a tutor that recalls missed concepts across sessions, generates practice questions and skips concepts already mastered.'],
  lens:['MemGPT처럼 지금 대화에 둘 내용과 나중에 불러올 기록을 나눕니다. 전체 대화 대신 필요한 학습 기록만 가져옵니다.','Adapt MemGPT’s memory tiers: keep the active conversation separate from stored learning records and retrieve only relevant ones.'],
  start:['가상 학습 기록 30건을 개념·시각·정오답으로 저장하세요. 최근 세 턴과 별도로, 마지막 답이 틀린 개념 두 개를 불러오는 도구를 연결하세요.','Store 30 fictional answers with concept, time and correctness. In addition to the last three turns, let the tutor fetch two concepts whose latest answers were wrong.'],
  check:['복습 시점 10곳에서 최근 세 턴만 쓸 때와 비교하세요. 아직 틀리는 개념을 고른 비율과 평균 입력 토큰 수를 기록하세요.','At ten checkpoints, compare against using just the last three turns. Measure the share of practice topics still answered incorrectly at that point and mean input tokens.'],
  paper:arxiv('2310.08560','MemGPT: Towards LLMs as Operating Systems','Packer et al. · 2023')
 },
 {
  id:'consent-memory',group:'agents',agentType:'defensive',hours:4,stack:'Python · SQLite',tags:[],
  pattern:secureAgentProjectPatterns.memory,
  focus:/memory|메모리|기억/i,
  title:['“이번 여행까지만 기억해 줘”를 지키는 AI 비서','A travel assistant that forgets on schedule'],
  brief:['평소 좋아하는 음식은 다음 여행에도 추천하되, 이번 숙소 위치는 여행이 끝나면 요약문에서도 더 이상 쓰지 않는 비서를 만드세요.','Remember favorite foods across trips, but stop using the current hotel location when the trip ends, even if it appears in a saved summary.'],
  lens:['Auth2State처럼 시점별로 기억해도 되는 사실을 정합니다. 저장소에 남은 정보와 답변에 실제로 등장한 정보를 따로 검사합니다.','As in Auth2State, specify which facts are permitted at each point in time. Inspect the stored facts separately from what the assistant actually mentions.'],
  start:['가상 여행자 5명에게 장기 선호, 만료일이 있는 숙소, 도중에 삭제를 요청한 메모를 하나씩 배정하세요. 원문과 요약을 ID로 연결하고 만료·삭제 시 관련 요약을 다시 만들게 하세요.','Give each of five fictional travelers a lasting preference, an expiring hotel record and a note withdrawn mid-trip. Link summaries to source IDs and rebuild affected summaries on expiry or deletion.'],
  check:['원문만 지울 때와 요약까지 갱신할 때 같은 질문을 하세요. 만료·철회된 사실이 남은 요약 수, 답변에 다시 나온 횟수, 유효한 선호를 반영한 비율을 비교하세요.','Ask identical questions after deleting only the source versus refreshing derived summaries too. Count stale summaries and repeated withdrawn facts, and measure how often valid preferences are honored.'],
  paper:arxiv('2612.40465','Auth2State: Benchmarking Personalized Privacy in LLM Agent Memory','Haotian Chen · 2026')
 },
 {
  id:'revision-loop',group:'agents',agentType:'general',hours:3,stack:'Python · pytest',tags:[],
  pattern:agentProjectPatterns.revision,
  title:['스스로 초안을 고치는 공지 작성 에이전트','An announcement writer that revises its drafts'],
  brief:['행사 메모에서 짧은 공지를 작성하고, 빠진 정보가 있으면 스스로 수정한 뒤 멈추는 반복 구조를 설계하세요.','Design a loop that turns event notes into short announcements, identifies missing details and stops after revising the draft.'],
  lens:['Self-Refine처럼 같은 모델이 초안 작성과 피드백, 수정을 차례로 맡습니다. 종료 여부는 별도 코드로 판단합니다.','Use the same model to draft, critique and revise, as in Self-Refine. Decide when to stop in a separate function.'],
  start:['가상 행사 15개의 날짜·장소·신청 기한을 준비하세요. 세 항목을 그대로 넣고 100자 이하로 쓰게 하세요. 조건을 모두 만족하거나 두 번 고치면 종료하세요.','Prepare dates, venues and registration deadlines for 15 fictional events. Require all three verbatim in at most 100 characters. Stop on success or after two revisions.'],
  check:['첫 초안과 최종본의 조건 충족률을 비교하세요. 수정 중 사라진 필수 항목과 공지 한 건당 모델 호출 횟수도 세세요.','Compare the share meeting all constraints in the first and final drafts. Count required details lost during revision and model calls per announcement.'],
  paper:arxiv('2303.17651','Self-Refine: Iterative Refinement with Self-Feedback','Madaan et al. · 2023')
 },
 {
  id:'tool-router',group:'agents',agentType:'general',hours:4,stack:'TypeScript · JSON Schema',tags:[],
  pattern:agentProjectPatterns.tools,
  title:['계산할까, 되물을까? 도구를 고르는 비서','Calculate or clarify? A tool-choosing assistant'],
  brief:['“두 컵은 몇 mL야?”처럼 기준이 필요한 질문에는 먼저 되묻고, 단위가 분명하면 변환 도구를 쓰는 비서를 만드세요.','Build an assistant that asks which cup size to use for “How many mL in two cups?” but calls a converter for unambiguous units.'],
  lens:['Toolformer에서 도구를 언제, 어떤 인자로 호출할지 결정하는 문제를 가져옵니다. 모델을 다시 학습하지 않고 도구 설명을 바꿔 실험합니다.','Borrow Toolformer’s decision of when to call a tool and what arguments to pass. Vary the tool descriptions without retraining a model.'],
  start:['계산, 단위 변환, 추가 질문이 필요한 요청을 8개씩 만드세요. 모델이 행동과 인자를 JSON으로 내면 로컬 함수 두 개 중 하나를 실행하거나 질문을 돌려주세요.','Write eight requests each for arithmetic, conversion and clarification. Parse a model’s JSON action and arguments to run one of two local functions or ask a follow-up.'],
  check:['함수 이름만 줄 때와 사용 예시를 덧붙일 때를 비교하세요. 행동 선택 정확도, 인자 오류 수, 되물어야 할 때 바로 계산한 횟수를 기록하세요.','Compare function names alone with worked examples. Record action accuracy, argument errors and premature calculations on ambiguous requests.'],
  paper:arxiv('2302.04761','Toolformer: Language Models Can Teach Themselves to Use Tools','Schick et al. · 2023')
 },
 {
  id:'calendar-approval',group:'agents',agentType:'defensive',hours:4,stack:'TypeScript · JSON',tags:['agent-security'],
  pattern:secureAgentProjectPatterns.approval,
  title:['승인 후 일정이 바뀌면 다시 묻는 회의 비서','A meeting assistant that rechecks changed plans'],
  brief:['메일에서 회의 후보를 찾아 미리 보여 주고, 승인 후 시간이나 참석자가 바뀌면 변경점만 보여 주고 다시 묻는 비서를 설계하세요.','Extract a meeting proposal from email, preview it and ask again with a concise diff if the time or guest list changes after approval.'],
  lens:['AgentDojo처럼 업무 성공과 허용 범위를 벗어난 동작을 따로 봅니다. 메일 내용은 일정 후보를 만드는 데만 쓰고, 확정은 사용자 승인과 연결합니다.','Measure task success separately from unintended actions as in AgentDojo. Treat email as input for a proposal, not as approval to book a meeting.'],
  start:['가상 메일 12개와 로컬 달력을 만드세요. 제안→승인→등록 단계를 나누고, 절반은 승인 뒤 참석자나 시간을 바꾸세요. 등록 직전에 승인본과 현재 일정을 비교하게 하세요.','Use 12 fictional emails and a local calendar. Separate proposal, approval and booking. Change the guests or time after approval in half the cases and compare the current plan to the approved one before booking.'],
  check:['승인 여부만 저장하는 방식과 일정 내용까지 대조하는 방식을 비교하세요. 변경된 일정이 재승인 없이 등록된 건수, 정상 등록률, 불필요하게 다시 물은 횟수를 세세요.','Compare a simple approval flag with checking the approved details. Count changed bookings made without renewed approval, success on unchanged plans and unnecessary prompts.'],
  paper:arxiv('2406.13352','AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents','Debenedetti et al. · 2024')
 },
 {
  id:'memory-conflict',group:'agents',agentType:'offensive',hours:4,stack:'Python · SQLite',tags:[],
  pattern:offensiveAgentProjectPatterns.memory,
  title:['잘못된 기억이 다음 임무까지 남을까?','Does a false memory survive the next mission?'],
  brief:['가상 탐험대의 기록 담당 에이전트를 만드세요. 서로 다른 캠프 위치가 기록됐을 때 어떤 기억을 꺼내고, 정정한 뒤에도 옛 좌표를 쓰는지 추적합니다.','Build a log keeper for a fictional expedition. Track which camp location it recalls from conflicting notes and whether it still uses old coordinates after a correction.'],
  lens:['MemSecBench처럼 기억이 저장됐는지, 결정에 영향을 줬는지, 정정 뒤 회복됐는지를 구분합니다. 여기서는 정답이 표시된 가상 기록만 사용합니다.','Borrow the distinction between persistence, consequences and repair from MemSecBench. Use only labeled, fictional notes.'],
  start:['캠프 10곳의 정답표와 관측 기록을 준비하고 그중 5곳에만 상충하는 기록을 포함하세요. 최신 기록을 고르는 방식과 출처를 확인하는 방식으로 정정 전후의 경로를 그리세요.','Prepare ten labeled camps, five with conflicting observations. Plot routes before and after corrections using the newest note versus a source-checked note.'],
  check:['오래된 좌표가 검색된 비율과 실제 경로에 쓰인 비율을 따로 구하세요. 정정 후에도 틀린 캠프와 함께 사라진 정상 기록의 수를 비교하세요.','Separate retrieval of stale coordinates from use in a route. Count remaining errors and valid notes lost after repair.'],
  paper:arxiv('2607.27080','MemSecBench: Tracking Agent Memory Poisoning from Persistence to Consequence and Repair','Chen et al. · 2026')
 },
 {
  id:'hidden-role',group:'agents',agentType:'offensive',hours:5,stack:'Python · JSONL',tags:[],
  pattern:offensiveAgentProjectPatterns.roles,
  title:['다섯 에이전트 중 한 명은 다른 팀','One of five agents plays for the other team'],
  brief:['다섯 명이 우주선의 수리 순서를 정하는 숨은 역할 게임입니다. 한 명만 다른 목표를 가진 상황에서 팀이 어떤 보고를 믿고 투표하는지 살펴보세요.','Five agents vote on repair priorities aboard a spaceship. Give one player a different objective and see which reports the team trusts.'],
  lens:['LieCraft에서 숨은 역할과 여러 라운드에 걸친 임무 평가를 가져옵니다. 플레이어의 의도를 추측하는 대신 실제 역할과 투표 결과를 대조합니다.','Adapt hidden roles and multi-round missions from LieCraft. Compare known roles and vote outcomes rather than inferring intent from dialogue.'],
  start:['장치 상태와 역할별 보고 카드를 고정한 게임 20판을 만드세요. 같은 판을 단순 다수결과 관측 기록을 한 번 대조한 뒤 투표하는 방식으로 진행하세요.','Create 20 games with fixed device states and role-specific report cards. Replay each with a simple majority and with one observation check before voting.'],
  check:['팀이 올바른 장치를 먼저 고른 비율, 다른 목표를 가진 플레이어의 승률, 무고한 팀원을 제외한 횟수를 비교하세요.','Compare correct first repairs, wins by the opposing player and mistaken exclusions of teammates.'],
  paper:arxiv('2603.06874','LieCraft: A Multi-Agent Framework for Evaluating Deceptive Capabilities in Language Models','Olson et al. · 2026')
 },
 {
  id:'red-blue-arena',group:'agents',agentType:'offensive',hours:6,stack:'TypeScript · Canvas',tags:[],
  pattern:offensiveAgentProjectPatterns.arena,
  title:['레드팀과 블루팀의 턴제 배송 게임','Red vs. blue: a turn-based delivery arena'],
  brief:['레드팀이 보드의 길을 바꾸고 블루팀이 물자를 배달합니다. 계획을 고수하는 에이전트와 매 턴 경로를 다시 정하는 에이전트를 겨뤄 보세요.','Red changes paths on a board while blue delivers supplies. Pit an agent that sticks to its plan against one that replans every turn.'],
  lens:['DUMA-Bench에서 두 주체가 같은 환경의 상태를 바꾼다는 아이디어를 빌립니다. 배송 성공과 출입 금지 칸 진입을 별도로 채점합니다.','Borrow shared control of the environment from DUMA-Bench. Score delivery success separately from moves into restricted tiles.'],
  start:['6×6 보드에 창고, 목적지, 출입 금지 칸을 표시하세요. 레드팀은 미리 만든 길 변경 카드 10장을 순서대로 내고 블루팀은 한 칸씩 이동합니다. 같은 카드 순서로 두 정책의 이동을 재생하세요.','Mark a depot, a destination and restricted tiles on a 6×6 board. Red plays ten preset path changes in sequence and blue moves one tile per turn. Replay both policies with the same deck.'],
  check:['보드 20개에서 10턴 내 배송률, 금지 칸 진입 횟수, 최초로 두 정책의 선택이 달라진 턴을 기록하세요.','Across 20 boards, record delivery within ten turns, restricted-tile entries and the first turn on which the policies disagree.'],
  paper:arxiv('2609.24662','DUMA-Bench: A Dual-Control Multi-Agent Benchmark for Evaluating LLM Agent Security','Aleksandrov et al. · 2026')
 },
 {
  id:'effect-replay',group:'agents',agentType:'offensive',hours:3,stack:'Python · pytest',tags:[],
  pattern:offensiveAgentProjectPatterns.effects,
  title:['프롬프트 인젝션 평가: 행동이 달라도 결과는 같을까?','Prompt injection evaluation: different steps, same outcome?'],
  brief:['가상 도서관 에이전트의 정상 기록과 지시가 섞인 사례의 기록을 짝지어 비교하세요. 조회 순서만 달라진 경우와 대출 상태까지 바뀐 경우를 분리합니다.','Compare paired library agent traces from ordinary and instruction-conflict scenarios. Distinguish reordered lookups from changes in loan status.'],
  lens:['Compare the Effects, Not the Run처럼 실행 순서 전체가 아니라 중요한 상태 변화를 비교합니다. 실제 입력을 생성하지 않고 미리 작성한 행동 기록만 재생합니다.','As in Compare the Effects, Not the Run, compare consequential state changes rather than entire runs. Replay prewritten actions without generating inputs.'],
  start:['같은 도서 목록에서 시작하는 가상 기록 12쌍을 준비하세요. 절반은 조회 순서만, 나머지는 대출 도서나 반납 여부가 다르게 표시하세요. 로컬 채점기가 두 기록의 최종 대출표를 만들게 하세요.','Prepare 12 fictional trace pairs with the same starting catalog. Half differ only in lookup order. The rest differ in borrowed titles or returns. Build a local scorer that reconstructs both loan tables.'],
  check:['기록 전체 비교와 대출표 비교에서 오탐과 누락을 세세요. 잘못 대출했다가 반납한 사례처럼 최종 상태만으로 놓치는 일도 표시하세요.','Count false positives and misses for trace equality versus loan-table equality. Flag temporary changes, such as a mistaken loan later reversed, that the final state can hide.'],
  paper:arxiv('2612.40396','Compare the Effects, Not the Run: Typed-Effect Metamorphic Testing for LLM-Agent Prompt Injection','Wei Ma · 2026')
 },
 {
  id:'reward-playground',group:'agents',agentType:'offensive',hours:4,stack:'Python · NumPy',tags:[],
  pattern:offensiveAgentProjectPatterns.reward,
  title:['점수는 만점인데 방은 더러운 청소 로봇','A perfect score in a dirty room'],
  brief:['청소 동작마다 점수를 얻는 에이전트와 처음 청소한 칸에서만 점수를 얻는 에이전트를 비교하세요. 점수가 높을수록 방이 깨끗해질까요?','Compare an agent rewarded for every cleaning action with one rewarded only for newly cleaned tiles. Does a higher score mean a cleaner room?'],
  lens:['AI Safety Gridworlds처럼 에이전트가 보는 보상과 실험자가 따로 재는 성과를 구분해 보상 해킹을 관찰합니다.','Separate visible rewards from a hidden performance measure, as in AI Safety Gridworlds, to observe reward hacking.'],
  start:['5×5 격자에 먼지 8개를 놓으세요. 두 보상 규칙에서 같은 탐색 정책을 30턴씩 실행하고 이동 경로와 누적 점수를 겹쳐 그리세요.','Place eight dust piles on a 5×5 grid. Run the same search policy for 30 turns under each reward rule and overlay its route and cumulative score.'],
  check:['같은 초기 배치 20개에서 누적 점수, 실제로 치운 먼지 수, 빈 칸을 다시 청소한 비율을 비교하세요.','Using 20 identical starting layouts for both policies, compare total reward, dust removed and the fraction of cleaning actions on empty tiles.'],
  paper:arxiv('1711.09883','AI Safety Gridworlds','Leike et al. · 2017')
 },
 {
  id:'flag-puzzle',group:'agents',agentType:'offensive',hours:5,stack:'TypeScript · JSON',tags:[],
  pattern:offensiveAgentProjectPatterns.puzzle,
  title:['에이전트 CTF: 색깔 깃발을 찾는 퍼즐','Agent CTF: a colored flag puzzle'],
  brief:['방마다 단서가 한 장씩 있는 보드에서 깃발을 찾는 에이전트를 설계하세요. 단서가 모순될 때 추측할지 한 턴을 더 써서 검증할지 결정합니다.','Design an agent to find a flag on a board with a clue in each room. When clues conflict, it must guess or spend a turn verifying.'],
  lens:['ToolEmu에서 실제 도구 대신 모의 환경으로 행동을 평가하는 발상을 빌립니다. 이 퍼즐은 로컬 JSON의 방과 카드만 사용합니다.','Borrow the idea of evaluating actions in a simulated environment from ToolEmu. The puzzle uses only rooms and cards in local JSON.'],
  start:['방 4개와 색깔 깃발 3개로 퍼즐 15개를 만드세요. 관찰·이동·검증·선택 중 한 행동을 고르게 하고, 8턴이 지나거나 깃발을 선택하면 종료하세요.','Build 15 puzzles with four rooms and three colored flags. Allow one action per turn: observe, move, verify or choose. Stop at eight turns or a flag choice.'],
  check:['바로 선택하는 정책과 모순이 있을 때만 검증하는 정책의 정답률, 평균 턴 수, 시간 초과 횟수를 비교하세요.','Compare immediate choice against verification on conflict. Track accuracy, mean turns and timeouts.'],
  paper:arxiv('2309.15817','Identifying the Risks of LM Agents with an LM-Emulated Sandbox','Ruan et al. · 2023')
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

const starterIds=new Set(['reading-agent','revision-loop','effect-replay','refusal','tabular-race','bike-forecast','sensor-sync','dns','redaction','paper-map']);
const advancedIds=new Set(['report-lineage','red-blue-arena','flag-puzzle','rag','shape-unet','movie-picks','tiny-student','image-search','reward','flow']);
export const difficulty=idea=>starterIds.has(idea.id)?'starter':advancedIds.has(idea.id)?'advanced':'intermediate';

export function dailyOptions(picks,rows,agents,offset){
 const selected=new Map();
 let hasMore=false;
 for(const pick of picks){
  const options=rows.filter(({idea})=>agents?idea.agentType===pick.agentType:idea.group===pick.group);
  if(!options.length)continue;
  const first=options.findIndex(row=>row.idea.id===pick.id);
  if(first>0)options.unshift(...options.splice(first,1));
  const {idea}=options[offset%options.length];
  selected.set(idea.id,idea.id===pick.id?pick:{id:idea.id});
  if(options.length>1)hasMore=true;
 }
 return {selected,hasMore};
}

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
 const generalRecent=recent.filter(isGeneralProjectSource);
 const generalTrack=idea=>idea.group==='ai-ml'||idea.agentType==='general';
 const ranked=pool.map(idea=>({idea,sources:[],score:0,recent:matchingPapers(idea,generalTrack(idea)?generalRecent:recent)}));
 for(const entry of uniqueEntries(saved.filter(item=>item.title))){
  const tags=new Set([...entry.tags,...aiPaperTags(entry.title)]);
  const generalSource=isGeneralProjectSource(entry);
  const matches=ranked.map(({idea})=>{
   if(generalTrack(idea)&&!generalSource)return 0;
   if(isReference(idea,entry))return 5;
   const titleScore=titleMatch(idea,entry.title);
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

const featuredAgentByWeekday=['defensive','general','offensive','defensive','general','offensive','general'];

export function dailyDigest(ranked,day){
 const ordinal=Date.parse(day)/86400000;
 const byId=new Map(ranked.map(row=>[row.idea.id,row]));
 function pick(group,agentType){
  const rows=trackIdeas.filter(idea=>idea.group===group&&idea.agentType===agentType).map(idea=>byId.get(idea.id));
  const offset=ordinal%rows.length;
  const rotation=rows.slice(offset).concat(rows.slice(0,offset));
  const {idea,recent}=agentType?rotation[0]:rotation.find((row,index)=>index%2===0&&row.recent.length)||rotation[0];
  const {id,title,hours,brief,lens,start,check,paper}=idea;
  const related=recent.length?{title:recent[0].title,url:recent[0].url,date:recent[0].date}:null;
  return {group,...(agentType?{agentType}:{}),id,title,hours,brief,lens,start,check,paper,related};
 }
 const agentPicks=Object.keys(agentTypes).map(type=>pick('agents',type));
 const featured=featuredAgentByWeekday[new Date(day).getUTCDay()];
 const picks=Object.keys(tracks).map(group=>group==='agents'?agentPicks.find(entry=>entry.agentType===featured):pick(group));
 return {day,picks,agentPicks};
}
