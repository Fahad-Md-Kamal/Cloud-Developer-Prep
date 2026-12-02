---
title: "Django Views, Forms & Templates: Class-Based Views, Validation & Template Partials"
---

# Django Views, Forms & Templates: Class-Based Views, Validation & Template Partials

The "page-building" half of Django: how a view collects data, how a form
checks input, and how a template turns it into HTML. If you build APIs
only, read this for the validation ideas, then continue with
[Django & DRF](django-drf.md). Builds on the
[Request Lifecycle](django-request-lifecycle-and-middleware.md).

## 1. "Function views or class-based views?"

**Answer:** Both work. Use a function view for simple or unusual logic,
and class-based generic views for standard create, read, update and
delete screens.

```python
# Function-based: explicit, easy to read
def order_detail(request, order_id):
    order = get_object_or_404(Order.objects.select_related("customer"), pk=order_id)
    return render(request, "orders/detail.html", {"order": order})

# Class-based: the framework supplies the standard parts
class OrderDetailView(LoginRequiredMixin, DetailView):
    model = Order
    template_name = "orders/detail.html"
    def get_queryset(self):
        return super().get_queryset().select_related("customer")
```

- **How a class-based view works:** `as_view()` returns an ordinary view
  function. On each request it creates a **new instance**, then calls
  `dispatch()`, which calls the method named after the HTTP method
  (`get()`, `post()`, ...).
- **Generic views:** `ListView`, `DetailView`, `CreateView`, `UpdateView`,
  `DeleteView`, `FormView`, `TemplateView`. Each is small methods you
  override: `get_queryset()`, `get_context_data()`, `form_valid()`.
- **Mixins and order:** Python resolves methods left to right
  (the MRO, Method Resolution Order). Put `LoginRequiredMixin` and other
  permission mixins **first**, then the generic view last:
  `class V(LoginRequiredMixin, PermissionRequiredMixin, UpdateView)`.
- **State warning:** never keep per-request data as a class attribute
  (`class V: items = []`). It is shared across requests.
- **When class-based views hurt:** deep mixin chains are hard to follow.
  If you keep overriding five methods, a function view may be clearer.
- **Decorators for function views:** `@login_required`,
  `@require_http_methods`, `@permission_required`.

## 2. "How does a Django form validate input?"

<svg viewBox="0 10 900 370" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of Django form handling: valid submissions are saved and redirected while invalid ones are shown again with errors, both at once" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="10" y="150" width="100" height="70" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="60" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Browser</text>
<text x="60" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">submits POST</text>
<rect x="160" y="150" width="150" height="70" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="235" y="180.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">FormView</text>
<text x="235" y="197.5" text-anchor="middle" font-size="11" fill="#1a1a1a">post()</text>
<rect x="360" y="150" width="190" height="70" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="455" y="172" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">form.is_valid()</text>
<text x="455" y="189" text-anchor="middle" font-size="11" fill="#1a1a1a">clean_fields, clean_&lt;field&gt;,</text>
<text x="455" y="206" text-anchor="middle" font-size="11" fill="#1a1a1a">clean()</text>
<rect x="620" y="60" width="190" height="64" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="715" y="87.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">form_valid()</text>
<text x="715" y="104.5" text-anchor="middle" font-size="11" fill="#1a1a1a">save(), redirect</text>
<rect x="620" y="246" width="190" height="64" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="715" y="273.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">form_invalid()</text>
<text x="715" y="290.5" text-anchor="middle" font-size="11" fill="#1a1a1a">re-render with errors</text>
<text x="60" y="28" text-anchor="start" font-size="11" font-weight="bold" fill="#2e7d4f">302 redirect to the success page (Post/Redirect/Get)</text>
<text x="60" y="354" text-anchor="start" font-size="11" font-weight="bold" fill="#a02622">200: the same form again, with the user's values and error messages</text>
<circle cx="224.88" cy="368" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<text x="234.88" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">valid: saved, then redirect</text>
<circle cx="425.2" cy="368" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<text x="435.2" y="372" text-anchor="start" font-size="11" fill="#1a1a1a">invalid: same page again, with errors</text>
<path d="M110 185 L160 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M310 185 L360 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M550 170 L620 92" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M550 200 L620 278" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M60 175 L235 175 L455 175 L715 92" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M60 200 L235 200 L455 200 L715 278" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M715 60 L715 38 L60 38 L60 150" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M715 310 L715 332 L60 332 L60 220" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="157" y="147" width="156" height="76" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4048;0.463;0.6376;0.6958;1" dur="3.436s" repeatCount="indefinite"/></rect>
<rect x="357" y="147" width="196" height="76" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.0582;0.2197;0.2779;0.9869;1;1;1;1" dur="3.436s" repeatCount="indefinite"/></rect>
<rect x="617" y="57" width="196" height="70" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.709;0.7672;0.9418;1;1" dur="3.436s" repeatCount="indefinite"/></rect>
<rect x="617" y="243" width="196" height="70" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.446;0.5043;0.6792;0.7376;1" dur="3.4293s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="6.8721s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8836;1" path="M60 175 L235 175 L455 175 L715 92"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0364;0.8472;0.8836;1" dur="6.8721s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0146;0.508;0.5225;1" dur="6.8721s" repeatCount="indefinite"/>POST valid data</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5225;0.5371;0.869;0.8836;1" dur="6.8721s" repeatCount="indefinite"/>all checks pass</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8836;0.8836;0.8836;0.8836;1" dur="6.8721s" repeatCount="indefinite"/>save()</text></g>
<g opacity="0"><animateMotion dur="6.8721s" begin="-3.436s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8836;1" path="M60 175 L235 175 L455 175 L715 92"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0364;0.8472;0.8836;1" dur="6.8721s" begin="-3.436s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.8586s" begin="-0.9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8834;1" path="M60 200 L235 200 L455 200 L715 278"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0365;0.8469;0.8834;1" dur="6.8586s" begin="-0.9s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0146;0.509;0.5236;1" dur="6.8586s" repeatCount="indefinite"/>POST bad data</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5236;0.5381;0.8688;0.8834;1" dur="6.8586s" repeatCount="indefinite"/>ValidationError</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.9s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8834;0.8834;0.8834;0.8834;1" dur="6.8586s" repeatCount="indefinite"/>errors</text></g>
<g opacity="0"><animateMotion dur="6.8586s" begin="-4.3293s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8834;1" path="M60 200 L235 200 L455 200 L715 278"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0365;0.8469;0.8834;1" dur="6.8586s" begin="-4.3293s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="8.7727s" begin="-0.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8176;1" path="M715 60 L715 38 L60 38 L60 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0285;0.7891;0.8176;1" dur="8.7727s" begin="-0.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0114;0.8062;0.8176;1" dur="8.7727s" repeatCount="indefinite"/>redirect</text></g>
<g opacity="0"><animateMotion dur="8.7727s" begin="-1.5s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8176;1" path="M715 310 L715 332 L60 332 L60 220"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0285;0.7891;0.8176;1" dur="8.7727s" begin="-1.5s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.5s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0114;0.8062;0.8176;1" dur="8.7727s" repeatCount="indefinite"/>form shown again</text></g>
</svg>

**Answer:** A form takes raw submitted strings, runs a fixed series of
checks, and exposes either clean Python values or error messages.

```python
class OrderForm(forms.ModelForm):
    class Meta:
        model = Order
        fields = ["customer", "status", "total"]        # list fields explicitly, never "__all__"

    def clean_total(self):                               # one field
        total = self.cleaned_data["total"]
        if total > 100_000:
            raise forms.ValidationError("Orders above 100,000 need approval.")
        return total

    def clean(self):                                     # across fields
        data = super().clean()
        if data.get("status") == "shipped" and not data.get("customer"):
            self.add_error("customer", "A shipped order needs a customer.")
        return data
```

- **The pipeline when you call `form.is_valid()`:**
    1. Each field converts and checks its own value (`clean_fields`).
    2. Each `clean_<field>()` method runs.
    3. The form-wide `clean()` runs.
    4. Valid data is in `form.cleaned_data`. Errors are in `form.errors`.
- **Never read `request.POST` directly.** Use `cleaned_data`. It is
  validated and converted (for example to `Decimal` or `date`).
- **Safe against over-posting:** list `fields` explicitly. With
  `"__all__"`, adding a model field later (such as `is_admin`) silently
  makes it settable by users (a *mass assignment* bug).
- **Post/Redirect/Get:** after a successful POST, redirect. Then a browser
  refresh does not submit the form twice. The diagram shows this: valid
  data redirects, invalid data re-renders the same page with errors.
- **CSRF:** every POST form needs `{% csrf_token %}`. See
  [Auth, Sessions & Security](django-auth-sessions-and-security.md).
- **Files:** the form tag needs `enctype="multipart/form-data"`, and the
  view passes `request.FILES`.
- **Formsets** handle several forms of the same kind on one page
  (an invoice's line items).
- **Forms outside HTML:** a `Form` is also a general validation tool. DRF
  serializers play the same role for APIs. See
  [Serializers in Depth](django-drf.md#2-serializers-in-depth).

## 3. "How do Django templates work, and what protects against XSS?"

**Answer:** The template engine fills in variables and runs simple tags.
It **escapes** values by default, which blocks most script injection.

```django
{% extends "base.html" %}
{% load static %}
{% block content %}
  <h1>{{ order.customer.name }}</h1>                       {# escaped automatically #}
  {% for item in order.items.all %}
    <li>{{ item.name }} - {{ item.price|floatformat:2 }}</li>
  {% empty %}
    <li>No items.</li>
  {% endfor %}
  <form method="post">{% csrf_token %}{{ form.as_p }}<button>Save</button></form>
{% endblock %}
```

- **Syntax:** `{{ variable }}`, `{% tag %}`, `{{ value|filter }}`,
  `{# comment #}`.
- **Auto-escaping:** `<script>` in a user's name becomes harmless text.
  The dangerous exceptions are the `|safe` filter and `mark_safe()`. Use
  them only on content you generated yourself, never on user input. See
  [OWASP Top 10](../../../security/owasp-top-10-in-depth.md).
- **Inheritance:** a base template defines `{% block %}` holes. Child
  templates `{% extends %}` it and fill them.
- **Template engines:** Django's own language (DTL) is the default and
  deliberately limited (little logic in templates). Jinja2 is supported
  if you need more power.
- **Context processors** add variables to every template (`request`,
  `user`, `messages`). Add yours in `settings.TEMPLATES`, sparingly,
  because they run on every render.
- **Loading and speed:** in production the *cached template loader* keeps
  compiled templates in memory (on by default when `DEBUG=False`).
- **Keep logic out of templates.** Compute in the view or a model method.
  Watch for hidden queries: `{{ order.customer.name }}` and
  `{% for ... order.items.all %}` query unless you used
  `select_related` or `prefetch_related`. See
  [N+1](django-orm-internals-and-performance.md#3-what-is-the-n1-problem-and-how-do-i-fix-it).
- **Custom tags and filters:** put them in an app's `templatetags/`
  folder, then `{% load my_tags %}`.

## 4. "What are template partials?" (Django 6.0)

**Answer:** Named, reusable pieces inside one template file. They help
when you want to render *just a fragment* of a page.

```django
{% partialdef order_row %}
  <tr id="order-{{ order.pk }}"><td>{{ order.customer.name }}</td><td>{{ order.total }}</td></tr>
{% endpartialdef %}

<table>
  {% for order in orders %}{% partial order_row %}{% endfor %}
</table>
```

- **Render one partial from a view** using `template_name#partial_name`
  (for example `"orders/list.html#order_row"`).
- **Why it matters:** a pattern with HTMX (a small library that swaps page
  fragments) lets a button update one row without a full page reload, with
  no JavaScript framework. Before 6.0 this needed a third-party package.
- **Check your version:** this needs Django 6.0 or newer.

## 5. "What other building blocks should I know?"

- **`get_object_or_404()` / `get_list_or_404()`:** fetch or return 404 in
  one line.
- **`redirect()` and `reverse()`:** use URL *names*, not hard-coded paths.
- **Messages framework:** one-time notices ("Order saved") stored in the
  session or a cookie, shown on the next page.
- **Pagination:** `Paginator` / `ListView.paginate_by` for lists. For very
  large tables use keyset pagination (see the ORM page).
- **Static files:** `{% load static %}{% static "app.css" %}`. In
  production they are served by a proxy or CDN. See
  [Settings & Deployment](django-settings-and-deployment.md).
- **Server-rendered vs API plus a JavaScript app:** server-rendered pages
  with Django templates (and HTMX for small interactions) are simple and
  fast to build and good for SEO (Search Engine Optimization). A separate
  front end fits highly interactive apps. See
  [Choosing a Python Web Framework](../choosing-a-python-web-framework.md).

## 6. Interview Questions You're Likely to Get Asked

**Views**

- "How does `as_view()` work?" — expects it returns a function that
  creates an instance per request and calls `dispatch()` (§1).
- "Why put `LoginRequiredMixin` first?" — expects MRO order, so the check
  runs before the view's own methods (§1).
- "Function views or class-based views?" — expects a judgment: generic
  views for standard CRUD, functions for custom logic (§1).

**Forms and templates**

- "What happens inside `form.is_valid()`?" — expects field cleaning,
  `clean_<field>`, then `clean()` (§2).
- "Why is `fields = '__all__'` risky?" — expects mass assignment (§2).
- "How does Django prevent XSS in templates?" — expects auto-escaping, and
  that `|safe` and `mark_safe` bypass it (§3).
- "Why redirect after a successful POST?" — expects Post/Redirect/Get to
  prevent double submits (§2).

## Code Samples

No dedicated code samples for this page. The view, form and template
snippets above fit together in a small app. Create it with:

```bash
python manage.py startapp orders
# add "orders" to INSTALLED_APPS, wire urls, then render /orders/<id>/ with the snippets above
```
