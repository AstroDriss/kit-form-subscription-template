/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Bind resources to your worker in `wrangler.jsonc`. After adding bindings, a type definition for the
 * `Env` object can be regenerated with `npm run cf-typegen`.
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */
type Subscriber = {
	id: number;
	first_name: string | null;
	email_address: string;
	state: 'active' | 'cancelled' | 'bounced' | 'complained' | 'inactive';
	created_at: string;
	fields: Record<string, any>;
};

export default {
	async fetch(request, env): Promise<Response> {
		if (request.method === 'OPTIONS') {
			// Handle CORS preflight
			return new Response(null, {
				status: 204,
				headers: {
					'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
					'Access-Control-Allow-Methods': 'POST, OPTIONS',
					'Access-Control-Allow-Headers': 'Content-Type',
				},
			});
		}

		if (request.method !== 'POST') {
			return new Response('Unsupported Method', { status: 400 });
		}

		// 1 Parse request body
		let data;
		try {
			data = (await request.json()) as { email: string; first_name?: string; referrer?: string };
		} catch {
			return new Response(JSON.stringify({ success: false, error: 'Invalid body' }), {
				status: 400,
				headers: { 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN, 'Content-Type': 'application/json' },
			});
		}

		const { email, first_name, referrer } = data;
		if (!email)
			return new Response(JSON.stringify({ success: false, error: 'Missing email' }), {
				status: 400,
				headers: { 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN, 'Content-Type': 'application/json' },
			});

		const headers = {
			'Content-Type': 'application/json',
			'X-Kit-Api-Key': env.KIT_API_KEY,
		};

		// 2 Create or update subscriber
		const subResp = await fetch('https://api.kit.com/v4/subscribers', {
			method: 'POST',
			headers,
			body: JSON.stringify({ email_address: email, first_name }),
		});
		if (!subResp.ok) {
			const err = await subResp.text();
			return new Response(JSON.stringify({ success: false, error: `Subscriber creation failed: ${err}` }), {
				status: subResp.status,
				headers: {
					'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
					'Content-Type': 'application/json',
				},
			});
		}
		const subJson = (await subResp.json()) as { subscriber: Subscriber };
		const sid = subJson.subscriber.id;

		// 3 Add to form
		const formUrl = `https://api.kit.com/v4/forms/${env.FORM_ID}/subscribers/${sid}`;
		const formResp = await fetch(formUrl, {
			method: 'POST',
			headers,
			body: JSON.stringify({
				referrer: referrer || env.ALLOWED_ORIGIN,
			}),
		});
		if (!formResp.ok) {
			const err2 = await formResp.text();
			return new Response(JSON.stringify({ success: false, error: `Adding to form failed: ${err2}` }), {
				headers: { 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN, 'Content-Type': 'application/json' },
				status: formResp.status,
			});
		}

		return new Response(JSON.stringify({ success: true, subscriber_id: sid }), {
			headers: {
				'Content-Type': 'application/json',
				'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
			},
			status: 200,
		});
	},
} satisfies ExportedHandler<Env>;
