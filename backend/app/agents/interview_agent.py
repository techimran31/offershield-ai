import random
import re

from app.agents.crt_bank import CRT_ARITHMETIC_BANK, CRT_DSA_PROGRAMS, CRT_VERBAL_BANK
from app.prompts.system_prompts import INTERVIEW_AGENT_PROMPT
from app.services.llm_service import call_llm

BANK = {
    "Technical": {
        "Beginner": [
            {"prompt": "Explain synchronous vs asynchronous execution in web APIs and when to use each.",
             "keyConcepts": ["event loop", "non-blocking", "i/o", "latency", "concurrency", "async", "throughput"],
             "modelAnswer": "Sync blocks per task (simple for quick CPU work). Async yields during I/O so servers handle high concurrency with lower latency."},
            {"prompt": "How do database indexes speed up reads, and what write-time trade-offs do they carry?",
             "keyConcepts": ["b-tree", "lookup", "read", "write", "storage", "full table scan", "insert"],
             "modelAnswer": "B-Tree indexes avoid full table scans with O(log n) lookups, at the cost of extra storage and slightly slower writes."},
            {"prompt": "What is REST API idempotency? Give examples of idempotent vs non-idempotent HTTP methods.",
             "keyConcepts": ["get", "put", "delete", "post", "retry", "same state", "idempotency key"],
             "modelAnswer": "GET, PUT, and DELETE are idempotent; POST is non-idempotent unless guarded by an idempotency key."},
            {"prompt": "Explain the difference between authentication and authorization with a real-world example.",
             "keyConcepts": ["identity", "jwt", "session", "permission", "rbac", "token", "401", "403"],
             "modelAnswer": "Authentication verifies who you are (401 on failure); authorization checks what you can access (403 on failure)."},
            {"prompt": "What is CORS in web browsers, and why do preflight OPTIONS requests happen?",
             "keyConcepts": ["origin", "header", "preflight", "options", "access-control", "browser", "security"],
             "modelAnswer": "CORS restricts cross-origin reads in browsers; non-simple requests trigger an OPTIONS preflight to verify allowed methods/headers."},
            {"prompt": "Explain how caching works in web applications and how you handle cache invalidation.",
             "keyConcepts": ["ttl", "eviction", "redis", "cdn", "stale", "invalidate", "hit rate"],
             "modelAnswer": "Cache hot reads with TTLs or write-through/write-around policies and invalidate or version keys on mutation."},
        ],
        "Intermediate": [
            {"prompt": "Design a distributed rate limiter for a public API handling 50,000 requests/sec.",
             "keyConcepts": ["token bucket", "sliding window", "redis", "distributed", "lua", "atomic", "429"],
             "modelAnswer": "Use a token bucket or sliding window in Redis with atomic Lua scripts across nodes, returning HTTP 429 with Retry-After."},
            {"prompt": "What causes N+1 query issues in ORMs and how do you detect and eliminate them?",
             "keyConcepts": ["eager loading", "join", "batch", "dataloader", "profiling", "log", "latency"],
             "modelAnswer": "Detect via SQL logs/APM traces and fix with eager loading (JOIN/IN queries) or DataLoader batching."},
            {"prompt": "How do you keep a frontend dashboard displaying 10,000 live-updating rows smooth at 60 FPS?",
             "keyConcepts": ["virtualization", "memo", "throttle", "debounce", "batch", "pagination", "re-render"],
             "modelAnswer": "Virtualize visible rows, throttle/batch updates, memoize heavy rows with stable keys, and offload sorting/filtering."},
            {"prompt": "How would you design zero-downtime database schema migrations for a high-traffic table?",
             "keyConcepts": ["expand", "contract", "backward compatible", "backfill", "lock", "deploy", "rollback"],
             "modelAnswer": "Use expand-and-contract: add nullable column, dual-write, backfill in batches, switch reads, then drop old column."},
            {"prompt": "Explain circuit breakers and retries with exponential backoff in microservice communication.",
             "keyConcepts": ["jitter", "backoff", "timeout", "open", "half-open", "cascade", "fallback"],
             "modelAnswer": "Use bounded retries with exponential backoff + jitter, and trip a circuit breaker to fail fast and prevent cascading outages."},
        ],
        "Advanced": [
            {"prompt": "Architect a multi-tenant RAG system with strict tenant isolation and hallucination monitoring.",
             "keyConcepts": ["namespace", "metadata filter", "rbac", "hybrid search", "rerank", "citation", "evaluation", "cache"],
             "modelAnswer": "Enforce hard tenant filtering at retrieval time, use hybrid BM25+vector search with reranking, require inline citations, and run automated faithfulness evals."},
            {"prompt": "Design an idempotent webhook ingestion pipeline guaranteeing at-least-once processing without double-charging.",
             "keyConcepts": ["signature", "hmac", "deduplication", "unique", "queue", "dead letter", "retry", "backoff"],
             "modelAnswer": "Verify HMAC signatures, persist raw events with UNIQUE event_id, ACK 200 fast, and process asynchronously with retries and DLQ."},
            {"prompt": "How do you diagnose and resolve a memory leak in a long-running Python or Node.js production service?",
             "keyConcepts": ["heap", "snapshot", "profiler", "gc", "reference", "closure", "rss", "canary"],
             "modelAnswer": "Capture heap snapshots/tracemalloc diffs over time, isolate growing object retainers, fix unbounded caches/listeners, and verify via canary."},
            {"prompt": "Design a real-time collaborative editor or live notification fan-out system for 1M concurrent users.",
             "keyConcepts": ["websocket", "pub/sub", "redis", "kafka", "shard", "heartbeat", "reconnect"],
             "modelAnswer": "Shard WebSocket gateways behind sticky load balancers, fan out events via Kafka/Redis PubSub, and support resumable cursors."},
        ],
    },
    "HR": {
        "Beginner": [
            {"prompt": "Tell me about a time you faced a tight deadline or blocker. How did you handle it?",
             "keyConcepts": ["situation", "task", "action", "result", "prioritize", "communicate", "impact"],
             "modelAnswer": "Structure with STAR: context, risk communication & scoping action, and measurable outcome."},
            {"prompt": "Describe constructive feedback you received and how it changed your habits.",
             "keyConcepts": ["feedback", "listen", "action", "improved", "result", "growth"],
             "modelAnswer": "Show low ego: share specific feedback, the habit change you adopted, and the positive outcome."},
            {"prompt": "Tell me about a project you are most proud of and your specific contribution to it.",
             "keyConcepts": ["ownership", "challenge", "built", "impact", "team", "result"],
             "modelAnswer": "Highlight your individual decisions, technical or collaboration hurdles, and measurable outcome."},
            {"prompt": "How do you prioritize your tasks when multiple urgent requests arrive at once?",
             "keyConcepts": ["impact", "urgency", "communicate", "stakeholder", "deadline", "trade-off"],
             "modelAnswer": "Assess business impact and dependencies, align with stakeholders early, and focus on highest-leverage items."},
        ],
        "Intermediate": [
            {"prompt": "Describe a technical disagreement with a senior teammate and how you resolved it.",
             "keyConcepts": ["data", "trade-off", "listen", "prototype", "compromise", "alignment", "result"],
             "modelAnswer": "Frame around objective trade-offs, test with data/prototype, seek alignment without ego, and commit."},
            {"prompt": "Share a production bug or mistake you owned. How did you respond?",
             "keyConcepts": ["ownership", "root cause", "mitigate", "communicate", "postmortem", "test"],
             "modelAnswer": "Mitigate impact first, communicate transparently, run a blameless postmortem, and add automated guardrails."},
            {"prompt": "Tell me about a time you had to learn a completely unfamiliar technology quickly to deliver.",
             "keyConcepts": ["learn", "docs", "prototype", "mentor", "ship", "result"],
             "modelAnswer": "Explain your structured learning approach, fast prototyping, validation, and successful delivery."},
            {"prompt": "Describe a situation where requirements changed mid-sprint. How did you adapt?",
             "keyConcepts": ["scope", "communicate", "re-prioritize", "trade-off", "deliver", "flexibility"],
             "modelAnswer": "Clarify the new goal, surface schedule/quality trade-offs transparently, and re-scope cleanly."},
        ],
        "Advanced": [
            {"prompt": "How do you balance paying down technical debt vs shipping urgent roadmap features?",
             "keyConcepts": ["business impact", "risk", "roi", "incremental", "metrics", "stakeholder"],
             "modelAnswer": "Quantify debt in velocity/incident terms, slice refactors alongside active features, and track ROI."},
            {"prompt": "Tell me about a time you mentored a teammate or raised engineering standards across your team.",
             "keyConcepts": ["mentor", "review", "standard", "feedback", "culture", "impact"],
             "modelAnswer": "Share how you coached with empathy, introduced sustainable practices, and improved team velocity/quality."},
            {"prompt": "Describe a high-stakes decision you made with incomplete information.",
             "keyConcepts": ["risk", "reversible", "data", "assumption", "monitor", "outcome"],
             "modelAnswer": "Distinguish reversible vs irreversible choices, validate key assumptions fast, and monitor outcomes."},
        ],
    },
    "Coding": {
        "Beginner": [
            {"prompt": "Implement `two_sum(nums, target)` returning indices of two numbers summing to `target`. State Big-O complexity.",
             "starterCode": "def two_sum(nums, target):\n    seen = {}\n    ",
             "expectedComplexity": "O(n) time, O(n) space",
             "keyConcepts": ["dict", "hash", "complement", "o(n)", "space", "return"],
             "testCases": [{"input": "two_sum([2,7,11,15], 9)", "expected": "[0, 1]"}],
             "modelAnswer": "Track value->index in a dict; check if target - num exists while iterating. O(n) time & space."},
            {"prompt": "Implement `is_valid_parentheses(s)` to check if brackets `()[]{}` are properly balanced.",
             "starterCode": "def is_valid_parentheses(s):\n    stack = []\n    ",
             "expectedComplexity": "O(n) time, O(n) space",
             "keyConcepts": ["stack", "append", "pop", "o(n)", "return"],
             "testCases": [{"input": 'is_valid_parentheses("({[]})")', "expected": "True"}],
             "modelAnswer": "Push openers onto stack; on closer check and pop matching opener; return not stack."},
        ],
        "Intermediate": [
            {"prompt": "Implement an `LRUCache` supporting `get(key)` and `put(key, value)` in O(1) average time.",
             "starterCode": "from collections import OrderedDict\n\nclass LRUCache:\n    def __init__(self, capacity: int):\n        self.cap = capacity\n        self.cache = OrderedDict()\n",
             "expectedComplexity": "O(1) get/put, O(capacity) space",
             "keyConcepts": ["ordereddict", "move_to_end", "popitem", "o(1)", "capacity", "evict"],
             "testCases": [{"input": "cap=2: put(1,1), put(2,2), get(1), put(3,3), get(2)", "expected": "-1"}],
             "modelAnswer": "Use OrderedDict with move_to_end on access/update and popitem(last=False) when exceeding capacity."},
            {"prompt": "Write `merge_intervals(intervals)` merging all overlapping `[start, end]` intervals.",
             "starterCode": "def merge_intervals(intervals):\n    intervals.sort(key=lambda x: x[0])\n    ",
             "expectedComplexity": "O(n log n) time, O(n) space",
             "keyConcepts": ["sort", "max", "append", "overlap", "o(n log n)"],
             "testCases": [{"input": "[[1,3],[2,6],[8,10],[15,18]]", "expected": "[[1,6],[8,10],[15,18]]"}],
             "modelAnswer": "Sort by start, append non-overlapping ranges, otherwise extend previous end via max()."},
        ],
        "Advanced": [
            {"prompt": "Implement a `TokenBucket` rate limiter `allow_request(user_id, now)` with burst capacity and refill rate.",
             "starterCode": "class TokenBucket:\n    def __init__(self, capacity: int, refill_rate: float):\n        self.capacity = capacity\n        self.refill_rate = refill_rate\n        self.buckets = {}\n",
             "expectedComplexity": "O(1) per request",
             "keyConcepts": ["refill", "capacity", "elapsed", "min", "tokens", "o(1)"],
             "testCases": [{"input": "cap=5, rate=1/s, 6 instant requests", "expected": "5 True, 1 False"}],
             "modelAnswer": "Track (tokens, last_ts); refill min(capacity, tokens + elapsed * rate) and consume 1 if available."},
        ],
    },
}

# Campus Recruitment Training (CRT) Mock Exam MCQ Question Bank
CRT_BANK = [
    # Quantitative Aptitude
    {
        "id": "crt_q1", "section": "Quantitative Aptitude", "difficulty": "Beginner",
        "prompt": "A laptop priced at $1,200 is discounted by 15%, and then an extra 10% coupon is applied. What is the final price?",
        "options": ["$900", "$918", "$930", "$960"], "correctIndex": 1,
        "explanation": "15% off $1,200 = $1,020. Applying 10% off $1,020 subtracts $102, giving $918.",
    },
    {
        "id": "crt_q2", "section": "Quantitative Aptitude", "difficulty": "Intermediate",
        "prompt": "A can complete a task in 12 days and B in 18 days. Working together, how many days will they take to finish it?",
        "options": ["6.5 days", "7.2 days", "7.5 days", "8.0 days"], "correctIndex": 1,
        "explanation": "Combined rate = 1/12 + 1/18 = 5/36 per day. Time = 36/5 = 7.2 days.",
    },
    {
        "id": "crt_q3", "section": "Quantitative Aptitude", "difficulty": "Intermediate",
        "prompt": "A train 150 m long passes a pole in 15 seconds. What is its speed in km/h?",
        "options": ["30 km/h", "36 km/h", "42 km/h", "45 km/h"], "correctIndex": 1,
        "explanation": "Speed = 150 / 15 = 10 m/s. Multiply by 18/5 to convert to km/h → 36 km/h.",
    },
    {
        "id": "crt_q4", "section": "Quantitative Aptitude", "difficulty": "Advanced",
        "prompt": "Two fair six-sided dice are rolled. What is the probability that the sum is exactly 9?",
        "options": ["1/12", "1/9", "1/6", "5/36"], "correctIndex": 1,
        "explanation": "Favorable outcomes: (3,6), (4,5), (5,4), (6,3) = 4 out of 36 → 1/9.",
    },
    # Logical Reasoning
    {
        "id": "crt_q5", "section": "Logical Reasoning", "difficulty": "Beginner",
        "prompt": "Find the next number in the series: 3, 7, 15, 31, 63, ?",
        "options": ["95", "119", "127", "129"], "correctIndex": 2,
        "explanation": "Each term follows (previous × 2 + 1): 63 × 2 + 1 = 127.",
    },
    {
        "id": "crt_q6", "section": "Logical Reasoning", "difficulty": "Intermediate",
        "prompt": "If CODE is coded as DPEF, how is SHIELD coded in the same pattern?",
        "options": ["TIJFME", "TIJEMF", "THJFME", "UIJFME"], "correctIndex": 0,
        "explanation": "Each letter shifts forward by +1: S→T, H→I, I→J, E→F, L→M, D→E → TIJFME.",
    },
    {
        "id": "crt_q7", "section": "Logical Reasoning", "difficulty": "Intermediate",
        "prompt": "Statements: All developers are problem-solvers. Some problem-solvers are designers. Which conclusion DEFINITELY follows?",
        "options": [
            "All developers are designers",
            "Some designers are problem-solvers",
            "No designer is a developer",
            "All problem-solvers are developers",
        ],
        "correctIndex": 1,
        "explanation": "'Some problem-solvers are designers' directly implies 'Some designers are problem-solvers'.",
    },
    # Verbal Ability
    {
        "id": "crt_q8", "section": "Verbal Ability", "difficulty": "Beginner",
        "prompt": "Choose the word closest in meaning to 'MITIGATE':",
        "options": ["Amplify", "Alleviate", "Provoke", "Neglect"], "correctIndex": 1,
        "explanation": "'Mitigate' means to make less severe or painful — synonymous with 'alleviate'.",
    },
    {
        "id": "crt_q9", "section": "Verbal Ability", "difficulty": "Intermediate",
        "prompt": "Identify the grammatically correct sentence:",
        "options": [
            "Neither the manager nor the engineers was available.",
            "Neither the manager nor the engineers were available.",
            "Neither the manager or the engineers were available.",
            "Neither the manager nor the engineers is available.",
        ],
        "correctIndex": 1,
        "explanation": "With 'neither...nor', the verb agrees with the nearest subject ('engineers' → plural 'were').",
    },
]

# Language-specific DSA MCQ Bank for CRT Mock Exam (C, C++, Java, Python)
DSA_BANK = {
    "C": [
        {
            "id": "dsa_c1", "section": "DSA (C)", "difficulty": "Beginner",
            "prompt": "In C, what is the time complexity of accessing an element at index i in an array `arr[i]`?",
            "options": ["O(1)", "O(log n)", "O(n)", "O(n log n)"], "correctIndex": 0,
            "explanation": "Arrays are contiguous in memory, so `*(arr + i)` computes the address in constant O(1) time.",
        },
        {
            "id": "dsa_c2", "section": "DSA (C)", "difficulty": "Intermediate",
            "prompt": "Which data structure is best suited in C for implementing function call stacks and recursion?",
            "options": ["Queue", "Stack", "Hash Table", "Min-Heap"], "correctIndex": 1,
            "explanation": "Call frames follow Last-In-First-Out (LIFO) order, which is a Stack.",
        },
        {
            "id": "dsa_c3", "section": "DSA (C)", "difficulty": "Advanced",
            "prompt": "In a singly linked list in C, what is the time complexity to delete a node given ONLY a pointer to that node (not the head, and it is not the tail)?",
            "options": ["O(1)", "O(log n)", "O(n)", "Not possible"], "correctIndex": 0,
            "explanation": "Copy `node->next->data` into `node->data` and bypass `node->next` in O(1) time.",
        },
    ],
    "C++": [
        {
            "id": "dsa_cpp1", "section": "DSA (C++)", "difficulty": "Beginner",
            "prompt": "In C++ STL, what is the underlying data structure and lookup complexity of `std::unordered_map`?",
            "options": ["Red-Black Tree, O(log n)", "Hash Table, O(1) average", "Dynamic Array, O(n)", "AVL Tree, O(log n)"], "correctIndex": 1,
            "explanation": "`std::unordered_map` uses a hash table with O(1) average-case lookup.",
        },
        {
            "id": "dsa_cpp2", "section": "DSA (C++)", "difficulty": "Intermediate",
            "prompt": "What is the worst-case time complexity of inserting an element into `std::priority_queue<int>` of size n in C++?",
            "options": ["O(1)", "O(log n)", "O(n)", "O(n log n)"], "correctIndex": 1,
            "explanation": "`std::priority_queue` is a binary heap; `push()` sifts up in O(log n) time.",
        },
        {
            "id": "dsa_cpp3", "section": "DSA (C++)", "difficulty": "Advanced",
            "prompt": "Which C++ STL container guarantees O(log n) search, insertion, and keeps elements sorted?",
            "options": ["std::vector", "std::set", "std::unordered_set", "std::deque"], "correctIndex": 1,
            "explanation": "`std::set` is typically implemented as a Red-Black Tree, keeping elements sorted with O(log n) operations.",
        },
    ],
    "Java": [
        {
            "id": "dsa_java1", "section": "DSA (Java)", "difficulty": "Beginner",
            "prompt": "In Java, what is the amortized time complexity of `ArrayList.add(element)` at the end of the list?",
            "options": ["O(1)", "O(log n)", "O(n)", "O(n^2)"], "correctIndex": 0,
            "explanation": "Dynamic resizing doubles capacity occasionally, giving O(1) amortized append time.",
        },
        {
            "id": "dsa_java2", "section": "DSA (Java)", "difficulty": "Intermediate",
            "prompt": "Which Java collection implements a FIFO queue and is preferred over `Stack` for stack/queue operations?",
            "options": ["HashSet", "ArrayDeque", "TreeMap", "LinkedHashSet"], "correctIndex": 1,
            "explanation": "`ArrayDeque` provides O(1) amortized operations at both ends without `Vector` synchronization overhead.",
        },
        {
            "id": "dsa_java3", "section": "DSA (Java)", "difficulty": "Advanced",
            "prompt": "In Java 8+, when a `HashMap` bucket exceeds the treeify threshold (8 nodes), what structure does it convert the bucket into?",
            "options": ["Skip List", "Red-Black Tree", "B+ Tree", "Trie"], "correctIndex": 1,
            "explanation": "Java 8 `HashMap` converts high-collision buckets into balanced Red-Black Trees for O(log n) worst-case lookup.",
        },
    ],
    "Python": [
        {
            "id": "dsa_py1", "section": "DSA (Python)", "difficulty": "Beginner",
            "prompt": "In Python, what is the average time complexity of checking `x in my_set` for a `set` of size n?",
            "options": ["O(1)", "O(log n)", "O(n)", "O(n log n)"], "correctIndex": 0,
            "explanation": "Python `set` is hash-table-backed, so membership testing is O(1) on average.",
        },
        {
            "id": "dsa_py2", "section": "DSA (Python)", "difficulty": "Intermediate",
            "prompt": "Which built-in Python module provides `heappush` and `heappop` for O(log n) min-heap operations?",
            "options": ["bisect", "heapq", "collections", "itertools"], "correctIndex": 1,
            "explanation": "`heapq` implements a binary min-heap on top of a standard Python list.",
        },
        {
            "id": "dsa_py3", "section": "DSA (Python)", "difficulty": "Advanced",
            "prompt": "What is the time complexity of `collections.deque.popleft()` in Python?",
            "options": ["O(1)", "O(log n)", "O(n)", "O(n log n)"], "correctIndex": 0,
            "explanation": "`deque` is implemented as a doubly-linked list of blocks, making `popleft()` O(1).",
        },
    ],
}


class InterviewAgent:
    """Conducts role-tailored Technical, HR, Coding, Project interviews & CRT Mock Exams."""

    name = "Interview Agent"
    system_prompt = INTERVIEW_AGENT_PROMPT

    def build_questions(
        self,
        track: str,
        difficulty: str = "Intermediate",
        profile_dict: dict | None = None,
        job_title: str = "",
        dsa_language: str = "Python",
        company_name: str = "",
    ) -> list[dict]:
        role = (job_title or "").strip()
        company = (company_name or "").strip()
        ctx_label = " · ".join(p for p in [company, role] if p)

        def _shuffle_mcq(q_item: dict, section_name: str) -> dict:
            opts = list(q_item["options"])
            correct_text = opts[q_item["correctIndex"]]
            random.shuffle(opts)
            return {
                "id": q_item["id"],
                "section": section_name,
                "difficulty": difficulty,
                "type": "mcq",
                "marks": 1,
                "prompt": q_item["prompt"],
                "options": opts,
                "correctIndex": opts.index(correct_text),
                "explanation": q_item["explanation"],
            }

        # CRT Mock Exam: Section A Arithmetic (30 x 1m = 30), Section B Verbal (20 x 1m = 20), Section C DSA (5 programs x 10m = 50)
        if track.upper() == "CRT":
            lang = dsa_language if dsa_language in CRT_DSA_PROGRAMS else "Python"
            comp_low = company.lower()
            pattern_map = {
                "tcs": "TCS NQT Pattern (Numerical + Verbal + Coding)",
                "infosys": "Infosys InfyTQ Pattern (Reasoning + Verbal + DSA)",
                "wipro": "Wipro NLTH Pattern (Aptitude + Verbal + Coding)",
                "accenture": "Accenture Cognitive & Coding Pattern",
                "cognizant": "Cognizant GenC Pattern (Aptitude + Automata + DSA)",
                "amazon": "Amazon OA Pattern (DSA + Quantitative + Verbal)",
                "google": "Google OA Pattern (Algorithmic DSA + Analytical)",
                "microsoft": "Microsoft Codility Pattern (DSA + Problem Solving)",
            }
            pattern_label = next(
                (v for k, v in pattern_map.items() if k in comp_low),
                f"{company} Recruitment Pattern" if company else "",
            )
            sec_suffix = f" · {company} Pattern" if company else ""

            arith = [
                {
                    **_shuffle_mcq(q, f"Section A: Arithmetic{sec_suffix}"),
                    "companyPattern": pattern_label,
                    "prompt": f"[{company} Pattern] {q['prompt']}" if company else q["prompt"],
                }
                for q in CRT_ARITHMETIC_BANK
            ]
            verbal = [
                {
                    **_shuffle_mcq(q, f"Section B: Verbal{sec_suffix}"),
                    "companyPattern": pattern_label,
                    "prompt": f"[{company} Pattern] {q['prompt']}" if company else q["prompt"],
                }
                for q in CRT_VERBAL_BANK
            ]
            dsa = [
                {
                    "id": q["id"],
                    "section": f"Section C: DSA ({lang}){sec_suffix}",
                    "difficulty": difficulty,
                    "type": "code",
                    "marks": 10,
                    "companyPattern": pattern_label,
                    "prompt": f"[{company} Pattern] {q['prompt']}" if company else q["prompt"],
                    "starterCode": q["starterCode"],
                    "keyConcepts": q["keyConcepts"],
                    "modelAnswer": q["modelAnswer"],
                }
                for q in CRT_DSA_PROGRAMS[lang]
            ]
            random.shuffle(arith)
            random.shuffle(verbal)
            random.shuffle(dsa)
            return arith + verbal + dsa

        if track == "Project":
            projs = (profile_dict or {}).get("projects", [])
            lead = projs[0] if projs else {
                "name": "your flagship project",
                "techStack": [s["name"] for s in (profile_dict or {}).get("skills", [])[:4]],
            }
            tech = ", ".join(lead.get("techStack", [])[:4]) or "your core stack"
            role_ctx = f" as a {role}" if role else ""
            return [
                {"id": "q_1", "prompt": f'Walk through the architecture of "{lead["name"]}"{role_ctx}. Why did you choose {tech}?',
                 "keyConcepts": ["architecture", "trade-off", "database", "api", "users", "scale", "latency"] + [t.lower() for t in lead.get("techStack", [])],
                 "modelAnswer": f"Frame the user problem, sketch data flow, justify {tech}, and note one concrete trade-off."},
                {"id": "q_2", "prompt": f'What was the hardest bug or bottleneck in "{lead["name"]}" and how did you verify the fix?',
                 "keyConcepts": ["debug", "metrics", "logs", "root cause", "latency", "test", "result"],
                 "modelAnswer": "Describe symptom, diagnostic method, root-cause fix, and quantified verification."},
                {"id": "q_3", "prompt": f'If traffic to "{lead["name"]}" jumped 100×, what breaks first and how would you redesign it?',
                 "keyConcepts": ["cache", "redis", "index", "queue", "horizontal", "replica", "cdn"],
                 "modelAnswer": "Identify bottlenecks and propose phased caching, indexing, queues, and horizontal scaling."},
            ]

        skills_list = [s.get("name", "") for s in (profile_dict or {}).get("skills", []) if s.get("name")]
        projs_list = [p.get("name", "") for p in (profile_dict or {}).get("projects", []) if p.get("name")]

        # Try LLM-generated unique questions tailored to this candidate, company & role
        company_line = f"Target Company: {company}.\n" if company else ""
        llm_qs = call_llm(
            self.system_prompt,
            (
                f"Generate 4 unique, non-generic {track} interview questions for a {difficulty} {role or 'Software Engineer'} candidate"
                f"{f' interviewing at {company}' if company else ''}.\n"
                f"{company_line}"
                f"Candidate skills: {', '.join(skills_list[:8]) or 'General Software Engineering'}.\n"
                f"Candidate projects: {', '.join(projs_list[:3]) or 'N/A'}.\n"
                f"Make sure the questions reflect both the {role or 'target'} role and {company or 'industry'} expectations.\n"
                f"Return JSON with key `questions`: a list of 4 objects each having `prompt` (string), `keyConcepts` (list of 5-7 lowercase keywords), and `modelAnswer` (concise 1-2 sentence answer)."
            ),
            expect_json=True,
        )
        if isinstance(llm_qs, dict) and isinstance(llm_qs.get("questions"), list) and len(llm_qs["questions"]) >= 3:
            out_llm = []
            for item in llm_qs["questions"][:4]:
                if isinstance(item, dict) and item.get("prompt"):
                    out_llm.append({
                        "id": f"q_{len(out_llm)+1}",
                        "prompt": item["prompt"].strip(),
                        "keyConcepts": item.get("keyConcepts") or ["architecture", "trade-off", "result"],
                        "modelAnswer": item.get("modelAnswer") or "Structure your response clearly with concrete examples and measurable outcomes.",
                        "jobTitle": role,
                        "companyName": company,
                    })
            if len(out_llm) >= 3:
                return out_llm

        # Local personalized + randomized selection so every candidate/session gets different questions
        t_bank = BANK.get(track, BANK["Technical"])
        primary_pool = list(t_bank.get(difficulty, []))
        secondary_pool = [
            q for lvl, qs in t_bank.items() if lvl != difficulty for q in qs
        ]
        random.shuffle(primary_pool)
        random.shuffle(secondary_pool)
        combined_pool = primary_pool + secondary_pool

        seen, out = set(), []
        for q in combined_pool:
            if q["prompt"] not in seen:
                seen.add(q["prompt"])
                prompt = f"[{ctx_label}] {q['prompt']}" if ctx_label else q["prompt"]
                out.append({"id": f"q_{len(out)+1}", **q, "prompt": prompt, "jobTitle": role, "companyName": company})
            if len(out) >= (2 if company else 3):
                break

        # Dedicated company + job role question when company name is provided
        if company:
            role_txt = role or "this role"
            if track == "HR":
                c_prompt = f"[{company} · {role_txt}] Why do you want to work at {company} as a {role_txt}, and how does your background align with {company}'s mission and team culture?"
                c_concepts = [company.lower(), "mission", "impact", "team", "growth", "ownership", "culture"]
                c_model = f"Connect {company}'s products/culture with specific achievements from your background and how you will add value as a {role_txt}."
            else:
                c_prompt = f"[{company} · {role_txt}] If you joined {company} as a {role_txt}, how would you architect a scalable, reliable feature for {company}'s core platform and monitor it in production?"
                c_concepts = [company.lower(), "architecture", "scale", "latency", "monitoring", "trade-off", "reliability"]
                c_model = f"Tailor your architecture to {company}'s scale and user needs as a {role_txt}, covering data flow, bottlenecks, observability, and trade-offs."
            out.append({
                "id": f"q_{len(out)+1}",
                "prompt": c_prompt,
                "keyConcepts": c_concepts,
                "modelAnswer": c_model,
                "jobTitle": role,
                "companyName": company,
            })

        # Add 1 personalized question using candidate's actual skill or project
        if skills_list:
            chosen_skill = random.choice(skills_list[:6])
            if track == "HR":
                p_prompt = f"[{ctx_label or 'Candidate'}] Tell me about a challenge you solved using {chosen_skill} and what impact it had."
            else:
                p_prompt = f"[{ctx_label or 'Technical'}] How have you applied {chosen_skill} in a real project, and what trade-offs or pitfalls did you encounter?"
            out.append({
                "id": f"q_{len(out)+1}",
                "prompt": p_prompt,
                "keyConcepts": [chosen_skill.lower(), "trade-off", "latency", "scale", "result", "impact"],
                "modelAnswer": f"Explain your architecture and decisions with {chosen_skill}, trade-offs considered, and measurable impact.",
                "jobTitle": role,
                "companyName": company,
            })
        elif projs_list:
            chosen_proj = random.choice(projs_list[:3])
            out.append({
                "id": f"q_{len(out)+1}",
                "prompt": f'Walk through a key technical decision in "{chosen_proj}" and how you validated it.',
                "keyConcepts": ["architecture", "trade-off", "test", "metrics", "result"],
                "modelAnswer": f"Explain the context in {chosen_proj}, alternatives evaluated, and how you measured success.",
                "jobTitle": role,
                "companyName": company,
            })

        random.shuffle(out)
        for i, q in enumerate(out, 1):
            q["id"] = f"q_{i}"
        return out

    def evaluate(self, track: str, question: dict, answer: str, code: str = "", job_title: str = "", company_name: str = "") -> dict:
        comb = f"{answer or ''}\n{code or ''}".strip()
        low = comb.lower()
        company_line = f"Target Company: {company_name}\n" if company_name else ""
        role_line = f"Target Job Title: {job_title}\n" if job_title else ""
        llm_res = call_llm(
            self.system_prompt,
            f"{company_line}{role_line}Track: {track}\nQ: {question['prompt']}\nAnswer: {answer}\nCode:\n{code}",
            expect_json=True,
        )
        if isinstance(llm_res, dict) and isinstance(llm_res.get("score"), (int, float)):
            return {
                "score": max(0, min(100, round(llm_res["score"]))),
                "dimensions": llm_res.get("dimensions", {}),
                "strengths": llm_res.get("strengths", []),
                "improvements": llm_res.get("improvements", []),
                "feedback": llm_res.get("feedback", ""),
                "modelAnswer": question.get("modelAnswer", ""),
            }
        concepts = question.get("keyConcepts", [])
        matched = [k for k in concepts if k.lower() in low]
        missed = [k for k in concepts if k.lower() not in low]
        ratio = len(matched) / len(concepts) if concepts else 0.5
        words = len((answer or "").split())
        has_metrics = bool(re.search(r"\d+%|\d+x|\d+\s*(ms|s|users|req|rps)", comb, re.I))
        has_struct = bool(re.search(r"first|second|because|trade-?off|situation|action|result|o\(", comb, re.I))
        clarity = min(100, max(25, round(35 + min(40, words * 0.9) + (18 if has_struct else 0))))
        depth = min(100, max(20, round(28 + ratio * 62)))
        struct = min(100, max(25, round(40 + (32 if has_struct else 0) + min(18, words * 0.4) + (10 if has_metrics else 0))))
        comp = min(100, max(20, round(25 + ratio * 55 + min(20, words * 0.35))))
        score = round(clarity * 0.2 + depth * 0.38 + struct * 0.2 + comp * 0.22)
        return {
            "score": score,
            "dimensions": {"clarity": clarity, "technicalDepth": depth, "structure": struct, "completeness": comp},
            "strengths": [f"Covered concepts: {', '.join(matched[:4])}." if matched else "Direct response addressing the prompt."],
            "improvements": [f"Add depth on: {', '.join(missed[:3])}." if missed else "Discuss failure modes and monitoring for bonus signal."],
            "feedback": "Strong, interview-ready response!" if score >= 80 else ("Good foundation — tighten missed concepts." if score >= 60 else "Partial coverage — review the model answer below."),
            "modelAnswer": question.get("modelAnswer", ""),
        }

    def evaluate_crt_exam(self, questions: list[dict], answers: dict[str, int], code_answers: dict[str, str] | None = None) -> dict:
        code_answers = code_answers or {}
        section_map: dict[str, dict] = {}
        results = []
        earned_total = 0
        max_total = 0

        for q in questions:
            qid = q["id"]
            marks = int(q.get("marks", 1))
            max_total += marks
            sec = q.get("section", "General")
            bucket = section_map.setdefault(sec, {"earned": 0, "totalMarks": 0, "correct": 0, "total": 0})
            bucket["total"] += 1
            bucket["totalMarks"] += marks

            if q.get("type") == "code":
                submitted_code = (code_answers.get(qid) or "").strip()
                starter = (q.get("starterCode") or "").strip()
                if not submitted_code or submitted_code == starter:
                    earned = 0
                    is_correct = False
                else:
                    ev = self.evaluate("Coding", q, "", submitted_code)
                    earned = round((ev["score"] / 100) * marks)
                    is_correct = earned >= 6
                earned_total += earned
                bucket["earned"] += earned
                if is_correct:
                    bucket["correct"] += 1
                results.append({
                    "id": qid,
                    "section": sec,
                    "type": "code",
                    "marks": marks,
                    "earnedMarks": earned,
                    "prompt": q["prompt"],
                    "submittedCode": submitted_code,
                    "isCorrect": is_correct,
                    "explanation": q.get("modelAnswer", ""),
                })
            else:
                selected = answers.get(qid)
                is_correct = selected is not None and int(selected) == int(q["correctIndex"])
                earned = marks if is_correct else 0
                earned_total += earned
                bucket["earned"] += earned
                if is_correct:
                    bucket["correct"] += 1
                results.append({
                    "id": qid,
                    "section": sec,
                    "type": "mcq",
                    "marks": marks,
                    "earnedMarks": earned,
                    "prompt": q["prompt"],
                    "options": q["options"],
                    "selectedIndex": int(selected) if selected is not None else None,
                    "correctIndex": int(q["correctIndex"]),
                    "isCorrect": is_correct,
                    "explanation": q.get("explanation", ""),
                })

        overall = round((earned_total / max(1, max_total)) * 100)
        section_scores = {
            sec: round((b["earned"] / b["totalMarks"]) * 100) if b["totalMarks"] else 0
            for sec, b in section_map.items()
        }
        status_label = "Placement Ready" if overall >= 75 else ("Pass — Keep Sharpening" if overall >= 60 else "Needs Focused Practice")
        weakest = min(section_scores.items(), key=lambda i: i[1])[0] if section_scores else "Arithmetic"
        sec_breakdown = ", ".join(f"{sec}: {b['earned']}/{b['totalMarks']}" for sec, b in section_map.items())
        summary = f"CRT Mock Exam: {earned_total}/{max_total} marks ({overall}% — {status_label}). {sec_breakdown}. Focus next on {weakest}."
        return {
            "score": overall,
            "earnedMarks": earned_total,
            "totalMarks": max_total,
            "correctCount": sum(b["correct"] for b in section_map.values()),
            "totalCount": len(questions),
            "passed": overall >= 60,
            "statusLabel": status_label,
            "sectionScores": section_scores,
            "sectionDetails": section_map,
            "results": results,
            "summary": summary,
        }


interview_agent = InterviewAgent()
