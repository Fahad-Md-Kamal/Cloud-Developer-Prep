(function () {
  'use strict';

  // ---------- Config ----------
  const CERTS = [
    ['CLF-C02', 'Cloud Practitioner', 'Foundational'],
    ['AIF-C01', 'AI Practitioner', 'Foundational'],
    ['SAA-C03', 'Solutions Architect – Associate', 'Associate'],
    ['DVA-C02', 'Developer – Associate', 'Associate'],
    ['SOA-C02', 'CloudOps Engineer (SysOps) – Associate', 'Associate'],
    ['DEA-C01', 'Data Engineer – Associate', 'Associate'],
    ['MLA-C01', 'Machine Learning Engineer – Associate', 'Associate'],
    ['SAP-C02', 'Solutions Architect – Professional', 'Professional'],
    ['DOP-C02', 'DevOps Engineer – Professional', 'Professional'],
    ['ANS-C01', 'Advanced Networking – Specialty', 'Specialty'],
    ['SCS-C02', 'Security – Specialty', 'Specialty']
  ];
  const SERVICES = {
    'Compute': ['Amazon EC2', 'AWS Lambda', 'Amazon ECS', 'Amazon EKS', 'AWS Fargate', 'AWS Elastic Beanstalk', 'AWS Batch'],
    'Storage': ['Amazon S3', 'Amazon EBS', 'Amazon EFS', 'Amazon FSx', 'AWS Storage Gateway', 'AWS Backup'],
    'Database': ['Amazon RDS', 'Amazon Aurora', 'Amazon DynamoDB', 'Amazon ElastiCache', 'Amazon Redshift', 'Amazon DocumentDB', 'Amazon Neptune'],
    'Networking': ['Amazon VPC', 'Elastic Load Balancing', 'Amazon Route 53', 'Amazon CloudFront', 'AWS Transit Gateway', 'AWS Direct Connect', 'AWS Site-to-Site VPN', 'AWS Global Accelerator', 'Amazon API Gateway'],
    'Security and identity': ['AWS IAM', 'AWS Organizations', 'AWS KMS', 'AWS Secrets Manager', 'Amazon Cognito', 'AWS WAF', 'AWS Shield', 'Amazon GuardDuty', 'AWS Config', 'AWS CloudTrail', 'AWS Security Hub', 'AWS IAM Identity Center'],
    'Integration': ['Amazon SQS', 'Amazon SNS', 'Amazon EventBridge', 'AWS Step Functions', 'Amazon Kinesis', 'Amazon MSK'],
    'Management and DevOps': ['Amazon CloudWatch', 'AWS CloudFormation', 'AWS Systems Manager', 'AWS CDK', 'AWS CodePipeline', 'AWS Control Tower'],
    'Analytics and ML': ['Amazon Athena', 'AWS Glue', 'Amazon EMR', 'Amazon OpenSearch Service', 'Amazon SageMaker', 'Amazon Bedrock']
  };
  const OTHER_SVC = '__other__';
  const DIFF_HINT = {
    Beginner: 'Core definitions and basic service knowledge.',
    Intermediate: 'Real exam level for the chosen certification.',
    Advanced: 'Harder than the real exam: trade-offs, edge cases, close distractors.',
    Expert: 'Tricky internals and multi-service designs, for a final stress test.'
  };
  // Defaults are only suggestions; the model field is editable.
  const PROVIDERS = {
    anthropic: { model: 'claude-sonnet-5-5' },
    openai: { model: 'gpt-4.1', base: 'https://api.openai.com/v1' },
    gemini: { model: 'gemini-2.5-flash' },
    compat: { model: '', base: '' }
  };
  const LS_HIST = 'examgen.v1';
  const LS_CFG = 'examgen.cfg.v1';
  const $ = id => document.getElementById(id);
  const S = { mode: 'aws', cert: 'SAA-C03', certName: '', topic: '', focus: '', diff: 'Intermediate', count: 15, style: '', qs: [], i: 0, picks: [], checked: false, saved: false };
  let busy = false;

  // ---------- Storage ----------
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function ssGet(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } }

  // ---------- Provider settings ----------
  function cfgRead() {
    return {
      provider: $('provider').value,
      model: $('model').value.trim(),
      base: $('base').value.trim().replace(/\/+$/, ''),
      key: $('key').value.trim(),
      remember: $('remember').checked
    };
  }
  function cfgSave() {
    const c = cfgRead();
    const all = lsGet(LS_CFG);
    all.provider = c.provider;
    all.remember = c.remember;
    all.byProvider = all.byProvider || {};
    all.byProvider[c.provider] = { model: c.model, base: c.base, key: c.remember ? c.key : '' };
    lsSet(LS_CFG, all);
    ssSet('examgen.key.' + c.provider, c.key);
  }
  function cfgLoadProvider(p) {
    const all = lsGet(LS_CFG);
    const saved = (all.byProvider || {})[p] || {};
    const d = PROVIDERS[p];
    $('model').value = saved.model || d.model || '';
    $('base').value = saved.base || d.base || '';
    $('key').value = saved.key || ssGet('examgen.key.' + p);
    $('base-row').classList.toggle('hidden', p !== 'compat');
    $('model').placeholder = p === 'compat' ? 'model id, e.g. anthropic/claude-sonnet-4.5' : '';
  }
  ['provider', 'model', 'base', 'key', 'remember'].forEach(id => $(id).addEventListener('change', () => { if (id !== 'provider') cfgSave(); }));
  $('provider').addEventListener('change', () => {
    const all = lsGet(LS_CFG); all.provider = $('provider').value; lsSet(LS_CFG, all);
    cfgLoadProvider($('provider').value);
    resetDomains();
  });

  // ---------- LLM call (browser direct to the provider) ----------
  async function llm(prompt, maxTokens, signal) {
    const c = cfgRead();
    if (!c.model) throw new Error('Enter a model name in the provider settings.');
    if (c.provider !== 'compat' && !c.key) throw new Error('Enter your API key in the provider settings.');
    let url, headers = { 'content-type': 'application/json' }, body;
    if (c.provider === 'anthropic') {
      url = 'https://api.anthropic.com/v1/messages';
      headers['x-api-key'] = c.key;
      headers['anthropic-version'] = '2023-06-01';
      headers['anthropic-dangerous-direct-browser-access'] = 'true';
      body = { model: c.model, max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] };
    } else if (c.provider === 'gemini') {
      url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(c.model) + ':generateContent';
      headers['x-goog-api-key'] = c.key;
      body = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: maxTokens } };
    } else {
      const base = c.provider === 'openai' ? PROVIDERS.openai.base : c.base;
      if (!base) throw new Error('Enter the base URL for your OpenAI-compatible provider.');
      url = base + '/chat/completions';
      if (c.key) headers['authorization'] = 'Bearer ' + c.key;
      body = { model: c.model, messages: [{ role: 'user', content: prompt }] };
    }
    let res;
    try {
      res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal });
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('Cancelled or timed out.');
      throw new Error('Network error. Check the base URL, your connection, and that the provider allows browser (CORS) requests.');
    }
    const raw = await res.text();
    let data; try { data = JSON.parse(raw); } catch (e) { data = null; }
    if (!res.ok) {
      const m = data && (data.error && (data.error.message || data.error) || data.message) || raw.slice(0, 200);
      throw new Error('Provider error ' + res.status + ': ' + (typeof m === 'string' ? m : JSON.stringify(m)));
    }
    let text = '';
    if (c.provider === 'anthropic') text = (data.content || []).map(b => b.text || '').join('');
    else if (c.provider === 'gemini') text = ((((data.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || '').join('');
    else text = (((data.choices || [])[0] || {}).message || {}).content || '';
    if (!text) throw new Error('The provider returned an empty answer.');
    return text;
  }

  function parseJSON(text) {
    let t = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    try { return JSON.parse(t); } catch (e) { }
    const a = t.indexOf('['), b = t.lastIndexOf(']');
    if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { } }
    throw new Error('The model did not return valid JSON. Try again, or pick a stronger model.');
  }

  // ---------- UI helpers ----------
  function show(w) { for (const id of ['setup', 'quiz', 'result']) $(id).classList.toggle('hidden', id !== w); }
  function err(m) { const e = $('err'); e.textContent = m || ''; e.classList.toggle('hidden', !m); }
  function seg(id, fn) {
    $(id).addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      for (const x of $(id).children) x.setAttribute('aria-pressed', x === b);
      fn(b.dataset.v);
    });
  }

  const certSel = $('cert');
  for (const g of ['Foundational', 'Associate', 'Professional', 'Specialty']) {
    const og = document.createElement('optgroup'); og.label = g;
    CERTS.filter(c => c[2] === g).forEach(c => {
      const o = document.createElement('option'); o.value = c[0]; o.textContent = c[0] + ' · ' + c[1]; og.append(o);
    });
    certSel.append(og);
  }
  const svcSel = $('svc');
  for (const [g, list] of Object.entries(SERVICES)) {
    const og = document.createElement('optgroup'); og.label = g;
    list.forEach(s => { const o = document.createElement('option'); o.value = s; o.textContent = s; og.append(o); });
    svcSel.append(og);
  }
  const oo = document.createElement('option'); oo.value = OTHER_SVC; oo.textContent = 'Other (type a name)…'; svcSel.append(oo);
  svcSel.value = 'Amazon S3';
  const svcName = () => svcSel.value === OTHER_SVC ? $('svc-other').value.trim() : svcSel.value;
  svcSel.addEventListener('change', () => { $('svc-other-row').classList.toggle('hidden', svcSel.value !== OTHER_SVC); hist(); });
  $('svc-other').addEventListener('input', hist);
  certSel.value = S.cert;
  $('diff-hint').textContent = DIFF_HINT[S.diff];

  seg('mode', v => { S.mode = v; $('aws-box').classList.toggle('hidden', v !== 'aws'); $('service-box').classList.toggle('hidden', v !== 'service'); $('custom-box').classList.toggle('hidden', v !== 'custom'); hist(); });
  seg('diff', v => { S.diff = v; $('diff-hint').textContent = DIFF_HINT[v]; });
  const certLabel = () => { const c = CERTS.find(x => x[0] === certSel.value); return c ? c[0] + ' ' + c[1] : certSel.value; };

  // ---------- Progress history ----------
  function histKey() {
    if (S.mode === 'aws') return certSel.value;
    if (S.mode === 'service' && svcName()) return 'svc:' + svcName();
    return '';
  }
  function hist() {
    const box = $('hist');
    const key = histKey();
    if (!key) { box.classList.add('hidden'); return; }
    const h = lsGet(LS_HIST)[key] || [];
    if (!h.length) { box.classList.add('hidden'); return; }
    const avg = Math.round(h.reduce((a, x) => a + x.p, 0) / h.length);
    const last = h[h.length - 1];
    const dom = {};
    h.forEach(x => Object.entries(x.d || {}).forEach(([k, v]) => { const t = dom[k] || (dom[k] = [0, 0]); t[0] += v[0]; t[1] += v[1]; }));
    const weak = Object.entries(dom).filter(e => e[1][1] >= 3).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 2);
    box.textContent = '';
    const a = document.createElement('div');
    const b = document.createElement('b'); b.textContent = key.replace(/^svc:/, '') + ' history: ';
    a.append(b, h.length + ' exam' + (h.length > 1 ? 's' : '') + ', average ' + avg + '%, last ' + last.p + '% (' + last.df + ').');
    box.append(a);
    if (weak.length) {
      const w = document.createElement('div');
      w.textContent = 'Weakest so far: ' + weak.map(e => e[0] + ' (' + Math.round(e[1][0] / e[1][1] * 100) + '%)').join(', ');
      box.append(w);
    }
    box.classList.remove('hidden');
  }

  // ---------- Domain focus list (asked from the model on demand) ----------
  const DOMAIN_CACHE = {};
  function resetDomains() { $('focus').length = 1; }
  function fillDomains(list) {
    resetDomains();
    list.forEach(d => { const o = document.createElement('option'); o.value = d; o.textContent = 'Only: ' + d; $('focus').append(o); });
  }
  async function loadDomains() {
    const code = certSel.value;
    if (DOMAIN_CACHE[code]) { fillDomains(DOMAIN_CACHE[code]); return; }
    const c = cfgRead();
    if (c.provider !== 'compat' && !c.key) return;
    try {
      const t = await llm('List the official exam domains (with approximate percentage weights) of the AWS Certified exam ' + certLabel() + ' (exam code ' + code + '). Return ONLY a JSON array of short strings like "Design Secure Architectures (30%)". If unsure, return [].', 600);
      const v = parseJSON(t);
      if (Array.isArray(v) && v.every(x => typeof x === 'string')) { DOMAIN_CACHE[code] = v; if (certSel.value === code) fillDomains(v); }
    } catch (e) { /* optional feature; ignore */ }
  }
  certSel.addEventListener('change', () => { resetDomains(); hist(); loadDomains(); });
  $('key').addEventListener('change', loadDomains);

  // ---------- Question generation ----------
  function valid(q) {
    if (!q || typeof q.question !== 'string' || typeof q.explanation !== 'string') return false;
    if (!Array.isArray(q.options) || q.options.length < 4 || q.options.length > 6 || !q.options.every(o => typeof o === 'string')) return false;
    if (!Array.isArray(q.answers) || q.answers.length < 1 || q.answers.length > 3) return false;
    return q.answers.every(a => Number.isInteger(a) && a >= 0 && a < q.options.length) && new Set(q.answers).size === q.answers.length;
  }

  function buildPrompt(extra) {
    const aws = S.mode === 'aws';
    const svc = S.mode === 'service';
    const target = svc
      ? 'the AWS service "' + S.service + '"' + (S.svcFocus ? ', focusing on: ' + S.svcFocus : '') + '. This is an in-depth knowledge test of the service itself, NOT tied to any certification. Cover how it works internally, key features and configuration options, default behaviours and gotchas, quotas and limits, pricing model and cost drivers, security (IAM, encryption, networking), high availability and failure modes, integrations with other services, monitoring, and troubleshooting. Use current service names and features as best you know them; avoid specific numbers you are not sure about.'
      : aws
      ? 'the AWS Certified exam "' + S.certName + '" (exam code ' + S.cert + '). ' + (S.focus ? 'Focus ONLY on this domain: ' + S.focus + '.' : 'Spread questions across ALL official exam domains, roughly in proportion to their official weights.') + ' Use the current official exam guide as best you know it: domains, in-scope services, current service names and limits. Write in the style of real AWS exams: a short scenario with requirements (cost, operational overhead, security, availability, performance), then ask for the MOST cost-effective / LEAST operational overhead / MOST secure solution, etc.'
      : 'the topic "' + S.topic + '".';
    return 'You are an expert certification exam writer. Write a practice exam for ' + target + '\n\n' +
      'Difficulty: ' + S.diff + '\nNumber of questions: ' + S.count + '\nStyle: ' + S.style + '\n' + (extra || '') + '\n\n' +
      'Difficulty guide:\n' +
      '- Beginner: core definitions and basic facts; one-step reasoning.\n' +
      '- Intermediate: ' + (aws ? 'matches the real exam level for this certification' : svc ? 'solid working knowledge: configuration choices, common mistakes, typical designs' : 'applying concepts, comparing options, spotting common mistakes') + '.\n' +
      '- Advanced: harder than the real exam; multi-step reasoning, trade-offs, edge cases, close distractors.\n' +
      '- Expert: subtle internals, tricky edge cases, multi-service design judgement; distractors plausible to a practitioner.\n\n' +
      'Rules:\n' +
      '- Each question has 4 or 5 options. Most have exactly one correct answer. About 15-20% are multiple-response: state "Choose TWO." (or THREE) at the end of the question text, and list every correct index in "answers".\n' +
      '- Wrong options must be plausible, not silly. Spread correct positions randomly.\n' +
      '- Cover different sub-topics; no duplicate questions.\n' +
      '- Be factually accurate. If unsure about a detail, do not ask about it.\n' +
      '- Do not put "A)" labels inside option text.\n' +
      '- "domain": the exam domain (short name) or sub-topic this question belongs to.\n' +
      '- "explanation": 2-4 sentences: why the right answer(s) are right and why the most tempting wrong one is wrong.\n\n' +
      'Return ONLY a JSON array of ' + S.count + ' objects, no markdown fence, no commentary:\n' +
      '[{"domain":"...","question":"...","options":["...","...","...","..."],"answers":[0],"explanation":"..."}]\n' +
      '"answers" holds the 0-based indexes of every correct option.';
  }

  async function generate(extra) {
    if (busy) return;
    busy = true; err('');
    cfgSave();
    const btn = $('go'); btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span>Writing ' + S.count + ' questions…';
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 240000);
    try {
      const text = await llm(buildPrompt(extra), Math.min(16000, 1500 + S.count * 650), ctl.signal);
      const val = parseJSON(text);
      const arr = (Array.isArray(val) ? val : (val && val.questions)) || [];
      const qs = arr.filter(valid);
      if (!qs.length) throw new Error('The model returned no usable questions. Try again.');
      S.qs = qs; S.i = 0; S.picks = qs.map(() => []); S.checked = false; S.saved = false;
      render(); show('quiz');
    } catch (e) {
      err(e.message || 'Something went wrong generating the exam.');
      show('setup');
    } finally {
      clearTimeout(timer);
      busy = false; btn.disabled = false; btn.textContent = 'Generate exam';
    }
  }

  // ---------- Quiz ----------
  const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const isRight = k => same(S.picks[k], S.qs[k].answers);

  function render() {
    const q = S.qs[S.i], n = S.qs.length, multi = q.answers.length > 1;
    $('prog').style.width = (S.i / n * 100) + '%';
    $('qmeta').textContent = 'Question ' + (S.i + 1) + ' of ' + n + ' · ' + S.diff;
    let right = 0; for (let k = 0; k < S.i; k++) if (isRight(k)) right++;
    $('score-live').textContent = 'Score: ' + right + '/' + S.i;
    $('qtext').textContent = q.question;
    $('pickhint').textContent = multi ? 'Select ' + q.answers.length + ' answers' : '';
    const box = $('opts'); box.textContent = '';
    q.options.forEach((o, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'opt'; b.dataset.k = k;
      const l = document.createElement('b'); l.textContent = 'ABCDEF'[k];
      const t = document.createElement('span'); t.textContent = o;
      b.append(l, t); box.append(b);
    });
    $('exp').classList.add('hidden');
    S.checked = false;
    const nx = $('next'); nx.disabled = true; nx.textContent = 'Check answer';
  }

  $('opts').addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b || S.checked) return;
    const q = S.qs[S.i], k = +b.dataset.k; let p = S.picks[S.i];
    if (q.answers.length === 1) p = [k];
    else p = p.includes(k) ? p.filter(x => x !== k) : (p.length < q.answers.length ? [...p, k] : p);
    S.picks[S.i] = p;
    [...$('opts').children].forEach((x, j) => x.classList.toggle('sel', p.includes(j)));
    $('next').disabled = p.length !== q.answers.length;
  });

  function next() {
    const q = S.qs[S.i];
    if (!S.checked) {
      if (S.picks[S.i].length !== q.answers.length) return;
      S.checked = true;
      const p = S.picks[S.i];
      [...$('opts').children].forEach((b, k) => {
        b.disabled = true; b.classList.remove('sel');
        if (q.answers.includes(k)) b.classList.add('ok');
        else if (p.includes(k)) b.classList.add('bad');
      });
      const ex = $('exp');
      ex.textContent = (isRight(S.i) ? 'Correct. ' : 'Incorrect. ') + q.explanation;
      ex.classList.remove('hidden');
      $('next').textContent = S.i === S.qs.length - 1 ? 'See results' : 'Next question';
    } else if (S.i < S.qs.length - 1) { S.i++; render(); }
    else finish();
  }
  $('next').addEventListener('click', next);
  document.addEventListener('keydown', e => {
    if ($('quiz').classList.contains('hidden') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (!S.checked && /^[1-6]$/.test(e.key)) { const b = $('opts').children[+e.key - 1]; if (b) b.click(); }
    else if (e.key === 'Enter' && !$('next').disabled) { e.preventDefault(); next(); }
  });

  const optText = (q, arr) => arr.map(i => 'ABCDEF'[i] + '. ' + q.options[i]).join('  |  ');

  function finish() {
    const n = S.qs.length;
    const right = S.qs.filter((q, k) => isRight(k)).length;
    const pct = Math.round(right / n * 100);
    $('rmeta').textContent = (S.mode === 'aws' ? S.cert + ' ' + S.certName : S.mode === 'service' ? S.service : S.topic) + ' · ' + S.diff;
    $('rscore').textContent = right + ' / ' + n + '  (' + pct + '%)';
    const pass = S.mode === 'aws' ? (pct >= 72 ? 'Above the usual 70-75% pass zone. ' : 'Below the usual 70-75% pass zone. ') : '';
    $('rmsg').textContent = pass + (pct >= 90 ? 'Excellent. Try a harder level.' : pct >= 70 ? 'Solid. Review the misses below.' : pct >= 50 ? 'Getting there. Study the explanations.' : 'Needs work. Try an easier level or study the topic first.');
    $('retry-wrong').classList.toggle('hidden', right === n);

    const dom = {};
    S.qs.forEach((q, k) => { const d = String(q.domain || 'General').slice(0, 80); const t = dom[d] || (dom[d] = [0, 0]); t[1]++; if (isRight(k)) t[0]++; });
    const dbox = $('domains'); dbox.textContent = '';
    const wrap = document.createElement('div'); wrap.className = 'dom';
    Object.entries(dom).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).forEach(([d, v]) => {
      const r = v[0] / v[1];
      const l = document.createElement('span'); l.textContent = d;
      const s = document.createElement('span'); s.textContent = v[0] + '/' + v[1];
      const tr = document.createElement('div'); tr.className = 'track';
      const f = document.createElement('i'); f.style.width = Math.round(r * 100) + '%'; f.style.background = r >= .7 ? 'var(--ok)' : r >= .5 ? 'var(--accent)' : 'var(--bad)';
      tr.append(f); wrap.append(l, s, tr);
    });
    dbox.append(wrap);

    const rv = $('review'); rv.textContent = '';
    S.qs.forEach((q, k) => {
      const ok = isRight(k);
      const d = document.createElement('div'); d.className = 'rev';
      const h = document.createElement('div'); h.style.cssText = 'font-weight:600;white-space:pre-wrap';
      h.textContent = (k + 1) + '. ' + q.question;
      const tg = document.createElement('span'); tg.className = 'tag ' + (ok ? 'ok' : 'bad'); tg.textContent = ok ? 'correct' : 'wrong';
      h.append(tg);
      const a = document.createElement('div'); a.style.color = 'var(--ok)'; a.textContent = 'Answer: ' + optText(q, q.answers);
      d.append(h, a);
      if (!ok) {
        const y = document.createElement('div'); y.style.color = 'var(--bad)';
        y.textContent = 'You chose: ' + (S.picks[k].length ? optText(q, S.picks[k]) : '(nothing)'); d.append(y);
      }
      const x = document.createElement('div'); x.style.cssText = 'color:var(--mute);margin-top:4px;white-space:pre-wrap';
      x.textContent = q.explanation; d.append(x);
      rv.append(d);
    });

    if (S.histKey && !S.saved) {
      S.saved = true;
      const all = lsGet(LS_HIST); const list = all[S.histKey] || (all[S.histKey] = []);
      list.push({ t: Date.now(), p: pct, df: S.diff, n: n, d: dom });
      if (list.length > 50) list.shift();
      lsSet(LS_HIST, all);
    }
    show('result');
  }

  // ---------- Buttons ----------
  $('go').addEventListener('click', () => {
    S.count = +$('count').value; S.style = $('style').value;
    if (S.mode === 'aws') { S.cert = certSel.value; S.certName = (CERTS.find(c => c[0] === S.cert) || [])[1] || ''; S.focus = $('focus').value; }
    else if (S.mode === 'service') {
      const n = svcName();
      if (!n) { err('Enter the AWS service name.'); $('svc-other').focus(); return; }
      S.service = n; S.svcFocus = $('svc-focus').value.trim();
    } else {
      const t = $('topic').value.trim();
      if (!t) { err('Enter a topic first.'); $('topic').focus(); return; }
      S.topic = t;
    }
    S.histKey = histKey();
    generate();
  });
  $('topic').addEventListener('keydown', e => { if (e.key === 'Enter') $('go').click(); });
  $('quit').addEventListener('click', () => { show('setup'); hist(); });
  $('home').addEventListener('click', () => { show('setup'); hist(); });
  $('again').addEventListener('click', () => {
    const prev = S.qs.map(q => q.question.slice(0, 80)).join(' | ');
    show('setup');
    generate('Do NOT repeat or closely paraphrase these earlier questions: ' + prev);
  });
  $('retry-wrong').addEventListener('click', () => {
    const wrong = S.qs.filter((q, k) => !isRight(k));
    if (!wrong.length) return;
    S.qs = wrong; S.i = 0; S.picks = wrong.map(() => []); S.saved = true; render(); show('quiz');
  });

  // ---------- Init ----------
  (function init() {
    const all = lsGet(LS_CFG);
    $('provider').value = all.provider || 'anthropic';
    $('remember').checked = !!all.remember;
    cfgLoadProvider($('provider').value);
    if ($('key').value) $('cfg').open = false;
    hist();
    loadDomains();
  })();
})();
