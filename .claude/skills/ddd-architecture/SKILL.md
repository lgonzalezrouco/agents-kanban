---
name: ddd-architecture
description: >
  Use this skill whenever implementing or scaffolding a project following Domain-Driven Design (DDD),
  Clean Architecture, or Hexagonal Architecture. Trigger when the user asks to structure a backend
  project, create a new service, organize layers, define domain models, implement use cases, set up
  repositories, or separate business logic from infrastructure concerns. Also use when the user mentions
  bounded contexts, aggregates, value objects, entities, use cases, or repositories — even if they
  don't say "DDD" explicitly. Use proactively when the user is mixing business logic with infrastructure
  (e.g., querying the DB directly inside a controller) and a refactor toward DDD would help.
  In the agents-kanban repo, apply DDD *ideas* through the brief's four layers (UI → Application → Model
  → Infrastructure) and vocabulary (Job, Pipeline, Node, …) — see the mapping section below; do not
  relabel those layers as DDD/Clean/Hexagonal in code or project docs.
---

# DDD Architecture Skill

This skill guides implementation following Domain-Driven Design principles, as taught at ITBA 2026
(Fer Cargnelutti). The style used in the course is DDD-flavored Clean Architecture — not strict
Hexagonal (no `ports/` or `adapters/` packages). Both share the same dependency rule; they differ
only in how packages are named and organized.

> Core idea: **Details depend on business rules. Never the other way around.**

---

## agents-kanban: how DDD maps to this repo

This monorepo already follows the same **dependency inversion** as the course. The brief names the
layers differently on purpose — use those names in code, commits, and `CLAUDE.md`; use DDD terms only
when explaining concepts or applying this skill.

| DDD / course term | agents-kanban layer | Path (backend) | Path (frontend) |
| ----------------- | ------------------- | -------------- | --------------- |
| Domain | **Model** | `backend/src/model/` | `frontend/src/model/` (when present) |
| Use case | **Application service** | `backend/src/application/` | `frontend/src/application/` |
| Controller / driving adapter | **UI** | `backend/src/ui/` | `frontend/src/ui/` + `frontend/src/components/` |
| Repository / driven adapter | **Infrastructure** | `backend/src/infrastructure/` | `frontend/src/infrastructure/` |
| Composition root | **main** / **container** | `backend/src/main.ts` | `frontend/src/config/container.ts` |
| Shared kernel (technical) | **shared** | `backend/src/shared/` | `frontend/src/shared/` |
| Env / config | **config** | `backend/src/config/env.ts` only | Vite env via `import.meta.env` in container |

**Ubiquitous language (brief — not DDD synonyms):** Job, Pipeline, Node, Plan, Implement, Review,
Human Gate, Pull Request, Repository. Never `Task`, `Workflow`, or `Agent` for `Job`.

### Backend layout (current)

```text
backend/src/
├── model/                    ← Pure TypeScript. No express, SDK, fetch, process.env.
│   ├── job/                  ← Aggregate root: Job (+ JobId, JobStatus, events, JobRepository)
│   ├── pipeline/             ← Pipeline, PipelineNode, NodeType, ExecutionPlan
│   ├── plan/ | review/ | source/
│   ├── runner/               ← NodeRunner, PlanRunner, ImplementRunner, ReviewRunner, PipelineRunner
│   └── shared/               ← Entity, ValueObject, DomainEvent, EventPublisher
├── application/              ← One *Service per use case; orchestration only, no business rules
├── infrastructure/           ← InMemoryJobRepository, *Runner impls, future SDK/DB/SSE adapters
├── ui/                       ← Express routes; zod validation; calls application services
├── config/env.ts             ← Only file that reads process.env (zod-validated)
├── shared/                   ← Result<T,E>, DomainError, Env type
└── main.ts                   ← Wire dependencies once (composition root)
```

### Frontend layout (same rule, lighter today)

```text
frontend/src/
├── application/     ← e.g. GetStatusService
├── infrastructure/  ← e.g. StatusApiClient
├── ui/              ← pages
├── components/      ← presentational UI (ui layer may import)
└── config/container.ts
```

### Tactical patterns in this codebase

| Pattern | Where it lives | Example |
| ------- | -------------- | ------- |
| **Aggregate root** | `model/job/Job.ts` | Only `Job` mutates status; illegal transitions throw |
| **Entity** | `model/shared/Entity.ts` | Base class with `record` / `pullEvents` / `peekEvents` |
| **Value object** | `model/shared/ValueObject.ts` | `JobId`, `JobStatus`, `RepositoryUrl` — immutable, `equals` by value |
| **Domain event** | `model/job/events/*.ts` | `JobCreated`, `PlanProduced`, `HumanApprovalRequested`, … |
| **Repository (port)** | `model/job/JobRepository.ts` | Interface in model; `InMemoryJobRepository` in infrastructure |
| **Outbound port** | `model/shared/EventPublisher.ts` | SSE/persistence adapter in infrastructure |
| **Use case** | `*Service.ts` in application | `CreateJobService`, `RunJobService`, `ApproveHumanGateService` |
| **Inbound adapter** | `ui/http/routes/*` | Express + `sharedSecretAuth`; validate with zod |
| **Outbound adapter (node)** | `infrastructure/runners/*Runner.ts` | One file per `NodeType`; register in composition root |
| **Pipeline orchestration** | `model/runner/PipelineRunner.ts` | Dispatches to `NodeRunner` map — **do not edit** when adding a node type |

Fallible boundaries use `Result<T, E>` from `shared/Result.ts` (e.g. `JobId.parse`, `RunJobService.execute`).

### Dependency flow (agents-kanban)

```text
ui/http/routes          ──depends on──▶  application/*Service
                                              │
                                              ▼
                                    model/Job, model/*Repository (interfaces)
                                              ▲
application/*Service    ──depends on──▶  model interfaces only
                                              ▲
infrastructure/*        ──implements──▶  JobRepository, NodeRunner, EventPublisher, …
```

Enforced by `eslint-plugin-boundaries` (`eslint.config.shared.cjs`): model → model+shared;
application → application+model+shared; infrastructure → infrastructure+model+shared;
ui → ui+application+model+shared(+components on frontend); only `main.ts` / `App.tsx` / `config` may wire everything.

### agents-kanban step-by-step (TypeScript)

Mirror the Java steps below, but with project names and paths.

**Step 1 — Model entities and behavior** (`model/`)

```typescript
// model/job/Job.ts — aggregate root; business rules here
export class Job extends Entity<JobId> {
  static create(task: string, repository: RepositoryUrl, pipeline: Pipeline, config?: JobConfig): Job {
    const job = new Job(JobId.generate(), task, repository, pipeline, config ?? DEFAULT_JOB_CONFIG, JobStatus.Pending);
    job.record(new JobCreated(job.id));
    return job;
  }

  start(): void { this.transition(JobStatus.Running); }
  // approve(), recordPlan(), fail(), finish(), … — all state changes via Job only
}

// model/job/JobId.ts — value object
export class JobId extends ValueObject<JobId> {
  static parse(value: string): Result<JobId, DomainError> { /* … */ }
}
```

**Step 2 — Model interfaces (ports owned by the model)**

```typescript
// model/job/JobRepository.ts
export interface JobRepository {
  findById(id: JobId): Promise<Job | null>;
  findAll(): Promise<Job[]>;
  save(job: Job): Promise<void>;
}

// model/shared/EventPublisher.ts
export interface EventPublisher {
  dispatch(events: DomainEvent[]): Promise<void>;
}

// model/runner/NodeRunner.ts — one implementation per NodeType in infrastructure
export interface NodeRunner {
  readonly nodeType: NodeType;
  run(job: Job, node: PipelineNode): Promise<void>;
}
```

**Step 3 — Input/output at application boundary**

The course uses `Command` / `Response` records in domain. Here, application services take typed
parameters (often inline objects) and return model types or `Result<T, E>` — still no framework types.

```typescript
// application/CreateJobService.ts
export class CreateJobService {
  constructor(private readonly dispatcher: JobEventDispatcher) {}

  async execute(input: {
    task: string;
    repository: RepositoryUrl;
    pipeline: Pipeline;
    config?: JobConfig;
  }): Promise<Job> {
    const job = Job.create(input.task, input.repository, input.pipeline, input.config);
    await this.dispatcher.dispatch(job);
    return job;
  }
}
```

**Step 4 — Application orchestration** (no I/O details, no HTTP)

`JobEventDispatcher` (in `application/`) wraps `JobRepository` + `EventPublisher` to save-then-publish job events atomically. Services that only write inject the dispatcher; services that also read inject the repository separately alongside it.

**Step 5 — UI** (`ui/`)

Validate with zod, map HTTP → service input, map errors to status codes. No business rules.

```typescript
// ui/http/routes/jobsRouter.ts (pattern — wire in createApp from main)
router.post('/jobs', sharedSecretAuth(secret), async (req, res) => {
  const body = createJobSchema.parse(req.body);
  const job = await createJobService.execute({ task: body.task, repository: body.repository, pipeline: body.pipeline });
  res.status(201).json(serializeJob(job));
});
```

**Step 6 — Infrastructure**

```typescript
// infrastructure/runners/CursorPlanRunner.ts — implements PlanRunner (extends NodeRunner)
export class CursorPlanRunner implements PlanRunner {
  readonly nodeType = 'plan' as const;
  async run(job: Job, _node: PipelineNode): Promise<void> {
    const plan = await this.producePlan(job.task, job.repository);
    job.recordPlan(plan); // mutates aggregate through Job API only
  }
}

// infrastructure/persistence/InMemoryJobRepository.ts — implements JobRepository
```

**Adding a pipeline node type:** add `infrastructure/runners/MyNodeRunner.ts`, register in the
`PipelineRunner` runner map at composition time. **Never** change `PipelineRunner` for a new type.

**Plan + Implement:** share one Cursor cloud agent instance (wired in `main.ts`) so plan context
is available during implement.

**Review failure:** non-fatal — job can still reach `Done`; emit `review.failed` via events/SSE.

---

## The Packaging Model Used in This Course

Based on the class diagram, the structure is:

```text
src/
├── domain/               ← Everything pure. No frameworks, no I/O. Nothing here imports from outside.
│   ├── entity/           ← AggregateRoot, Entity, ValueObject, DomainEvent
│   ├── UseCase.java      ← Interface (I). The contract the application layer implements.
│   ├── Repository.java   ← Interface (I). The contract infrastructure implements.
│   ├── EventPublisher.java ← Interface (I). Another outbound contract.
│   ├── DomainService.java  ← Stateless business logic spanning multiple entities.
│   ├── Command.java      ← Input DTO («input»). Crosses into the domain.
│   └── Response.java     ← Output DTO («output»). Crosses out of the domain.
│
├── application/          ← Orchestration. Implements domain interfaces.
│   └── UseCaseImpl.java  ← implements UseCase (domain interface)
│
├── web/                  ← Driving side. Calls the domain through UseCase interface.
│   └── Controller.java   ← handleRequest(): HttpResponse
│
└── infrastructure/       ← Driven side. Implements outbound domain interfaces.
    ├── RepositoryImpl.java     ← implements Repository (domain interface)
    └── EventPublisherImpl.java ← implements EventPublisher (domain interface)
```

> **In agents-kanban:** `domain/` → `model/`, `web/` → `ui/`. Same arrows; different folder names.

### How dependencies flow (from the diagram)

```text
web/Controller           ──depends on──▶  domain/UseCase (interface)
                                                  ▲
application/UseCaseImpl  ──implements──▶  domain/UseCase
application/UseCaseImpl  ──depends on──▶  domain/Repository (interface)
application/UseCaseImpl  ──depends on──▶  domain/EventPublisher (interface)
                                                  ▲                ▲
infrastructure/RepositoryImpl  ──implements──▶  domain/Repository
infrastructure/EventPublisherImpl ──implements──▶ domain/EventPublisher

domain/UseCase           ──depends on──▶  domain/entity/* (AggregateRoot, Entity, etc.)
domain/Repository        ──depends on──▶  domain/entity/*
```

**Solid arrows = compile-time dependency. Dashed arrows = implements.**
Nothing in `domain/` (here: `model/`) imports from `web/`, `application/`, or `infrastructure/`. Ever.

---

## Step-by-Step Implementation

### Step 1 — Define the Domain Entities

Start here. Zero framework annotations allowed.

```java
// domain/entity/Order.java  ← AggregateRoot
public class Order {
    private final OrderId id;
    private final CustomerId customerId;
    private final List<OrderLine> lines = new ArrayList<>();
    private OrderStatus status = OrderStatus.DRAFT;

    public void addLine(Product product, int qty) {
        if (status != OrderStatus.DRAFT)
            throw new IllegalStateException("Cannot modify confirmed order");
        lines.add(new OrderLine(product, qty));
    }

    public void confirm() {
        if (lines.isEmpty()) throw new IllegalStateException("No lines");
        this.status = OrderStatus.CONFIRMED;
    }
}

// domain/entity/Money.java  ← ValueObject (immutable, equality by value)
public record Money(BigDecimal amount, String currency) {
    public Money add(Money other) {
        if (!currency.equals(other.currency)) throw new CurrencyMismatchException();
        return new Money(amount.add(other.amount), currency);
    }
}

// domain/entity/OrderPlaced.java  ← DomainEvent
public record OrderPlaced(OrderId orderId, Instant occurredAt) implements DomainEvent {}
```

---

### Step 2 — Define the Domain Interfaces

These interfaces live in `domain/` and are **owned by the domain**, not by their implementors.

```java
// domain/UseCase.java  ← «I» in the diagram
public interface UseCase<C extends Command, R extends Response> {
    R execute(C command);
}

// Or a specific use case interface:
// domain/CreateOrderUseCase.java
public interface CreateOrderUseCase {
    OrderResponse execute(CreateOrderCommand command);
}

// domain/Repository.java  ← «I» in the diagram
public interface OrderRepository {
    void save(Order order);
    Optional<Order> findById(OrderId id);
}

// domain/EventPublisher.java  ← «I» in the diagram
public interface EventPublisher {
    void publish(DomainEvent event);
}
```

---

### Step 3 — Command and Response DTOs

These are plain data carriers. They cross the domain boundary but contain no business logic.

```java
// domain/Command.java — «input»
public record CreateOrderCommand(String customerId, List<OrderLineRequest> items) {}

// domain/Response.java — «output»
public record OrderResponse(String orderId, String status, BigDecimal total) {}
```

---

### Step 4 — Implement the Use Case (application/)

```java
// application/CreateOrderUseCaseImpl.java
// implements domain/CreateOrderUseCase
public class CreateOrderUseCaseImpl implements CreateOrderUseCase {

    private final OrderRepository repository;    // domain interface — NOT the impl
    private final EventPublisher eventPublisher; // domain interface — NOT the impl

    public CreateOrderUseCaseImpl(OrderRepository repo, EventPublisher pub) {
        this.repository = repo;
        this.eventPublisher = pub;
    }

    @Override
    public OrderResponse execute(CreateOrderCommand command) {
        Order order = new Order(new OrderId(), new CustomerId(command.customerId()));
        command.items().forEach(i -> order.addLine(i.product(), i.qty()));
        order.confirm();

        repository.save(order);
        eventPublisher.publish(new OrderPlaced(order.id(), Instant.now()));

        return new OrderResponse(order.id().value(), order.status().name(), order.total().amount());
    }
}
```

No `@Service`, no `@Autowired`, no HTTP, no SQL. Pure orchestration.

---

### Step 5 — Controller (web/)

```java
// web/OrderController.java
@RestController   // framework annotations are fine here
@RequestMapping("/orders")
public class OrderController {

    private final CreateOrderUseCase createOrder;  // ← depends on domain interface

    public OrderController(CreateOrderUseCase createOrder) {
        this.createOrder = createOrder;
    }

    @PostMapping
    public ResponseEntity<OrderResponse> create(@RequestBody CreateOrderRequest req) {
        CreateOrderCommand cmd = new CreateOrderCommand(req.customerId(), req.items());
        OrderResponse response = createOrder.execute(cmd);
        return ResponseEntity.ok(response);
    }
}
```

The controller knows only about the `CreateOrderUseCase` interface. It never touches `UseCaseImpl`.

---

### Step 6 — Infrastructure Implementations (infrastructure/)

```java
// infrastructure/RepositoryImpl.java
// implements domain/OrderRepository
@Repository
public class RepositoryImpl implements OrderRepository {

    private final JpaOrderRepository jpa;

    @Override
    public void save(Order order) {
        jpa.save(OrderMapper.toJpaEntity(order));  // map domain → JPA entity
    }

    @Override
    public Optional<Order> findById(OrderId id) {
        return jpa.findById(id.value()).map(OrderMapper::toDomain);  // map JPA → domain
    }
}

// infrastructure/EventPublisherImpl.java
// implements domain/EventPublisher
@Component
public class EventPublisherImpl implements EventPublisher {

    private final ApplicationEventPublisher spring;

    @Override
    public void publish(DomainEvent event) {
        spring.publishEvent(event);
    }
}
```

> Always map between the domain model and the JPA entity. Keep `@Entity`, `@Column`, etc.
> out of `domain/entity/`. They are infrastructure details.

---

## Entity vs Value Object vs Aggregate — Quick Rules

| | Entity | Value Object | Aggregate |
| -------- | ---- | ---- | ---- |
| Has identity? | ✅ Yes (`id`) | ❌ No | ✅ Yes (via root) |
| Mutable? | Yes | No (replace it) | Yes (via root only) |
| Equality | By `id` | By all fields | By root `id` |
| Course example | `Order`, `User` | `Money`, `Email`, `Address` | `Order` + `OrderLine`s |
| **agents-kanban** | `Job` (via `Entity<JobId>`) | `JobId`, `JobStatus`, `RepositoryUrl`, `Plan`, … | `Job` owns plan/PR/review state |

An **AggregateRoot** is the only entry point to modify a cluster of entities.
External code may only hold a reference to the root, never to internal entities directly.
Here: call `job.recordPlan(plan)`, not assign `job._plan` from a runner.

---

## Dependency Direction — Final Summary

```text
web/              →  domain/ (UseCase interface)
                           ↑
                  application/ implements it
                  application/ →  domain/ (Repository, EventPublisher interfaces)
                                          ↑
                              infrastructure/ implements them
```

Flow of control:  `Controller` → `UseCaseImpl` → `Domain` → `RepositoryImpl`  
Source code deps: `Controller` → `UseCase«I»` ← `UseCaseImpl` → `Repository«I»` ← `RepositoryImpl`

This is the Dependency Inversion Principle: the direction of source code dependencies
is **opposite** to the direction of control flow at the boundary between domain and infrastructure.

**agents-kanban:** replace `web/` with `ui/`, `domain/` with `model/`, `UseCaseImpl` with `*Service`.

---

## Common Violations

| Violation | Why it's wrong |
| -------- | ---- |
| `Controller` calls `RepositoryImpl` directly | Skips use case, business rules bypassed |
| `UseCaseImpl` imports `HttpServletRequest` | Application layer depends on web framework |
| `Order.java` has `@Entity`, `@Column` | Domain depends on JPA (a detail) |
| `RepositoryImpl.findById()` returns a JPA entity | Infrastructure type leaks into model |
| Business logic inside `@Service` that also does DB calls | SRP violation — mixed concerns |
| **UI route** calls `InMemoryJobRepository` or `CursorPlanRunner` directly | Skips application service; breaks layer boundaries |
| **`Job` state changed** outside `Job` methods (e.g. runner sets status on a plain object) | Invariants bypassed; events not recorded |
| **`model/` imports** `express`, `@cursor/sdk`, `octokit`, or `process.env` | Model must stay pure |
| **New `NodeType`** implemented by editing `PipelineRunner` | Add a `NodeRunner` file + register instead |
| **Infrastructure** imported from `application/` | Application depends on adapters, not interfaces |
| **Wiring** outside `main.ts` / `frontend/src/config/container.ts` | Hides composition root; duplicates dependencies |
| **Synonyms** (`Task`, `Workflow`, `Agent` for job concepts) | Breaks ubiquitous language from the brief |

---

## References

- `references/ddd-patterns.md` — Detailed code examples for all tactical patterns (Java; concepts apply to `model/`)
- `references/context-mapping.md` — Bounded contexts, Ubiquitous Language, ACL
- `CLAUDE.md` (repo root) — Authoritative agents-kanban layer rules, HTTP surface, env vars, and vocabulary
