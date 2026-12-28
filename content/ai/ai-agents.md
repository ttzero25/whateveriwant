# AI 에이전트와 도구 오케스트레이션

> **TL;DR**
>
> LLM 기반 AI 에이전트는 목표를 받고, 도구로 확인한 결과에 따라 다음 행동을 고릅니다. 어떤 도구를 실제로 실행할 수 있는지, 언제 멈출지는 애플리케이션이 통제합니다.

AI 작성 해설

## 단발 응답에서 반복 루프로

“접속이 느리다는 문의 INC-42를 조사하고 답변 **초안만** 저장해 줘.” 이미 조사한 내용을 문장으로 다듬기만 한다면 모델 호출 한 번이면 충분합니다. 조사에 필요한 자료가 매번 다르다면 어떨까요? 에이전트는 첫 번째 조회 결과를 보고 다음에 무엇을 확인할지 고릅니다.

| 관찰한 사실 | 다음 행동 | 멈출 조건 |
|---|---|---|
| 문의에 시간대와 요청 ID가 있음 | 해당 요청의 구간별 지연 조회 | 조회 권한이 없으면 담당자에게 요청 |
| 이름 조회 12ms, 연결과 TLS 협상 48ms, 요청 전송 후 첫 응답까지 820ms | 같은 시간대의 다른 요청과 비교 | 비교 자료가 없으면 단일 관측이라고 명시 |
| 확인한 범위와 남은 의문이 정리됨 | INC-42에 비공개 초안 저장 | 저장된 초안 ID를 확인하고 종료 |

이 가상 사례에서 가장 오래 걸린 구간은 **요청을 보낸 뒤**입니다. 이 값만으로 서버가 원인이라고 단정할 수는 없습니다. 네트워크 왕복과 중간 프록시 대기도 포함될 수 있기 때문입니다. 다음 행동을 고르는 근거와 원인으로 확정할 수 있는 사실은 다릅니다.

아래는 반복 구조만 보여 주는 의사 코드입니다. 실제 저장 결과를 확인하는 방법은 [에이전트 평가](agent-evaluation.md)에서 이어집니다.

```python
# 에이전트 루프(개념): 도구 호출을 정책으로 검증하고, 실행은 코드가 결정
def agent(goal, tools, max_steps=6):
    context = [f"목표: {goal}"]
    for _ in range(max_steps):
        step = call_model(context)          # 모델이 다음 행동을 제안
        if step.get("final"):
            return step["answer"]           # 완료
        name, args = step["tool"], step["args"]
        if not policy_allows(name, args):   # ← 밖에서 권한·범위 검증
            context.append(f"거부됨: {name}")
            continue
        result = tools[name](**args)        # 허용된 도구만 실행
        context.append(f"{name} 결과: {result}")  # 관찰을 문맥에 반영
    return "단계 한도 도달"                    # 무한 루프·비용 폭주 방지
```

## 구성 요소

- **계획(planning)**: 목표를 하위 단계로 쪼갬(ReAct: 추론과 행동을 번갈아).
- **도구(tools)**: 검색·계산·API·코드 실행 등 외부 능력. 검색 근거는 [RAG](rag.md)·[컨텍스트·메모리와 검색](context-retrieval.md)과 이어집니다.
- **메모리**: 단계 간 상태·과거 결과 유지.
- **오케스트레이션**: 여러 도구·여러 에이전트의 호출 순서와 종료 조건 관리.

## 왜 위험한가

- **오류 누적**: 한 단계의 실수가 다음 단계로 전파돼 크게 벗어날 수 있습니다. 단계 한도·검증 지점이 필요합니다.
- **프롬프트 인젝션**: 도구가 읽는 외부 콘텐츠(웹·문서)에 숨은 지시가 에이전트를 조종할 수 있습니다. 방어는 [LLM 프롬프트 인젝션 방어](../security-for-ai/llm-prompt-injection.md)에서 다룹니다.
- **권한 과다**: 조회도 다른 고객의 정보를 노출할 수 있습니다. 읽을 수 있는 자료부터 제한하고, 초안 작성 작업에는 발송 도구를 주지 않습니다.

## 설계 원칙

- 도구를 **최소 권한**·좁은 범위로 주고, 각 호출을 정책 코드로 검증합니다(모델 판단을 신뢰하지 않음).
- 단계 수·비용·시간 한도를 두어 폭주를 막습니다.
- 모델 출력을 그대로 실행·렌더링하지 않고, 결과를 허용 목록으로 검증합니다.
- 관측·감사 로그로 무엇을 왜 했는지 추적합니다.

## 확인 질문

에이전트가 잘못된 판단이나 인젝션에 넘어갔을 때, 실제로 일어날 수 있는 최악의 행동은 무엇이고 그것을 모델 밖에서 막고 있나요? 단계·비용 한도가 있나요?

## 참고 자료와 연결

[ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) · [Anthropic: Building effective agents](https://www.anthropic.com/research/building-effective-agents)

이어서 읽기: [워크플로와 멀티 에이전트 설계](agent-workflows.md) · [에이전트 보안과 실행 권한](../security-for-ai/agent-security.md)

관련: [LLM 평가와 도구 호출](llm-evaluation-tools.md) · [RAG](rag.md) · [컨텍스트·메모리와 검색](context-retrieval.md) · [LLM 프롬프트 인젝션 방어](../security-for-ai/llm-prompt-injection.md) · [목차](index.md) · [용어집](glossary.md)
