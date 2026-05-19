# Grade 9 Tutoring AI MVP

This is a local prototype for a GCSE English feedback platform.

## Run locally

```powershell
node server.js
```

Open:

```text
http://localhost:3000
```

## Add real OpenAI feedback

Set an OpenAI API key before running the server:

```powershell
$env:OPENAI_API_KEY="your_openai_key"
node server.js
```

The app uses the `/api/feedback` endpoint and requests structured GCSE feedback.
Without a key, it falls back to the local demo marker.

## Add Stripe payments

Create products and recurring yearly prices in Stripe:

- Student Pro: GBP 10 per year
- Teacher: GBP 30 per year

Then run:

```powershell
$env:STRIPE_SECRET_KEY="sk_test_..."
$env:STRIPE_STUDENT_PRICE_ID="price_..."
$env:STRIPE_TEACHER_PRICE_ID="price_..."
$env:PUBLIC_URL="https://grade9tutoring.co.uk"
node server.js
```

The pricing buttons call `/api/create-checkout-session`.

## Connect the domain

For production, deploy this app to a host such as Vercel, then add:

```text
grade9tutoring.co.uk
www.grade9tutoring.co.uk
```

Your host will show DNS records to add at your domain registrar. Common Vercel records are:

```text
A record: @ -> 76.76.21.21
CNAME: www -> cname.vercel-dns.com
```

Set `PUBLIC_URL` to:

```text
https://grade9tutoring.co.uk
```

I also added `domain-link.html`, a simple page you can upload to your current
domain host while the full app is still local. It links to:

```text
http://localhost:3000
```

That localhost link only works on the computer running the local server.

## Deploy to Vercel

This project now includes Vercel-compatible API functions:

```text
api/feedback.js
api/submissions.js
api/create-checkout-session.js
vercel.json
```

To deploy:

1. Go to `https://vercel.com/new`.
2. Import this project from GitHub, or upload it as a project if your Vercel account supports direct upload.
3. Add the domain `grade9tutoring.co.uk` in Vercel project settings.
4. Add the DNS records Vercel gives you at your domain registrar.
5. Add environment variables in Vercel:

```text
PUBLIC_URL=https://grade9tutoring.co.uk
OPENAI_API_KEY=your_openai_key
STRIPE_SECRET_KEY=sk_live_or_test_key
STRIPE_STUDENT_PRICE_ID=price_for_10_per_year
STRIPE_TEACHER_PRICE_ID=price_for_30_per_year
```

The hosted MVP saves essays in each visitor's browser. For shared teacher
dashboards across devices and classes, connect Supabase next.

## What is included

- Polished landing/app UI
- Demo student/teacher login
- GCSE English answer submission
- OpenAI-ready structured feedback endpoint
- Saved essays and feedback in `data/submissions.json`
- Teacher dashboard analytics
- Stripe Checkout-ready endpoint

## Next production step

For a real hosted product, replace local JSON storage with Supabase:

- Supabase Auth for login
- Supabase Postgres for essays and reports
- Supabase Row Level Security for student/teacher privacy
- Supabase Storage for image uploads
