# Put the site online

GitHub Actions builds the site, copies it to a private S3 bucket, and CloudFront serves it over HTTPS. The site works on a CloudFront address first, so you can do steps 1 to 4 before you buy a domain.

## What it costs

| Item | Cost |
|---|---|
| Domain | About US$8 to 13 a year for .com or .dev at a low-cost registrar. [.dev at Cloudflare](https://porkbun.com/about/domain-cost-calculator/dev.txt) was listed at $8.20 the first year and $12.20 after. [.in](https://cybernews.com/best-domain-registrars/best-india-domain-registrars/) is often cheaper. Check the renewal price before you buy. |
| HTTPS certificate | Free |
| S3 and CloudFront | Likely a few cents a month or less for a small site with few visitors |
| GitHub Actions | Free for public repositories |

New AWS accounts can start on a [free plan with up to $200 in credits](https://aws.amazon.com/free/faqs/). It ends after 6 months, or sooner if the credits run out. **The account is then suspended and your site goes offline unless you upgrade to the paid plan.** Put a reminder in your calendar for month 5.

After you upgrade, CloudFront also has a [$0 a month plan with no overage charges](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html). You choose it on the distribution's page. Accounts still on the AWS Free Tier can't use it.

## 1. Put the code on GitHub

Create an empty public repository, then in this folder:

```
git init -b main
git add .
git commit -m "Portfolio site"
git remote add origin https://github.com/YOUR_NAME/YOUR_REPO.git
git push -u origin main
```

The Actions tab should show a green build. The deploy job is skipped until step 3.

Open `https://api.github.com/repos/YOUR_NAME/YOUR_REPO` in a browser. Note two numbers: `id` near the top (the repository) and `id` inside `owner` (your account).

## 2. Create the AWS resources

1. Create an AWS account and turn on MFA for the root user.
2. In Billing, create a budget of US$1 that emails you, so no cost surprises you.
3. Switch the region at the top right to **US East (N. Virginia), us-east-1**. CloudFront certificates must be there.
4. Open CloudFormation, choose Create stack, and upload `infra/site.yml`.
5. Enter your GitHub name, the repository name and the two numbers. Leave the domain and certificate empty.
6. Tick the box that lets it create IAM resources, then create it. CloudFront takes several minutes.

## 3. Connect GitHub to AWS

The stack's Outputs tab lists the values. In the GitHub repository, open Settings, Secrets and variables, Actions, Variables, and add:

| Variable | Output to copy |
|---|---|
| `AWS_ROLE_ARN` | AWSROLEARN |
| `S3_BUCKET` | S3BUCKET |
| `CLOUDFRONT_DISTRIBUTION_ID` | CLOUDFRONTDISTRIBUTIONID |

None of these is a secret, and no AWS key is stored on GitHub.

## 4. Deploy

In the Actions tab, open "Build and deploy" and choose Run workflow. When it is green, open the stack's SiteAddress. From now on, each push to `main` updates the site.

If AWS says "Not authorized to perform sts:AssumeRoleWithWebIdentity", GitHub's identity doesn't match the role. Check the spelling and both numbers. Repositories created before 15 July 2026 [use the older format without the numbers](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws), so change the `sub` line in `infra/site.yml` to `repo:${GitHubOwner}/${GitHubRepo}:ref:refs/heads/main`.

## 5. Add your domain

1. Buy the domain. These steps use Cloudflare's names, but any registrar with its own DNS works if it supports a CNAME or ALIAS on the bare domain. Turn on auto-renew.
2. In AWS Certificate Manager, still in us-east-1, request a public certificate for `example.com` and `www.example.com` (use your domain).
3. Copy the two CNAME records it shows into your DNS. Set them to "DNS only". Wait until the certificate says Issued.
4. In CloudFormation, update the stack with the same template. Fill in DomainName and CertificateArn.
5. In your DNS, add two CNAME records, `@` and `www`. Both point to the CloudFront address without `https://`, also "DNS only".

The domain can take from a few minutes to a few hours to work everywhere.

## Before you share the link

The site shows your email address. To change it, edit `src/content.ts`.

## To take it down

Delete the CloudFormation stack, then empty and delete the S3 bucket, which the stack keeps on purpose. Turn off auto-renew on the domain.
