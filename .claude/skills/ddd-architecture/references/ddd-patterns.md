# DDD Tactical Patterns — Detailed Reference

## Entity

Has a unique identity that persists across state changes. Two entities are equal if their IDs match,
regardless of their other attributes.

```java
public class User {
    private final UserId id;   // identity — never changes
    private String email;       // attributes — can change
    private String name;

    public User(UserId id, String email, String name) {
        this.id = Objects.requireNonNull(id);
        this.email = Objects.requireNonNull(email);
        this.name = Objects.requireNonNull(name);
    }

    // Business behavior lives here
    public void changeEmail(String newEmail) {
        validate(newEmail);
        this.email = newEmail;
        // could raise a domain event here
    }

    @Override
    public boolean equals(Object o) {
        if (!(o instanceof User u)) return false;
        return id.equals(u.id);  // identity-based equality
    }
}
```

---

## Value Object

No identity. Immutable. Equality by value. Replace instead of mutate.

```java
public record Money(BigDecimal amount, String currency) {

    // Validate on construction
    public Money {
        Objects.requireNonNull(amount);
        Objects.requireNonNull(currency);
        if (amount.compareTo(BigDecimal.ZERO) < 0)
            throw new IllegalArgumentException("Amount cannot be negative");
    }

    // Returns new instance — never mutates
    public Money add(Money other) {
        if (!this.currency.equals(other.currency))
            throw new CurrencyMismatchException();
        return new Money(this.amount.add(other.amount), this.currency);
    }
}
```

Good candidates: `Email`, `Address`, `PhoneNumber`, `Percentage`, `DateRange`, `OrderId` (yes, IDs too).

---

## Aggregate

A cluster of entities and value objects treated as a single unit for data changes.
The **Aggregate Root** is the only entry point from outside.

Rules:
- External objects may only hold a reference to the root.
- All invariants of the aggregate are enforced by the root.
- One transaction = one aggregate (usually).

```java
// Aggregate Root
public class Order {
    private final OrderId id;
    private final List<OrderLine> lines = new ArrayList<>();
    private OrderStatus status;

    // Only the root exposes methods to mutate the aggregate
    public void addLine(Product product, int quantity) {
        if (status != OrderStatus.DRAFT)
            throw new IllegalStateException("Cannot modify a confirmed order");
        lines.add(new OrderLine(product, quantity));
    }

    public void confirm() {
        if (lines.isEmpty()) throw new IllegalStateException("Order has no lines");
        this.status = OrderStatus.CONFIRMED;
        // raise domain event
    }

    public Money total() {
        return lines.stream()
            .map(OrderLine::subtotal)
            .reduce(Money.ZERO, Money::add);
    }
}

// Part of the aggregate — not accessible directly from outside
class OrderLine {
    private final Product product;
    private final int quantity;

    Money subtotal() {
        return product.price().multiply(quantity);
    }
}
```

---

## Domain Service

Stateless. Contains business logic that doesn't naturally fit inside one entity or value object.
Takes domain objects as input and output.

```java
// Not a Spring @Service (that would add a framework dependency to domain)
// Just a plain class
public class TransferService {

    public void transfer(Account from, Account to, Money amount) {
        from.debit(amount);   // each account enforces its own invariants
        to.credit(amount);
        // Both operations must succeed — this is the domain's transactional concern
    }
}
```

---

## Repository (Port)

Provides collection-like access to aggregates. Always an interface in the domain layer.
The implementation lives in the infrastructure (driven adapter).

```java
// domain/ports/outbound/OrderRepository.java
public interface OrderRepository {
    void save(Order order);
    Optional<Order> findById(OrderId id);
    List<Order> findByCustomer(CustomerId customerId);
    void delete(OrderId id);
}
```

```java
// adapters/driven/persistence/JpaOrderRepository.java
public class JpaOrderRepository implements OrderRepository {

    @Override
    public void save(Order order) {
        OrderJpaEntity entity = OrderMapper.toJpa(order);
        jpa.save(entity);
    }

    @Override
    public Optional<Order> findById(OrderId id) {
        return jpa.findById(id.value())
                  .map(OrderMapper::toDomain);
    }
}
```

---

## Domain Event

Represents something that happened in the domain. Named in the past tense. Immutable.
Used to decouple side effects (e.g. send email) from the core domain logic.

```java
public record OrderConfirmed(
    OrderId orderId,
    CustomerId customerId,
    Money total,
    Instant occurredAt
) implements DomainEvent {}
```

The aggregate raises events; the application layer (use case) publishes them:

```java
// Inside Order.confirm()
public void confirm() {
    this.status = OrderStatus.CONFIRMED;
    this.events.add(new OrderConfirmed(id, customerId, total(), Instant.now()));
}

// Inside the use case, after saving:
order.confirm();
orderRepository.save(order);
order.events().forEach(eventPublisher::publish);
```

---

## Mapper Pattern

Keeps framework annotations (JPA, Jackson) out of the domain model.

```java
public class OrderMapper {

    public static OrderJpaEntity toJpa(Order order) {
        OrderJpaEntity e = new OrderJpaEntity();
        e.setId(order.id().value());
        e.setStatus(order.status().name());
        // map lines...
        return e;
    }

    public static Order toDomain(OrderJpaEntity e) {
        return new Order(
            new OrderId(e.getId()),
            OrderStatus.valueOf(e.getStatus()),
            mapLines(e.getLines())
        );
    }
}
```

---

## Typical Command/Response DTO

Use cases receive plain input objects (Commands) and return plain output objects (Responses).
These are NOT domain objects. They cross the boundary between adapters and the application layer.

```java
// Input
public record CreateOrderCommand(String customerId, List<OrderLineRequest> items) {}

// Output
public record OrderSummary(String orderId, String status, BigDecimal total) {}
```

The controller maps HTTP request → Command, calls the use case, then maps Response → HTTP response.
