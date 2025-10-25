# Cloudflare Worker for Kit API 4 Subscription Template

This Template allows you to create Kit(convertKit) subscription endpoint with Kit V4 API to integrate with your custom **Form Designs** and get rid of "Built With Kit" watermark.

## Usage

Replace the environment variables in [wrangler.jsonc](wrangler.jsonc) that contains `<to-fill>` placeholder with your actual values, then deploy the worker to cloudflare using `npm run deploy`.

**Request From the Frontend:**

```js
try {
    const res = await fetch(
        "https://<PROJECT>.workers.dev/", // Deployed worker URL
        {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            email: "email@example.com", // Get from Input
            referrer: location.href,
        }),
        }
    );

    if (!res.ok)
        return alert("Something went wrong. Please try again.");

    alert("You're subscribed! check your email")
}
```

**Response:**

```ts
{success: boolean, error?: string, subscriber_id?: number}
```
