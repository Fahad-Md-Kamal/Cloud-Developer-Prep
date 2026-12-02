---
title: "Django ORM Internals & Performance: QuerySets, N+1, Transactions & Measuring"
---

# Django ORM Internals & Performance: QuerySets, N+1, Transactions & Measuring

How a QuerySet really becomes SQL, why one innocent loop can run hundreds
of queries, and how to find and fix slow data access. This page explains
*why*. The [ORM Query Cheat Sheet](django-orm.md) gives the *recipes*
(`F()`, `Subquery`, window functions). Models are in
[Models & Migrations](django-models-and-migrations.md). The database side
(plans, indexes) is in
[PostgreSQL for Scale](../../../database/architecture/postgresql-for-scale.md).

## 1. "What is a QuerySet, really?"

**Answer:** A description of a query that has not run yet.

```python
qs = Order.objects.filter(status="paid").order_by("-created_at")   # no SQL has run
qs = qs.filter(total__gt=100)                                       # still no SQL: a new QuerySet
for order in qs:                                                    # NOW one SQL query runs
    print(order.total)
```

- **Lazy:** building a QuerySet only records conditions. It costs nothing
  until something needs the data.
- **Chaining creates new QuerySets** (they are immutable). `qs.filter()`
  does not change `qs`.
- **What triggers a query:** iterating, `list()`, `len()`, `bool()`
  (as in `if qs:`), `repr()` (a shell prints it), slicing with a step,
  and methods that return one value (`get()`, `first()`, `count()`,
  `exists()`, `aggregate()`).
- **Result cache:** once a QuerySet is evaluated, Django keeps the rows in
  that object. Iterating it again does not query again. A fresh chain
  (`qs.all()`) does.
- **Cheap answers:** `qs.exists()` is much cheaper than `if qs:` (fetches
  one row vs all). `qs.count()` is cheaper than `len(qs)` (a `COUNT(*)`
  vs loading everything). But if you already loaded the rows, `len()` is
  free.
- **Surprise:** a QuerySet inside a template, such as
  `{% for o in customer.orders.all %}`, runs queries at render time. That
  is a common hidden N+1 (next sections).

## 2. "How does Python become SQL?"

**Answer:** A pipeline inside Django turns your filters into a query
tree, then a compiler writes the SQL.

1. Method calls build an internal **`Query`** object (tables, conditions,
   ordering).
2. The **SQL compiler** for your database turns that into a SQL string
   plus a list of **parameters**.
3. The database driver sends them separately. Values are never pasted into
   the text, which is why the ORM protects you from SQL injection.
4. Rows come back and become **model instances**.

- **See the SQL without running it:** `print(qs.query)`.
- **See the plan:** `qs.explain(analyze=True)`, then read it using
  [PostgreSQL for Scale](../../../database/architecture/postgresql-for-scale.md).
- **Raw SQL escape hatch:** `Model.objects.raw(...)` or
  `connection.cursor()`. **Always pass parameters** (`%s`), never format
  strings. See [Raw SQL escape hatches](django-orm.md#16-raw-sql-escape-hatches).

## 3. "What is the N+1 problem, and how do I fix it?"

<svg viewBox="0 0 900 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of the N+1 query problem: a loop sends a query per row while select_related or prefetch_related needs only one or two queries" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="6" y="6" width="436" height="270" rx="10" fill="#fdf4f3" stroke="#d9534f"/>
<rect x="458" y="6" width="436" height="270" rx="10" fill="#f2faf5" stroke="#3f8f5a"/>
<circle cx="260.24" cy="302" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="398.96" cy="302" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="550" cy="302" r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="1.5"/>
<path d="M164 137 L300 137" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M616 137 L752 137" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M164 120 L300 120" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M300 155 L164 155" fill="none" stroke="#e8a09d" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M616 125 L752 125" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M752 155 L616 155" fill="none" stroke="#17a2b8" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="24" y="100" width="140" height="74" rx="8" fill="#ffffff" stroke="#d9534f"/>
<text x="94" y="124" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Django view</text>
<text x="94" y="141" text-anchor="middle" font-size="11" fill="#1a1a1a">for b in books:</text>
<text x="94" y="158" text-anchor="middle" font-size="11" fill="#1a1a1a">  b.author.name</text>
<rect x="300" y="100" width="120" height="74" rx="8" fill="#ffffff" stroke="#d9534f"/>
<text x="360" y="132.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Database</text>
<text x="360" y="149.5" text-anchor="middle" font-size="11" fill="#1a1a1a">PostgreSQL</text>
<rect x="476" y="100" width="140" height="74" rx="8" fill="#ffffff" stroke="#3f8f5a"/>
<text x="546" y="124" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Django view</text>
<text x="546" y="141" text-anchor="middle" font-size="11" fill="#1a1a1a">books.select_related</text>
<text x="546" y="158" text-anchor="middle" font-size="11" fill="#1a1a1a">  ('author')</text>
<rect x="752" y="100" width="120" height="74" rx="8" fill="#ffffff" stroke="#3f8f5a"/>
<text x="812" y="132.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Database</text>
<text x="812" y="149.5" text-anchor="middle" font-size="11" fill="#1a1a1a">PostgreSQL</text>
<text x="224" y="30" text-anchor="middle" font-size="14" font-weight="bold" fill="#a02622">Without prefetching: N+1 queries</text>
<text x="676" y="30" text-anchor="middle" font-size="14" font-weight="bold" fill="#2e7d4f">With select_related / prefetch_related</text>
<text x="224" y="215" text-anchor="middle" font-size="12" font-weight="bold" fill="#a02622">1 query for the list + 1 query per row</text>
<text x="224" y="238" text-anchor="middle" font-size="14" font-weight="bold" fill="#a02622">100 books = 101 round trips</text>
<text x="224" y="258" text-anchor="middle" font-size="11" fill="#555">each trip costs network time and a database round</text>
<text x="676" y="215" text-anchor="middle" font-size="12" font-weight="bold" fill="#2e7d4f">1 query (JOIN) or 2 queries (prefetch)</text>
<text x="676" y="238" text-anchor="middle" font-size="14" font-weight="bold" fill="#2e7d4f">100 books = 1 or 2 round trips</text>
<text x="676" y="258" text-anchor="middle" font-size="11" fill="#555">same data, a fraction of the time</text>
<text x="270.24" y="306" text-anchor="start" font-size="11" fill="#1a1a1a">one query per row</text>
<text x="408.96" y="306" text-anchor="start" font-size="11" fill="#1a1a1a">single joined query</text>
<text x="560" y="306" text-anchor="start" font-size="11" fill="#1a1a1a">result rows</text>
<rect x="297" y="97" width="126" height="80" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;1;1;1;1;1;1;1;1" dur="0.1276s" repeatCount="indefinite"/></rect>
<rect x="295" y="95" width="130" height="84" rx="11" fill="none" stroke="#e8a09d" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;1;1;1;1;1;1;1;1" dur="0.1276s" repeatCount="indefinite"/></rect>
<rect x="749" y="97" width="126" height="80" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2275;0.2918;0.485;0.5494;1" dur="3.1067s" repeatCount="indefinite"/></rect>
<rect x="747" y="95" width="130" height="84" rx="11" fill="none" stroke="#17a2b8" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6137;0.6781;0.8712;0.9356;1" dur="3.1067s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="0.7658s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9347;1" path="M164 120 L300 120"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0748;0.8599;0.9347;1" dur="0.7658s" begin="-0s" repeatCount="indefinite"/><circle r="5" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.1306;0.8041;0.9347;1" dur="0.7658s" repeatCount="indefinite"/>SELECT author WHERE id=?</text></g>
<g opacity="0"><animateMotion dur="0.7658s" begin="-0.1276s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9347;1" path="M164 120 L300 120"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0748;0.8599;0.9347;1" dur="0.7658s" begin="-0.1276s" repeatCount="indefinite"/><circle r="5" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="0.7658s" begin="-0.2553s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9347;1" path="M164 120 L300 120"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0748;0.8599;0.9347;1" dur="0.7658s" begin="-0.2553s" repeatCount="indefinite"/><circle r="5" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="0.7658s" begin="-0.3829s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9347;1" path="M164 120 L300 120"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0748;0.8599;0.9347;1" dur="0.7658s" begin="-0.3829s" repeatCount="indefinite"/><circle r="5" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="0.7658s" begin="-0.5105s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9347;1" path="M164 120 L300 120"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0748;0.8599;0.9347;1" dur="0.7658s" begin="-0.5105s" repeatCount="indefinite"/><circle r="5" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="0.7658s" begin="-0.6382s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9347;1" path="M164 120 L300 120"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0748;0.8599;0.9347;1" dur="0.7658s" begin="-0.6382s" repeatCount="indefinite"/><circle r="5" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="0.7658s" begin="-0.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9347;1" path="M300 155 L164 155"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0748;0.8599;0.9347;1" dur="0.7658s" begin="-0.1s" repeatCount="indefinite"/><circle r="4" fill="#e8a09d" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.1306;0.8041;0.9347;1" dur="0.7658s" repeatCount="indefinite"/>1 row</text></g>
<g opacity="0"><animateMotion dur="0.7658s" begin="-0.2276s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9347;1" path="M300 155 L164 155"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0748;0.8599;0.9347;1" dur="0.7658s" begin="-0.2276s" repeatCount="indefinite"/><circle r="4" fill="#e8a09d" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="0.7658s" begin="-0.3553s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9347;1" path="M300 155 L164 155"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0748;0.8599;0.9347;1" dur="0.7658s" begin="-0.3553s" repeatCount="indefinite"/><circle r="4" fill="#e8a09d" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="0.7658s" begin="-0.4829s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9347;1" path="M300 155 L164 155"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0748;0.8599;0.9347;1" dur="0.7658s" begin="-0.4829s" repeatCount="indefinite"/><circle r="4" fill="#e8a09d" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="0.7658s" begin="-0.6105s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9347;1" path="M300 155 L164 155"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0748;0.8599;0.9347;1" dur="0.7658s" begin="-0.6105s" repeatCount="indefinite"/><circle r="4" fill="#e8a09d" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="0.7658s" begin="-0.7382s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.9347;1" path="M300 155 L164 155"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0748;0.8599;0.9347;1" dur="0.7658s" begin="-0.7382s" repeatCount="indefinite"/><circle r="4" fill="#e8a09d" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="3.1067s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.2918;1" path="M616 125 L752 125"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0233;0.2685;0.2918;1" dur="3.1067s" begin="-0s" repeatCount="indefinite"/><circle r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0322;0.2597;0.2918;1" dur="3.1067s" repeatCount="indefinite"/>SELECT book JOIN author</text></g>
<g opacity="0"><animateMotion dur="3.1067s" begin="-1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.2918;1" path="M752 155 L616 155"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0233;0.2685;0.2918;1" dur="3.1067s" begin="-1s" repeatCount="indefinite"/><circle r="6" fill="#17a2b8" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0322;0.2597;0.2918;1" dur="3.1067s" repeatCount="indefinite"/>all rows at once</text></g>
</svg>

**Answer:** One query to get a list, then one more query *per item* to get
something related. 100 rows become 101 queries.

```python
# BAD: 1 query for books, then 1 query per book for its author
for book in Book.objects.all():
    print(book.title, book.author.name)

# GOOD for ForeignKey / OneToOne: one query with a JOIN
for book in Book.objects.select_related("author"):
    print(book.title, book.author.name)

# GOOD for reverse FK / ManyToMany: two queries, joined in Python
for author in Author.objects.prefetch_related("books"):
    print(author.name, [b.title for b in author.books.all()])
```

| Tool | How | Use for |
|---|---|---|
| `select_related` | SQL `JOIN`, one query | Following a `ForeignKey` or `OneToOneField` forward |
| `prefetch_related` | A second query using `IN (...)`, matched up in Python | Reverse foreign keys and many-to-many |
| `Prefetch(..., queryset=...)` | Same, with your own filter or ordering | Prefetching only some related rows |

- **Why it hurts:** each query has a network round trip and database
  overhead, even when it returns one row. Total time grows with the row
  count.
- **It hides well:** the code looks like plain attribute access. It
  passes tests with 5 rows, then slows production with 5,000.
- **Detect it:** compare the number of queries to the number of rows.
  Tools in §6.
- **Do not over-fix:** `select_related` over many wide tables can fetch
  far more data than needed. Combine it with `only()` or `values()`.
- **AI-assisted code:** generated views and serializers often loop over
  related objects without these calls. Check the query count of every new
  list endpoint (§6).
- More patterns: [Query Loading Patterns](django-orm.md#1-query-loading-patterns)
  and the [live N+1 example](django-orm.md#practice-notes-from-live-session).

## 4. "How do I fetch and write less data?"

**Answer:** Ask for only what you need, and do bulk work in the database.

- **Fetch less:**
    - `only("id", "title")` / `defer("body")`: skip columns (but touching a
      deferred field later triggers a query).
    - `values()` / `values_list()`: plain dicts or tuples, no model
      objects. Much lighter for reports and exports.
- **Process large results in chunks:** `iterator(chunk_size=2000)` streams
  rows instead of loading them all. Note that with a connection pooler in
  *transaction* mode (PgBouncer), server-side cursors can fail, so set
  `DISABLE_SERVER_SIDE_CURSORS`.
- **Write in bulk:**
    - `bulk_create(objs, batch_size=1000)` and `bulk_update(...)`: few
      queries instead of many. They skip `save()` and signals.
    - `qs.update(...)` and `qs.delete()` run one SQL statement, also
      without `save()` and per-object signals.
    - `F()` expressions let the database do the arithmetic, so concurrent
      updates do not overwrite each other: `update(stock=F("stock") - 1)`.
- **Count carefully:** `COUNT(*)` on a large table is slow. Do not show
  exact totals on huge lists if an estimate will do.
- **Pagination:** `OFFSET 100000` makes the database read and skip 100,000
  rows. For deep paging, use *keyset* pagination (`WHERE id < last_seen`).

## 5. "How do transactions work in Django?"

**Answer:** By default each query commits at once (*autocommit*). You wrap
related changes in `atomic()` so they succeed or fail together.

```python
from django.db import transaction

def checkout(cart):
    with transaction.atomic():                      # BEGIN ... COMMIT, or ROLLBACK on exception
        order = Order.objects.create(customer=cart.customer, total=cart.total)
        for item in cart.items.select_for_update():     # lock these rows until the end
            item.product.stock = F("stock") - item.qty
            item.product.save(update_fields=["stock"])
        transaction.on_commit(lambda: send_receipt.enqueue(order_id=order.pk))   # only after COMMIT
```

- **`atomic()` can nest.** The inner block becomes a savepoint, so it can
  roll back alone.
- **`ATOMIC_REQUESTS = True`** wraps every view in a transaction. Simple,
  but it holds a database connection and locks for the whole request.
  Many teams use explicit `atomic()` blocks instead.
- **`transaction.on_commit(callback)`** runs the function only if the
  transaction commits. **Use it to enqueue tasks, send emails and publish
  events.** Otherwise the worker may run before the data exists, or run
  for work that was rolled back. See
  [Caching, Async & Background Tasks](django-caching-async-and-tasks.md).
- **`select_for_update()`** locks rows (`nowait=True` or `skip_locked=True`
  change the waiting behavior). It works only inside `atomic()`. Lock the
  fewest rows, for the shortest time, in a consistent order, or you risk
  *deadlocks*. See
  [Transactions and Locking](django-orm.md#9-transactions-and-locking).
- **Keep transactions short:** no HTTP calls or slow work inside them.
- **Catching errors inside `atomic()`:** if you catch a database error
  inside the block, the transaction is already broken on PostgreSQL. Put
  the `try` *outside* the `atomic()`, or use a nested `atomic()`.

## 6. "How do I find slow or excessive queries?"

**Answer:** Measure the query count and time per request, on realistic
data.

- **`django-debug-toolbar`** (development): lists queries per request,
  flags duplicates.
- **`assertNumQueries(n)`** in tests: fails if a view starts running more
  queries than expected. This guards against N+1 regressions.
- **`CaptureQueriesContext`** and `connection.queries` (with `DEBUG=True`):
  inspect the SQL a block runs.
- **Logging:** set the `django.db.backends` logger to `DEBUG` in development.
- **In production:** the database's slow query log
  (`log_min_duration_statement` on PostgreSQL), `pg_stat_statements`, and
  an APM (Application Performance Monitoring) tool or OpenTelemetry. See
  [Distributed Tracing](../../../distributed-systems/distributed-tracing.md).
- **Test with realistic data.** A table of 20 rows hides every problem.
- **Order of fixes:** remove N+1, add the right index, fetch fewer
  columns, cache (see the caching page), and only then scale hardware.

## 7. "Is the async ORM truly async?"

**Answer:** The *interface* is async. Most backends still run the query on
a worker thread.

- **Async methods:** `await Model.objects.aget(...)`, `acreate`,
  `acount`, `afirst`, and `async for obj in qs:`.
- **Under the hood** Django runs the synchronous database call in a thread
  (`sync_to_async`) for most drivers, so the event loop is not blocked, but
  you are not getting a fully async database stack.
- **Rule:** inside an `async def` view, use the `a`-methods. Calling the
  sync ORM there raises `SynchronousOnlyOperation`.
- **When it helps:** when the view also waits on other network calls it can
  run concurrently. A view that only runs ORM queries gains little.
  Details in [Caching, Async & Background Tasks](django-caching-async-and-tasks.md).

## 8. Interview Questions You're Likely to Get Asked

**QuerySets**

- "Is a QuerySet evaluated when you create it?" — expects no; it is lazy
  and runs on iteration, `len`, `bool` and similar (§1).
- "`exists()` vs `if qs:`, `count()` vs `len()`?" — expects the cheaper
  database-side check when you do not need the rows (§1).

**Performance**

- "What is N+1 and how do you fix it?" — expects the loop-and-query
  example, then `select_related` or `prefetch_related` (§3).
- "`select_related` vs `prefetch_related`?" — expects JOIN in one query vs
  second query joined in Python; forward FK vs reverse and many-to-many (§3).
- "How would you process 10 million rows?" — expects `iterator()`,
  `values_list`, batching, and the pooler caveat (§4).
- "How do you stop N+1 returning later?" — expects `assertNumQueries`
  tests and reviewing query counts (§6).

**Transactions**

- "What does `atomic()` do, and what are savepoints?" — expects
  all-or-nothing blocks with nested rollback points (§5).
- "Why use `transaction.on_commit` for a Celery task?" — expects
  enqueueing only after the data is committed (§5).
- "How do you prevent two users buying the last item?" — expects
  `select_for_update` or an atomic `F()` update with a condition (§4, §5).

## Code Samples

No dedicated code samples for this page. A quick way to *see* N+1:

```python
from django.db import connection, reset_queries
from django.conf import settings
settings.DEBUG = True; reset_queries()

books = list(Book.objects.all()[:50])
names = [b.author.name for b in books]       # triggers one query per book
print(len(connection.queries))               # 51

reset_queries()
books = list(Book.objects.select_related("author")[:50])
names = [b.author.name for b in books]
print(len(connection.queries))               # 1
```
