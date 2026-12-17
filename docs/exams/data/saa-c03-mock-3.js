window.EXAMS = window.EXAMS || {};
window.EXAMS["saa-c03-mock-3"] = {
 "id": "saa-c03-mock-3",
 "title": "SAA-C03 Mock Exam 3: Resilience, Migration and Performance",
 "description": "The hard end: disaster recovery, hybrid, migration, performance and cost.",
 "minutes": 130,
 "questions": [
  {
   "n": 1,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company connects its data center to AWS with a Direct Connect link. Compliance now requires all traffic on this path to be encrypted in transit, using the least change to the existing setup. What should the architect do?",
   "options": [
    {
     "l": "A",
     "t": "Nothing, because Direct Connect encrypts all traffic by default.",
     "e": "Direct Connect is a private line but does not encrypt traffic by default."
    },
    {
     "l": "B",
     "t": "Create a Site-to-Site VPN that runs over the Direct Connect link.",
     "e": "An IPsec VPN over a Direct Connect public virtual interface adds encryption in transit while keeping the dedicated path."
    },
    {
     "l": "C",
     "t": "Attach a security group to the Direct Connect connection.",
     "e": "Security groups attach to network interfaces, not to Direct Connect connections, and they filter traffic rather than encrypt it."
    },
    {
     "l": "D",
     "t": "Add a network ACL (access control list) rule that requires encryption.",
     "e": "Network ACLs match addresses, ports and protocols. They cannot require or perform encryption."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "VPC Connectivity & Hybrid Networking",
    "url": "cloud-devops/aws/networking/vpc-connectivity-and-hybrid-networking/"
   },
   "note": ""
  },
  {
   "n": 2,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A production RDS for MySQL instance was created without encryption. Security now requires encryption at rest, with the shortest possible outage. Which approach works?",
   "options": [
    {
     "l": "A",
     "t": "Take a snapshot, copy it with encryption enabled, and restore a new instance from the encrypted copy.",
     "e": "Encryption cannot be added in place. The supported path is snapshot, encrypted copy, restore, then switch the application over."
    },
    {
     "l": "B",
     "t": "Create a read replica, enable encryption on the replica, and promote it.",
     "e": "A replica of an unencrypted instance cannot be encrypted."
    },
    {
     "l": "C",
     "t": "Edit the instance and turn on the encryption setting.",
     "e": "The setting can only be chosen at creation time. Existing instances cannot be modified to turn it on."
    },
    {
     "l": "D",
     "t": "Enable Transparent Data Encryption on the running instance with a parameter group change.",
     "e": "A parameter group change does not turn on storage encryption for RDS for MySQL."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "RDS Operations",
    "url": "cloud-devops/aws/databases/databases-rds-operations/"
   },
   "note": ""
  },
  {
   "n": 3,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Account A has an EBS snapshot encrypted with a customer managed KMS key. It must be shared with account B so that account B can create volumes from it. What is required?",
   "options": [
    {
     "l": "A",
     "t": "Make the snapshot public.",
     "e": "Encrypted snapshots cannot be made public."
    },
    {
     "l": "B",
     "t": "Share the snapshot only. Account B's own default key is used automatically.",
     "e": "Account B cannot read the data without permission to use the key that encrypted it."
    },
    {
     "l": "C",
     "t": "Copy the snapshot re-encrypted with the AWS managed `aws/ebs` key, then share it.",
     "e": "Snapshots encrypted with an AWS managed key cannot be shared with other accounts."
    },
    {
     "l": "D",
     "t": "Share the snapshot with account B and allow account B to use the customer managed key in the key policy.",
     "e": "Both the snapshot permission and key access are needed. Account B can then copy the snapshot and re-encrypt it with its own key."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "KMS, Secrets Manager & Cognito",
    "url": "cloud-devops/aws/security-and-governance/kms-secrets-and-cognito/"
   },
   "note": ""
  },
  {
   "n": 4,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A retail company's partners upload daily order files using SFTP (Secure File Transfer Protocol). The files must land in an S3 bucket. The company wants the LEAST operational overhead and no servers to patch. Which solution fits?",
   "options": [
    {
     "l": "A",
     "t": "An EC2 instance running an SFTP daemon that syncs to S3 on a schedule.",
     "e": "Works, but you patch, scale and secure the instance yourself."
    },
    {
     "l": "B",
     "t": "An S3 File Gateway that partners mount over NFS.",
     "e": "The partners need SFTP. File Gateway offers NFS and SMB, and it is meant for on-premises applications."
    },
    {
     "l": "C",
     "t": "AWS Transfer Family with an SFTP server whose storage is the S3 bucket.",
     "e": "It is a managed SFTP endpoint that writes straight to S3, with user authentication built in."
    },
    {
     "l": "D",
     "t": "An AWS DataSync agent installed at each partner site.",
     "e": "DataSync is a bulk transfer service you run yourself. It is not a protocol endpoint that partners connect to."
    }
   ],
   "answer": [
    "C"
   ],
   "see": null,
   "note": ""
  },
  {
   "n": 5,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company serves private reports from an S3 bucket through CloudFront. Only CloudFront must be able to read the objects. Which is the MOST secure setup?",
   "options": [
    {
     "l": "A",
     "t": "Make the bucket public and require a secret `Referer` header.",
     "e": "The bucket stays public, and a header value is easy to leak or copy."
    },
    {
     "l": "B",
     "t": "Create pre-signed URLs for every object and publish them on the website.",
     "e": "Heavy to manage, and anyone holding a URL can use it until it expires."
    },
    {
     "l": "C",
     "t": "Use an origin access control (OAC) and a bucket policy that allows only the CloudFront distribution.",
     "e": "The bucket stays private and CloudFront signs its requests to S3."
    },
    {
     "l": "D",
     "t": "Attach a security group to the bucket that allows CloudFront IP ranges.",
     "e": "S3 buckets have no security groups."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "CloudFront CDN",
    "url": "cloud-devops/aws/networking/cloudfront-cdn/"
   },
   "note": ""
  },
  {
   "n": 6,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company serves a website through CloudFront with an Application Load Balancer as the origin. Security requires that traffic is encrypted in transit on both the viewer-to-CloudFront hop and the CloudFront-to-origin hop. Which TWO changes meet this? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Turn on EBS encryption for the web servers behind the load balancer.",
     "e": "That protects data at rest on disks. It does nothing for traffic in transit."
    },
    {
     "l": "B",
     "t": "Set the viewer protocol policy to redirect HTTP to HTTPS.",
     "e": "Viewers are forced onto HTTPS for the first hop."
    },
    {
     "l": "C",
     "t": "Enable Origin Shield for the distribution.",
     "e": "Origin Shield is an extra caching layer that lowers origin load. It does not set encryption."
    },
    {
     "l": "D",
     "t": "Set the origin protocol policy to HTTPS only.",
     "e": "CloudFront then connects to the load balancer with TLS (Transport Layer Security) only."
    },
    {
     "l": "E",
     "t": "Attach an IAM role to the distribution.",
     "e": "CloudFront distributions do not use IAM roles to encrypt traffic."
    }
   ],
   "answer": [
    "B",
    "D"
   ],
   "see": {
    "label": "CloudFront CDN",
    "url": "cloud-devops/aws/networking/cloudfront-cdn/"
   },
   "note": ""
  },
  {
   "n": 7,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Containers on ECS Fargate need to read one DynamoDB table. Different services need different permissions, and no long-lived access keys may be used. What is the correct approach?",
   "options": [
    {
     "l": "A",
     "t": "Put IAM user access keys in the task definition environment variables.",
     "e": "Long-lived keys in configuration are what the requirement forbids."
    },
    {
     "l": "B",
     "t": "Add the permissions to an EC2 instance profile used by the cluster.",
     "e": "Fargate has no EC2 instances you manage, and an instance profile would be shared by every workload anyway."
    },
    {
     "l": "C",
     "t": "Add the permissions to the task execution role.",
     "e": "The execution role is used by ECS itself to pull images and write logs. Application code uses the task role."
    },
    {
     "l": "D",
     "t": "Create an IAM task role per service and set it in the task definition.",
     "e": "Each service gets temporary credentials with only its own permissions."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Container Orchestration: ECS & EKS",
    "url": "cloud-devops/aws/containers-and-serverless/container-orchestration-ecs-eks/"
   },
   "note": ""
  },
  {
   "n": 8,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A data lake in S3 is queried with Athena. Analysts in the finance team may see all rows but must not see the `salary` column. The company wants central governance. What should the architect use?",
   "options": [
    {
     "l": "A",
     "t": "Lake Formation data filters that exclude the column for the finance role.",
     "e": "Lake Formation grants permissions at database, table and column level, and Athena enforces them."
    },
    {
     "l": "B",
     "t": "A separate copy of the data per team, stored in different buckets.",
     "e": "Possible, but it duplicates data and creates governance work."
    },
    {
     "l": "C",
     "t": "S3 bucket policies that deny access to the column.",
     "e": "Bucket policies work on objects and prefixes, not columns inside a file."
    },
    {
     "l": "D",
     "t": "Security groups on the Athena service.",
     "e": "Athena is serverless and has no security groups for data access control."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Data Analytics: Glue, Lake Formation & EMR",
    "url": "cloud-devops/aws/integration-and-analytics/data-analytics-glue-lake-formation-emr/"
   },
   "note": ""
  },
  {
   "n": 9,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A regulated company must keep backups for 7 years so that nobody, including the root user, can delete or shorten them. Which feature meets this?",
   "options": [
    {
     "l": "A",
     "t": "An IAM policy that denies `backup:DeleteRecoveryPoint`.",
     "e": "An administrator can still edit or remove an IAM policy."
    },
    {
     "l": "B",
     "t": "AWS Backup Vault Lock in compliance mode.",
     "e": "After the cooling-off period the lock cannot be changed or removed, and recovery points cannot be deleted before the retention ends."
    },
    {
     "l": "C",
     "t": "S3 Versioning on the backup bucket.",
     "e": "Versioning keeps old versions, but a user with permission can still delete them."
    },
    {
     "l": "D",
     "t": "MFA on the backup administrator role.",
     "e": "MFA makes access harder, but the person with MFA can still delete."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Security & Compliance Services",
    "url": "cloud-devops/aws/security-and-governance/aws-security-and-compliance-services/"
   },
   "note": ""
  },
  {
   "n": 10,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Any security group that opens SSH (port 22) to `0.0.0.0/0` must be detected and fixed automatically across an account. Which combination fits?",
   "options": [
    {
     "l": "A",
     "t": "An AWS Config rule with an automatic remediation action that runs a Systems Manager Automation document.",
     "e": "Config evaluates configuration against a rule (such as restricted SSH) and can run a remediation Automation runbook on non-compliant resources."
    },
    {
     "l": "B",
     "t": "A CloudTrail trail with an SNS email on every API call.",
     "e": "Notifies people of everything and fixes nothing."
    },
    {
     "l": "C",
     "t": "VPC Flow Logs with a weekly Athena query.",
     "e": "Shows traffic, not configuration, and is slow and manual."
    },
    {
     "l": "D",
     "t": "GuardDuty with a finding export to S3.",
     "e": "GuardDuty detects threats from logs. It does not enforce security group configuration."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "AWS Systems Manager",
    "url": "cloud-devops/aws/security-and-governance/aws-systems-manager/"
   },
   "note": ""
  },
  {
   "n": 11,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Administrators need shell access to EC2 instances in private subnets. There must be no inbound ports open, no SSH key management, and every session must be logged. What should be used?",
   "options": [
    {
     "l": "A",
     "t": "A bastion host with SSH keys rotated monthly.",
     "e": "Still needs an open port and key handling."
    },
    {
     "l": "B",
     "t": "A Site-to-Site VPN with SSH open to the corporate range.",
     "e": "Port 22 is still open, and logging is not built in."
    },
    {
     "l": "C",
     "t": "Systems Manager Session Manager with session logs sent to S3 or CloudWatch Logs.",
     "e": "The SSM Agent calls out to Systems Manager, so no inbound port is needed. Access is controlled by IAM and sessions can be logged."
    },
    {
     "l": "D",
     "t": "EC2 Instance Connect with port 22 open to the internet.",
     "e": "Needs the inbound port, which the requirement rules out."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "AWS Systems Manager",
    "url": "cloud-devops/aws/security-and-governance/aws-systems-manager/"
   },
   "note": ""
  },
  {
   "n": 12,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A mobile app calls an API Gateway REST API. Users must sign up and sign in with email, and the API must reject calls from users who are not signed in, with minimal custom code. What should be used?",
   "options": [
    {
     "l": "A",
     "t": "IAM users created for every mobile user.",
     "e": "IAM users do not scale to app customers and are not meant for sign-up flows."
    },
    {
     "l": "B",
     "t": "A Cognito user pool with a Cognito authorizer on the API.",
     "e": "The user pool handles sign-up and sign-in, and API Gateway validates the tokens."
    },
    {
     "l": "C",
     "t": "An API key embedded in the app.",
     "e": "API keys identify a client for throttling. They are not user authentication and can be extracted from the app."
    },
    {
     "l": "D",
     "t": "A security group on the API stage.",
     "e": "API Gateway stages have no security groups."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "KMS, Secrets Manager & Cognito",
    "url": "cloud-devops/aws/security-and-governance/kms-secrets-and-cognito/"
   },
   "note": ""
  },
  {
   "n": 13,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company copies files from an on-premises NAS to S3 over a Direct Connect private virtual interface. The traffic must not cross the public internet, must be encrypted in transit, and the copy must be verified. What should be used?",
   "options": [
    {
     "l": "A",
     "t": "`aws s3 sync` through the public S3 endpoint over the internet.",
     "e": "Uses the public internet path, which is what the company wants to avoid."
    },
    {
     "l": "B",
     "t": "A Snowball Edge device shipped every night.",
     "e": "Not practical for a recurring copy, and it does not use the existing link."
    },
    {
     "l": "C",
     "t": "A web browser upload through the S3 console.",
     "e": "Not suitable for bulk transfers from a NAS, with no scheduling or verification."
    },
    {
     "l": "D",
     "t": "An AWS DataSync agent that connects to a DataSync VPC interface endpoint.",
     "e": "The agent talks to DataSync privately over the Direct Connect link, uses TLS, and DataSync verifies data integrity after the transfer."
    }
   ],
   "answer": [
    "D"
   ],
   "see": null,
   "note": ""
  },
  {
   "n": 14,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A website behind CloudFront is attacked by clients that send thousands of requests a minute from rotating IP addresses. The company wants to block any client that exceeds 2,000 requests in 5 minutes. What should it use?",
   "options": [
    {
     "l": "A",
     "t": "A security group deny rule on the origin.",
     "e": "Security groups only allow traffic. They have no deny rules."
    },
    {
     "l": "B",
     "t": "A network ACL on the CloudFront distribution.",
     "e": "Network ACLs belong to subnets, not CloudFront distributions."
    },
    {
     "l": "C",
     "t": "Shield Standard only.",
     "e": "Shield Standard protects against common network and transport layer attacks. It has no per-client request counting rule."
    },
    {
     "l": "D",
     "t": "An AWS WAF rate-based rule attached to the distribution.",
     "e": "A rate-based rule counts requests per client over a window and blocks those above the limit."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Security & Compliance Services",
    "url": "cloud-devops/aws/security-and-governance/aws-security-and-compliance-services/"
   },
   "note": ""
  },
  {
   "n": 15,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "An application in us-east-1 reads a database password from Secrets Manager. A disaster recovery stack in eu-west-1 needs the same secret, with the least effort and no manual copying. What should the architect do?",
   "options": [
    {
     "l": "A",
     "t": "Copy the secret value by hand into a Systems Manager parameter in eu-west-1.",
     "e": "Manual copying will drift when the secret rotates."
    },
    {
     "l": "B",
     "t": "Replicate the secret to eu-west-1 using Secrets Manager multi-Region replication.",
     "e": "Replicas stay in sync with the primary, including after rotation."
    },
    {
     "l": "C",
     "t": "Store the password in an S3 bucket in eu-west-1.",
     "e": "Weakens security and loses rotation."
    },
    {
     "l": "D",
     "t": "Reuse the us-east-1 secret by sharing its ARN (Amazon Resource Name) with a public resource policy.",
     "e": "A public policy is a security problem, and the DR Region would depend on the failed Region."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "KMS, Secrets Manager & Cognito",
    "url": "cloud-devops/aws/security-and-governance/kms-secrets-and-cognito/"
   },
   "note": ""
  },
  {
   "n": 16,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company's AWS Organization must guarantee that EBS volumes in all member accounts are encrypted. Which TWO actions together enforce this? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Enable EBS encryption by default in each Region of each account.",
     "e": "New volumes and snapshot copies are encrypted without anyone having to choose it."
    },
    {
     "l": "B",
     "t": "Enable S3 default encryption in the management account.",
     "e": "S3 and EBS are separate services, and this affects only one bucket setting."
    },
    {
     "l": "C",
     "t": "Attach an SCP that denies `ec2:RunInstances` and `ec2:CreateVolume` when `ec2:Encrypted` is false.",
     "e": "The SCP is a guardrail that no account administrator can bypass."
    },
    {
     "l": "D",
     "t": "Add an IAM policy to the root user of each account.",
     "e": "IAM policies cannot restrict the root user, and this would need to be done account by account."
    },
    {
     "l": "E",
     "t": "Enable GuardDuty in every account.",
     "e": "GuardDuty detects threats. It does not enforce encryption settings."
    }
   ],
   "answer": [
    "A",
    "C"
   ],
   "see": {
    "label": "AWS Organizations & Control Tower",
    "url": "cloud-devops/aws/security-and-governance/aws-organizations-and-control-tower/"
   },
   "note": ""
  },
  {
   "n": 17,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Pods on an Amazon EKS cluster need to write to one S3 bucket. Other pods on the same nodes must not get that access. What is the BEST approach?",
   "options": [
    {
     "l": "A",
     "t": "Attach the S3 permissions to the worker node instance profile.",
     "e": "Every pod on the node would inherit the access."
    },
    {
     "l": "B",
     "t": "Store access keys in a Kubernetes ConfigMap.",
     "e": "Long-lived keys in plain configuration are a security risk."
    },
    {
     "l": "C",
     "t": "Associate an IAM role with the pod's Kubernetes service account, using IRSA (IAM Roles for Service Accounts) or EKS Pod Identity.",
     "e": "Only pods using that service account get temporary credentials for the role."
    },
    {
     "l": "D",
     "t": "Open the bucket to the VPC CIDR (Classless Inter-Domain Routing) range.",
     "e": "Every workload in the VPC would get access."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Container Orchestration: ECS & EKS",
    "url": "cloud-devops/aws/containers-and-serverless/container-orchestration-ecs-eks/"
   },
   "note": ""
  },
  {
   "n": 18,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company wants workloads in a VPC to reach only `*.example.com` on the internet and have all other outbound destinations blocked. Which service can filter by domain name?",
   "options": [
    {
     "l": "A",
     "t": "AWS Network Firewall with a domain list rule group.",
     "e": "Network Firewall can allow or deny outbound traffic by domain name."
    },
    {
     "l": "B",
     "t": "Security groups with domain names as destinations.",
     "e": "Security group rules use IP ranges, security groups or prefix lists, not domain names."
    },
    {
     "l": "C",
     "t": "Network ACLs with a domain match.",
     "e": "Network ACLs match IP ranges and ports only."
    },
    {
     "l": "D",
     "t": "VPC Flow Logs.",
     "e": "Flow logs record traffic. They do not block anything."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "VPC Security Groups & Flow Logs",
    "url": "cloud-devops/aws/networking/vpc-security-groups-and-flow-logs/"
   },
   "note": ""
  },
  {
   "n": 19,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A Lambda function in a VPC connects to an RDS for MySQL database. The company does not want any long-lived database password in code or configuration. What is the MOST secure option?",
   "options": [
    {
     "l": "A",
     "t": "Store the password in a Lambda environment variable encrypted with KMS.",
     "e": "The value is still a long-lived static password."
    },
    {
     "l": "B",
     "t": "Turn on IAM database authentication and have the function request a short-lived auth token.",
     "e": "The function signs in with its execution role, and the token expires after 15 minutes."
    },
    {
     "l": "C",
     "t": "Store the password in an S3 object that the function reads.",
     "e": "A static password in a bucket is the same weakness with more places to leak."
    },
    {
     "l": "D",
     "t": "Place the password in the Lambda deployment package.",
     "e": "A hard-coded password is the least secure option."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Aurora & RDS Proxy",
    "url": "cloud-devops/aws/databases/aurora-and-rds-proxy/"
   },
   "note": ""
  },
  {
   "n": 20,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company wants to make sure that no account in its Organization can stop or delete CloudTrail logging, even by an account administrator. What should the architect do?",
   "options": [
    {
     "l": "A",
     "t": "Add an IAM policy in each account that denies `cloudtrail:StopLogging`.",
     "e": "An account administrator can edit or remove the policy."
    },
    {
     "l": "B",
     "t": "Create a Config rule that reports when CloudTrail is stopped.",
     "e": "Detective control only. The trail would already be stopped."
    },
    {
     "l": "C",
     "t": "Use permission boundaries on the root user.",
     "e": "Permission boundaries apply to IAM users and roles, not the root user."
    },
    {
     "l": "D",
     "t": "Attach an SCP that denies `cloudtrail:StopLogging` and `cloudtrail:DeleteTrail`.",
     "e": "SCPs set a ceiling that no one in the member accounts can override, including administrators."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "AWS Organizations & Control Tower",
    "url": "cloud-devops/aws/security-and-governance/aws-organizations-and-control-tower/"
   },
   "note": ""
  },
  {
   "n": 21,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company needs a disaster recovery plan with an RPO of a few minutes and an RTO of 1 to 2 hours. It wants the LOWEST cost that still meets those numbers. Which strategy fits?",
   "options": [
    {
     "l": "A",
     "t": "Pilot light: continuously replicate the database, keep AMIs (Amazon Machine Images) and templates ready, and start the application tier during failover.",
     "e": "Continuous replication gives the minute-level RPO. Starting servers during failover fits an RTO of an hour or two, at low cost."
    },
    {
     "l": "B",
     "t": "Backup and restore with hourly snapshots copied to another Region.",
     "e": "RPO would be up to an hour, which misses the target."
    },
    {
     "l": "C",
     "t": "Multi-site active-active in two Regions.",
     "e": "Meets the targets but costs the most."
    },
    {
     "l": "D",
     "t": "Warm standby with a scaled-down copy of the full application always running.",
     "e": "Faster than needed, and it costs more than pilot light."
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
   "n": 22,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A payment platform requires an RPO of seconds and an RTO under 15 minutes. Leadership will not pay for a full second production environment running at full size. Which strategy is the BEST fit?",
   "options": [
    {
     "l": "A",
     "t": "Pilot light.",
     "e": "Only the data layer runs. Starting and scaling the application during failover is slower than 15 minutes."
    },
    {
     "l": "B",
     "t": "Backup and restore.",
     "e": "Recovery takes hours, and data loss depends on the backup interval."
    },
    {
     "l": "C",
     "t": "Warm standby.",
     "e": "A smaller but fully working copy is always running, so failover only needs scaling up and a traffic switch."
    },
    {
     "l": "D",
     "t": "Multi-site active-active at full capacity.",
     "e": "Meets the targets but is exactly the full-size second environment leadership refused."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Disaster Recovery Strategies",
    "url": "cloud-devops/aws/operations-and-cost/disaster-recovery-strategies/"
   },
   "note": ""
  },
  {
   "n": 23,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A web app runs in us-east-1 and has a standby copy in eu-west-1. Users should always go to us-east-1 unless it is unhealthy, then switch to eu-west-1 automatically. Which Route 53 setup fits?",
   "options": [
    {
     "l": "A",
     "t": "Weighted routing with equal weights.",
     "e": "Sends half of the traffic to each Region all the time."
    },
    {
     "l": "B",
     "t": "Latency-based routing without health checks.",
     "e": "Routes by lowest latency and cannot detect an unhealthy endpoint without health checks."
    },
    {
     "l": "C",
     "t": "Failover routing with a health check on the primary record.",
     "e": "It is the active-passive pattern: primary while healthy, secondary when the health check fails."
    },
    {
     "l": "D",
     "t": "Geolocation routing by continent.",
     "e": "Routes by user location, not endpoint health."
    }
   ],
   "answer": [
    "C"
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
   "stem": "An application runs active-active in three Regions. Users must reach the Region with the best response time, and an unhealthy Region must be removed from answers automatically. Which Route 53 configuration meets this?",
   "options": [
    {
     "l": "A",
     "t": "Latency records for each Region, each with a health check.",
     "e": "Route 53 answers with the lowest-latency healthy Region."
    },
    {
     "l": "B",
     "t": "Geolocation records for each Region.",
     "e": "Routes by where the user is, not by measured latency."
    },
    {
     "l": "C",
     "t": "A single simple record with the three endpoint IPs.",
     "e": "Returns all values in random order, with no latency awareness or health checks."
    },
    {
     "l": "D",
     "t": "Failover records with the three Regions as primary, secondary and tertiary.",
     "e": "Failover routing supports one primary and one secondary, and it is active-passive."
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
   "n": 25,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company is moving an app from its data center to AWS. It wants to send 10% of traffic to the new AWS load balancer and 90% to the existing on-premises endpoint, then increase the share slowly. Which Route 53 policy should it use?",
   "options": [
    {
     "l": "A",
     "t": "Failover routing.",
     "e": "Sends traffic to the secondary only when the primary fails."
    },
    {
     "l": "B",
     "t": "Latency routing.",
     "e": "Chooses by network latency, so you cannot set a 10/90 split."
    },
    {
     "l": "C",
     "t": "Geolocation routing.",
     "e": "Chooses by user location, not by a percentage."
    },
    {
     "l": "D",
     "t": "Weighted routing.",
     "e": "Each record gets a weight, and you change the weights over time to shift traffic."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Load Balancing & DNS",
    "url": "cloud-devops/aws/compute/load-balancing-and-dns/"
   },
   "note": ""
  },
  {
   "n": 26,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "Data residency rules require German users to be served only from an application stack in eu-central-1. All other users go to a global stack. Which Route 53 policy fits?",
   "options": [
    {
     "l": "A",
     "t": "Latency routing.",
     "e": "A German user could be answered with another Region if its latency is lower."
    },
    {
     "l": "B",
     "t": "Geolocation routing, with a default record for other locations.",
     "e": "Routing is based on the user's location, so Germany maps to the eu-central-1 stack."
    },
    {
     "l": "C",
     "t": "Weighted routing.",
     "e": "Splits traffic by percentage, regardless of where the user is."
    },
    {
     "l": "D",
     "t": "Multivalue answer routing.",
     "e": "Returns several healthy values and has no location logic."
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
   "n": 27,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A Route 53 failover setup must fail over when an application that runs only on private IP addresses in a VPC becomes unhealthy. A health check aimed at the private IP always fails. What is the correct fix?",
   "options": [
    {
     "l": "A",
     "t": "Make the private instance public so Route 53 can reach it.",
     "e": "Exposes the app to the internet, which was not required."
    },
    {
     "l": "B",
     "t": "Lower the health check interval to 10 seconds.",
     "e": "Route 53 health checkers still cannot reach a private address."
    },
    {
     "l": "C",
     "t": "Add a second health check with the same private IP.",
     "e": "Same problem. The checkers sit outside the VPC."
    },
    {
     "l": "D",
     "t": "Create a CloudWatch alarm for the application and make the Route 53 health check monitor that alarm.",
     "e": "A CloudWatch alarm based health check lets Route 53 react to private resources."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Load Balancing & DNS",
    "url": "cloud-devops/aws/compute/load-balancing-and-dns/"
   },
   "note": ""
  },
  {
   "n": 28,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company wants its web tier to survive the loss of one Availability Zone. Which TWO design choices achieve this? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Launch all instances in one Availability Zone inside a cluster placement group.",
     "e": "Cluster placement groups improve network speed in one AZ and make an AZ failure worse."
    },
    {
     "l": "B",
     "t": "Run a single large instance with an Elastic IP address.",
     "e": "One instance in one AZ is a single point of failure."
    },
    {
     "l": "C",
     "t": "Configure the Auto Scaling group to span subnets in at least two Availability Zones.",
     "e": "Capacity is kept in other AZs and replaced if one is lost."
    },
    {
     "l": "D",
     "t": "Use Dedicated Hosts for all instances.",
     "e": "Dedicated Hosts address licensing and compliance, not AZ resilience."
    },
    {
     "l": "E",
     "t": "Enable the Application Load Balancer in subnets from at least two Availability Zones.",
     "e": "The load balancer keeps routing to healthy targets in the surviving AZ."
    }
   ],
   "answer": [
    "C",
    "E"
   ],
   "see": {
    "label": "Auto Scaling Groups",
    "url": "cloud-devops/aws/compute/auto-scaling-groups/"
   },
   "note": ""
  },
  {
   "n": 29,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "An Aurora MySQL cluster in us-east-1 needs a cross-Region disaster recovery copy with an RPO of seconds and the least management effort. What should the architect use?",
   "options": [
    {
     "l": "A",
     "t": "Aurora Replicas inside the same Region.",
     "e": "Protect against instance and AZ failure, not Region failure."
    },
    {
     "l": "B",
     "t": "Daily snapshots copied to another Region.",
     "e": "RPO would be up to a day."
    },
    {
     "l": "C",
     "t": "An Aurora Global Database with a secondary Region.",
     "e": "Storage-level replication to a secondary Region typically lags by about a second, and a managed failover promotes it."
    },
    {
     "l": "D",
     "t": "A custom DMS task running on an EC2 instance.",
     "e": "Works but needs more setup and care, and it is slower to recover."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Aurora & RDS Proxy",
    "url": "cloud-devops/aws/databases/aurora-and-rds-proxy/"
   },
   "note": ""
  },
  {
   "n": 30,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A game stores player state in DynamoDB. Players in North America and Europe must be able to write with low latency to a nearby Region, and each Region must keep working if the other fails. What fits?",
   "options": [
    {
     "l": "A",
     "t": "DynamoDB Accelerator (DAX) in one Region.",
     "e": "A read cache in one Region. It does not replicate across Regions."
    },
    {
     "l": "B",
     "t": "DynamoDB global tables with replicas in both Regions.",
     "e": "A fully managed multi-Region, multi-active table: each Region accepts writes and replicates to the others."
    },
    {
     "l": "C",
     "t": "Daily on-demand backups restored in the second Region.",
     "e": "A recovery method with large data loss, not a live replica."
    },
    {
     "l": "D",
     "t": "A DynamoDB Streams consumer in Lambda that copies items by custom code.",
     "e": "Builds by hand what global tables already provide, including conflict handling."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "DynamoDB & ElastiCache",
    "url": "cloud-devops/aws/databases/dynamodb-and-elasticache/"
   },
   "note": ""
  },
  {
   "n": 31,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company configures S3 Cross-Region Replication from a bucket in us-east-1 to a bucket in eu-west-1, but the rule cannot be saved. What requirement is MOST likely missing?",
   "options": [
    {
     "l": "A",
     "t": "Versioning must be enabled on both the source and destination buckets.",
     "e": "S3 replication requires versioning on both buckets."
    },
    {
     "l": "B",
     "t": "Transfer Acceleration must be enabled on both buckets.",
     "e": "Speeds up uploads over long distances. Replication does not need it."
    },
    {
     "l": "C",
     "t": "Requester Pays must be enabled on the destination bucket.",
     "e": "Changes who pays for requests. It is not a replication requirement."
    },
    {
     "l": "D",
     "t": "Object Lock must be enabled on the source bucket.",
     "e": "Not required for replication."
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
   "n": 32,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company runs EC2, RDS and EFS in one Region. It wants one policy to schedule backups of all three, keep them for 35 days, and copy them to a second Region. What should it use?",
   "options": [
    {
     "l": "A",
     "t": "An AWS Backup plan with a backup rule that has a cross-Region copy action.",
     "e": "One central plan covers many services, with retention and copy rules."
    },
    {
     "l": "B",
     "t": "A separate Lambda function for each service, written by the team.",
     "e": "More code and more upkeep than a managed plan."
    },
    {
     "l": "C",
     "t": "A cron job on an EC2 instance that calls three different CLI (Command Line Interface) commands.",
     "e": "Adds a server to maintain, with no central view."
    },
    {
     "l": "D",
     "t": "S3 Cross-Region Replication on a bucket for each resource type.",
     "e": "EC2, RDS and EFS data does not live in S3 buckets."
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
   "stem": "A company will migrate a 4 TB on-premises Oracle database to Aurora PostgreSQL. The business can accept only a few minutes of downtime at cutover. What is the BEST approach?",
   "options": [
    {
     "l": "A",
     "t": "Run a DMS full load only, with the source stopped for the whole copy.",
     "e": "A full load with the source stopped means hours of downtime, and the schema still needs conversion."
    },
    {
     "l": "B",
     "t": "Convert the schema and code with the AWS Schema Conversion Tool (or DMS Schema Conversion), then run DMS with a full load plus ongoing replication (change data capture).",
     "e": "This is a heterogeneous migration: conversion handles the schema, and change data capture keeps the target current until a short cutover."
    },
    {
     "l": "C",
     "t": "Export with Oracle tools, copy the dump to S3, and import it by hand.",
     "e": "Oracle and PostgreSQL formats differ, and downtime lasts the whole export, copy and import."
    },
    {
     "l": "D",
     "t": "Order a Snowball Edge device and ship the database files.",
     "e": "Oracle files cannot be used by PostgreSQL, and shipping takes days."
    }
   ],
   "answer": [
    "B"
   ],
   "see": null,
   "note": ""
  },
  {
   "n": 34,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company wants to lift and shift 80 on-premises VMs (virtual machines) to EC2 with minimal changes. It wants continuous replication of the servers and a short cutover window. Which service should it use?",
   "options": [
    {
     "l": "A",
     "t": "AWS DMS.",
     "e": "Migrates databases, not whole servers."
    },
    {
     "l": "B",
     "t": "AWS DataSync.",
     "e": "Copies files and objects, not server disks."
    },
    {
     "l": "C",
     "t": "AWS Application Migration Service.",
     "e": "It continuously replicates source servers at the block level and launches converted instances for testing and cutover."
    },
    {
     "l": "D",
     "t": "AWS Storage Gateway.",
     "e": "Connects on-premises applications to cloud storage. It does not migrate servers."
    }
   ],
   "answer": [
    "C"
   ],
   "see": null,
   "note": ""
  },
  {
   "n": 35,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "An Auto Scaling group sits behind an Application Load Balancer. During scale-in, users see errors on requests that were still running when the instance was removed. What should the architect configure?",
   "options": [
    {
     "l": "A",
     "t": "Turn off cross-zone load balancing.",
     "e": "Changes how requests spread across AZs, not what happens to in-flight requests."
    },
    {
     "l": "B",
     "t": "Enable sticky sessions.",
     "e": "Keeps a user on one target, so it does not help when that target is removed."
    },
    {
     "l": "C",
     "t": "Shorten the health check interval.",
     "e": "Detects failures sooner but does not let existing requests finish."
    },
    {
     "l": "D",
     "t": "Set a deregistration delay on the target group.",
     "e": "The load balancer stops sending new requests to a draining target and lets in-flight requests complete before it is removed."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Auto Scaling Groups",
    "url": "cloud-devops/aws/compute/auto-scaling-groups/"
   },
   "note": ""
  },
  {
   "n": 36,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "An order process runs several Lambda functions in sequence, needs retries with exponential backoff, error handling for failed steps, and a wait step. The company wants as little custom coordination code as possible. What should it use?",
   "options": [
    {
     "l": "A",
     "t": "Lambda functions that invoke each other directly.",
     "e": "Error handling, retries and waiting would all be custom code, and billing runs while the caller waits."
    },
    {
     "l": "B",
     "t": "AWS Step Functions with a state machine.",
     "e": "Retry, catch and wait are built in, and the state of each execution is tracked."
    },
    {
     "l": "C",
     "t": "An SQS queue between each pair of functions, with custom retry code.",
     "e": "Retry logic and flow tracking become custom code again."
    },
    {
     "l": "D",
     "t": "An EventBridge schedule that runs every minute.",
     "e": "Polling on a schedule does not model a workflow or its failures."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Serverless & Managed Compute",
    "url": "cloud-devops/aws/containers-and-serverless/serverless-and-managed-compute/"
   },
   "note": ""
  },
  {
   "n": 37,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A Lambda function behind a busy API opens a new connection to an RDS for MySQL instance on every invocation. The database runs out of connections, and failovers cause long errors. What should the architect add?",
   "options": [
    {
     "l": "A",
     "t": "A higher reserved concurrency limit for the function.",
     "e": "Allows more simultaneous invocations, which opens more connections."
    },
    {
     "l": "B",
     "t": "Move the function outside the VPC.",
     "e": "The database is still private, and connection pressure is unchanged."
    },
    {
     "l": "C",
     "t": "RDS Proxy between the function and the database.",
     "e": "It pools and shares connections, and it shortens failover time for applications."
    },
    {
     "l": "D",
     "t": "Multi-AZ on its own, with no other change.",
     "e": "Helps availability but does not reduce the number of connections."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Aurora & RDS Proxy",
    "url": "cloud-devops/aws/databases/aurora-and-rds-proxy/"
   },
   "note": ""
  },
  {
   "n": 38,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A game uses UDP (User Datagram Protocol) for real-time play, with servers in several Regions. Players need fixed entry IP addresses, traffic that enters the AWS network close to them, and fast failover between Regions. What should the architect use?",
   "options": [
    {
     "l": "A",
     "t": "Amazon CloudFront.",
     "e": "Built for HTTP and HTTPS content delivery, not UDP game traffic."
    },
    {
     "l": "B",
     "t": "Route 53 latency routing.",
     "e": "DNS only. It gives no static IPs, and failover waits for DNS caches to expire."
    },
    {
     "l": "C",
     "t": "An Application Load Balancer in each Region.",
     "e": "Handles HTTP and HTTPS and has no UDP or static anycast address."
    },
    {
     "l": "D",
     "t": "AWS Global Accelerator.",
     "e": "It provides static anycast IPs, supports TCP and UDP, and routes over the AWS global network with health-based failover."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Caching Layers & Global Accelerator",
    "url": "cloud-devops/aws/networking/caching-layers-and-global-accelerator/"
   },
   "note": ""
  },
  {
   "n": 39,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A media site stores images and videos in S3. Viewers worldwide see slow loads, and S3 request costs and origin load are growing. Most content rarely changes. What is the BEST improvement?",
   "options": [
    {
     "l": "A",
     "t": "Put CloudFront in front of the bucket.",
     "e": "Edge caches serve repeat requests close to viewers and take load off S3."
    },
    {
     "l": "B",
     "t": "Use Global Accelerator in front of the bucket.",
     "e": "Improves the network path but does not cache content."
    },
    {
     "l": "C",
     "t": "Use Route 53 latency routing to buckets in more Regions.",
     "e": "Needs content copies in each Region and still has no edge caching."
    },
    {
     "l": "D",
     "t": "Enable S3 Transfer Acceleration for viewers.",
     "e": "Speeds up uploads to a bucket from distant clients. It is not a download cache."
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
   "n": 40,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A Lambda function behind a customer-facing API has infrequent traffic, and users see slow first requests after idle periods because of cold starts. The company wants consistently low latency. What should it configure?",
   "options": [
    {
     "l": "A",
     "t": "A higher reserved concurrency.",
     "e": "Reserves capacity and caps scaling for the function but does not keep environments initialized."
    },
    {
     "l": "B",
     "t": "A longer function timeout.",
     "e": "Only lets slow requests run longer."
    },
    {
     "l": "C",
     "t": "AWS X-Ray tracing.",
     "e": "Shows where time is spent but does not remove the cold start."
    },
    {
     "l": "D",
     "t": "Provisioned concurrency.",
     "e": "It keeps a set number of execution environments initialized and ready."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Serverless & Managed Compute",
    "url": "cloud-devops/aws/containers-and-serverless/serverless-and-managed-compute/"
   },
   "note": ""
  },
  {
   "n": 41,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A game stores sessions in a cache. The cache must survive the loss of a node with automatic failover and must support sorted sets for leaderboards. Which option is correct?",
   "options": [
    {
     "l": "A",
     "t": "ElastiCache for Redis OSS with a Multi-AZ replication group.",
     "e": "Redis has replication, automatic failover and sorted sets."
    },
    {
     "l": "B",
     "t": "ElastiCache for Memcached.",
     "e": "A simple multi-threaded cache with no replication, no failover and no sorted sets."
    },
    {
     "l": "C",
     "t": "DynamoDB Accelerator (DAX).",
     "e": "A cache for DynamoDB only, not a general session or leaderboard store."
    },
    {
     "l": "D",
     "t": "CloudFront with a short TTL.",
     "e": "Caches HTTP content at the edge and is not an application data structure store."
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
   "stem": "Which service gives microsecond read latency for a DynamoDB table with minimal application code change?",
   "options": [
    {
     "l": "A",
     "t": "ElastiCache for Memcached.",
     "e": "Needs the application to manage cache reads, writes and invalidation itself."
    },
    {
     "l": "B",
     "t": "DynamoDB Accelerator (DAX).",
     "e": "A DynamoDB-compatible in-memory cache. The application only swaps in the DAX client."
    },
    {
     "l": "C",
     "t": "CloudFront.",
     "e": "Caches HTTP responses at edge locations. It does not sit in front of DynamoDB API calls."
    },
    {
     "l": "D",
     "t": "Aurora read replicas.",
     "e": "Belong to Aurora, not DynamoDB."
    }
   ],
   "answer": [
    "B"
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
   "stem": "A latency-sensitive database on EC2 needs a single EBS volume that sustains 200,000 IOPS. Which volume type should the architect choose?",
   "options": [
    {
     "l": "A",
     "t": "General Purpose SSD (`gp3`).",
     "e": "Its per-volume IOPS limit is well below 200,000."
    },
    {
     "l": "B",
     "t": "Throughput Optimized HDD (`st1`).",
     "e": "Designed for large sequential throughput, not IOPS."
    },
    {
     "l": "C",
     "t": "Provisioned IOPS SSD (`io2`).",
     "e": "Built for high, consistent IOPS and low latency, and, on supported instance types, can be provisioned far beyond what `gp3` allows."
    },
    {
     "l": "D",
     "t": "Cold HDD (`sc1`).",
     "e": "The lowest-cost HDD, meant for infrequently accessed data."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Storage Options: EBS, EFS & FSx",
    "url": "cloud-devops/aws/storage/storage-options-ebs-efs-fsx/"
   },
   "note": ""
  },
  {
   "n": 44,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A log processing job reads very large files sequentially all day on EC2. The data volume is large and frequently read, and the company wants the lowest cost per GB that still gives high throughput. Which EBS volume type fits?",
   "options": [
    {
     "l": "A",
     "t": "`gp3`.",
     "e": "A good all-round SSD, but it costs more per GB than HDD for this large sequential case."
    },
    {
     "l": "B",
     "t": "`io2`.",
     "e": "Designed for very high IOPS, and the most expensive choice here."
    },
    {
     "l": "C",
     "t": "`st1`.",
     "e": "Throughput Optimized HDD is cheap per GB and made for large, frequently accessed sequential workloads."
    },
    {
     "l": "D",
     "t": "`sc1`.",
     "e": "Cold HDD is for infrequently accessed data and has lower throughput."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Storage Options: EBS, EFS & FSx",
    "url": "cloud-devops/aws/storage/storage-options-ebs-efs-fsx/"
   },
   "note": ""
  },
  {
   "n": 45,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "Which TWO EBS volume types can be used as boot volumes for an EC2 instance? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "General Purpose SSD (`gp3`).",
     "e": "SSD volumes can be boot volumes."
    },
    {
     "l": "B",
     "t": "Throughput Optimized HDD (`st1`).",
     "e": "HDD volumes of this kind cannot be boot volumes."
    },
    {
     "l": "C",
     "t": "Cold HDD (`sc1`).",
     "e": "Cannot be a boot volume either."
    },
    {
     "l": "D",
     "t": "Provisioned IOPS SSD (`io2`).",
     "e": "Provisioned IOPS SSD volumes can be boot volumes."
    },
    {
     "l": "E",
     "t": "An Amazon EFS file system.",
     "e": "EFS is a shared network file system, not an EBS volume type, and an instance cannot boot from it."
    }
   ],
   "answer": [
    "A",
    "D"
   ],
   "see": {
    "label": "Storage Options: EBS, EFS & FSx",
    "url": "cloud-devops/aws/storage/storage-options-ebs-efs-fsx/"
   },
   "note": ""
  },
  {
   "n": 46,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A company moves Windows file servers that use SMB (Server Message Block) shares, NTFS permissions and Active Directory sign-in. It wants a managed service. Which should it choose?",
   "options": [
    {
     "l": "A",
     "t": "Amazon EFS.",
     "e": "An NFS file system for Linux, with no SMB or Active Directory file permissions."
    },
    {
     "l": "B",
     "t": "Amazon FSx for Windows File Server.",
     "e": "A managed Windows file server with SMB, NTFS and Active Directory integration."
    },
    {
     "l": "C",
     "t": "Amazon S3 with a bucket policy.",
     "e": "Object storage, not an SMB file share."
    },
    {
     "l": "D",
     "t": "An EBS volume with Multi-Attach.",
     "e": "A block device for a few instances in one AZ, not a managed SMB share."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Storage Options: EBS, EFS & FSx",
    "url": "cloud-devops/aws/storage/storage-options-ebs-efs-fsx/"
   },
   "note": ""
  },
  {
   "n": 47,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A machine learning team needs a file system with sub-millisecond latency and very high throughput for training jobs. The training data lives in S3 and should appear as files. Which service fits?",
   "options": [
    {
     "l": "A",
     "t": "Amazon FSx for Lustre linked to the S3 bucket.",
     "e": "A high-performance file system for HPC (high-performance computing) and machine learning, which can load from and write back to S3."
    },
    {
     "l": "B",
     "t": "Amazon EFS in General Purpose mode.",
     "e": "A general shared file system with lower throughput than Lustre for this kind of training workload."
    },
    {
     "l": "C",
     "t": "Amazon FSx for Windows File Server.",
     "e": "Built for SMB and Windows workloads, not for HPC."
    },
    {
     "l": "D",
     "t": "An S3 Standard bucket mounted by every node.",
     "e": "Object storage has higher latency than a parallel file system."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Storage Options: EBS, EFS & FSx",
    "url": "cloud-devops/aws/storage/storage-options-ebs-efs-fsx/"
   },
   "note": ""
  },
  {
   "n": 48,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "Clickstream events from a website must be buffered and delivered to S3 every minute or so. The company does not want to manage consumers or write delivery code. What should it use?",
   "options": [
    {
     "l": "A",
     "t": "Kinesis Data Streams with consumers on EC2 that write to S3.",
     "e": "Works, but you build and run the consumers."
    },
    {
     "l": "B",
     "t": "SQS with a fleet of workers.",
     "e": "Needs custom workers and has no built-in batching to S3."
    },
    {
     "l": "C",
     "t": "SNS with an S3 subscription.",
     "e": "SNS does not support S3 as a subscription target."
    },
    {
     "l": "D",
     "t": "Amazon Data Firehose with S3 as the destination.",
     "e": "A managed delivery stream that buffers records and writes batches to S3, with no consumers to run."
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
   "n": 49,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "An application needs to ingest events where records with the same key stay in order, and several independent applications must each read the same data and be able to replay recent records. What should be used?",
   "options": [
    {
     "l": "A",
     "t": "Kinesis Data Streams.",
     "e": "Records with the same partition key go to the same shard in order, multiple consumers can read independently, and data is retained so it can be replayed."
    },
    {
     "l": "B",
     "t": "SQS Standard queue.",
     "e": "Messages are removed after processing, order is best effort, and there is no replay."
    },
    {
     "l": "C",
     "t": "SNS topic.",
     "e": "Fans out messages but does not store them for replay."
    },
    {
     "l": "D",
     "t": "Amazon Data Firehose.",
     "e": "Delivers data to a destination and does not offer consumer replay."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Messaging & Event-Driven Services",
    "url": "cloud-devops/aws/integration-and-analytics/messaging-and-event-driven-services/"
   },
   "note": ""
  },
  {
   "n": 50,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "Analysts run occasional ad hoc SQL queries on 5 TB of CSV logs in S3 with Athena. Queries are slow and cost too much because each query scans nearly everything. What is the BEST change?",
   "options": [
    {
     "l": "A",
     "t": "Load the files into an RDS instance.",
     "e": "Adds an always-on database to run and size for 5 TB."
    },
    {
     "l": "B",
     "t": "Copy the files to EBS volumes and attach them to Athena.",
     "e": "Athena is serverless and queries S3. You cannot attach volumes to it."
    },
    {
     "l": "C",
     "t": "Run a permanent EMR cluster.",
     "e": "More cost and operations for occasional queries."
    },
    {
     "l": "D",
     "t": "Convert the data to Parquet and partition it by date.",
     "e": "Athena charges by data scanned. Columnar compressed files and partition pruning cut the amount scanned."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Data Analytics: Glue, Lake Formation & EMR",
    "url": "cloud-devops/aws/integration-and-analytics/data-analytics-glue-lake-formation-emr/"
   },
   "note": ""
  },
  {
   "n": 51,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A company has an existing Redshift cluster and a large data lake in S3. Analysts want to run SQL that joins tables in the cluster with S3 data without loading the S3 data first. What should they use?",
   "options": [
    {
     "l": "A",
     "t": "Redshift COPY of all S3 data into the cluster.",
     "e": "Loads the data, which the analysts want to avoid."
    },
    {
     "l": "B",
     "t": "An export of the cluster tables to CSV each night.",
     "e": "Slow, stale, and still needs a separate query tool."
    },
    {
     "l": "C",
     "t": "Redshift Spectrum with external tables.",
     "e": "Redshift queries data in S3 in place and can join it with local tables."
    },
    {
     "l": "D",
     "t": "A new DynamoDB table.",
     "e": "A key-value database, not a SQL join engine for a data lake."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "Data Analytics: Glue, Lake Formation & EMR",
    "url": "cloud-devops/aws/integration-and-analytics/data-analytics-glue-lake-formation-emr/"
   },
   "note": ""
  },
  {
   "n": 52,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "Which service is the best fit for full-text search and log analytics with dashboards?",
   "options": [
    {
     "l": "A",
     "t": "Amazon Athena.",
     "e": "Runs SQL over files in S3, with no search index."
    },
    {
     "l": "B",
     "t": "Amazon OpenSearch Service.",
     "e": "A managed search and analytics engine with full-text search and OpenSearch Dashboards."
    },
    {
     "l": "C",
     "t": "Amazon RDS for MySQL.",
     "e": "A relational database with weak relevance-based text search at scale."
    },
    {
     "l": "D",
     "t": "Amazon Redshift.",
     "e": "A data warehouse for structured analytic SQL, not a search engine."
    }
   ],
   "answer": [
    "B"
   ],
   "see": null,
   "note": ""
  },
  {
   "n": 53,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "Several ECS Fargate tasks in different Availability Zones must read and write the same files at the same time. Which storage should they mount?",
   "options": [
    {
     "l": "A",
     "t": "An EBS volume attached to one task.",
     "e": "A volume belongs to one AZ and one task, so it cannot be shared across AZs."
    },
    {
     "l": "B",
     "t": "An Amazon EFS file system.",
     "e": "A shared, elastic file system that tasks across AZs can mount at once."
    },
    {
     "l": "C",
     "t": "The task's ephemeral storage.",
     "e": "Private to each task and lost when the task stops."
    },
    {
     "l": "D",
     "t": "An instance store volume.",
     "e": "Fargate has no instance store, and it would be temporary anyway."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Container Orchestration: ECS & EKS",
    "url": "cloud-devops/aws/containers-and-serverless/container-orchestration-ecs-eks/"
   },
   "note": ""
  },
  {
   "n": 54,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "Which service analyzes utilization metrics and recommends better EC2 instance types, EBS volume settings and Lambda memory sizes?",
   "options": [
    {
     "l": "A",
     "t": "AWS Compute Optimizer.",
     "e": "It uses utilization history to suggest right-sized resources."
    },
    {
     "l": "B",
     "t": "AWS Budgets.",
     "e": "Sets spending thresholds and alerts. It does not recommend resource sizes."
    },
    {
     "l": "C",
     "t": "AWS Cost and Usage Report.",
     "e": "The most detailed billing data, with no recommendations."
    },
    {
     "l": "D",
     "t": "Savings Plans.",
     "e": "A pricing commitment, not an analysis service."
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
  },
  {
   "n": 55,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company wants one place that flags idle load balancers, unassociated Elastic IP addresses and underused EC2 instances across its account. Which service should it use?",
   "options": [
    {
     "l": "A",
     "t": "Amazon GuardDuty.",
     "e": "Detects security threats, not wasted resources."
    },
    {
     "l": "B",
     "t": "AWS Config aggregator.",
     "e": "Collects configuration and compliance data across accounts. It does not check for idle resources."
    },
    {
     "l": "C",
     "t": "AWS Cost Explorer forecasts.",
     "e": "Shows and projects spend, not individual idle resources."
    },
    {
     "l": "D",
     "t": "AWS Trusted Advisor cost optimization checks.",
     "e": "Trusted Advisor checks include idle load balancers, unassociated Elastic IPs and low-utilization instances."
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
   "n": 56,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company runs a steady baseline of EC2, Fargate and Lambda compute. It may change instance families and Regions over the next year, and it wants a discount in return for a 1-year commitment. What is the BEST purchase option?",
   "options": [
    {
     "l": "A",
     "t": "Standard Reserved Instances for one instance family.",
     "e": "Tied to a family, and they do not cover Fargate or Lambda."
    },
    {
     "l": "B",
     "t": "An EC2 Instance Savings Plan.",
     "e": "Tied to an instance family in a Region, and it covers EC2 only."
    },
    {
     "l": "C",
     "t": "A Compute Savings Plan.",
     "e": "It applies across EC2 families and Regions, Fargate and Lambda."
    },
    {
     "l": "D",
     "t": "Spot Instances for all workloads.",
     "e": "Spot can be interrupted and is not a commitment for steady workloads."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "EC2 Instance Types & Purchasing Options",
    "url": "cloud-devops/aws/compute/ec2-instance-types-and-purchasing-options/"
   },
   "note": ""
  },
  {
   "n": 57,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company must move 500 TB of archive data to S3 once. Its internet link is 100 Mbps, which would take over a year. What is the MOST practical and cost-effective method?",
   "options": [
    {
     "l": "A",
     "t": "Use DataSync over the internet link.",
     "e": "The 100 Mbps link is the bottleneck, so it would still take over a year."
    },
    {
     "l": "B",
     "t": "Order a Direct Connect connection just for this transfer.",
     "e": "Takes time to provision and costs more than needed for a one-time copy."
    },
    {
     "l": "C",
     "t": "Turn on S3 Transfer Acceleration.",
     "e": "Helps over long distances but cannot exceed the local 100 Mbps link."
    },
    {
     "l": "D",
     "t": "Use AWS Snowball Edge devices.",
     "e": "Devices are shipped, loaded locally and returned for upload to S3, in days instead of a year."
    }
   ],
   "answer": [
    "D"
   ],
   "see": null,
   "note": ""
  },
  {
   "n": 58,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company still ships physical backup tapes to an off-site vault. It wants to retire its tape library but keep its existing backup software and tape workflow, and archive cheaply. What should it use?",
   "options": [
    {
     "l": "A",
     "t": "Volume Gateway in cached mode.",
     "e": "Presents block volumes over iSCSI, not virtual tapes."
    },
    {
     "l": "B",
     "t": "S3 File Gateway.",
     "e": "Presents NFS and SMB shares, which backup software built for tape does not use."
    },
    {
     "l": "C",
     "t": "Tape Gateway.",
     "e": "It presents a virtual tape library to existing backup software and archives tapes to S3 and S3 Glacier storage classes."
    },
    {
     "l": "D",
     "t": "FSx for Windows File Server.",
     "e": "A file share, not a tape replacement."
    }
   ],
   "answer": [
    "C"
   ],
   "see": null,
   "note": ""
  },
  {
   "n": 59,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company has hundreds of `gp2` EBS volumes that need only moderate performance. It wants to lower storage cost without downtime and without re-creating instances. What should it do?",
   "options": [
    {
     "l": "A",
     "t": "Modify the volumes to `gp3` using Elastic Volumes.",
     "e": "`gp3` has a lower price per GB than `gp2`, and the type can be changed while the volume stays in use."
    },
    {
     "l": "B",
     "t": "Replace them with `io2` volumes.",
     "e": "Costs more and gives performance the workload does not need."
    },
    {
     "l": "C",
     "t": "Snapshot and delete every volume.",
     "e": "Removes the storage the instances use."
    },
    {
     "l": "D",
     "t": "Move the data to instance store.",
     "e": "Instance store is temporary and lost when the instance stops."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Storage Options: EBS, EFS & FSx",
    "url": "cloud-devops/aws/storage/storage-options-ebs-efs-fsx/"
   },
   "note": ""
  },
  {
   "n": 60,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "Application logs in S3 are read often for 30 days, rarely after that, and must be deleted after one year. Which TWO lifecycle actions give the lowest cost? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Enable Transfer Acceleration on the bucket.",
     "e": "Speeds up uploads and adds a charge. It does not lower storage cost."
    },
    {
     "l": "B",
     "t": "Add a lifecycle rule that transitions objects to a cheaper storage class after 30 days.",
     "e": "Moving rarely read objects to a cheaper class cuts storage cost."
    },
    {
     "l": "C",
     "t": "Enable Cross-Region Replication to a second bucket.",
     "e": "Doubles the stored data."
    },
    {
     "l": "D",
     "t": "Enable S3 Versioning and keep all old versions.",
     "e": "Keeps extra copies and raises cost."
    },
    {
     "l": "E",
     "t": "Add a lifecycle rule that expires objects after 365 days.",
     "e": "Deleting data that is no longer needed removes its storage cost."
    }
   ],
   "answer": [
    "B",
    "E"
   ],
   "see": {
    "label": "Block, File & Object Storage",
    "url": "cloud-devops/aws/storage/storage-block-file-object-ebs-efs-s3/"
   },
   "note": ""
  },
  {
   "n": 61,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A development RDS instance is used only from 08:00 to 18:00 on weekdays. What is the simplest way to cut its cost?",
   "options": [
    {
     "l": "A",
     "t": "Convert it to Multi-AZ.",
     "e": "Adds a standby and roughly doubles the instance cost."
    },
    {
     "l": "B",
     "t": "Stop the instance outside working hours with a scheduled automation.",
     "e": "Compute charges stop while the instance is stopped, and only storage is billed."
    },
    {
     "l": "C",
     "t": "Add a read replica.",
     "e": "Adds another instance and its cost."
    },
    {
     "l": "D",
     "t": "Increase the allocated storage.",
     "e": "Adds cost and does nothing for idle compute."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "RDS Operations",
    "url": "cloud-devops/aws/databases/databases-rds-operations/"
   },
   "note": ""
  },
  {
   "n": 62,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company shares a large public dataset in S3 with research partners. It wants the partners, not the company, to pay for their own downloads and requests. What should it enable?",
   "options": [
    {
     "l": "A",
     "t": "Requester Pays on the bucket.",
     "e": "The requester is charged for request and data transfer costs. The requester must be authenticated."
    },
    {
     "l": "B",
     "t": "Transfer Acceleration on the bucket.",
     "e": "Speeds up transfers and adds charges. It does not change who pays."
    },
    {
     "l": "C",
     "t": "S3 Object Lock on the bucket.",
     "e": "Prevents deletion or overwrite and has nothing to do with billing."
    },
    {
     "l": "D",
     "t": "An S3 Inventory report.",
     "e": "Lists objects and their metadata."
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
   "n": 63,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "Old EBS snapshots keep piling up and raising the bill. The company wants to create daily snapshots and delete those older than 30 days automatically. Which feature fits?",
   "options": [
    {
     "l": "A",
     "t": "An AWS Config rule that lists old snapshots.",
     "e": "Reports on resources. It does not create or delete them."
    },
    {
     "l": "B",
     "t": "An S3 lifecycle rule on the snapshot bucket.",
     "e": "You do not manage EBS snapshots in your own bucket, so there is nothing to attach the rule to."
    },
    {
     "l": "C",
     "t": "CloudTrail Insights.",
     "e": "Detects unusual API activity and does not manage snapshots."
    },
    {
     "l": "D",
     "t": "Amazon Data Lifecycle Manager policy for EBS snapshots.",
     "e": "A policy schedules snapshot creation and removes snapshots after the retention you set."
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
   "n": 64,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company runs production RDS for PostgreSQL instances that will keep running at steady size for at least three years. How can it lower the cost of these databases?",
   "options": [
    {
     "l": "A",
     "t": "Buy a Compute Savings Plan, which covers RDS.",
     "e": "Compute Savings Plans cover EC2, Fargate and Lambda, not RDS."
    },
    {
     "l": "B",
     "t": "Buy RDS Reserved Instances.",
     "e": "A 1-year or 3-year commitment on steady database usage gives a discount over on-demand."
    },
    {
     "l": "C",
     "t": "Switch the instances to Spot.",
     "e": "RDS has no Spot option."
    },
    {
     "l": "D",
     "t": "Stop the instances every night.",
     "e": "Production databases need to be available."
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
   "n": 65,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company runs a Linux web application that is already portable across CPU (central processing unit) architectures. It wants better price-performance with little change. What is the BEST option?",
   "options": [
    {
     "l": "A",
     "t": "Move to larger instance sizes of the same family.",
     "e": "Costs more and does not improve price-performance by itself."
    },
    {
     "l": "B",
     "t": "Move to Dedicated Hosts.",
     "e": "Meant for licensing and compliance, and costs more."
    },
    {
     "l": "C",
     "t": "Move to Graviton-based instances.",
     "e": "AWS Graviton (Arm-based) instances usually give better price-performance for compatible Linux workloads."
    },
    {
     "l": "D",
     "t": "Move to instances with a GPU (graphics processing unit).",
     "e": "Adds cost for hardware a web application does not use."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "EC2 Instance Types & Purchasing Options",
    "url": "cloud-devops/aws/compute/ec2-instance-types-and-purchasing-options/"
   },
   "note": ""
  }
 ]
};
