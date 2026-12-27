# Portfolio

Aman Aggarwal's portfolio: animated HTML, CSS and JavaScript pages, built into `dist/` by a small Node.js script with no dependencies, served by nginx in Docker, and deployed to an AWS instance by GitHub Actions.

## Edit the content

Your text, projects and links are in [`src/site.json`](src/site.json). Replace every value that starts with `TODO:`. Until you do, it shows on the page with a dashed outline, and `npm run build` lists what is left.

In the same file:

- `builds` holds the words that swap in the "I build ..." headline. Each `shape` is `window`, `container`, `chain` or `blobs`.
- `projects` fills the carousel. Each `visual` is the name of a drawing in `src/visuals/`: `ship`, `rings` or `dots`.
- `skills` are the pills visitors can throw around.

The pages are in `src/pages/` and the styles are in `src/assets/styles.css`. The scroll scenes are in `src/assets/motion.js`, and the 3D object is in `src/assets/shapes.js`. Visitors who ask their device for reduced motion get a still version, and everyone gets a pause button.

## Run it

Needs Node.js 22 or later. There is nothing to install.

```sh
npm run dev     # preview at http://localhost:3000, rebuilds as you edit
npm run build   # write the site to dist/
npm test        # check the pages and links
```

With Docker:

```sh
docker build -t portfolio .
docker run --rm -p 8080:80 portfolio   # http://localhost:8080
```

## Deploy to AWS

Every push to `main` tests the site, builds the image, copies it to the instance over SSH and restarts the container. If the new version does not start, the previous one is put back. Until the secrets below exist, the deploy job is skipped.

### 1. Prepare the instance

Install Docker once.

```sh
# Ubuntu
sudo apt-get update && sudo apt-get install -y docker.io

# Amazon Linux
sudo dnf install -y docker && sudo systemctl enable --now docker
```

The SSH user needs to be able to run Docker, either directly or through `sudo` without a password. The default `ubuntu` and `ec2-user` accounts can.

In the instance's security group, allow inbound:

- port 80, for visitors
- port 22, for the deploy. GitHub's runners have no fixed address, so this has to be open to any address. Keep password login off, which is the default on both systems.

### 2. Add the secrets

In the repository, open **Settings > Secrets and variables > Actions**.

| Secret | Value |
| --- | --- |
| `EC2_HOST` | The instance's public IP or domain |
| `EC2_USERNAME` | `ubuntu`, `ec2-user`, or your own user |
| `EC2_SSH_KEY` | The whole private key file, including the `BEGIN` and `END` lines |

Two optional settings go on the **Variables** tab:

| Variable | Default | Value |
| --- | --- | --- |
| `HOST_PORT` | `80` | The port the site uses on the instance |
| `EC2_SSH_PORT` | `22` | The instance's SSH port |

### 3. Deploy

Push to `main`, or open **Actions > Build and deploy > Run workflow**.

The site is served over HTTP. For HTTPS, put a load balancer, CloudFront or a reverse proxy with a certificate in front of it.
