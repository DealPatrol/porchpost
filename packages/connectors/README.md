# @porchpost/connectors

Posting connectors for PorchPost. Each one implements:

```ts
interface PostingConnector {
  name: string;
  publish(post: SocialPost, opts?: { profileIds?: string[] }): Promise<PublishResult>;
  schedule(post: SocialPost, when: Date, opts?: { profileIds?: string[] }): Promise<PublishResult>;
}
interface SocialPost { text: string; photoUrl?: string; link?: string }
```

| Connector | Status |
| --- | --- |
| `BufferConnector` | Works. Uses the Buffer REST API v1 (`POST /1/updates/create.json`, `GET /1/profiles.json`). |
| `DryRunConnector` | Records posts without sending them. This is the default. |
| `GoogleBusinessProfileConnector` | Stub. Throws `NotImplementedError`. |
| `FacebookConnector` | Stub. Throws `NotImplementedError`. |

```ts
import { BufferConnector, createConnector } from "@porchpost/connectors";

const buffer = new BufferConnector(); // reads BUFFER_ACCESS_TOKEN and BUFFER_PROFILE_IDS
console.log(await buffer.listProfiles()); // find your profile ids
await buffer.publish({ text: "Fresh mulch in Round Rock!", photoUrl: "https://..." }, { profileIds: ["abc123"] });
await buffer.schedule({ text: "Spring cleanup season" }, new Date("2027-03-01T15:00:00Z"));

// Buffer when PORCHPOST_LIVE=1, otherwise dry run:
const connector = createConnector();
```

## Environment

| Variable | Purpose |
| --- | --- |
| `BUFFER_ACCESS_TOKEN` | Buffer access token |
| `BUFFER_PROFILE_IDS` | Comma-separated default profile ids |
| `PORCHPOST_LIVE` | `1` makes `createConnector()` return Buffer. Otherwise it returns the dry-run connector. |

> Note: Buffer has limited new registrations for its v1 developer API. If you can't get a v1 token, implement another `PostingConnector`. The interface is small.
