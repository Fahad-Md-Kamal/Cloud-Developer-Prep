---
title: "Django Models & Migrations in Depth: Fields, Constraints & Safe Schema Changes"
---

# Django Models & Migrations in Depth: Fields, Constraints & Safe Schema Changes

How to describe your data so the *database* protects it, and how to change
a live schema without downtime. The query side is in
[ORM Internals & Performance](django-orm-internals-and-performance.md)
and the [ORM Query Cheat Sheet](django-orm.md). The Postgres side of
indexes and locks is in
[PostgreSQL for Scale](../../../database/architecture/postgresql-for-scale.md).

## 1. "What is a Django model, in plain terms?"

**Answer:** A Python class that stands for one database table. Each
attribute is a column, and each instance is a row.

```python
from django.db import models

class Order(models.Model):
    class Status(models.TextChoices):                    # a fixed set of allowed values
        NEW = "new", "New"
        PAID = "paid", "Paid"
        SHIPPED = "shipped", "Shipped"

    customer = models.ForeignKey("customers.Customer", on_delete=models.PROTECT, related_name="orders")
    status = models.CharField(max_length=10, choices=Status, default=Status.NEW)
    total = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["customer", "-created_at"])]
        constraints = [models.CheckConstraint(condition=models.Q(total__gte=0), name="order_total_non_negative")]

    def __str__(self):
        return f"Order {self.pk}"
```

- **`Order.objects`** is the default *manager*: the doorway for queries
  (`Order.objects.filter(...)`).
- **Primary key:** an automatic `id` is added. New projects should use
  `BigAutoField` (64-bit). Set `DEFAULT_AUTO_FIELD` explicitly.
- **A model is also the single source of truth** for forms, the admin,
  serializers and migrations.

## 2. "Which field types and options do I need to know?"

**Answer:** Choose the field that matches the real data, and say clearly
what may be empty.

| Need | Use | Watch out for |
|---|---|---|
| Short text | `CharField(max_length=...)` | Needs a max length |
| Long text | `TextField` | No length limit |
| Money | `DecimalField` | **Never `FloatField` for money.** Floats round |
| Whole numbers | `IntegerField`, `BigIntegerField` | Use big for counters that may grow |
| Timestamps | `DateTimeField` | Keep `USE_TZ = True` and store UTC |
| Unique IDs | `UUIDField` | Good for public IDs that must not be guessable |
| Flexible data | `JSONField` | Query it, but do not hide structured data in it |
| Files | `FileField`, `ImageField` | Store the file elsewhere (S3), keep the path |

- **`null` vs `blank`:** `null=True` allows `NULL` in the *database*.
  `blank=True` allows an empty value in *forms*. For text fields, prefer
  `blank=True` and no `null`, so "empty" has one meaning (empty string).
- **`default` vs `db_default` (5.0+):** `default` is applied by Python.
  `db_default` is applied by the database, so raw SQL and other writers
  get it too.
- **`choices` with `TextChoices` / `IntegerChoices`:** readable names in
  code, small values in the database.
- **`GeneratedField` (5.0+):** a column the database computes from others.
- **Relationships:**
    - `ForeignKey` (many-to-one), `OneToOneField`, `ManyToManyField`.
    - **`on_delete`** decides what happens when the parent is deleted:
      `CASCADE` (delete children too), `PROTECT` (refuse), `RESTRICT`
      (refuse, with an exception for cascades), `SET_NULL`, `SET_DEFAULT`.
      Choose `PROTECT` for data you cannot lose by accident.
    - **`related_name`** names the reverse accessor (`customer.orders`).
    - **`through=`** on a many-to-many adds a table for extra fields
      (for example the date a member joined a group).

## 3. "How do I make the database enforce my rules?"

**Answer:** Put the rule in `Meta.constraints` and `Meta.indexes`, not only
in Python.

- **Why:** validation in forms or serializers can be skipped by a script,
  a bulk update, or another service. A database constraint cannot be
  skipped.
- **`UniqueConstraint`:** uniqueness, including *conditional* ones.

```python
class Meta:
    constraints = [
        # one active subscription per user, but any number of cancelled ones
        models.UniqueConstraint(fields=["user"], condition=models.Q(status="active"), name="one_active_sub_per_user"),
        models.CheckConstraint(condition=models.Q(end__gt=models.F("start")), name="end_after_start"),
    ]
    indexes = [
        models.Index(fields=["status", "-created_at"]),                       # composite
        models.Index(fields=["created_at"], condition=models.Q(status="new"), name="new_orders_idx"),  # partial
    ]
```

- **Indexes speed reads and slow writes.** Add them for real query
  patterns (what you filter and sort by). Check with `EXPLAIN`.
- **The error you get** is `IntegrityError`. Catch it where you want to
  report "already exists" nicely. This also removes check-then-insert race
  conditions. See
  [`get_or_create` and the race condition](django-orm.md#15-get_or_create-update_or_create-and-the-race-condition).
- **`Model.clean()` and `full_clean()`** run only when you call them (forms
  and the admin do). `save()` does **not** call them.

## 4. "Model inheritance: when is it a good idea?"

**Answer:** Rarely. Prefer composition, and use inheritance for shared
fields.

| Kind | What it does | Use for |
|---|---|---|
| **Abstract base class** | Shares fields and methods. No table of its own | `created_at`/`updated_at` on many models |
| **Multi-table inheritance** | Parent and child each get a table, joined on every query | Almost never. Extra joins surprise people |
| **Proxy model** | Same table, different Python behavior | A different default ordering or admin view |

## 5. "What is a migration, and how does Django create one?"

**Answer:** A migration is a Python file that describes one step of a
schema change. Django builds the steps by comparing your models to the
history it already has.

- **`makemigrations`:** replays all existing migration files in memory to
  get the *last known schema*, compares it with your current models, and
  writes a new file with the differences.
- **`migrate`:** runs migrations that are not yet recorded in the
  `django_migrations` table, in dependency order, and records each one.
- **Dependencies form a graph** (a DAG, Directed Acyclic Graph). Each
  migration lists the ones it needs first. Two developers who each add a
  migration to the same app create two "leaf" nodes. Fix with
  `makemigrations --merge`.
- **Operations** inside a file: `CreateModel`, `AddField`, `AlterField`,
  `RemoveField`, `AddIndex`, `RunPython` (your Python), `RunSQL` (raw SQL),
  and `SeparateDatabaseAndState` (change what Django believes without
  touching the database, for advanced cases).
- **Useful commands:**

```bash
python manage.py makemigrations --check --dry-run   # in CI: fails if a model changed but no migration exists
python manage.py showmigrations                     # which are applied
python manage.py sqlmigrate orders 0007             # the exact SQL, so you can review the locks it takes
python manage.py migrate orders 0006                # roll back to an earlier state (needs reversible steps)
```

- **Never edit a migration that has run in a shared environment.** Add a
  new one instead.
- **Renames:** when you rename a field, `makemigrations` asks "did you
  rename?". Say yes, or it produces *drop column + add column*, which
  **loses the data**. Always read the generated file. Code assistants that
  generate model changes often miss this, so review the SQL with
  `sqlmigrate`.
- **Squash** (`squashmigrations`) merges a long history into fewer files.
  It is housekeeping, not a daily tool.

## 6. "How do I change a live schema without downtime?"

<svg viewBox="0 0 900 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a zero-downtime column rename: expand, dual-write, backfill, switch reads, contract, one safe step at a time" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M170 130 L186 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M346 130 L362 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M522 130 L538 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M698 130 L714 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="90" width="160" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="90" y="117" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">1. Expand</text>
<text x="90" y="134" text-anchor="middle" font-size="11" fill="#1a1a1a">ADD COLUMN new</text>
<text x="90" y="151" text-anchor="middle" font-size="11" fill="#1a1a1a">(nullable)</text>
<rect x="186" y="90" width="160" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="266" y="117" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">2. Dual-write</text>
<text x="266" y="134" text-anchor="middle" font-size="11" fill="#1a1a1a">app writes old</text>
<text x="266" y="151" text-anchor="middle" font-size="11" fill="#1a1a1a">and new</text>
<rect x="362" y="90" width="160" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="442" y="117" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">3. Backfill</text>
<text x="442" y="134" text-anchor="middle" font-size="11" fill="#1a1a1a">copy old into new</text>
<text x="442" y="151" text-anchor="middle" font-size="11" fill="#1a1a1a">in batches</text>
<rect x="538" y="90" width="160" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="618" y="117" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">4. Switch reads</text>
<text x="618" y="134" text-anchor="middle" font-size="11" fill="#1a1a1a">app reads new,</text>
<text x="618" y="151" text-anchor="middle" font-size="11" fill="#1a1a1a">still writes both</text>
<rect x="714" y="90" width="160" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="794" y="117" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">5. Contract</text>
<text x="794" y="134" text-anchor="middle" font-size="11" fill="#1a1a1a">DROP COLUMN old</text>
<text x="794" y="151" text-anchor="middle" font-size="11" fill="#1a1a1a">stop dual-write</text>
<text x="90" y="205" text-anchor="middle" font-size="10" fill="#555">old column: read + write</text>
<text x="90" y="221" text-anchor="middle" font-size="10" fill="#555">new column: empty, unused</text>
<text x="266" y="205" text-anchor="middle" font-size="10" fill="#555">old column: read + write</text>
<text x="266" y="221" text-anchor="middle" font-size="10" fill="#555">new column: written, not read</text>
<text x="442" y="205" text-anchor="middle" font-size="10" fill="#555">old column: read + write</text>
<text x="442" y="221" text-anchor="middle" font-size="10" fill="#555">new column: filled for old rows</text>
<text x="618" y="205" text-anchor="middle" font-size="10" fill="#555">old column: written, not read</text>
<text x="618" y="221" text-anchor="middle" font-size="10" fill="#555">new column: read + write</text>
<text x="794" y="205" text-anchor="middle" font-size="10" fill="#555">old column: gone</text>
<text x="794" y="221" text-anchor="middle" font-size="10" fill="#555">new column: the only column</text>
<text x="450" y="36" text-anchor="middle" font-size="13" font-weight="bold" fill="#555">Every step is safe to deploy on its own, and every step can be rolled back</text>
<rect x="7" y="87" width="166" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0178;0.0267;0.1333;0.1422;1" dur="22.5s" repeatCount="indefinite"/></rect>
<rect x="183" y="87" width="166" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2;0.2089;0.3333;0.3422;1" dur="22.5s" repeatCount="indefinite"/></rect>
<rect x="359" y="87" width="166" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3822;0.3911;0.5156;0.5244;1" dur="22.5s" repeatCount="indefinite"/></rect>
<rect x="535" y="87" width="166" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5644;0.5733;0.6978;0.7067;1" dur="22.5s" repeatCount="indefinite"/></rect>
<rect x="711" y="87" width="166" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7467;0.7556;0.88;0.8889;1" dur="22.5s" repeatCount="indefinite"/></rect>
<text x="450" y="290" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0267;0.0356;0.1511;0.16;1" dur="22.5s" repeatCount="indefinite"/>Add the new column as nullable. Old code ignores it, so nothing breaks</text>
<text x="450" y="290" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2089;0.2178;0.3333;0.3422;1" dur="22.5s" repeatCount="indefinite"/>Deploy code that writes both columns. During the rollout, old and new code both work</text>
<text x="450" y="290" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3911;0.4;0.5156;0.5244;1" dur="22.5s" repeatCount="indefinite"/>A data migration copies existing rows into the new column, in small batches</text>
<text x="450" y="290" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5733;0.5822;0.6978;0.7067;1" dur="22.5s" repeatCount="indefinite"/>Deploy code that reads the new column. Still writes both, so you can roll back</text>
<text x="450" y="290" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7556;0.7644;0.88;0.8889;1" dur="22.5s" repeatCount="indefinite"/>Once nothing reads the old column, drop it in a later release</text>
<g opacity="0"><animateMotion dur="22.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.16;0.2089;1" path="M90 130 L266 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.16;0.1667;0.2022;0.2089;1" dur="22.5s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="22.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.3422;0.3911;1" path="M266 130 L442 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3422;0.3489;0.3844;0.3911;1" dur="22.5s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="22.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.5244;0.5733;1" path="M442 130 L618 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5244;0.5311;0.5667;0.5733;1" dur="22.5s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="22.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.7067;0.7556;1" path="M618 130 L794 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7067;0.7133;0.7489;0.7556;1" dur="22.5s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** Split one risky change into several small, safe ones
(sometimes called *expand and contract*), and deploy code between them.

- **The core problem:** during a rolling deploy, old and new code run at
  the same time against the same database. A change that breaks the old
  code (dropping a column it still reads) causes errors mid-deploy.
- **Rename a column safely:**
    1. **Expand:** add the new column as nullable.
    2. **Dual-write:** deploy code that writes both columns.
    3. **Backfill:** copy old values to the new column, in batches.
    4. **Switch reads:** deploy code that reads the new column.
    5. **Contract:** drop the old column in a *later* release.
- **Database locks are the hidden danger.** Many `ALTER TABLE` commands
  take a lock that blocks all queries on the table until they finish. On a
  large, busy table that is an outage. Habits that help:
    - **Add indexes concurrently** on PostgreSQL: `AddIndexConcurrently`
      from `django.contrib.postgres.operations`, with `atomic = False` on
      the migration.
    - **Adding a column with a constant default** is fast on modern
      PostgreSQL, but changing a column's *type* usually rewrites the
      whole table. Plan those as expand and contract.
    - **Adding `NOT NULL`** to a big table scans it. Add as nullable,
      backfill, then enforce (a `CHECK ... NOT VALID` constraint then
      `VALIDATE` is the careful way).
    - **Set a lock timeout** so a migration fails fast instead of queueing
      behind a long query and blocking everyone behind it.
- **Run migrations as one job, before the new code starts,** not inside
  every web worker at startup. See
  [Settings & Deployment](django-settings-and-deployment.md).

```python
# A data migration that backfills in batches and can be reversed
from django.db import migrations

def copy_name(apps, schema_editor):
    Customer = apps.get_model("customers", "Customer")          # historical model, not the live one
    qs = Customer.objects.filter(full_name="").order_by("pk")
    while True:
        batch = list(qs.values_list("pk", "name")[:1000])
        if not batch:
            break
        for pk, name in batch:
            Customer.objects.filter(pk=pk).update(full_name=name)

class Migration(migrations.Migration):
    dependencies = [("customers", "0012_add_full_name")]
    operations = [migrations.RunPython(copy_name, migrations.RunPython.noop)]   # noop = reverse does nothing
```

- **Use the historical model** (`apps.get_model`), never import the real
  model into a migration. The real model changes over time and old
  migrations would break.
- **Large backfills** do not belong in a migration that holds a
  transaction. Run them as a separate batched job.
- **Test migrations** on a copy of production-sized data, and in CI run
  them from an empty database to the latest.

## 7. Interview Questions You're Likely to Get Asked

**Models**

- "`null=True` vs `blank=True`?" — expects database vs form validation (§2).
- "Why not `FloatField` for money?" — expects binary rounding; use
  `DecimalField` (§2).
- "How do you guarantee uniqueness under concurrency?" — expects a
  database `UniqueConstraint` and handling `IntegrityError` (§3).
- "What does `on_delete=PROTECT` do and when do you pick it?" — expects
  refusing deletion of a referenced row (§2).

**Migrations**

- "How does `makemigrations` know what changed?" — expects replaying
  migration history into a state and diffing with the models (§5).
- "How would you rename a heavily used column with no downtime?" —
  expects expand, dual-write, backfill, switch, contract (§6).
- "A migration is slow and blocks the site. Why?" — expects table-level
  locks and rewrites, and the concurrent index option (§6).
- "Why use `apps.get_model` in a data migration?" — expects the
  historical model, so the migration stays valid as models evolve (§6).

## Code Samples

No dedicated code samples for this page. The model in §1 and the data
migration in §6 are complete. To see what a migration really does:

```bash
python manage.py makemigrations orders
python manage.py sqlmigrate orders 0001
python manage.py migrate orders && python manage.py showmigrations orders
```
