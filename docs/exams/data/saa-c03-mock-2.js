window.EXAMS = window.EXAMS || {};
window.EXAMS["saa-c03-mock-2"] = {
 "id": "saa-c03-mock-2",
 "title": "SAA-C03 Mock Exam 2: Scenario Trade-offs",
 "description": "Real-exam level scenarios that choose between plausible services.",
 "minutes": 130,
 "questions": [
  {
   "n": 1,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company uses AWS Organizations. The security team must make sure that no principal in any account of the Production OU, including account administrators, can stop AWS CloudTrail logging. Which solution meets this requirement?",
   "options": [
    {
     "l": "A",
     "t": "Attach an IAM policy that denies `cloudtrail:StopLogging` to every IAM role in each account.",
     "e": "Account administrators can edit or detach IAM policies in their own account, and new roles would be missed. It is not a guardrail."
    },
    {
     "l": "B",
     "t": "Enable AWS Config in each account and auto-remediate by restarting CloudTrail logging.",
     "e": "This only reacts after logging has stopped. The requirement is that nobody can stop it."
    },
    {
     "l": "C",
     "t": "Attach a service control policy (SCP) to the Production OU that denies `cloudtrail:StopLogging`.",
     "e": "An SCP applies to every principal in the member accounts of the OU, including administrators, and an explicit deny cannot be overridden by any IAM policy."
    },
    {
     "l": "D",
     "t": "Create an IAM permissions boundary in the management account and share it with member accounts.",
     "e": "Permissions boundaries are IAM objects inside one account and are not shared across accounts. They also apply only to the users and roles they are attached to."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "AWS Organizations & Control Tower",
    "url": "cloud-devops/aws/security-and-governance/aws-organizations-and-control-tower/"
   },
   "note": ""
  },
  {
   "n": 2,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company sets up AWS Control Tower for a new multi-account environment. Which AWS mechanism does Control Tower use to implement its preventive controls (guardrails)?",
   "options": [
    {
     "l": "A",
     "t": "Service control policies (SCPs)",
     "e": "Preventive controls stop an action from happening and are implemented with SCPs."
    },
    {
     "l": "B",
     "t": "AWS Config rules",
     "e": "These implement detective controls, which report non-compliance after it happens but do not block it."
    },
    {
     "l": "C",
     "t": "IAM permissions boundaries",
     "e": "Control Tower does not use them for guardrails. They are an IAM feature scoped to individual users and roles."
    },
    {
     "l": "D",
     "t": "Network ACLs",
     "e": "They filter subnet traffic and have nothing to do with governing API actions across accounts."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "AWS Organizations & Control Tower",
    "url": "cloud-devops/aws/security-and-governance/aws-organizations-and-control-tower/"
   },
   "note": ""
  },
  {
   "n": 3,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A user has an IAM identity policy that allows `s3:*` on all resources. The bucket `example-reports` has a bucket policy with an explicit `Deny` for `s3:GetObject` to this user unless the request comes through a specific VPC endpoint. The user calls `GetObject` from the internet. What is the result?",
   "options": [
    {
     "l": "A",
     "t": "Allowed, because identity policies are evaluated before resource policies.",
     "e": "There is no \"first wins\" order. All applicable policies are evaluated together."
    },
    {
     "l": "B",
     "t": "Denied, because an explicit deny always overrides any allow.",
     "e": "In policy evaluation, an explicit deny in any applicable policy ends the evaluation with a denial."
    },
    {
     "l": "C",
     "t": "Allowed, because the user and the bucket are in the same account.",
     "e": "Same-account access normally needs only one allow, but an explicit deny still wins."
    },
    {
     "l": "D",
     "t": "Denied, but only if the bucket also has Block Public Access enabled.",
     "e": "Block Public Access is a separate control. The deny in the bucket policy is enough on its own."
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
   "n": 4,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Account A owns the S3 bucket `example-shared-data`. An IAM role in Account B must be able to read objects from this bucket. Which two actions are required? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Create a VPC peering connection between a VPC in Account A and a VPC in Account B.",
     "e": "S3 is a Regional public API. Access is decided by IAM policies, not by network connectivity between VPCs."
    },
    {
     "l": "B",
     "t": "Add a bucket policy in Account A that allows `s3:GetObject` for the Account B role.",
     "e": "For cross-account access, the resource owner must allow the outside principal."
    },
    {
     "l": "C",
     "t": "Attach a service control policy (SCP) in Account B that allows access to the bucket.",
     "e": "SCPs never grant permissions. They only limit what identities in the account can be given."
    },
    {
     "l": "D",
     "t": "Attach an identity policy to the role in Account B that allows `s3:GetObject` on the bucket.",
     "e": "Cross-account access needs both sides: the bucket allows the role, and the role's own account allows the action."
    },
    {
     "l": "E",
     "t": "Create an IAM user in Account A and share its access keys with the team in Account B.",
     "e": "Works technically but creates long-lived credentials to leak, and it is not the role-based access the scenario describes."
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
   "n": 5,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company must copy an encrypted Amazon RDS snapshot to another AWS account for a restore test. The database is encrypted with the default AWS managed key `aws/rds`. What must the company do first?",
   "options": [
    {
     "l": "A",
     "t": "Share the snapshot directly. AWS managed keys are shared automatically with the target account.",
     "e": "A snapshot encrypted with an AWS managed key cannot be shared with another account."
    },
    {
     "l": "B",
     "t": "Export the key material of `aws/rds` and import it into the target account.",
     "e": "Key material of AWS KMS keys cannot be exported. AWS managed keys also cannot be modified."
    },
    {
     "l": "C",
     "t": "Add the target account to the key policy of `aws/rds`.",
     "e": "AWS managed key policies are controlled by AWS and cannot be edited."
    },
    {
     "l": "D",
     "t": "Copy the snapshot and re-encrypt it with a customer managed key whose key policy allows the target account, then share the copy.",
     "e": "A customer managed key lets you write a key policy that trusts the other account, and the shared snapshot can then be copied there."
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
   "n": 6,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "An application must encrypt 500 MB files before uploading them. A developer calls the KMS `Encrypt` API directly with a customer managed key and the call fails because of the data size. What is the correct approach?",
   "options": [
    {
     "l": "A",
     "t": "Call `GenerateDataKey`, encrypt the file locally with the data key, and store the encrypted data key with the file.",
     "e": "KMS returns a plaintext data key and an encrypted copy. You encrypt the large data locally, keep only the encrypted data key, and call KMS `Decrypt` later to recover it."
    },
    {
     "l": "B",
     "t": "Split the file into 4 KB chunks and send each one to the KMS `Encrypt` API in a loop.",
     "e": "Technically possible, but it is slow, costly and not the intended design. It also hits KMS request quotas."
    },
    {
     "l": "C",
     "t": "Switch to an AWS managed key, which has no size limit.",
     "e": "The limit applies to the `Encrypt` API for any KMS key."
    },
    {
     "l": "D",
     "t": "Use a larger KMS key spec such as RSA 4096 to raise the limit.",
     "e": "Key spec changes the algorithm, not the amount of data the API accepts."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "KMS, Secrets Manager & Cognito",
    "url": "cloud-devops/aws/security-and-governance/kms-secrets-and-cognito/"
   },
   "note": ""
  },
  {
   "n": 7,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A public web application runs behind an Application Load Balancer. The company wants to block common SQL injection patterns and also throttle any single IP address that sends too many requests. Which is the MOST operationally efficient solution?",
   "options": [
    {
     "l": "A",
     "t": "Add inbound rules to the ALB security group for each offending IP address.",
     "e": "Security groups cannot inspect request content and have no rate limiting. Maintaining IP lists by hand does not scale."
    },
    {
     "l": "B",
     "t": "Associate an AWS WAF web ACL with the ALB using managed rule groups and a rate-based rule.",
     "e": "WAF works at Layer 7 on ALB. AWS managed rule groups cover SQL injection, and rate-based rules throttle per IP."
    },
    {
     "l": "C",
     "t": "Place AWS Shield Standard in front of the ALB and configure custom rules.",
     "e": "Shield Standard defends against common network and transport layer DDoS attacks automatically. It has no custom rules for request inspection."
    },
    {
     "l": "D",
     "t": "Enable Amazon GuardDuty and configure it to block the traffic.",
     "e": "GuardDuty detects threats and creates findings. It does not block traffic."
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
   "n": 8,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company runs a high-profile online store on an Application Load Balancer and CloudFront. It wants advanced DDoS protection, protection against scaling-related cost spikes during an attack, and 24/7 access to AWS DDoS experts. Which service meets these needs?",
   "options": [
    {
     "l": "A",
     "t": "AWS WAF with rate-based rules",
     "e": "Helps with Layer 7 floods, but gives no cost protection and no access to a response team."
    },
    {
     "l": "B",
     "t": "AWS Shield Standard",
     "e": "Automatic and free, but offers none of the advanced features asked for."
    },
    {
     "l": "C",
     "t": "AWS Shield Advanced",
     "e": "It adds enhanced DDoS detection and mitigation, access to the Shield Response Team, and cost protection for attack-related scaling charges."
    },
    {
     "l": "D",
     "t": "Amazon Inspector",
     "e": "A vulnerability scanner for workloads, unrelated to DDoS."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "AWS Security & Compliance Services",
    "url": "cloud-devops/aws/security-and-governance/aws-security-and-compliance-services/"
   },
   "note": ""
  },
  {
   "n": 9,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A security engineer needs to be alerted when an EC2 instance starts communicating with a known command-and-control server, or when an IAM credential is used from an unusual location. The solution should need no agents and no log pipeline setup. Which service should be used?",
   "options": [
    {
     "l": "A",
     "t": "Amazon Macie",
     "e": "Discovers sensitive data in S3. It does not analyze network or credential behavior."
    },
    {
     "l": "B",
     "t": "AWS Config",
     "e": "Records resource configuration and compliance. It does not detect malicious activity."
    },
    {
     "l": "C",
     "t": "Amazon Inspector",
     "e": "Finds software vulnerabilities and network exposure. It does not detect active threats."
    },
    {
     "l": "D",
     "t": "Amazon GuardDuty",
     "e": "It analyzes CloudTrail events, VPC Flow Logs and DNS logs by itself, without you enabling or storing those logs, and raises findings for threats such as malicious IP communication and anomalous credential use."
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
   "n": 10,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A healthcare company stores millions of documents in S3. It must automatically find which buckets contain personally identifiable information (PII) such as names and national ID numbers. Which service should it use?",
   "options": [
    {
     "l": "A",
     "t": "Amazon GuardDuty",
     "e": "Detects threats and suspicious activity, not the content of stored files."
    },
    {
     "l": "B",
     "t": "AWS KMS",
     "e": "Manages encryption keys. It cannot classify data."
    },
    {
     "l": "C",
     "t": "Amazon Macie",
     "e": "Macie uses machine learning and pattern matching to discover and classify sensitive data in S3."
    },
    {
     "l": "D",
     "t": "AWS Shield Advanced",
     "e": "DDoS protection only."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "AWS Security & Compliance Services",
    "url": "cloud-devops/aws/security-and-governance/aws-security-and-compliance-services/"
   },
   "note": ""
  },
  {
   "n": 11,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company with 40 AWS accounts wants one place to see security findings from GuardDuty, Inspector and Macie, plus automated checks against security best-practice standards, across all accounts. Which service provides this?",
   "options": [
    {
     "l": "A",
     "t": "AWS CloudTrail Lake",
     "e": "Stores and queries API activity events. It does not aggregate findings from other security services."
    },
    {
     "l": "B",
     "t": "AWS Security Hub with a delegated administrator account",
     "e": "Security Hub aggregates findings from AWS security services, runs standards-based checks, and works across accounts with AWS Organizations."
    },
    {
     "l": "C",
     "t": "Amazon Detective",
     "e": "Helps investigate the root cause of a finding. It is not a findings aggregator or a compliance checker."
    },
    {
     "l": "D",
     "t": "AWS Trusted Advisor",
     "e": "Gives general best-practice recommendations, not an aggregated view of security findings."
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
   "n": 12,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company wants continuous, automated vulnerability scanning of its EC2 instances, container images in Amazon ECR, and AWS Lambda functions. Which service should it use?",
   "options": [
    {
     "l": "A",
     "t": "Amazon GuardDuty",
     "e": "Detects active threats, not software vulnerabilities in packages and code."
    },
    {
     "l": "B",
     "t": "AWS Config",
     "e": "Evaluates resource configuration against rules. It does not scan for CVEs."
    },
    {
     "l": "C",
     "t": "Amazon Macie",
     "e": "Looks for sensitive data in S3."
    },
    {
     "l": "D",
     "t": "Amazon Inspector",
     "e": "Inspector continuously scans EC2 instances, ECR images and Lambda functions for known software vulnerabilities."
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
   "n": 13,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A SaaS provider hosts a service in its own VPC behind a Network Load Balancer. It wants about 100 customer VPCs, many with overlapping CIDR ranges, to consume the service privately without exposing it to the internet. What should the provider do?",
   "options": [
    {
     "l": "A",
     "t": "Create a VPC endpoint service (AWS PrivateLink) backed by the NLB, and let customers create interface endpoints.",
     "e": "PrivateLink exposes only the service, one direction, over the AWS network. Overlapping CIDRs are not a problem because there is no routing between VPCs."
    },
    {
     "l": "B",
     "t": "Create a VPC peering connection with each customer VPC.",
     "e": "Peering cannot connect VPCs with overlapping CIDR ranges, and it opens full network access between VPCs."
    },
    {
     "l": "C",
     "t": "Attach every customer VPC to a Transit Gateway and add routes.",
     "e": "Routing also fails with overlapping CIDRs, and it exposes whole networks rather than one service."
    },
    {
     "l": "D",
     "t": "Give the NLB a public IP address and restrict access with security groups.",
     "e": "Traffic goes over the internet, which the requirement rules out."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "VPC Connectivity & Hybrid Networking",
    "url": "cloud-devops/aws/networking/vpc-connectivity-and-hybrid-networking/"
   },
   "note": ""
  },
  {
   "n": 14,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company serves private images from an S3 bucket through Amazon CloudFront. Users must only be able to reach the images through CloudFront, never directly through S3 URLs. Which two actions should a solutions architect take? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Create a CloudFront origin access control (OAC) and attach it to the S3 origin.",
     "e": "OAC makes CloudFront sign its requests to S3 with its own identity."
    },
    {
     "l": "B",
     "t": "Make the bucket public-read so CloudFront can fetch the objects.",
     "e": "Would let anyone bypass CloudFront."
    },
    {
     "l": "C",
     "t": "Update the bucket policy to allow the CloudFront service principal, with a condition on the distribution's ARN (Amazon Resource Name).",
     "e": "The bucket policy grants only that distribution read access, so direct S3 requests are denied."
    },
    {
     "l": "D",
     "t": "Enable S3 versioning on the bucket.",
     "e": "Protects against overwrites and deletions. It has no effect on who can read objects."
    },
    {
     "l": "E",
     "t": "Enable S3 Cross-Region Replication to a second bucket.",
     "e": "Copies data to another bucket. It does not restrict direct access to the original bucket."
    }
   ],
   "answer": [
    "A",
    "C"
   ],
   "see": {
    "label": "CloudFront CDN",
    "url": "cloud-devops/aws/networking/cloudfront-cdn/"
   },
   "note": ""
  },
  {
   "n": 15,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company wants developers to create their own IAM roles for applications, but they must never be able to create a role with more permissions than a set limit, such as administrator access. What is the BEST way to do this?",
   "options": [
    {
     "l": "A",
     "t": "Give developers `iam:*` and rely on CloudTrail to detect misuse.",
     "e": "Detection after the fact does not prevent privilege escalation."
    },
    {
     "l": "B",
     "t": "Allow developers to create roles only if a specific permissions boundary policy is attached, and enforce it with a condition in their IAM policy.",
     "e": "A permissions boundary sets the maximum permissions a role can have, even if its identity policy allows more. This delegates role creation safely."
    },
    {
     "l": "C",
     "t": "Create all roles centrally and email them to developers.",
     "e": "Safe but removes the delegation the company wants and creates a bottleneck."
    },
    {
     "l": "D",
     "t": "Use Amazon Macie to scan developer-created roles.",
     "e": "Macie scans S3 data, not IAM."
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
   "n": 16,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company has 25 AWS accounts and uses Microsoft Entra ID (formerly Azure AD) as its identity provider. Employees should sign in once and pick an account and role from a portal, with no IAM users created. Which service should be used?",
   "options": [
    {
     "l": "A",
     "t": "Amazon Cognito user pools",
     "e": "Built for customers of your applications, not for workforce access to AWS accounts."
    },
    {
     "l": "B",
     "t": "AWS Directory Service Simple AD",
     "e": "A basic directory. It does not federate workforce access across multiple accounts."
    },
    {
     "l": "C",
     "t": "AWS IAM Identity Center",
     "e": "It connects to an external identity provider, assigns permission sets across accounts in an organization, and gives a single sign-in portal with temporary credentials."
    },
    {
     "l": "D",
     "t": "IAM users with MFA in each account",
     "e": "Creates 25 sets of long-lived users to manage, which is what the company wants to avoid."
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
   "n": 17,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A mobile app lets signed-in users upload photos directly to S3. Which service provides the users with temporary AWS credentials scoped to their identity?",
   "options": [
    {
     "l": "A",
     "t": "Amazon Cognito identity pools",
     "e": "Identity pools exchange a sign-in token for temporary AWS credentials that map to an IAM role."
    },
    {
     "l": "B",
     "t": "Amazon Cognito user pools only",
     "e": "User pools handle sign-up, sign-in and tokens. By themselves they do not issue AWS credentials."
    },
    {
     "l": "C",
     "t": "AWS Secrets Manager",
     "e": "Stores secrets for applications, not user credentials for AWS APIs."
    },
    {
     "l": "D",
     "t": "AWS Shield",
     "e": "DDoS protection, unrelated."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "KMS, Secrets Manager & Cognito",
    "url": "cloud-devops/aws/security-and-governance/kms-secrets-and-cognito/"
   },
   "note": ""
  },
  {
   "n": 18,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A company needs a public TLS (Transport Layer Security) certificate for `www.example.com` on an Application Load Balancer. It wants automatic renewal with the LEAST operational effort. What should it do?",
   "options": [
    {
     "l": "A",
     "t": "Buy a certificate from a third party and upload it to IAM.",
     "e": "Works, but renewal and re-upload are manual."
    },
    {
     "l": "B",
     "t": "Generate a self-signed certificate with OpenSSL on an EC2 instance.",
     "e": "Browsers do not trust it for a public website."
    },
    {
     "l": "C",
     "t": "Store the certificate in Secrets Manager and rotate it by Lambda.",
     "e": "Requires building and maintaining the renewal process, and the ALB cannot use certificates from Secrets Manager."
    },
    {
     "l": "D",
     "t": "Request a public certificate in AWS Certificate Manager (ACM) and attach it to the ALB listener.",
     "e": "ACM issues free public certificates that integrate with ALB and renews them automatically."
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
   "n": 19,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "A financial company must store records on S3 so that nobody, including the root user of the account, can delete or overwrite them for 7 years. Which setup meets this?",
   "options": [
    {
     "l": "A",
     "t": "S3 Object Lock in governance mode with a 7-year retention period.",
     "e": "Users with special permission can bypass or remove the lock, so it fails the requirement."
    },
    {
     "l": "B",
     "t": "S3 Object Lock in compliance mode with a 7-year retention period.",
     "e": "In compliance mode, no user, including root, can delete or overwrite a locked object version or shorten the retention until it expires."
    },
    {
     "l": "C",
     "t": "A bucket policy that denies `s3:DeleteObject` to all principals.",
     "e": "A policy can be edited or removed by an administrator, so it is not immutable."
    },
    {
     "l": "D",
     "t": "S3 versioning with MFA delete enabled.",
     "e": "Makes deletion harder but not impossible, and does not give a fixed retention period."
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
   "n": 20,
   "domain": "Domain 1: Design Secure Architectures",
   "stem": "Security has identified one specific IP address range that is attacking instances in a public subnet. The team needs to block that range at the subnet level quickly. What should the architect do?",
   "options": [
    {
     "l": "A",
     "t": "Add a deny rule for the range to the instances' security group.",
     "e": "Security groups only have allow rules. You cannot write a deny."
    },
    {
     "l": "B",
     "t": "Remove the internet gateway route from the subnet.",
     "e": "Cuts off all internet traffic, not only the attacker."
    },
    {
     "l": "C",
     "t": "Add a deny rule for the range to the subnet's network ACL.",
     "e": "Network ACLs are stateless, apply at the subnet boundary, and support explicit deny rules."
    },
    {
     "l": "D",
     "t": "Enable VPC Flow Logs on the subnet.",
     "e": "Records traffic for analysis. It does not block anything."
    }
   ],
   "answer": [
    "C"
   ],
   "see": {
    "label": "VPC Security Groups & Flow Logs",
    "url": "cloud-devops/aws/networking/vpc-security-groups-and-flow-logs/"
   },
   "note": ""
  },
  {
   "n": 21,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A production Amazon RDS for MySQL database must survive an Availability Zone failure with automatic failover and no data loss. Which feature should be enabled?",
   "options": [
    {
     "l": "A",
     "t": "Multi-AZ deployment",
     "e": "RDS keeps a synchronous standby in another AZ and fails over automatically, so committed data is not lost."
    },
    {
     "l": "B",
     "t": "A cross-Region read replica",
     "e": "Replication is asynchronous, so recent data can be lost. Promotion is a manual step."
    },
    {
     "l": "C",
     "t": "A read replica in the same AZ",
     "e": "Does not protect against an AZ failure and is asynchronous."
    },
    {
     "l": "D",
     "t": "Automated backups with a 35-day retention",
     "e": "Allow point-in-time restore but recovery takes much longer and is manual."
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
   "n": 22,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company runs an Amazon Aurora MySQL cluster. Heavy reporting queries slow down the application that uses the writer instance. The reports can tolerate slightly stale data. What is the MOST operationally efficient fix?",
   "options": [
    {
     "l": "A",
     "t": "Increase the writer instance size and run reports at night.",
     "e": "Does not isolate the load and the business wants reports at any time."
    },
    {
     "l": "B",
     "t": "Export the data to S3 each hour and run reports with Athena.",
     "e": "Possible, but it needs a pipeline to build and maintain. It is more effort than a built-in feature."
    },
    {
     "l": "C",
     "t": "Create an RDS read replica in another Region and point reports at it.",
     "e": "Adds cross-Region latency and cost without need. Aurora uses its own replica type inside the cluster."
    },
    {
     "l": "D",
     "t": "Add Aurora Replicas and point the reporting tool at the cluster's reader endpoint.",
     "e": "Replicas share the same storage volume as the writer, have very low replica lag, and the reader endpoint spreads read connections across them."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "Aurora & RDS Proxy",
    "url": "cloud-devops/aws/databases/aurora-and-rds-proxy/"
   },
   "note": ""
  },
  {
   "n": 23,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company runs a critical Aurora PostgreSQL database in one Region. It needs disaster recovery in a second Region with a recovery point objective (RPO) of about a second and fast promotion if the primary Region fails. Which solution fits?",
   "options": [
    {
     "l": "A",
     "t": "Aurora Multi-AZ cluster with replicas in three AZs.",
     "e": "Protects against an AZ failure but stays inside one Region."
    },
    {
     "l": "B",
     "t": "Aurora Global Database with a secondary Region.",
     "e": "Storage-level replication to the secondary Region usually lags by about a second or less, and you can promote the secondary Region quickly."
    },
    {
     "l": "C",
     "t": "Copy automated snapshots to the second Region every hour.",
     "e": "RPO would be an hour, and restore takes much longer."
    },
    {
     "l": "D",
     "t": "AWS Database Migration Service (DMS) full-load task running once a day.",
     "e": "RPO is a day. A full load is not a DR mechanism."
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
   "n": 24,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A global gaming company needs a database that accepts writes in two Regions at the same time, with low-latency local access for players and automatic replication between Regions. Which solution should it use?",
   "options": [
    {
     "l": "A",
     "t": "Amazon RDS Multi-AZ with a cross-Region read replica",
     "e": "The replica is read-only, so only one Region takes writes."
    },
    {
     "l": "B",
     "t": "Amazon Aurora Global Database",
     "e": "Has one writer Region. Secondary Regions are read-only unless you use write forwarding, which still sends writes to the primary."
    },
    {
     "l": "C",
     "t": "Amazon DynamoDB global tables",
     "e": "Global tables are multi-Region, multi-active and replicate automatically, so every Region accepts writes."
    },
    {
     "l": "D",
     "t": "Amazon ElastiCache for Redis with replication groups",
     "e": "A cache, not the system of record, and replication groups are not a multi-Region multi-writer database."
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
   "n": 25,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "An order-processing web tier writes orders directly into a backend that sometimes becomes overloaded during sales, causing lost orders. The company wants to absorb spikes and process orders at the backend's pace without losing any. What should the architect add?",
   "options": [
    {
     "l": "A",
     "t": "An Amazon SQS queue between the web tier and the backend, with the backend polling the queue.",
     "e": "The queue durably stores messages and the consumer pulls them at its own rate, which smooths spikes without loss."
    },
    {
     "l": "B",
     "t": "A larger Application Load Balancer in front of the backend.",
     "e": "The ALB is not the bottleneck. The backend is."
    },
    {
     "l": "C",
     "t": "An Amazon SNS topic that pushes each order to the backend over HTTP.",
     "e": "Pushes at the publisher's speed and can still overload the backend. Without a queue there is no buffer."
    },
    {
     "l": "D",
     "t": "Amazon CloudFront in front of the web tier.",
     "e": "Caches content at the edge. It does not buffer writes."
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
   "n": 26,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A retail company publishes an \"order placed\" event. Three independent systems (billing, inventory, analytics) must each receive every event and process it at their own speed, with retries if one is down. Which design is BEST?",
   "options": [
    {
     "l": "A",
     "t": "One SQS queue that all three systems poll.",
     "e": "A message is delivered to one consumer, so each system would see only part of the events."
    },
    {
     "l": "B",
     "t": "Three Lambda functions invoked in sequence by the order service.",
     "e": "Couples the systems, and one failure blocks the chain."
    },
    {
     "l": "C",
     "t": "An SNS topic with three SQS queues subscribed, one per system.",
     "e": "SNS copies each message to every queue, and each queue buffers and retries independently."
    },
    {
     "l": "D",
     "t": "One Kinesis Data Firehose stream with three consumers.",
     "e": "Firehose delivers data to destinations such as S3. It is not a multi-consumer message bus."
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
   "n": 27,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "Messages in an Amazon SQS standard queue are sometimes processed twice because the consumer takes 90 seconds to finish and the visibility timeout is 30 seconds. A few malformed messages also fail repeatedly and block investigation. Which two actions address these problems? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Configure a dead-letter queue with a redrive policy and a maximum receive count.",
     "e": "After the maximum number of failed receives, SQS moves the message to a dead-letter queue where it can be inspected."
    },
    {
     "l": "B",
     "t": "Convert the queue to a FIFO queue.",
     "e": "FIFO adds ordering and deduplication, but a message is still redelivered if the visibility timeout expires before it is deleted."
    },
    {
     "l": "C",
     "t": "Enable long polling on the queue.",
     "e": "Reduces empty responses and cost. It does not affect duplicate processing or poison messages."
    },
    {
     "l": "D",
     "t": "Increase the visibility timeout to more than the maximum processing time.",
     "e": "While the timeout is running, other consumers cannot see the message, so it is not handed out again before processing finishes."
    },
    {
     "l": "E",
     "t": "Reduce the queue's message retention period to 1 minute.",
     "e": "Would delete unprocessed messages and has no effect on duplicate processing."
    }
   ],
   "answer": [
    "A",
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
   "stem": "A company wants to run a Lambda function whenever an EC2 instance changes state to `stopped`, with no polling code. Which service should deliver the event to the function?",
   "options": [
    {
     "l": "A",
     "t": "Amazon SQS",
     "e": "EC2 does not send state changes to SQS by itself."
    },
    {
     "l": "B",
     "t": "Amazon Kinesis Data Streams",
     "e": "Meant for streaming application data, not AWS service events."
    },
    {
     "l": "C",
     "t": "AWS Step Functions",
     "e": "Orchestrates workflows. It can be a target but is not the event source."
    },
    {
     "l": "D",
     "t": "Amazon EventBridge",
     "e": "AWS services publish events such as EC2 state changes to EventBridge, and a rule can invoke a Lambda function as a target."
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
   "n": 29,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A banking application processes account transactions. Messages for the same account must be processed in the exact order they were sent, and no message may be processed twice. Which solution fits?",
   "options": [
    {
     "l": "A",
     "t": "SQS standard queue",
     "e": "Offers at-least-once delivery and best-effort ordering, so duplicates and reordering can happen."
    },
    {
     "l": "B",
     "t": "SQS FIFO queue using the account ID as the message group ID",
     "e": "FIFO preserves order within a message group, and deduplication prevents duplicates."
    },
    {
     "l": "C",
     "t": "SNS standard topic",
     "e": "No ordering guarantee and no deduplication."
    },
    {
     "l": "D",
     "t": "A Kinesis Data Firehose delivery stream",
     "e": "A delivery service to storage and analytics targets. Not an ordered message queue."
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
   "n": 30,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "An Auto Scaling group runs a web application behind an ALB. Sometimes an instance passes the EC2 status checks but the application on it has crashed. The group keeps the broken instance running. What should be changed?",
   "options": [
    {
     "l": "A",
     "t": "Set the Auto Scaling group health check type to ELB so unhealthy targets are replaced.",
     "e": "By default the group uses only EC2 status checks. With ELB checks, an instance that fails the load balancer's health check is terminated and replaced."
    },
    {
     "l": "B",
     "t": "Increase the group's cooldown period.",
     "e": "Controls scaling frequency, not health replacement."
    },
    {
     "l": "C",
     "t": "Add a scheduled action to restart instances daily.",
     "e": "Leaves failures unfixed for up to a day."
    },
    {
     "l": "D",
     "t": "Switch the group to use a Network Load Balancer.",
     "e": "Does not change how the group decides an instance is unhealthy."
    }
   ],
   "answer": [
    "A"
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
   "stem": "A company runs a TCP-based service that needs a fixed static IP address in each Availability Zone so partners can allow-list it. Traffic is very high and latency sensitive. Which load balancer should it use?",
   "options": [
    {
     "l": "A",
     "t": "Application Load Balancer",
     "e": "Works at Layer 7 for HTTP and HTTPS and has no static IPs per AZ."
    },
    {
     "l": "B",
     "t": "Classic Load Balancer with an Elastic IP",
     "e": "A previous-generation load balancer that does not support Elastic IPs."
    },
    {
     "l": "C",
     "t": "Network Load Balancer",
     "e": "A Layer 4 load balancer with very high throughput and low latency, and it supports one static or Elastic IP per AZ."
    },
    {
     "l": "D",
     "t": "Gateway Load Balancer",
     "e": "Used to insert third-party virtual appliances such as firewalls. It is not for exposing a service to partners."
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
   "n": 32,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A payroll application receives a predictable burst of traffic every weekday at 8:55 AM that lasts one hour. Instances take 4 minutes to become ready, and a reactive policy scales too late. What is the SIMPLEST fix?",
   "options": [
    {
     "l": "A",
     "t": "Increase the maximum size of the Auto Scaling group permanently.",
     "e": "A maximum only allows growth. It does not start instances earlier."
    },
    {
     "l": "B",
     "t": "Create a scheduled scaling action that raises the desired capacity before 8:55 AM.",
     "e": "Because the pattern is known, capacity is added ahead of time, so instances are ready when users arrive."
    },
    {
     "l": "C",
     "t": "Replace the group with a single larger instance.",
     "e": "Removes redundancy and still has a ceiling."
    },
    {
     "l": "D",
     "t": "Lower the CPU target of the target tracking policy to 5%.",
     "e": "Keeps many instances running all day, which wastes money."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Auto Scaling Groups",
    "url": "cloud-devops/aws/compute/auto-scaling-groups/"
   },
   "note": ""
  },
  {
   "n": 33,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company has 40 VPCs in one Region and a Direct Connect link to its data center. Any VPC must be able to reach the others and the data center, and the number of VPCs will keep growing. Which approach has the LEAST management effort?",
   "options": [
    {
     "l": "A",
     "t": "AWS Transit Gateway with a VPC attachment per VPC and a Direct Connect gateway attachment.",
     "e": "A hub-and-spoke router: each new VPC needs one attachment, and the on-premises link attaches once."
    },
    {
     "l": "B",
     "t": "A full mesh of VPC peering connections with Direct Connect gateways to each VPC.",
     "e": "Needs a peering connection for each pair of VPCs, which becomes hundreds of connections. Peering is also not transitive."
    },
    {
     "l": "C",
     "t": "A software VPN appliance in each VPC.",
     "e": "You would run, patch and scale appliances in every VPC."
    },
    {
     "l": "D",
     "t": "Route all traffic through the internet and use security groups.",
     "e": "Not private, and it adds cost and latency."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "VPC Connectivity & Hybrid Networking",
    "url": "cloud-devops/aws/networking/vpc-connectivity-and-hybrid-networking/"
   },
   "note": ""
  },
  {
   "n": 34,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company hosts a website in us-east-1 and keeps a static maintenance site in S3 in eu-west-1. If the primary website's health check fails, DNS must send users to the static site. Which Route 53 configuration should be used?",
   "options": [
    {
     "l": "A",
     "t": "Weighted routing with 100% to the primary",
     "e": "Splits traffic by weights. Without a health check it keeps sending users to a failed endpoint."
    },
    {
     "l": "B",
     "t": "Latency routing with no health checks",
     "e": "Chooses the lowest-latency Region and does not know that an endpoint is down."
    },
    {
     "l": "C",
     "t": "Geolocation routing based on the user's country",
     "e": "Routes by user location, not by endpoint health."
    },
    {
     "l": "D",
     "t": "Failover routing with a health check on the primary record",
     "e": "Route 53 answers with the primary while its health check passes, and with the secondary record when it fails."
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
   "n": 35,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company wants a disaster recovery strategy where data is continuously replicated to a second Region, but compute resources there are not running. During a disaster, it will launch them from prepared templates and images. Recovery within tens of minutes is acceptable. Which strategy is this?",
   "options": [
    {
     "l": "A",
     "t": "Backup and restore",
     "e": "Data comes from backups and everything is rebuilt, which takes hours, not tens of minutes."
    },
    {
     "l": "B",
     "t": "Multi-site active-active",
     "e": "Full capacity runs in both Regions all the time, which is the most expensive option."
    },
    {
     "l": "C",
     "t": "Pilot light",
     "e": "Core data stays replicated and live while compute stays off until needed."
    },
    {
     "l": "D",
     "t": "Warm standby",
     "e": "Keeps a scaled-down but running copy of the full environment, which costs more than the scenario describes."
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
   "n": 36,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company deploys private subnets in three Availability Zones. All outbound internet traffic goes through one NAT gateway in AZ-a. What is the weakness, and how is it fixed?",
   "options": [
    {
     "l": "A",
     "t": "NAT gateways cannot serve more than one subnet, so create one per subnet.",
     "e": "A NAT gateway can serve many subnets."
    },
    {
     "l": "B",
     "t": "If AZ-a fails, the other AZs lose internet access. Create one NAT gateway in each AZ and route each AZ's subnets to its own.",
     "e": "A NAT gateway lives in a single AZ. A per-AZ design keeps AZs independent and avoids cross-AZ data charges."
    },
    {
     "l": "C",
     "t": "NAT gateways need an Elastic IP in each AZ, so attach three.",
     "e": "A NAT gateway uses one Elastic IP and it still sits in one AZ."
    },
    {
     "l": "D",
     "t": "There is no weakness because a NAT gateway is replicated across the Region.",
     "e": "A NAT gateway is zonal and is not replicated across AZs."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "AWS Networking & VPC",
    "url": "cloud-devops/aws/networking/aws-networking-vpc/"
   },
   "note": ""
  },
  {
   "n": 37,
   "domain": "Domain 2: Design Resilient Architectures",
   "stem": "A company wants to enable S3 Cross-Region Replication (CRR) from a source bucket to a destination bucket in another Region. Which setting is required on the buckets?",
   "options": [
    {
     "l": "A",
     "t": "Versioning enabled on both the source and destination buckets",
     "e": "Replication works on object versions, so both buckets must have versioning enabled."
    },
    {
     "l": "B",
     "t": "Object Lock enabled on both buckets",
     "e": "Not required for replication."
    },
    {
     "l": "C",
     "t": "Transfer Acceleration enabled on the source bucket",
     "e": "A separate upload-speed feature, not related to replication."
    },
    {
     "l": "D",
     "t": "Both buckets must be in the same account",
     "e": "Replication can target a bucket in another account."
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
   "n": 38,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A product catalog on DynamoDB serves millions of reads per second for the same hot items. The company needs microsecond read latency with the LEAST application code change. What should it add?",
   "options": [
    {
     "l": "A",
     "t": "Amazon ElastiCache for Redis, with the application managing cache logic.",
     "e": "Works, but the application must handle cache lookups, misses and invalidation, which is more code change."
    },
    {
     "l": "B",
     "t": "DynamoDB global tables",
     "e": "Replicate across Regions for availability. They do not provide a microsecond read cache."
    },
    {
     "l": "C",
     "t": "Amazon DynamoDB Accelerator (DAX)",
     "e": "DAX is an in-memory cache built for DynamoDB and is API compatible, so the application only changes its client endpoint."
    },
    {
     "l": "D",
     "t": "A DynamoDB local secondary index",
     "e": "Gives another sort key for queries. It does not speed up repeated reads of hot items."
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
   "n": 39,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A company is launching a new DynamoDB table for a game. Traffic is unknown and could jump from almost nothing to very high within minutes. The team does not want to manage capacity. Which capacity mode should it choose?",
   "options": [
    {
     "l": "A",
     "t": "Provisioned mode with a fixed number of read and write capacity units",
     "e": "Requests above the provisioned capacity are throttled during spikes."
    },
    {
     "l": "B",
     "t": "Provisioned mode with a scheduled scaling action",
     "e": "Needs a known pattern, and the traffic is unpredictable."
    },
    {
     "l": "C",
     "t": "Provisioned mode with reserved capacity",
     "e": "A discount for steady, predictable usage."
    },
    {
     "l": "D",
     "t": "On-demand mode",
     "e": "DynamoDB scales to the request rate automatically and you pay per request, with no capacity planning."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "DynamoDB & ElastiCache",
    "url": "cloud-devops/aws/databases/dynamodb-and-elasticache/"
   },
   "note": ""
  },
  {
   "n": 40,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A web application runs the same expensive SQL query against an Amazon RDS database thousands of times a minute. The results change rarely. Which solution reduces database load the MOST with little change?",
   "options": [
    {
     "l": "A",
     "t": "Add DAX in front of the RDS database.",
     "e": "DAX works only with DynamoDB."
    },
    {
     "l": "B",
     "t": "Cache query results in Amazon ElastiCache and read from it first.",
     "e": "A repeated read is served from memory and the database is hit only on a cache miss."
    },
    {
     "l": "C",
     "t": "Enable RDS Multi-AZ so reads are served from the standby.",
     "e": "The standby in a classic Multi-AZ instance deployment does not serve read traffic."
    },
    {
     "l": "D",
     "t": "Move the database to a larger instance with provisioned IOPS.",
     "e": "Spends more to run the same repeated query instead of avoiding it."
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
   "n": 41,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A software company has a relational workload for an internal tool that is idle for most of the day and has heavy peaks at unpredictable times. It wants to avoid managing capacity while keeping MySQL compatibility. Which option fits?",
   "options": [
    {
     "l": "A",
     "t": "Amazon Aurora Serverless v2",
     "e": "Capacity scales up and down automatically based on load in fine-grained steps, and Aurora supports MySQL compatibility."
    },
    {
     "l": "B",
     "t": "Amazon RDS for MySQL on a large fixed instance",
     "e": "Pays for peak capacity all the time."
    },
    {
     "l": "C",
     "t": "MySQL on an EC2 instance with Auto Scaling",
     "e": "A database cannot simply be scaled out behind an Auto Scaling group, and you would manage the database yourself."
    },
    {
     "l": "D",
     "t": "Amazon DynamoDB provisioned mode",
     "e": "A NoSQL service, so it is not MySQL compatible."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "Aurora & RDS Proxy",
    "url": "cloud-devops/aws/databases/aurora-and-rds-proxy/"
   },
   "note": ""
  },
  {
   "n": 42,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "Hundreds of Lambda functions run at once during peak traffic and open new connections to an RDS database. The database runs out of connections and the application errors. What is the BEST fix?",
   "options": [
    {
     "l": "A",
     "t": "Increase the Lambda memory size.",
     "e": "Does not reduce the number of connections."
    },
    {
     "l": "B",
     "t": "Create a read replica and send half the connections to it.",
     "e": "Helps read load but writes still need connections to the writer, and each Lambda would still open its own connection."
    },
    {
     "l": "C",
     "t": "Put Amazon RDS Proxy between the functions and the database.",
     "e": "RDS Proxy pools and shares database connections, which is made for many short-lived clients such as Lambda."
    },
    {
     "l": "D",
     "t": "Move the database to a different Availability Zone.",
     "e": "Has no effect on the connection count."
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
   "n": 43,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "An online multiplayer game uses UDP traffic on custom ports and has players around the world. The company wants to reduce latency and jitter by moving players onto the AWS global network as early as possible, and it wants two static IP addresses for clients. Which service fits?",
   "options": [
    {
     "l": "A",
     "t": "Amazon CloudFront",
     "e": "A CDN for HTTP and HTTPS content. It does not proxy arbitrary UDP traffic."
    },
    {
     "l": "B",
     "t": "Amazon Route 53 latency routing",
     "e": "Directs DNS answers but traffic still travels over the public internet, and it gives no static anycast IPs."
    },
    {
     "l": "C",
     "t": "An Application Load Balancer in each Region",
     "e": "ALB supports HTTP and HTTPS only, not UDP."
    },
    {
     "l": "D",
     "t": "AWS Global Accelerator",
     "e": "It provides two static anycast IP addresses, brings traffic into the AWS network at the nearest edge location, and supports TCP and UDP."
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
   "n": 44,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "Users in Asia upload multi-gigabyte video files to an S3 bucket in us-east-1 and uploads are slow and often fail. Which two actions improve upload speed and reliability? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Enable S3 versioning on the bucket.",
     "e": "Protects against overwrites. It has no effect on upload performance."
    },
    {
     "l": "B",
     "t": "Enable S3 Transfer Acceleration on the bucket and upload through the accelerated endpoint.",
     "e": "Users upload to a nearby edge location and the data travels to the bucket over the AWS backbone."
    },
    {
     "l": "C",
     "t": "Use multipart upload so parts upload in parallel and failed parts can be retried.",
     "e": "Parts upload in parallel and only a failed part is retried, which improves throughput and reliability for large files."
    },
    {
     "l": "D",
     "t": "Change the storage class to S3 Glacier Instant Retrieval.",
     "e": "A storage class for rarely accessed data. It does not change how fast data arrives."
    },
    {
     "l": "E",
     "t": "Enable S3 Object Lock on the bucket.",
     "e": "Prevents deletion or overwrite for a retention period. It does not change upload speed."
    }
   ],
   "answer": [
    "B",
    "C"
   ],
   "see": {
    "label": "Block, File & Object Storage",
    "url": "cloud-devops/aws/storage/storage-block-file-object-ebs-efs-s3/"
   },
   "note": ""
  },
  {
   "n": 45,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A genomics company runs a high-performance computing cluster on EC2 that processes large datasets stored in S3. The cluster needs sub-millisecond latency and very high throughput to a shared file system that loads data lazily from S3. Which service fits?",
   "options": [
    {
     "l": "A",
     "t": "Amazon FSx for Lustre linked to the S3 bucket",
     "e": "Lustre is a parallel file system for HPC workloads and integrates with S3 to import data when needed and export results."
    },
    {
     "l": "B",
     "t": "Amazon EFS in General Purpose mode",
     "e": "A good general shared file system, but it does not offer the HPC throughput of Lustre or the S3 data repository link."
    },
    {
     "l": "C",
     "t": "Amazon FSx for Windows File Server",
     "e": "For Windows workloads that need SMB file shares and Active Directory."
    },
    {
     "l": "D",
     "t": "Amazon EBS General Purpose SSD volumes shared between instances",
     "e": "Standard EBS volumes attach to one instance at a time in normal use, so they are not a shared file system."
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
   "n": 46,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A company collects clickstream events from a website and wants to deliver them to S3 in near real time, with no custom consumer code and no servers to manage. Which service should it use?",
   "options": [
    {
     "l": "A",
     "t": "Amazon SQS standard queue with a Lambda function",
     "e": "Needs you to write and manage the function that batches data to S3."
    },
    {
     "l": "B",
     "t": "Amazon Kinesis Data Streams with a custom consumer on EC2",
     "e": "Needs a consumer application that you build and run."
    },
    {
     "l": "C",
     "t": "Amazon SNS with an S3 subscription",
     "e": "SNS cannot subscribe an S3 bucket directly."
    },
    {
     "l": "D",
     "t": "Amazon Data Firehose",
     "e": "It is a fully managed delivery service that buffers streaming data and writes it to S3 without custom code."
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
   "n": 47,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A team has CSV log files in S3 and wants to run occasional ad hoc SQL queries on them with no infrastructure to manage, paying only per query. Which service should it use?",
   "options": [
    {
     "l": "A",
     "t": "Amazon Redshift provisioned cluster",
     "e": "You pay for the cluster even when idle and must load the data first."
    },
    {
     "l": "B",
     "t": "Amazon Athena",
     "e": "A serverless query service that reads data directly in S3 and charges by the data scanned per query."
    },
    {
     "l": "C",
     "t": "Amazon EMR cluster with Hive",
     "e": "Requires launching and managing a cluster."
    },
    {
     "l": "D",
     "t": "Amazon RDS for PostgreSQL after importing the files",
     "e": "Requires a running database and an import step."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "Data Analytics: Glue, Lake Formation & EMR",
    "url": "cloud-devops/aws/integration-and-analytics/data-analytics-glue-lake-formation-emr/"
   },
   "note": ""
  },
  {
   "n": 48,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A company runs several microservices in one ECS cluster. Requests to `/api/*` must go to one service and requests to `/images/*` to another, with a single public DNS name. Which design is the MOST appropriate?",
   "options": [
    {
     "l": "A",
     "t": "A Network Load Balancer with one listener per service",
     "e": "An NLB works at Layer 4 and cannot route by URL path."
    },
    {
     "l": "B",
     "t": "Route 53 weighted records pointing at each service's tasks",
     "e": "DNS cannot see the URL path and weights split traffic, not route by content."
    },
    {
     "l": "C",
     "t": "An Application Load Balancer with path-based listener rules that forward to separate target groups",
     "e": "ALB inspects HTTP requests and routes by path, host or header, to a separate target group for each service."
    },
    {
     "l": "D",
     "t": "A Gateway Load Balancer with a target group per path",
     "e": "Intended for network appliances, not application routing."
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
   "n": 49,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A tightly coupled HPC application runs on many EC2 instances that exchange data constantly. The goal is the lowest network latency and highest packet rate between instances. Which option should be used?",
   "options": [
    {
     "l": "A",
     "t": "A cluster placement group",
     "e": "It places instances close together in a single AZ for low latency and high throughput between nodes."
    },
    {
     "l": "B",
     "t": "A spread placement group",
     "e": "Puts instances on separate hardware to reduce correlated failure, not to reduce latency."
    },
    {
     "l": "C",
     "t": "Instances in different Regions",
     "e": "Maximizes latency."
    },
    {
     "l": "D",
     "t": "A partition placement group",
     "e": "Spreads groups of instances across racks for large distributed systems such as Hadoop or Cassandra, not for the lowest latency."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "EC2 Instance Types & Purchasing Options",
    "url": "cloud-devops/aws/compute/ec2-instance-types-and-purchasing-options/"
   },
   "note": ""
  },
  {
   "n": 50,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "On-premises servers connect to AWS over Direct Connect. They must reach Amazon S3 using private IP addresses, without going over the public internet. Which approach works?",
   "options": [
    {
     "l": "A",
     "t": "Create an S3 gateway VPC endpoint and route on-premises traffic to it.",
     "e": "A gateway endpoint is a route table target inside the VPC and cannot be reached from on-premises networks."
    },
    {
     "l": "B",
     "t": "Use a NAT gateway as the next hop for on-premises traffic.",
     "e": "NAT is for outbound traffic from private subnets to the internet and does not give private access to S3 from on-premises."
    },
    {
     "l": "C",
     "t": "Use an internet gateway and restrict the bucket by source IP.",
     "e": "Traffic uses the public path, which the requirement rules out."
    },
    {
     "l": "D",
     "t": "Create an S3 interface VPC endpoint (AWS PrivateLink) and send traffic to its private IPs over Direct Connect.",
     "e": "An interface endpoint has private IP addresses in your subnets that on-premises clients can reach over Direct Connect or VPN."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "VPC Connectivity & Hybrid Networking",
    "url": "cloud-devops/aws/networking/vpc-connectivity-and-hybrid-networking/"
   },
   "note": ""
  },
  {
   "n": 51,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A Java-based Lambda function behind API Gateway has long cold starts that violate a latency target during the first requests after idle periods. The function runs on a steady schedule of busy hours. What should be done?",
   "options": [
    {
     "l": "A",
     "t": "Increase the function's timeout setting.",
     "e": "Allows the function to run longer but does not shorten initialization."
    },
    {
     "l": "B",
     "t": "Configure provisioned concurrency for the busy hours.",
     "e": "It keeps a set number of execution environments initialized and ready, so requests avoid cold starts. It can be scheduled with Application Auto Scaling."
    },
    {
     "l": "C",
     "t": "Move the function to a larger VPC subnet.",
     "e": "Subnet size does not affect cold start duration."
    },
    {
     "l": "D",
     "t": "Add an SQS queue in front of the function.",
     "e": "Adds delay and asynchronous behavior, and the function still cold starts."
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
   "n": 52,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "A leaderboard feature needs a cache that supports sorted sets, data persistence, and replication with automatic failover. Which should the architect choose?",
   "options": [
    {
     "l": "A",
     "t": "ElastiCache for Memcached",
     "e": "A simple key-value cache without sorted sets, persistence or replication."
    },
    {
     "l": "B",
     "t": "DynamoDB Accelerator (DAX)",
     "e": "Caches DynamoDB reads only. It is not a general data structure store."
    },
    {
     "l": "C",
     "t": "ElastiCache for Redis",
     "e": "Redis offers rich data structures such as sorted sets, replication across AZs with failover, and snapshots for persistence."
    },
    {
     "l": "D",
     "t": "Amazon CloudFront",
     "e": "A content delivery network, not an in-memory data store."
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
   "n": 53,
   "domain": "Domain 3: Design High-Performing Architectures",
   "stem": "An application needs full-text search with relevance ranking, fuzzy matching and aggregations over product descriptions. Which AWS service is purpose-built for this?",
   "options": [
    {
     "l": "A",
     "t": "Amazon OpenSearch Service",
     "e": "It is a search and analytics engine with full-text search, relevance scoring and aggregations."
    },
    {
     "l": "B",
     "t": "Amazon Aurora MySQL with a LIKE query",
     "e": "Does not rank results and scans slowly at scale."
    },
    {
     "l": "C",
     "t": "Amazon Athena",
     "e": "Runs batch SQL over S3 data and is not an interactive search engine."
    },
    {
     "l": "D",
     "t": "Amazon DynamoDB with a global secondary index",
     "e": "Supports key-based lookups, not full-text search."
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
   "n": 54,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company has a steady baseline of compute across EC2, AWS Fargate and Lambda, and engineers often change instance families and Regions. It wants the biggest discount with maximum flexibility on a 1-year commitment. What should it buy?",
   "options": [
    {
     "l": "A",
     "t": "Standard Reserved Instances for one instance family",
     "e": "Tied to an instance family and Region, and cover EC2 only, so they do not follow the changes."
    },
    {
     "l": "B",
     "t": "A Compute Savings Plan",
     "e": "It applies automatically to EC2 in any family, size or Region, and also to Fargate and Lambda."
    },
    {
     "l": "C",
     "t": "An EC2 Instance Savings Plan",
     "e": "Locks to one instance family in one Region and covers EC2 only."
    },
    {
     "l": "D",
     "t": "Spot Instances for the baseline",
     "e": "Spot can be interrupted, so it is wrong for a steady baseline."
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
   "n": 55,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company runs a production RDS for PostgreSQL database that will be needed for the next 3 years at a constant size. Which option gives the lowest cost?",
   "options": [
    {
     "l": "A",
     "t": "On-Demand RDS instances",
     "e": "Highest price for a steady workload."
    },
    {
     "l": "B",
     "t": "Compute Savings Plans",
     "e": "They apply to compute services such as EC2, Fargate and Lambda, and do not cover RDS."
    },
    {
     "l": "C",
     "t": "RDS Reserved Instances",
     "e": "A 1- or 3-year commitment for a specific database engine and instance class gives a large discount over On-Demand."
    },
    {
     "l": "D",
     "t": "Spot Instances for RDS",
     "e": "Not available, and a production database must not be interrupted."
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
   "n": 56,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "Application logs in S3 are read often for 30 days, then rarely, perhaps once a quarter, but must be available within milliseconds when needed. They must be kept for 3 years. Which lifecycle rule is the MOST cost-effective?",
   "options": [
    {
     "l": "A",
     "t": "Move objects to S3 Glacier Instant Retrieval after 30 days and expire them after 3 years.",
     "e": "It has low storage cost for rarely accessed data and still returns objects in milliseconds."
    },
    {
     "l": "B",
     "t": "Move objects to S3 Glacier Deep Archive after 30 days.",
     "e": "Cheapest, but retrieval takes hours, so it violates the millisecond requirement."
    },
    {
     "l": "C",
     "t": "Keep objects in S3 Standard for 3 years.",
     "e": "Meets the access needs but costs the most."
    },
    {
     "l": "D",
     "t": "Move objects to S3 One Zone-IA after 1 day.",
     "e": "Objects are not yet old enough to be rarely accessed, and One Zone stores data in one AZ, which is a poor fit for log retention."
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
   "n": 57,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A data science team stores datasets in S3 with unknown and changing access patterns. Some stay hot, others go cold for months. The team does not want to manage lifecycle rules or risk retrieval fees. Which storage class fits?",
   "options": [
    {
     "l": "A",
     "t": "S3 Standard-IA",
     "e": "Has a per-GB retrieval fee, so hot data would cost more."
    },
    {
     "l": "B",
     "t": "S3 One Zone-IA",
     "e": "Also charges for retrieval and keeps data in a single AZ."
    },
    {
     "l": "C",
     "t": "S3 Intelligent-Tiering",
     "e": "It moves objects between access tiers automatically based on usage, with no retrieval fees, for a small monitoring fee per object."
    },
    {
     "l": "D",
     "t": "S3 Glacier Flexible Retrieval",
     "e": "Archive class with retrieval delay, not suitable for data that can become hot again."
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
   "n": 58,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A media company serves 100 TB per month of video files from S3 directly to users worldwide. Data transfer out to the internet is its largest cost. What should it do to reduce cost AND improve performance?",
   "options": [
    {
     "l": "A",
     "t": "Enable S3 Transfer Acceleration for downloads.",
     "e": "Speeds up long-distance transfers and adds its own fee. It does not reduce egress cost."
    },
    {
     "l": "B",
     "t": "Move the bucket to a Region with lower prices.",
     "e": "Does not solve the egress charges or help distant users."
    },
    {
     "l": "C",
     "t": "Enable S3 Cross-Region Replication to each continent.",
     "e": "Adds storage and replication costs and needs custom routing."
    },
    {
     "l": "D",
     "t": "Serve the files through Amazon CloudFront.",
     "e": "Cached content is served from edge locations close to users. Data transfer out from CloudFront costs less than from S3 directly, and transfer from S3 to CloudFront is not charged."
    }
   ],
   "answer": [
    "D"
   ],
   "see": {
    "label": "CloudFront CDN",
    "url": "cloud-devops/aws/networking/cloudfront-cdn/"
   },
   "note": ""
  },
  {
   "n": 59,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "Two VPCs in the same Region and account need private connectivity for a modest amount of traffic. There are no other VPCs or on-premises networks. Which option has the LOWEST cost and complexity?",
   "options": [
    {
     "l": "A",
     "t": "A VPC peering connection with route table entries on both sides",
     "e": "There is no hourly charge for the peering connection itself, and it is simple for two VPCs."
    },
    {
     "l": "B",
     "t": "A Transit Gateway with two VPC attachments",
     "e": "Charges per attachment-hour plus per GB processed. It pays off with many VPCs, not two."
    },
    {
     "l": "C",
     "t": "A Site-to-Site VPN between the two VPCs",
     "e": "Has hourly connection cost, and traffic is encrypted over the internet, which is unneeded here."
    },
    {
     "l": "D",
     "t": "AWS PrivateLink with a Network Load Balancer",
     "e": "Exposes one service, needs a load balancer and endpoint, and is more costly than peering."
    }
   ],
   "answer": [
    "A"
   ],
   "see": {
    "label": "VPC Connectivity & Hybrid Networking",
    "url": "cloud-devops/aws/networking/vpc-connectivity-and-hybrid-networking/"
   },
   "note": ""
  },
  {
   "n": 60,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "An S3 bucket with versioning enabled has grown quickly. It holds many old noncurrent versions and many parts from failed multipart uploads that were never completed. Which two lifecycle actions reduce storage cost? (Select TWO.)",
   "options": [
    {
     "l": "A",
     "t": "Enable S3 Transfer Acceleration on the bucket.",
     "e": "Speeds up transfers and adds cost. It does not remove stored data."
    },
    {
     "l": "B",
     "t": "Add a lifecycle rule to abort incomplete multipart uploads after a number of days.",
     "e": "Unfinished parts stay in the bucket and are billed until they are completed or aborted."
    },
    {
     "l": "C",
     "t": "Enable Cross-Region Replication to a cheaper Region.",
     "e": "Creates a second copy of the data, which increases cost."
    },
    {
     "l": "D",
     "t": "Add a lifecycle rule to expire noncurrent object versions after a number of days.",
     "e": "With versioning, overwritten and deleted objects are kept as noncurrent versions until a rule removes them."
    },
    {
     "l": "E",
     "t": "Enable S3 Event Notifications to a Lambda function.",
     "e": "Triggers actions when objects change. It does not reduce stored data."
    }
   ],
   "answer": [
    "B",
    "D"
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
   "stem": "A company suspects many of its EC2 instances are over-provisioned. It wants recommendations on better instance types based on actual utilization metrics. Which service should it use?",
   "options": [
    {
     "l": "A",
     "t": "AWS Budgets",
     "e": "Tracks spend against thresholds and sends alerts. It does not analyze sizing."
    },
    {
     "l": "B",
     "t": "AWS Cost Explorer reservation reports",
     "e": "Show reservation coverage and utilization, not instance sizing."
    },
    {
     "l": "C",
     "t": "AWS Trusted Advisor service quotas check",
     "e": "Reports service limits, not rightsizing."
    },
    {
     "l": "D",
     "t": "AWS Compute Optimizer",
     "e": "It analyzes utilization metrics and recommends optimal EC2 instance types, EBS volumes, Lambda settings and more."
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
   "n": 62,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A finance team wants to be alerted automatically when AWS spend for any service or account suddenly rises above its normal pattern, without setting fixed thresholds. Which service should it use?",
   "options": [
    {
     "l": "A",
     "t": "AWS Cost Anomaly Detection",
     "e": "It uses machine learning to learn normal spending and alerts on unusual cost spikes."
    },
    {
     "l": "B",
     "t": "AWS Budgets with a fixed amount",
     "e": "Needs a threshold chosen in advance, so it cannot adapt to normal patterns."
    },
    {
     "l": "C",
     "t": "AWS CloudTrail",
     "e": "Records API activity, not spend patterns."
    },
    {
     "l": "D",
     "t": "AWS Config",
     "e": "Tracks resource configuration, not cost."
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
   "n": 63,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "An internal API is called a few hundred times per day, each call takes under a second, and traffic is zero overnight. Which architecture is the MOST cost-effective?",
   "options": [
    {
     "l": "A",
     "t": "Two EC2 instances behind an ALB across two AZs",
     "e": "Pays for instances and a load balancer all day, including idle time."
    },
    {
     "l": "B",
     "t": "An ECS service on EC2 with a minimum of two tasks",
     "e": "Pays for the underlying instances all the time."
    },
    {
     "l": "C",
     "t": "Amazon API Gateway with an AWS Lambda function",
     "e": "Both are pay-per-request, so low and idle traffic costs almost nothing."
    },
    {
     "l": "D",
     "t": "A containerized app on an always-running Fargate service",
     "e": "Charges for allocated vCPU and memory for every second it runs, even idle."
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
   "n": 64,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company has 12 AWS accounts, each billed separately. It wants a single bill, volume pricing based on combined usage, and shared Reserved Instance and Savings Plans discounts. What should it do?",
   "options": [
    {
     "l": "A",
     "t": "Create an IAM role in each account that reads the other accounts' invoices.",
     "e": "Gives visibility only and no combined pricing."
    },
    {
     "l": "B",
     "t": "Join all accounts to one AWS Organization and use consolidated billing from the management account.",
     "e": "It gives a single bill, combines usage for volume tier discounts, and shares Reserved Instance and Savings Plans benefits across member accounts by default."
    },
    {
     "l": "C",
     "t": "Move all workloads into one account and delete the others.",
     "e": "Loses isolation and is a big, risky change for a billing goal."
    },
    {
     "l": "D",
     "t": "Buy Reserved Instances in each account and transfer them by support request.",
     "e": "Reserved Instances are not transferred between accounts that way."
    }
   ],
   "answer": [
    "B"
   ],
   "see": {
    "label": "AWS Organizations & Control Tower",
    "url": "cloud-devops/aws/security-and-governance/aws-organizations-and-control-tower/"
   },
   "note": ""
  },
  {
   "n": 65,
   "domain": "Domain 4: Design Cost-Optimized Architectures",
   "stem": "A company wants to see in Cost Explorer how much each project spends on shared EC2 and S3 resources. Resources already have a `Project` tag. What must be done so that the tag appears in cost reports?",
   "options": [
    {
     "l": "A",
     "t": "Activate `Project` as a cost allocation tag in the Billing and Cost Management console.",
     "e": "Tags show up in cost and usage data only after they are activated as cost allocation tags."
    },
    {
     "l": "B",
     "t": "Create a Budget for each project name.",
     "e": "Tracks spend but still needs the tag to be active to filter by it."
    },
    {
     "l": "C",
     "t": "Enable AWS Config on every account.",
     "e": "Records configuration and does not feed cost reports."
    },
    {
     "l": "D",
     "t": "Create an IAM policy that requires the tag on every resource.",
     "e": "Helps keep tagging consistent but does not make tags appear in billing data."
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
