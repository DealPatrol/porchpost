# PorchPost

Open-source AI agent that posts for local service businesses (lawn care, HVAC, roofing, cleaning).
The owner texts a job photo, the AI writes a local-SEO post, schedules it, and texts back for approval.

> Status: MVP under construction. Layout below is the contract both build branches work against.

## Layout
- apps/web: Next.js landing page, pricing, Stripe Payment Link checkout, onboarding form
- apps/sms: Twilio webhook (MMS photo in, approve-by-text)
- packages/engine: AI post writer, trade templates, seasonal calendar, review-to-post
- packages/connectors: posting connectors (Buffer first)
- packages/mcp: MCP server (draft_post, schedule_week, review_to_post)
- packages/cli: npx porchpost

## License
MIT
