# Bounded Contexts and Context Mapping

## What is a Bounded Context?

A Bounded Context is a boundary within which a particular domain model applies.
The same word can mean different things in different contexts — and that's OK.

Example: "Customer" in the Orders context is not the same as "Customer" in the Billing context.
They have different attributes, different rules, different lifecycles.

---

## Why Split into Bounded Contexts?

- Prevents one team's changes from breaking another team's model
- Each context can be deployed, scaled, and owned independently
- Allows different technology choices per context
- Keeps models focused and coherent (Ubiquitous Language stays meaningful)

---

## Context Mapping Patterns

### Shared Kernel
Two contexts share a small subset of the domain model.
Use sparingly — it creates tight coupling.

```
[OrdersCtx] ←── shared: ProductId, CustomerId ──→ [InventoryCtx]
```

### Customer/Supplier
One context (Supplier) produces data that another (Customer) consumes.
The Supplier must accommodate the Customer's needs.

```
[OrdersCtx / Supplier]  →  [ShippingCtx / Customer]
```

### Anti-Corruption Layer (ACL) ← Most important for this course
Translates between two models so neither needs to know about the other.
Protects the downstream context from the upstream's model.

```java
// In the Orders context, consuming from the external Billing system:
public class BillingAcl {

    private final BillingHttpClient billingClient;  // speaks Billing's language

    // Returns Orders context's own concept of an Invoice
    public Invoice getInvoiceForOrder(OrderId orderId) {
        BillingInvoiceDto dto = billingClient.fetchInvoice(orderId.value());
        return new Invoice(                            // translate to our model
            new InvoiceId(dto.getBillingRef()),
            Money.of(dto.getTotalCents(), "USD"),
            dto.isPaid() ? InvoiceStatus.PAID : InvoiceStatus.PENDING
        );
    }
}
```

### Open Host Service + Published Language
The upstream context exposes a stable, versioned API (REST, events) that any downstream can use.
Common for platform teams or public services.

---

## Typical Multi-Context Layout (monorepo)

```
src/
├── orders/           ← Bounded Context: Orders
│   ├── domain/
│   ├── application/
│   └── adapters/
│
├── billing/          ← Bounded Context: Billing
│   ├── domain/
│   ├── application/
│   └── adapters/
│
└── shared-kernel/    ← Only genuinely shared primitives (e.g. UserId, Money)
    └── domain/
```

Rule: `orders/` must NOT import from `billing/domain/`. Integration goes through ACL or events.

---

## Domain Events for Cross-Context Integration

Domain events are the preferred way to communicate between bounded contexts without coupling.

```
[OrdersCtx]  ──publishes──▶  OrderConfirmed (event)
                                    │
                                    ▼
                   [BillingCtx]  listens ──▶ creates Invoice
                   [ShippingCtx] listens ──▶ schedules Delivery
```

Each context reacts to the event independently. Neither knows about the other.

```java
// In BillingCtx: subscribes to events from OrdersCtx
@EventListener
public void on(OrderConfirmedEvent event) {
    // translate to billing's language
    CreateInvoiceCommand cmd = new CreateInvoiceCommand(
        event.orderId().value(),
        event.total()
    );
    createInvoiceUseCase.execute(cmd);
}
```

---

## Ubiquitous Language

Every bounded context has its own language — the terms used by domain experts and developers alike.
Code class names, method names, and variable names should reflect this language exactly.

| Context | Term | Meaning |
|---|---|---|
| Orders | `Customer` | Person who places orders |
| Billing | `Account` | Financial entity tied to a customer |
| Shipping | `Recipient` | Person at the delivery address |

These are different models for what might be the "same person" in the real world.
**Do not share a single `User` entity across all contexts.** That path leads to a God Object.
