window.EXAMS = window.EXAMS || {};
window.EXAMS["saa-c03-mock-1"] = {
 "id": "saa-c03-mock-1",
 "title": "SAA-C03 Mock Exam 1: Foundations and Core Services",
 "description": "The easier end of the exam: short concept questions on the core services plus short scenarios.",
 "minutes": 130,
 "questions": [
  {
   "n": 1,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Under the AWS shared responsibility model, which task is the customer's responsibility for an Amazon EC2 instance?",
   "options": [
    {
     "l": "A",
     "t": "Replacing failed physical hosts in the data center",
     "e": "Hardware is part of \"security *of* the cloud\", which AWS owns."
    },
    {
     "l": "B",
     "t": "Patching the guest operating system",
     "e": "For EC2 (IaaS), the customer manages the guest OS, its patches, the applications, and the security group configuration."
    },
    {
     "l": "C",
     "t": "Controlling physical access to the data center",
     "e": "AWS controls physical access to its facilities."
    },
    {
     "l": "D",
     "t": "Maintaining the hypervisor",
     "e": "The virtualization layer is managed by AWS."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "AWS Security & Compliance Services",
    "url": "cloud-devops/aws/security-and-governance/aws-security-and-compliance-services/"
   },
   "note": ""
  },
  {
   "n": 2,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Which task requires the use of the AWS account root user?",
   "options": [
    {
     "l": "A",
     "t": "Launching an EC2 instance",
     "e": "Any IAM identity with the right permissions can do this."
    },
    {
     "l": "B",
     "t": "Creating an IAM user",
     "e": "An IAM administrator can do this; root is not needed."
    },
    {
     "l": "C",
     "t": "Closing the AWS account",
     "e": "Closing the account is one of a small set of tasks that only the root user can perform. Day-to-day work should use IAM identities instead."
    },
    {
     "l": "D",
     "t": "Creating an S3 bucket",
     "e": "Any IAM identity allowed `s3:CreateBucket` can do this."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "AWS Accounts & IAM",
    "url": "cloud-devops/aws/security-and-governance/aws-accounts-and-iam/"
   },
   "note": ""
  },
  {
   "n": 3,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "An application on an EC2 instance must read objects from an S3 bucket. What is the MOST secure way to grant access?",
   "options": [
    {
     "l": "A",
     "t": "Attach an IAM role to the instance with a policy that allows reading the bucket.",
     "e": "The instance receives temporary credentials that rotate automatically, and nothing secret is stored on disk."
    },
    {
     "l": "B",
     "t": "Store an IAM user's access keys in a configuration file on the instance.",
     "e": "Long-lived keys on disk can leak and must be rotated by hand."
    },
    {
     "l": "C",
     "t": "Make the bucket public so no credentials are needed.",
     "e": "Exposes the data to everyone, not just the application."
    },
    {
     "l": "D",
     "t": "Bake the root user's access keys into the AMI (Amazon Machine Image).",
     "e": "The worst option: root keys have unlimited power and would be copied into every instance launched from the image."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "AWS Accounts & IAM",
    "url": "cloud-devops/aws/security-and-governance/aws-accounts-and-iam/"
   },
   "note": ""
  },
  {
   "n": 4,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "What does enabling multi-factor authentication (MFA) on an IAM user add?",
   "options": [
    {
     "l": "A",
     "t": "Encryption of the user's S3 objects",
     "e": "MFA is about sign-in, not data encryption."
    },
    {
     "l": "B",
     "t": "A replacement for the user's password",
     "e": "MFA is an extra factor; the password is still required."
    },
    {
     "l": "C",
     "t": "Automatic rotation of the user's access keys",
     "e": "Key rotation is a separate task."
    },
    {
     "l": "D",
     "t": "A second proof of identity in addition to the password",
     "e": "A stolen password alone is not enough to sign in, because the attacker also needs the device that generates the one-time code."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "AWS Accounts & IAM",
    "url": "cloud-devops/aws/security-and-governance/aws-accounts-and-iam/"
   },
   "note": ""
  },
  {
   "n": 5,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company has 20 developers, each with their own IAM user, who all need the same set of permissions. What is the BEST way to manage this?",
   "options": [
    {
     "l": "A",
     "t": "Create an IAM role and share its credentials with all of them.",
     "e": "Roles are assumed to get temporary credentials; sharing them defeats individual accountability."
    },
    {
     "l": "B",
     "t": "Put the users in an IAM group and attach the policy to the group.",
     "e": "A group is a collection of IAM users. Permissions are managed once, and adding or removing a member changes access automatically."
    },
    {
     "l": "C",
     "t": "Attach the policy to the root user.",
     "e": "Policies cannot grant these developers anything by being attached to root."
    },
    {
     "l": "D",
     "t": "Create one access key and give it to all 20 developers.",
     "e": "A shared key means no per-person audit trail and no safe way to revoke one person."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "AWS Accounts & IAM",
    "url": "cloud-devops/aws/security-and-governance/aws-accounts-and-iam/"
   },
   "note": ""
  },
  {
   "n": 6,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Which statement about IAM access keys is true?",
   "options": [
    {
     "l": "A",
     "t": "They are used to sign in to the AWS Management Console.",
     "e": "The console uses a user name and password (plus MFA); access keys are for programmatic calls."
    },
    {
     "l": "B",
     "t": "They can never be rotated once created.",
     "e": "Keys can be rotated, and rotating them is a best practice."
    },
    {
     "l": "C",
     "t": "They consist of an access key ID and a secret access key, used for programmatic access such as the CLI or SDK.",
     "e": "Both parts are needed to sign API requests from the CLI (Command Line Interface), SDKs, or scripts."
    },
    {
     "l": "D",
     "t": "The secret access key can be viewed again at any time.",
     "e": "The secret is shown only once at creation; if lost, you must create a new key."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "AWS Accounts & IAM",
    "url": "cloud-devops/aws/security-and-governance/aws-accounts-and-iam/"
   },
   "note": ""
  },
  {
   "n": 7,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A developer only needs to read objects in one S3 bucket named `reports-example`. Which approach follows the principle of least privilege?",
   "options": [
    {
     "l": "A",
     "t": "A policy that allows only `s3:GetObject` on that bucket's objects",
     "e": "It grants exactly the action and the resource needed, and nothing more."
    },
    {
     "l": "B",
     "t": "The `AdministratorAccess` managed policy",
     "e": "Full access to every service; far more than needed."
    },
    {
     "l": "C",
     "t": "A policy that allows `s3:*` on all resources",
     "e": "Allows every S3 action on every bucket."
    },
    {
     "l": "D",
     "t": "The `AmazonS3FullAccess` managed policy",
     "e": "Still grants all S3 actions on all buckets."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "AWS Accounts & IAM",
    "url": "cloud-devops/aws/security-and-governance/aws-accounts-and-iam/"
   },
   "note": ""
  },
  {
   "n": 8,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Which statement about encryption at rest for Amazon S3 is correct?",
   "options": [
    {
     "l": "A",
     "t": "Encryption must be enabled separately on every object.",
     "e": "Encryption is applied automatically to new objects."
    },
    {
     "l": "B",
     "t": "Objects are stored unencrypted unless the client encrypts them first.",
     "e": "S3 encrypts new objects server-side by default."
    },
    {
     "l": "C",
     "t": "Only SSE-KMS (server-side encryption with AWS KMS keys) is supported.",
     "e": "SSE-S3, SSE-KMS, SSE-C (customer-provided keys), and client-side encryption are all options."
    },
    {
     "l": "D",
     "t": "New objects are encrypted at rest by default with SSE-S3, and a bucket can be set to use SSE-KMS instead.",
     "e": "SSE-KMS adds key-level access control and an audit trail in CloudTrail."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Block, File & Object Storage",
    "url": "cloud-devops/aws/storage/storage-block-file-object-ebs-efs-s3/"
   },
   "note": ""
  },
  {
   "n": 9,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company has just created a new AWS account. Which TWO actions follow security best practices? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Enable MFA on the root user.",
     "e": "The root user has unrestricted power, so it needs the strongest protection."
    },
    {
     "l": "B",
     "t": "Create access keys for the root user and store them in the source repository.",
     "e": "Root access keys should not exist at all, and committing keys to a repository exposes them."
    },
    {
     "l": "C",
     "t": "Create an IAM administrator user (or use IAM Identity Center) for daily administration instead of the root user.",
     "e": "Daily tasks should use individual identities with limited permissions, and root should be kept for the few tasks that need it."
    },
    {
     "l": "D",
     "t": "Share the root user password with the whole operations team.",
     "e": "No individual accountability, and the blast radius of a leak is the whole account."
    }
   ],
   "answer": [
    "A",
    "C"
   ],
   "see": {
    "label": "AWS Accounts & IAM",
    "url": "cloud-devops/aws/security-and-governance/aws-accounts-and-iam/"
   },
   "note": ""
  },
  {
   "n": 10,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Which AWS service records API calls made in an account, including who made the call and when?",
   "options": [
    {
     "l": "A",
     "t": "Amazon CloudWatch",
     "e": "Collects metrics, logs, and alarms about resource and application performance; it is not the API audit log."
    },
    {
     "l": "B",
     "t": "AWS CloudTrail",
     "e": "CloudTrail records account activity (console, CLI, SDK calls), giving you the caller identity, time, and source IP for governance and auditing."
    },
    {
     "l": "C",
     "t": "AWS Config",
     "e": "Records resource configuration changes and evaluates them against rules, not who called which API."
    },
    {
     "l": "D",
     "t": "AWS Trusted Advisor",
     "e": "Gives best-practice recommendations; it does not log API calls."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Storage & Observability",
    "url": "cloud-devops/aws/storage/storage-and-observability/"
   },
   "note": ""
  },
  {
   "n": 11,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A security group has an inbound rule allowing TCP port 443, and all of its outbound rules have been removed. Can clients still receive responses to their HTTPS requests?",
   "options": [
    {
     "l": "A",
     "t": "No, because every response needs an explicit outbound rule.",
     "e": "That describes a stateless filter, which a security group is not."
    },
    {
     "l": "B",
     "t": "No, because security groups only allow inbound traffic.",
     "e": "Security groups have both inbound and outbound rules."
    },
    {
     "l": "C",
     "t": "Yes, because security groups are stateful and return traffic for allowed requests is permitted automatically.",
     "e": "Connection tracking lets the response to an allowed inbound request leave regardless of outbound rules."
    },
    {
     "l": "D",
     "t": "Yes, but only if a network ACL is also attached to the instance.",
     "e": "Network ACLs are attached to subnets, and they are not needed for this to work."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Security Groups & Flow Logs",
    "url": "cloud-devops/aws/networking/vpc-security-groups-and-flow-logs/"
   },
   "note": ""
  },
  {
   "n": 12,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Which statement about network ACLs (network access control lists) in a VPC is true?",
   "options": [
    {
     "l": "A",
     "t": "They are stateful, so return traffic is allowed automatically.",
     "e": "Security groups are stateful; network ACLs are not."
    },
    {
     "l": "B",
     "t": "They are applied at the individual instance level.",
     "e": "That is a security group; a network ACL applies to a subnet."
    },
    {
     "l": "C",
     "t": "They support only allow rules.",
     "e": "Network ACLs support both allow and deny rules, evaluated in order by rule number."
    },
    {
     "l": "D",
     "t": "They are applied at the subnet level and are stateless, so return traffic needs its own rule.",
     "e": "Inbound and outbound traffic are evaluated separately, so replies need a matching rule."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Security Groups & Flow Logs",
    "url": "cloud-devops/aws/networking/vpc-security-groups-and-flow-logs/"
   },
   "note": ""
  },
  {
   "n": 13,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Which AWS service records the configuration history of resources and evaluates it against rules for compliance?",
   "options": [
    {
     "l": "A",
     "t": "AWS CloudTrail",
     "e": "Records API activity (who did what), not the resulting configuration state over time."
    },
    {
     "l": "B",
     "t": "AWS Config",
     "e": "Config keeps a timeline of resource configurations and flags resources that violate rules, such as an unencrypted EBS volume."
    },
    {
     "l": "C",
     "t": "Amazon Inspector",
     "e": "Scans workloads for software vulnerabilities and unintended network exposure."
    },
    {
     "l": "D",
     "t": "AWS Shield",
     "e": "Provides DDoS (distributed denial of service) protection."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "AWS Security & Compliance Services",
    "url": "cloud-devops/aws/security-and-governance/aws-security-and-compliance-services/"
   },
   "note": ""
  },
  {
   "n": 14,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Which AWS service creates and manages cryptographic keys that can be used to encrypt EBS volumes and S3 objects?",
   "options": [
    {
     "l": "A",
     "t": "AWS Key Management Service (KMS)",
     "e": "KMS creates, stores, and controls encryption keys, and integrates with many AWS services."
    },
    {
     "l": "B",
     "t": "AWS Shield",
     "e": "A DDoS protection service."
    },
    {
     "l": "C",
     "t": "Amazon Cognito",
     "e": "Manages end-user sign-up and sign-in, not encryption keys."
    },
    {
     "l": "D",
     "t": "Amazon Route 53",
     "e": "A DNS (Domain Name System) service."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "KMS, Secrets & Cognito",
    "url": "cloud-devops/aws/security-and-governance/kms-secrets-and-cognito/"
   },
   "note": ""
  },
  {
   "n": 15,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A retail company is building a mobile app and needs customer sign-up and sign-in with the LEAST operational overhead. Which solution meets this?",
   "options": [
    {
     "l": "A",
     "t": "Create an IAM user for every customer.",
     "e": "IAM users are for people and workloads in your organization, not for millions of app customers."
    },
    {
     "l": "B",
     "t": "Build a custom authentication service on EC2 backed by a database.",
     "e": "Works, but you must build, secure, and patch it yourself."
    },
    {
     "l": "C",
     "t": "Use an Amazon Cognito user pool.",
     "e": "A managed user directory with sign-up, sign-in, password handling, and MFA."
    },
    {
     "l": "D",
     "t": "Create IAM groups and ask customers to join them.",
     "e": "Groups contain IAM users; this does not solve customer sign-in."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "KMS, Secrets & Cognito",
    "url": "cloud-devops/aws/security-and-governance/kms-secrets-and-cognito/"
   },
   "note": ""
  },
  {
   "n": 16,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Which is a design principle of the Security pillar of the AWS Well-Architected Framework?",
   "options": [
    {
     "l": "A",
     "t": "Stop guessing capacity needs.",
     "e": "A Reliability pillar principle."
    },
    {
     "l": "B",
     "t": "Apply security at all layers.",
     "e": "Defense in depth: secure the edge, VPC, load balancer, instance, OS, and application, not just one boundary. Other Security principles include a strong identity foundation and automating security best practices."
    },
    {
     "l": "C",
     "t": "Go global in minutes.",
     "e": "A Performance Efficiency principle."
    },
    {
     "l": "D",
     "t": "Adopt a consumption model.",
     "e": "A Cost Optimization principle."
    }
   ],
   "answer": [
    "B"
   ],
   "see": null,
   "note": ""
  },
  {
   "n": 17,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Which service protects a web application behind an Application Load Balancer from SQL injection and cross-site scripting attacks?",
   "options": [
    {
     "l": "A",
     "t": "AWS Shield Standard",
     "e": "Protects against common network and transport layer DDoS attacks, not application-layer SQL injection."
    },
    {
     "l": "B",
     "t": "Amazon Inspector",
     "e": "Finds vulnerabilities; it does not filter requests."
    },
    {
     "l": "C",
     "t": "Amazon Macie",
     "e": "Discovers sensitive data in S3."
    },
    {
     "l": "D",
     "t": "AWS WAF",
     "e": "A web application firewall that inspects HTTP(S) requests and blocks them using rules, and it attaches to ALB, CloudFront, and API Gateway."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "AWS Security & Compliance Services",
    "url": "cloud-devops/aws/security-and-governance/aws-security-and-compliance-services/"
   },
   "note": ""
  },
  {
   "n": 18,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Which TWO statements about IAM policy evaluation are true? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "An explicit allow overrides an explicit deny.",
     "e": "Backwards. An explicit deny always wins."
    },
    {
     "l": "B",
     "t": "All requests are denied by default unless a policy allows them.",
     "e": "IAM starts from an implicit deny."
    },
    {
     "l": "C",
     "t": "Policies attached to a group do not apply to the users in it.",
     "e": "Group policies apply to every member."
    },
    {
     "l": "D",
     "t": "An explicit deny in any applicable policy overrides any allow.",
     "e": "Order and number of policies do not matter; one explicit deny blocks the action."
    }
   ],
   "answer": [
    "B",
    "D"
   ],
   "see": {
    "label": "AWS Accounts & IAM",
    "url": "cloud-devops/aws/security-and-governance/aws-accounts-and-iam/"
   },
   "note": ""
  },
  {
   "n": 19,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "EC2 instances in a private subnet must download operating system updates from the internet, but must not accept connections initiated from the internet. What should be used?",
   "options": [
    {
     "l": "A",
     "t": "An internet gateway with a route from the private subnet and public IPs on the instances",
     "e": "That makes the instances reachable from the internet, which the requirement forbids."
    },
    {
     "l": "B",
     "t": "A VPN connection to the update server",
     "e": "Not applicable to public update repositories."
    },
    {
     "l": "C",
     "t": "A NAT gateway in a public subnet, with the private subnet's route table pointing to it",
     "e": "A NAT (Network Address Translation) gateway lets private instances start outbound connections while blocking connections started from outside."
    },
    {
     "l": "D",
     "t": "A security group rule that allows all inbound traffic",
     "e": "This opens the instances to inbound traffic rather than enabling outbound access."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "AWS Networking & VPC",
    "url": "cloud-devops/aws/networking/aws-networking-vpc/"
   },
   "note": ""
  },
  {
   "n": 20,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A web application must let a user download a private S3 object for the next 10 minutes without making the bucket public or creating an IAM user for them. What should the application use?",
   "options": [
    {
     "l": "A",
     "t": "Make the object public and delete it later.",
     "e": "Anyone with the link could download it, and the object would be lost."
    },
    {
     "l": "B",
     "t": "A presigned URL",
     "e": "The URL carries a signature made with the creator's permissions and stops working at the expiry time."
    },
    {
     "l": "C",
     "t": "An IAM user for each downloader",
     "e": "Creates a management burden and long-lived identities for a one-off download."
    },
    {
     "l": "D",
     "t": "S3 Transfer Acceleration",
     "e": "Speeds up long-distance transfers; it does not control access."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Block, File & Object Storage",
    "url": "cloud-devops/aws/storage/storage-block-file-object-ebs-efs-s3/"
   },
   "note": ""
  },
  {
   "n": 21,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "Which statement describes an AWS Availability Zone (AZ)?",
   "options": [
    {
     "l": "A",
     "t": "One or more discrete data centers with redundant power and networking inside a Region",
     "e": "AZs in a Region are physically separate but connected by low-latency links, so deploying across AZs survives the loss of one."
    },
    {
     "l": "B",
     "t": "A single rack of servers in one data center",
     "e": "An AZ is much larger than a rack."
    },
    {
     "l": "C",
     "t": "A site that caches content close to end users",
     "e": "That is an edge location."
    },
    {
     "l": "D",
     "t": "A separate AWS account used for isolation",
     "e": "Accounts are an administrative boundary, not a physical one."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "AWS Networking & VPC",
    "url": "cloud-devops/aws/networking/aws-networking-vpc/"
   },
   "note": ""
  },
  {
   "n": 22,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A retail company runs its production database on Amazon RDS for MySQL. It needs automatic failover if an Availability Zone fails, with minimal administration. What should it do?",
   "options": [
    {
     "l": "A",
     "t": "Create a read replica and promote it by hand during an outage.",
     "e": "Promotion is manual and the replica is asynchronous, so there is downtime and possible data loss."
    },
    {
     "l": "B",
     "t": "Take hourly snapshots and restore them when needed.",
     "e": "Restoring takes a long time and loses up to an hour of data."
    },
    {
     "l": "C",
     "t": "Run MySQL on a single EC2 instance in one AZ.",
     "e": "A single point of failure that you must also manage."
    },
    {
     "l": "D",
     "t": "Enable the Multi-AZ option for the RDS instance.",
     "e": "RDS keeps a synchronous standby in another AZ and fails over automatically."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "RDS Operations",
    "url": "cloud-devops/aws/databases/databases-rds-operations/"
   },
   "note": ""
  },
  {
   "n": 23,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "Web servers in two Availability Zones sit behind an Application Load Balancer. One server stops responding to health checks. What does the load balancer do?",
   "options": [
    {
     "l": "A",
     "t": "Stops sending requests to that server until it passes health checks again",
     "e": "Traffic goes only to healthy targets."
    },
    {
     "l": "B",
     "t": "Terminates the instance and launches a new one",
     "e": "That is the job of an Auto Scaling group, not the load balancer."
    },
    {
     "l": "C",
     "t": "Keeps sending traffic to every registered server",
     "e": "It would send users to a broken server."
    },
    {
     "l": "D",
     "t": "Moves the server to the other Availability Zone",
     "e": "Load balancers do not move instances."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Load Balancing & DNS",
    "url": "cloud-devops/aws/compute/load-balancing-and-dns/"
   },
   "note": ""
  },
  {
   "n": 24,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "An Auto Scaling group spans three Availability Zones with a desired capacity of three. One Availability Zone becomes unavailable. What happens?",
   "options": [
    {
     "l": "A",
     "t": "The group stops all scaling activity until the zone recovers.",
     "e": "The group keeps working to meet desired capacity."
    },
    {
     "l": "B",
     "t": "The group terminates the instances in the healthy zones.",
     "e": "Healthy instances are kept."
    },
    {
     "l": "C",
     "t": "The group launches replacement instances in the remaining healthy zones to restore the desired capacity.",
     "e": "The group rebalances across the available zones, and it rebalances again when the zone returns."
    },
    {
     "l": "D",
     "t": "An administrator must manually launch new instances.",
     "e": "The point of an Auto Scaling group is to automate this."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Auto Scaling Groups",
    "url": "cloud-devops/aws/compute/auto-scaling-groups/"
   },
   "note": ""
  },
  {
   "n": 25,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "Which characteristic of Amazon S3 Standard helps meet a requirement for highly durable object storage?",
   "options": [
    {
     "l": "A",
     "t": "Objects are stored redundantly across multiple Availability Zones, for a designed durability of 99.999999999% (11 nines).",
     "e": "S3 Standard spreads copies across at least three AZs in the Region."
    },
    {
     "l": "B",
     "t": "Objects are stored on a single EBS volume that you must back up.",
     "e": "S3 is not backed by one volume you manage."
    },
    {
     "l": "C",
     "t": "Durability is achieved only after you enable cross-Region replication.",
     "e": "Replication adds Region-level protection but is not needed for 11 nines."
    },
    {
     "l": "D",
     "t": "You must create your own copies of each object.",
     "e": "S3 handles redundancy for you."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Block, File & Object Storage",
    "url": "cloud-devops/aws/storage/storage-block-file-object-ebs-efs-s3/"
   },
   "note": ""
  },
  {
   "n": 26,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "An order-processing web tier submits orders faster than the backend can process them during sales spikes. No orders may be lost. What is the BEST way to decouple the tiers?",
   "options": [
    {
     "l": "A",
     "t": "Make the web servers larger.",
     "e": "Does not address the backend's processing speed."
    },
    {
     "l": "B",
     "t": "Send the orders to an Amazon SQS queue and have the backend poll the queue.",
     "e": "The queue stores messages durably until the backend processes them, so spikes are absorbed and nothing is lost."
    },
    {
     "l": "C",
     "t": "Have the web tier call the backend synchronously and retry on failure.",
     "e": "Tightly couples the tiers; a slow backend slows or fails the web tier."
    },
    {
     "l": "D",
     "t": "Keep pending orders in memory on the web servers.",
     "e": "Lost if a server fails."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Messaging & Event-Driven Services",
    "url": "cloud-devops/aws/integration-and-analytics/messaging-and-event-driven-services/"
   },
   "note": ""
  },
  {
   "n": 27,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A new order event must be delivered to the inventory, billing, and shipping systems. Each system must process the event independently and reliably. Which design fits?",
   "options": [
    {
     "l": "A",
     "t": "One SQS queue that all three systems read from",
     "e": "Consumers compete for messages, so each message goes to only one system."
    },
    {
     "l": "B",
     "t": "Three separate API calls from the order service to each system, with no retries",
     "e": "Tightly coupled and fragile; a failed call loses the event."
    },
    {
     "l": "C",
     "t": "An email to each team",
     "e": "Not an automated system integration."
    },
    {
     "l": "D",
     "t": "Publish to an SNS topic that has a separate SQS queue subscribed for each system",
     "e": "This is the fan-out pattern: SNS copies the message to every queue, and each system consumes at its own pace with durable buffering."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Messaging & Event-Driven Services",
    "url": "cloud-devops/aws/integration-and-analytics/messaging-and-event-driven-services/"
   },
   "note": ""
  },
  {
   "n": 28,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A website runs in one Region. If it becomes unhealthy, users should be sent automatically to a static maintenance page hosted in S3. Which solution meets this?",
   "options": [
    {
     "l": "A",
     "t": "Amazon Route 53 failover routing with a health check on the primary",
     "e": "When the health check fails, Route 53 answers DNS queries with the secondary record."
    },
    {
     "l": "B",
     "t": "Weighted routing with no health check",
     "e": "Keeps sending a share of users to the failed site."
    },
    {
     "l": "C",
     "t": "Geolocation routing",
     "e": "Routes by user location, not by health."
    },
    {
     "l": "D",
     "t": "Simple routing with two records",
     "e": "Returns both values and does not use health checks to decide."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Load Balancing & DNS",
    "url": "cloud-devops/aws/compute/load-balancing-and-dns/"
   },
   "note": ""
  },
  {
   "n": 29,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "An EBS volume in `us-east-1a` holds data that must be made available to an instance in `us-east-1b`. What should be done?",
   "options": [
    {
     "l": "A",
     "t": "Detach the volume and attach it directly to the instance in `us-east-1b`.",
     "e": "An EBS volume lives in one AZ and can only attach to instances in that AZ."
    },
    {
     "l": "B",
     "t": "Turn on the Multi-AZ setting for the volume.",
     "e": "EBS volumes have no such setting."
    },
    {
     "l": "C",
     "t": "Create a snapshot, then create a new volume from it in `us-east-1b`.",
     "e": "Snapshots are stored in S3 (regionally) and can be restored in any AZ in the Region."
    },
    {
     "l": "D",
     "t": "Copy the data to instance store.",
     "e": "Instance store is temporary and tied to the host."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Block, File & Object Storage",
    "url": "cloud-devops/aws/storage/storage-block-file-object-ebs-efs-s3/"
   },
   "note": ""
  },
  {
   "n": 30,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company's web application runs on a single EC2 instance in one Availability Zone and has had outages. Which TWO actions increase its availability? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Place the instances behind an Application Load Balancer that spans multiple Availability Zones.",
     "e": "Traffic is spread over instances in several AZs and sent only to healthy ones."
    },
    {
     "l": "B",
     "t": "Move to a larger instance type in the same Availability Zone.",
     "e": "More capacity does not remove the single point of failure."
    },
    {
     "l": "C",
     "t": "Assign an Elastic IP address to the instance.",
     "e": "A fixed address does not make the instance more available."
    },
    {
     "l": "D",
     "t": "Run the web tier in an Auto Scaling group with a minimum of two instances across multiple Availability Zones.",
     "e": "Failed instances are replaced automatically, and an AZ failure leaves capacity in the others."
    }
   ],
   "answer": [
    "A",
    "D"
   ],
   "see": {
    "label": "Auto Scaling Groups",
    "url": "cloud-devops/aws/compute/auto-scaling-groups/"
   },
   "note": ""
  },
  {
   "n": 31,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "What does the Recovery Point Objective (RPO) of a workload define?",
   "options": [
    {
     "l": "A",
     "t": "The time it takes to restore service after a disaster",
     "e": "That is the Recovery Time Objective (RTO)."
    },
    {
     "l": "B",
     "t": "The cost of the disaster recovery solution",
     "e": "Cost is a trade-off against RPO and RTO, not the definition."
    },
    {
     "l": "C",
     "t": "The number of Regions the workload runs in",
     "e": "A design choice, not an objective."
    },
    {
     "l": "D",
     "t": "The maximum acceptable amount of data loss, measured in time",
     "e": "An RPO of 15 minutes means you can lose at most the last 15 minutes of data."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Disaster Recovery Strategies",
    "url": "cloud-devops/aws/operations-and-cost/disaster-recovery-strategies/"
   },
   "note": ""
  },
  {
   "n": 32,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company wants one central place to define backup schedules and retention for EBS volumes, RDS databases, and EFS file systems with the LEAST effort. Which service should it use?",
   "options": [
    {
     "l": "A",
     "t": "AWS Backup",
     "e": "A managed service with backup plans, retention rules, and a central view across many services."
    },
    {
     "l": "B",
     "t": "Custom Lambda functions that call each service's snapshot API",
     "e": "Works but you build and maintain everything."
    },
    {
     "l": "C",
     "t": "Manual snapshots taken by an administrator",
     "e": "Error-prone and not scheduled."
    },
    {
     "l": "D",
     "t": "AWS Config",
     "e": "Tracks configuration; it does not run backups."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Disaster Recovery Strategies",
    "url": "cloud-devops/aws/operations-and-cost/disaster-recovery-strategies/"
   },
   "note": ""
  },
  {
   "n": 33,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company needs a disaster recovery strategy at the LOWEST cost and can tolerate a recovery time of several hours. Which strategy fits?",
   "options": [
    {
     "l": "A",
     "t": "Multi-site active-active",
     "e": "The most expensive option, with near-zero recovery time."
    },
    {
     "l": "B",
     "t": "Backup and restore",
     "e": "Data is backed up (for example to S3) and rebuilt after a disaster. It costs the least but has the longest recovery time."
    },
    {
     "l": "C",
     "t": "Warm standby",
     "e": "A scaled-down but always-running copy; faster recovery, higher cost."
    },
    {
     "l": "D",
     "t": "Running a full copy of production in a second Region at all times",
     "e": "Pays for duplicate capacity that the stated tolerance does not require."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Disaster Recovery Strategies",
    "url": "cloud-devops/aws/operations-and-cost/disaster-recovery-strategies/"
   },
   "note": ""
  },
  {
   "n": 34,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "Some messages in an SQS queue repeatedly fail processing. The team wants to set them aside for later inspection without blocking the other messages. What should they configure?",
   "options": [
    {
     "l": "A",
     "t": "A longer visibility timeout set to the maximum",
     "e": "The message would still reappear and fail again."
    },
    {
     "l": "B",
     "t": "Deleting each message after its first failed attempt",
     "e": "Loses data and removes the chance to inspect it."
    },
    {
     "l": "C",
     "t": "A dead-letter queue with a maximum receive count",
     "e": "After a message has been received that many times, SQS moves it to the dead-letter queue for investigation."
    },
    {
     "l": "D",
     "t": "An SNS topic with no subscribers",
     "e": "Messages published to it are not retained for inspection."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Messaging & Event-Driven Services",
    "url": "cloud-devops/aws/integration-and-analytics/messaging-and-event-driven-services/"
   },
   "note": ""
  },
  {
   "n": 35,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company wants to protect objects in an S3 bucket against accidental overwrites and deletions. What should it enable?",
   "options": [
    {
     "l": "A",
     "t": "S3 Versioning",
     "e": "Each overwrite creates a new version, and a delete adds a delete marker, so earlier versions can be restored."
    },
    {
     "l": "B",
     "t": "A lifecycle rule that moves objects to Glacier",
     "e": "Changes the storage class and cost, not protection from mistakes."
    },
    {
     "l": "C",
     "t": "S3 Transfer Acceleration",
     "e": "Speeds up uploads over long distances."
    },
    {
     "l": "D",
     "t": "Server-side encryption with SSE-KMS",
     "e": "Protects confidentiality, not accidental deletion."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Block, File & Object Storage",
    "url": "cloud-devops/aws/storage/storage-block-file-object-ebs-efs-s3/"
   },
   "note": ""
  },
  {
   "n": 36,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "Which is a design principle of the Reliability pillar of the AWS Well-Architected Framework?",
   "options": [
    {
     "l": "A",
     "t": "Experiment more often.",
     "e": "A Performance Efficiency principle."
    },
    {
     "l": "B",
     "t": "Analyze and attribute expenditure.",
     "e": "A Cost Optimization principle."
    },
    {
     "l": "C",
     "t": "Apply security at all layers.",
     "e": "A Security principle."
    },
    {
     "l": "D",
     "t": "Automatically recover from failure.",
     "e": "Monitor key indicators and trigger automated recovery, rather than waiting for people to react. Other Reliability principles include testing recovery procedures and scaling horizontally."
    }
   ],
   "answer": [
    "D"
   ],
   "see": null,
   "note": ""
  },
  {
   "n": 37,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "Which statement about the availability of AWS Lambda functions is true?",
   "options": [
    {
     "l": "A",
     "t": "You must place the function in an Auto Scaling group to make it available.",
     "e": "Lambda scales on its own and has no instances to manage."
    },
    {
     "l": "B",
     "t": "A function runs in a single Availability Zone unless you pay for provisioned capacity.",
     "e": "Provisioned concurrency reduces cold starts; it is not what provides multi-AZ availability."
    },
    {
     "l": "C",
     "t": "Lambda runs functions across multiple Availability Zones in a Region automatically, with no extra configuration.",
     "e": "High availability within a Region is built in. For a VPC-attached function, you should still select subnets in more than one AZ."
    },
    {
     "l": "D",
     "t": "You must tick a Multi-AZ checkbox when you create the function.",
     "e": "No such setting exists."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Serverless & Managed Compute",
    "url": "cloud-devops/aws/containers-and-serverless/serverless-and-managed-compute/"
   },
   "note": ""
  },
  {
   "n": 38,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "Static assets in an S3 bucket are served to users around the world and load slowly for distant users. Which service reduces latency by caching the content closer to users?",
   "options": [
    {
     "l": "A",
     "t": "Amazon Route 53",
     "e": "Resolves DNS names; it does not cache content."
    },
    {
     "l": "B",
     "t": "Amazon CloudFront",
     "e": "A content delivery network (CDN) that caches copies at edge locations near users."
    },
    {
     "l": "C",
     "t": "AWS Direct Connect",
     "e": "A private link from an on-premises network to AWS, not a global cache."
    },
    {
     "l": "D",
     "t": "AWS Config",
     "e": "A resource compliance service."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "CloudFront CDN",
    "url": "cloud-devops/aws/networking/cloudfront-cdn/"
   },
   "note": ""
  },
  {
   "n": 39,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A workload needs very high I/O performance for temporary scratch data that can be recreated if lost. Which storage fits BEST?",
   "options": [
    {
     "l": "A",
     "t": "Amazon S3 Glacier",
     "e": "Archive storage with slow retrieval."
    },
    {
     "l": "B",
     "t": "Amazon EFS",
     "e": "A network file system; good for sharing, not the lowest-latency scratch space."
    },
    {
     "l": "C",
     "t": "An EBS snapshot",
     "e": "A backup, not a volume you do I/O against."
    },
    {
     "l": "D",
     "t": "EC2 instance store",
     "e": "Disks physically attached to the host give very high I/O, but the data is lost if the instance stops, is terminated, or the drive fails, so use it for buffers, caches, and scratch data."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "EBS, EFS & FSx Storage Options",
    "url": "cloud-devops/aws/storage/storage-options-ebs-efs-fsx/"
   },
   "note": ""
  },
  {
   "n": 40,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A production database on EC2 needs sustained, high IOPS (input/output operations per second) with consistent low latency. Which EBS volume type is designed for this?",
   "options": [
    {
     "l": "A",
     "t": "Throughput Optimized HDD (`st1`)",
     "e": "Built for large sequential throughput, not high random IOPS."
    },
    {
     "l": "B",
     "t": "Provisioned IOPS SSD (`io2`)",
     "e": "You provision the IOPS you need, for latency-sensitive databases."
    },
    {
     "l": "C",
     "t": "Cold HDD (`sc1`)",
     "e": "The cheapest option for infrequently accessed data."
    },
    {
     "l": "D",
     "t": "Instance store HDD",
     "e": "Not an EBS type, and its data is not durable."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "EBS, EFS & FSx Storage Options",
    "url": "cloud-devops/aws/storage/storage-options-ebs-efs-fsx/"
   },
   "note": ""
  },
  {
   "n": 41,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "An application repeatedly queries the same product details from a relational database, and database latency is rising. Which change reduces the load MOST directly?",
   "options": [
    {
     "l": "A",
     "t": "Put an Amazon ElastiCache cluster in front of the database for frequently read data.",
     "e": "Repeated reads are served from memory in microseconds and never reach the database."
    },
    {
     "l": "B",
     "t": "Add a Route 53 record.",
     "e": "DNS has no effect on query load."
    },
    {
     "l": "C",
     "t": "Increase the SQS message retention period.",
     "e": "No queue is involved."
    },
    {
     "l": "D",
     "t": "Move the data to S3 Glacier.",
     "e": "Archive storage with slow retrieval would make it worse."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "DynamoDB & ElastiCache",
    "url": "cloud-devops/aws/databases/dynamodb-and-elasticache/"
   },
   "note": ""
  },
  {
   "n": 42,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "Which AWS database is a fully managed, serverless key-value and document database with single-digit-millisecond performance at any scale?",
   "options": [
    {
     "l": "A",
     "t": "Amazon RDS for MySQL",
     "e": "A managed relational database running on instances you size."
    },
    {
     "l": "B",
     "t": "Amazon Redshift",
     "e": "A data warehouse for analytics queries."
    },
    {
     "l": "C",
     "t": "Amazon DynamoDB",
     "e": "NoSQL (key-value and document), with no servers to manage and on-demand or provisioned capacity."
    },
    {
     "l": "D",
     "t": "Amazon RDS for Oracle",
     "e": "A managed relational database on instances."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "DynamoDB & ElastiCache",
    "url": "cloud-devops/aws/databases/dynamodb-and-elasticache/"
   },
   "note": ""
  },
  {
   "n": 43,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A thumbnail must be generated every time an image is uploaded to an S3 bucket. The company wants no servers to manage. What should it use?",
   "options": [
    {
     "l": "A",
     "t": "An S3 event notification that triggers a Lambda function",
     "e": "Event-driven and serverless; you pay only when images arrive."
    },
    {
     "l": "B",
     "t": "An EC2 instance running a cron job that scans the bucket",
     "e": "Needs a server to run, patch, and pay for around the clock."
    },
    {
     "l": "C",
     "t": "An Elastic Beanstalk environment polling the bucket",
     "e": "Still uses servers, and polling wastes effort."
    },
    {
     "l": "D",
     "t": "A CloudFormation stack that runs every minute",
     "e": "CloudFormation provisions infrastructure; it does not process events."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Serverless & Managed Compute",
    "url": "cloud-devops/aws/containers-and-serverless/serverless-and-managed-compute/"
   },
   "note": ""
  },
  {
   "n": 44,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A company runs its application in two Regions and wants Route 53 to answer each user's DNS query with the Region that gives that user the LOWEST network latency. Which routing policy should it use?",
   "options": [
    {
     "l": "A",
     "t": "Weighted",
     "e": "Splits traffic by fixed percentages regardless of user location."
    },
    {
     "l": "B",
     "t": "Latency-based",
     "e": "Route 53 picks the Region with the lowest measured latency from the user's network."
    },
    {
     "l": "C",
     "t": "Failover",
     "e": "Chooses primary or secondary by health, not by speed."
    },
    {
     "l": "D",
     "t": "Multivalue answer",
     "e": "Returns several healthy records, not the fastest one."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Load Balancing & DNS",
    "url": "cloud-devops/aws/compute/load-balancing-and-dns/"
   },
   "note": ""
  },
  {
   "n": 45,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "The CPU load on a web tier varies through the day. The team wants the Auto Scaling group to keep average CPU utilization near 50% without writing custom logic. What should they configure?",
   "options": [
    {
     "l": "A",
     "t": "Only a scheduled scaling action at fixed times",
     "e": "Works for predictable patterns, but does not react to the actual load."
    },
    {
     "l": "B",
     "t": "Manual changes to the desired capacity",
     "e": "Requires constant human attention."
    },
    {
     "l": "C",
     "t": "A target tracking scaling policy on average CPU utilization",
     "e": "You set the target value, and the group adds or removes instances to hold it."
    },
    {
     "l": "D",
     "t": "A cluster placement group",
     "e": "Controls instance placement for network performance; it does not scale."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Auto Scaling Groups",
    "url": "cloud-devops/aws/compute/auto-scaling-groups/"
   },
   "note": ""
  },
  {
   "n": 46,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "An application must handle millions of TCP requests per second with ultra-low latency and needs a static IP address per Availability Zone. Which load balancer fits?",
   "options": [
    {
     "l": "A",
     "t": "Network Load Balancer",
     "e": "Operates at layer 4 (TCP, UDP, TLS), is built for very high throughput and low latency, and provides a static IP per AZ."
    },
    {
     "l": "B",
     "t": "Application Load Balancer",
     "e": "Layer 7 (HTTP/HTTPS) with content-based routing; no static IPs per AZ."
    },
    {
     "l": "C",
     "t": "Gateway Load Balancer",
     "e": "Used to deploy and scale third-party network appliances."
    },
    {
     "l": "D",
     "t": "Amazon Route 53",
     "e": "A DNS service, not a load balancer."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Load Balancing & DNS",
    "url": "cloud-devops/aws/compute/load-balancing-and-dns/"
   },
   "note": ""
  },
  {
   "n": 47,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A read-heavy web application is slowing down because all queries hit the primary RDS database. Which TWO actions reduce the load on the primary? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Enable S3 Transfer Acceleration.",
     "e": "Applies to S3 transfers, not database queries."
    },
    {
     "l": "B",
     "t": "Create one or more read replicas and send read queries to them.",
     "e": "Replicas serve read traffic so the primary handles mostly writes."
    },
    {
     "l": "C",
     "t": "Add an ElastiCache layer to cache frequent query results.",
     "e": "Frequent reads are answered from memory and never reach the database."
    },
    {
     "l": "D",
     "t": "Move the database files to instance store.",
     "e": "Data is lost when the instance stops or fails, which is unacceptable for a database."
    }
   ],
   "answer": [
    "B",
    "C"
   ],
   "see": {
    "label": "RDS Operations",
    "url": "cloud-devops/aws/databases/databases-rds-operations/"
   },
   "note": ""
  },
  {
   "n": 48,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "Several Linux EC2 instances need a shared, managed file system that uses the NFS (Network File System) protocol and grows and shrinks automatically. Which service fits?",
   "options": [
    {
     "l": "A",
     "t": "Amazon EBS",
     "e": "Block storage normally attached to one instance at a time, in one AZ."
    },
    {
     "l": "B",
     "t": "Amazon S3",
     "e": "Object storage accessed through an API, not an NFS mount."
    },
    {
     "l": "C",
     "t": "EC2 instance store",
     "e": "Local to one host and temporary."
    },
    {
     "l": "D",
     "t": "Amazon EFS",
     "e": "A managed elastic NFS file system that many Linux instances can mount at once."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "EBS, EFS & FSx Storage Options",
    "url": "cloud-devops/aws/storage/storage-options-ebs-efs-fsx/"
   },
   "note": ""
  },
  {
   "n": 49,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A set of EC2 instances running a tightly coupled high-performance computing job needs the LOWEST network latency between instances. What should be used?",
   "options": [
    {
     "l": "A",
     "t": "A cluster placement group",
     "e": "Packs instances close together in one AZ for low-latency, high-throughput networking."
    },
    {
     "l": "B",
     "t": "A spread placement group",
     "e": "Places instances on separate hardware to reduce correlated failure, not to lower latency."
    },
    {
     "l": "C",
     "t": "Instances in different Regions",
     "e": "Adds latency."
    },
    {
     "l": "D",
     "t": "A larger EBS volume",
     "e": "Affects storage, not instance-to-instance networking."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Compute & Scaling",
    "url": "cloud-devops/aws/compute/compute-and-scaling/"
   },
   "note": ""
  },
  {
   "n": 50,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A team wants to be notified when the CPU utilization of an EC2 instance stays above 80% for five minutes. Which service and feature should it use?",
   "options": [
    {
     "l": "A",
     "t": "AWS CloudTrail trail",
     "e": "Records API calls, not performance metrics."
    },
    {
     "l": "B",
     "t": "AWS Config rule",
     "e": "Evaluates configuration compliance, not CPU load."
    },
    {
     "l": "C",
     "t": "An Amazon CloudWatch alarm on the `CPUUtilization` metric",
     "e": "An alarm watches a metric against a threshold and can notify through SNS (Simple Notification Service) or trigger scaling."
    },
    {
     "l": "D",
     "t": "AWS Budgets",
     "e": "Tracks cost and usage, not instance performance."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Storage & Observability",
    "url": "cloud-devops/aws/storage/storage-and-observability/"
   },
   "note": ""
  },
  {
   "n": 51,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "Messages in a queue must be processed in the exact order they were sent, with no duplicates. Which should be used?",
   "options": [
    {
     "l": "A",
     "t": "An SQS standard queue",
     "e": "Offers at-least-once delivery and best-effort ordering, so duplicates and reordering can occur."
    },
    {
     "l": "B",
     "t": "An SQS FIFO queue",
     "e": "First-In-First-Out queues preserve order within a message group and provide exactly-once processing through deduplication."
    },
    {
     "l": "C",
     "t": "An SNS standard topic",
     "e": "Does not guarantee ordering."
    },
    {
     "l": "D",
     "t": "A Lambda function with reserved concurrency",
     "e": "A compute setting, not a message-ordering feature."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Messaging & Event-Driven Services",
    "url": "cloud-devops/aws/integration-and-analytics/messaging-and-event-driven-services/"
   },
   "note": ""
  },
  {
   "n": 52,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A team needs EC2 CPU metrics at one-minute granularity to scale faster. What should they do?",
   "options": [
    {
     "l": "A",
     "t": "Nothing; metrics are always at one-second granularity.",
     "e": "Default EC2 metrics are not at that granularity."
    },
    {
     "l": "B",
     "t": "Enable AWS Config on the instance.",
     "e": "Config does not change metric frequency."
    },
    {
     "l": "C",
     "t": "Turn on CloudTrail data events.",
     "e": "CloudTrail logs API activity, not metrics."
    },
    {
     "l": "D",
     "t": "Enable detailed monitoring on the instance.",
     "e": "Basic monitoring publishes EC2 metrics every 5 minutes; detailed monitoring publishes them every minute (for an extra charge)."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Storage & Observability",
    "url": "cloud-devops/aws/storage/storage-and-observability/"
   },
   "note": ""
  },
  {
   "n": 53,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "What are AWS edge locations used for?",
   "options": [
    {
     "l": "A",
     "t": "Caching content close to users for services such as CloudFront, and answering DNS queries for Route 53",
     "e": "Edge locations are a global network of sites that bring content and DNS responses closer to end users."
    },
    {
     "l": "B",
     "t": "Running EC2 instances in a customer's chosen Availability Zone",
     "e": "EC2 runs in Regions and AZs, not edge locations."
    },
    {
     "l": "C",
     "t": "Storing RDS Multi-AZ standby databases",
     "e": "Standbys live in another AZ of the same Region."
    },
    {
     "l": "D",
     "t": "Hosting the AWS Management Console only",
     "e": "Not their purpose."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "CloudFront CDN",
    "url": "cloud-devops/aws/networking/cloudfront-cdn/"
   },
   "note": ""
  },
  {
   "n": 54,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company will run a steady, predictable EC2 workload continuously for the next three years and wants the LOWEST cost. Interruptions are not acceptable. What should it choose?",
   "options": [
    {
     "l": "A",
     "t": "On-Demand Instances",
     "e": "Flexible but the most expensive for a steady workload."
    },
    {
     "l": "B",
     "t": "Spot Instances",
     "e": "Cheap but can be interrupted with short notice."
    },
    {
     "l": "C",
     "t": "On-Demand Dedicated Hosts",
     "e": "Physical servers for licensing or compliance needs; costly, and no commitment discount."
    },
    {
     "l": "D",
     "t": "A three-year Compute Savings Plan",
     "e": "A commitment to a spend per hour gives a large discount versus On-Demand, with no interruptions."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "EC2 Instance Types & Purchasing Options",
    "url": "cloud-devops/aws/compute/ec2-instance-types-and-purchasing-options/"
   },
   "note": ""
  },
  {
   "n": 55,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "Application logs are stored in S3 Standard. They are rarely read after 90 days and must be deleted after one year. How can the company reduce cost with the LEAST effort?",
   "options": [
    {
     "l": "A",
     "t": "Download and re-upload the logs to another bucket each quarter.",
     "e": "Manual, slow, and costs transfer and request fees."
    },
    {
     "l": "B",
     "t": "Create an S3 Lifecycle rule that transitions objects to a cheaper storage class after 90 days and expires them after 365 days.",
     "e": "S3 applies the transition and expiration automatically, with nothing to run."
    },
    {
     "l": "C",
     "t": "Write a script on an EC2 instance that deletes old logs.",
     "e": "Needs a server and code to maintain, and only deletes; it does not move data to a cheaper class."
    },
    {
     "l": "D",
     "t": "Keep everything in S3 Standard and review it yearly.",
     "e": "Pays the highest storage price for data that is rarely read."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Block, File & Object Storage",
    "url": "cloud-devops/aws/storage/storage-block-file-object-ebs-efs-s3/"
   },
   "note": ""
  },
  {
   "n": 56,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A finance team wants an email when the forecasted monthly spend is expected to exceed a set amount. Which service should it use?",
   "options": [
    {
     "l": "A",
     "t": "AWS Cost Explorer",
     "e": "Visualizes and analyzes cost history and forecasts; it is not the alerting tool."
    },
    {
     "l": "B",
     "t": "AWS Budgets",
     "e": "You set cost or usage thresholds (actual or forecasted) and get alerts by email or SNS."
    },
    {
     "l": "C",
     "t": "AWS CloudTrail",
     "e": "Logs API activity, not spend."
    },
    {
     "l": "D",
     "t": "Amazon CloudFront",
     "e": "A CDN."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Cost Management Tools",
    "url": "cloud-devops/aws/operations-and-cost/cost-management-tools/"
   },
   "note": ""
  },
  {
   "n": 57,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A manager wants to see a chart of the account's spending by service over the last six months. Which tool is designed for this?",
   "options": [
    {
     "l": "A",
     "t": "AWS Budgets",
     "e": "Sets thresholds and alerts rather than exploring history."
    },
    {
     "l": "B",
     "t": "AWS Config",
     "e": "Tracks resource configuration."
    },
    {
     "l": "C",
     "t": "Amazon CloudWatch Logs",
     "e": "Stores application and system logs."
    },
    {
     "l": "D",
     "t": "AWS Cost Explorer",
     "e": "Lets you view and filter cost and usage by service, account, tag, and time period."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Cost Management Tools",
    "url": "cloud-devops/aws/operations-and-cost/cost-management-tools/"
   },
   "note": ""
  },
  {
   "n": 58,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company stores data in S3 but does not know how often each object will be accessed, and access patterns change unpredictably. Which storage class minimizes cost without a retrieval fee surprise or manual management?",
   "options": [
    {
     "l": "A",
     "t": "S3 Standard for everything",
     "e": "Simple, but pays top price for objects that go cold."
    },
    {
     "l": "B",
     "t": "S3 Glacier Deep Archive for everything",
     "e": "Retrieval takes hours, so unsuitable for data that may be needed quickly."
    },
    {
     "l": "C",
     "t": "S3 Intelligent-Tiering",
     "e": "It monitors access and moves objects between access tiers automatically, with no retrieval fees for the frequent and infrequent access tiers."
    },
    {
     "l": "D",
     "t": "S3 One Zone-IA for everything",
     "e": "Has retrieval fees and stores data in a single AZ, which lowers durability against an AZ loss."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Block, File & Object Storage",
    "url": "cloud-devops/aws/storage/storage-block-file-object-ebs-efs-s3/"
   },
   "note": ""
  },
  {
   "n": 59,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "Which is a cost benefit of moving from an on-premises data center to AWS?",
   "options": [
    {
     "l": "A",
     "t": "Paying a fixed upfront cost for capacity that is always fully used",
     "e": "That describes on-premises buying, not the cloud."
    },
    {
     "l": "B",
     "t": "Trading upfront capital expense for variable, pay-as-you-go expense",
     "e": "You pay for what you use instead of investing in servers before knowing the demand."
    },
    {
     "l": "C",
     "t": "Buying hardware sized for the yearly peak",
     "e": "The cloud removes the need to size for the peak, since capacity scales on demand."
    },
    {
     "l": "D",
     "t": "Taking over the cost of physical security",
     "e": "AWS handles physical security of the facilities."
    }
   ],
   "answer": [
    "B"
   ],
   "see": null,
   "note": ""
  },
  {
   "n": 60,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A development team uses a fleet of EC2 instances only during business hours, Monday to Friday. Which TWO actions reduce cost? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Purchase three-year All Upfront Reserved Instances for the whole fleet.",
     "e": "Commits to 24/7 capacity for years, but the instances are idle most of the week."
    },
    {
     "l": "B",
     "t": "Move the fleet to Dedicated Hosts.",
     "e": "Adds cost and is only for licensing or compliance needs."
    },
    {
     "l": "C",
     "t": "Stop the instances outside business hours, for example with a schedule.",
     "e": "Stopped instances do not incur compute charges (attached EBS storage still does), cutting the bill for idle nights and weekends."
    },
    {
     "l": "D",
     "t": "Choose an instance size that matches the workload's measured CPU and memory use.",
     "e": "Right-sizing removes spend on unused capacity."
    }
   ],
   "answer": [
    "C",
    "D"
   ],
   "see": {
    "label": "Cost Management Tools",
    "url": "cloud-devops/aws/operations-and-cost/cost-management-tools/"
   },
   "note": ""
  },
  {
   "n": 61,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A function runs a few times a day for a few seconds each time. Which compute option is likely the LOWEST cost?",
   "options": [
    {
     "l": "A",
     "t": "AWS Lambda, billed per request and per duration",
     "e": "You pay for the requests and execution time, and nothing while idle."
    },
    {
     "l": "B",
     "t": "An EC2 instance running 24/7",
     "e": "Pays for every hour even when idle."
    },
    {
     "l": "C",
     "t": "A Dedicated Host",
     "e": "A whole physical server; very costly for a tiny job."
    },
    {
     "l": "D",
     "t": "An always-on container cluster with idle capacity",
     "e": "Pays for idle capacity."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Serverless & Managed Compute",
    "url": "cloud-devops/aws/containers-and-serverless/serverless-and-managed-compute/"
   },
   "note": ""
  },
  {
   "n": 62,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "Which data transfer is generally free of charge on AWS?",
   "options": [
    {
     "l": "A",
     "t": "Data transferred out to the internet from EC2",
     "e": "Charged per GB beyond a small free allowance."
    },
    {
     "l": "B",
     "t": "Data transferred between two AWS Regions",
     "e": "Charged per GB."
    },
    {
     "l": "C",
     "t": "Data transferred between EC2 instances in different Availability Zones",
     "e": "Charged per GB, which is why cross-AZ chatter adds up."
    },
    {
     "l": "D",
     "t": "Data transferred in from the internet to AWS",
     "e": "Inbound data transfer is free."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Cost Management Tools",
    "url": "cloud-devops/aws/operations-and-cost/cost-management-tools/"
   },
   "note": ""
  },
  {
   "n": 63,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "Finance wants to see how much each project spends on AWS, even though the projects share one account. What should the company do?",
   "options": [
    {
     "l": "A",
     "t": "Put each project in a different Region.",
     "e": "Complicates the architecture and does not give a clean breakdown."
    },
    {
     "l": "B",
     "t": "Enable CloudTrail for every project.",
     "e": "Logs API activity, not cost."
    },
    {
     "l": "C",
     "t": "Tag resources with a project tag and activate it as a cost allocation tag.",
     "e": "Activated tags appear in Cost Explorer and the cost reports, so spend can be grouped by project."
    },
    {
     "l": "D",
     "t": "Subscribe to AWS Shield Advanced.",
     "e": "A DDoS protection service."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Cost Management Tools",
    "url": "cloud-devops/aws/operations-and-cost/cost-management-tools/"
   },
   "note": ""
  },
  {
   "n": 64,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "Which is a design principle of the Cost Optimization pillar of the AWS Well-Architected Framework?",
   "options": [
    {
     "l": "A",
     "t": "Apply security at all layers.",
     "e": "A Security principle."
    },
    {
     "l": "B",
     "t": "Adopt a consumption model.",
     "e": "Pay only for the computing resources you consume and scale usage with business needs. Other principles include measuring overall efficiency and analyzing and attributing expenditure."
    },
    {
     "l": "C",
     "t": "Go global in minutes.",
     "e": "A Performance Efficiency principle."
    },
    {
     "l": "D",
     "t": "Automatically recover from failure.",
     "e": "A Reliability principle."
    }
   ],
   "answer": [
    "B"
   ],
   "see": null,
   "note": ""
  },
  {
   "n": 65,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A team terminated its EC2 instances but is still being charged for storage. The instances were launched with default settings and had an extra EBS data volume attached at launch. Which resource is MOST likely still incurring charges?",
   "options": [
    {
     "l": "A",
     "t": "The additional EBS data volume",
     "e": "By default, the root volume is deleted on termination, but additional volumes are kept unless \"delete on termination\" was set, and unattached volumes keep billing until deleted."
    },
    {
     "l": "B",
     "t": "The instances' root volumes",
     "e": "Deleted on termination by default."
    },
    {
     "l": "C",
     "t": "The instances' security group",
     "e": "Security groups are free."
    },
    {
     "l": "D",
     "t": "The instances' private IPv4 addresses",
     "e": "Released at termination and not billed."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Cost Management Tools",
    "url": "cloud-devops/aws/operations-and-cost/cost-management-tools/"
   },
   "note": ""
  }
 ]
};
