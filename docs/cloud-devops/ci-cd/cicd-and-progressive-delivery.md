---
title: "CI/CD & Progressive Delivery"
---

# CI/CD & Progressive Delivery

The full path from commit to running service — how the Jenkins pieces
covered in
[Jenkins: Setup & Pipeline Configuration](jenkins-setup-and-pipeline-configuration.md),
[Production Deployment Pipelines](jenkins-production-deployment-pipelines.md),
and
[Security, Hardening & Production Patterns](jenkins-security-hardening-and-production-patterns.md)
fit into one real system — plus progressive delivery: blue/green and
canary rollouts driven from a pipeline, backward-compatible schema
changes, and the operational discipline (idempotency, runbooks, readiness
review) that goes with shipping this way for real.

## CI and CD, End to End

- Lint and test stages
- Container build and push to a registry, tagged by commit
- `terraform fmt`, `validate` and `plan` posted onto the pull request
- The approval gate, `terraform apply`
- Service update with wait-for-stable, smoke tests
- A one-click rollback job, notifications
- Safe SQL execution inside a transaction, and log extraction for a time window

### The whole system, end to end

Every piece covered elsewhere in this material is one part of a single
real pipeline — worth seeing assembled once, broad rather than deep.

```mermaid
flowchart TD
    subgraph DevWork["Developer workflow"]
        Dev[Developer] -->|git push, feature branch| PR[Pull request on GitHub]
    end

    subgraph CI["Jenkins: continuous integration"]
        PR -->|webhook trigger| Lint[Lint + unit tests]
        Lint --> Review[Code review + approval]
        Review -->|merge to main| Merge[main branch updated]
    end

    subgraph Build["Jenkins: build and package"]
        Merge --> DockerBuild[docker build, tag by commit SHA]
        DockerBuild --> Registry[Push image to registry]
    end

    subgraph IaC["Terraform: infrastructure"]
        Merge --> TFPlan[terraform fmt / validate / plan]
        TFPlan -->|plan posted on the PR| ApproveInfra[Manual approval gate]
        ApproveInfra --> TFApply[terraform apply]
        TFApply --> Infra[VPC, ALB, ASG or ECS/EKS, RDS, S3, CloudWatch]
    end

    subgraph Staging["Staging environment"]
        Registry --> DeployStg[ECS/EKS service update]
        Infra --> DeployStg
        DeployStg --> Smoke[Automated smoke tests]
        Smoke --> QA[Tester: manual QA verification]
    end

    subgraph Prod["Production environment"]
        QA -->|sign-off| ApproveProd[Manual approval: promote to prod]
        ApproveProd --> DeployProd[ECS/EKS service update, blue/green or canary]
        DeployProd --> ALB[ALB + Route 53 DNS + ACM TLS]
        ALB --> App[Production e-commerce app]
        App --> RDSProd[(RDS, Multi-AZ)]
        App --> S3Prod[(S3: assets, backups)]
    end

    subgraph Observability["Observability and feedback"]
        App --> CW[CloudWatch + X-Ray]
        CW -->|alerts| OnCall[On-call engineer]
        OnCall --> Rollback[Jenkins: one-click rollback]
        Rollback --> DeployProd
        OnCall -->|bug report| Dev
    end
```

#### Who does what, and in what order

1. **Developer** pushes a feature branch and opens a pull request on
   GitHub — the same scoped-credential clone pattern as the `github-pat`
   credential covered in
   [Production Deployment Pipelines](jenkins-production-deployment-pipelines.md),
   just triggered by a webhook instead of a manual build.
2. **Jenkins CI** picks up the PR: lint and unit tests run first, fast
   feedback before anything expensive happens. A human code review gates
   the merge — nothing below this point starts until a reviewer approves
   and the branch merges to `main`.
3. Once merged, two independent Jenkins pipelines fan out from the same
   commit, in parallel rather than one blocking the other:
   - **Build**: the production image gets built and tagged by commit SHA,
     then pushed to a registry — the same credential handling and
     registry-push variant covered in
     [Security, Hardening & Production Patterns](jenkins-security-hardening-and-production-patterns.md).
   - **Infrastructure**: `terraform plan` runs and gets posted on the PR
     for review; a human approves it, then `apply` actually provisions or
     updates the AWS resources everything else needs — the VPC, the ALB
     and Route 53 DNS layer, the compute layer, and the RDS instance.
4. **Staging** only starts once both of those finish: the new image is
   deployed onto infrastructure that's already up to date, then automated
   smoke tests run immediately — catching an obviously broken deploy
   before a human ever looks at it.
5. **Tester** does the part a smoke test can't: exploratory and
   scenario-based QA against the actual staging environment, signing off
   only once satisfied it behaves correctly, not just that it started.
6. A second, separate approval gate — deliberately distinct from the
   infrastructure approval in step 3 — promotes the same already-tested
   image to **production**, using a blue/green or canary rollout (below)
   rather than an all-at-once cutover.
7. Production traffic flows through the ALB and DNS layer into the
   running app, which reads from and writes to RDS and S3 the same way
   staging just did — same infrastructure shape, promoted environment.
8. **Observability** (CloudWatch/X-Ray) watches the live app continuously,
   not just at deploy time. An alert reaches an on-call engineer, who
   either kicks off Jenkins' one-click rollback (back to the previous
   known-good image, no new build required) or files what they found back
   to the developer — closing the loop the diagram starts with.

!!! note "Why Build and Infrastructure run in parallel, not one after the other"

    Building a Docker image and provisioning/updating AWS infrastructure don't depend on each other's output — the image doesn't need to know the VPC's CIDR range, and `terraform apply` doesn't need the image to already exist. Running them in parallel Jenkins stages (or separate jobs entirely) means the total pipeline time is whichever of the two takes longer, not their sum — the same reasoning as any other independent-work parallelization, just applied at the level of two whole subsystems instead of two test suites.

!!! danger "Two approval gates exist on purpose, not by accident"

    Approving a `terraform plan` (step 3) and approving a promotion to production (step 6) are different decisions, made by different judgment calls, often by different people — infrastructure review asks "is this change to the AWS account safe," while the production-promotion gate asks "has this specific build actually been verified to work." Collapsing them into one approval means whoever clicks it is vouching for both at once, even though a change that's infrastructurally safe can still ship a broken application, and a perfectly good build can still ride on an infrastructure change nobody reviewed closely enough.

### One pipeline or two: combining Terraform, build, and deploy

The diagram above splits Build and Infrastructure into two independent
pipelines that only meet at Staging. That's one legitimate way to
structure this — not the only one. Nothing stops a single Jenkinsfile from
running Terraform, pulling and building the app, and deploying it, all as
sequential stages in one pipeline:

```groovy
pipeline {
    agent { label 'agent-one' }
    stages {
        stage('Code') {
            steps { git credentialsId: 'github-pat', url: '...', branch: 'main' }
        }
        stage('Terraform') {
            when { changeset "**/*.tf" }
            steps {
                sh 'terraform init'
                sh 'terraform plan -out=tfplan'
                sh 'terraform apply -auto-approve tfplan'
            }
        }
        stage('Build & Push') {
            steps {
                sh "docker build -t app:${env.BUILD_NUMBER} ."
                sh "docker push app:${env.BUILD_NUMBER}"
            }
        }
        stage('Deploy') {
            steps { sh "aws ecs update-service --service app --force-new-deployment" }
        }
    }
}
```

The `when { changeset "**/*.tf" }` guard on Terraform matters more here
than on a registry-push-only pipeline — without it, every single
app-only commit would re-run `terraform plan`/`apply`, adding real time to
every deploy and touching state that had nothing to do with the change
being deployed.

!!! success "Why you'd actually choose one pipeline"

    A combined pipeline is genuinely simpler for a small team where the same people own both infrastructure and application code — one place to look, one thing to maintain, and no cross-pipeline coordination problem to solve ("did the infra pipeline finish before the app pipeline tried to deploy onto it?" never comes up, because there's only one pipeline).

!!! danger "What actually breaks in a combined pipeline at real scale"

    - **State lock contention** — Terraform locks its state file during `plan`/`apply`. Even with the `changeset` guard above, an app-only deploy can sit blocked waiting on a lock held by an unrelated infra-only change, since the lock is per-workspace, not per-stage.
    - **Blast radius** — a broken `.tf` file, an unexpectedly destructive `plan`, or a stuck `apply` now blocks an app deploy that has nothing to do with infrastructure at all.
    - **Review granularity** — a pull request touching both app code and infrastructure gets one combined approval, making it harder to give the infrastructure change the "is this safe for the AWS account" scrutiny it deserves separately from "does this build actually work" — the exact distinction the two-approval-gates box above is making, just harder to preserve once both concerns share one pipeline.

!!! note "Start combined; split once it actually hurts"

    The split model (the diagram above) is the one to reach for once one of the failure modes above actually happens, not preemptively — the same "don't split until it hurts" judgment as any other premature abstraction. A small project or a single-team setup is usually better off with one pipeline and the `changeset` guard than with two pipelines and the coordination overhead of keeping them in sync.

## "Every Pipeline Stage Is Green, But the Change Still Failed in Production"

A real interview question, and the question a green pipeline can't
answer on its own.

**Answer:**

- A green pipeline proves the things it actually checked — the build
  compiled, the tests it ran passed, the deploy step completed without
  erroring. It says nothing about the things it *didn't* check, which
  is where this failure mode lives.
- **The systematic way to find it, not guess at it:**
    - **Compare environments first** — a passing CI run and a failing
      production usually differ in exactly one dimension: environment
      variables/config, a feature flag state, real traffic/data shape
      the test fixtures didn't represent, or a dependency version that
      drifted between the CI image and production (the whole reason
      [Tagging by Commit](../docker/docker-production-images.md#tagging-by-commit)
      matters — "it worked in staging" is only meaningful if staging
      and production are provably running the same artifact).
    - **Check what the test suite didn't cover** — the pipeline being
      green only proves the *existing* tests pass; a gap in test
      coverage for the exact code path that broke is the single most
      common real answer here, not some exotic infrastructure issue.
    - **Look for a race or a load-dependent issue** — tests typically
      run with one request at a time, low concurrency, small data
      volumes; a bug that only appears under real concurrent load or
      data volume (a race condition, an N+1 query that's fine at 10
      rows and catastrophic at 10,000) is invisible to a green CI run
      by construction.
    - **Check the deploy mechanism itself** — a successful `terraform
      apply`/`kubectl apply` exit code doesn't guarantee the new
      version is actually serving traffic correctly; this is exactly
      what a [health endpoint](../docker/docker-production-images.md#health-endpoints)
      and post-deploy smoke tests close the gap on, and why
      [progressive delivery](#progressive-delivery-runbook-readiness-review)
      below — canary/blue-green with real monitoring — catches this
      class of failure before it reaches 100% of traffic.
- **The honest answer, stated directly:** "green pipeline" means
  "everything I decided to test automatically passed" — the real skill
  being tested by this question is knowing that's a narrower guarantee
  than "the change is correct," and having a systematic way to close
  that gap (environment diffing, coverage gaps, load-dependent bugs,
  deploy verification) rather than randomly guessing at root causes.

## Progressive Delivery, Runbook, Readiness Review

- Blue/green and canary driven from the pipeline
- Migration step ordering around a deploy
- OIDC and IAM roles instead of static credentials
- Timeouts, retries and idempotency
- The operations runbook, written from what's been built
- Readiness review: live demo, architecture defence, customer-style questioning

### Blue/green and canary, driven from the pipeline

The tradeoff between instant, full-blast-radius rollback (blue/green) and
slow, metrics-gated ramping (canary) is a deployment-strategy decision
that applies regardless of who flips the switch. What changes here is
*who* actually does it: not a person in the AWS console, but a Jenkins
pipeline stage, gated the same way any other stage in this material's
pipelines already is (see the approval-gate pattern in
[Setup & Pipeline Configuration](jenkins-setup-and-pipeline-configuration.md)).

#### Blue/green: ECS + CodeDeploy, one atomic swap

For an ECS Fargate service with a `CODE_DEPLOY` deployment controller
instead of the default rolling one, Jenkins doesn't touch target groups
directly at all — it hands the swap to CodeDeploy and waits:

```groovy
stage('Blue/green deploy') {
    steps {
        script {
            def deploymentId = sh(
                script: """
                    aws deploy create-deployment \\
                        --application-name investor-pro-app \\
                        --deployment-group-name investor-pro-dg \\
                        --revision '{"revisionType":"AppSpecContent","appSpecContent":{"content":"${appSpecJson}"}}'
                """,
                returnStdout: true
            ).trim()
            sh "aws deploy wait deployment-successful --deployment-id ${deploymentId}"
        }
    }
}
```

`aws deploy wait` blocks the pipeline until CodeDeploy finishes — the
actual traffic switch (all-at-once, 100% blue → 100% green) happens
entirely inside CodeDeploy, across two ALB target groups it manages
itself, with optional `BeforeAllowTraffic`/`AfterAllowTraffic` Lambda
hooks that can fail the deployment before any real user traffic reaches
green at all.

!!! danger "The rollback trigger has to be a CloudWatch alarm, not a Jenkins step"

    CodeDeploy's own automatic rollback only reacts to a CloudWatch alarm entering ALARM state during the deployment — the deployment group needs `autoRollbackConfiguration` wired to one or more real alarm ARNs. A Jenkins stage that merely waits for the deployment to finish has no way to intervene mid-swap; by the time `aws deploy wait` returns a failure, an automatic rollback (if one was actually configured) has usually already happened on its own, not because of anything the pipeline did. Skipping the alarm wiring looks fine right up until a bad deploy sits live for however long it takes a human to notice, because nothing was actually watching.

#### Canary: weighted ALB target groups, moved a step at a time

For a service still on plain ALB target groups rather than CodeDeploy,
canary is just repeated calls to `aws elbv2 modify-listener`, spaced out
with a metrics check in between:

```groovy
stage('Canary rollout') {
    steps {
        script {
            def weights = [5, 25, 100]
            for (weight in weights) {
                sh """
                    aws elbv2 modify-listener --listener-arn ${LISTENER_ARN} \\
                        --default-actions '[{"Type":"forward","ForwardConfig":{"TargetGroups":[
                            {"TargetGroupArn":"${TG_V1}","Weight":${100 - weight}},
                            {"TargetGroupArn":"${TG_V2}","Weight":${weight}}
                        ]}}]'
                """
                sleep(time: 15, unit: 'MINUTES')
                def healthy = sh(script: "python3 check_canary_metrics.py --weight ${weight}", returnStatus: true) == 0
                if (!healthy) {
                    error("Canary failed its metrics check at ${weight}% -- rolling back to 100% v1")
                }
            }
        }
    }
}
```

`check_canary_metrics.py` stands in for the real gate — comparing v2's
error rate and p99 latency against v1's baseline over the same window,
not just confirming the service is alive (that's what a plain rolling
deploy's health check already does).

!!! note "A hand-rolled loop isn't the only way to run a canary"

    The Groovy loop above is what you write when there's no CodeDeploy in the picture — plain ALB target groups, weights shifted by hand. If the service already uses CodeDeploy for blue/green, canary doesn't need a hand-written loop at all: CodeDeploy has its own predefined canary/linear traffic-shifting configs (`CodeDeployDefault.ECSCanary10Percent5Minutes`, `CodeDeployDefault.ECSLinear10PercentEvery1Minute`, and others), set directly on the deployment group. Picked that way, canary collapses to the exact same one-call-and-wait shape as the blue/green stage above — `aws deploy create-deployment` plus `aws deploy wait` — and CodeDeploy handles the ramp, the pauses, and CloudWatch-alarm-triggered rollback internally. The Groovy loop is the "doing it by hand" version; a CodeDeploy canary config is the "let the platform do it" version of the same idea.

!!! note "The pipeline's job is to pause and ask, not to babysit continuously"

    The `sleep` between weight increases is doing real work — it's the "watch for 30 min" step, made explicit instead of implicit. A pipeline that ramps `5 → 25 → 100` with no pause between steps isn't running a canary at all, just a fast rolling deploy with extra API calls. The deliberate pause, and a real decision made from metrics gathered during it, is what actually makes it a canary rather than rolling with more steps.

!!! success "Both patterns share the same shape as this material's other approval gates"

    Neither blue/green nor canary is really a special case — both are just another instance of the same wait/check/proceed-or-fail pattern behind every other gated stage in this material (the two separate approval gates in the end-to-end diagram above), except the gate here is an automated CloudWatch alarm or metrics script instead of a human clicking "approve." Once a pipeline already knows how to pause on one kind of gate, adding another kind is a small extension, not a new capability.

#### Who actually stops and starts a task during any of this

Three different layers are involved, and it's worth being precise about
which one does what — "the deploy" isn't one single actor.

Terraform
:   Declares the *shape* — that an ECS service should exist, its task definition family, desired count, deployment controller type. It runs once, deliberately, when that shape itself changes, and it is not invoked as part of a routine deploy at all. It never starts or stops an individual task.

Jenkins / CodeDeploy
:   Triggers the deploy with a single API call — `aws ecs update-service --task-definition ...` or `aws deploy create-deployment` — then waits for a result. Neither one issues a "stop this task, start that one" command; that sequencing is delegated entirely to the next layer.

ECS's own service scheduler
:   A long-running AWS control-plane process, not anything in the pipeline, that actually carries out the lifecycle: launches new tasks from the new task definition, waits for them to pass their health check, registers them into a target group, and only *then* starts draining and stopping the old tasks so in-flight requests finish first. This is identical machinery whether the deploy is a plain rolling update or a blue/green one — nobody hand-writes this sequencing anywhere in a Jenkinsfile.

!!! danger "Canary specifically: the ramp itself stops nothing"

    Shifting an ALB or CodeDeploy traffic weight from 5% to 25% is a pure routing change — during the entire ramp, **both the old and new task sets stay fully running at the same time**, which is precisely what makes it a canary instead of a replace-in-place rolling deploy. Nothing gets stopped until the ramp reaches 100% and a configured termination-wait time elapses — only then does CodeDeploy (or whatever drives the rollout) finally deregister and stop the old tasks. Expecting to see old tasks disappear as the percentage climbs is the wrong mental model; they disappear once, at the very end, not gradually.

### Hands-on: blue/green with CodeDeploy, from a bare cluster

Built fresh, deliberately separate from any pre-existing "learning"
cluster and Terraform-managed ECS setup, for two reasons: an
already-torn-down cluster obviously needs recreating, and CodeDeploy
blue/green needs the ECS service's deployment controller set to
`CODE_DEPLOY` **at creation time** — immutable afterward, and not
something an existing rolling-deploy Terraform setup already provides.
This gets its own Terraform once the console mechanics below are
confirmed working — set up by hand first, codified once it's proven out.

##### 1. Create a cluster

**ECS console → Clusters → Create cluster**, name it `bluegreen-cluster`,
Infrastructure → **Fargate only**.

##### 2. Two target groups, not one

The first genuinely new piece. **EC2 console → Target Groups → Create
target group**, twice:

- `bluegreen-tg-blue` — type **IP addresses**, protocol HTTP, port `80`,
  health check path `/`.
- `bluegreen-tg-green` — identical settings, just the other name.

Both stay empty on creation (skip "Register targets" — something else
registers targets automatically). `bluegreen-tg-blue` is the one live in
production initially; `bluegreen-tg-green` is where CodeDeploy stands up
the new version before swapping traffic to it.

!!! note "A canary release, and a backward-compatible schema change, belong in the same real deployment"

    A full hands-on build-out of this kind of environment doesn't stop at blue/green — the same cluster is also where a canary release gets exercised for real (the weighted-target-group mechanics above, run against live infrastructure instead of just described), and where a schema change gets deployed backward-compatibly: additive-only migrations (new nullable columns, new tables) that both the old and new application version can run against at the same time, so a rolling or canary deploy never has a window where half the fleet is running against a schema the other half doesn't understand yet. The discipline is the same one behind every additive migration pattern — never a single deploy that both changes the schema *and* requires the new code, since that removes the ability to roll back code without also reverting data.

### Migration step ordering around a deploy

- A schema migration that only *adds* (a nullable column, a new table, a
  new index) is safe to run before, during, or after a rolling/canary
  deploy — both the old and new code paths can coexist against it.
- A migration that *removes or renames* something the old code still
  reads (dropping a column, renaming a table) is not — it has to wait
  until every instance of the old code is gone, which for a canary or
  blue/green rollout means waiting until the rollout has fully completed
  and the old task set is actually stopped, not just until it's
  outnumbered.
- The practical rule: expand-then-contract. Ship the additive migration
  first, deploy the code that can use it (while still tolerating its
  absence), let the rollout finish completely, and only then ship a
  follow-up migration that removes what's no longer needed.

### OIDC and IAM roles instead of static credentials

- A pipeline that authenticates to AWS with a long-lived access key and
  secret stored as a Jenkins credential carries that key's full blast
  radius for as long as the key exists — leaked once, valid until
  someone notices and rotates it.
- OIDC federation (GitHub Actions' or Jenkins' own OIDC provider
  integration) lets the pipeline exchange a short-lived, workflow-scoped
  token for temporary AWS credentials via `sts:AssumeRoleWithWebIdentity`
  — no static secret stored anywhere, and the credential is only ever
  valid for the duration of that one run.
- The IAM role assumed this way can still be scoped tightly (the same
  least-privilege principle behind splitting `agent-build` and
  `agent-deploy`'s credentials in
  [Security, Hardening & Production Patterns](jenkins-security-hardening-and-production-patterns.md))
  — OIDC changes how the credential is obtained, not whether it should be
  narrowly scoped in the first place.

### Timeouts, retries and idempotency

- Every long-running step in a real pipeline — `aws deploy wait`, a
  canary's metrics check, a `terraform apply` — needs an explicit timeout,
  not an assumption that it'll eventually finish; a hung step with no
  timeout blocks the pipeline (and often a human waiting on it)
  indefinitely.
- A retry is only safe when the operation it retries is idempotent —
  running it twice has to produce the same end state as running it once.
  `terraform apply` and `aws ecs update-service` are idempotent in this
  sense; a step that blindly appends a row or increments a counter isn't,
  and retrying it silently duplicates work.
- This is the same "don't resume a non-idempotent step after a controller
  restart" judgment behind "Do not allow the pipeline to resume if the
  controller restarts" in
  [Setup & Pipeline Configuration](jenkins-setup-and-pipeline-configuration.md)
  — a retry and a resume are the same risk from two different triggers.

### The operations runbook, written from what's been built

- A runbook written *after* the pipeline exists, from what was actually
  built, is far more trustworthy than one written speculatively in
  advance — every failure mode documented in
  [Production Deployment Pipelines](jenkins-production-deployment-pipelines.md)
  (the docker group timing issue, the disk-space false positive, the
  wrong-branch deploy) is exactly the kind of entry a real runbook needs,
  because each one actually happened.
- At minimum it should cover: how to trigger a rollback (the one-click
  job in the end-to-end diagram above), how to read a canary's metrics
  gate and what "fail" actually looks like in the pipeline log, where
  credentials live and how to rotate one, and who to page when the
  pipeline itself (not just the deployed app) is broken.

### Readiness review: live demo, architecture defence, customer-style questioning

- A readiness review is the point where the pipeline has to hold up under
  questioning, not just under its own green checkmark — a live demo of an
  actual deploy (ideally including a deliberate rollback), a walk-through
  of the architecture diagram above defending *why* each piece exists,
  and customer-style questions probing the edges ("what happens if the
  canary's metrics check itself fails to run," "what happens if two
  people click deploy at the same time").
- The goal isn't a perfect answer to every question — it's demonstrating
  that the gaps that do exist are known gaps, not undiscovered ones.

!!! note "Known thinness"

    Building and operating a pipeline like this is a multi-day effort, not enough time to design a full delivery platform from nothing. Treat the material above as a real, working foundation — proven against an actual deploy — rather than a finished, enterprise-scale delivery system.
