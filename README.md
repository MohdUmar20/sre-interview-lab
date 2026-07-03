# SRE Interview Sprint

Interactive progressive web app for preparing for a Senior Site Reliability Engineer interview. It covers Linux, Kubernetes, Docker, Ansible, Helm, ArgoCD, OpenShift, Prometheus, Grafana, ELK, Elasticsearch, Vault, and SRE concepts.

The app stores progress in `localStorage`, works as an installable PWA, and is ready to deploy on Vercel.

## Getting Started

Install and run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Features

- Topic-by-topic explanations, key concepts, commands, interview questions, scenarios, and MCQs.
- Gamified progress bars with read, quiz, and confidence completion rules.
- Admin section for reset all, reset selected topic, unlock all, export/import progress, and local notes/questions.
- Offline-friendly PWA shell with app manifest and service worker.
- Minimalist, high-contrast layout optimized for quick practice.

## Deploy

Push this repo to GitHub, then import it in Vercel. The default build command is:

```bash
npm run build
```

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
